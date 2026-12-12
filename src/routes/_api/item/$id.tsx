import { BaseItemKind } from "@jellyfin/sdk/lib/generated-client";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import React from "react";
import BoxSetView from "@/components/itemDetail/views/boxSetView";
import DefaultView from "@/components/itemDetail/views/defaultView";
import PersonView from "@/components/itemDetail/views/personView";
import SeriesView from "@/components/itemDetail/views/seriesView";
import { ErrorNotice } from "@/components/notices/errorNotice/errorNotice";
import ItemSkeleton from "@/components/skeleton/item";
import {
	getItemBackdropUrl,
	getItemLogoUrl,
} from "@/utils/methods/getItemHeroImages";
import getPosterUrl from "@/utils/methods/getPosterUrl";
import {
	getUpcomingEpisodesQueryOptions,
	prefetchItemDetail,
} from "@/utils/queries/itemDetail";
import { getItemQueryOptions } from "@/utils/queries/items";
import { useCentralStore } from "@/utils/store/central";
import { getPendingMorphParts, preloadImage } from "@/utils/viewTransition";

type ItemSearch = {
	/** Item type hint from the link, used to prefetch type-specific data in parallel. */
	type?: BaseItemKind;
	/** Season to open when the item is a series (set when a season is clicked). */
	season?: string;
};

const itemKinds = new Set<string>(Object.values(BaseItemKind));

export const Route = createFileRoute("/_api/item/$id")({
	validateSearch: (search: Record<string, unknown>): ItemSearch => ({
		type:
			typeof search.type === "string" && itemKinds.has(search.type)
				? (search.type as BaseItemKind)
				: undefined,
		season: typeof search.season === "string" ? search.season : undefined,
	}),
	loaderDeps: ({ search }) => ({ type: search.type }),
	loader: async ({
		context: { queryClient, api, user },
		params,
		deps: { type },
	}) => {
		if (!api || !user?.Id) return;
		const itemPromise = queryClient.ensureQueryData(
			getItemQueryOptions(params.id, api, user.Id),
		);
		if (type) {
			prefetchItemDetail(queryClient, api, user.Id, params.id, type);
		}
		const item = await itemPromise;
		if (item.Type !== type) {
			// No (or wrong) hint, e.g. a deep link: prefetch now that the type is known.
			prefetchItemDetail(queryClient, api, user.Id, params.id, item.Type);
		}
		if (item.Type === BaseItemKind.Episode) {
			queryClient.prefetchQuery(
				getUpcomingEpisodesQueryOptions(api, user.Id, item),
			);
		}
		// Give the images about to morph a moment to arrive, so the card or
		// slide morphs into the real images rather than blurhashes or empty
		// boxes. Others load as the page does.
		const posterTag = item.ImageTags?.Primary;
		const morphing = getPendingMorphParts(params.id);
		await Promise.all([
			item.Id && posterTag
				? preloadImage(getPosterUrl(api, item.Id, posterTag), 250)
				: undefined,
			morphing.includes("backdrop")
				? preloadImage(getItemBackdropUrl(api, item), 250)
				: undefined,
			morphing.includes("logo")
				? preloadImage(getItemLogoUrl(api, item), 250)
				: undefined,
		]);
	},
	component: ItemPage,
	pendingComponent: () => <ItemSkeleton />,
	errorComponent: () => <ErrorNotice />,
});

function ItemPage() {
	const { id } = Route.useParams();
	const { season } = Route.useSearch();
	const api = Route.useRouteContext().api;
	const user = useCentralStore((s) => s.currentUser);
	const { data: item } = useSuspenseQuery(
		getItemQueryOptions(id, api, user?.Id),
	);

	switch (item.Type) {
		// Seasons have no page of their own: open the series on that season.
		case BaseItemKind.Season:
			if (item.SeriesId)
				return (
					<Navigate
						to="/item/$id"
						params={{ id: item.SeriesId }}
						search={{ type: BaseItemKind.Series, season: item.Id ?? undefined }}
						replace
					/>
				);
			return <DefaultView key={id} item={item} />;
		case BaseItemKind.Series:
			// Remount when a different season is requested so it gets selected.
			return <SeriesView key={`${id}:${season ?? ""}`} item={item} />;
		case BaseItemKind.BoxSet:
			return <BoxSetView key={id} item={item} />;
		case BaseItemKind.Person:
			return <PersonView key={id} item={item} />;
		default:
			return <DefaultView key={id} item={item} />;
	}
}
