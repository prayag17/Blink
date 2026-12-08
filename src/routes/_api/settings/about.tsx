import { Box, Button, CircularProgress, Typography } from "@mui/material";
import { useMutation, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { relaunch } from "@tauri-apps/plugin-process";
import { open } from "@tauri-apps/plugin-shell";
import { useSnackbar } from "notistack";
import React, { type ReactNode } from "react";
import blinkIcon from "@/assets/icon.svg";
import {
	SettingsGroup,
	SettingsPage,
	SettingsRow,
	SettingsSection,
} from "@/components/settings";
import {
	getSystemInfoQueryOptions,
	getUpdateQueryOptions,
} from "@/utils/queries/about";
import { useApiInContext } from "@/utils/store/api";
import { version } from "../../../../package.json";

export const Route = createFileRoute("/_api/settings/about")({
	component: RouteComponent,
	loader: async ({ context: { queryClient, api } }) => {
		await queryClient.ensureQueryData(getSystemInfoQueryOptions(api));
		// Don't block (or fail) the page on the update check
		queryClient.prefetchQuery(getUpdateQueryOptions);
	},
});

const LINKS = [
	{
		icon: "code",
		title: "Source code",
		description: "github.com/prayag17/Blink",
		url: "https://github.com/prayag17/Blink",
	},
	{
		icon: "bug_report",
		title: "Report a problem",
		description: "Open an issue on GitHub",
		url: "https://github.com/prayag17/Blink/issues",
	},
	{
		icon: "volunteer_activism",
		title: "Sponsor Blink",
		description: "Support development on GitHub Sponsors",
		url: "https://github.com/sponsors/prayag17",
	},
	{
		icon: "public",
		title: "Jellyfin",
		description: "jellyfin.org",
		url: "https://jellyfin.org",
	},
] as const;

function Value({ children }: { children: ReactNode }) {
	return (
		<Typography
			variant="body2"
			noWrap
			sx={{ color: "text.secondary", fontVariantNumeric: "tabular-nums" }}
		>
			{children}
		</Typography>
	);
}

function UpdateRow() {
	const { enqueueSnackbar } = useSnackbar();
	const update = useQuery({ ...getUpdateQueryOptions, retry: false });
	const install = useMutation({
		mutationFn: async () => {
			await update.data?.downloadAndInstall();
			await relaunch();
		},
		onError: (error) =>
			enqueueSnackbar(`The update couldn't be installed. ${error}`, {
				variant: "error",
			}),
	});

	if (update.isPending || update.isFetching) {
		return (
			<SettingsRow
				icon="update"
				title="Checking for updates…"
				control={<CircularProgress size={20} />}
			/>
		);
	}

	if (update.isError) {
		return (
			<SettingsRow
				icon="sync_problem"
				title="Couldn't check for updates"
				description="Check your internet connection, then try again."
				control={
					<Button
						size="small"
						color="inherit"
						variant="outlined"
						onClick={() => update.refetch()}
						sx={{
							textTransform: "none",
							borderColor: "rgb(255 255 255 / 0.2)",
						}}
					>
						Try again
					</Button>
				}
			/>
		);
	}

	if (update.data) {
		return (
			<SettingsRow
				icon="new_releases"
				title={`Version ${update.data.version} is available`}
				description="Blink restarts to finish installing."
				control={
					<Button
						size="small"
						variant="contained"
						loading={install.isPending}
						onClick={() => install.mutate()}
						sx={{ textTransform: "none" }}
					>
						Install and restart
					</Button>
				}
			/>
		);
	}

	return (
		<SettingsRow
			icon="verified"
			title="Blink is up to date"
			control={
				<Button
					size="small"
					color="inherit"
					variant="outlined"
					onClick={() => update.refetch()}
					sx={{ textTransform: "none", borderColor: "rgb(255 255 255 / 0.2)" }}
				>
					Check again
				</Button>
			}
		/>
	);
}

function RouteComponent() {
	const api = useApiInContext((s) => s.api);
	const systemInfo = useSuspenseQuery(getSystemInfoQueryOptions(api));

	return (
		<SettingsPage
			title="Blink"
			description={`Version ${version}`}
			media={
				<Box
					component="img"
					src={blinkIcon}
					alt=""
					sx={{ width: 56, height: 56, flexShrink: 0 }}
				/>
			}
		>
			<SettingsSection title="Updates">
				<SettingsGroup>
					<UpdateRow />
				</SettingsGroup>
			</SettingsSection>

			<SettingsSection title="Server">
				<SettingsGroup>
					<SettingsRow
						icon="dns"
						title="Name"
						control={<Value>{systemInfo.data.ServerName}</Value>}
					/>
					<SettingsRow
						icon="deployed_code"
						title="Jellyfin version"
						control={<Value>{systemInfo.data.Version}</Value>}
					/>
					<SettingsRow
						icon="link"
						title="Address"
						control={<Value>{api?.basePath}</Value>}
					/>
				</SettingsGroup>
			</SettingsSection>

			<SettingsSection title="Links">
				<SettingsGroup>
					{LINKS.map((link) => (
						<SettingsRow
							key={link.url}
							icon={link.icon}
							title={link.title}
							description={link.description}
							trailingIcon="open_in_new"
							onClick={() => open(link.url)}
						/>
					))}
				</SettingsGroup>
			</SettingsSection>
		</SettingsPage>
	);
}
