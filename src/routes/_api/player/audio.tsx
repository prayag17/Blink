import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import React, { useEffect, useState } from "react";
import LikeButton from "@/components/buttons/likeButton";
import { ItemImage } from "@/components/image/itemImage";
import LyricsPanel, {
	getLyricsQueryOptions,
} from "@/components/playback/audioPlayer/components/LyricsPanel";
import PlayerControls from "@/components/playback/audioPlayer/components/PlayerControls";
import PlayerProgress from "@/components/playback/audioPlayer/components/PlayerProgress";
import PlayerVolume from "@/components/playback/audioPlayer/components/PlayerVolume";
import StatsPanel from "@/components/playback/audioPlayer/components/StatsPanel";
import QueueView from "@/components/queue/queueView";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import type { TranslationKey } from "@/i18n";
import { useTranslation } from "@/i18n";
import { secToTicks, ticksToSec } from "@/utils/date/time";
import { getItemQueryOptions } from "@/utils/queries/items";
import { useApiInContext } from "@/utils/store/api";
import {
	setIsMuted,
	setVolume,
	useAudioPlayback,
} from "@/utils/store/audioPlayback";
import { useCentralStore } from "@/utils/store/central";
import useQueue, {
	cycleRepeatMode,
	type RepeatMode,
	shuffleUpcoming,
} from "@/utils/store/queue";

import "./audio.scss";

export const Route = createFileRoute("/_api/player/audio")({
	component: AudioPlayerRoute,
});

const repeatLabels: Record<RepeatMode, TranslationKey> = {
	off: "player.repeat.off",
	all: "player.repeat.all",
	one: "player.repeat.one",
};

/** Artists (linked) and album (linked) for the current track. */
const TrackSubtitle = ({ item }: { item: BaseItemDto }) => {
	const artists = item.ArtistItems?.length
		? item.ArtistItems
		: (item.AlbumArtists ?? []);
	return (
		<p className="audio-now-playing-subtitle truncate text-base">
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
			{item.Album && (
				<>
					{artists.length > 0 && " · "}
					{item.AlbumId ? (
						<Link to="/music/album/$id" params={{ id: item.AlbumId }}>
							{item.Album}
						</Link>
					) : (
						item.Album
					)}
				</>
			)}
		</p>
	);
};

function AudioPlayerRoute() {
	const { t } = useTranslation();
	const api = useApiInContext((s) => s.api);
	const user = useCentralStore((s) => s.currentUser);
	const navigate = useNavigate();
	const [queue, currentTrack, repeatMode] = useQueue((s) => [
		s.tracks,
		s.currentItemIndex,
		s.repeatMode,
	]);
	const [item, audioPlayerRef, volume, isMuted] = useAudioPlayback((s) => [
		s.item,
		s.player.ref,
		s.player.volume,
		s.player.isMuted,
	]);

	const [progress, setProgress] = useState(0);
	const [playing, setPlaying] = useState(false);
	const [statsOpen, setStatsOpen] = useState(false);

	useEffect(() => {
		const player = audioPlayerRef?.current;
		if (!player) return;

		const updateProgress = () => setProgress(player.currentTime);
		const updatePlaying = () => setPlaying(!player.paused);

		player.addEventListener("timeupdate", updateProgress);
		player.addEventListener("play", updatePlaying);
		player.addEventListener("pause", updatePlaying);

		setProgress(player.currentTime);
		setPlaying(!player.paused);

		return () => {
			player.removeEventListener("timeupdate", updateProgress);
			player.removeEventListener("play", updatePlaying);
			player.removeEventListener("pause", updatePlaying);
		};
	}, [audioPlayerRef?.current, item?.Id]);

	// Fresh user data so the like button reflects changes immediately.
	const itemDetails = useQuery({
		...getItemQueryOptions(item?.Id ?? "", api, user?.Id),
		enabled: Boolean(item?.Id && api && user?.Id),
	});
	const lyrics = useQuery(getLyricsQueryOptions(item, api));
	const hasLyrics = (lyrics.data?.Lyrics?.length ?? 0) > 0;

	const handlePlayPause = () => {
		const player = audioPlayerRef?.current;
		if (!player) return;
		if (player.paused) {
			player.play();
		} else {
			player.pause();
		}
	};

	const handleSeekCommit = (value: number) => {
		const player = audioPlayerRef?.current;
		if (player) {
			player.currentTime = ticksToSec(value);
			setProgress(ticksToSec(value));
		}
	};

	const imageTag = item?.ImageTags?.Primary;

	const hasUpcoming = (queue?.length ?? 0) > currentTrack + 1;
	const isFavorite =
		itemDetails.data?.UserData?.IsFavorite ?? item?.UserData?.IsFavorite;
	const artistId = item?.ArtistItems?.[0]?.Id ?? item?.AlbumArtists?.[0]?.Id;

	return (
		<>
			<div className="audio-background">
				{imageTag && (
					<ItemImage
						itemId={item?.Id}
						tag={imageTag}
						alt=""
						className="audio-background-image"
						quality={60}
						animation="fade"
						priority
					/>
				)}
			</div>
			<div className="audio-container">
				<section className="audio-now-playing" key={item?.Id}>
					<div className="audio-now-playing-art">
						{imageTag ? (
							<ItemImage
								itemId={item?.Id}
								tag={imageTag}
								alt={item?.Name ?? t("player.albumArt")}
								blurhash={item?.ImageBlurHashes?.Primary?.[imageTag]}
								priority
							/>
						) : (
							<span className="material-symbols-rounded">music_note</span>
						)}
					</div>

					<div className="audio-now-playing-meta">
						<div className="audio-now-playing-text">
							<h2 className="text-2xl leading-[1.2] font-bold wrap-anywhere">
								{item?.Name}
							</h2>
							{item && <TrackSubtitle item={item} />}
						</div>
						<LikeButton
							itemId={item?.Id ?? undefined}
							itemName={item?.Name}
							isFavorite={isFavorite}
							queryKey={["item", item?.Id ?? ""]}
							userId={user?.Id}
						/>
					</div>

					<PlayerProgress
						layout="stacked"
						progress={secToTicks(progress)}
						duration={item?.RunTimeTicks ?? 1}
						onSeek={(value) => setProgress(ticksToSec(value))}
						onSeekCommit={handleSeekCommit}
					/>

					<div className="audio-now-playing-transport">
						<Tooltip>
							<TooltipTrigger asChild>
								<span className="inline-flex">
									<Button
										variant="ghost"
										size="icon-round"
										onClick={shuffleUpcoming}
										disabled={!hasUpcoming}
										aria-label={t("player.shuffleUpcoming")}
									>
										<span className="material-symbols-rounded">shuffle</span>
									</Button>
								</span>
							</TooltipTrigger>
							<TooltipContent>{t("player.shuffleUpcoming")}</TooltipContent>
						</Tooltip>
						<PlayerControls
							playing={playing}
							onPlayPause={handlePlayPause}
							size="large"
						/>
						<Tooltip>
							<TooltipTrigger asChild>
								<Button
									variant="ghost"
									size="icon-round"
									onClick={cycleRepeatMode}
									aria-label={t(repeatLabels[repeatMode])}
									className={repeatMode !== "off" ? "is-active" : undefined}
								>
									<span className="material-symbols-rounded">
										{repeatMode === "one" ? "repeat_one" : "repeat"}
									</span>
								</Button>
							</TooltipTrigger>
							<TooltipContent>{t(repeatLabels[repeatMode])}</TooltipContent>
						</Tooltip>
					</div>

					<div className="audio-now-playing-utility">
						<div className="audio-now-playing-volume">
							<PlayerVolume
								volume={volume}
								isMuted={isMuted}
								onVolumeChange={setVolume}
								onMuteToggle={() => setIsMuted(!isMuted)}
							/>
						</div>
						<DropdownMenu modal={false}>
							<DropdownMenuTrigger asChild>
								<Button
									variant="ghost"
									size="icon-round"
									aria-label={t("player.moreOptions")}
								>
									<span className="material-symbols-rounded">more_horiz</span>
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent
								side="top"
								align="end"
								className="w-auto min-w-48"
							>
								<DropdownMenuGroup>
									<DropdownMenuItem
										disabled={!item?.AlbumId}
										onSelect={() => {
											if (item?.AlbumId) {
												navigate({
													to: "/music/album/$id",
													params: { id: item.AlbumId },
												});
											}
										}}
									>
										<span className="material-symbols-rounded">album</span>
										{t("player.goToAlbum")}
									</DropdownMenuItem>
									<DropdownMenuItem
										disabled={!artistId}
										onSelect={() => {
											if (artistId) {
												navigate({
													to: "/music/artist/$id",
													params: { id: artistId },
												});
											}
										}}
									>
										<span className="material-symbols-rounded">person</span>
										{t("player.goToArtist")}
									</DropdownMenuItem>
									<DropdownMenuItem onSelect={() => setStatsOpen(true)}>
										<span className="material-symbols-rounded">
											query_stats
										</span>
										{t("player.stats.titleLower")}
									</DropdownMenuItem>
								</DropdownMenuGroup>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</section>

				<aside
					className={`audio-side ${hasLyrics ? "has-lyrics" : ""}`}
					aria-label={t("player.lyricsAndQueue")}
				>
					{hasLyrics && (
						<div className="audio-side-lyrics">
							<LyricsPanel
								item={item}
								api={api}
								currentTime={progress}
								onSeek={handleSeekCommit}
							/>
						</div>
					)}
					<div className="audio-side-queue">
						<QueueView variant="panel" />
					</div>
				</aside>
			</div>

			<Dialog open={statsOpen} onOpenChange={setStatsOpen}>
				<DialogContent className="sm:max-w-xl">
					<DialogHeader>
						<DialogTitle>{t("player.stats.titleLower")}</DialogTitle>
					</DialogHeader>
					<StatsPanel item={item} audioRef={audioPlayerRef} />
				</DialogContent>
			</Dialog>
		</>
	);
}
