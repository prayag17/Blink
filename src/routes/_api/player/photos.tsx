import { createFileRoute } from "@tanstack/react-router";
import { save } from "@tauri-apps/plugin-dialog";
import { AnimatePresence, motion } from "motion/react";
import React, { useCallback, useMemo, useState } from "react";
import { useApiInContext } from "@/utils/store/api";
import { usePhotosPlayback } from "@/utils/store/photosPlayback";
import brokenImage from "/assetsStatic/broken-image.png?url";

import "./photos.scss";
import { download } from "@tauri-apps/plugin-upload";
import { toast } from "sonner";
import Image from "@/components/image";
import { ItemImage } from "@/components/image/itemImage";
import { Button } from "@/components/ui/button";
import {
	ContextMenu,
	ContextMenuContent,
	ContextMenuGroup,
	ContextMenuItem,
	ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { useTranslation } from "@/i18n";
import getImageUrlsApi from "@/utils/methods/getImageUrlsApi";

export const Route = createFileRoute("/_api/player/photos")({
	component: PhotosPlayer,
});

function PhotosPlayer() {
	const { t } = useTranslation();
	const api = useApiInContext((s) => s.api);
	const [photos, startIndex] = usePhotosPlayback((s) => [s.photos, s.index]);
	const [currentIndex, setCurrentIndex] = useState(startIndex);
	const currentPhoto = useMemo(
		() => photos?.[currentIndex],
		[photos, currentIndex],
	);
	const allPhotos = useMemo(
		() =>
			photos?.map((item, index) => (
				<div
					onClick={() => setCurrentIndex(index)}
					key={item?.Id ?? "noPhoto"}
					className={
						index === currentIndex ? "photos-preview active" : "photos-preview"
					}
				>
					<Image
						layout="intrinsic"
						src={
							api
								? getImageUrlsApi(api).getItemImageUrlById(
										item.Id ?? "",
										"Primary",
										{
											tag: item.ImageTags?.Primary,
											fillWidth: 250,
											quality: 70,
										},
									)
								: brokenImage
						}
						style={{
							width: "auto",
							height: "100%",
							borderRadius: "2px",
						}}
						alt={t("common.item")}
						animation="fade"
					/>
				</div>
			)),
		[photos, currentIndex],
	);

	const handlePhotosChangePrev = useCallback(() => {
		setCurrentIndex(currentIndex - 1);
	}, [currentIndex]);
	const handlePhotosChangeNext = useCallback(() => {
		setCurrentIndex(currentIndex + 1);
	}, [currentIndex]);

	const handleImageDownload = useCallback(async () => {
		const pathToSave = await save({
			filters: [
				{
					name: t("common.image"),
					extensions: ["png", "jpeg"],
				},
			],
		});

		if (pathToSave) {
			download(
				`${api?.basePath}/Items/${currentPhoto?.Id}/Download?ApiKey=${api?.accessToken}`,
				pathToSave,
			);
			toast.info(t("player.photoDownloadQueued"));
		}
	}, [currentIndex]);

	return (
		<div className="photos">
			<AnimatePresence mode="wait">
				<motion.div
					key={currentPhoto?.Id ?? "noPhoto"}
					className="photos-currentPhoto"
					exit={{ opacity: 0 }}
					transition={{ duration: 0.1 }}
				>
					{currentPhoto ? (
						<ItemImage
							itemId={currentPhoto.Id}
							tag={currentPhoto.ImageTags?.Primary}
							alt={t("common.item")}
							fit="contain"
							animation="fade"
							priority
						/>
					) : (
						<Image
							src={brokenImage}
							alt={t("common.item")}
							fit="contain"
							animation="none"
						/>
					)}
				</motion.div>
			</AnimatePresence>
			<ContextMenu>
				<ContextMenuTrigger asChild>
					<div className="photos-actions">
						<Button
							variant="ghost"
							size="icon-round"
							onClick={handlePhotosChangePrev}
							aria-label="Previous photo"
						>
							<span className="material-symbols-rounded">chevron_left</span>
						</Button>
						<Button
							variant="ghost"
							size="icon-round"
							onClick={handlePhotosChangeNext}
							aria-label="Next photo"
						>
							<span className="material-symbols-rounded">chevron_right</span>
						</Button>
					</div>
				</ContextMenuTrigger>
				<ContextMenuContent>
					<ContextMenuGroup>
						<ContextMenuItem onSelect={handleImageDownload}>
							<span className="material-symbols-rounded">download</span>
							{t("common.download")}
						</ContextMenuItem>
					</ContextMenuGroup>
				</ContextMenuContent>
			</ContextMenu>
			<div className="photos-overlay">
				<div className="photos-preview-container">{allPhotos}</div>
			</div>
		</div>
	);
}
