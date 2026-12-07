import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client";
import { Box, Paper, Typography } from "@mui/material";
import React, { useEffect, useState } from "react";
import { useTranslation } from "@/i18n";

interface StatsPanelProps {
	item: BaseItemDto | undefined | null;
	audioRef: React.RefObject<HTMLAudioElement | null> | null;
}

const StatRow = ({
	label,
	value,
}: {
	label: string;
	value: string | number | undefined | null;
}) => (
	<Box
		sx={{
			display: "flex",
			justifyContent: "space-between",
			mb: 1,
			borderBottom: "1px solid rgba(255,255,255,0.1)",
			pb: 0.5,
		}}
	>
		<Typography variant="body2" sx={{ opacity: 0.7, fontFamily: "monospace" }}>
			{label}
		</Typography>
		<Typography
			variant="body2"
			sx={{ fontFamily: "monospace", fontWeight: 600 }}
		>
			{value || "-"}
		</Typography>
	</Box>
);

const StatsPanel: React.FC<StatsPanelProps> = ({ item, audioRef }) => {
	const { t } = useTranslation();
	const [buffered, setBuffered] = useState<string>("0%");

	useEffect(() => {
		const player = audioRef?.current;
		if (!player) return;

		const updateStats = () => {
			if (player.buffered.length > 0) {
				const bufferedEnd = player.buffered.end(player.buffered.length - 1);
				const duration = player.duration;
				if (duration > 0) {
					setBuffered(`${Math.round((bufferedEnd / duration) * 100)}%`);
				}
			}
		};

		const interval = setInterval(updateStats, 1000);
		return () => clearInterval(interval);
	}, [audioRef]);

	const mediaSource = item?.MediaSources?.[0];
	const mediaStream = mediaSource?.MediaStreams?.find(
		(s) => s.Type === "Audio",
	);

	return (
		<Box sx={{ p: 2 }}>
			<Typography variant="h6" sx={{ mb: 2 }}>
				{t("player.stats.title")}
			</Typography>

			<Paper
				sx={{
					p: 2,
					background: "rgba(0,0,0,0.2)",
					backdropFilter: "blur(10px)",
				}}
			>
				<Typography
					variant="subtitle2"
					sx={{ mb: 1, opacity: 0.5, textTransform: "uppercase" }}
				>
					{t("player.stats.mediaSource")}
				</Typography>
				<StatRow
					label={t("player.stats.container")}
					value={mediaSource?.Container}
				/>
				<StatRow
					label={t("player.stats.bitrate")}
					value={
						mediaSource?.Bitrate
							? `${Math.round(mediaSource.Bitrate / 1000)} kbps`
							: undefined
					}
				/>
				<StatRow
					label={t("player.stats.size")}
					value={
						mediaSource?.Size
							? `${(mediaSource.Size / 1024 / 1024).toFixed(2)} MB`
							: undefined
					}
				/>
				<StatRow label={t("player.stats.path")} value={mediaSource?.Path} />

				<Box sx={{ mt: 3 }}>
					<Typography
						variant="subtitle2"
						sx={{ mb: 1, opacity: 0.5, textTransform: "uppercase" }}
					>
						{t("player.stats.audioStream")}
					</Typography>
					<StatRow label={t("player.stats.codec")} value={mediaStream?.Codec} />
					<StatRow
						label={t("player.stats.channels")}
						value={mediaStream?.Channels}
					/>
					<StatRow
						label={t("player.stats.sampleRate")}
						value={
							mediaStream?.SampleRate
								? `${mediaStream.SampleRate} Hz`
								: undefined
						}
					/>
					<StatRow
						label={t("player.stats.bitDepth")}
						value={mediaStream?.BitDepth}
					/>
					<StatRow
						label={t("player.stats.language")}
						value={mediaStream?.Language}
					/>
				</Box>

				<Box sx={{ mt: 3 }}>
					<Typography
						variant="subtitle2"
						sx={{ mb: 1, opacity: 0.5, textTransform: "uppercase" }}
					>
						{t("player.stats.player")}
					</Typography>
					<StatRow label={t("player.stats.buffered")} value={buffered} />
					<StatRow
						label={t("player.stats.volume")}
						value={
							audioRef?.current
								? `${Math.round(audioRef.current.volume * 100)}%`
								: undefined
						}
					/>
					<StatRow
						label={t("player.stats.playbackRate")}
						value={audioRef?.current?.playbackRate}
					/>
				</Box>
			</Paper>
		</Box>
	);
};

export default React.memo(StatsPanel);
