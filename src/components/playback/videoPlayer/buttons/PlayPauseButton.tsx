import { Button } from "@/components/ui/button";
import React from "react";
import { useShallow } from "zustand/shallow";
import { usePlaybackStore } from "@/utils/store/playback";

const PlayPauseButton = () => {
	const { isPlayerPlaying, toggleIsPlaying } = usePlaybackStore(
		useShallow((state) => ({
			isPlayerPlaying: state.playerState.isPlayerPlaying,
			toggleIsPlaying: state.toggleIsPlaying,
		})),
	);
	return (
		<Button variant="ghost" size="icon-round" onClick={toggleIsPlaying}>
			<span className="material-symbols-rounded fill">
				{isPlayerPlaying ? "pause" : "play_arrow"}
			</span>
		</Button>
	);
};

export default PlayPauseButton;
