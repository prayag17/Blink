import React from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";

interface PlayerVolumeProps {
	volume: number;
	isMuted: boolean;
	onVolumeChange: (value: number) => void;
	onMuteToggle: () => void;
}

const PlayerVolume = ({
	volume,
	isMuted,
	onVolumeChange,
	onMuteToggle,
}: PlayerVolumeProps) => {
	const [localVolume, setLocalVolume] = React.useState(volume * 100);

	React.useEffect(() => {
		setLocalVolume(volume * 100);
	}, [volume]);

	const shownVolume = isMuted ? 0 : localVolume;

	return (
		<>
			<Button
				variant="ghost"
				size="icon-round"
				onClick={onMuteToggle}
				aria-label={isMuted ? "Unmute" : "Mute"}
			>
				<span className="material-symbols-rounded">
					{isMuted ? "volume_mute" : "volume_up"}
				</span>
			</Button>
			<Tooltip>
				<TooltipTrigger asChild>
					<Slider
						variant="contrast"
						className="mx-2 w-[10em]"
						value={[shownVolume]}
						step={1}
						max={100}
						onValueChange={([newVolume]) => {
							setLocalVolume(newVolume);
							onVolumeChange(newVolume / 100);
						}}
						aria-label="Volume"
					/>
				</TooltipTrigger>
				<TooltipContent className="tabular-nums">
					{Math.floor(shownVolume)}
				</TooltipContent>
			</Tooltip>
		</>
	);
};

export default PlayerVolume;
