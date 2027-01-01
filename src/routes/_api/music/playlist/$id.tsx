import { BaseItemKind } from "@jellyfin/sdk/lib/generated-client";
import { getLibraryApi } from "@jellyfin/sdk/lib/utils/api/library-api";
import { getPlaylistApi } from "@jellyfin/sdk/lib/utils/api/playlist-api";
import { useQuery } from "@tanstack/react-query";
import React, { useEffect } from "react";

import { Card } from "@/components/card/card";
import CardScroller from "@/components/cardScroller/cardScroller";
import { ErrorNotice } from "@/components/notices/errorNotice/errorNotice";
import { useBackdropStore } from "@/utils/store/backdrop";
import "./playlist.scss";
import { createFileRoute } from "@tanstack/react-router";
import { createPortal } from "react-dom";
import AlbumMusicTrack from "@/components/albumMusicTrack";
import LikeButton from "@/components/buttons/likeButton";
import PlayButton from "@/components/buttons/playButton";
import Image from "@/components/image";
import ShowMoreText from "@/components/showMoreText";
import TagChip from "@/components/tagChip";
import { Spinner } from "@/components/ui/spinner";
import { getTypeIcon } from "@/components/utils/iconsCollection";
import { useTranslation } from "@/i18n";
import { getRuntimeCompact } from "@/utils/date/time";
import getPosterUrl from "@/utils/methods/getPosterUrl";
import { useCentralStore } from "@/utils/store/central";
import { morphTarget } from "@/utils/viewTransition";

export const Route = createFileRoute("/_api/music/playlist/$id")({
	component: PlaylistTitlePage,
});

function PlaylistTitlePage() {
	const { t } = useTranslation();
	const { id } = Route.useParams();
	const api = Route.useRouteContext().api;

	const user = useCentralStore((s) => s.currentUser);

	const item = useQuery({
		queryKey: ["item", id],
		queryFn: async () => {
			if (!api) return null;
			const result = await getLibraryApi(api).getItem({
				userId: user?.Id,
				itemId: id,
			});
			return result.data;
		},
		enabled: !!user?.Id,
		networkMode: "always",
		refetchOnWindowFocus: true,
	});

	const similarItems = useQuery({
		queryKey: ["item", id, "similarItem"],
		queryFn: async () => {
			if (!api) return null;
			if (!item.data?.Id) return null;
			const result = await getLibraryApi(api).getSimilarAlbums({
				userId: user?.Id,
				itemId: item.data.Id,
				limit: 16,
			});
			return result.data;
		},
		enabled: item.isSuccess,
		networkMode: "always",
		refetchOnWindowFocus: true,
	});

	const musicTracks = useQuery({
		queryKey: ["item", id, "musicTracks"],
		queryFn: async () => {
			if (!api) return null;
			if (!item.data?.Id) return null;
			const result = await getPlaylistApi(api).getPlaylistItems({
				userId: user?.Id,
				playlistId: item.data.Id,
			});
			return result.data;
		},
		enabled: item.isSuccess,
		networkMode: "always",
	});

	// Select the function itself: an array selector returns a new reference on
	// every render, which this (non-shallow) store treats as a change and loops.
	const setAppBackdrop = useBackdropStore((state) => state.setBackdrop);

	useEffect(() => {
		if (item.isSuccess) {
			setAppBackdrop("");
		}
	}, []);

	if (item.isPending || similarItems.isPending) {
		return (
			<div className="flex h-screen w-full items-center justify-center">
				<Spinner className="size-10 text-primary" />
			</div>
		);
	}
	if (item.isSuccess && item.data && similarItems.isSuccess) {
		return (
			<div key={id} className="scrollY padded-top item item-playlist">
				<div className="item-info">
					<h1 className="item-info-name text-5xl">{item.data?.Name}</h1>
					<div className="flex flex-align-center item-info-playlist-info">
						<p className="opacity-07">
							{(musicTracks.data?.TotalRecordCount ?? 0) > 1
								? `${musicTracks.data?.TotalRecordCount} songs`
								: "Single"}
						</p>
						<p className="opacity-07">
							{getRuntimeCompact(item.data.CumulativeRunTimeTicks ?? 0)}
						</p>
					</div>
					<div className="item-info-buttons">
						<PlayButton
							item={item.data}
							audio
							itemType={item.data.Type ?? "Playlist"}
							userId={user?.Id}
						/>
						<LikeButton
							itemId={item.data.Id}
							isFavorite={item.data.UserData?.IsFavorite}
							queryKey={["item"]}
							userId={user?.Id}
							itemName={item.data.Name}
						/>
					</div>
					<div className="item-info-track-container ">
						<div>
							<div className="item-info-track header">
								<span className="material-symbols-rounded index">tag</span>
								<span className="text-base">{t("common.title")}</span>
								<span className="text-base">{t("common.duration")}</span>
							</div>
							{musicTracks.data?.Items?.map((track, index) => (
								<AlbumMusicTrack
									key={track.Id}
									track={track}
									trackIndex={index}
									musicTracks={musicTracks.data}
								/>
							))}
						</div>
					</div>
				</div>
				{createPortal(
					<div className="item-info-sidebar">
						<div
							className="item-info-sidebar-image-container"
							{...morphTarget("poster", item.data.Id)}
						>
							{item.data.ImageTags?.Primary ? (
								<Image
									// Same URL a card preloads on click, so a morph finds it decoded.
									layout="intrinsic"
									className="item-info-sidebar-image"
									alt={item.data.Name ?? "Playlist"}
									src={
										api &&
										getPosterUrl(
											api,
											item.data.Id ?? "",
											item.data.ImageTags.Primary,
										)
									}
									priority
								/>
							) : (
								<div className="item-info-sidebar-icon">
									{getTypeIcon("Playlist")}
								</div>
							)}
						</div>
						<div
							className="flex flex-align-center"
							style={{ gap: "1em", flexWrap: "wrap" }}
						>
							{item.data.GenreItems?.map((genre) => (
								<TagChip label={genre.Name ?? "genre"} key={genre.Id} />
							))}
						</div>
						<div className="item-info-sidebar-overview">
							<ShowMoreText
								content={item.data.Overview ?? ""}
								collapsedLines={4}
							/>
						</div>
					</div>,
					document.body,
				)}
				{(similarItems.data?.TotalRecordCount ?? 0) > 0 && (
					<CardScroller
						title={t("item.youMightAlsoLike")}
						displayCards={5}
						disableDecoration
					>
						{similarItems.data?.Items?.map((similar) => {
							return (
								<Card
									key={similar.Id}
									item={similar}
									seriesId={similar.SeriesId}
									cardTitle={
										similar.Type === BaseItemKind.Episode
											? similar.SeriesName
											: similar.Name
									}
									imageType={"Primary"}
									cardCaption={
										similar.Type === BaseItemKind.Episode
											? `S${similar.ParentIndexNumber}:E${similar.IndexNumber} - ${similar.Name}`
											: similar.Type === BaseItemKind.Series
												? `${similar.ProductionYear} - ${
														similar.EndDate
															? new Date(similar.EndDate).toLocaleString([], {
																	year: "numeric",
																})
															: "Present"
													}`
												: similar.ProductionYear
									}
									cardType={"square"}
									queryKey={["item", id, "similarItem"]}
									userId={user?.Id}
								/>
							);
						})}
					</CardScroller>
				)}
			</div>
		);
	}
	if (item.isError || similarItems.isError) {
		return <ErrorNotice />;
	}
}

export default PlaylistTitlePage;
