import type { UserItemDataDto } from "@jellyfin/sdk/lib/generated-client";
import { getUserDataApi } from "@jellyfin/sdk/lib/utils/api/user-data-api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useApiInContext } from "@/utils/store/api";

export default function LikeButton({
	itemId,
	isFavorite,
	queryKey,
	userId,
	itemName,
}: {
	itemId: string | undefined;
	isFavorite: boolean | undefined;
	queryKey: string[] | undefined;
	userId: string | undefined;
	itemName?: string | null;
}) {
	const api = useApiInContext((s) => s.api);
	const queryClient = useQueryClient();

	const handleLiking = async () => {
		let result: UserItemDataDto = null!;
		if (!api) return;
		if (!userId) return;
		if (!itemId) return;
		if (!itemName) return;
		if (isFavorite) {
			result = (
				await getUserDataApi(api).unmarkFavoriteItem({
					userId: userId,
					itemId: itemId,
				})
			).data;
		} else if (!isFavorite) {
			result = (
				await getUserDataApi(api).markFavoriteItem({
					userId: userId,
					itemId: itemId,
				})
			).data;
		}
		return result; // We need to return the result so that the onSettled function can invalidate the query
	};
	const mutation = useMutation({
		mutationFn: handleLiking,
		onError: (error) => {
			toast.error(`An error occured while updating "${itemName}"`);
			console.error(error);
		},
		onSettled: async () => {
			return await queryClient.invalidateQueries({
				queryKey,
			});
		},
		mutationKey: ["likeButton", itemId],
	});

	return (
		<Button
			variant="ghost"
			size="icon-round"
			aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
			aria-pressed={Boolean(isFavorite)}
			onClick={(e) => {
				if (!mutation.isPending) {
					mutation.mutate();
					e.stopPropagation();
				}
			}}
			className={cn(mutation.isPending && "opacity-50")}
		>
			{/* Optimistically show the new state while the request is pending */}
			<span
				className={cn(
					"material-symbols-rounded",
					Boolean(isFavorite) !== mutation.isPending
						? "fill text-[#c51162]"
						: "text-white",
				)}
			>
				favorite
			</span>
		</Button>
	);
}
