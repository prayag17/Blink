import { create } from "zustand";
import {
	getAppearanceSetting,
	setAppearanceSetting,
} from "@/utils/storage/appearance";

type BackdropPreferencesStore = {
	/**
	 * Whether a series page shows the selected season's own backdrop, and an
	 * episode its season's. Off: both always show the series backdrop.
	 */
	seasonBackdrops: boolean;
	setSeasonBackdrops: (enabled: boolean) => void;
};

// Saved in tauri-store; read before the first render so the first item page
// already shows the right backdrop.
const initialSeasonBackdrops =
	(await getAppearanceSetting<boolean>("seasonBackdrops")) ?? true;

export const useBackdropPreferences = create<BackdropPreferencesStore>()(
	(set) => ({
		seasonBackdrops: initialSeasonBackdrops,
		setSeasonBackdrops: (seasonBackdrops) => {
			set({ seasonBackdrops });
			void setAppearanceSetting("seasonBackdrops", seasonBackdrops);
		},
	}),
);
