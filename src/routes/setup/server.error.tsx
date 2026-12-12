import { createFileRoute, useNavigate } from "@tanstack/react-router";
import React from "react";

import "./server.error.scss";
import { relaunch } from "@tauri-apps/plugin-process";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/i18n";

export const Route = createFileRoute("/setup/server/error")({
	component: () => {
		const { t } = useTranslation();
		const navigate = useNavigate();
		return (
			<div className="scrollY server-error-container">
				<span className="material-symbols-rounded fill gradient-text">
					report
				</span>
				<h2 className="text-4xl">{t("server.unableToConnect")}</h2>
				<div className="flex flex-align-center" style={{ gap: "1em" }}>
					<Button
						size="lg"
						onClick={() => navigate({ to: "/setup/server/list" })}
					>
						{t("nav.changeServer")}
					</Button>
					<Button
						size="lg"
						variant="secondary"
						onClick={async () => await relaunch()}
					>
						{t("server.restartBlink")}
					</Button>
				</div>
			</div>
		);
	},
});
