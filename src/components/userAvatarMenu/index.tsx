import {
	Avatar,
	Divider,
	IconButton,
	ListItemIcon,
	Menu,
	MenuItem,
} from "@mui/material";
import { useNavigate } from "@tanstack/react-router";
import React, {
	type MouseEventHandler,
	useCallback,
	useMemo,
	useState,
} from "react";
import useSignOut from "@/utils/hooks/useSignOut";
import { useApiInContext } from "@/utils/store/api";
import { useCentralStore } from "@/utils/store/central";

export const UserAvatarMenu = () => {
	const api = useApiInContext((s) => s.api);
	const user = useCentralStore((s) => s.currentUser);
	const navigate = useNavigate();

	const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
	const openMenu = Boolean(anchorEl);

	const handleMenuOpen: MouseEventHandler<HTMLButtonElement> = useCallback(
		(event) => {
			setAnchorEl(event.currentTarget);
		},
		[],
	);

	const handleMenuClose = useCallback(() => {
		setAnchorEl(null);
	}, []);

	const signOut = useSignOut();
	const handleLogout = useCallback(async () => {
		setAnchorEl(null);
		await signOut();
	}, [signOut]);

	const menuButtonSx = useMemo(() => ({ p: 0 }), []);
	const menuStyle = useMemo(() => ({ mt: 2 }), []);

	return (
		<div>
			<IconButton sx={menuButtonSx} onClick={handleMenuOpen}>
				{!!user?.Id &&
					(user?.PrimaryImageTag === undefined ? (
						<Avatar className="appBar-avatar" alt={user?.Name ?? "image"}>
							<span className="material-symbols-rounded appBar-avatar-icon">
								account_circle
							</span>
						</Avatar>
					) : (
						<Avatar
							className="appBar-avatar"
							src={`${api?.basePath}/Users/${user?.Id}/Images/Primary`}
							alt={user?.Name ?? "image"}
						>
							<span className="material-symbols-rounded appBar-avatar-icon">
								account_circle
							</span>
						</Avatar>
					))}
			</IconButton>
			<Menu
				anchorEl={anchorEl}
				open={openMenu}
				onClose={handleMenuClose}
				sx={menuStyle}
				disableScrollLock
				slotProps={{ paper: { className: "glass" } }}
			>
				<MenuItem
					onClick={() => {
						handleLogout();
						handleMenuClose();
					}}
				>
					<ListItemIcon>
						<span className="material-symbols-rounded">logout</span>
					</ListItemIcon>
					Logout
				</MenuItem>
				<Divider />
				<MenuItem
					onClick={() => {
						navigate({ to: "/settings/preferences" });
						handleMenuClose();
					}}
				>
					<ListItemIcon>
						<span className="material-symbols-rounded">tune</span>
					</ListItemIcon>
					Preferences
				</MenuItem>
				<MenuItem
					onClick={() => {
						navigate({ to: "/settings/about" });
						handleMenuClose();
					}}
				>
					<ListItemIcon>
						<span className="material-symbols-rounded">info</span>
					</ListItemIcon>
					About
				</MenuItem>
			</Menu>
		</div>
	);
};
