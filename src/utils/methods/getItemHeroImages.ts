import type { Api } from "@jellyfin/sdk";
import {
	type BaseItemDto,
	BaseItemKind,
} from "@jellyfin/sdk/lib/generated-client";
import { useBackdropPreferences } from "@/utils/store/backdropPreferences";
import getImageUrlsApi from "./getImageUrlsApi";

/**
 * URLs of the images the item page header shows. Shared so they can be
 * preloaded before navigating (same URL, same cache entry), letting the
 * page's backdrop and logo be ready when a view transition captures them.
 */

type ItemWithParentLogo = BaseItemDto & { ParentLogoImageTags?: string[] };

/**
 * Which item's backdrop `item`'s page shows, and its tag when known. An
 * episode shows its nearest parent's: the season's when the season has one,
 * else the series'. With `seasonBackdrops` off it skips the season's and
 * uses the series' (whose tag the episode doesn't carry).
 */
export function getBackdropSource(
	item: BaseItemDto,
	seasonBackdrops = useBackdropPreferences.getState().seasonBackdrops,
): { itemId: string; tag?: string } | undefined {
	const parentTag =
		item.Type === BaseItemKind.Episode
			? item.ParentBackdropImageTags?.[0]
			: undefined;
	if (parentTag) {
		const parentId = item.ParentBackdropItemId ?? item.Id;
		if (!seasonBackdrops && item.SeriesId && parentId !== item.SeriesId) {
			return { itemId: item.SeriesId };
		}
		return parentId ? { itemId: parentId, tag: parentTag } : undefined;
	}
	const tag = item.BackdropImageTags?.[0];
	return tag && item.Id ? { itemId: item.Id, tag } : undefined;
}

/**
 * URL of the backdrop `item`'s page shows. Pass `seasonBackdrops` when
 * rendering, so the page updates when the setting changes; preloads read the
 * current setting and so ask for the same URL.
 */
export function getItemBackdropUrl(
	api: Api | undefined,
	item: BaseItemDto,
	seasonBackdrops?: boolean,
): string | undefined {
	const source = getBackdropSource(item, seasonBackdrops);
	if (!api || !source) return undefined;
	return getImageUrlsApi(api).getItemImageUrlById(
		source.itemId,
		"Backdrop",
		source.tag ? { tag: source.tag } : {},
	);
}

/** An episode shows its series' logo. */
export function getItemLogoUrl(
	api: Api | undefined,
	item: BaseItemDto,
): string | undefined {
	const parentTag =
		item.ParentLogoImageTag ||
		(item as ItemWithParentLogo).ParentLogoImageTags?.[0];
	const useParent = item.Type === BaseItemKind.Episode && !!parentTag;
	const tag = useParent ? parentTag : item.ImageTags?.Logo;
	const id = useParent ? (item.SeriesId ?? item.Id) : item.Id;
	if (!api || !tag) return undefined;
	return getImageUrlsApi(api).getItemImageUrlById(id ?? "", "Logo", {
		quality: 90,
		fillWidth: 592,
		fillHeight: 592,
		tag,
	});
}
