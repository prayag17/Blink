import {
	type BaseItemDto,
	BaseItemKind,
	ItemFields,
} from "@jellyfin/sdk/lib/generated-client";
import { getLibraryApi } from "@jellyfin/sdk/lib/utils/api/library-api";
import { getShowApi } from "@jellyfin/sdk/lib/utils/api/show-api";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { motion } from "motion/react";
import React from "react";
import LikeButton from "@/components/buttons/likeButton";
import MarkPlayedButton from "@/components/buttons/markPlayedButton";
import PlayButton from "@/components/buttons/playButton";
import { Card } from "@/components/card/card";
import CardScroller from "@/components/cardScroller/cardScroller";
import { ItemImage } from "@/components/image/itemImage";
import EpisodeSkeleton from "@/components/skeleton/episode";
import { SeasonSelectorSkeleton } from "@/components/skeleton/seasonSelector";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from "@/i18n";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { getRuntimeCompact, getRuntimeMusic } from "@/utils/date/time";
import useDefaultSeason from "@/utils/hooks/useDefaultSeason";
import getImageUrlsApi from "@/utils/methods/getImageUrlsApi";
import {
	getSeasonsQueryOptions,
	getSpecialFeaturesQueryOptions,
} from "@/utils/queries/itemDetail";
import { useApiInContext } from "@/utils/store/api";
import { useBackdropPreferences } from "@/utils/store/backdropPreferences";
import { useCentralStore } from "@/utils/store/central";
import CastAndCrew from "../castAndCrew";
import ItemDetailLayout, { ExternalLinks } from "../itemDetailLayout";
import SimilarItems from "../similarItems";

const itemRoute = getRouteApi("/_api/item/$id");

const getEpisodeDateString = (date: Date) =>
	new Intl.DateTimeFormat(navigator.language ?? "en-US", {
		dateStyle: "full",
	}).format(date);

const SeriesView = ({ item }: { item: BaseItemDto }) => {
	const { t } = useTranslation();
	const api = useApiInContext((s) => s.api);
	const user = useCentralStore((s) => s.currentUser);
	const navigate = useNavigate();
	const id = item.Id ?? "";

	const seasons = useQuery(getSeasonsQueryOptions(api, user?.Id, id));
	const specialFeatures = useQuery(
		getSpecialFeaturesQueryOptions(api, user?.Id, id),
	);

	const { season: requestedSeasonId } = itemRoute.useSearch();
	const [currentSeason, setCurrentSeason] = useDefaultSeason(
		seasons,
		id,
		requestedSeasonId,
	);
	const currentSeasonId = seasons.data?.Items?.[currentSeason]?.Id;

	const currentSeasonItem = useQuery({
		queryKey: ["item", id, "season", currentSeason],
		queryFn: async () => {
			if (!api || !currentSeasonId) return null;
			const result = await getLibraryApi(api).getItem({
				userId: user?.Id,
				itemId: currentSeasonId,
			});
			return result.data;
		},
		enabled: seasons.isSuccess,
		networkMode: "always",
		refetchOnWindowFocus: true,
	});

	const episodes = useQuery({
		queryKey: ["item", id, "season", currentSeason, "episodes"],
		queryFn: async () => {
			if (!api) return null;
			const result = await getShowApi(api).getEpisodes({
				userId: user?.Id,
				seriesId: id,
				seasonId: currentSeasonId,
				fields: [ItemFields.Overview],
				isMissing: false,
			});
			return result.data;
		},
		enabled: seasons.isSuccess,
		networkMode: "always",
		refetchOnWindowFocus: true,
	});

	// Prefer the selected season's backdrop over the series one, unless
	// season backdrops are turned off in settings.
	const seasonBackdrops = useBackdropPreferences((s) => s.seasonBackdrops);
	const season = currentSeasonItem.data;
	const backdropOwner =
		seasonBackdrops && season?.BackdropImageTags?.length ? season : item;
	const backdropTag = backdropOwner.BackdropImageTags?.[0];
	const backdropSrc =
		api && backdropTag
			? getImageUrlsApi(api).getItemImageUrlById(
					backdropOwner.Id ?? "",
					"Backdrop",
					{ tag: backdropTag },
				)
			: undefined;
	const backdropHash =
		(backdropTag && backdropOwner.ImageBlurHashes?.Backdrop?.[backdropTag]) ||
		"";

	return (
		<ItemDetailLayout
			item={item}
			variant="series"
			backdropSrc={backdropSrc}
			backdropHash={backdropHash}
			playButton={
				<PlayButton
					item={item}
					itemType={BaseItemKind.Series}
					userId={user?.Id}
					fullWidth
					morphRole="target"
				/>
			}
			main={<ExternalLinks item={item} />}
		>
			{seasons.isPending ? (
				<SeasonSelectorSkeleton />
			) : (
				<div className="item-series-seasons-container">
					<div
						style={{
							display: "flex",
							width: "100%",
							alignItems: "center",
							justifyContent: "space-between",
							paddingBottom: " 0.5em",
						}}
					>
						<div className="flex items-center gap-4">
							<h2 className="text-2xl">
								{seasons.data?.Items?.[currentSeason]?.Name}
							</h2>
							<Badge
								variant="secondary"
								className="h-8 min-w-8 text-sm [&>svg]:size-4!"
							>
								{episodes.isPending ? (
									<Spinner />
								) : (
									episodes.data?.TotalRecordCount
								)}
							</Badge>
						</div>
						<div style={{ display: "flex", gap: "0.75em" }}>
							{season && (
								<>
									<LikeButton
										itemId={season.Id}
										isFavorite={season.UserData?.IsFavorite}
										queryKey={["item", id]}
										userId={user?.Id}
										itemName={season.Name}
									/>
									<MarkPlayedButton
										itemId={season.Id}
										isPlayed={season.UserData?.Played}
										queryKey={["item", id]}
										userId={user?.Id}
										itemName={season.Name}
									/>
								</>
							)}
							<Select
								value={String(currentSeason)}
								onValueChange={(value) => {
									const seasonIndex = Number(value);
									if (Number.isFinite(seasonIndex)) {
										setCurrentSeason(seasonIndex);
										sessionStorage.setItem(
											`season-${id}`,
											seasonIndex.toString(),
										);
									}
								}}
							>
								<SelectTrigger aria-label="Season">
									<SelectValue />
								</SelectTrigger>
								<SelectContent position="popper" align="end">
									<SelectGroup>
										{seasons.data?.Items?.map((seasonItem, index) => (
											<SelectItem key={seasonItem.Id} value={String(index)}>
												{seasonItem.Name}
											</SelectItem>
										))}
									</SelectGroup>
								</SelectContent>
							</Select>
						</div>
					</div>
					<Separator />
					<div className="item-detail-episode-container">
						{episodes.isPending ? (
							<EpisodeSkeleton />
						) : (
							episodes.data?.Items?.map((episode) => (
								<motion.div
									key={episode.Id}
									onClick={() =>
										navigate({
											to: "/item/$id",
											params: { id: episode.Id ?? "" },
											search: { type: BaseItemKind.Episode },
										})
									}
									initial={{ transform: "translateY(10px)", opacity: 0 }}
									whileInView={{ opacity: 1, transform: "translateY(0px)" }}
									viewport={{ once: true }}
									transition={{ duration: 0.2, ease: "backInOut" }}
									style={{ width: "100%" }}
									className="item-detail-episode"
								>
									<p className="text-center text-base">
										{episode.IndexNumberEnd
											? `${episode.IndexNumber} / ${episode.IndexNumberEnd}`
											: (episode.IndexNumber ?? 0)}
									</p>
									<div
										className={
											episode.UserData?.Played
												? "item-detail-episode-image-container watched"
												: "item-detail-episode-image-container"
										}
									>
										<div className="item-detail-episode-image-overlay">
											<PlayButton
												item={episode}
												itemType={BaseItemKind.Episode}
												userId={user?.Id}
												size="medium"
												variant="contrast"
												iconOnly
											/>
										</div>
										<div className="item-detail-episode-image-icon-container">
											<span className="material-symbols-rounded item-detail-episode-image-icon">
												tv_gen
											</span>
										</div>
										<ItemImage
											alt={episode.Name ?? ""}
											itemId={episode.Id}
											tag={episode.ImageTags?.Primary}
											blurhash={
												episode.ImageTags?.Primary
													? episode.ImageBlurHashes?.Primary?.[
															episode.ImageTags.Primary
														]
													: undefined
											}
											className="item-detail-episode-image"
											hideWhenOutOfView
										/>
										{(episode.UserData?.PlaybackPositionTicks ?? 0) > 0 && (
											<div className="card-progress-container">
												<div
													className="card-progress"
													style={{
														width: `${episode.UserData?.PlayedPercentage}%`,
													}}
												/>
											</div>
										)}
									</div>
									<div className="item-detail-episode-info">
										<p className="text-base">{episode.Name}</p>
										<div
											className="flex flex-row flex-align-center"
											style={{ gap: "0.5em" }}
										>
											{episode.PremiereDate && (
												<Badge variant="secondary">
													{getEpisodeDateString(new Date(episode.PremiereDate))}
												</Badge>
											)}
											<span className="text-xs">
												{getRuntimeCompact(episode.RunTimeTicks ?? 0)}
											</span>
										</div>
										<p className="line-clamp-2 w-full text-xs opacity-70">
											{episode.Overview}
										</p>
									</div>
									<div
										className="item-detail-episode-buttons"
										onClick={(e) => e.stopPropagation()}
									>
										<LikeButton
											itemId={episode.Id}
											itemName={episode.Name}
											isFavorite={episode.UserData?.IsFavorite}
											queryKey={["item", id]}
											userId={user?.Id}
										/>
										<MarkPlayedButton
											itemId={episode.Id}
											itemName={episode.Name}
											isPlayed={episode.UserData?.Played}
											queryKey={["item", id]}
											userId={user?.Id}
										/>
									</div>
								</motion.div>
							))
						)}
					</div>
				</div>
			)}
			<CastAndCrew people={item.People} />
			{(specialFeatures.data?.length ?? 0) > 0 && (
				<CardScroller
					title={t("item.specialFeatures")}
					displayCards={7}
					disableDecoration
				>
					{specialFeatures.data?.map((special) => (
						<Card
							key={special.Id}
							item={special}
							seriesId={special.SeriesId}
							cardTitle={special.Name}
							imageType="Primary"
							cardCaption={getRuntimeMusic(special.RunTimeTicks ?? 0)}
							cardType="portrait"
							queryKey={["item", id, "similarItem"]}
							userId={user?.Id}
							onClick={() => {}}
						/>
					))}
				</CardScroller>
			)}
			<SimilarItems item={item} />
		</ItemDetailLayout>
	);
};

export default SeriesView;
