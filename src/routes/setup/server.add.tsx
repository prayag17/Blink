import { useMutation } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import React, { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
} from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { useTranslation } from "@/i18n";
import { setDefaultServer, setServer } from "@/utils/storage/servers";
import { jellyfin, useApiInContext } from "@/utils/store/api";
// SCSS
import "./server.scss";
import logo from "../../assets/logoBlackTransparent.png";

export const Route = createFileRoute("/setup/server/add")({
	component: ServerSetup,
});

function ServerSetup() {
	const { t } = useTranslation();
	const [serverIp, setServerIp] = useState("");
	const createApi = useApiInContext((s) => s.createApi);

	const navigate = useNavigate();

	const checkServer = useMutation({
		mutationFn: async (e: FormEvent<HTMLFormElement>) => {
			e.preventDefault();
			const servers =
				await jellyfin.discovery.getRecommendedServerCandidates(serverIp);
			const bestServer = jellyfin.discovery.findBestServer(servers);
			return bestServer;
		},
		onSuccess: (bestServer) => {
			if (bestServer?.systemInfo?.Id) {
				createApi(bestServer.address, undefined);

				setDefaultServer(bestServer.systemInfo?.Id);
				setServer(bestServer.systemInfo?.Id, bestServer);

				toast.success(t("server.clientAdded"));

				navigate({ to: "/login", replace: true });
			}
		},
		onError: (err) => {
			console.error(err);
			toast.error(`${JSON.stringify(err)}`);
			toast.error(t("common.somethingWentWrong"));
		},
		onSettled: (bestServer) => {
			console.log(bestServer);
			if (!bestServer) {
				toast.error(t("server.notJellyfin"));
			}
		},
	});

	return (
		<div className="centered serverContainer flex flex-column flex-center">
			<Card className="glass w-full max-w-[40em] rounded-2xl p-8">
				<CardContent className="flex w-[30em] max-w-full flex-col items-center gap-4 self-center px-0">
					<img
						src={logo}
						alt="Blink"
						className="h-auto w-[200px] object-contain"
					/>

					<p className="max-w-[80%] text-center text-base leading-normal text-muted-foreground">
						{t("server.enterAddressToStart")}
					</p>

					<form
						onSubmit={(e) => checkServer.mutate(e)}
						className="flex w-full flex-col gap-4"
					>
						<Field>
							<FieldLabel htmlFor="server-address" className="sr-only">
								Server address
							</FieldLabel>
							<InputGroup className="textbox h-12">
								<InputGroupAddon>
									<span className="material-symbols-rounded text-xl opacity-50">
										dns
									</span>
								</InputGroupAddon>
								<InputGroupInput
									id="server-address"
									placeholder="https://jellyfin.example.com"
									autoComplete="url"
									inputMode="url"
									onChange={(event) => {
										setServerIp(event.target.value);
									}}
								/>
							</InputGroup>
						</Field>
						<Button
							className="w-full"
							size="xl"
							disabled={checkServer.isPending}
							type="submit"
						>
							{checkServer.isPending && <Spinner data-icon="inline-start" />}
							Connect
						</Button>
					</form>
				</CardContent>
			</Card>
			<div className="mt-6 flex flex-row items-center gap-2 opacity-60">
				<span className="material-symbols-rounded text-[#fbc02d]">info</span>
				<p className="text-base">{t("server.exampleAddress")}</p>
			</div>
		</div>
	);
}
