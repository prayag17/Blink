import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import React, { useState } from "react";
import { toast } from "sonner";
import AddServerDialog from "@/components/addServerDialog";
import CircularPageLoadingAnimation from "@/components/circularPageLoadingAnimation";
import {
	SettingsGroup,
	SettingsPage,
	SettingsRow,
	SettingsSection,
} from "@/components/settings";
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { useTranslation } from "@/i18n";
import { cn } from "@/lib/utils";
import {
	delServer,
	getAllServers,
	getDefaultServer,
	type ServerInfo,
	setDefaultServer,
} from "@/utils/storage/servers";
import { delUser } from "@/utils/storage/user";
import { useApiInContext } from "@/utils/store/api";

export const Route = createFileRoute("/_api/settings/changeServer/")({
	component: ChangeServerRoute,
});

const serverName = (server: ServerInfo | undefined) =>
	server?.systemInfo?.ServerName || "Unnamed server";

type PendingAction = { type: "switch" | "remove"; server: ServerInfo } | null;

function ChangeServerRoute() {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const createApi = useApiInContext((s) => s.createApi);
	const [addServerDialogOpen, setAddServerDialogOpen] = useState(false);
	const [pending, setPending] = useState<PendingAction>(null);
	const [busy, setBusy] = useState(false);

	const serversQuery = useQuery({
		queryKey: ["servers"],
		queryFn: getAllServers,
	});
	const activeServerQuery = useQuery({
		queryKey: ["activeServer"],
		queryFn: getDefaultServer,
	});

	if (serversQuery.isLoading || activeServerQuery.isLoading) {
		return <CircularPageLoadingAnimation />;
	}

	const servers = serversQuery.data ?? [];
	const activeServer = servers.find((s) => s.id === activeServerQuery.data);

	const handleSwitch = async (server: ServerInfo) => {
		setBusy(true);
		try {
			// Switching signs the current user out; the new server asks for a sign-in
			await delUser();
			await setDefaultServer(server.id);
			createApi(server.address, undefined);
			window.location.href = "/";
		} catch (error) {
			console.error(t("server.failedToSwitch"), error);
			toast.error(
				`Couldn't switch to ${serverName(server)}. Try again, or remove and re-add the server.`,
			);
			setBusy(false);
			setPending(null);
		}
	};

	const handleRemove = async (server: ServerInfo) => {
		setBusy(true);
		try {
			await delServer(server.id);
			await queryClient.invalidateQueries({ queryKey: ["servers"] });
			toast.success(`Removed ${serverName(server)}`);
		} catch (error) {
			console.error("Failed to remove server", error);
			toast.error(`Couldn't remove ${serverName(server)}. Try again.`);
		}
		setBusy(false);
		setPending(null);
	};

	return (
		<SettingsPage
			title={t("server.title")}
			description="Jellyfin servers you've added to Blink."
		>
			<SettingsSection
				description={
					activeServer
						? `Switching to another server signs you out of ${serverName(activeServer)}.`
						: undefined
				}
			>
				<SettingsGroup>
					{servers.map((server) => {
						const isActive = server.id === activeServer?.id;
						return (
							<SettingsRow
								key={server.id}
								title={serverName(server)}
								description={server.address}
								leading={
									<div
										className={cn(
											"mr-4 flex size-[42px] shrink-0 items-center justify-center rounded-xl",
											isActive
												? "bg-primary/16 text-primary"
												: "bg-white/6 text-foreground",
										)}
									>
										<span className="material-symbols-rounded">dns</span>
									</div>
								}
								control={
									isActive ? (
										<Badge
											variant="outline"
											className="border-primary text-primary"
										>
											<span
												className="material-symbols-rounded text-base"
												data-icon="inline-start"
											>
												check
											</span>
											{t("common.connected")}
										</Badge>
									) : (
										<div className="flex items-center gap-1">
											<Button
												size="sm"
												variant="outline"
												onClick={() => setPending({ type: "switch", server })}
											>
												Switch
											</Button>
											<Tooltip>
												<TooltipTrigger asChild>
													<Button
														variant="ghost"
														size="icon-round"
														className="text-muted-foreground"
														aria-label={`Remove ${serverName(server)}`}
														onClick={() =>
															setPending({ type: "remove", server })
														}
													>
														<span className="material-symbols-rounded">
															delete
														</span>
													</Button>
												</TooltipTrigger>
												<TooltipContent>Remove server</TooltipContent>
											</Tooltip>
										</div>
									)
								}
							/>
						);
					})}
					<SettingsRow
						title="Add a server"
						description="Connect Blink to another Jellyfin server."
						leading={
							<div className="mr-4 flex size-[42px] shrink-0 items-center justify-center rounded-xl border border-dashed border-white/25 text-muted-foreground">
								<span className="material-symbols-rounded">add</span>
							</div>
						}
						onClick={() => setAddServerDialogOpen(true)}
					/>
				</SettingsGroup>
			</SettingsSection>

			<AlertDialog
				open={Boolean(pending)}
				onOpenChange={(open) => !open && !busy && setPending(null)}
			>
				<AlertDialogContent>
					{pending && (
						<>
							<AlertDialogHeader>
								<AlertDialogTitle>
									{pending.type === "switch"
										? `Switch to ${serverName(pending.server)}?`
										: `Remove ${serverName(pending.server)}?`}
								</AlertDialogTitle>
								<AlertDialogDescription>
									{pending.type === "switch"
										? `You'll be signed out of ${serverName(activeServer)} and asked to sign in on ${serverName(pending.server)}.`
										: "Blink will forget this server. You can add it again at any time."}
								</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
								<Button
									variant={
										pending.type === "remove" ? "destructive" : "default"
									}
									disabled={busy}
									onClick={() =>
										pending.type === "switch"
											? handleSwitch(pending.server)
											: handleRemove(pending.server)
									}
								>
									{busy && <Spinner data-icon="inline-start" />}
									{pending.type === "switch"
										? "Switch server"
										: "Remove server"}
								</Button>
							</AlertDialogFooter>
						</>
					)}
				</AlertDialogContent>
			</AlertDialog>

			<AddServerDialog
				open={addServerDialogOpen}
				setAddServerDialog={setAddServerDialogOpen}
				sideEffect={async () => {
					await queryClient.invalidateQueries({ queryKey: ["servers"] });
				}}
			/>
		</SettingsPage>
	);
}
