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

type Layout = { screen: Rect; picture: Rect };

const sameRect = (a: Rect, b: Rect) =>
	a.left === b.left &&
	a.top === b.top &&
	a.width === b.width &&
	a.height === b.height;

/**
 * The player box ("screen") and the area the picture covers inside it
 * (object-fit: contain), which excludes any black bars.
 */
function getLayout(video: HTMLVideoElement): Layout {
	const box = video.getBoundingClientRect();
	const screen = {
		left: box.left,
		top: box.top,
		width: box.width || window.innerWidth,
		height: box.height || window.innerHeight,
	};
	const vw = video.videoWidth;
	const vh = video.videoHeight;
	if (!vw || !vh) return { screen, picture: screen };
	const scale = Math.min(screen.width / vw, screen.height / vh);
	const width = vw * scale;
	const height = vh * scale;
	return {
		screen,
		picture: {
			left: screen.left + (screen.width - width) / 2,
			top: screen.top + (screen.height - height) / 2,
			width,
			height,
		},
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
	const [layout, setLayout] = useState<Layout>(() => {
		const full = {
			left: 0,
			top: 0,
			width: window.innerWidth,
			height: window.innerHeight,
		};
		return { screen: full, picture: full };
	});
	// Lay out in the whole player (black bars included) or just the picture
	const rect = style.placement === "picture" ? layout.picture : layout.screen;
	// Scale text to the picture, or to a 16:9 frame of the screen so it stays
	// the same size across films with different aspect ratios.
	const sizeBase =
		style.placement === "picture"
			? layout.picture.height
			: Math.min(layout.screen.height, (layout.screen.width * 9) / 16);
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

	// Track the player and picture rectangles so subtitles follow resizes.
	useEffect(() => {
		const video = videoRef.current;
		if (!video) return;
		const compute = () => {
			const next = getLayout(video);
			setLayout((prev) =>
				sameRect(prev.screen, next.screen) &&
				sameRect(prev.picture, next.picture)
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
		const areaBottom = rect.top + rect.height;
		setControlsLift(Math.max(0, areaBottom - controlsTop + 16));
	}, [controlsVisible, style.liftWithControls, rect]);

	useLayoutEffect(() => {
		measureControls();
	}, [measureControls]);

	// Stay mounted between cues: the overlay's fill keeps the video off the
	// hardware overlay plane (see subtitleOverlay.scss), so it must not come
	// and go with each line.
	if (!enabled) return null;

	const lineCss = getSubtitleLineCss(style, sizeBase);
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
