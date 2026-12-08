import {
	Avatar,
	alpha,
	Box,
	Divider,
	IconButton,
	List,
	ListItemButton,
	type ListItemButtonProps,
	Stack,
	Tooltip,
	Typography,
} from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import {
	createFileRoute,
	createLink,
	Outlet,
	useLocation,
	useNavigate,
} from "@tanstack/react-router";
import React, { forwardRef, useEffect } from "react";
import { useShallow } from "zustand/shallow";
import blinkIcon from "@/assets/icon.svg";
import BackButton from "@/components/buttons/backButton";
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
	{ to: "/settings/preferences", icon: "tune", label: "Preferences" },
	{ to: "/settings/changeServer", icon: "dns", label: "Servers" },
	{ to: "/settings/about", icon: "info", label: "About" },
] as const;

const NAV_ITEM_HEIGHT = 44;
const NAV_ITEM_GAP = 2;

const NavLinkButton = createLink(
	forwardRef<HTMLAnchorElement, ListItemButtonProps<"a">>((props, ref) => (
		<ListItemButton component="a" ref={ref} {...props} />
	)),
);

function SettingsRoute() {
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
		<Box
			sx={{
				display: "grid",
				gridTemplateColumns: { xs: "1fr", md: "17rem 1fr" },
				gridTemplateRows: { xs: "auto minmax(0, 1fr)", md: "minmax(0, 1fr)" },
				width: "100vw",
				height: "100vh",
				bgcolor: "background.default",
			}}
		>
			<Box
				component="aside"
				sx={(theme) => ({
					display: "flex",
					flexDirection: { xs: "row", md: "column" },
					alignItems: { xs: "center", md: "stretch" },
					gap: { xs: 1, md: 4 },
					px: { xs: 1.5, md: 2 },
					py: { xs: 1, md: 2.5 },
					overflowX: { xs: "auto", md: "hidden" },
					overflowY: { md: "auto" },
					borderRight: { md: "1px solid rgb(255 255 255 / 0.06)" },
					borderBottom: { xs: "1px solid rgb(255 255 255 / 0.06)", md: 0 },
					// Theme-tinted glow, echoing the login screens
					background: `radial-gradient(140% 55% at 0% 0%, ${alpha(theme.palette.primary.main, 0.16)}, transparent 62%),
						radial-gradient(120% 45% at 100% 100%, ${alpha(theme.palette.secondary.main, 0.14)}, transparent 65%),
						${theme.palette.background.paper}`,
				})}
			>
				<Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
					<BackButton />
					<Tooltip title="Home">
						<IconButton
							aria-label="Home"
							onClick={() => navigate({ to: "/home" })}
						>
							<span className="material-symbols-rounded">home</span>
						</IconButton>
					</Tooltip>
				</Stack>

				<Stack
					direction="row"
					spacing={1.5}
					sx={{
						display: { xs: "none", md: "flex" },
						alignItems: "center",
						px: 1,
					}}
				>
					<Box
						sx={(theme) => ({
							width: 46,
							height: 46,
							flexShrink: 0,
							p: "2px",
							borderRadius: "50%",
							background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
						})}
					>
						<Avatar
							src={avatarSrc}
							alt=""
							sx={{
								width: "100%",
								height: "100%",
								border: "2px solid",
								borderColor: "background.paper",
								bgcolor: "background.default",
								color: "text.primary",
								fontWeight: 700,
							}}
						>
							{user?.Name?.charAt(0).toUpperCase()}
						</Avatar>
					</Box>
					<Box sx={{ minWidth: 0 }}>
						<Typography noWrap sx={{ fontWeight: 700, lineHeight: 1.3 }}>
							{user?.Name}
						</Typography>
						<Typography variant="body2" noWrap sx={{ color: "text.secondary" }}>
							{serverInfo.data?.ServerName ?? " "}
						</Typography>
					</Box>
				</Stack>

				<Box sx={{ position: "relative", flexShrink: 0 }}>
					{activeIndex >= 0 && (
						<Box
							aria-hidden
							sx={(theme) => ({
								display: { xs: "none", md: "block" },
								position: "absolute",
								left: 0,
								right: 0,
								top: 0,
								height: NAV_ITEM_HEIGHT,
								borderRadius: "12px",
								bgcolor: alpha(theme.palette.primary.main, 0.14),
								transform: `translateY(${activeIndex * (NAV_ITEM_HEIGHT + NAV_ITEM_GAP)}px)`,
								transition: "transform 260ms cubic-bezier(0.2, 0.8, 0.2, 1)",
								"@media (prefers-reduced-motion: reduce)": {
									transition: "none",
								},
							})}
						/>
					)}
					<List
						component="nav"
						aria-label="Settings"
						disablePadding
						sx={{
							position: "relative",
							display: "flex",
							flexDirection: { xs: "row", md: "column" },
							gap: `${NAV_ITEM_GAP}px`,
						}}
					>
						{NAV_ITEMS.map((item, index) => {
							const active = index === activeIndex;
							return (
								<NavLinkButton
									key={item.to}
									to={item.to}
									aria-current={active ? "page" : undefined}
									sx={(theme) => ({
										height: NAV_ITEM_HEIGHT,
										flexGrow: 0,
										gap: 1.5,
										px: 1.5,
										borderRadius: "12px",
										color: active ? "text.primary" : "text.secondary",
										bgcolor: {
											xs: active
												? alpha(theme.palette.primary.main, 0.14)
												: "transparent",
											md: "transparent",
										},
										"&:hover": { bgcolor: "rgb(255 255 255 / 0.04)" },
										transition: "color 150ms ease",
									})}
								>
									<Box
										component="span"
										className="material-symbols-rounded"
										sx={{
											fontSize: 21,
											color: active ? "primary.main" : "inherit",
											fontVariationSettings: active ? "'FILL' 1" : undefined,
											transition: "color 150ms ease",
										}}
									>
										{item.icon}
									</Box>
									<Typography
										noWrap
										sx={{
											fontSize: "0.9375rem",
											fontWeight: active ? 600 : 500,
										}}
									>
										{item.label}
									</Typography>
								</NavLinkButton>
							);
						})}
					</List>
				</Box>

				<Box sx={{ display: { xs: "none", md: "block" }, mt: "auto" }}>
					<Divider sx={{ borderColor: "rgb(255 255 255 / 0.06)", mb: 1.5 }} />
					<Stack
						direction="row"
						spacing={1.25}
						sx={{ alignItems: "center", pl: 1 }}
					>
						<Box
							component="img"
							src={blinkIcon}
							alt=""
							sx={{ width: 22, height: 22, flexShrink: 0 }}
						/>
						<Typography
							variant="body2"
							noWrap
							sx={{ flexGrow: 1, color: "text.secondary" }}
						>
							Blink {version}
						</Typography>
						<Tooltip title="Sign out">
							<IconButton aria-label="Sign out" onClick={signOut} size="small">
								<span className="material-symbols-rounded">logout</span>
							</IconButton>
						</Tooltip>
					</Stack>
				</Box>
			</Box>
			<Box sx={{ minWidth: 0, minHeight: 0 }}>
				<Outlet />
			</Box>
		</Box>
	);
}
