import React from "react";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import { useTranslation } from "@/i18n";

export const EmptyNotice = ({ extraMsg }: { extraMsg?: string }) => {
	const { t } = useTranslation();
	return (
		<Empty className="size-full">
			<EmptyHeader className="max-w-lg">
				<EmptyMedia>
					<span
						className="material-symbols-rounded text-[10em] text-[#f9a825]"
						style={{
							fontVariationSettings:
								'"FILL" 1, "wght" 400, "GRAD" 25, "opsz" 60',
						}}
					>
						sentiment_dissatisfied
					</span>
				</EmptyMedia>
				<EmptyTitle className="text-4xl font-light">
					{t("search.noResults")}
				</EmptyTitle>
				{extraMsg && (
					<EmptyDescription className="text-base font-light">
						{extraMsg}
					</EmptyDescription>
				)}
			</EmptyHeader>
		</Empty>
	);
};
