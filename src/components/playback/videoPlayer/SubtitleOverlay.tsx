import React, {
	type CSSProperties,
	memo,
	type RefObject,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { usePlaybackStore } from "@/utils/store/playback";
import {
	getSubtitleLineCss,
	useSubtitleStyleStore,
} from "@/utils/store/subtitleStyle";

import "./subtitleOverlay.scss";

type Rect = { left: number; top: number; width: number; height: number };

type Placement = "top" | "bottom";

const cueIds = new WeakMap<TextTrackCue, number>();
let cueIdCounter = 0;
const getCueKey = (cue: TextTrackCue) => {
	let id = cueIds.get(cue);
	if (id === undefined) {
		id = ++cueIdCounter;
		cueIds.set(cue, id);
	}
	return id;
};

const isVttCue = (cue: TextTrackCue): cue is VTTCue =>
	typeof (cue as VTTCue).getCueAsHTML === "function";

function getPlacement(cue: TextTrackCue): Placement {
	if (!isVttCue(cue)) return "bottom";
	const line = cue.line;
	if (line === "auto" || line === null || line === undefined) return "bottom";
	if (cue.snapToLines) return line >= 0 ? "top" : "bottom";
	return line < 50 ? "top" : "bottom";
}

function getTextAlign(cue: TextTrackCue): CSSProperties["textAlign"] {
	if (!isVttCue(cue)) return "center";
	if (cue.align === "left") return "left";
	if (cue.align === "right") return "right";
	return "center";
}

/** Rectangle actually covered by the video picture (object-fit: contain). */
function getPictureRect(video: HTMLVideoElement): Rect {
	const box = video.getBoundingClientRect();
	const vw = video.videoWidth;
	const vh = video.videoHeight;
	if (!vw || !vh || !box.width || !box.height) {
		return {
			left: box.left,
			top: box.top,
			width: box.width || window.innerWidth,
			height: box.height || window.innerHeight,
		};
	}
	const scale = Math.min(box.width / vw, box.height / vh);
	const width = vw * scale;
	const height = vh * scale;
	return {
		left: box.left + (box.width - width) / 2,
		top: box.top + (box.height - height) / 2,
		width,
		height,
	};
}

const CueText = memo(function CueText({
	cue,
	style,
}: {
	cue: TextTrackCue;
	style: CSSProperties;
}) {
	const ref = useRef<HTMLSpanElement>(null);
	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return;
		if (isVttCue(cue)) {
			// getCueAsHTML builds DOM nodes (no HTML parsing), so this is safe.
			el.replaceChildren(cue.getCueAsHTML());
		} else {
			el.textContent = (cue as unknown as { text?: string }).text ?? "";
		}
	}, [cue]);
	return <span ref={ref} className="subtitle-overlay-line" style={style} />;
});

type SubtitleOverlayProps = {
	videoRef: RefObject<HTMLVideoElement | null>;
	/** Only render when a text-track based subtitle (srt/vtt) is active. */
	enabled: boolean;
	/** Changes whenever the underlying video element or track is replaced. */
	trackKey: string;
};

const SubtitleOverlay = ({
	videoRef,
	enabled,
	trackKey,
}: SubtitleOverlayProps) => {
	const style = useSubtitleStyleStore((s) => s.style);
	const controlsVisible = usePlaybackStore(
		(s) =>
			s.playerState.isUserHovering ||
			s.playerState.isUserSeeking ||
			!s.playerState.isPlayerPlaying,
	);

	const [cues, setCues] = useState<TextTrackCue[]>([]);
	const [rect, setRect] = useState<Rect>(() => ({
		left: 0,
		top: 0,
		width: window.innerWidth,
		height: window.innerHeight,
	}));
	const [controlsLift, setControlsLift] = useState(0);

	// Collect the active cues from every showing/hidden text track.
	useEffect(() => {
		const video = videoRef.current;
		if (!video || !enabled) {
			setCues([]);
			return;
		}

		const update = () => {
			const active: TextTrackCue[] = [];
			for (const track of Array.from(video.textTracks)) {
				if (track.mode === "disabled" || track.kind === "metadata") continue;
				const list = track.activeCues;
				if (!list) continue;
				for (let i = 0; i < list.length; i++) {
					const cue = list[i];
					if (cue) active.push(cue);
				}
			}
			// Stable sort keeps file order for cues starting together
			active.sort((a, b) => a.startTime - b.startTime);
			setCues((prev) =>
				prev.length === active.length && prev.every((c, i) => c === active[i])
					? prev
					: active,
			);
		};

		let attached: TextTrack[] = [];
		const attach = () => {
			for (const t of attached) t.removeEventListener("cuechange", update);
			attached = Array.from(video.textTracks);
			for (const t of attached) t.addEventListener("cuechange", update);
			update();
		};

		attach();
		video.textTracks.addEventListener("addtrack", attach);
		video.textTracks.addEventListener("removetrack", attach);
		video.textTracks.addEventListener("change", update);
		video.addEventListener("seeked", update);
		video.addEventListener("loadeddata", update);

		return () => {
			for (const t of attached) t.removeEventListener("cuechange", update);
			video.textTracks.removeEventListener("addtrack", attach);
			video.textTracks.removeEventListener("removetrack", attach);
			video.textTracks.removeEventListener("change", update);
			video.removeEventListener("seeked", update);
			video.removeEventListener("loadeddata", update);
			setCues([]);
		};
	}, [videoRef, enabled, trackKey]);

	// Track the picture rectangle so subtitles stay on the video and scale with it.
	useEffect(() => {
		const video = videoRef.current;
		if (!video) return;
		const compute = () => {
			const next = getPictureRect(video);
			setRect((prev) =>
				prev.left === next.left &&
				prev.top === next.top &&
				prev.width === next.width &&
				prev.height === next.height
					? prev
					: next,
			);
		};
		compute();
		const observer = new ResizeObserver(compute);
		observer.observe(video);
		video.addEventListener("loadedmetadata", compute);
		video.addEventListener("resize", compute);
		window.addEventListener("resize", compute);
		return () => {
			observer.disconnect();
			video.removeEventListener("loadedmetadata", compute);
			video.removeEventListener("resize", compute);
			window.removeEventListener("resize", compute);
		};
	}, [videoRef, trackKey]);

	// Keep subtitles above the player controls while they are on screen.
	const measureControls = useCallback(() => {
		if (!controlsVisible || !style.liftWithControls) {
			setControlsLift(0);
			return;
		}
		const controls = document.querySelector(".video-player-osd-controls");
		if (!controls) {
			setControlsLift(0);
			return;
		}
		const controlsTop = controls.getBoundingClientRect().top;
		const pictureBottom = rect.top + rect.height;
		setControlsLift(Math.max(0, pictureBottom - controlsTop + 16));
	}, [controlsVisible, style.liftWithControls, rect]);

	useLayoutEffect(() => {
		measureControls();
	}, [measureControls]);

	if (!enabled || cues.length === 0) return null;

	const lineCss = getSubtitleLineCss(style, rect.height);
	const bottomPx = Math.max(
		(style.bottomOffset / 100) * rect.height,
		controlsLift,
	);

	const top = cues.filter((c) => getPlacement(c) === "top");
	const bottom = cues.filter((c) => getPlacement(c) === "bottom");

	const renderCue = (cue: TextTrackCue) => (
		<div
			key={getCueKey(cue)}
			className="subtitle-overlay-cue"
			style={{ textAlign: getTextAlign(cue) }}
		>
			<CueText cue={cue} style={lineCss} />
		</div>
	);

	return (
		<div
			className="subtitle-overlay"
			style={{
				left: rect.left,
				top: rect.top,
				width: rect.width,
				height: rect.height,
			}}
			aria-live="off"
		>
			{top.length > 0 && (
				<div
					className="subtitle-overlay-region subtitle-overlay-region-top"
					style={{ top: rect.height * 0.05 }}
				>
					{top.map(renderCue)}
				</div>
			)}
			{bottom.length > 0 && (
				<div
					className="subtitle-overlay-region subtitle-overlay-region-bottom"
					style={{ bottom: bottomPx }}
				>
					{bottom.map(renderCue)}
				</div>
			)}
		</div>
	);
};

export default SubtitleOverlay;
