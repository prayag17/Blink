import React from "react";
import { Button } from "@/components/ui/button";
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
			role="alert"
			className="absolute inset-0 z-100 flex flex-col items-center justify-center gap-4 bg-black/80 text-white"
		>
			<h2 className="text-2xl text-destructive">{t("player.playbackError")}</h2>
			<p>{error.message || t("player.playbackErrorUnknown")}</p>
			<div className="flex gap-4">
				{onRetry && (
					<Button size="lg" onClick={onRetry}>
						{t("common.retry")}
					</Button>
				)}
				{onExit && (
					<Button size="lg" variant="outline" onClick={onExit}>
						{t("common.exit")}
					</Button>
				)}
			</div>
		</div>
	);
};

export default ErrorDisplay;
