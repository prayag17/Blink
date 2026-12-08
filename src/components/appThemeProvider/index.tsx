import { ThemeProvider } from "@mui/material/styles";
import React, { type ReactNode, useMemo } from "react";
import { createAppTheme } from "@/theme";
import { useAppThemeStore } from "@/utils/store/appTheme";
import { APP_THEMES } from "@/utils/theme/themes";

/**
 * Provides the MUI theme for the selected app color theme.
 * Lives in its own component module so it hot-reloads in development.
 */
export default function AppThemeProvider({
	children,
}: {
	children: ReactNode;
}) {
	const themeId = useAppThemeStore((s) => s.themeId);
	const theme = useMemo(() => createAppTheme(APP_THEMES[themeId]), [themeId]);
	return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}
