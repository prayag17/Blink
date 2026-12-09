import { getAuthenticationApi } from "@jellyfin/sdk/lib/utils/api/authentication-api";
import { skipToken, useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { writeText } from "@tauri-apps/plugin-clipboard-manager";
import React, { useCallback, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import useInterval from "@/utils/hooks/useInterval";
import { saveUser } from "@/utils/storage/user";
import { useApiInContext } from "@/utils/store/api";

type QuickConnectButtonProps = {
	className?: string;
	variant?: React.ComponentProps<typeof Button>["variant"];
};

const QuickConnectButton = ({
	className,
	variant = "default",
}: QuickConnectButtonProps) => {
	const api = useApiInContext((s) => s.api);
	const createApi = useApiInContext((s) => s.createApi);
	// if (!api) {
	// 	console.error(
	// 		"Unable to display quick connect button, api is not available",
	// 	);
	// 	return null;
	// }

	const headers = {
		"X-Emby-Authorization": `MediaBrowser Client="${api?.clientInfo.name}", Device="${api?.deviceInfo.name}", DeviceId="${api?.deviceInfo.id}", Version="${api?.clientInfo.version}"`,
	};

	const navigate = useNavigate();
	const router = useRouter();

	const quickConnectEnabled = useQuery({
		queryKey: ["quick-connect-button", "check-quick-connect-enabled"],
		queryFn: api
			? async () => await getAuthenticationApi(api).getQuickConnectEnabled()
			: skipToken,
		enabled: Boolean(api),
	});

	const [quickConnectCode, setQuickConnectCode] = useState<string | null>();
	const [quickConnectSecret, setQuickConnectSecret] = useState<string | null>();
	const [checkForQuickConnect, setCheckForQuickConnect] = useState(false);
	const [rememberUser, setRememberUser] = useState(true);
	const authenticateUser = useMutation({
		mutationKey: ["quick-connect-button", "authenticate-user"],
		mutationFn: async () => {
			if (api && quickConnectSecret) {
				return await getAuthenticationApi(api).authenticateWithQuickConnect(
					{ quickConnectDto: { Secret: quickConnectSecret } },
					{ headers },
				);
			}
		},
		onSuccess: async (result) => {
			const { AccessToken, User } = result?.data ?? {};
			if (api && AccessToken && User?.Name && User.Id) {
				setCheckForQuickConnect(false);
				toast.success(`Logged in as ${User.Name}!`);
				createApi(api.basePath, AccessToken);
				if (rememberUser) {
					await saveUser(User.Name, AccessToken, User.Id);
				}
				router.invalidate().finally(() => {
					navigate({ to: "/home", replace: true });
				});
			}
		},
		onError: (error) => {
			toast.error("Error authenticating user.");
			console.error(error);
		},
	});
	const checkQuickConnectStatus = useMutation({
		mutationKey: ["quick-connect-button", "check-quick-connect-status"],
		mutationFn: async (secret: string) =>
			api &&
			(
				await getAuthenticationApi(api).getQuickConnectState(
					{ secret },
					{ headers },
				)
			).data,
		onSuccess: (result) => {
			if (result?.Authenticated) {
				setQuickConnectCode(null);
				initQuickConnect.reset();
				checkQuickConnectStatus.reset();
				authenticateUser.mutate();
			}
		},
	});
	const initQuickConnect = useMutation({
		mutationKey: ["quick-connect-button", "initiate-connection"],
		mutationFn: async () => {
			if (!quickConnectEnabled.data?.data) {
				toast.error("Quick Connect is not enabled on server.");
			}
			if (api) {
				return await getAuthenticationApi(api).initiateQuickConnect({
					headers,
				});
			}
		},
		onSuccess: (result) => {
			setQuickConnectCode(result?.data.Code);
			setQuickConnectSecret(result?.data.Secret);
			setCheckForQuickConnect(true);
		},
		onError: (error) => {
			toast.error("Error initiating Quick Connect.");
			console.error(error);
		},
	});

	const handleQuickConnectClose = useCallback(() => {
		setQuickConnectCode(null);
		setCheckForQuickConnect(false);
		initQuickConnect.reset();
		checkQuickConnectStatus.reset();
	}, []);

	useInterval(
		() => {
			if (quickConnectSecret) {
				console.log(checkForQuickConnect);
				checkQuickConnectStatus.mutate(quickConnectSecret);
			}
		},
		checkForQuickConnect ? 1500 : null,
	);

	const isLoading = Boolean(
		initQuickConnect.isPending ||
			checkQuickConnectStatus.isPending ||
			(quickConnectCode && !checkQuickConnectStatus.data?.Authenticated),
	);

	const copyCode = async () => {
		if (!quickConnectCode) return;
		await writeText(quickConnectCode);
		toast.info("Quick Connect Code copied!", { id: "copiedText" });
	};

	return (
		<div className={cn("ml-auto", className)}>
			<Button
				size="lg"
				variant={variant}
				disabled={
					isLoading ||
					quickConnectEnabled.isPending ||
					Boolean(!quickConnectEnabled.data?.data)
				}
				onClick={() => initQuickConnect.mutate()}
			>
				{isLoading && <Spinner data-icon="inline-start" />}
				{quickConnectEnabled.data?.data
					? "Use Quick Connect"
					: "Quick Connect Disabled"}
			</Button>
			<Dialog
				open={Boolean(quickConnectCode)}
				onOpenChange={(open) => !open && handleQuickConnectClose()}
			>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle className="text-2xl">Quick Connect Code:</DialogTitle>
						<DialogDescription>
							Use this code in the Quick Connect tab in your server to login.
						</DialogDescription>
					</DialogHeader>
					<div className="flex justify-center">
						<Tooltip>
							<TooltipTrigger asChild>
								<button
									type="button"
									onClick={copyCode}
									className="w-fit cursor-pointer rounded-[10px] bg-white/10 p-[0.4em] text-center text-5xl text-foreground"
								>
									{quickConnectCode}
								</button>
							</TooltipTrigger>
							<TooltipContent side="top">Click to copy</TooltipContent>
						</Tooltip>
					</div>
					<DialogFooter className="items-center sm:justify-between">
						<Field orientation="horizontal" className="w-auto">
							<Checkbox
								id="quick-connect-remember"
								checked={rememberUser}
								onCheckedChange={(checked) => setRememberUser(checked === true)}
							/>
							<FieldLabel htmlFor="quick-connect-remember">
								Remember device
							</FieldLabel>
						</Field>
						<Button onClick={handleQuickConnectClose}>Close</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
};

export default QuickConnectButton;
