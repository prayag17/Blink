import { Button, Typography } from "@mui/material";
import { createFileRoute, Link } from "@tanstack/react-router";
import { relaunch } from "@tauri-apps/plugin-process";
import React from "react";
import { useTranslation } from "@/i18n";

export const Route = createFileRoute("/error/$code")({
	component: ErrorRoute,
});

function ErrorRoute() {
	const { t } = useTranslation();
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
					<Typography
						variant="h5"
						sx={{
							fontWeight: 500,
						}}
					>
						{t("server.errorConnecting")}
					</Typography>
					<Typography variant="subtitle2" style={{ opacity: 0.6 }}>
						{t("server.checkConnection")}
					</Typography>
					<div
						className="flex flex-center"
						style={{ gap: "1em", marginTop: "0.5em" }}
					>
						<Button
							component={Link}
							to="/setup/server/list"
							variant="contained"
						>
							{t("nav.changeServer")}
						</Button>
						<Button variant="contained" onClick={async () => await relaunch()}>
							{t("server.restartBlink")}
						</Button>
					</div>
				</div>
			);

		default:
			return <div>{t("common.error")}</div>;
	}
}
