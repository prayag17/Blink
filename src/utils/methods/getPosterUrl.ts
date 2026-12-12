import type { Api } from "@jellyfin/sdk";
import getImageUrlsApi from "./getImageUrlsApi";

/**
 * URL of an item's full-size poster as the item page shows it. Shared so the
 * poster can be preloaded before navigating (same URL, same cache entry).
 */
const getPosterUrl = (api: Api, itemId: string, tag: string) =>
	getImageUrlsApi(api).getItemImageUrlById(itemId, "Primary", {
		quality: 90,
		tag,
	});

export default getPosterUrl;
