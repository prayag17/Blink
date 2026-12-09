import { useApiInContext } from "@/utils/store/api";
import { usePhotosPlayback } from "@/utils/store/photosPlayback";
import { createFileRoute } from "@tanstack/react-router";
import React, { useCallback, useMemo, useState } from "react";

import { AnimatePresence, motion } from "motion/react";
//@ts-ignore
import brokenImage from "/assetsStatic/broken-image.png?url";

import { save } from "@tauri-apps/plugin-dialog";

import "./photos.scss";
import getImageUrlsApi from "@/utils/methods/getImageUrlsApi";
import { Button } from "@/components/ui/button";
import {
	ContextMenu,
	ContextMenuContent,
	ContextMenuGroup,
	ContextMenuItem,
	ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { download } from "@tauri-apps/plugin-upload";
import { toast } from "sonner";

export const Route = createFileRoute("/_api/player/photos")({
	component: PhotosPlayer,
});

function PhotosPlayer() {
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
					<img
						src={
							api
								? getImageUrlsApi(api).getItemImageUrlById(
										item.Id ?? "",
										"Primary",
										{
											// width: 250,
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
						alt="Item"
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
					name: "Image",
					extensions: ["png", "jpeg"],
				},
			],
		});

		if (pathToSave) {
			download(
				`${api?.basePath}/Items/${currentPhoto?.Id}/Download?ApiKey=${api?.accessToken}`,
				pathToSave,
			);
			toast.info("Image download queued.");
		}
	}, [currentIndex]);

	return (
		<div className="photos">
			<AnimatePresence mode="wait">
				<motion.img
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					exit={{ opacity: 0 }}
					key={currentPhoto?.Id ?? "noPhoto"}
					src={
						currentPhoto
							? `${api?.basePath}/Items/${currentPhoto.Id}/Download?ApiKey=${api?.accessToken}`
							: brokenImage
					}
					alt="Item"
					transition={{ duration: 0.1 }}
					className="photos-currentPhoto"
				/>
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
							Download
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