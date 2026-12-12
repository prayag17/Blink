import {
	closestCenter,
	DndContext,
	type DragEndEvent,
	KeyboardSensor,
	PointerSensor,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { useTranslation } from "@/i18n";
import {
	arrayMove,
	SortableContext,
	sortableKeyboardCoordinates,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client";
import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { getRuntimeCompact } from "@/utils/date/time";
import { useApiInContext } from "@/utils/store/api";
import { useCentralStore } from "@/utils/store/central";
import { playItemFromQueue } from "@/utils/store/playback";
import useQueue, {
	clearUpcoming,
	insertIntoQueue,
	removeFromQueue,
	reorderQueue,
	shuffleUpcoming,
} from "@/utils/store/queue";
import { getQueueItemText, QueueRow, SortableQueueRow } from "./queueRow";

import "./queue.scss";

type QueueViewProps = {
	/**
	 * "drawer": standalone queue with the now playing row and a close button.
	 * "panel": embedded next to a full player that already shows the current track.
	 */
	variant: "drawer" | "panel";
	onClose?: () => void;
};

const QueueView = ({ variant, onClose }: QueueViewProps) => {
	const { t } = useTranslation();
	const api = useApiInContext((s) => s.api);
	const userId = useCentralStore((s) => s.currentUser?.Id ?? undefined);
	const [tracks, currentIndex] = useQueue((s) => [
		s.tracks,
		s.currentItemIndex,
	]);
	const [showHistory, setShowHistory] = useState(false);

	const queue = tracks ?? [];
	const current = queue[currentIndex];
	const history = queue.slice(0, currentIndex);
	const upcoming = useMemo(
		() => queue.slice(currentIndex + 1),
		[queue, currentIndex],
	);
	const upcomingTicks = upcoming.reduce(
		(total, item) => total + (item.RunTimeTicks ?? 0),
		0,
	);

	const sensors = useSensors(
		useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
		}),
	);

	const play = (index: number) => {
		playItemFromQueue(index, userId, api);
	};

	const remove = (item: BaseItemDto, index: number) => {
		removeFromQueue(index);
		const { title } = getQueueItemText(item);
		toast(`Removed "${title}"`, {
			action: {
				label: t("common.undo"),
				onClick: () => insertIntoQueue(item, index),
			},
		});
	};

	const clearAll = () => {
		const removed = upcoming;
		clearUpcoming();
		toast(`Cleared ${removed.length} tracks from up next`, {
			action: {
				label: t("common.undo"),
				onClick: () => {
					const state = useQueue.getState();
					reorderQueue([
						...(state.tracks ?? []).slice(0, state.currentItemIndex + 1),
						...removed,
					]);
				},
			},
		});
	};

	const handleDragEnd = ({ active, over }: DragEndEvent) => {
		if (!over || active.id === over.id) return;
		const from = upcoming.findIndex((item) => item.Id === active.id);
		const to = upcoming.findIndex((item) => item.Id === over.id);
		if (from === -1 || to === -1) return;
		reorderQueue([
			...queue.slice(0, currentIndex + 1),
			...arrayMove(upcoming, from, to),
		]);
	};

	const summary =
		upcoming.length > 0
			? `${upcoming.length} ${upcoming.length === 1 ? t("queue.track") : t("queue.tracks")} · ${getRuntimeCompact(upcomingTicks)}`
			: t("queue.nothingQueued");

	return (
		<div className={`queue queue-${variant}`}>
			<header className="queue-header">
				<div className="queue-header-text">
					<h2 className="queue-title">
						{variant === "drawer" ? t("common.queue") : "Up next"}
					</h2>
					<span className="queue-summary">{summary}</span>
				</div>
				<div className="queue-header-actions">
					<Tooltip>
						{/* The span keeps the tooltip working while the button is disabled */}
						<TooltipTrigger asChild>
							<span className="inline-flex">
								<Button
									variant="ghost"
									size="icon-round"
									onClick={shuffleUpcoming}
									disabled={upcoming.length < 2}
									aria-label={t("queue.shuffleUpNext")}
								>
									<span className="material-symbols-rounded">shuffle</span>
								</Button>
							</span>
						</TooltipTrigger>
						<TooltipContent>Shuffle up next</TooltipContent>
					</Tooltip>
					<Tooltip>
						<TooltipTrigger asChild>
							<span className="inline-flex">
								<Button
									variant="ghost"
									size="icon-round"
									onClick={clearAll}
									disabled={upcoming.length === 0}
									aria-label={t("queue.clearUpNext")}
								>
									<span className="material-symbols-rounded">
										playlist_remove
									</span>
								</Button>
							</span>
						</TooltipTrigger>
						<TooltipContent>Clear up next</TooltipContent>
					</Tooltip>
					{onClose && (
						<Button
							variant="ghost"
							size="icon-round"
							onClick={onClose}
							aria-label={t("queue.close")}
						>
							<span className="material-symbols-rounded">close</span>
						</Button>
					)}
				</div>
			</header>

			<div className="queue-body">
				{variant === "drawer" && current && (
					<section className="queue-section">
						<h3 className="queue-section-label">{t("queue.nowPlaying")}</h3>
						<QueueRow item={current} variant="current" />
					</section>
				)}

				<section className="queue-section">
					{variant === "drawer" && (
						<h3 className="queue-section-label">{t("queue.upNext")}</h3>
					)}
					{upcoming.length > 0 ? (
						<>
							<DndContext
								sensors={sensors}
								collisionDetection={closestCenter}
								onDragEnd={handleDragEnd}
								modifiers={[restrictToVerticalAxis]}
							>
								<SortableContext
									items={upcoming.map((item) => item.Id ?? "")}
									strategy={verticalListSortingStrategy}
								>
									<div className="queue-list">
										{upcoming.map((item, offset) => {
											const index = currentIndex + 1 + offset;
											return (
												<SortableQueueRow
													key={item.Id ?? index}
													item={item}
													onPlay={() => play(index)}
													onRemove={() => remove(item, index)}
												/>
											);
										})}
									</div>
								</SortableContext>
							</DndContext>
							<p className="queue-hint">
								{t("queue.hint")}
							</p>
						</>
					) : (
						<div className="queue-empty">
							<span className="material-symbols-rounded queue-empty-icon">
								queue_music
							</span>
							<span className="queue-empty-title">{t("queue.nothingUpNext")}</span>
							<span className="queue-empty-text">
								{t("queue.emptyHint")}
							</span>
						</div>
					)}
				</section>

				{history.length > 0 && (
					<Collapsible
						asChild
						open={showHistory}
						onOpenChange={setShowHistory}
					>
						<section className="queue-section">
							<CollapsibleTrigger asChild>
								<button type="button" className="queue-section-toggle">
									<span className="queue-section-label">
										Previously played · {history.length}
									</span>
									<span className="material-symbols-rounded">
										{showHistory ? "expand_less" : "expand_more"}
									</span>
								</button>
							</CollapsibleTrigger>
							<CollapsibleContent>
							<div className="queue-list">
								{history.map((item, index) => (
									<QueueRow
										key={item.Id ?? index}
										item={item}
										variant="history"
										onPlay={() => play(index)}
										onRemove={() => remove(item, index)}
									/>
								))}
								</div>
							</CollapsibleContent>
						</section>
					</Collapsible>
				)}
			</div>
		</div>
	);
};

export default QueueView;
