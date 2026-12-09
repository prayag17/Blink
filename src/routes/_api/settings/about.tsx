import { useMutation, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { relaunch } from "@tauri-apps/plugin-process";
import { open } from "@tauri-apps/plugin-shell";
import { toast } from "sonner";
import React, { type ReactNode } from "react";
import blinkIcon from "@/assets/icon.svg";
import {
	SettingsGroup,
	SettingsPage,
	SettingsRow,
	SettingsSection,
} from "@/components/settings";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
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
		<span className="truncate text-sm text-muted-foreground tabular-nums">
			{children}
		</span>
	);
}

function UpdateRow() {
	const update = useQuery({ ...getUpdateQueryOptions, retry: false });
	const install = useMutation({
		mutationFn: async () => {
			await update.data?.downloadAndInstall();
			await relaunch();
		},
		onError: (error) =>
			toast.error(`The update couldn't be installed. ${error}`),
	});

	if (update.isPending || update.isFetching) {
		return (
			<SettingsRow
				icon="update"
				title="Checking for updates…"
				control={<Spinner className="size-5 text-primary" />}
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
					<Button variant="outline" onClick={() => update.refetch()}>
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
						disabled={install.isPending}
						onClick={() => install.mutate()}
					>
						{install.isPending && <Spinner data-icon="inline-start" />}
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
				<Button variant="outline" onClick={() => update.refetch()}>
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
				<img src={blinkIcon} alt="" className="size-14 shrink-0" />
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
