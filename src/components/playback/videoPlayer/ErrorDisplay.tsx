import React from "react";
import { Button } from "@/components/ui/button";

interface ErrorDisplayProps {
	error: any;
	onRetry?: () => void;
	onExit?: () => void;
}

const ErrorDisplay = ({ error, onRetry, onExit }: ErrorDisplayProps) => {
	if (!error) return null;

	return (
		<div
			role="alert"
			className="absolute inset-0 z-100 flex flex-col items-center justify-center gap-4 bg-black/80 text-white"
		>
			<h2 className="text-2xl text-destructive">Playback Error</h2>
			<p>{error.message || "An unknown error occurred during playback."}</p>
			<div className="flex gap-4">
				{onRetry && (
					<Button size="lg" onClick={onRetry}>
						Retry
					</Button>
				)}
				{onExit && (
					<Button size="lg" variant="outline" onClick={onExit}>
						Exit
					</Button>
				)}
			</div>
		</div>
	);
};

export default ErrorDisplay;
