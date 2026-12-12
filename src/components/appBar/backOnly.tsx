import { useLocation, useRouter } from "@tanstack/react-router";
import React from "react";
import { Button } from "@/components/ui/button";
import QuickConnectButton from "../buttons/quickConnectButton";
import { useTranslation } from "@/i18n";

export default function AppBarBackOnly() {
	const { t } = useTranslation();
	const { history } = useRouter();
	const location = useLocation();

	const handleBack = () => {
		history.go(-1);
	};

	const hideQuickConnect = location.pathname === "/setup/server/list";

	return (
		<header className="fixed inset-x-0 top-0 z-[1100] flex min-h-16 items-center bg-transparent px-6">
			<Button
				variant="ghost"
				size="icon-round-lg"
				className="-ml-3 mr-4 text-white"
				aria-label={t("common.back")}
				disabled={history.length <= 1}
				onClick={handleBack}
			>
				<span className="material-symbols-rounded">arrow_back</span>
			</Button>
			{!hideQuickConnect && (
				<QuickConnectButton className="ml-auto flex-none" variant="brand" />
			)}
		</header>
	);
}
