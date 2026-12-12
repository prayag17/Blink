import { Button } from "@/components/ui/button";
import React, { useTransition } from "react";
import { useShallow } from "zustand/shallow";
import { toggleSubtitleTrack, usePlaybackStore } from "@/utils/store/playback";

const CaptionsButton = () => {
	const { subtitle } = usePlaybackStore(
		useShallow((state) => ({ subtitle: state.mediaSource.subtitle })),
	);

	const [subtitleIsChanging, startSubtitleChange] = useTransition();

	return (
		<Button variant="ghost" size="icon-round"
			disabled={subtitle?.allTracks?.length === 0 || subtitleIsChanging}
			onClick={() => startSubtitleChange(toggleSubtitleTrack)}
		>
			<span className={"material-symbols-rounded"}>
				{subtitle?.enable ? "closed_caption" : "closed_caption_disabled"}
			</span>
		</Button>
	);
};

export default CaptionsButton;
