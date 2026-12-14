import React from "react";
import { getRuntimeMusic } from "../../utils/date/time";
import { useAudioPlayback } from "../../utils/store/audioPlayback";
import LikeButton from "../buttons/likeButton";
import PlayButton from "../buttons/playButton";
import "./musicTrack.scss";
import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client";
import { Link } from "@tanstack/react-router";
import { ItemImage } from "@/components/image/itemImage";
import { useTranslation } from "@/i18n";
import lyrics_icon from "../../assets/icons/lyrics.svg";

/**
 * @description Music Track element displayed in ArtistTitlePage and Songs library
 */
const MusicTrack = ({
	item,
	queryKey,
	userId,
	playlistItem = false,
	playlistItemId,
	trackIndex,
	className = "",
}: {
	item: BaseItemDto;
	queryKey: string[];
	userId?: string | undefined;
	playlistItem?: boolean;
	playlistItemId?: string;
	trackIndex?: number;
	className?: string;
}) => {
	const { t } = useTranslation();
	const [currentTrackItem] = useAudioPlayback((state) => [state.item]);
	const hasOwnImage = Object.keys(item.ImageTags ?? {}).length > 0;

	return (
		<div className={`music-track ${className}`}>
			<div className="music-track-image">
				<div className="music-track-icon">
					<span className="material-symbols-rounded text-[2em]">
						music_note
					</span>
				</div>
				<ItemImage
					alt={item.Name ?? "Music Track"}
					itemId={hasOwnImage ? item.Id : item.AlbumId}
					tag={
						hasOwnImage ? item.ImageTags?.Primary : item.AlbumPrimaryImageTag
					}
					quality={70}
					hideWhenOutOfView
				/>
				<div className="music-track-image-overlay">
					<PlayButton
						item={item}
						itemType="Audio"
						userId={userId}
						size="small"
						iconOnly
						audio
						playlistItem={playlistItem}
						playlistItemId={playlistItemId}
						trackIndex={trackIndex}
					/>
				</div>
			</div>
			<div className="music-track-info">
				<p
					className={
						item.Id === currentTrackItem?.Id
							? "text-base text-primary"
							: "text-base text-white"
					}
				>
					{item.Name}
				</p>

				<div
					style={{
						display: "flex",
						opacity: 0.8,
					}}
				>
					{item.HasLyrics && (
						<img
							src={lyrics_icon}
							alt={t("common.lyrics")}
							className="music-track-info-lyrics"
						/>
					)}
					{item.ArtistItems?.map((artist, index) => (
						<span
							style={{ display: "inline-flex", alignItems: "center" }}
							key={artist.Id}
						>
							<Link
								className="text-sm font-normal text-white no-underline"
								to="/music/artist/$id"
								params={{ id: artist.Id ?? "" }}
							>
								{artist.Name}
							</Link>
							{index !== (item.ArtistItems?.length ?? 0) - 1 && (
								<span
									style={{
										whiteSpace: "pre",
									}}
								>
									,{" "}
								</span>
							)}
						</span>
					))}
				</div>
			</div>
			<p className="text-base">{getRuntimeMusic(item.RunTimeTicks ?? 0)}</p>
			<LikeButton
				itemId={item.Id}
				isFavorite={item.UserData?.IsFavorite}
				queryKey={queryKey}
				userId={userId}
				itemName={item.Name}
			/>
		</div>
	);
};

export default MusicTrack;
