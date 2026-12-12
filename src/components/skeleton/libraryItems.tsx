import React from "react";
import { Skeleton } from "@/components/ui/skeleton";

const LibraryItemsSkeleton = () => {
	return (
		<div className="flex w-full flex-wrap items-center justify-center overflow-visible">
			{Array.from({ length: 18 }).map((_, index) => (
				<Skeleton
					// biome-ignore lint/suspicious/noArrayIndexKey: This is a skeleton component
					key={index}
					className="mr-6 mb-6 aspect-[0.6666] shrink grow-0 basis-[185px] rounded-[10px]"
				/>
			))}
		</div>
	);
};

export default LibraryItemsSkeleton;
