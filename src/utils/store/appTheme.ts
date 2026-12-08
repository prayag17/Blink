import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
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

export const useAppThemeStore = create<AppThemeStore>()(
	persist(
		(set) => ({
			themeId: DEFAULT_THEME_ID,
			setThemeId: (themeId) => set({ themeId }),
		}),
		{
			name: "blink-app-theme",
			storage: createJSONStorage(() => localStorage),
			partialize: (s) => ({ themeId: s.themeId }),
			// Ignore ids from themes that no longer exist
			merge: (persisted, current) => {
				const id = (persisted as Partial<AppThemeStore>)?.themeId;
				return {
					...current,
					themeId: id && id in APP_THEMES ? id : current.themeId,
				};
			},
			version: 1,
		},
	),
);

export const getActiveThemeDef = () =>
	APP_THEMES[useAppThemeStore.getState().themeId] ??
	APP_THEMES[DEFAULT_THEME_ID];

// localStorage hydration is synchronous, so this runs before the first render
// and the app never flashes the default colors.
applyThemeCssVars(getActiveThemeDef());
useAppThemeStore.subscribe((state, prev) => {
	if (state.themeId !== prev.themeId) {
		applyThemeCssVars(APP_THEMES[state.themeId]);
	}
});
