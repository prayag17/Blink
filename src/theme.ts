import { createTheme } from "@mui/material/styles";
import {
	APP_THEMES,
	type AppThemeDef,
	DEFAULT_THEME_ID,
} from "@/utils/theme/themes";

const { palette } = createTheme({});
const { augmentColor } = palette;

/** Build the MUI theme for one of the app color themes. */
export const createAppTheme = (def: AppThemeDef) => {
	const clrAccentDefault = def.accent;
	return createTheme({
		palette: {
			primary: augmentColor({
				color: {
					main: def.accent,
					light: def.accentLight,
					dark: def.accentDark,
				},
			}),
			secondary: augmentColor({
				color: {
					main: def.secondary,
					dark: def.secondaryDark,
				},
			}),
			background: {
				default: def.background,
				paper: def.backgroundDark,
			},
			//@ts-expect-error
			white: augmentColor({ color: { main: "#ffffff" } }),
			black: augmentColor({ color: { main: "#000" } }),
			mode: "dark",
		},
		typography: {
			fontFamily: "Plus Jakarta Sans Variable",
		},
		components: {
			MuiButton: {
				styleOverrides: {
					root: {
						borderRadius: "100px",
					},
				},
			},
			MuiChip: {
				styleOverrides: {
					root: {
						backdropFilter: "blur(5px)",
					},
				},
			},
			MuiPaper: {
				styleOverrides: {
					root: {},
				},
			},
			MuiMenu: {
				styleOverrides: {
					paper: {
						borderRadius: "10px",
						border: "1px solid rgb(255 255 255 / 0.1)",
					},
					list: {
						padding: "8px",
					},
				},
				defaultProps: {
					disableScrollLock: true,
					slotProps: {
						paper: {
							className: "glass",
						},
					},
				},
			},
			MuiMenuItem: {
				styleOverrides: {
					root: {
						borderRadius: "4px",
						transition: "250ms",
					},
				},
			},
			MuiDialog: {
				styleOverrides: {
					paper: {
						borderRadius: "20px",
					},
				},
				defaultProps: {
					slotProps: {
						paper: {
							className: "glass",
						},
					},
				},
			},
			MuiInputLabel: {
				styleOverrides: {
					root: {
						marginLeft: "6px",
						color: "rgba(255, 255, 255, 0.5)",
						"&.Mui-focused": {
							color: clrAccentDefault,
						},
					},
				},
			},
			MuiOutlinedInput: {
				styleOverrides: {
					notchedOutline: {
						paddingLeft: "15px",
					},
					root: {
						backgroundColor: "rgba(0,0,0,0.2)",
						borderRadius: "16px",
						transition: "border-color 0.2s, background-color 0.2s",
						"&.Mui-focused": {
							backgroundColor: "rgba(0,0,0,0.3)",
						},
						"&:hover": {
							backgroundColor: "rgba(0,0,0,0.25)",
						},
						"& .MuiOutlinedInput-notchedOutline": {
							borderColor: "rgba(255,255,255,0.1)",
						},
						"&:hover .MuiOutlinedInput-notchedOutline": {
							borderColor: "rgba(255,255,255,0.3)",
						},
						"&.Mui-focused .MuiOutlinedInput-notchedOutline": {
							borderColor: clrAccentDefault,
						},
					},
				},
			},
		},
	});
};

export const theme = createAppTheme(APP_THEMES[DEFAULT_THEME_ID]);
