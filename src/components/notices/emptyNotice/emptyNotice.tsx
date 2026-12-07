import Box from "@mui/material/Box";
import { yellow } from "@mui/material/colors";
import Typography from "@mui/material/Typography";
import React from "react";
import { useTranslation } from "@/i18n";

export const EmptyNotice = ({ extraMsg }: { extraMsg?: string }) => {
	const { t } = useTranslation();
	return (
		<Box
			sx={{
				width: "100%",
				height: "100%",
				display: "flex",
				justifyContent: "center",
				alignItems: "center",
				flexFlow: "column",
				position: "static",
				top: 0,
				left: 0,
			}}
		>
			<div
				className="material-symbols-rounded"
				style={{
					fontSize: "10em",
					color: yellow[800],
					fontVariationSettings: '"FILL" 1, "wght" 400, "GRAD" 25, "opsz" 60',
				}}
			>
				sentiment_dissatisfied
			</div>
			<Typography
				variant="h4"
				sx={{
					fontWeight: 300,
				}}
			>
				{t("search.noResults")}
			</Typography>
			<Typography
				variant="subtitle1"
				style={{ opacity: 0.5 }}
				sx={{
					fontWeight: 300,
				}}
			>
				{extraMsg}
			</Typography>
		</Box>
	);
};
