import React from "react";
import PlayNextButton from "@/components/buttons/playNextButton";
import PlayPreviousButton from "@/components/buttons/playPreviousButtom";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/i18n";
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
	const { t } = useTranslation();
	return (
		<div className="player-controls flex items-center gap-4">
			<PlayPreviousButton />
			{onRewind && (
				<Button
					variant="ghost"
					size="icon-round"
					onClick={onRewind}
					aria-label={t("player.rewind")}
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
					aria-label={playing ? t("player.pause") : t("common.play")}
				>
					<span
						// Fixed sizes: `em` would compound with the round button's own
						// font size and overflow it.
						className={cn(
							"material-symbols-rounded fill",
							size === "large"
								? "text-[2.25rem]"
								: size === "medium"
									? "text-[2rem]"
									: "text-[1.75rem]",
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
					aria-label={t("player.fastForward")}
				>
					<span className="material-symbols-rounded">fast_forward</span>
				</Button>
			)}
			<PlayNextButton />
		</div>
	);
};

export default React.memo(PlayerControls);
