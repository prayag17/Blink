import { create } from "zustand";
import {
	getAppearanceSetting,
	setAppearanceSetting,
	takeLegacyLocalSetting,
} from "@/utils/storage/appearance";
import {
	APP_THEMES,
	type AppThemeId,
	applyThemeCssVars,
	DEFAULT_THEME_ID,
} from "@/utils/theme/themes";

type AppThemeStore = {
	themeId: AppThemeId;
	setThemeId: (id: AppThemeId) => void;
};

const isThemeId = (id: unknown): id is AppThemeId =>
	typeof id === "string" && id in APP_THEMES;

async function loadThemeId(): Promise<AppThemeId> {
	const saved = await getAppearanceSetting<string>("theme");
	if (isThemeId(saved)) return saved;
	const legacy = takeLegacyLocalSetting<{ themeId?: string }>(
		"blink-app-theme",
	)?.themeId;
	if (isThemeId(legacy)) {
		await setAppearanceSetting("theme", legacy);
		return legacy;
	}
	return DEFAULT_THEME_ID;
}

// Saved in tauri-store; read before the first render so the app never
// flashes the default colors.
const initialThemeId = await loadThemeId();

export const useAppThemeStore = create<AppThemeStore>()((set) => ({
	themeId: initialThemeId,
	setThemeId: (themeId) => {
		set({ themeId });
		void setAppearanceSetting("theme", themeId);
	},
}));

export const getActiveThemeDef = () =>
	APP_THEMES[useAppThemeStore.getState().themeId] ??
	APP_THEMES[DEFAULT_THEME_ID];

applyThemeCssVars(getActiveThemeDef());
useAppThemeStore.subscribe((state, prev) => {
	if (state.themeId !== prev.themeId) {
		applyThemeCssVars(APP_THEMES[state.themeId]);
	}
});
