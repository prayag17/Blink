import { motion } from "motion/react";
import React from "react";
import { Skeleton } from "@/components/ui/skeleton";

const ItemSkeleton = () => {
	return (
		<motion.div
			className="item item-detail-page item-default scrollY padded-top flex flex-column w-screen"
			initial={{
				opacity: 0,
			}}
			animate={{
				opacity: 1,
			}}
			exit={{
				opacity: 0,
			}}
		>
			<div className="item-hero">
				<div className="item-hero-image-container aspect-[0.6666] shadow-none">
					<Skeleton className="h-[50vh] rounded-xl" />
				</div>
				<div className="item-hero-detail flex flex-column gap-4">
					<Skeleton className="h-16 w-1/2" />
					<div className="item-hero-buttons-container flex w-[70%] flex-row justify-start gap-4">
						<Skeleton className="h-12 w-40 rounded-full" />
						<div className="flex flex-row gap-4">
							<Skeleton className="size-12 rounded-full" />
							<Skeleton className="size-12 rounded-full" />
						</div>
					</div>
				</div>
			</div>
			<div className="item-detail">
				<div className="flex w-full flex-col gap-2">
					<Skeleton className="h-4 w-full" />
					<Skeleton className="h-4 w-full" />
					<Skeleton className="h-4 w-full" />
				</div>
				<div className="flex w-full flex-col gap-2">
					<Skeleton className="h-10 w-full" />
					<Skeleton className="h-10 w-full" />
					<Skeleton className="h-10 w-full" />
				</div>
			</div>
		</motion.div>
	);
};

export default ItemSkeleton;
