import { useLocation, useNavigate } from "@tanstack/react-router";
import React, { useCallback, useState } from "react";

import "./appBar.scss";

import { useShallow } from "zustand/shallow";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/i18n";
import { cn } from "@/lib/utils";
import useScrollTrigger from "@/utils/hooks/useScrollTrigger";
// removed search placeholder; library state now managed via zustand
import { useApiInContext } from "@/utils/store/api";
import { useCentralStore } from "@/utils/store/central";
import useHeaderStore from "@/utils/store/header";
import useSearchStore from "@/utils/store/search";
import BackButton from "../buttons/backButton";
import { UserAvatarMenu } from "../userAvatarMenu";
import { NavigationDrawer } from "./navigationDrawer";

const MemoizeBackButton = React.memo(BackButton);

const HIDDEN_PATHS = [
	"/login",
	"/setup",
	"/server",
	"/player",
	"/error",
	"/settings",
	"/library",
	"/search",
];

export const AppBar = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const location = useLocation();

	const toggleSearchDialog = useSearchStore(
		useShallow((s) => s.toggleSearchDialog),
	);

	const display = !HIDDEN_PATHS.some(
		(path) =>
			(location.pathname.startsWith(path) &&
				location.pathname !== "/player/audio") ||
			location.pathname === "/",
	);

	const trigger = useScrollTrigger(20);

	const [showDrawer, setShowDrawer] = useState(false);

	const _handleNavigateToSearch = useCallback(
		() => navigate({ to: "/search", search: { query: "" } }),
		[navigate],
	);

	const handleDrawerClose = useCallback(() => {
		setShowDrawer(false);
	}, []);

	const handleDrawerOpen = useCallback(() => {
		setShowDrawer(true);
	}, []);

	const handleNavigateToHome = useCallback(() => navigate({ to: "/home" }), []);
	const handleNavigateToFavorite = useCallback(() => {
		navigate({ to: "/favorite" });
	}, []);

	useHeaderStore(useShallow((s) => ({ pageTitle: s.pageTitle })));

	if (!display) {
		return null;
	}
	if (display) {
		return (
			<>
				<header
					className={cn(
						"appBar fixed inset-x-0 top-0 flex flex-row justify-between bg-transparent",
						trigger && "elevated",
					)}
				>
					<div className="appBar-group flex flex-row gap-[0.6em]">
						<Button
							variant="ghost"
							size="icon-round"
							onClick={handleDrawerOpen}
							aria-label={t("nav.openNavigation")}
						>
							<span className="material-symbols-rounded">menu</span>
						</Button>
						<MemoizeBackButton />
						<Button
							variant="ghost"
							size="icon-round"
							onClick={handleNavigateToHome}
							aria-label={t("nav.home")}
						>
							<span
								className={cn(
									"material-symbols-rounded",
									location.pathname === "/home" && "fill",
								)}
							>
								home
							</span>
						</Button>
					</div>

					<div className="appBar-group flex flex-row gap-[0.6em]">
						<Button
							variant="ghost"
							size="icon-round"
							onClick={toggleSearchDialog}
							aria-label={t("nav.search")}
						>
							<span className="material-symbols-rounded">search</span>
						</Button>
						<Button
							variant="ghost"
							size="icon-round"
							onClick={handleNavigateToFavorite}
							aria-label={t("nav.favorites")}
						>
							<span className="material-symbols-rounded">favorite</span>
						</Button>
						<UserAvatarMenu />
					</div>
				</header>
				<NavigationDrawer open={showDrawer} onClose={handleDrawerClose} />
			</>
		);
	}
};
