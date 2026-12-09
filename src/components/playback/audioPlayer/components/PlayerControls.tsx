import React from "react";
import PlayNextButton from "@/components/buttons/playNextButton";
import PlayPreviousButton from "@/components/buttons/playPreviousButtom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PlayerControlsProps {
	playing: boolean;
	onPlayPause: () => void;
	size?: "small" | "medium" | "large";
	onRewind?: () => void;
	onForward?: () => void;
}

const PlayerControls = ({
	playing,
	onPlayPause,
	size = "small",
	onRewind,
	onForward,
}: PlayerControlsProps) => {
	return (
		<div className="player-controls flex items-center gap-4">
			<PlayPreviousButton />
			{onRewind && (
				<Button
					variant="ghost"
					size="icon-round"
					onClick={onRewind}
					aria-label="Rewind"
				>
					<span className="material-symbols-rounded">fast_rewind</span>
				</Button>
			)}
			<div className="relative inline-flex items-center justify-center">
				<Button
					variant="contrast"
					size={size === "small" ? "icon-round" : "icon-round-lg"}
					className={cn("player-controls-fab", size === "large" && "size-14")}
					onClick={onPlayPause}
					aria-label={playing ? "Pause" : "Play"}
				>
					<span
						className={cn(
							"material-symbols-rounded",
							size === "large" ? "text-[2.4em]" : "text-[2em]",
						)}
					>
						{playing ? "pause" : "play_arrow"}
					</span>
				</Button>
			</div>
			{onForward && (
				<Button
					variant="ghost"
					size="icon-round"
					onClick={onForward}
					aria-label="Fast forward"
				>
					<span className="material-symbols-rounded">fast_forward</span>
				</Button>
			)}
			<PlayNextButton />
		</div>
	);
};

export default React.memo(PlayerControls);
