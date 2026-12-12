import type { Api } from "@jellyfin/sdk";
import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import React from "react";
import LikeButton from "@/components/buttons/likeButton";
import { ItemImage } from "@/components/image/itemImage";
import { getItemQueryOptions } from "@/utils/queries/items";
import { useCentralStore } from "@/utils/store/central";
import { useTranslation } from "@/i18n";

interface PlayerInfoProps {
	item: BaseItemDto | undefined | null;
	api: Api | undefined;
	/** Opens the full-screen player. */
	onOpen: () => void;
}

const PlayerInfo = ({ item, api, onOpen }: PlayerInfoProps) => {
	const { t } = useTranslation();
	const user = useCentralStore((s) => s.currentUser);
	// Fresh user data so the like button reflects changes immediately.
	const itemDetails = useQuery({
		...getItemQueryOptions(item?.Id ?? "", api, user?.Id),
		enabled: Boolean(item?.Id && api && user?.Id),
	});

	if (!api || !item) return null;

	const artists = item.ArtistItems?.length
		? item.ArtistItems
		: (item.AlbumArtists ?? []);

	return (
		<div className="audio-player-info">
			<button
				type="button"
				className="audio-player-image-container"
				onClick={onOpen}
				aria-label={t("player.open")}
			>
				<span className="material-symbols-rounded audio-player-image-icon">
					music_note
				</span>
				<ItemImage
					alt=""
					className="audio-player-image"
					itemId={item.ImageTags?.Primary ? item.Id : item.AlbumId}
					tag={item.ImageTags?.Primary ?? item.AlbumPrimaryImageTag}
					quality={85}
					animation="fade"
				/>
				<span className="material-symbols-rounded audio-player-image-expand">
					expand_less
				</span>
			</button>
			<div className="audio-player-info-text">
				<button
					type="button"
					className="audio-player-info-title text-sm font-medium"
					title={item.Name ?? undefined}
					onClick={onOpen}
				>
					{item.Name}
				</button>
				<span className="audio-player-info-artist block truncate text-xs">
					{artists.map((artist, index) => (
						<React.Fragment key={artist.Id ?? artist.Name}>
							{index > 0 && ", "}
							{artist.Id ? (
								<Link to="/music/artist/$id" params={{ id: artist.Id }}>
									{artist.Name}
								</Link>
							) : (
								artist.Name
							)}
						</React.Fragment>
					))}
				</span>
			</div>
			<LikeButton
				itemId={item.Id ?? undefined}
				itemName={item.Name}
				isFavorite={
					itemDetails.data?.UserData?.IsFavorite ?? item.UserData?.IsFavorite
				}
				queryKey={["item", item.Id ?? ""]}
				userId={user?.Id}
			/>
		</div>
	);
};

export default PlayerInfo;
