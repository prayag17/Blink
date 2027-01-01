import { useNProgress } from "@tanem/react-nprogress";
import { useIsFetching, useIsMutating } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import React, { useMemo } from "react";
import { Progress } from "@/components/ui/progress";
import { useTranslation } from "@/i18n";

export default function NProgress() {
	const { t } = useTranslation();
	const isQueryFetching = useIsFetching();
	const isMutating = useIsMutating();
	const routeIsLoading = useRouterState().isLoading;

	const isAnimating = useMemo(() => {
		if (isQueryFetching || isMutating || routeIsLoading) {
			return true;
		}
		return false;
	}, [isQueryFetching, isMutating, routeIsLoading]);

	const { animationDuration, isFinished, progress } = useNProgress({
		isAnimating,
	});

	return (
		<div
			className="pointer-events-none fixed inset-x-0 top-0 z-10001 transition-opacity duration-250 ease-linear"
			style={{ opacity: isFinished ? 0 : 1 }}
		>
			{isAnimating && (
				<Progress
					className="h-[3px] rounded-none"
					style={{ transitionDuration: `${animationDuration}ms` }}
					value={progress * 100}
					aria-label={t("common.loading")}
				/>
			)}
		</div>
	);
}
