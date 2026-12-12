import { AnimatePresence, motion } from "motion/react";
import React, { useEffect, useMemo, useState } from "react";
import { useShallow } from "zustand/shallow";
import { ItemImage } from "@/components/image/itemImage";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useApiInContext } from "@/utils/store/api";
import { usePlaybackStore } from "@/utils/store/playback";
import useQueue from "@/utils/store/queue";

import "./upNextFlyout.scss";
import { useTranslation } from "@/i18n";

const UpNextFlyout = () => {
	const { t } = useTranslation();
	const {
		activeSegmentId,
		currentSegmemtIndex,
		mediaSegments,
		skipSegment,
		isUserHovering,
		isUserSeeking,
		isPlayerPlaying,
	} = usePlaybackStore(
		useShallow((state) => ({
			activeSegmentId: state.activeSegmentId,
			currentSegmemtIndex: state.nextSegmentIndex - 1,
			mediaSegments: state.metadata.mediaSegments,
			skipSegment: state.skipSegment,
			isUserHovering: state.playerState.isUserHovering,
			isUserSeeking: state.playerState.isUserSeeking,
			isPlayerPlaying: state.playerState.isPlayerPlaying,
		})),
	);

	const { nextItemIndex, tracks } = useQueue(
		useShallow((state) => ({
			nextItemIndex: state.currentItemIndex + 1,
			tracks: state.tracks,
		})),
	);

	const [isHidden, setIsHidden] = useState(false);

	useEffect(() => {
		setIsHidden(false);
	}, [activeSegmentId]);

	const areControlsVisible = useMemo(() => {
		return isUserHovering || isUserSeeking || !isPlayerPlaying;
	}, [isUserHovering, isUserSeeking, isPlayerPlaying]);

	const api = useApiInContext((s) => s.api);

	if (
		!api ||
		!activeSegmentId ||
		mediaSegments?.Items?.[currentSegmemtIndex].Type !== "Outro" ||
		isHidden
	) {
		return null;
	}

	const item = tracks?.[nextItemIndex];
	if (!item?.Id) {
		return null;
	}

	return (
		<AnimatePresence>
			<motion.div
				initial={{ opacity: 0, y: 50, scale: 0.95 }}
				animate={{ opacity: 1, y: 0, scale: 1 }}
				exit={{ opacity: 0, y: 20, scale: 0.95 }}
				transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
				className={cn(
					"video-player-up_next_flyout flex w-full max-w-[500px] gap-4 overflow-hidden rounded-3xl border border-white/10 bg-[rgba(20,20,20,0.6)] p-4 shadow-[0_8px_32px_0_rgba(0,0,0,0.3)] backdrop-blur-lg backdrop-saturate-[1.8]",
					areControlsVisible && "floating",
				)}
			>
				<div className="relative aspect-video w-40 min-w-40 overflow-hidden rounded-lg shadow-[0_4px_12px_rgba(0,0,0,0.3)]">
					<ItemImage
						itemId={item.Id}
						tag={item.ImageTags?.Primary}
						alt={t("player.nextItemThumbnail")}
						priority
					/>
					<div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />
				</div>

				<div className="flex min-w-0 flex-1 flex-col justify-center">
					<span className="mb-1 text-xs leading-none font-bold tracking-[0.1em] text-primary uppercase">
						{t("queue.upNext")}
					</span>
					<h3 className="mb-1 truncate text-[1.1rem] leading-tight font-semibold">
						{item.SeriesName || item.Name}
					</h3>
					<p className="mb-4 line-clamp-1 text-sm text-muted-foreground opacity-80">
						{item.SeriesName
							? `S${item.ParentIndexNumber}:E${item.IndexNumber} - ${item.Name}`
							: item.Overview || ""}
					</p>

					<div className="mt-auto flex gap-2">
						<Button
							onClick={skipSegment}
							className="flex-1 rounded-lg font-semibold shadow-[0_4px_12px_rgba(var(--clr-accent-channel),0.3)]"
						>
							<span
								className="material-symbols-rounded fill"
								data-icon="inline-start"
							>
								play_arrow
							</span>
							{t("player.playNow")}
						</Button>
						<Button
							variant="outline"
							size="icon"
							onClick={() => setIsHidden(true)}
							aria-label={t("player.dismissUpNext")}
							className="rounded-lg text-muted-foreground"
						>
							<span className="material-symbols-rounded">close</span>
						</Button>
					</div>
				</div>
			</motion.div>
		</AnimatePresence>
	);
};

export default UpNextFlyout;
