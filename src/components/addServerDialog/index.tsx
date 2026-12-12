import { useMutation } from "@tanstack/react-query";
import React, { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
} from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { useTranslation } from "@/i18n";
import { cn } from "@/lib/utils";
import { setServer } from "@/utils/storage/servers";
import { jellyfin } from "@/utils/store/api";

type AddServerDialogProps = {
	open: boolean;
	setAddServerDialog: (value: boolean) => void;
	sideEffect?: () => Promise<unknown>;
	hideBackdrop?: boolean;
};

export default function AddServerDialog(props: AddServerDialogProps) {
	const { t } = useTranslation();
	const { open, setAddServerDialog, sideEffect, hideBackdrop } = props;

	const [serverIp, setServerIp] = useState("");
	const addServer = useMutation({
		mutationKey: ["add-server"],
		mutationFn: async () => {
			const servers =
				await jellyfin.discovery.getRecommendedServerCandidates(serverIp);
			const bestServer = jellyfin.discovery.findBestServer(servers);
			return bestServer;
		},
		onSuccess: async (bestServer) => {
			if (bestServer) {
				await setServer(bestServer.systemInfo?.Id ?? "", bestServer);
				setAddServerDialog(false);
				toast.success(t("server.clientAddedRefresh"));
				if (sideEffect) {
					await sideEffect();
				}
			}
		},
		onError: (err) => {
			console.error(err);
			toast.error(`${err}`);
			toast.error(t("common.somethingWentWrong"));
		},
		onSettled: async (bestServer) => {
			if (!bestServer) {
				toast.error(t("server.notJellyfin"));
			}
		},
	});

	return (
		<Dialog open={open} onOpenChange={setAddServerDialog}>
			<DialogContent
				showCloseButton={false}
				className={cn(
					"glass gap-6 rounded-2xl p-8 sm:max-w-xl",
					hideBackdrop && "shadow-none",
				)}
			>
				<DialogHeader className="items-center text-center">
					<span className="material-symbols-rounded text-5xl text-primary">
						add_to_queue
					</span>
					<DialogTitle className="text-2xl font-bold">
						{t("server.connectToServer")}
					</DialogTitle>
					<DialogDescription>
						{t("server.enterAddressToContinue")}
					</DialogDescription>
				</DialogHeader>

				<form
					onSubmit={(e) => {
						e.preventDefault();
						if (serverIp) addServer.mutate();
					}}
					className="flex flex-col gap-6"
				>
					<Field>
						<FieldLabel htmlFor="add-server-address" className="sr-only">
							{t("server.address")}
						</FieldLabel>
						<InputGroup className="h-12">
							<InputGroupAddon>
								<span className="material-symbols-rounded text-xl opacity-50">
									dns
								</span>
							</InputGroupAddon>
							<InputGroupInput
								id="add-server-address"
								placeholder="https://jellyfin.example.com"
								autoComplete="url"
								inputMode="url"
								value={serverIp}
								onChange={(e) => setServerIp(e.target.value)}
								autoFocus
							/>
						</InputGroup>
					</Field>

					<DialogFooter className="mx-0 mb-0 border-0 bg-transparent p-0">
						<Button
							type="button"
							variant="ghost"
							size="lg"
							onClick={() => setAddServerDialog(false)}
						>
							{t("common.cancel")}
						</Button>
						<Button
							type="submit"
							size="lg"
							className="px-6"
							disabled={!serverIp || addServer.isPending}
						>
							{addServer.isPending && <Spinner data-icon="inline-start" />}
							{t("common.connect")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
