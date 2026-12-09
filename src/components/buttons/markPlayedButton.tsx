import React from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useApiInContext } from "@/utils/store/api";
import { getUserDataApi } from "@jellyfin/sdk/lib/utils/api/user-data-api";
import { toast } from "sonner";

export default function MarkPlayedButton({
	itemId,
	isPlayed,
	queryKey,
	userId,
	itemName,
}: {
	itemId?: string;
	isPlayed?: boolean;
	queryKey?: string[];
	userId?: string;
	itemName?: string | null;
}) {
	const api = useApiInContext((s) => s.api);

	const queryClient = useQueryClient();

	const handleMarking = async () => {
		let result = null;
		if (!api) return;
		if (!api) return;
		if (!userId) return;
		if (!itemId) return;
		if (!itemName) return;

		if (!isPlayed) {
			result = await getUserDataApi(api).markPlayedItem({
				userId: userId,
				itemId: itemId,
			});
		} else if (isPlayed) {
			result = await getUserDataApi(api).markUnplayedItem({
				userId: userId,
				itemId: itemId,
			});
		}
		return result; // We need to return the result so that the onSettled function can invalidate the query
	};
	const mutation = useMutation({
		mutationFn: handleMarking,
		onError: (error) => {
			toast.error(`${error}`);
			toast.error(`An error occured while updating "${itemName}"`);
			console.error(error);
		},
		onSettled: async () => {
			return await queryClient.invalidateQueries({
				queryKey: queryKey,
			});
		},
		mutationKey: ["markPlayedButton", itemId],
	});
	return (
		<Button
			variant="ghost"
			size="icon-round"
			aria-label={isPlayed ? "Mark as unplayed" : "Mark as played"}
			aria-pressed={Boolean(isPlayed)}
			onClick={(e) => {
				if (!mutation.isPending) {
					mutation.mutate();
					e.stopPropagation();
				}
			}}
			className={cn(mutation.isPending && "opacity-50")}
		>
			<span
				className={cn(
					"material-symbols-rounded",
					// Optimistically show the new state while the request is pending
					Boolean(isPlayed) !== mutation.isPending ? "text-[#00c853]" : "text-white",
				)}
			>
				done
			</span>
		</Button>
	);
}
