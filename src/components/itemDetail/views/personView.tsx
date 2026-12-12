import {
	type BaseItemDto,
	BaseItemKind,
} from "@jellyfin/sdk/lib/generated-client";
import { useQueries } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import React, { useState } from "react";
import { Card } from "@/components/card/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTranslation } from "@/i18n";
import {
	getPersonItemsQueryOptions,
	personTabs,
} from "@/utils/queries/itemDetail";
import { useApiInContext } from "@/utils/store/api";
import { useCentralStore } from "@/utils/store/central";
import ItemDetailLayout, { ExternalLinks } from "../itemDetailLayout";
import { getItemCardCaption, getItemCardTitle } from "../similarItems";

const PersonView = ({ item }: { item: BaseItemDto }) => {
	const { t } = useTranslation();
	const api = useApiInContext((s) => s.api);
	const user = useCentralStore((s) => s.currentUser);
	const id = item.Id ?? "";

	const tabQueries = useQueries({
		queries: personTabs.map((tab) =>
			getPersonItemsQueryOptions(api, user?.Id, id, tab),
		),
	});

	// Until the user picks a tab, show the first one that has items.
	const [pickedTab, setPickedTab] = useState<number | null>(null);
	const allLoaded = tabQueries.every((query) => query.isSuccess);
	const firstNonEmptyTab = tabQueries.findIndex(
		(query) => (query.data?.TotalRecordCount ?? 0) > 0,
	);
	const activeTab =
		pickedTab ?? (allLoaded ? Math.max(firstNonEmptyTab, 0) : 0);
	const [animationDirection, setAnimationDirection] = useState<
		"forward" | "backwards"
	>("forward");

	return (
		<ItemDetailLayout
			item={item}
			variant="person"
			showTrailer={false}
			showMarkPlayed={false}
			main={<ExternalLinks item={item} />}
			aside={
				<>
					{item.PremiereDate && (
						<div>
							<h3 className="text-xl font-medium">{t("common.birth")}</h3>
							<p className="text-base opacity-80">
								{new Date(item.PremiereDate).toDateString()}
							</p>
						</div>
					)}
					{item.EndDate && (
						<div>
							<h3 className="mt-4 text-xl font-medium">{t("common.death")}</h3>
							<p className="text-sm font-medium opacity-80">
								{new Date(item.EndDate).toDateString()}
							</p>
						</div>
					)}
				</>
			}
		>
			<div className="item-detail-person-container">
				<div className="item-detail-person-header">
					<Tabs
						value={String(activeTab)}
						onValueChange={(value) => {
							const newTab = Number(value);
							setAnimationDirection(
								newTab > activeTab ? "forward" : "backwards",
							);
							setPickedTab(newTab);
						}}
					>
						{/* Scrolls sideways only. overflow-x alone makes the y axis
						    scroll too, and the active underline (5px below each
						    tab) overflowed it; the extra height and padding keep
						    the underline inside the bar. */}
						<TabsList
							variant="line"
							className="max-w-full justify-start overflow-x-auto overflow-y-hidden pb-1.5 group-data-horizontal/tabs:h-[35px]"
						>
							{personTabs.map((tab, index) => (
								<TabsTrigger
									key={tab.key}
									value={String(index)}
									className="flex-none px-3"
									disabled={tabQueries[index].data?.TotalRecordCount === 0}
								>
									{t(tab.titleKey)}
								</TabsTrigger>
							))}
						</TabsList>
					</Tabs>
					<Separator />
				</div>
				<AnimatePresence>
					{personTabs.map((tab, index) => {
						if (index !== activeTab) return null;
						const query = tabQueries[index];
						const isWide =
							tab.kind === BaseItemKind.Photo ||
							tab.kind === BaseItemKind.Episode;
						return (
							<motion.div
								role="tabpanel"
								style={{ marginTop: "1em" }}
								className={`item-detail-person-cards ${isWide ? "cards-cols-4" : "cards-cols-7"}`}
								key={tab.key}
								initial={{
									opacity: 0,
									transform:
										animationDirection === "forward"
											? "translate(30px)"
											: "translate(-30px)",
								}}
								animate={{ opacity: 1, transform: "translate(0px)" }}
								transition={{ duration: 0.2, ease: "anticipate" }}
							>
								{query.data?.Items?.map((tabItem) => (
									<Card
										key={tabItem.Id}
										item={tabItem}
										cardTitle={getItemCardTitle(tabItem)}
										imageType="Primary"
										cardCaption={getItemCardCaption(tabItem)}
										cardType={
											tabItem.Type === BaseItemKind.Episode
												? "thumb"
												: "portrait"
										}
										queryKey={["item", id, tab.key]}
										userId={user?.Id}
									/>
								))}
							</motion.div>
						);
					})}
				</AnimatePresence>
			</div>
		</ItemDetailLayout>
	);
};

export default PersonView;
