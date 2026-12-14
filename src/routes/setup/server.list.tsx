import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	createFileRoute,
	useNavigate,
	useRouter,
} from "@tanstack/react-router";
import React, { useLayoutEffect, useState } from "react";
import { toast } from "sonner";
import AppBarBackOnly from "@/components/appBar/backOnly";
import { useTranslation } from "@/i18n";
import {
	delServer,
	getAllServers,
	getDefaultServer,
	type ServerInfo,
	setDefaultServer,
} from "@/utils/storage/servers";
import { delUser } from "@/utils/storage/user";
import { useBackdropStore } from "@/utils/store/backdrop";
import "./serverList.scss";
import { useShallow } from "zustand/shallow";
import AddServerDialog from "@/components/addServerDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { useApiInContext } from "@/utils/store/api";

export const Route = createFileRoute("/setup/server/list")({
	component: ServerList,
});

function ServerList() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const router = useRouter();

	const createApi = useApiInContext((s) => s.createApi);

	const queryClient = useQueryClient();

	const servers = useQuery({
		queryKey: ["servers-list"],
		queryFn: async () => await getAllServers(),
	});

	const defaultServer = useQuery({
		queryKey: ["default-server"],
		queryFn: async () => await getDefaultServer(),
	});

	const handleServerChange = useMutation({
		mutationFn: async (server: ServerInfo) => {
			await delUser();
			await setDefaultServer(server.id);
			queryClient.clear();
			await defaultServer.refetch();
			createApi(server.address, undefined);
			queryClient.removeQueries();
		},
		onSuccess: async () => {
			navigate({ to: "/login" });
		},
		onError: (error) => {
			console.error(error);
			toast.error(t("server.errorChanging"));
		},
	});

	const handleDelete = async (server: ServerInfo) => {
		await delServer(server.id);

		if (server.id === defaultServer.data) {
			await delUser();
			await servers.refetch();

			if ((servers.data?.length ?? 0) > 1) {
				if (servers.data?.[0].id) {
					setDefaultServer(servers.data?.[0].id);
					createApi(servers.data?.[0].address, undefined);
				}
			} else {
				await setDefaultServer(null);
				await router.invalidate();
			}
			queryClient.removeQueries();
			navigate({ to: "/" });
		}
		toast.success(t("server.deleted"));

		await servers.refetch();
		await defaultServer.refetch();
	};

	const setBackdrop = useBackdropStore(
		useShallow((state) => state.setBackdrop),
	);

	useLayoutEffect(() => {
		setBackdrop("");
	}, []);

	const [addServerDialog, setAddServerDialog] = useState(false);

	return (
		<div className="server-list flex flex-column flex-center centered">
			<AppBarBackOnly />
			<Card className="glass w-full max-w-[600px] gap-6 rounded-2xl p-8">
				<CardHeader className="px-0">
					<CardTitle className="text-4xl font-bold">
						{t("server.title")}
					</CardTitle>
					<CardAction>
						<Button
							variant="secondary"
							size="icon-round"
							onClick={() => setAddServerDialog(true)}
							aria-label="Add server"
						>
							<span className="material-symbols-rounded">add</span>
						</Button>
					</CardAction>
				</CardHeader>

				<CardContent className="flex flex-col gap-4 px-0">
					{servers.isSuccess &&
						servers.data.map((server) => (
							<Item
								key={server.id}
								variant="outline"
								className="server-list-item flex-nowrap gap-4 rounded-2xl border-white/5 bg-black/20 p-4"
							>
								<ItemMedia>
									<span className="material-symbols-rounded text-2xl opacity-70">
										dns
									</span>
								</ItemMedia>
								<ItemContent className="min-w-0">
									<ItemTitle className="text-xl font-semibold">
										{server.systemInfo?.ServerName}
										{server.id === defaultServer.data && (
											<Badge className="h-5 text-[0.7rem] font-bold">
												{t("common.current")}
											</Badge>
										)}
									</ItemTitle>
									<ItemDescription className="truncate">
										{server.address}
									</ItemDescription>
								</ItemContent>
								<ItemActions>
									<Button
										variant="secondary"
										size="icon-round-sm"
										onClick={() => {
											handleServerChange.mutate(server);
										}}
										disabled={handleServerChange.isPending}
										className="hover:bg-primary hover:text-primary-foreground"
										aria-label={`Connect to ${server.systemInfo?.ServerName ?? server.address}`}
									>
										<span className="material-symbols-rounded">login</span>
									</Button>
									<Button
										variant="secondary"
										size="icon-round-sm"
										onClick={() => handleDelete(server)}
										className="hover:bg-destructive hover:text-white"
										aria-label={`Remove ${server.systemInfo?.ServerName ?? server.address}`}
									>
										<span className="material-symbols-rounded">delete</span>
									</Button>
								</ItemActions>
							</Item>
						))}
				</CardContent>
			</Card>
			<AddServerDialog
				open={addServerDialog}
				sideEffect={() => servers.refetch()}
				setAddServerDialog={setAddServerDialog}
			/>
		</div>
	);
}
export default ServerList;
