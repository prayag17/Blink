import React from "react";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import EpisodeSkeleton from "./episode";

export const SeasonSelectorSkeleton = () => {
	return (
		<div className="flex w-full flex-wrap">
			<div className="flex w-full justify-between gap-4 pb-2">
				<Skeleton className="h-12 w-80" />
				<Skeleton className="h-12 w-32" />
			</div>
			<Separator />
			<div className="w-full pb-2" />
			<div className="item-detail-episode-container">
				<EpisodeSkeleton />
			</div>
		</div>
	);
};
