import { useNavigate } from "@tanstack/react-router";
import React, { useCallback } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTranslation } from "@/i18n";
import useSignOut from "@/utils/hooks/useSignOut";
import { useApiInContext } from "@/utils/store/api";
import { useCentralStore } from "@/utils/store/central";

export const UserAvatarMenu = () => {
	const { t } = useTranslation();
	const api = useApiInContext((s) => s.api);
	const user = useCentralStore((s) => s.currentUser);
	const navigate = useNavigate();

	const signOut = useSignOut();
	const handleLogout = useCallback(async () => {
		await signOut();
	}, [signOut]);

	return (
		<DropdownMenu modal={false}>
			<DropdownMenuTrigger asChild>
				<Button
					variant="ghost"
					size="icon-round"
					aria-label={user?.Name ? `${user.Name} account menu` : "Account menu"}
				>
					{!!user?.Id && (
						<Avatar size="lg" className="appBar-avatar">
							{user?.PrimaryImageTag !== undefined && (
								<AvatarImage
									src={`${api?.basePath}/Users/${user?.Id}/Images/Primary`}
									alt={user?.Name ?? "image"}
								/>
							)}
							<AvatarFallback>
								<span className="material-symbols-rounded appBar-avatar-icon">
									account_circle
								</span>
							</AvatarFallback>
						</Avatar>
					)}
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent
				align="end"
				sideOffset={12}
				className="w-auto min-w-44"
			>
				<DropdownMenuGroup>
					<DropdownMenuItem onSelect={handleLogout}>
						<span className="material-symbols-rounded">logout</span>
						{t("common.logout")}
					</DropdownMenuItem>
				</DropdownMenuGroup>
				<DropdownMenuSeparator />
				<DropdownMenuGroup>
					<DropdownMenuItem
						onSelect={() => navigate({ to: "/settings/preferences" })}
					>
						<span className="material-symbols-rounded">tune</span>
						{t("settings.preferences")}
					</DropdownMenuItem>
					<DropdownMenuItem
						onSelect={() => navigate({ to: "/settings/about" })}
					>
						<span className="material-symbols-rounded">info</span>
						{t("nav.about")}
					</DropdownMenuItem>
				</DropdownMenuGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
};
