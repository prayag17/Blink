import Box from "@mui/material/Box";
import { red } from "@mui/material/colors";
import Typography from "@mui/material/Typography";
import React from "react";
import { useTranslation } from "@/i18n";

export const ErrorNotice = ({ error }: { error?: Error }) => {
	const { t } = useTranslation();
	console.error(error);
	return (
		<Box
			sx={{
				width: "100%",
				height: "100vh",
				display: "flex",
				justifyContent: "center",
				alignItems: "center",
				flexFlow: "column",
				// opacity: 0.2,
			}}
		>
			<div
				className="material-symbols-rounded animate-icon"
				style={{
					fontSize: "10em",
					color: red[800],
					//@ts-ignore
					"--clr": "rgb(198 40 40 / 30%)",
					fontVariationSettings: '"FILL" 1, "wght" 400, "GRAD" 25, "opsz" 60',
				}}
			>
				error
			</div>
			<Typography
				variant="h3"
				sx={{
					color: "white",
					fontWeight: 300,
				}}
			>
				{t("common.somethingWentWrongDot")}
			</Typography>
			<Typography
				variant="body2"
				component="pre"
				style={{
					padding: "0.5em",
					background: "rgb(0 0 0 / 1)",
					borderRadius: "8px",
					border: "2px dashed rgb(255 255 255 / 0.5)",
					maxWidth: "40em",
					maxHeight: "20em",
					overflow: "auto",
					marginTop: "1em",
					whiteSpace: "pre-wrap",
				}}
				sx={{
					color: "grey.400",
					fontFamily: "JetBrains Mono Variable",
				}}
			>
				{error
					? error.stack || `${error.name}: ${error.message}`
					: t("common.unknownError")}
			</Typography>
		</Box>
	);
};
