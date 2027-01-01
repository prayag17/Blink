import { useMutation } from "@tanstack/react-query";
import {
	createFileRoute,
	Link,
	useNavigate,
	useRouter,
} from "@tanstack/react-router";
import React, { type FormEvent, useState } from "react";
import LoginShell from "@/components/loginShell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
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

export const Route = createFileRoute("/_api/login/manual")({
	component: UserLoginManual,
	validateSearch: (search): { redirect?: string } => {
		return { redirect: search.redirect ? String(search.redirect) : undefined };
	},
});

function UserLoginManual() {
	const { t } = useTranslation();
	const api = useApiInContext((s) => s.api);
	const createApi = useApiInContext((s) => s.createApi);
	const router = useRouter();
	const navigate = useNavigate();
	const searchParams = Route.useSearch();

	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);
	const [rememberMe, setRememberMe] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const handleLogin = useMutation({
		mutationKey: ["login", "authenticate"],
		mutationFn: async () => {
			if (!api) throw new Error("Api is not available");
			const authenticate = await api.authenticateUserByName(
				username.trim(),
				password,
			);
			if (!authenticate.data?.AccessToken) {
				throw new Error("Access token not available");
			}
			createApi(api.basePath, authenticate.data.AccessToken);
			if (rememberMe) {
				await saveUser(
					username.trim(),
					authenticate.data.AccessToken,
					authenticate.data.User?.Id ?? "",
				);
			}
		},
		onSuccess: () => {
			router.invalidate().finally(() => {
				navigate({ to: searchParams.redirect || "/home", replace: true });
			});
		},
		onError: (err) => {
			console.error(err);
			setError(t("login.incorrectCredentials"));
			setPassword("");
		},
	});

	const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (!username.trim()) {
			setError(t("login.enterUsername"));
			return;
		}
		setError(null);
		handleLogin.mutate();
	};

	return (
		<LoginShell
			title={t("login.signIn")}
			subtitle={t("login.useUsernameAndPassword")}
			footer={
				<Link to="/login/list" className="login-link">
					<span className="material-symbols-rounded">group</span>
					{t("login.chooseProfileInstead")}
				</Link>
			}
		>
			<form className="login-form" onSubmit={handleSubmit} noValidate>
				<FieldGroup className="gap-4">
					<Field
						data-invalid={(Boolean(error) && !username.trim()) || undefined}
					>
						<FieldLabel htmlFor="login-username">
							{t("login.username")}
						</FieldLabel>
						<Input
							id="login-username"
							className="h-12"
							autoFocus
							autoComplete="username"
							value={username}
							onChange={(e) => {
								setUsername(e.target.value);
								setError(null);
							}}
							aria-invalid={Boolean(error) && !username.trim()}
						/>
						{Boolean(error) && !username.trim() && (
							<FieldError>{error}</FieldError>
						)}
					</Field>
					<Field
						data-invalid={
							(Boolean(error) && Boolean(username.trim())) || undefined
						}
					>
						<FieldLabel htmlFor="login-password">
							{t("login.password")}
						</FieldLabel>
						<InputGroup className="h-12">
							<InputGroupInput
								id="login-password"
								type={showPassword ? "text" : "password"}
								autoComplete="current-password"
								value={password}
								onChange={(e) => {
									setPassword(e.target.value);
									setError(null);
								}}
								aria-invalid={Boolean(error) && Boolean(username.trim())}
								aria-describedby="login-password-help"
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
						{username.trim() && error ? (
							<FieldError>{error}</FieldError>
						) : (
							<FieldDescription id="login-password-help">
								{t("login.leaveBlankNoPassword")}
							</FieldDescription>
						)}
					</Field>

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
						Sign in
					</Button>
				</FieldGroup>
			</form>
		</LoginShell>
	);
}
