import { getUserViewApi } from "@jellyfin/sdk/lib/utils/api/user-view-api";
import { useQuery } from "@tanstack/react-query";
import React from "react";
import { Item, ItemContent, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetTitle,
} from "@/components/ui/sheet";
import { useTranslation } from "@/i18n";
import { useApiInContext } from "@/utils/store/api";
import { useCentralStore } from "@/utils/store/central";
import ListItemLink from "../listItemLink";
import { getTypeIcon } from "../utils/iconsCollection";

interface NavigationDrawerProps {
	open: boolean;
	onClose: () => void;
}

export const NavigationDrawer = ({ open, onClose }: NavigationDrawerProps) => {
	const { t } = useTranslation();
	const api = useApiInContext((s) => s.api);
	const [user] = useCentralStore((s) => [s.currentUser]);

	const libraries = useQuery({
		queryKey: ["libraries"],
		queryFn: async () => {
			if (!user?.Id || !api?.accessToken) {
				return;
			}
			const libs = await getUserViewApi(api).getUserViews({
				userId: user.Id,
			});
			return libs.data;
		},
		enabled: !!user?.Id && !!api?.accessToken,
		networkMode: "always",
	});

	return (
		<Sheet open={open} onOpenChange={(next) => !next && onClose()}>
			<SheetContent
				side="left"
				showCloseButton={false}
				className="library-drawer outline-none"
				// Focus the panel itself (as MUI's Drawer did) instead of the first
				// item, so "Close" doesn't open with a focus ring. Tab still moves
				// into the list and focus stays trapped inside.
				onOpenAutoFocus={(event) => {
					event.preventDefault();
					(event.currentTarget as HTMLElement | null)?.focus();
				}}
			>
				<SheetTitle className="sr-only">Navigation</SheetTitle>
				<SheetDescription className="sr-only">
					Libraries, settings and other pages
				</SheetDescription>
				<nav className="library-drawer-list">
					<Item asChild size="sm" className="list-item-link">
						<button type="button" onClick={onClose}>
							<ItemMedia>
								<span className="material-symbols-rounded">menu_open</span>
							</ItemMedia>
							<ItemContent>
								<ItemTitle className="list-item-link-label">
									{t("common.close")}
								</ItemTitle>
							</ItemContent>
						</button>
					</Item>
				</nav>
				<Separator />
				<nav className="library-drawer-list">
					<ListItemLink
						className="library-drawer-item"
						to="/home"
						icon="home"
						primary={t("nav.home")}
						onClick={onClose}
					/>
					{libraries.isSuccess &&
						libraries.data?.Items?.map((library) => (
							<ListItemLink
								className="library-drawer-item"
								key={library.Id}
								to="/library/$id"
								params={{ id: library.Id ?? "" }}
								icon={
									library.CollectionType && getTypeIcon(library.CollectionType)
								}
								primary={library.Name ?? "Library"}
								onClick={onClose}
							/>
						))}
				</nav>
				<Separator />
				<nav className="library-drawer-list">
					<ListItemLink
						to="/settings/preferences"
						icon="settings"
						primary={t("nav.settings")}
						className="library-drawer-item"
						onClick={onClose}
					/>
					<ListItemLink
						to="/settings/changeServer"
						icon="dns"
						primary={t("nav.changeServer")}
						className="library-drawer-item"
						onClick={onClose}
					/>
					<ListItemLink
						to="/settings/about"
						icon="info"
						primary={t("nav.about")}
						className="library-drawer-item"
						onClick={onClose}
					/>
				</nav>
			</SheetContent>
		</Sheet>
	);
};
