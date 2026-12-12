import {
	type BaseItemDto,
	BaseItemKind,
} from "@jellyfin/sdk/lib/generated-client";
import { getShowApi } from "@jellyfin/sdk/lib/utils/api/show-api";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import React, { type MouseEvent, memo, useRef } from "react"; // Import memo
import { toast } from "sonner";
import type PlayResult from "@//utils/types/playResult";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { useTranslation } from "@/i18n";
import { cn } from "@/lib/utils";
import { getRuntimeCompact } from "@/utils/date/time";
import { getNextEpisode, getPlaybackInfo } from "@/utils/methods/playback";
import { useApiInContext } from "@/utils/store/api";
import { generateAudioStreamUrl, playAudio } from "@/utils/store/audioPlayback";
import { usePhotosPlayback } from "@/utils/store/photosPlayback";
import { initializePlayback } from "@/utils/store/playback";
import { setQueue } from "@/utils/store/queue";
import {
	morphIntoPlayer,
	morphSource,
	morphTarget,
} from "@/utils/viewTransition";

type PlayButtonProps = {
	item: BaseItemDto;
	userId: string | undefined;
	itemType: BaseItemKind;
	currentAudioTrack?: number | "auto";
	currentVideoTrack?: number;
	currentSubTrack?: number | "nosub";
	className?: string;
	/** Stretch the text button to its container's width. */
	fullWidth?: boolean;
	/** Icon-only button colour: accent (default) or high-contrast white. */
	variant?: "default" | "contrast";
	iconOnly?: boolean;
	audio?: boolean;
	size?: "small" | "large" | "medium";
	playlistItem?: boolean;
	playlistItemId?: string;
	trackIndex?: number;
	/**
	 * The item's main play button on the home hero slide ("source") or its
	 * item page ("target"): it flies from one to the other on navigation.
	 */
	morphRole?: "source" | "target";
};

// Played-percentage fill behind the button label
const MemoizedProgress = memo(({ value }: { value: number }) => (
	<Progress
		value={value}
		aria-hidden
		className="pointer-events-none absolute inset-0 z-0 h-full rounded-none bg-transparent opacity-20 mix-blend-difference *:data-[slot=progress-indicator]:bg-white"
	/>
));

const PLAY_ICON = (
	<span
		className="material-symbols-rounded fill relative z-1 text-[2em]"
		data-icon="inline-start"
	>
		play_arrow
	</span>
);

const sizeToButton = { small: "lg", medium: "lg", large: "xl" } as const;
const sizeToIconButton = {
	small: "icon-round",
	medium: "icon-round-lg",
	large: "icon-round-lg",
} as const;

const PlayButton = ({
	item,
	userId,
	itemType,
	currentAudioTrack,
	currentSubTrack,
	// currentVideoTrack,
	className,
	fullWidth,
	variant = "default",
	iconOnly,
	audio = false,
	size = "large",
	playlistItem,
	playlistItemId = "",
	morphRole,
}: PlayButtonProps) => {
	const { t } = useTranslation();
	const morphAttrs =
		morphRole === "source"
			? morphSource("play", item.Id)
			: morphRole === "target"
				? morphTarget("play", item.Id)
				: {};
	const api = useApiInContext((s) => s.api);
	const navigate = useNavigate();
	// The button that started playback; it expands into the video player.
	const sourceButton = useRef<Element | null>(null);
	// const setPlaybackDataLoading = usePlaybackDataLoadStore(
	// 	(state) => state.setisPending,
	// );
	const playPhotos = usePhotosPlayback((s) => s.playPhotos);

	const itemQuery = useMutation({
		mutationKey: ["playButton", item?.Id, userId],
		mutationFn: async (currentEpisodeId?: string) => {
			if (!api) {
				throw new Error(t("errors.apiUnavailable"));
			}
			if (!userId) {
				throw new Error(t("errors.userIdUnavailable"));
			}
			if (!item.Id) {
				throw new Error("Item ID is not available");
			}

			return await getPlaybackInfo(api, userId, item, {
				currentAudioTrack,
				currentSubTrack,
				currentEpisodeId,
				playlistItem,
				playlistItemId,
			});
		},
		onSuccess: async (result: PlayResult | null) => {
			if (!api) {
				console.error(t("errors.apiUnavailable"));
				toast.error(t("errors.apiUnavailable"));
				return;
			}
			if (!userId) {
				console.error(t("errors.userIdUnavailable"));
				toast.error(t("errors.userIdUnavailable"));
				return;
			}
			if (!result?.item?.Items?.length) {
				console.error(t("errors.noItemsFound"));
				toast.error(t("errors.noItemsFound"));
				return;
			}
			if (!result?.item?.Items?.[0]?.Id) {
				console.error(t("errors.noItemId"));
				toast.error(t("errors.noItemId"));
				return;
			}

			if (audio) {
				// Album/Individual audio track playback
				const playbackUrl = generateAudioStreamUrl(
					result?.item?.Items?.[0].Id,
					userId,
					api?.deviceInfo.id,
					api.basePath,
					api.accessToken,
				);
				playAudio(playbackUrl, result?.item?.Items?.[0], undefined);
				setQueue(result?.item?.Items ?? [], 0);
			} else if (item.Type === "Photo") {
				const index = result?.item?.Items?.map((i) => i.Id).indexOf(item.Id);
				if (result?.item?.Items && index) {
					playPhotos(result?.item?.Items, index);
					navigate({ to: "/player/photos" });
				}
			} else {
				if (!result?.mediaSource?.MediaSources?.[0]?.Id) {
					console.error(t("errors.noMediaSourceId"));
					toast.error(t("errors.noMediaSourceId"));
					return;
				}
				const episodeIndex = result.episodeIndex;
				const queue = result?.item?.Items ?? [];

				let playItemValue = queue[episodeIndex];
				if (itemType === BaseItemKind.Movie) {
					playItemValue = queue[0];
				}

				if (!playItemValue) {
					console.error("No item to play found");
					return;
				}

				const startPosition = playItemValue.UserData?.PlaybackPositionTicks;

				initializePlayback({
					api,
					userId,
					item: playItemValue,
					mediaSource: result.mediaSource,
					mediaSegments: result.mediaSegments,
					queueItems: queue,
					queueIndex: episodeIndex,
					startPositionTicks: startPosition,
					audioStreamIndex:
						currentAudioTrack === "auto" ? undefined : currentAudioTrack,
					subtitleStreamIndex:
						currentSubTrack === "nosub" ? -1 : currentSubTrack,
				});
				morphIntoPlayer(sourceButton.current);
				navigate({ to: "/player" });
			}
		},
		onSettled: () => {
			// setPlaybackDataLoading(false);
		},
		onError: (error) => {
			console.error(error);
			toast.error(`${error}`);
		},
	});
	const handleClick = (
		e: MouseEvent<HTMLElement>,
		currentEpisodeId?: string | undefined,
	) => {
		e.stopPropagation();
		sourceButton.current = e.currentTarget as unknown as Element;
		itemQuery.mutate(currentEpisodeId);
	};
	const currentEpisode = useQuery({
		queryKey: ["playButton", "currentEpisode", item?.Id],
		queryFn: async () => {
			if (!api) {
				throw new Error(t("errors.apiUnavailable"));
			}
			if (!userId) {
				throw new Error(t("errors.userIdUnavailable"));
			}
			if (!item.Id) {
				throw new Error("Item ID is not available");
			}
			const seasons = await getShowApi(api).getSeasons({
				seriesId: item.Id,
				userId: userId,
				enableUserData: true,
			});

			const currentSeason = seasons.data.Items?.find((season) => {
				return season.UserData?.Played !== true;
			});

			const episode = await getNextEpisode(
				api,
				userId,
				item.Id,
				currentSeason?.IndexNumber ?? 0,
			);
			if (episode) {
				return { Items: [episode] };
			}
			return { Items: [] };
		},
		enabled: itemType === BaseItemKind.Series,
	});

	const timeLeftCaption = (runTimeTicks: number, positionTicks: number) => (
		<span className="absolute -bottom-[1.8em] left-1/2 -translate-x-1/2 text-xs whitespace-nowrap opacity-80">
			{getRuntimeCompact(runTimeTicks - positionTicks)} left
		</span>
	);

	if (iconOnly) {
		return (
			<Button
				variant={variant}
				size={sizeToIconButton[size]}
				aria-label={t("common.play")}
				className={cn(size === "large" && "size-14", className)}
				onClick={(e) => {
					if (item.Type === "Episode") {
						handleClick(e, item.Id);
					} else if (itemType === BaseItemKind.Series) {
						handleClick(e, currentEpisode.data?.Items?.[0]?.Id);
					} else {
						handleClick(e);
					}
				}}
				disabled={
					itemType === BaseItemKind.Series &&
					(!currentEpisode.data ||
						!currentEpisode.data.Items ||
						currentEpisode.data.Items.length === 0)
				}
			>
				<span
					className={cn(
						"material-symbols-rounded fill",
						// Glyph sized to its round button (40 / 48 / 56px).
						size === "small"
							? "text-[1.75rem]"
							: size === "medium"
								? "text-[2rem]"
								: "text-[2.25rem]",
					)}
				>
					play_arrow
				</span>
			</Button>
		);
	}

	if (itemType === BaseItemKind.Series) {
		const nextEpisode = currentEpisode.data?.Items?.[0];
		const playedPercentage = nextEpisode?.UserData?.PlayedPercentage ?? 0;
		return (
			<div className="play-button relative w-auto">
				<Button
					variant="contrast"
					size={sizeToButton[size]}
					className={cn(
						"relative overflow-hidden",
						fullWidth && "w-full",
						className ?? "play-button",
					)}
					{...morphAttrs}
					onClick={(e) => {
						if (nextEpisode?.Id) {
							handleClick(e, nextEpisode.Id);
						}
					}}
					disabled={currentEpisode.isPending || !nextEpisode?.Id}
				>
					{currentEpisode.isPending ? (
						<Spinner data-icon="inline-start" />
					) : (
						PLAY_ICON
					)}
					{currentEpisode.isPending ? (
						t("common.loading")
					) : !nextEpisode ? (
						t("errors.noEpisodes")
					) : (
						<>
							Watch S{nextEpisode.ParentIndexNumber ?? 1}E
							{nextEpisode.IndexNumber ?? 1}
							<MemoizedProgress
								value={
									playedPercentage > 0 && playedPercentage < 100
										? playedPercentage
										: 0
								}
							/>
						</>
					)}
				</Button>
				{(nextEpisode?.UserData?.PlaybackPositionTicks ?? 0) > 0 &&
					timeLeftCaption(
						nextEpisode?.RunTimeTicks ?? 0,
						nextEpisode?.UserData?.PlaybackPositionTicks ?? 0,
					)}
			</div>
		);
	}

	const playedPercentage = item.UserData?.PlayedPercentage ?? 0;
	return (
		<div className="play-button relative w-auto">
			<Button
				variant="contrast"
				size={sizeToButton[size]}
				className={cn(
					"relative overflow-hidden",
					fullWidth && "w-full",
					className ?? "play-button",
				)}
				{...morphAttrs}
				onClick={(e) =>
					item.Type === "Episode" ? handleClick(e, item.Id) : handleClick(e)
				}
			>
				{PLAY_ICON}
				{item.UserData?.PlaybackPositionTicks
					? t("home.continueWatching")
					: item?.Type === "MusicAlbum" ||
							item?.Type === "Audio" ||
							item?.Type === "AudioBook" ||
							item?.Type === "Playlist" ||
							audio
						? t("player.playNow")
						: t("player.watchNow")}
				<MemoizedProgress
					value={
						playedPercentage > 0 && playedPercentage < 100
							? playedPercentage
							: 0
					}
				/>
			</Button>
			{(item.UserData?.PlaybackPositionTicks ?? 0) > 0 &&
				timeLeftCaption(
					item.RunTimeTicks ?? 0,
					item.UserData?.PlaybackPositionTicks ?? 0,
				)}
		</div>
	);
};

export default PlayButton;
