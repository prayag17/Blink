import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client";
import React from "react";
import { Button } from "@/components/ui/button";
import { getRuntimeMusic } from "@/utils/date/time";
import useQueue from "@/utils/store/queue";

type Props = {
	track: BaseItemDto;
	index: number;
	onRemove?: () => void;
};
const QueueTrack = (props: Props) => {
	const { track, index, onRemove } = props;
	const [currentItemIndex] = useQueue((s) => [s.currentItemIndex]);

	const { attributes, listeners, setNodeRef, transform, transition } =
		useSortable({
			id: track.Id ?? "",
		});

	const style = {
		// opacity: isDragging ? 0.5 : 1,
		transform: CSS.Transform.toString(transform),
		transition,
	};

	return (
		<div
			ref={setNodeRef}
			style={style}
			className={
				currentItemIndex === index
					? "audio-queue-track active"
					: "audio-queue-track"
			}
		>
			<span {...attributes} {...listeners} className="material-symbols-rounded">
				drag_handle
			</span>
			<div className="audio-queue-track-info">
				<p className="audio-queue-track-info-name">{track.Name}</p>
				<p className="opacity-07 text-sm font-light">
					{track.Artists?.join(", ")}
				</p>
			</div>
			<div className="flex items-center gap-2">
				<p className="opacity-07">{getRuntimeMusic(track.RunTimeTicks ?? 0)}</p>
				{onRemove && (
					<Button
						variant="ghost"
						size="icon-round-sm"
						onClick={onRemove}
						aria-label={`Remove ${track.Name ?? "track"}`}
					>
						<span className="material-symbols-rounded text-[1.2em]">close</span>
					</Button>
				)}
			</div>
		</div>
	);
};

export default QueueTrack;
