import React from "react";
import { Skeleton } from "@/components/ui/skeleton";

export const CarouselSkeleton = () => {
	return (
		<div className="hero-carousel hero-carousel-skeleton relative -ml-[4.4em] h-[70vh] w-screen">
			<div className="hero-carousel-detail">
				<Skeleton className="hero-carousel-text mb-4 h-28 w-[300px]" />
				<div className="hero-carousel-text flex flex-col gap-3 pb-[4.4em]">
					<Skeleton className="h-8 w-[400px]" />
					<Skeleton className="h-8 w-[400px]" />
					<Skeleton className="h-8 w-[400px]" />
				</div>
			</div>
		</div>
	);
};
