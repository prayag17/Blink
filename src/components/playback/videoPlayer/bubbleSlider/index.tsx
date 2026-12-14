import type { TrickplayInfoDto } from "@jellyfin/sdk/lib/generated-client";
import React, {
	type MouseEvent,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useShallow } from "zustand/shallow";
import {
	Popover,
	PopoverAnchor,
	PopoverContent,
} from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { useTranslation } from "@/i18n";
import { ticksToMs } from "@/utils/date/time";
import { useApiInContext } from "@/utils/store/api";
import { usePlaybackStore } from "@/utils/store/playback";

const ticksDisplay = (ticks: number) => {
	const time = Math.round(ticks / 10000);
	let formatedTime = "";
	let timeSec = Math.floor(time / 1000);
	let timeMin = Math.floor(timeSec / 60);
	timeSec -= timeMin * 60;
	timeSec = timeSec === 0 ? 0o0 : timeSec;
	const timeHr = Math.floor(timeMin / 60);
	timeMin -= timeHr * 60;
	formatedTime = `${timeHr.toLocaleString([], {
		minimumIntegerDigits: 2,
		useGrouping: false,
	})}:${timeMin.toLocaleString([], {
		minimumIntegerDigits: 2,
		useGrouping: false,
	})}:${timeSec.toLocaleString([], {
		minimumIntegerDigits: 2,
		useGrouping: false,
	})}`;
	return formatedTime;
};

const BubbleSlider = () => {
	const { t } = useTranslation();
	const api = useApiInContext((state) => state.api);
	const {
		seekValue,
		currentTime,
		isUserSeeking,
		// setIsUserSeeking,
		// setSeekValue,
		// seekTo,
		itemDuration,
		itemChapters,
		mediaSource,
		itemTrickplay,
		itemId,
		handleStartSeek,
		handleStopSeek,
	} = usePlaybackStore(
		useShallow((state) => ({
			seekValue: state.playerState.seekValue,
			currentTime: state.playerState.currentTime,
			isUserSeeking: state.playerState.isUserSeeking,
			// setIsUserSeeking: state.setIsUserSeeking,
			// setSeekValue: state.setSeekValue,
			// seekTo: state.seekTo,
			itemDuration: state.metadata.item.RunTimeTicks,
			itemChapters: state.metadata.item.Chapters,
			mediaSource: state.mediaSource,
			itemTrickplay: state.metadata.item.Trickplay,
			itemId: state.metadata.item.Id,
			handleStartSeek: state.handleStartSeek,
			handleStopSeek: state.handleStopSeek,
		})),
	);

	const positionRef = useRef<{ x: number; y: number }>({
		x: 0,
		y: 0,
	});
	const areaRef = useRef<HTMLDivElement>(null);
	const rafRef = useRef<number | null>(null);

	const [hoverProgress, setHoverProgress] = useState(0);
	const [isHovering, setIsHovering] = useState(false);

	useEffect(() => {
		return () => {
			if (rafRef.current) {
				cancelAnimationFrame(rafRef.current);
			}
		};
	}, []);

	const handleSliderHover = useCallback(
		(event: MouseEvent) => {
			const clientX = event.clientX;
			const clientY = event.clientY;

			if (
				positionRef.current.x === clientX &&
				positionRef.current.y === clientY
			) {
				return;
			}

			positionRef.current = { x: clientX, y: clientY };

			if (rafRef.current) return;

			rafRef.current = requestAnimationFrame(() => {
				if (areaRef.current) {
					const rect = areaRef.current.getBoundingClientRect();
					const width = rect.width;
					const distX = clientX - rect.left;
					const percentageCovered = distX / width;
					setHoverProgress(
						Math.min(Math.max(percentageCovered, 0), 1) * (itemDuration ?? 0),
					);
				}
				rafRef.current = null;
			});
		},
		[itemDuration],
	);

	const chapterMarks = useMemo(
		() => itemChapters?.map((chapter) => chapter.StartPositionTicks ?? 0) ?? [],
		[itemChapters],
	);

	const sliderDisplayFormat = (value: number) => {
		const currentChapter = itemChapters?.filter((chapter, index) => {
			if (index + 1 === itemChapters?.length) {
				return true;
			}
			if (
				(itemChapters?.[index + 1]?.StartPositionTicks ?? value) - value >= 0 &&
				(chapter.StartPositionTicks ?? value) - value < 0
			) {
				return true;
			}
			return false;
		});

		let trickplayResolution: TrickplayInfoDto | undefined;
		const trickplayResolutions = mediaSource.id
			? itemTrickplay?.[mediaSource.id]
			: null;
		if (trickplayResolutions) {
			let bestWidth: number | undefined;
			const maxWidth = window.screen.width * window.devicePixelRatio * 0.2;
			for (const [_, trickInfo] of Object.entries(trickplayResolutions)) {
				if (
					!bestWidth ||
					(trickInfo.Width &&
						((trickInfo.Width < bestWidth && bestWidth > maxWidth) ||
							(trickInfo.Width > bestWidth && bestWidth <= maxWidth)))
				) {
					bestWidth = trickInfo.Width;
				}
			}
			if (bestWidth) {
				trickplayResolution = trickplayResolutions[bestWidth];
			}
		}
		let trickplayStyle: React.CSSProperties | undefined;

		if (
			trickplayResolution?.TileWidth &&
			trickplayResolution.TileHeight &&
			trickplayResolution.Width &&
			trickplayResolution.Height
		) {
			const currentTrickplayImage = trickplayResolution?.Interval
				? Math.floor(ticksToMs(value) / trickplayResolution?.Interval)
				: 0;
			const trickplayImageSize =
				trickplayResolution?.TileWidth * trickplayResolution?.TileHeight; // this gives the area of a single tile

			const trickplayImageOffset = currentTrickplayImage % trickplayImageSize; // this gives the tile index inside a trickplay image
			const index = Math.floor(currentTrickplayImage / trickplayImageSize); // this gives the index of trickplay image

			const imageOffsetX =
				trickplayImageOffset % trickplayResolution?.TileWidth; // this gives the x coordinate of tile in trickplay image
			const imageOffsetY = Math.floor(
				trickplayImageOffset / trickplayResolution?.TileWidth,
			); // this gives the y coordinate of tile in trickplay image
			const backgroundOffsetX = -(imageOffsetX * trickplayResolution?.Width);
			const backgroundOffsetY = -(imageOffsetY * trickplayResolution?.Height);

			const imgUrlParamsObject: Record<string, string> = {
				ApiKey: String(api?.accessToken),
				MediaSourceId: mediaSource.id ?? "",
			};
			const imgUrlParams = new URLSearchParams(imgUrlParamsObject).toString();

			const _imageAspectRatio =
				trickplayResolution.Width / trickplayResolution.Height;

			trickplayStyle = {
				backgroundImage: `url(${api?.basePath}/Videos/${itemId}/Trickplay/${trickplayResolution.Width}/${index}.jpg?${imgUrlParams})`,
				backgroundPositionX: `${backgroundOffsetX}px`,
				backgroundPositionY: `${backgroundOffsetY}px`,
				width: `${trickplayResolution.Width}px`,
				height: `${trickplayResolution.Height}px`,
				borderBottom: "1px solid rgba(255,255,255,0.1)",
				borderRadius: 0,
			};
		}

		const chapterName = currentChapter?.[0]?.Name;

		return (
			<div className="video-osb-bubble flex w-full flex-col items-center">
				{trickplayStyle && (
					<div className="video-osd-trickplayBubble" style={trickplayStyle} />
				)}
				<div className="w-full px-3 py-2 text-center">
					{chapterName && (
						<p className="mb-1 text-sm font-bold text-white [text-shadow:0_2px_4px_rgba(0,0,0,0.5)]">
							{chapterName}
						</p>
					)}
					<p className="text-sm font-medium text-white/90 tabular-nums">
						{ticksDisplay(value)}
					</p>
				</div>
			</div>
		);
	};

	// The bubble follows the cursor along the seek bar.
	const virtualAnchorRef = useRef({
		getBoundingClientRect: () =>
			new DOMRect(
				positionRef.current.x,
				areaRef.current?.getBoundingClientRect().y ?? 0,
				0,
				0,
			),
	});

	const max = itemDuration || 1;

	return (
		<Popover open={isHovering} modal={false}>
			<PopoverAnchor virtualRef={virtualAnchorRef} />
			<div
				ref={areaRef}
				className="video-player-seek-slider relative py-3"
				onMouseEnter={() => setIsHovering(true)}
				onMouseLeave={() => setIsHovering(false)}
				onMouseMove={handleSliderHover}
			>
				<Slider
					thumb="hover"
					value={[(isUserSeeking ? seekValue : currentTime) ?? 0]}
					max={max}
					step={1}
					onValueChange={([newValue]) => handleStartSeek(newValue)}
					onValueCommit={([newValue]) => handleStopSeek(newValue)}
					aria-label={t("player.seek")}
				/>
				{chapterMarks.map((mark) => (
					<span
						key={mark}
						aria-hidden
						className="video-player-seek-slider-mark"
						style={{ left: `${(mark / max) * 100}%` }}
					/>
				))}
			</div>
			<PopoverContent
				side="top"
				sideOffset={12}
				updatePositionStrategy="always"
				onOpenAutoFocus={(event) => event.preventDefault()}
				onCloseAutoFocus={(event) => event.preventDefault()}
				className="glass pointer-events-none w-auto max-w-none gap-0 overflow-hidden rounded-xl p-0"
			>
				{sliderDisplayFormat(hoverProgress)}
			</PopoverContent>
		</Popover>
	);
};

export default BubbleSlider;
