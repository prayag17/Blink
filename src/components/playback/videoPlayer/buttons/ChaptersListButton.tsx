import React from "react";
import { useShallow } from "zustand/shallow";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTranslation } from "@/i18n";
import { ticksToSec } from "@/utils/date/time";
import { usePlaybackStore } from "@/utils/store/playback";

const ChaptersListButton = () => {
	const { t } = useTranslation();
	const { itemChapters, seekTo } = usePlaybackStore(
		useShallow((state) => ({
			itemChapters: state.metadata.item?.Chapters,
			seekTo: state.seekTo,
		})),
	);

	return (
		<DropdownMenu modal={false}>
			<DropdownMenuTrigger asChild>
				<Button
					variant="ghost"
					size="icon-round"
					disabled={!itemChapters?.length}
					aria-label={t("player.chapters")}
				>
					<span className="material-symbols-rounded">list</span>
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent
				side="top"
				align="center"
				className="max-h-[60vh] w-auto min-w-48"
			>
				<DropdownMenuGroup>
					{itemChapters?.map((chapter) => (
						<DropdownMenuItem
							key={`${chapter.Name}-${chapter.StartPositionTicks}`}
							onSelect={() =>
								seekTo(ticksToSec(chapter.StartPositionTicks ?? 0))
							}
						>
							{chapter.Name}
						</DropdownMenuItem>
					))}
				</DropdownMenuGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
};

export default ChaptersListButton;
