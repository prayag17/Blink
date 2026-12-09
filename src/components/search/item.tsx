import type { BaseItemKind } from "@jellyfin/sdk/lib/generated-client";
import { useNavigate } from "@tanstack/react-router";
import React from "react";
import { useShallow } from "zustand/react/shallow";
import { CommandItem } from "@/components/ui/command";
import { getItemLinkOptions } from "@/utils/navigation/itemLink";
import useSearchStore from "@/utils/store/search";
import { ItemImage } from "../image/itemImage";
import { getTypeIcon } from "../utils/iconsCollection";

type SearchItemProps = {
	itemName: string;
	/** Tag of the item's Primary image, if it has one. */
	imageTag?: string | null;
	itemYear?: string;
	itemType?: BaseItemKind;
	itemId: string;
	/** Parent series, so a season result opens its series. */
	seriesId?: string | null;
};

const SearchItem = (props: SearchItemProps) => {
	const { itemName, imageTag, itemYear, itemType, itemId, seriesId } = props;
	const toggleSearchDialog = useSearchStore(
		useShallow((s) => s.toggleSearchDialog),
	);
	const navigate = useNavigate();
	const handleSelect = () => {
		toggleSearchDialog();
		navigate(getItemLinkOptions(itemId, itemType, seriesId));
	};

	return (
		<CommandItem
			// Ids keep cmdk's keyboard selection stable; filtering is server-side.
			value={itemId}
			keywords={[itemName]}
			onSelect={handleSelect}
			className="rounded-xl p-2"
		>
			<div className="flex h-[60px] w-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
				{imageTag ? (
					<ItemImage itemId={itemId} tag={imageTag} alt="" animation="fade" />
				) : (
					<span className="material-symbols-rounded text-2xl text-muted-foreground">
						{getTypeIcon(itemType ?? "unknown")}
					</span>
				)}
			</div>
			<div className="flex min-w-0 flex-1 flex-col gap-0.5">
				<span className="truncate text-[0.9375rem] font-medium">
					{itemName}
				</span>
				<span className="flex items-center gap-1.5 text-xs text-muted-foreground">
					{itemYear && <span>{itemYear}</span>}
					{itemYear && itemType && <span aria-hidden>•</span>}
					{itemType && <span>{itemType}</span>}
				</span>
			</div>
		</CommandItem>
	);
};

export default SearchItem;
