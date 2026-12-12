import { useMutation, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { relaunch } from "@tauri-apps/plugin-process";
import { open } from "@tauri-apps/plugin-shell";
import { toast } from "sonner";
import React, { type ReactNode } from "react";
import blinkIcon from "@/assets/icon.svg";
import type { TranslationKey } from "@/i18n";
import { useTranslation } from "@/i18n";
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

const LINKS: Array<{
	icon: string;
	titleKey: TranslationKey;
	/** Translated description, when the text is not a plain address. */
	descriptionKey?: TranslationKey;
	description?: string;
	url: string;
}> = [
	{
		icon: "code",
		titleKey: "about.links.sourceCode",
		description: "github.com/prayag17/Blink",
		url: "https://github.com/prayag17/Blink",
	},
	{
		icon: "bug_report",
		titleKey: "about.links.reportProblem",
		descriptionKey: "about.links.reportProblemDescription",
		url: "https://github.com/prayag17/Blink/issues",
	},
	{
		icon: "volunteer_activism",
		titleKey: "about.links.sponsor",
		descriptionKey: "about.links.sponsorDescription",
		url: "https://github.com/sponsors/prayag17",
	},
	{
		icon: "public",
		titleKey: "about.links.jellyfin",
		description: "jellyfin.org",
		url: "https://jellyfin.org",
	},
];

function Value({ children }: { children: ReactNode }) {
	return (
		<span className="truncate text-sm text-muted-foreground tabular-nums">
			{children}
		</span>
	);
}

function UpdateRow() {
	const { t } = useTranslation();
	const update = useQuery({ ...getUpdateQueryOptions, retry: false });
	const install = useMutation({
		mutationFn: async () => {
			await update.data?.downloadAndInstall();
			await relaunch();
		},
		onError: (error) =>
			toast.error(t("about.update.installFailed", { error: String(error) })),
	});

	if (update.isPending || update.isFetching) {
		return (
			<SettingsRow
				icon="update"
				title={t("about.update.checking")}
				control={<Spinner className="size-5 text-primary" />}
			/>
		);
	}

	if (update.isError) {
		return (
			<SettingsRow
				icon="sync_problem"
				title={t("about.update.checkFailed")}
				description={t("about.update.checkFailedDescription")}
				control={
					<Button variant="outline" onClick={() => update.refetch()}>
						{t("about.update.tryAgain")}
					</Button>
				}
			/>
		);
	}

	if (update.data) {
		return (
			<SettingsRow
				icon="new_releases"
				title={t("about.update.available", {
					version: update.data.version,
				})}
				description={t("about.update.restartNote")}
				control={
					<Button
						disabled={install.isPending}
						onClick={() => install.mutate()}
					>
						{install.isPending && <Spinner data-icon="inline-start" />}
						{t("about.update.installAndRestart")}
					</Button>
				}
			/>
		);
	}

	return (
		<SettingsRow
			icon="verified"
			title={t("about.update.upToDate")}
			control={
				<Button variant="outline" onClick={() => update.refetch()}>
					{t("about.update.checkAgain")}
				</Button>
			}
		/>
	);
}

function RouteComponent() {
	const { t } = useTranslation();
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

			<SettingsSection title={t("common.links")}>
				<SettingsGroup>
					{LINKS.map((link) => (
						<SettingsRow
							key={link.url}
							icon={link.icon}
							title={t(link.titleKey)}
							description={
								link.descriptionKey ? t(link.descriptionKey) : link.description
							}
							trailingIcon="open_in_new"
							onClick={() => open(link.url)}
						/>
					))}
				</SettingsGroup>
			</SettingsSection>
		</SettingsPage>
	);
}
