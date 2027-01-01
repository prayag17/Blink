import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client";
import React, { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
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
	<div className="mb-2 flex justify-between gap-4 border-b border-white/10 pb-1 font-mono text-sm">
		<span className="text-muted-foreground">{label}</span>
		<span className="min-w-0 break-all text-right font-semibold">
			{value || "-"}
		</span>
	</div>
);

const SectionHeading = ({ children }: { children: React.ReactNode }) => (
	<h4 className="mb-2 text-sm font-medium uppercase opacity-50">{children}</h4>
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
		<div className="p-4">
			<h3 className="mb-4 text-xl font-medium">{t("player.stats.title")}</h3>

			<Card className="bg-black/20 backdrop-blur-md">
				<CardContent className="flex flex-col gap-6">
					<section>
						<SectionHeading>{t("player.stats.mediaSource")}</SectionHeading>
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
					</section>

					<section>
						<SectionHeading>{t("player.stats.audioStream")}</SectionHeading>
						<StatRow
							label={t("player.stats.codec")}
							value={mediaStream?.Codec}
						/>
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
					</section>

					<section>
						<SectionHeading>{t("player.stats.player")}</SectionHeading>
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
					</section>
				</CardContent>
			</Card>
		</div>
	);
};

export default React.memo(StatsPanel);
