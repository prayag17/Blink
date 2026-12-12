import React, { useState } from "react";
import QueueView from "@/components/queue/queueView";
import { Button } from "@/components/ui/button";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { useTranslation } from "@/i18n";

/** Opens the play queue in a side sheet. */
const QueueButton = () => {
	const { t } = useTranslation();
	const [open, setOpen] = useState(false);

	return (
		<Sheet open={open} onOpenChange={setOpen}>
			<Tooltip>
				<TooltipTrigger asChild>
					<SheetTrigger asChild>
						<Button
							variant="ghost"
							size="icon-round"
							aria-label={t("queue.open")}
						>
							<span className="material-symbols-rounded">queue_music</span>
						</Button>
					</SheetTrigger>
				</TooltipTrigger>
				<TooltipContent>{t("common.queue")}</TooltipContent>
			</Tooltip>
			<SheetContent
				side="right"
				showCloseButton={false}
				className="queue-drawer-paper"
			>
				<SheetTitle className="sr-only">{t("common.queue")}</SheetTitle>
				<SheetDescription className="sr-only">
					Tracks playing now and up next
				</SheetDescription>
				<QueueView variant="drawer" onClose={() => setOpen(false)} />
			</SheetContent>
		</Sheet>
	);
};

export default QueueButton;
