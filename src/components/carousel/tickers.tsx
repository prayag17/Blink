import type { BaseItemKind } from "@jellyfin/sdk/lib/generated-client";
import React from "react";
import { ItemImage } from "../image/itemImage";
import { getTypeIcon } from "../utils/iconsCollection";

type CarouselTickersProps = {
	itemId: string | undefined | null;
	/** Tag of the item's Thumb image, if it has one. */
	thumbTag?: string | undefined | null;
	itemName: string;
	itemYear: string;
	onTickerClick: (index: number) => void;
	index: number;
	isActive: boolean;
	itemType: BaseItemKind;
};

const CarouselTickers = React.memo(
	({
		itemId,
		thumbTag,
		itemName,
		itemYear,
		onTickerClick,
		index,
		isActive,
		itemType,
	}: CarouselTickersProps) => {
		const handleClick = React.useCallback(() => {
			onTickerClick(index);
		}, [index, onTickerClick]);

		return (
			<div
				className={`carousel-ticker${isActive ? " active" : ""}`}
				onClick={handleClick}
			>
				{thumbTag ? (
					<ItemImage
						itemId={itemId}
						imageType="Thumb"
						tag={thumbTag}
						alt={itemName}
						className="carousel-ticker-image"
						animation="fade"
					/>
				) : (
					<div className="carousel-ticker-image placeholder material-symbols-rounded">
						{" "}
						{getTypeIcon(itemType)}
					</div>
				)}
				<div>
					<p className="carousel-ticker-title text-base">{itemName}</p>
					<span className="carousel-ticker-year text-xs">{itemYear}</span>
				</div>
			</div>
		);
	},
);
export default CarouselTickers;
