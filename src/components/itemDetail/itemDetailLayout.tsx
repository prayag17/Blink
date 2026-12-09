import {
	type BaseItemDto,
	BaseItemKind,
} from "@jellyfin/sdk/lib/generated-client";
import { motion } from "motion/react";
import React, { type ReactNode, useEffect, useRef } from "react";
import LikeButton from "@/components/buttons/likeButton";
import MarkPlayedButton from "@/components/buttons/markPlayedButton";
import TrailerButton from "@/components/buttons/trailerButton";
import IconLink, { getProviderIcon, TMDB_ICON } from "@/components/iconLink";
import ItemHeader from "@/components/itemHeader";
import ShowMoreText from "@/components/showMoreText";
import { getBackdropSource } from "@/utils/methods/getItemHeroImages";
import { useApiInContext } from "@/utils/store/api";
import { useBackdropStore } from "@/utils/store/backdrop";
import { useBackdropPreferences } from "@/utils/store/backdropPreferences";
import { useCentralStore } from "@/utils/store/central";
import type MediaQualityInfo from "@/utils/types/mediaQualityInfo";
import { morphTarget, pageMountInitial } from "@/utils/viewTransition";

import "./itemDetail.scss";

/** TMDB page paths by item type; other types (seasons, episodes) need more than an id. */
const tmdbPaths: Partial<Record<BaseItemKind, string>> = {
	[BaseItemKind.Movie]: "movie",
	[BaseItemKind.Series]: "tv",
	[BaseItemKind.Person]: "person",
	[BaseItemKind.BoxSet]: "collection",
};

/**
 * The server's external links, plus a TMDB link built from the item's TMDB id
 * when the server doesn't send one.
 */
const getExternalLinks = (item: BaseItemDto) => {
	const links = (item.ExternalUrls ?? []).flatMap((link) =>
		link.Url && link.Name ? [{ name: link.Name, url: link.Url }] : [],
	);
	const tmdbId = item.ProviderIds?.Tmdb;
	const tmdbPath = item.Type ? tmdbPaths[item.Type] : undefined;
	const hasTmdb = links.some(
		(link) => getProviderIcon(link.name, link.url) === TMDB_ICON,
	);
	if (tmdbId && tmdbPath && !hasTmdb) {
		links.push({
			name: "TMDB",
			url: `https://www.themoviedb.org/${tmdbPath}/${encodeURIComponent(tmdbId)}`,
		});
	}
	return links;
};

export const ExternalLinks = ({ item }: { item: BaseItemDto }) => (
	<div className="item-detail-external-links">
		{getExternalLinks(item).map((link) => (
			<IconLink key={link.url} url={link.url} name={link.name} />
		))}
	</div>
);

/** Blurhash of the backdrop the header shows (none when its tag is unknown). */
const getDefaultBackdropHash = (
	item: BaseItemDto,
	seasonBackdrops: boolean,
) => {
	const tag = getBackdropSource(item, seasonBackdrops)?.tag;
	return (tag && item.ImageBlurHashes?.Backdrop?.[tag]) || "";
};

type ItemDetailLayoutProps = {
	item: BaseItemDto;
	/** CSS modifier, rendered as `item-<variant>`. */
	variant: "default" | "episode" | "series" | "boxset" | "person";
	mediaQualityInfo?: MediaQualityInfo;
	backdropSrc?: string | null;
	/** Blurhash for the app backdrop; defaults to the item's (or an episode's series) backdrop. */
	backdropHash?: string;
	/** Play button area; omitted for items that can't be played (people). */
	playButton?: ReactNode;
	showTrailer?: boolean;
	showMarkPlayed?: boolean;
	/** Extra content under the overview in the main column. */
	main?: ReactNode;
	/** Right-hand column next to the overview. */
	aside?: ReactNode;
	/** Sections rendered below the overview. */
	children?: ReactNode;
};

const ItemDetailLayout = ({
	item,
	variant,
	mediaQualityInfo,
	backdropSrc,
	backdropHash,
	playButton,
	showTrailer = true,
	showMarkPlayed = true,
	main,
	aside,
	children,
}: ItemDetailLayoutProps) => {
	const api = useApiInContext((s) => s.api);
	const user = useCentralStore((s) => s.currentUser);
	const containerRef = useRef<HTMLDivElement | null>(null);
	const queryKey = ["item", item.Id ?? ""];

	const setBackdrop = useBackdropStore((s) => s.setBackdrop);
	const seasonBackdrops = useBackdropPreferences((s) => s.seasonBackdrops);
	const hash = backdropHash ?? getDefaultBackdropHash(item, seasonBackdrops);
	useEffect(() => {
		setBackdrop(hash);
	}, [hash, setBackdrop]);

	return (
		<motion.div
			key={item.Id}
			initial={pageMountInitial}
			animate={{ opacity: 1 }}
			transition={{ duration: 0.3, ease: "easeInOut" }}
			className={`scrollY padded-top flex flex-column item item-detail-page item-${variant}`}
			ref={containerRef}
		>
			<ItemHeader
				item={item}
				api={api}
				mediaQualityInfo={mediaQualityInfo}
				scrollTargetRef={containerRef}
				backdropSrc={backdropSrc}
			>
				<div
					className="item-hero-buttons-container"
					{...morphTarget("actions", item.Id)}
				>
					<div className="flex flex-row" style={{ width: "100%" }}>
						{playButton}
					</div>
					<div className="flex flex-row" style={{ gap: "1em" }}>
						{showTrailer && item.RemoteTrailers && (
							<TrailerButton
								trailerItem={item.RemoteTrailers}
								disabled={item.RemoteTrailers.length === 0}
							/>
						)}
						<LikeButton
							itemName={item.Name}
							itemId={item.Id}
							queryKey={queryKey}
							isFavorite={item.UserData?.IsFavorite}
							userId={user?.Id}
						/>
						{showMarkPlayed && (
							<MarkPlayedButton
								itemName={item.Name}
								itemId={item.Id}
								queryKey={queryKey}
								isPlayed={item.UserData?.Played}
								userId={user?.Id}
							/>
						)}
					</div>
				</div>
			</ItemHeader>
			<div className={aside ? "item-detail" : "item-detail single"}>
				<div className="fullWidth">
					{(item.Taglines?.length ?? 0) > 0 && (
						<p className="mb-4 text-2xl font-light">{item.Taglines?.[0]}</p>
					)}
					<ShowMoreText content={item.Overview ?? ""} collapsedLines={4} />
					{main}
				</div>
				{aside && <div className="fullWidth">{aside}</div>}
			</div>
			{children}
		</motion.div>
	);
};

export default ItemDetailLayout;
