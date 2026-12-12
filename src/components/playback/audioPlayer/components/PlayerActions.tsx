import React, { type ReactNode } from "react";
import QueueButton from "@/components/buttons/queueButton";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/i18n";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";

interface PlayerActionsProps {
	/** Opens the full-screen player. */
	onExpand: () => void;
	onClose: () => void;
	/** Volume control, rendered between the queue and expand buttons. */
	children?: ReactNode;
}

const PlayerActions = ({ onExpand, onClose, children }: PlayerActionsProps) => {
	const { t } = useTranslation();
	return (
		<div className="audio-player-actions">
			<QueueButton />
			<div className="audio-player-volume">{children}</div>
			<Tooltip>
				<TooltipTrigger asChild>
					<Button
						variant="ghost"
						size="icon-round"
						onClick={onExpand}
						aria-label={t("player.open")}
					>
						<span className="material-symbols-rounded">open_in_full</span>
					</Button>
				</TooltipTrigger>
				<TooltipContent>Open player</TooltipContent>
			</Tooltip>
			<Tooltip>
				<TooltipTrigger asChild>
					<Button
						variant="ghost"
						size="icon-round"
						onClick={onClose}
						aria-label={t("player.stopAndClose")}
					>
						<span className="material-symbols-rounded">close</span>
					</Button>
				</TooltipTrigger>
				<TooltipContent>Stop and close</TooltipContent>
			</Tooltip>
		</div>
	);
};

export default PlayerActions;
