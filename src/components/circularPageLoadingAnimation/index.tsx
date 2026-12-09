import React from "react";
import { Spinner } from "@/components/ui/spinner";

/** Centered spinner shown while a route's data loads (route pendingComponent). */
const CircularPageLoadingAnimation = () => {
	return (
		<div className="pointer-events-none absolute top-1/2 left-1/2 z-10001 -translate-1/2">
			<Spinner
				strokeWidth={1.5}
				className="size-18 text-primary"
			/>
		</div>
	);
};

export default CircularPageLoadingAnimation;
