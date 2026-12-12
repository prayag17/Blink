import { Button } from "@/components/ui/button";
import React from "react";
import { useShallow } from "zustand/shallow";
import { usePlaybackStore } from "@/utils/store/playback";

const NextChapterButton = () => {
	const { seekToNextChapter } = usePlaybackStore(
		useShallow((state) => ({
			seekToNextChapter: state.seekToNextChapter,
		})),
	);
	return (
		<Button variant="ghost" size="icon-round" onClick={() => seekToNextChapter()}>
			<span className="material-symbols-rounded fill">last_page</span>
		</Button>
	);
};

export default NextChapterButton;
