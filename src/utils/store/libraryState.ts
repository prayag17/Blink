import type { BaseItemKind } from "@jellyfin/sdk/lib/generated-client";
import { create } from "zustand";
import {
	AVAILABLE_VIEWS,
	FILTER_KEYS,
	SORT_BY_OPTIONS,
	VIDEO_TYPE_KEYS,
} from "@/utils/constants/library";
import { getLibraryViews, setLibraryViews } from "@/utils/storage/library";

export type VideoTypesState = Partial<
	Record<(typeof VIDEO_TYPE_KEYS)[number], boolean>
>;

export type FiltersState = Record<string, boolean | undefined>;

export interface LibraryStateSlice {
	currentViewType?: BaseItemKind | "Artist";
	sortBy: string; // comma joined for multi-key
	sortAscending: boolean;
	nameStartsWith?: string;
	genreIds: string[];
	filters: FiltersState;
	videoTypesState: VideoTypesState;
	libraryName?: string;
	itemsTotalCount?: number;
}

export interface LibraryStateStore {
	libraries: Record<string, LibraryStateSlice>;
	initLibrary: (
		libraryId: string,
		defaults: Partial<LibraryStateSlice>,
	) => void;
	updateLibrary: (
		libraryId: string,
		partial: Partial<LibraryStateSlice>,
	) => void;
	resetLibrary: (libraryId: string) => void;
}

const defaultSlice: LibraryStateSlice = {
	currentViewType: undefined,
	sortBy: "Name",
	sortAscending: true,
	nameStartsWith: undefined,
	genreIds: [],
	filters: {},
	videoTypesState: {},
	libraryName: undefined,
	itemsTotalCount: undefined,
};

type SavedLibraryView = Omit<
	LibraryStateSlice,
	"libraryName" | "itemsTotalCount"
>;

const toSavedViews = (
	libraries: Record<string, LibraryStateSlice>,
): Record<string, SavedLibraryView> =>
	Object.fromEntries(
		Object.entries(libraries).map(
			([id, { libraryName: _name, itemsTotalCount: _count, ...view }]) => [
				id,
				view,
			],
		),
	);

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

const pickBooleans = (
	value: Record<string, unknown>,
	keys: readonly string[],
) =>
	Object.fromEntries(
		keys
			.filter((key) => typeof value[key] === "boolean")
			.map((key) => [key, value[key] as boolean]),
	);

const knownViews: unknown[] = AVAILABLE_VIEWS.map((view) => view.value);

// Options with no compatible view or collection are never offered.
const knownSorts: unknown[] = SORT_BY_OPTIONS.filter(
	(option) =>
		option.compatibleViewTypes?.length ||
		option.compatibleCollectionTypes?.length,
).map((option) => String(option.value));

const sanitizeView = (
	saved: Record<string, unknown>,
): Partial<SavedLibraryView> => {
	const view: Partial<SavedLibraryView> = {};
	if (knownViews.includes(saved.currentViewType))
		view.currentViewType =
			saved.currentViewType as SavedLibraryView["currentViewType"];
	if (knownSorts.includes(saved.sortBy)) view.sortBy = saved.sortBy as string;
	if (typeof saved.sortAscending === "boolean")
		view.sortAscending = saved.sortAscending;
	if (
		typeof saved.nameStartsWith === "string" &&
		/^[A-Z]$/.test(saved.nameStartsWith)
	)
		view.nameStartsWith = saved.nameStartsWith;
	if (Array.isArray(saved.genreIds))
		view.genreIds = saved.genreIds.filter((id) => typeof id === "string");
	if (isRecord(saved.filters))
		view.filters = pickBooleans(saved.filters, FILTER_KEYS);
	if (isRecord(saved.videoTypesState))
		view.videoTypesState = pickBooleans(saved.videoTypesState, VIDEO_TYPE_KEYS);
	return view;
};

async function loadSavedViews(): Promise<
	Record<string, Partial<SavedLibraryView>>
> {
	const saved = await getLibraryViews<unknown>();
	if (!isRecord(saved)) return {};
	return Object.fromEntries(
		Object.entries(saved).flatMap(([id, view]) =>
			isRecord(view) ? [[id, sanitizeView(view)]] : [],
		),
	);
}

const savedViews = await loadSavedViews();

export const useLibraryStateStore = create<LibraryStateStore>()((set) => ({
	libraries: {},
	initLibrary: (libraryId, defaults) =>
		set((s) => {
			if (s.libraries[libraryId]) return s; // already initialized
			return {
				libraries: {
					...s.libraries,
					[libraryId]: {
						...defaultSlice,
						...defaults,
						...savedViews[libraryId],
					},
				},
			};
		}),
	updateLibrary: (libraryId, partial) =>
		set((s) => ({
			libraries: {
				...s.libraries,
				[libraryId]: {
					...(s.libraries[libraryId] || {
						...defaultSlice,
						...savedViews[libraryId],
					}),
					...partial,
				},
			},
		})),
	resetLibrary: (libraryId) =>
		set((s) => ({
			libraries: { ...s.libraries, [libraryId]: { ...defaultSlice } },
		})),
}));

let lastSaved = JSON.stringify(savedViews);

useLibraryStateStore.subscribe((state) => {
	const views = { ...savedViews, ...toSavedViews(state.libraries) };
	const serialized = JSON.stringify(views);
	if (serialized === lastSaved) return;
	lastSaved = serialized;
	void setLibraryViews(views);
});
