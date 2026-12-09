import type { BaseItemKind } from "@jellyfin/sdk/lib/generated-client";
import { useNavigate } from "@tanstack/react-router";
import React from "react";
import { useShallow } from "zustand/react/shallow";
import {
	Item,
	ItemContent,
	ItemDescription,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { getItemLinkOptions } from "@/utils/navigation/itemLink";
import useSearchStore from "@/utils/store/search";
import { getTypeIcon } from "../utils/iconsCollection";

type SearchItemProps = {
	itemName: string;
	imageUrl?: string | null;
	itemYear?: string;
	itemType?: BaseItemKind;
	itemId: string;
};

const SearchItem = (props: SearchItemProps) => {
	const { itemName, imageUrl, itemYear, itemType, itemId } = props;
	const toggleSearchDialog = useSearchStore(
		useShallow((s) => s.toggleSearchDialog),
	);
	const navigate = useNavigate();
	const handleOnClick = () => {
		toggleSearchDialog();
		navigate(getItemLinkOptions(itemId, itemType));
	};

	return (
		<Item asChild size="sm" className="p-2 text-left hover:bg-muted">
			<button type="button" onClick={handleOnClick}>
				<ItemMedia className="h-[75px] w-[50px] shrink-0 overflow-hidden rounded-sm bg-muted">
					{imageUrl ? (
						<img src={imageUrl} alt={itemName} className="size-full object-cover" />
					) : (
						<span className="material-symbols-rounded text-[2rem] text-muted-foreground">
							{getTypeIcon(itemType ?? "unknown")}
						</span>
					)}
				</ItemMedia>
				<ItemContent className="min-w-0">
					<ItemTitle className="block w-full truncate text-base">
						{itemName}
					</ItemTitle>
					<ItemDescription className="flex items-center gap-2 text-xs">
						{itemYear && <span>{itemYear}</span>}
						{itemYear && itemType && <span aria-hidden>•</span>}
						{itemType && <span>{itemType}</span>}
					</ItemDescription>
				</ItemContent>
			</button>
		</Item>
	);
};

export default SearchItem;
