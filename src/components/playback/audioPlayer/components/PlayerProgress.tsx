import React, { useEffect, useState } from "react";
import { Slider } from "@/components/ui/slider";
import { useTranslation } from "@/i18n";
import { cn } from "@/lib/utils";
import { getRuntimeMusic } from "@/utils/date/time";

interface PlayerProgressProps {
	progress: number;
	duration: number;
	onSeek?: (value: number) => void;
	onSeekCommit: (value: number) => void;
	/**
	 * "inline" puts the times beside the bar, "stacked" puts them underneath,
	 * "bare" renders only the slider.
	 */
	layout?: "inline" | "stacked" | "bare";
	className?: string;
}

const PlayerProgress = ({
	progress,
	duration,
	onSeek,
	onSeekCommit,
	layout = "inline",
	className,
}: PlayerProgressProps) => {
	const { t } = useTranslation();
	const [isScrubbing, setIsScrubbing] = useState(false);
	const [sliderValue, setSliderValue] = useState(progress);

	useEffect(() => {
		if (!isScrubbing) {
			setSliderValue(progress);
		}
	}, [progress, isScrubbing]);

	const handleChange = ([value]: number[]) => {
		setIsScrubbing(true);
		setSliderValue(value);
		onSeek?.(value);
	};

	const handleChangeCommitted = ([value]: number[]) => {
		setIsScrubbing(false);
		onSeekCommit(value);
	};

	const slider = (
		<Slider
			className={layout === "bare" ? className : undefined}
			value={[sliderValue]}
			step={1}
			max={duration || 1}
			onValueChange={handleChange}
			onValueCommit={handleChangeCommitted}
			aria-label={t("player.seek")}
		/>
	);

	if (layout === "bare") {
		return slider;
	}

	if (layout === "stacked") {
		return (
			<div className="player-progress-stacked">
				{slider}
				<div className="player-progress-stacked-times">
					<span>{getRuntimeMusic(sliderValue)}</span>
					<span>-{getRuntimeMusic(Math.max(duration - sliderValue, 0))}</span>
				</div>
			</div>
		);
	}

	return (
		<div
			className={cn("flex w-full items-center justify-center gap-4", className)}
		>
			<span className="player-progress-time min-w-[3.5em] text-right text-sm font-light tabular-nums opacity-80">
				{getRuntimeMusic(sliderValue)}
			</span>
			{slider}
			<span className="player-progress-time min-w-[3.5em] text-left text-sm font-light tabular-nums opacity-80">
				{getRuntimeMusic(duration)}
			</span>
		</div>
	);
};

export default PlayerProgress;
