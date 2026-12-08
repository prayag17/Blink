import {
	Avatar,
	alpha,
	Button,
	Chip,
	Dialog,
	DialogActions,
	DialogContent,
	DialogContentText,
	DialogTitle,
	IconButton,
	Stack,
	Tooltip,
} from "@mui/material";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useSnackbar } from "notistack";
import React, { useState } from "react";
import AddServerDialog from "@/components/addServerDialog";
import CircularPageLoadingAnimation from "@/components/circularPageLoadingAnimation";
import {
	SettingsGroup,
	SettingsPage,
	SettingsRow,
	SettingsSection,
} from "@/components/settings";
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
	const queryClient = useQueryClient();
	const createApi = useApiInContext((s) => s.createApi);
	const { enqueueSnackbar } = useSnackbar();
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
			console.error("Failed to switch server", error);
			enqueueSnackbar(
				`Couldn't switch to ${serverName(server)}. Try again, or remove and re-add the server.`,
				{ variant: "error" },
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
			enqueueSnackbar(`Removed ${serverName(server)}`, { variant: "success" });
		} catch (error) {
			console.error("Failed to remove server", error);
			enqueueSnackbar(`Couldn't remove ${serverName(server)}. Try again.`, {
				variant: "error",
			});
		}
		setBusy(false);
		setPending(null);
	};

	return (
		<SettingsPage
			title="Servers"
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
									<Avatar
										variant="rounded"
										sx={(theme) => ({
											mr: 2,
											width: 42,
											height: 42,
											borderRadius: "12px",
											bgcolor: isActive
												? alpha(theme.palette.primary.main, 0.16)
												: "rgb(255 255 255 / 0.06)",
											color: isActive ? "primary.main" : "text.primary",
										})}
									>
										<span className="material-symbols-rounded">dns</span>
									</Avatar>
								}
								control={
									isActive ? (
										<Chip
											size="small"
											color="primary"
											variant="outlined"
											label="Connected"
											icon={
												<span
													className="material-symbols-rounded"
													style={{ fontSize: 16 }}
												>
													check
												</span>
											}
										/>
									) : (
										<Stack
											direction="row"
											spacing={0.5}
											sx={{ alignItems: "center" }}
										>
											<Button
												size="small"
												variant="outlined"
												color="inherit"
												onClick={() => setPending({ type: "switch", server })}
												sx={{
													textTransform: "none",
													borderColor: "rgb(255 255 255 / 0.2)",
												}}
											>
												Switch
											</Button>
											<Tooltip title="Remove server">
												<IconButton
													aria-label={`Remove ${serverName(server)}`}
													onClick={() => setPending({ type: "remove", server })}
													sx={{ color: "text.secondary" }}
												>
													<span className="material-symbols-rounded">
														delete
													</span>
												</IconButton>
											</Tooltip>
										</Stack>
									)
								}
							/>
						);
					})}
					<SettingsRow
						title="Add a server"
						description="Connect Blink to another Jellyfin server."
						leading={
							<Avatar
								variant="rounded"
								sx={{
									mr: 2,
									width: 42,
									height: 42,
									borderRadius: "12px",
									bgcolor: "transparent",
									border: "1px dashed rgb(255 255 255 / 0.25)",
									color: "text.secondary",
								}}
							>
								<span className="material-symbols-rounded">add</span>
							</Avatar>
						}
						onClick={() => setAddServerDialogOpen(true)}
					/>
				</SettingsGroup>
			</SettingsSection>

			<Dialog
				open={Boolean(pending)}
				onClose={() => !busy && setPending(null)}
				maxWidth="xs"
				fullWidth
			>
				{pending && (
					<>
						<DialogTitle>
							{pending.type === "switch"
								? `Switch to ${serverName(pending.server)}?`
								: `Remove ${serverName(pending.server)}?`}
						</DialogTitle>
						<DialogContent>
							<DialogContentText>
								{pending.type === "switch"
									? `You'll be signed out of ${serverName(activeServer)} and asked to sign in on ${serverName(pending.server)}.`
									: "Blink will forget this server. You can add it again at any time."}
							</DialogContentText>
						</DialogContent>
						<DialogActions sx={{ px: 3, pb: 2.5 }}>
							<Button
								color="inherit"
								onClick={() => setPending(null)}
								disabled={busy}
								sx={{ textTransform: "none" }}
							>
								Cancel
							</Button>
							<Button
								variant="contained"
								color={pending.type === "remove" ? "error" : "primary"}
								loading={busy}
								onClick={() =>
									pending.type === "switch"
										? handleSwitch(pending.server)
										: handleRemove(pending.server)
								}
								sx={{ textTransform: "none" }}
							>
								{pending.type === "switch" ? "Switch server" : "Remove server"}
							</Button>
						</DialogActions>
					</>
				)}
			</Dialog>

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
