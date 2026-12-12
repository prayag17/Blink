import React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export const CardsSkeleton = () => {
	return (
		<div className="mb-8 flex flex-col">
			<Skeleton className="mb-2 h-12 w-[35%]" />
			<div className="flex h-[17em] items-center gap-6">
				{Array.from({ length: 12 }).map((_, index) => (
					<Skeleton
						className="h-full flex-[1_0_12.45%] rounded-[10px]"
						style={{ animationDelay: `${index * 0.25}s` }}
						// biome-ignore lint/suspicious/noArrayIndexKey: This is a skeleton component
						key={index}
					/>
				))}
			</div>
		</div>
	);
};
