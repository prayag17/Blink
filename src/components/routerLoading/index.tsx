import { useRouterState } from "@tanstack/react-router";
import React from "react";
import { Spinner } from "@/components/ui/spinner";

export default function RouterLoading() {
	const routeLoading = useRouterState().isLoading;
	if (!routeLoading) return null;
	// "router-loading": styles/viewTransitions.scss delays it so quick loads
	// never flash it, and keeps it out of page-transition snapshots.
	return (
		<div
			className="router-loading"
			style={{
				width: "100vw",
				height: "100vh",
				display: "flex",
				justifyContent: "center",
				alignItems: "center",
				background: "rgb(0 0 0 / 0.35)",
				position: "fixed",
				zIndex: 10000,
			}}
		>
			<Spinner strokeWidth={1.5} className="size-18 text-primary" />
		</div>
	);
}
