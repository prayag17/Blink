import React from "react";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

const EpisodeSkeleton = () => {
	return Array.from({ length: 8 }).map((_, index) => {
		const delay = { animationDelay: `${index * 0.2}s` };
		return (
			// biome-ignore lint/suspicious/noArrayIndexKey: this is a skeleton
			<div key={index} className="w-full">
				<div className="item-detail-episode">
					<Skeleton className="size-12 rounded-full" style={delay} />
					<div className="item-detail-episode-image-container">
						<Skeleton className="item-detail-episode-image" style={delay} />
					</div>
					<div className="item-detail-episode-info">
						<Skeleton className="h-9 w-[10em]" style={delay} />
						<Skeleton className="h-6 w-[5em] rounded-full" style={delay} />
						<div className="flex w-full flex-col gap-2">
							<Skeleton className="h-4 w-full" style={delay} />
							<Skeleton className="h-4 w-full" style={delay} />
						</div>
					</div>
				</div>
				{index !== 7 && <Separator />}
			</div>
		);
	});
};

export default EpisodeSkeleton;
