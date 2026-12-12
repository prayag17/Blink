import { AnimatePresence, motion } from "motion/react";
import React from "react";
import { useShallow } from "zustand/shallow";
import { Button } from "@/components/ui/button";
import { usePlaybackStore } from "@/utils/store/playback";

const SkipSegmentButton = () => {
	const {
		mediaSegments,
		currentSegmentIndex,
		skipSegment,
		activeSegmentId,
		isUserHovering,
		isPlayerPlaying,
		isUserSeeking,
	} = usePlaybackStore(
		useShallow((state) => ({
			mediaSegments: state.metadata.mediaSegments,
			currentSegmentIndex: state.nextSegmentIndex - 1,
			skipSegment: state.skipSegment,
			activeSegmentId: state.activeSegmentId,
			isUserHovering: state.playerState.isUserHovering,
			isPlayerPlaying: state.playerState.isPlayerPlaying,
			isUserSeeking: state.playerState.isUserSeeking,
		})),
	);

	const shouldShow =
		mediaSegments?.Items?.length &&
		currentSegmentIndex >= 0 &&
		activeSegmentId &&
		mediaSegments?.Items?.[currentSegmentIndex].Type !== "Outro";

	return (
		<AnimatePresence>
			{shouldShow && (
				<motion.div
					initial={{ opacity: 0, x: 20, scale: 0.9 }}
					animate={{ opacity: 1, x: 0, scale: 1 }}
					exit={{ opacity: 0, x: 20, scale: 0.9 }}
					transition={{
						type: "spring",
						stiffness: 300,
						damping: 30,
					}}
					style={{
						position: "absolute",
						right: "3em",
						zIndex: 10000,
						bottom:
							isUserHovering || !isPlayerPlaying || isUserSeeking ? "20vh" : "6em",
						transition: "bottom 0.3s ease-in-out",
					}}
				>
					<Button
						onClick={skipSegment}
						size="xl"
						variant="secondary"
						className="rounded-xl border-white/10 bg-black/60 font-semibold text-white shadow-[0_8px_32px_0_rgba(0,0,0,0.2)] backdrop-blur-lg backdrop-saturate-[1.8] hover:scale-[1.02] hover:border-white/20 hover:bg-white/10 active:scale-[0.98]"
					>
						<span className="material-symbols-rounded" data-icon="inline-start">
							skip_next
						</span>
						Skip {mediaSegments?.Items?.[currentSegmentIndex].Type}
					</Button>
				</motion.div>
			)}
		</AnimatePresence>
	);
};

const SkipSegmentButtonMemo = React.memo(SkipSegmentButton);

export default SkipSegmentButtonMemo;
