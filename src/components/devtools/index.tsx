import { useRouterState } from "@tanstack/react-router";
import React, { lazy, Suspense } from "react";

/**
 * TanStack devtools, only in development (`tauri dev` / `vite`).
 * In production builds (`tauri build`) `import.meta.env.DEV` is statically
 * false, so the dynamic import below is removed from the bundle entirely.
 */
const DevtoolsPanel = import.meta.env.DEV
	? lazy(async () => {
			const [{ TanStackDevtools }, { ReactQueryDevtoolsPanel }, router] =
				await Promise.all([
					import("@tanstack/react-devtools"),
					import("@tanstack/react-query-devtools"),
					import("@tanstack/react-router-devtools"),
				]);
			const { TanStackRouterDevtoolsPanel } = router;
			return {
				default: () => (
					<TanStackDevtools
						plugins={[
							{ name: "TanStack Query", render: <ReactQueryDevtoolsPanel /> },
							{
								name: "TanStack Router",
								render: <TanStackRouterDevtoolsPanel />,
							},
						]}
					/>
				),
			};
		})
	: null;

const Devtools = () => {
	// Never over the video player: its floating trigger sits on top of the
	// picture and subtitles.
	const onPlayer = useRouterState({
		select: (s) => s.location.pathname.startsWith("/player"),
	});
	if (!DevtoolsPanel || onPlayer) return null;
	return (
		<Suspense fallback={null}>
			<DevtoolsPanel />
		</Suspense>
	);
};

export default Devtools;
