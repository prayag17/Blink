import type {
	BaseItemDto,
	BaseItemDtoQueryResult,
} from "@jellyfin/sdk/lib/generated-client";
import type { UseQueryResult } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Selects and remembers the season shown on a series page.
 *
 * - A season the user explicitly asked for (e.g. clicked a season card) wins
 *   on first load.
 * - Otherwise the season saved in sessionStorage is restored as-is, so coming
 *   back to the page shows the season the user left on.
 * - With nothing saved, the first regular season that isn't fully watched is
 *   picked (specials only when there are no regular seasons).
 * - The page only advances on its own when the shown season *becomes* fully
 *   watched (it was unfinished the last time it was seen). Browsing an
 *   already-watched season never moves the selection.
 */

const isSeasonComplete = (season: BaseItemDto | undefined) =>
	Boolean(
		season?.UserData?.Played ||
			(season?.UserData?.PlayedPercentage ?? 0) >= 100,
	);

const isRegularSeason = (season: BaseItemDto) =>
	season.IndexNumber != null && season.IndexNumber !== 0;

/** Index of the first regular season not fully watched, else a sensible fallback. */
const getDefaultSeasonIndex = (seasons: BaseItemDto[]) => {
	const regular = seasons
		.map((season, index) => ({ season, index }))
		.filter(({ season }) => isRegularSeason(season));

	if (regular.length > 0) {
		const unwatched = regular.find(({ season }) => !isSeasonComplete(season));
		return (unwatched ?? regular[regular.length - 1]).index;
	}
	return 0;
};

/** Index of the regular season after `index`, or `index` when there is none. */
const getNextRegularSeasonIndex = (seasons: BaseItemDto[], index: number) => {
	for (let i = index + 1; i < seasons.length; i++) {
		if (isRegularSeason(seasons[i])) return i;
	}
	return index;
};

function useDefaultSeason(
	seasons: UseQueryResult<BaseItemDtoQueryResult | null, unknown>,
	itemId: string | undefined,
	/** A season the user explicitly asked for (e.g. clicked a season card). */
	requestedSeasonId?: string,
): [number, (index: number) => void] {
	const indexKey = `season-${itemId}`;
	const completeKey = `season-${itemId}-complete`;

	const [currentSeason, setCurrentSeason] = useState<number>(() => {
		const saved = Number(sessionStorage.getItem(indexKey));
		return Number.isInteger(saved) && saved >= 0 ? saved : 0;
	});
	const hasInitialized = useRef(false);

	const items = seasons.data?.Items;

	const persist = useCallback(
		(index: number, complete: boolean) => {
			sessionStorage.setItem(indexKey, index.toString());
			sessionStorage.setItem(completeKey, complete ? "1" : "0");
		},
		[indexKey, completeKey],
	);

	useEffect(() => {
		if (!seasons.isSuccess || !items || items.length === 0) return;

		const requestedIndex = requestedSeasonId
			? items.findIndex((s) => s.Id === requestedSeasonId)
			: -1;
		const savedIndex = Number(sessionStorage.getItem(indexKey) ?? Number.NaN);
		const hasSavedIndex =
			Number.isInteger(savedIndex) &&
			savedIndex >= 0 &&
			savedIndex < items.length;

		let next: number;
		if (!hasInitialized.current && requestedIndex >= 0) {
			next = requestedIndex;
		} else if (hasSavedIndex) {
			next = savedIndex;
			// Advance only when the season was just finished, not when the user
			// is simply looking at a season they had already watched.
			const wasComplete = sessionStorage.getItem(completeKey) === "1";
			if (!wasComplete && isSeasonComplete(items[savedIndex])) {
				next = getNextRegularSeasonIndex(items, savedIndex);
			}
		} else {
			next = getDefaultSeasonIndex(items);
		}

		hasInitialized.current = true;
		setCurrentSeason(next);
		persist(next, isSeasonComplete(items[next]));
	}, [
		seasons.isSuccess,
		items,
		requestedSeasonId,
		indexKey,
		completeKey,
		persist,
	]);

	const selectSeason = useCallback(
		(index: number) => {
			setCurrentSeason(index);
			persist(index, isSeasonComplete(items?.[index]));
		},
		[items, persist],
	);

	return [currentSeason, selectSeason];
}

export default useDefaultSeason;
