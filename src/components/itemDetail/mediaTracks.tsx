import {
	type BaseItemDto,
	type MediaStream,
	MediaStreamType,
} from "@jellyfin/sdk/lib/generated-client";
import React, { useMemo, useState } from "react";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { useTranslation } from "@/i18n";
import type MediaQualityInfo from "@/utils/types/mediaQualityInfo";

const titleIncludes = (stream: MediaStream, ...needles: string[]) => {
	const title = stream.DisplayTitle?.toLocaleLowerCase();
	return needles.some((needle) => title?.includes(needle));
};

const getMediaQualityInfo = (
	videoTracks: MediaStream[],
	audioTracks: MediaStream[],
): MediaQualityInfo => ({
	isAtmos: audioTracks.some((a) => titleIncludes(a, "atmos")),
	isDolbyVision: videoTracks.some(
		(v) =>
			titleIncludes(v, "dv", "dolby vision") ||
			!!v.VideoDoViTitle ||
			v.VideoRangeType === "DOVI",
	),
	isDts: audioTracks.some(
		(a) =>
			titleIncludes(a, "dts") && !titleIncludes(a, "dts-hd ma", "dts-hd.ma"),
	),
	isDtsHDMA: audioTracks.some((a) =>
		titleIncludes(a, "dts-hd ma", "dts-hd.ma"),
	),
	isDD: audioTracks.some(
		(a) =>
			(titleIncludes(a, "dd") && !titleIncludes(a, "ddp")) ||
			(titleIncludes(a, "dolby digital") &&
				!titleIncludes(a, "dolby digital+")),
	),
	isDDP: audioTracks.some((a) => titleIncludes(a, "ddp", "dolby digital+")),
	isUHD: videoTracks.some((v) => titleIncludes(v, "4k", "2160p", "uhd")),
	isHD: videoTracks.some(
		(v) =>
			(titleIncludes(v, "hd") && !titleIncludes(v, "hdr")) ||
			titleIncludes(v, "1080p", "fhd"),
	),
	isSD: videoTracks.some(
		(v) =>
			(titleIncludes(v, "sd") && !titleIncludes(v, "sdr")) ||
			titleIncludes(v, "720p"),
	),
	isSDR: videoTracks.some((v) => v.VideoRangeType === "SDR"),
	isHDR: videoTracks.some(
		(v) => v.VideoRange === "HDR" || titleIncludes(v, "dv"),
	),
	isHDR10: videoTracks.some(
		(v) => v.VideoRangeType === "HDR10" && !titleIncludes(v, "hdr10+"),
	),
	isHDR10Plus: videoTracks.some(
		(v) => v.VideoRangeType === "HDR10Plus" || titleIncludes(v, "hdr10+"),
	),
	isTrueHD: audioTracks.some((a) => titleIncludes(a, "truehd")),
	isIMAX: videoTracks.some((v) => titleIncludes(v, "imax")),
});

/**
 * Splits an item's media streams into tracks, tracks the user's track selection
 * (reset whenever the item changes) and derives the media quality badges.
 */
export const useMediaTracks = (item: BaseItemDto) => {
	const tracks = useMemo(() => {
		const streams = item.MediaStreams ?? [];
		return {
			video: streams.filter((s) => s.Type === MediaStreamType.Video),
			audio: streams.filter((s) => s.Type === MediaStreamType.Audio),
			subtitle: streams.filter((s) => s.Type === MediaStreamType.Subtitle),
		};
	}, [item.MediaStreams]);

	const defaults = {
		itemId: item.Id,
		video:
			tracks.video.find((track) => track.IsDefault)?.Index ??
			tracks.video[0]?.Index ??
			0,
		audio: item.MediaSources?.[0]?.DefaultAudioStreamIndex ?? 0,
		subtitle: item.MediaSources?.[0]?.DefaultSubtitleStreamIndex ?? -1,
	};
	const [selection, setSelection] = useState(defaults);
	if (selection.itemId !== item.Id) {
		setSelection(defaults);
	}

	const mediaQualityInfo = useMemo(
		() => getMediaQualityInfo(tracks.video, tracks.audio),
		[tracks],
	);

	return {
		tracks,
		selection,
		setSelection: (patch: Partial<Omit<typeof defaults, "itemId">>) =>
			setSelection((prev) => ({ ...prev, ...patch })),
		mediaQualityInfo,
	};
};

type TrackSelectorsProps = Pick<
	ReturnType<typeof useMediaTracks>,
	"tracks" | "selection" | "setSelection"
>;

type TrackSelectProps = {
	id: string;
	label: string;
	value: number;
	tracks: MediaStream[];
	onChange: (value: number) => void;
	/** Adds a "No Subtitle" option with value -1. */
	allowNone?: boolean;
};

const TrackSelect = ({
	id,
	label,
	value,
	tracks,
	onChange,
	allowNone,
}: TrackSelectProps) => {
	const { t } = useTranslation();
	return (
		<Field>
			<FieldLabel htmlFor={id}>{label}</FieldLabel>
			<Select
				value={String(value)}
				onValueChange={(next) => onChange(Number(next))}
			>
				<SelectTrigger id={id} className="w-full">
					<SelectValue />
				</SelectTrigger>
				<SelectContent position="popper">
					<SelectGroup>
						{allowNone && (
							<SelectItem value="-1">{t("item.tracks.noSubtitle")}</SelectItem>
						)}
						{tracks.map((track) => (
							<SelectItem key={track.Index} value={String(track.Index)}>
								{track.DisplayTitle}
							</SelectItem>
						))}
					</SelectGroup>
				</SelectContent>
			</Select>
		</Field>
	);
};

export const TrackSelectors = ({
	tracks,
	selection,
	setSelection,
}: TrackSelectorsProps) => {
	const { t } = useTranslation();
	return (
		<FieldGroup className="gap-4">
			{tracks.video.length > 0 && (
				<TrackSelect
					id="item-track-video"
					label={t("item.tracks.video")}
					value={selection.video}
					tracks={tracks.video}
					onChange={(video) => setSelection({ video })}
				/>
			)}
			{tracks.audio.length > 0 && (
				<TrackSelect
					id="item-track-audio"
					label={t("item.tracks.audio")}
					value={selection.audio}
					tracks={tracks.audio}
					onChange={(audio) => setSelection({ audio })}
				/>
			)}
			{tracks.subtitle.length > 0 && (
				<TrackSelect
					id="item-track-subtitle"
					label={t("item.tracks.subtitle")}
					value={selection.subtitle}
					tracks={tracks.subtitle}
					onChange={(subtitle) => setSelection({ subtitle })}
					allowNone
				/>
			)}
		</FieldGroup>
	);
};
