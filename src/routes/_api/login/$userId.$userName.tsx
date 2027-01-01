import { useMutation, useQuery } from "@tanstack/react-query";
import {
	createFileRoute,
	Link,
	useNavigate,
	useRouter,
} from "@tanstack/react-router";
import React, { type FormEvent, useState } from "react";
import LoginShell from "@/components/loginShell";
import {
	getPublicUsersQueryOptions,
	isPasswordProtected,
	ProfileAvatar,
} from "@/components/loginShell/profileAvatar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { useTranslation } from "@/i18n";
import { saveUser } from "@/utils/storage/user";
import { useApiInContext } from "@/utils/store/api";

export const Route = createFileRoute("/_api/login/$userId/$userName")({
	component: LoginUser,
});

function LoginUser() {
	const { t } = useTranslation();
	const { userName, userId } = Route.useParams();
	const router = useRouter();
	const navigate = useNavigate({ from: "/login/$userId/$userName" });

	const api = useApiInContext((s) => s.api);
	const createApi = useApiInContext((s) => s.createApi);

	const [password, setPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);
	const [rememberMe, setRememberMe] = useState(true);
	const [error, setError] = useState<string | null>(null);

	// Profile details (image, whether a password is needed) from the public user list
	const users = useQuery(getPublicUsersQueryOptions(api));
	const user = users.data?.find((u) => u.Id === userId);
	const needsPassword = isPasswordProtected(user);

	const handleLogin = useMutation({
		mutationKey: ["login", "authenticate"],
		mutationFn: async () => {
			if (!api) throw new Error("API not initialized");
			const authenticate = await api.authenticateUserByName(userName, password);
			if (!authenticate.data.AccessToken) {
				throw new Error("No access token received");
			}
			createApi(api.basePath, authenticate.data.AccessToken);
			if (authenticate.data.SessionInfo?.UserId && rememberMe) {
				await saveUser(
					userName,
					authenticate.data.AccessToken,
					authenticate.data.SessionInfo.UserId,
				);
			}
		},
		onSuccess: () => {
			router.invalidate().finally(() => {
				navigate({ to: "/home", replace: true });
			});
		},
		onError: (err) => {
			console.error(err);
			setError(
				needsPassword ? t("login.incorrectPassword") : t("login.couldntSignIn"),
			);
			setPassword("");
		},
	});

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);
		handleLogin.mutate();
	};

	return (
		<LoginShell
			title={t("login.welcomeBack", { name: userName })}
			subtitle={
				needsPassword ? t("login.enterPassword") : t("login.noPasswordNeeded")
			}
			footer={
				<Link to="/login/list" className="login-link">
					<span className="material-symbols-rounded">switch_account</span>
					{t("login.notYouSwitchUser")}
				</Link>
			}
		>
			<form className="login-form" onSubmit={handleSubmit}>
				<div className="login-form-avatar">
					<ProfileAvatar
						userId={userId}
						name={userName}
						imageTag={user?.PrimaryImageTag}
					/>
				</div>

				{needsPassword && (
					<Field data-invalid={Boolean(error) || undefined}>
						<FieldLabel htmlFor="login-password">
							{t("login.password")}
						</FieldLabel>
						<InputGroup className="h-12">
							<InputGroupInput
								id="login-password"
								autoFocus
								type={showPassword ? "text" : "password"}
								autoComplete="current-password"
								value={password}
								onChange={(e) => {
									setPassword(e.target.value);
									setError(null);
								}}
								aria-invalid={Boolean(error)}
							/>
							<InputGroupAddon align="inline-end">
								<InputGroupButton
									size="icon-sm"
									onClick={() => setShowPassword((show) => !show)}
									aria-label={
										showPassword
											? t("login.hidePassword")
											: t("login.showPassword")
									}
								>
									<span className="material-symbols-rounded text-xl">
										{showPassword ? "visibility_off" : "visibility"}
									</span>
								</InputGroupButton>
							</InputGroupAddon>
						</InputGroup>
						{error && <FieldError>{error}</FieldError>}
					</Field>
				)}
				{!needsPassword && error && (
					<p className="login-shell-subtitle" role="alert">
						{error}
					</p>
				)}

				<Field orientation="horizontal" className="login-form-options">
					<Checkbox
						id="login-remember"
						checked={rememberMe}
						onCheckedChange={(checked) => setRememberMe(checked === true)}
					/>
					<FieldLabel htmlFor="login-remember">
						{t("login.keepSignedIn")}
					</FieldLabel>
				</Field>

				<Button
					className="login-form-submit w-full"
					type="submit"
					size="xl"
					disabled={handleLogin.isPending || handleLogin.isSuccess}
				>
					{(handleLogin.isPending || handleLogin.isSuccess) && (
						<Spinner data-icon="inline-start" />
					)}
					{t("login.signIn")}
				</Button>
			</form>
		</LoginShell>
	);
}
