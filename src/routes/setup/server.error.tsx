import { createFileRoute, useNavigate } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "@/i18n";

import "./server.error.scss";
import { Button, Typography } from "@mui/material";
import { relaunch } from "@tauri-apps/plugin-process";

export const Route = createFileRoute("/setup/server/error")({
	component: () => {
		const { t } = useTranslation();
		const navigate = useNavigate();
		return (
			<div className="scrollY server-error-container">
				<span className="material-symbols-rounded fill gradient-text">
					report
				</span>
				<Typography variant="h4">{t("server.unableToConnect")}</Typography>
				<div className="flex flex-align-center" style={{ gap: "1em" }}>
					<Button
						variant="contained"
						onClick={() => navigate({ to: "/setup/server/list" })}
					>
						{t("nav.changeServer")}
					</Button>
					<Button
						variant="contained"
						color="secondary"
						onClick={async () => await relaunch()}
					>
						{t("server.restartBlink")}
					</Button>
				</div>
			</div>
		);
	},
});
