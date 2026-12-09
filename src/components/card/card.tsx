/** @format */

import {
	type BaseItemDto,
	BaseItemKind,
	type ImageType,
} from "@jellyfin/sdk/lib/generated-client";
import { useNavigate } from "@tanstack/react-router";
import React, { memo, type Ref, useCallback } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { useInView } from "react-intersection-observer";
import { useApiInContext } from "@/utils/store/api";
import LikeButton from "../buttons/likeButton";
import MarkPlayedButton from "../buttons/markPlayedButton";
import PlayButton from "../buttons/playButton";
import { getTypeIcon } from "../utils/iconsCollection";
import "./card.scss";
import getPosterUrl from "@/utils/methods/getPosterUrl";
import { getItemLinkOptions } from "@/utils/navigation/itemLink";
import {
	getMorphItemId,
	morphFrom,
	morphSource,
	preloadImage,
} from "@/utils/viewTransition";
import { ItemImage, UserImage } from "../image/itemImage";

interface CardProps {
	item: BaseItemDto;
	cardTitle: string | undefined | null;
	cardCaption?: string | null | number;
	imageType?: ImageType;
	cardType: "square" | "thumb" | "portrait";
	queryKey?: string[];
	userId?: string;
	seriesId?: string | null;
	hideText?: boolean;
	onClick?: () => void;
	disableOverlay?: boolean;
	overrideIcon?: any;
	skipInView?: boolean;
}

const CardContent = ({
	item,
	cardTitle,
	cardCaption,
	imageType = "Primary",
	cardType = "square",
	queryKey,
	userId,
	seriesId,
	hideText = false,
	onClick,
	disableOverlay = false,
	overrideIcon,
	inView,
	eager = false,
	forwardedRef,
}: CardProps & {
	inView: boolean;
	/** Show the image at once instead of when scrolled into view. */
	eager?: boolean;
	forwardedRef?: Ref<HTMLDivElement>;
}) => {
	const api = useApiInContext((s) => s.api);
	const navigate = useNavigate();

	const imageItemId = seriesId ? item.SeriesId : (item.AlbumId ?? item.Id);
	const imageTag = getImageTag(item, imageItemId, imageType);
	const imageProps = {
		alt: item.Name ?? "blink",
		className: "card-image",
		hideWhenOutOfView: !eager,
		priority: eager,
	};

	const defaultOnClick = useCallback(
		(e: React.MouseEvent<HTMLDivElement>) => {
			if (item?.Id) {
				const posterTag = item.ImageTags?.Primary;
				if (api && posterTag) {
					preloadImage(getPosterUrl(api, item.Id, posterTag));
				}
				// The poster expands into the item page's poster.
				morphFrom("card", e.currentTarget, item.Id);
				navigate(getItemLinkOptions(item.Id, item?.Type, item?.SeriesId));
			}
		},
		[api, item?.Id, item?.Type, item?.ImageTags?.Primary, navigate],
	);

	return (
		<div
			className="card"
			data-vt-origin="card"
			ref={forwardedRef}
			onClick={onClick || defaultOnClick}
		>
			<div
				className={`card-image-container ${cardType}`}
				{...morphSource("poster", item.Id)}
			>
				<ErrorBoundary fallback={null}>
					<div
						className="card-indicator check"
						style={{
							opacity: item.UserData?.Played ? 1 : 0,
						}}
					>
						<div className="material-symbols-rounded">done</div>
					</div>
					<div
						className={"card-indicator text"}
						style={{
							opacity: item.UserData?.UnplayedItemCount ? 1 : 0,
						}}
					>
						<span
							style={{
								padding: "0.1em 0.4em",
								fontWeight: 400,
								fontSize: "0.875rem",
								lineHeight: 1.57,
								fontFamily: "inherit",
							}}
						>
							{item.UserData?.UnplayedItemCount}
						</span>
					</div>
				</ErrorBoundary>
				<div className="card-image-icon-container">
					{overrideIcon
						? getTypeIcon(overrideIcon)
						: getTypeIcon(item.Type ?? "universal")}
				</div>
				{overrideIcon === "User" ? (
					<UserImage
						{...imageProps}
						userId={item.Id}
						tag={item.ImageTags?.Primary}
					/>
				) : (
					<ItemImage
						{...imageProps}
						itemId={imageItemId}
						imageType={imageType}
						tag={imageTag}
						blurhash={
							imageTag
								? item.ImageBlurHashes?.[imageType]?.[imageTag]
								: undefined
						}
					/>
				)}
				{inView && !disableOverlay && (
					<div className="card-overlay">
						<PlayButton
							item={item}
							userId={userId}
							itemType={item.Type ?? "Movie"}
							className="card-play-button"
							iconOnly
							audio={
								item.Type === BaseItemKind.MusicAlbum ||
								item.Type === BaseItemKind.Audio ||
								item.Type === BaseItemKind.AudioBook ||
								item.Type === BaseItemKind.Playlist
							}
							playlistItem={item.Type === BaseItemKind.Playlist}
							playlistItemId={item.Id}
						/>
						<LikeButton
							itemId={item.Id}
							itemName={item.Name ?? ""}
							isFavorite={item.UserData?.IsFavorite}
							queryKey={queryKey}
							userId={userId}
						/>
						<MarkPlayedButton
							itemId={item.Id}
							itemName={item.Name ?? ""}
							isPlayed={item.UserData?.Played}
							queryKey={queryKey}
							userId={userId}
						/>
					</div>
				)}
				{(item.UserData?.PlaybackPositionTicks ?? -1) > 0 && (
					<div className="card-progress-container">
						<div
							className="card-progress"
							style={{
								width: `${item.UserData?.PlayedPercentage}%`,
							}}
						/>
					</div>
				)}
			</div>
			<div
				className="card-text-container"
				style={{ display: hideText ? "none" : "block", marginLeft: "0.2em" }}
			>
				<div
					style={{
						marginTop: "8px",
						opacity: 0.9,
						fontSize: "0.875rem",
						fontWeight: 500,
						whiteSpace: "nowrap",
						overflow: "hidden",
						textOverflow: "ellipsis",
					}}
				>
					{cardTitle}
				</div>
				<div
					style={{
						opacity: 0.6,
						fontSize: "0.75rem",
						whiteSpace: "nowrap",
						overflow: "hidden",
						textOverflow: "ellipsis",
					}}
				>
					{cardCaption}
				</div>
			</div>
		</div>
	);
};

/** The tag of the image the card shows, which may be its series' or album's. */
function getImageTag(
	item: BaseItemDto,
	imageItemId: string | null | undefined,
	imageType: ImageType,
) {
	if (!imageItemId) return undefined;
	if (imageItemId === item.Id) return item.ImageTags?.[imageType];
	if (imageItemId === item.SeriesId) {
		if (imageType === "Primary") return item.SeriesPrimaryImageTag;
		if (imageType === "Thumb") return item.SeriesThumbImageTag;
	}
	if (imageItemId === item.AlbumId && imageType === "Primary") {
		return item.AlbumPrimaryImageTag;
	}
	return undefined;
}

const CardWithInView = (props: CardProps) => {
	const { ref, inView } = useInView({
		threshold: 0.1,
	});

	return <CardContent {...props} inView={inView} forwardedRef={ref} />;
};

const CardComponent = (props: CardProps) => {
	// The card a poster is shrinking back into must show its image right away,
	// not after the intersection observer reports in.
	if (
		props.skipInView ||
		(props.item.Id && props.item.Id === getMorphItemId())
	) {
		return <CardContent {...props} inView={true} eager />;
	}
	return <CardWithInView {...props} />;
};

export const Card = memo(CardComponent);
