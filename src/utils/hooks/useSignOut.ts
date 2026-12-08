import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useCallback } from "react";
import { delUser } from "@/utils/storage/user";
import { useApiInContext } from "@/utils/store/api";
import { useCentralStore } from "@/utils/store/central";

/** Signs the current user out of the server and returns to the login screen. */
export default function useSignOut() {
	const api = useApiInContext((s) => s.api);
	const createApi = useApiInContext((s) => s.createApi);
	const resetCurrentUser = useCentralStore((s) => s.resetCurrentUser);
	const navigate = useNavigate();
	const router = useRouter();
	const queryClient = useQueryClient();

	return useCallback(async () => {
		await api?.logout();
		createApi(api?.basePath ?? "", undefined);
		resetCurrentUser();
		delUser();
		sessionStorage.removeItem("accessToken");
		queryClient.clear();
		await router.invalidate();
		navigate({ to: "/login", replace: true });
	}, [api, createApi, navigate, queryClient, resetCurrentUser, router]);
}
