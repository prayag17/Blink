import { Link, createFileRoute } from "@tanstack/react-router";
import { relaunch } from "@tauri-apps/plugin-process";
import React from "react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/error/$code")({
	component: ErrorRoute,
});

function ErrorRoute() {
	const errorCode = Route.useParams({ select: (s) => s.code });
	switch (errorCode) {
		case "101":
			return (
				<div
					className="flex flex-column flex-center"
					style={{ height: "100vh", gap: "0.25em" }}
				>
					<span
						className="material-symbols-rounded fill gradient-text"
						style={{ fontSize: "8em", marginBottom: "0.0em" }}
					>
						report
					</span>
					<h1 className="text-2xl font-medium">Error connecting server.</h1>
					<p className="text-sm font-medium text-muted-foreground">
						Check your internet connection or contact your server administrator
					</p>
					<div
						className="flex flex-center"
						style={{ gap: "1em", marginTop: "0.5em" }}
					>
						<Button asChild size="lg">
							<Link to="/setup/server/list">Change Server</Link>
						</Button>
						<Button size="lg" onClick={async () => await relaunch()}>
							Restart Blink
						</Button>
					</div>
				</div>
			);

		default:
			return <div>Error</div>;
	}
}
