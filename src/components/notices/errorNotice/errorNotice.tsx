import React from "react";
import { useTranslation } from "@/i18n";

export const ErrorNotice = ({ error }: { error?: Error }) => {
	const { t } = useTranslation();
	console.error(error);
	return (
		<div
			role="alert"
			className="flex h-screen w-full flex-col items-center justify-center"
		>
			<div
				className="material-symbols-rounded animate-icon text-[10em] text-[#c62828]"
				style={
					{
						"--clr": "rgb(198 40 40 / 30%)",
						fontVariationSettings: '"FILL" 1, "wght" 400, "GRAD" 25, "opsz" 60',
					} as React.CSSProperties
				}
			>
				error
			</div>
			<h1 className="text-5xl font-light text-white">
				{t("common.somethingWentWrongDot")}
			</h1>
			<pre className="mt-4 max-h-[20em] max-w-[40em] overflow-auto rounded-lg border-2 border-dashed border-white/50 bg-black p-2 font-mono text-sm whitespace-pre-wrap text-neutral-400">
				{error
					? error.stack || `${error.name}: ${error.message}`
					: t("common.unknownError")}
			</pre>
		</div>
	);
};
