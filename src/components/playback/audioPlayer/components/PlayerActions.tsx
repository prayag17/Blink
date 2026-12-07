import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import React, { type ReactNode } from "react";
import QueueButton from "@/components/buttons/queueButton";
import { useTranslation } from "@/i18n";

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
			<Tooltip title={t("player.open")}>
				<IconButton onClick={onExpand} aria-label={t("player.open")}>
					<span className="material-symbols-rounded">open_in_full</span>
				</IconButton>
			</Tooltip>
			<Tooltip title={t("player.stopAndClose")}>
				<IconButton onClick={onClose} aria-label={t("player.stopAndClose")}>
					<span className="material-symbols-rounded">close</span>
				</IconButton>
			</Tooltip>
		</div>
	);
};

export default PlayerActions;
