import { useQuery } from "@tanstack/react-query";
import {
	createFileRoute,
	Link,
	Outlet,
	useLocation,
	useNavigate,
} from "@tanstack/react-router";
import React, { useEffect } from "react";
import { useShallow } from "zustand/shallow";
import blinkIcon from "@/assets/icon.svg";
import BackButton from "@/components/buttons/backButton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { useTranslation } from "@/i18n";
import { cn } from "@/lib/utils";
import useSignOut from "@/utils/hooks/useSignOut";
import { getSystemInfoQueryOptions } from "@/utils/queries/about";
import { useApiInContext } from "@/utils/store/api";
import { useBackdropStore } from "@/utils/store/backdrop";
import { useCentralStore } from "@/utils/store/central";
import { version } from "../../../package.json";

export const Route = createFileRoute("/_api/settings")({
	component: SettingsRoute,
});

const NAV_ITEMS = [
	{
		to: "/settings/preferences",
		icon: "tune",
		labelKey: "settings.preferences",
	},
	{ to: "/settings/changeServer", icon: "dns", labelKey: "server.title" },
	{ to: "/settings/about", icon: "info", labelKey: "nav.about" },
] as const;

const NAV_ITEM_HEIGHT = 44;
const NAV_ITEM_GAP = 2;

// Theme-tinted glow, echoing the login screens
const ASIDE_BACKGROUND = `radial-gradient(140% 55% at 0% 0%, color-mix(in srgb, var(--primary) 16%, transparent), transparent 62%),
	radial-gradient(120% 45% at 100% 100%, color-mix(in srgb, var(--clr-secondary-default) 14%, transparent), transparent 65%),
	var(--clr-background-dark)`;

function SettingsRoute() {
	const { t } = useTranslation();
	const setBackdrop = useBackdropStore(useShallow((s) => s.setBackdrop));
	const api = useApiInContext((s) => s.api);
	const user = useCentralStore((s) => s.currentUser);
	const navigate = useNavigate();
	const signOut = useSignOut();
	const { pathname } = useLocation();
	const serverInfo = useQuery({
		...getSystemInfoQueryOptions(api),
		enabled: Boolean(api),
	});

	useEffect(() => {
		setBackdrop("");
	}, [setBackdrop]);

	const activeIndex = NAV_ITEMS.findIndex((item) =>
		pathname.startsWith(item.to),
	);

	const avatarSrc =
		user?.PrimaryImageTag && api
			? `${api.basePath}/Users/${user.Id}/Images/Primary?tag=${user.PrimaryImageTag}&quality=90&fillWidth=96&fillHeight=96`
			: undefined;

	return (
		<div className="grid h-screen w-screen grid-cols-1 grid-rows-[auto_minmax(0,1fr)] bg-background md:grid-cols-[17rem_1fr] md:grid-rows-[minmax(0,1fr)]">
			<aside
				className="flex flex-row items-center gap-2 overflow-x-auto border-b border-white/6 px-3 py-2 md:flex-col md:items-stretch md:gap-8 md:overflow-x-hidden md:overflow-y-auto md:border-r md:border-b-0 md:px-4 md:py-5"
				style={{ background: ASIDE_BACKGROUND }}
			>
				<div className="flex shrink-0 flex-row gap-1">
					<BackButton />
					<Tooltip>
						<TooltipTrigger asChild>
							<Button
								variant="ghost"
								size="icon-round"
								aria-label={t("nav.home")}
								onClick={() => navigate({ to: "/home" })}
							>
								<span className="material-symbols-rounded">home</span>
							</Button>
						</TooltipTrigger>
						<TooltipContent>{t("nav.home")}</TooltipContent>
					</Tooltip>
				</div>

				<div className="hidden flex-row items-center gap-3 px-2 md:flex">
					<div className="size-[46px] shrink-0 rounded-full bg-linear-135 from-primary to-(--clr-secondary-default) p-0.5">
						<Avatar className="size-full border-2 border-surface">
							{avatarSrc && <AvatarImage src={avatarSrc} alt="" />}
							<AvatarFallback className="bg-background font-bold text-foreground">
								{user?.Name?.charAt(0).toUpperCase()}
							</AvatarFallback>
						</Avatar>
					</div>
					<div className="min-w-0">
						<p className="truncate leading-[1.3] font-bold">{user?.Name}</p>
						<p className="truncate text-sm text-muted-foreground">
							{serverInfo.data?.ServerName ?? " "}
						</p>
					</div>
				</div>

				<div className="relative shrink-0">
					{activeIndex >= 0 && (
						<div
							aria-hidden
							className="absolute inset-x-0 top-0 hidden rounded-xl bg-primary/14 transition-transform duration-260 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none md:block"
							style={{
								height: NAV_ITEM_HEIGHT,
								transform: `translateY(${activeIndex * (NAV_ITEM_HEIGHT + NAV_ITEM_GAP)}px)`,
							}}
						/>
					)}
					<nav
						aria-label={t("nav.settings")}
						className="relative flex flex-row md:flex-col"
						style={{ gap: NAV_ITEM_GAP }}
					>
						{NAV_ITEMS.map((item, index) => {
							const active = index === activeIndex;
							return (
								<Link
									key={item.to}
									to={item.to}
									aria-current={active ? "page" : undefined}
									className={cn(
										"flex grow-0 items-center gap-3 rounded-xl px-3 no-underline transition-colors duration-150 hover:bg-white/4",
										active
											? "bg-primary/14 text-foreground md:bg-transparent"
											: "text-muted-foreground",
									)}
									style={{ height: NAV_ITEM_HEIGHT }}
								>
									<span
										className={cn(
											"material-symbols-rounded text-[21px] transition-colors duration-150",
											active && "fill text-primary",
										)}
									>
										{item.icon}
									</span>
									<span
										className={cn(
											"truncate text-[0.9375rem]",
											active ? "font-semibold" : "font-medium",
										)}
									>
										{t(item.labelKey)}
									</span>
								</Link>
							);
						})}
					</nav>
				</div>

				<div className="mt-auto hidden md:block">
					<Separator className="mb-3 bg-white/6" />
					<div className="flex flex-row items-center gap-2.5 pl-2">
						<img src={blinkIcon} alt="" className="size-[22px] shrink-0" />
						<p className="grow truncate text-sm text-muted-foreground">
							Blink {version}
						</p>
						<Tooltip>
							<TooltipTrigger asChild>
								<Button
									variant="ghost"
									size="icon-round-sm"
									aria-label={t("common.signOut")}
									onClick={signOut}
								>
									<span className="material-symbols-rounded">logout</span>
								</Button>
							</TooltipTrigger>
							<TooltipContent>{t("common.signOut")}</TooltipContent>
						</Tooltip>
					</div>
				</div>
			</aside>
			<div className="min-h-0 min-w-0">
				<Outlet />
			</div>
		</div>
	);
}
