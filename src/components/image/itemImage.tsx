import type { ImageType } from "@jellyfin/sdk/lib/generated-client";
import type { ImageRequestParameters } from "@jellyfin/sdk/lib/models/api/image-request-parameters";
import React from "react";
import getImageUrlsApi from "@/utils/methods/getImageUrlsApi";
import { useApiInContext } from "@/utils/store/api";
import { type FillImageProps, Image, type ImageSize } from ".";

export interface ItemImageProps extends Omit<FillImageProps, "src" | "layout"> {
	itemId: string | null | undefined;
	/** Default "Primary". */
	imageType?: ImageType;
	/** The image's tag: lets the server and browser cache it for good. */
	tag?: string | null;
	imageIndex?: number;
	/** Default 90. */
	quality?: number;
}

/**
 * Server-side resize for a box of `size`: `cover` fills it (the server keeps
 * the aspect ratio, so one side may come back larger), `contain` fits in it.
 */
export const getSizeParams = (
	size: ImageSize,
	fit: FillImageProps["fit"] = "cover",
): ImageRequestParameters => {
	const width = size.width || undefined;
	const height = size.height || undefined;
	return fit === "contain"
		? { maxWidth: width, maxHeight: height }
		: { fillWidth: width, fillHeight: height };
};

/** An item's image from the Jellyfin server, requested at the size it is shown at. */
export function ItemImage({
	itemId,
	imageType = "Primary",
	tag,
	imageIndex,
	quality = 90,
	fit = "cover",
	...props
}: ItemImageProps) {
	const api = useApiInContext((s) => s.api);

	const src =
		api && itemId
			? (size: ImageSize) =>
					getImageUrlsApi(api).getItemImageUrlById(itemId, imageType, {
						quality,
						tag: tag ?? undefined,
						imageIndex,
						...getSizeParams(size, fit),
					})
			: null;

	return <Image src={src} fit={fit} {...props} />;
}

export interface UserImageProps extends Omit<FillImageProps, "src" | "layout"> {
	userId: string | null | undefined;
	/** The user's `PrimaryImageTag`. */
	tag?: string | null;
	/** Default 90. */
	quality?: number;
}

/** A user's avatar from the Jellyfin server, requested at the size it is shown at. */
export function UserImage({
	userId,
	tag,
	quality = 90,
	fit = "cover",
	...props
}: UserImageProps) {
	const api = useApiInContext((s) => s.api);

	const src =
		api && userId
			? (size: ImageSize) => {
					const params = new URLSearchParams({ quality: String(quality) });
					if (tag) params.set("tag", tag);
					for (const [key, value] of Object.entries(getSizeParams(size, fit))) {
						if (value) params.set(key, String(value));
					}
					return `${api.basePath}/Users/${userId}/Images/Primary?${params}`;
				}
			: null;

	return <Image src={src} fit={fit} {...props} />;
}

export default ItemImage;
