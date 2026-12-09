// import { EasterEgg } from "@/components/utils/easterEgg";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import React from "react";
import { AppBar } from "@/components/appBar/appBar";
// import NProgress from "@/components/nProgress";
import AudioPlayer from "@/components/playback/audioPlayer";

import "../styles/global.scss";
// Loading the theme store writes the selected color theme to :root CSS variables.
import "@/utils/store/appTheme";

// Fonts
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/noto-sans";
import "@fontsource-variable/plus-jakarta-sans";

import type { Api, Jellyfin } from "@jellyfin/sdk";
import type { UserDto } from "@jellyfin/sdk/lib/generated-client";
import type { QueryClient } from "@tanstack/react-query";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import Backdrop from "@/components/backdrop";
import Devtools from "@/components/devtools";
import { ErrorNotice } from "@/components/notices/errorNotice/errorNotice";
import RouterLoading from "@/components/routerLoading";
import Search from "@/components/search";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import Updater from "@/components/updater";
import { EasterEgg } from "@/components/utils/easterEgg";

type ApiContext = {
	api: Api | undefined;
	createApi: (serverAddress: string, accessToken: string | undefined) => void;
	user: UserDto | null | undefined;
	jellyfinSDK: Jellyfin;
	fetchCurrentUser: (api: Api | undefined) => Promise<void>;
	queryClient: QueryClient;
};

export const Route = createRootRouteWithContext<ApiContext>()({
	component: RootComponent,
	errorComponent: ErrorNotice,
});

function RootComponent() {
	return (
		<DndProvider backend={HTML5Backend}>
			<TooltipProvider delayDuration={300}>
				<EasterEgg />
				{/* <NProgress /> */}

				<RouterLoading />

				<Updater />
				<Backdrop />
				<Search />
				<AppBar />
				<AudioPlayer />
				<Outlet />
				<Devtools />
				<Toaster visibleToasts={5} position="bottom-left" />
			</TooltipProvider>
		</DndProvider>
	);
}
