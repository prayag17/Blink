import React, { useState, useTransition } from "react";
import { useShallow } from "zustand/shallow";
import SubtitleStyleEditor from "@/components/subtitleStyleEditor";
import { Button } from "@/components/ui/button";
import {
	Field,
	FieldGroup,
	FieldLabel,
	FieldSeparator,
} from "@/components/ui/field";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import {
	Popover,
	PopoverContent,
	PopoverTitle,
	PopoverTrigger,
} from "@/components/ui/popover";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useTranslation } from "@/i18n";
import { useApiInContext } from "@/utils/store/api";
import {
	changeAudioTrack,
	changeSubtitleTrack,
	usePlaybackStore,
} from "@/utils/store/playback";

/** The cog button in the video player and the settings popover it opens. */
const VideoPlayerSettingsMenu = () => {
	const { t } = useTranslation();
	const [open, setOpen] = useState(false);
	const [view, setView] = useState<"main" | "subtitleStyle">("main");

	const handleOpenChange = (next: boolean) => {
		setOpen(next);
		// Always reopen on the main view
		if (!next) setView("main");
	};
	const handleClose = () => handleOpenChange(false);

	const api = useApiInContext((state) => state.api);

	const {
		mediaSource,
		setIsBuffering,
		showStatsForNerds,
		toggleShowStatsForNerds,
	} = usePlaybackStore(
		useShallow((state) => ({
			mediaSource: state.mediaSource,
			setIsBuffering: state.setIsBuffering,
			showStatsForNerds: state.playerState.showStatsForNerds,
			toggleShowStatsForNerds: state.toggleShowStatsForNerds,
		})),
	);

	const [subtitleIsChanging, startSubtitleChange] = useTransition();
	const handleSubtitleChange = (value: string) => {
		startSubtitleChange(() => {
			if (mediaSource.subtitle.allTracks) {
				changeSubtitleTrack(Number(value), mediaSource.subtitle.allTracks);
				handleClose();
			}
		});
	};

	const [audioTackIsChanging, startAudioTrackChange] = useTransition();
	const handleAudioTrackChange = (value: string) => {
		startAudioTrackChange(() => {
			if (api && mediaSource.audio.allTracks) {
				changeAudioTrack(Number(value), api);
				handleClose();
				setIsBuffering(true);
			}
		});
	};

	return (
		<Popover open={open} onOpenChange={handleOpenChange}>
			<PopoverTrigger asChild>
				<Button variant="ghost" size="icon-round" aria-label="Player settings">
					<span className="material-symbols-rounded">settings</span>
				</Button>
			</PopoverTrigger>
			<PopoverContent
				align="end"
				className="glass max-h-[min(36em,80vh)] w-[24em] gap-4 overflow-y-auto rounded-xl p-4"
			>
				{view === "subtitleStyle" ? (
					<>
						<div className="flex items-center gap-2">
							<Button
								variant="ghost"
								size="icon-round-sm"
								onClick={() => setView("main")}
								aria-label="Back"
							>
								<span className="material-symbols-rounded">arrow_back</span>
							</Button>
							<PopoverTitle className="text-base">
								Subtitle appearance
							</PopoverTitle>
						</div>
						<SubtitleStyleEditor />
					</>
				) : (
					<>
						<PopoverTitle className="sr-only">Player settings</PopoverTitle>
						<FieldGroup className="gap-4">
							<Field data-disabled={audioTackIsChanging || undefined}>
								<FieldLabel htmlFor="player-audio-track">
									{t("item.tracks.audio")}
								</FieldLabel>
								<Select
									value={
										mediaSource.audio?.track !== undefined
											? String(mediaSource.audio.track)
											: undefined
									}
									onValueChange={handleAudioTrackChange}
									disabled={audioTackIsChanging}
								>
									<SelectTrigger id="player-audio-track" className="w-full">
										<SelectValue placeholder="Audio track" />
									</SelectTrigger>
									<SelectContent position="popper">
										<SelectGroup>
											{mediaSource.audio?.allTracks?.map((track) => (
												<SelectItem
													key={track.Index}
													value={String(track.Index)}
												>
													{track.DisplayTitle}
												</SelectItem>
											))}
										</SelectGroup>
									</SelectContent>
								</Select>
							</Field>
							<Field
								data-disabled={
									mediaSource.subtitle?.track === -2 ||
									subtitleIsChanging ||
									undefined
								}
							>
								<FieldLabel htmlFor="player-subtitle-track">
									Subtitles
								</FieldLabel>
								<Select
									value={
										mediaSource.subtitle?.track !== undefined
											? String(mediaSource.subtitle.track)
											: undefined
									}
									onValueChange={handleSubtitleChange}
									disabled={
										mediaSource.subtitle?.track === -2 || subtitleIsChanging
									}
								>
									<SelectTrigger id="player-subtitle-track" className="w-full">
										<SelectValue placeholder={t("player.subtitles")} />
									</SelectTrigger>
									<SelectContent position="popper">
										<SelectGroup>
											<SelectItem value="-1">
												{t("item.tracks.noSubtitle")}
											</SelectItem>
											{mediaSource.subtitle?.allTracks?.map((track) => (
												<SelectItem
													key={track.Index}
													value={String(track.Index)}
												>
													{track.DisplayTitle}
												</SelectItem>
											))}
										</SelectGroup>
									</SelectContent>
								</Select>
							</Field>
							<FieldSeparator />
						</FieldGroup>
						<div className="flex flex-col gap-1">
							<Item asChild size="sm" className="hover:bg-muted">
								<button type="button" onClick={() => setView("subtitleStyle")}>
									<ItemMedia>
										<span className="material-symbols-rounded">subtitles</span>
									</ItemMedia>
									<ItemContent>
										<ItemTitle>Subtitle appearance</ItemTitle>
									</ItemContent>
									<ItemActions>
										<span className="material-symbols-rounded">
											chevron_right
										</span>
									</ItemActions>
								</button>
							</Item>
							<Field orientation="horizontal" className="px-3 py-2">
								<FieldLabel htmlFor="player-stats-for-nerds" className="flex-1">
									{t("player.stats.title")}
								</FieldLabel>
								<Switch
									id="player-stats-for-nerds"
									checked={showStatsForNerds}
									onCheckedChange={toggleShowStatsForNerds}
								/>
							</Field>
						</div>
					</>
				)}
			</PopoverContent>
		</Popover>
	);
};

export default VideoPlayerSettingsMenu;
