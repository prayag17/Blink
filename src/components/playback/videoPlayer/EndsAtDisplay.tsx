import React from "react";
import { useShallow } from "zustand/shallow";
import { endsAt } from "@/utils/date/time";
import { usePlaybackStore } from "@/utils/store/playback";

const EndsAtDisplay = () => {
	const { currentTime, itemDuration } = usePlaybackStore(
		useShallow((state) => ({
			currentTime: state.playerState.currentTime,
			itemDuration:
				state.metadata.itemDuration ?? state.metadata.item?.RunTimeTicks,
		})),
	);

	if (!itemDuration) return <p className="text-base">--:--</p>;

	const remaining = itemDuration - (currentTime ?? 0);

	return (
		<p className="text-base">{endsAt(remaining)}</p>
	);
};

export default EndsAtDisplay;
