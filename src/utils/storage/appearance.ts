import { load } from "@tauri-apps/plugin-store";

/**
 * App appearance settings (color theme, subtitle style, backdrops), saved with
 * tauri-plugin-store. Loaded with top-level await so values are ready before
 * the first render.
 */
const AppearanceStore = await load(".appearance.dat", { autoSave: true });

type AppearanceKey = "theme" | "subtitleStyle" | "seasonBackdrops";

export const getAppearanceSetting = <T>(key: AppearanceKey) =>
	AppearanceStore.get<T>(key);

export const setAppearanceSetting = async (
	key: AppearanceKey,
	value: unknown,
) => {
	try {
		await AppearanceStore.set(key, value);
	} catch (error) {
		console.error(`Failed to save appearance setting "${key}"`, error);
	}
};

/**
 * Earlier builds kept these settings in localStorage. Reads that copy once,
 * then removes it, so existing choices carry over.
 */
export const takeLegacyLocalSetting = <T>(localKey: string): T | undefined => {
	try {
		const raw = localStorage.getItem(localKey);
		if (!raw) return undefined;
		localStorage.removeItem(localKey);
		return (JSON.parse(raw) as { state?: T }).state;
	} catch {
		return undefined;
	}
};
