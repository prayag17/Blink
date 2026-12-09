import type { Api } from "@jellyfin/sdk";
import {
	type BaseItemDto,
	BaseItemKind,
} from "@jellyfin/sdk/lib/generated-client";
import getImageUrlsApi from "./getImageUrlsApi";

/**
 * URLs of the images the item page header shows. Shared so they can be
 * preloaded before navigating (same URL, same cache entry), letting the
 * page's backdrop and logo be ready when a view transition captures them.
 */

type ItemWithParentLogo = BaseItemDto & { ParentLogoImageTags?: string[] };

/** An episode shows its series' backdrop when it has none of its own. */
export function getItemBackdropUrl(
	api: Api | undefined,
	item: BaseItemDto,
): string | undefined {
	const useParent =
		item.Type === BaseItemKind.Episode &&
		!!item.ParentBackdropImageTags?.length;
	const tag = useParent
		? item.ParentBackdropImageTags?.[0]
		: item.BackdropImageTags?.[0];
	const id = useParent ? (item.ParentBackdropItemId ?? item.Id) : item.Id;
	if (!api || !tag) return undefined;
	return getImageUrlsApi(api).getItemImageUrlById(id ?? "", "Backdrop", {
		tag,
	});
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
