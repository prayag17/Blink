import { useNProgress } from "@tanem/react-nprogress";
import React from "react";
import { Spinner } from "@/components/ui/spinner";

const CircularPageLoadingAnimation = () => {
	const { progress } = useNProgress({
		isAnimating: true,
	});

	return (
		<div className="pointer-events-none absolute top-1/2 left-1/2 z-10001 -translate-1/2">
			<Spinner
				className="size-10 text-primary duration-300"
				style={{ scale: progress }}
			/>
		</div>
	);
};

export default CircularPageLoadingAnimation;
