import {
	Box,
	Stack,
	ToggleButton,
	ToggleButtonGroup,
	Typography,
} from "@mui/material";
import React from "react";
import { useAppThemeStore } from "@/utils/store/appTheme";
import {
	APP_THEMES,
	type AppThemeDef,
	type AppThemeId,
} from "@/utils/theme/themes";

/** A miniature of the app (sidebar, poster row, accent) in a theme's colors. */
function ThemeMiniature({ def }: { def: AppThemeDef }) {
	return (
		<Box
			aria-hidden
			sx={{
				display: "flex",
				height: 72,
				width: "100%",
				borderRadius: "10px",
				overflow: "hidden",
				border: "1px solid rgb(255 255 255 / 0.08)",
				background: `radial-gradient(90% 80% at 100% 0%, ${def.secondary}55, transparent 70%), ${def.background}`,
			}}
		>
			<Stack
				spacing={0.5}
				sx={{ width: "26%", bgcolor: def.backgroundDark, p: 0.75 }}
			>
				<Box sx={{ height: 6, borderRadius: 3, bgcolor: def.accent }} />
				<Box
					sx={{ height: 6, borderRadius: 3, bgcolor: def.backgroundLight }}
				/>
				<Box
					sx={{ height: 6, borderRadius: 3, bgcolor: def.backgroundLight }}
				/>
			</Stack>
			<Stack spacing={0.75} sx={{ flexGrow: 1, p: 0.75 }}>
				<Box
					sx={{
						height: 7,
						width: "55%",
						borderRadius: 4,
						bgcolor: "rgb(255 255 255 / 0.75)",
					}}
				/>
				<Stack direction="row" spacing={0.5} sx={{ flexGrow: 1 }}>
					{[0, 1, 2].map((i) => (
						<Box
							key={i}
							sx={{
								flex: 1,
								borderRadius: "4px",
								bgcolor: def.backgroundLight,
								background:
									i === 0
										? `linear-gradient(160deg, ${def.accent}, ${def.secondary})`
										: undefined,
							}}
						/>
					))}
				</Stack>
			</Stack>
		</Box>
	);
}

type ThemePickerProps = { labelledBy?: string };

const ThemePicker = ({ labelledBy }: ThemePickerProps) => {
	const themeId = useAppThemeStore((s) => s.themeId);
	const setThemeId = useAppThemeStore((s) => s.setThemeId);

	return (
		<ToggleButtonGroup
			exclusive
			value={themeId}
			onChange={(_, value: AppThemeId | null) => value && setThemeId(value)}
			aria-labelledby={labelledBy}
			aria-label={labelledBy ? undefined : "App theme"}
			sx={{
				display: "grid",
				gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(3, 1fr)" },
				gap: 1.5,
				"& .MuiToggleButtonGroup-grouped": {
					// Undo the joined-group styling; these are separate tiles
					m: 0,
					border: "1px solid rgb(255 255 255 / 0.08) !important",
					borderRadius: "14px !important",
				},
			}}
		>
			{Object.values(APP_THEMES).map((def) => {
				const selected = def.id === themeId;
				return (
					<ToggleButton
						key={def.id}
						value={def.id}
						aria-label={`${def.name} theme`}
						sx={{
							flexDirection: "column",
							alignItems: "stretch",
							gap: 1,
							p: 1,
							textTransform: "none",
							color: "text.primary",
							bgcolor: "rgb(255 255 255 / 0.03)",
							"&.Mui-selected, &.Mui-selected:hover": {
								bgcolor: `${def.accent}14`,
								borderColor: `${def.accent} !important`,
								boxShadow: `0 0 0 1px ${def.accent}`,
							},
						}}
					>
						<ThemeMiniature def={def} />
						<Stack
							direction="row"
							sx={{
								alignItems: "center",
								justifyContent: "space-between",
								px: 0.5,
								minHeight: 24,
							}}
						>
							<Typography variant="body2" sx={{ fontWeight: 600 }}>
								{def.name}
							</Typography>
							{selected && (
								<Box
									component="span"
									className="material-symbols-rounded"
									sx={{
										fontSize: 20,
										color: def.accent,
										fontVariationSettings: "'FILL' 1",
									}}
								>
									check_circle
								</Box>
							)}
						</Stack>
					</ToggleButton>
				);
			})}
		</ToggleButtonGroup>
	);
};

export default ThemePicker;
