import { createFileRoute, Link } from "@tanstack/react-router";
import { relaunch } from "@tauri-apps/plugin-process";
import React from "react";
import { Button } from "@/components/ui/button";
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
					<h1 className="text-2xl font-medium">
						{t("server.errorConnecting")}
					</h1>
					<p className="text-sm font-medium text-muted-foreground">
						{t("server.checkConnection")}
					</p>
					<div
						className="flex flex-center"
						style={{ gap: "1em", marginTop: "0.5em" }}
					>
						<Button asChild size="lg">
							<Link to="/setup/server/list">{t("nav.changeServer")}</Link>
						</Button>
						<Button size="lg" onClick={async () => await relaunch()}>
							{t("server.restartBlink")}
						</Button>
					</div>
				</div>
			);

		default:
			return <div>{t("common.error")}</div>;
	}
}
