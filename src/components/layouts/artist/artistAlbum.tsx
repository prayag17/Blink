import {
	type BaseItemDto,
	SortOrder,
	type UserDto,
} from "@jellyfin/sdk/lib/generated-client";

import { getLibraryApi } from "@jellyfin/sdk/lib/utils/api/library-api";
import { useQuery } from "@tanstack/react-query";
import React from "react";
import LikeButton from "../../buttons/likeButton";
import PlayButton from "../../buttons/playButton";

import "./albumArtist.scss";
import { Link } from "@tanstack/react-router";
import AlbumMusicTrack from "@/components/albumMusicTrack";
import { ItemImage } from "@/components/image/itemImage";
import { useTranslation } from "@/i18n";
import { useApiInContext } from "@/utils/store/api";

type ArtistAlbumProps = {
	user: UserDto;
	album: BaseItemDto;
	boxProps?: object;
};

export const ArtistAlbum = ({ user, album, boxProps }: ArtistAlbumProps) => {
	const { t } = useTranslation();
	const api = useApiInContext((s) => s.api);
	const albumTracks = useQuery({
		queryKey: ["artist", "album", album.Id],
		queryFn: async () => {
			if (!api) return null;
			const result = await getLibraryApi(api).getItems({
				userId: user.Id,
				parentId: album.Id,
				sortOrder: [SortOrder.Ascending],
				sortBy: ["IndexNumber"],
			});
			return result.data;
		},

		networkMode: "always",
	});

	return (
		<div style={{ marginBottom: "3em" }} {...boxProps}>
			<div
				style={{
					display: "flex",
					flexDirection: "row",
					gap: "1em",
					marginBottom: "1em",
				}}
			>
				{!!album.ImageTags?.Primary && (
					<div className="album-image">
						<ItemImage
							alt={album.Name ?? t("common.albumImage")}
							itemId={album.Id}
							tag={album.ImageTags.Primary}
							blurhash={
								album.ImageBlurHashes?.Primary?.[album.ImageTags.Primary]
							}
							quality={96}
							// Above the icon placeholder.
							style={{ zIndex: 2 }}
						/>
						<div className="album-image-icon-container">
							<span
								className="material-symbols-rounded album-image-icon"
								style={{ fontSize: "8em" }}
							>
								album
							</span>
						</div>
					</div>
				)}
				<div
					className="flex flex-column"
					style={{
						alignItems: "flex-start",
						justifyContent: "space-between",
						padding: "1em 0",
					}}
				>
					<div className="flex flex-column">
						<p className="text-2xl font-light opacity-60">
							{album.ProductionYear}
						</p>
						<Link
							to="/music/album/$id"
							params={{ id: album.Id ?? "" }}
							className="text-white no-underline"
						>
							<h3 className="text-4xl text-white">{album.Name}</h3>
						</Link>
					</div>
					<div
						className=" flex flex-row"
						style={{
							gap: "1em",
							alignItems: "center",
						}}
					>
						<PlayButton
							audio
							item={album}
							itemType={album.Type ?? "MusicAlbum"}
							userId={user.Id}
						/>

						<LikeButton
							itemName={album.Name}
							key={album.Id}
							queryKey={[
								"item",
								album.ParentBackdropItemId ?? "",
								"artist",
								"discography",
							]}
							isFavorite={album.UserData?.IsFavorite}
							itemId={album.Id}
							userId={user.Id}
						/>
					</div>
				</div>
			</div>

			{albumTracks.isSuccess && (albumTracks.data?.Items?.length ?? 0) > 0 && (
				<div>
					<div className="item-info-track header">
						<span className="material-symbols-rounded index">tag</span>
						<p className="text-base">{t("common.title")}</p>
						<p className="text-base">{t("common.duration")}</p>
					</div>
					{albumTracks.data?.Items?.map((track, index) => (
						<AlbumMusicTrack
							track={track}
							trackIndex={index}
							musicTracks={albumTracks.data}
							key={track.Id}
						/>
					))}
				</div>
			)}
		</div>
	);
};
