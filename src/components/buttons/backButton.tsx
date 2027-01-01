import { useRouter } from "@tanstack/react-router";
import React from "react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/i18n";

export default function BackButton() {
	const { t } = useTranslation();
	const { history } = useRouter();
	const handleClick = () => {
		history.back();
	};

	return (
		<Button
			variant="ghost"
			size="icon-round"
			onClick={handleClick}
			disabled={history.length === 0}
			aria-label={t("common.back")}
		>
			<span className="material-symbols-rounded">arrow_back</span>
		</Button>
	);
}
