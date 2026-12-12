import { Button } from "@/components/ui/button";
import React from "react";
import { useShallow } from "zustand/shallow";
import { usePlaybackStore } from "@/utils/store/playback";

const FullscreenButton = () => {
	const { isPlayerFullscreen, toggleIsPlayerFullscreen } = usePlaybackStore(
		useShallow((state) => ({
			isPlayerFullscreen: state.playerState.isPlayerFullscreen,
			toggleIsPlayerFullscreen: state.toggleIsPlayerFullscreen,
		})),
	);

	return (
		<Button variant="ghost" size="icon-round" onClick={toggleIsPlayerFullscreen}>
			<span className="material-symbols-rounded fill">
				{isPlayerFullscreen ? "fullscreen_exit" : "fullscreen"}
			</span>
		</Button>
	);
};

export default FullscreenButton;
