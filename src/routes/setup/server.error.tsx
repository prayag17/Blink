import { createFileRoute, useNavigate } from "@tanstack/react-router";
import React from "react";

import "./server.error.scss";
import { relaunch } from "@tauri-apps/plugin-process";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/setup/server/error")({
	component: () => {
		const navigate = useNavigate();
		return (
			<div className="scrollY server-error-container">
				<span className="material-symbols-rounded fill gradient-text">
					report
				</span>
				<h2 className="text-4xl">Unable to connect to server!</h2>
				<div className="flex flex-align-center" style={{ gap: "1em" }}>
					<Button
						size="lg"
						onClick={() => navigate({ to: "/setup/server/list" })}
					>
						Change Server
					</Button>
					<Button
						size="lg"
						variant="secondary"
						onClick={async () => await relaunch()}
					>
						Restart Blink
					</Button>
				</div>
			</div>
		);
	},
});