import { load } from "@tauri-apps/plugin-store";

const LibraryStore = await load(".library.dat", { autoSave: true });

const LIBRARY_VIEWS_KEY = "libraryViews";

const LIBRARY_VIEWS_VERSION = 1;

export const getLibraryViews = <T>() => LibraryStore.get<T>(LIBRARY_VIEWS_KEY);

export const setLibraryViews = async (value: unknown) => {
	try {
		await LibraryStore.set("version", LIBRARY_VIEWS_VERSION);
		await LibraryStore.set(LIBRARY_VIEWS_KEY, value);
	} catch (error) {
		console.error("Failed to save library view settings", error);
	}
};
