import { Button, Typography } from "@mui/material";
import React from "react";
import { useTranslation } from "@/i18n";

interface ErrorDisplayProps {
	error: any;
	onRetry?: () => void;
	onExit?: () => void;
}

const ErrorDisplay = ({ error, onRetry, onExit }: ErrorDisplayProps) => {
	const { t } = useTranslation();
	if (!error) return null;

	return (
		<div
			style={{
				position: "absolute",
				top: 0,
				left: 0,
				width: "100%",
				height: "100%",
				backgroundColor: "rgba(0, 0, 0, 0.8)",
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				justifyContent: "center",
				zIndex: 100,
				color: "white",
				gap: "1rem",
			}}
		>
			<Typography variant="h5" color="error">
				{t("player.playbackError")}
			</Typography>
			<Typography variant="body1">
				{error.message || t("player.playbackErrorUnknown")}
			</Typography>
			<div style={{ display: "flex", gap: "1rem" }}>
				{onRetry && (
					<Button variant="contained" color="primary" onClick={onRetry}>
						{t("common.retry")}
					</Button>
				)}
				{onExit && (
					<Button variant="outlined" color="secondary" onClick={onExit}>
						{t("common.exit")}
					</Button>
				)}
			</div>
		</div>
	);
};

export default ErrorDisplay;
