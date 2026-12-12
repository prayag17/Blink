import type { MediaUrl } from "@jellyfin/sdk/lib/generated-client";
import React, { useState } from "react";
import ReactPlayer from "react-player";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/i18n";
import {
	Dialog,
	DialogContent,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";

type TrailerButtonType = {
	trailerItem: MediaUrl[];
	disabled: boolean;
};

const TrailerButton = (props: TrailerButtonType) => {
	const { t } = useTranslation();
	const [dialog, setDialog] = useState(false);
	return (
		<Dialog open={dialog} onOpenChange={setDialog}>
			<DialogTrigger asChild>
				<Button
					variant="ghost"
					size="icon-round"
					disabled={props.disabled ?? false}
					aria-label={t("player.playTrailer")}
				>
					<span className="material-symbols-rounded">theaters</span>
				</Button>
			</DialogTrigger>
			<DialogContent className="overflow-hidden p-0 sm:max-w-4xl">
				<DialogTitle className="sr-only">
					{props.trailerItem[0]?.Name ?? "Trailer"}
				</DialogTitle>
				{props.trailerItem[0]?.Url && (
					<ReactPlayer
						playing={false}
						src={props.trailerItem[0]?.Url}
						width="100%"
						height="auto"
						style={{
							aspectRatio: "16/9",
						}}
						controls
					/>
				)}
			</DialogContent>
		</Dialog>
	);
};

export default TrailerButton;
