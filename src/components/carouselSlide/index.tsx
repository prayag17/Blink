import {
	type BaseItemDto,
	BaseItemKind,
} from "@jellyfin/sdk/lib/generated-client";
import { useNavigate } from "@tanstack/react-router";
import { motion, type Variants } from "motion/react";
import React, { useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { endsAt, getRuntime } from "@/utils/date/time";
import {
	getItemBackdropUrl,
	getItemLogoUrl,
} from "@/utils/methods/getItemHeroImages";
import getPosterUrl from "@/utils/methods/getPosterUrl";
import { getItemLinkOptions } from "@/utils/navigation/itemLink";
import { useApiInContext } from "@/utils/store/api";
import { useCarouselStore } from "@/utils/store/carousel";
import { useCentralStore } from "@/utils/store/central";
import {
	morphFrom,
	morphSource,
	preloadImage,
	showIfLoaded,
} from "@/utils/viewTransition";
import LikeButton from "../buttons/likeButton";
import MarkPlayedButton from "../buttons/markPlayedButton";
import PlayButton from "../buttons/playButton";
import { getTypeIcon } from "../utils/iconsCollection";

const textVariants: Variants = {
	initial: (direction: string) => ({
		x: direction === "right" ? 40 : -40,
		opacity: 0,
	}),
	animate: {
		x: 0,
		opacity: 1,
		transition: {
			duration: 0.35,
			ease: [0.2, 0, 0, 1] as const,
		},
	},
	exit: (direction: string) => ({
		x: direction === "right" ? -40 : 40,
		opacity: 0,
		transition: {
			duration: 0.2,
			ease: "easeInOut",
		},
	}),
};

const CarouselSlide = ({ item }: { item: BaseItemDto }) => {
	const api = useApiInContext((s) => s.api);
	const navigate = useNavigate();

	const user = useCentralStore((s) => s.currentUser);
	const slideRef = useRef<HTMLDivElement>(null);

	const handleMoreInfo = () => {
		if (item.Id) {
			// Start fetching the item page's images, then let the slide's
			// backdrop, logo and play button fly into them.
			const posterTag = item.ImageTags?.Primary;
			if (api && posterTag) preloadImage(getPosterUrl(api, item.Id, posterTag));
			preloadImage(getItemBackdropUrl(api, item));
			preloadImage(getItemLogoUrl(api, item));
			morphFrom("slide", slideRef.current, item.Id);
			navigate(getItemLinkOptions(item.Id, item.Type, item.SeriesId));
		}
	};

	const [animationDirection] = useCarouselStore((state) => [state.direction]);

	return (
		<div className="hero-carousel-slide" data-vt-origin="slide" ref={slideRef}>
			<motion.div
				className="hero-carousel-background-container"
				{...morphSource("backdrop", item.Id)}
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				exit={{ opacity: 0 }}
				transition={{ duration: 0.4, ease: "easeInOut" }}
			>
				{item.BackdropImageTags?.length ? (
					<img
						alt={item.Name ?? "item"}
						className="hero-carousel-background-image"
						src={
							item.ParentBackdropItemId
								? `${api?.basePath}/Items/${item.ParentBackdropItemId}/Images/Backdrop?quality=80`
								: `${api?.basePath}/Items/${item.Id}/Images/Backdrop?quality=80&fillHeight=1400`
						}
						style={{
							opacity: 0,
						}}
						onLoad={(e) => {
							e.currentTarget.style.opacity = "1";
						}}
						loading="eager"
						ref={showIfLoaded}
					/>
				) : (
					<div className="hero-carousel-background-icon-container">
						{getTypeIcon(item.Type ?? "Movie")}
					</div>
				)}
			</motion.div>
			<motion.div
				className="hero-carousel-detail"
				{...morphSource("info", item.Id)}
				initial="initial"
				animate="animate"
				exit="exit"
				variants={{
					animate: {
						transition: {
							staggerChildren: 0.05,
							delayChildren: 0.05,
						},
					},
					exit: {
						transition: {
							staggerChildren: 0.02,
							staggerDirection: -1,
						},
					},
				}}
			>
				<motion.h2
					custom={animationDirection}
					variants={textVariants}
					key={item.Id}
					className="hero-carousel-text mb-[5px] overflow-visible text-6xl font-semibold"
					{...(item.ImageTags?.Logo ? {} : morphSource("logo", item.Id))}
				>
					{!item.ImageTags?.Logo ? (
						item.Name
					) : (
						<img
							alt={item.Name ?? "Item"}
							className="hero-carousel-text-logo"
							src={`${api?.basePath}/Items/${item.Id}/Images/Logo?quality=90&tag=${item.ImageTags.Logo}`}
							style={{
								opacity: 0,
								transition: "opacity 0.2s",
								objectFit: "contain",
							}}
							ref={showIfLoaded}
							onLoad={(e) => {
								e.currentTarget.style.opacity = "1";
							}}
							{...morphSource("logo", item.Id)}
						/>
					)}
				</motion.h2>
				<motion.div
					custom={animationDirection}
					variants={textVariants}
					className="hero-carousel-info mt-2 flex flex-row items-center gap-4"
				>
					{item.PremiereDate && (
						<span className="text-sm font-medium opacity-80">
							{item.ProductionYear ?? ""}
						</span>
					)}
					{item.OfficialRating && (
						<Badge variant="secondary">{item.OfficialRating}</Badge>
					)}

					{item.CommunityRating && (
						<div
							style={{
								display: "flex",
								gap: "0.25em",
								alignItems: "center",
							}}
							className="hero-carousel-info-rating"
						>
							<div
								className="material-symbols-rounded fill"
								style={{
									// fontSize: "2.2em",
									color: "#ffee58",
								}}
							>
								star
							</div>
							<span className="text-sm font-medium opacity-80">
								{Math.round(item.CommunityRating * 10) / 10}
							</span>
						</div>
					)}
					{item.CriticRating && (
						<div
							style={{
								display: "flex",
								gap: "0.25em",
								alignItems: "center",
							}}
							className="hero-carousel-info-rating"
						>
							<div
								className="material-symbols-rounded fill"
								style={{
									color: item.CriticRating > 50 ? "#66bb6a" : "#ef5350",
								}}
							>
								{item.CriticRating > 50 ? "thumb_up" : "thumb_down"}
							</div>
							<span className="text-sm font-medium opacity-80">
								{item.CriticRating}
							</span>
						</div>
					)}

					{item.RunTimeTicks && (
						<span className="text-sm font-medium opacity-80">
							{getRuntime(item.RunTimeTicks)}
						</span>
					)}
					{item.RunTimeTicks && (
						<span className="text-sm font-medium opacity-80">
							{endsAt(
								item.RunTimeTicks - (item.UserData?.PlaybackPositionTicks ?? 0),
							)}
						</span>
					)}
					<span className="text-sm font-medium opacity-80">
						{item.Genres?.slice(0, 4).join(" / ")}
					</span>
				</motion.div>
				<motion.p
					custom={animationDirection}
					variants={textVariants}
					className="hero-carousel-overview text-base font-normal"
				>
					{item.Overview}
				</motion.p>

				<motion.div
					className="hero-carousel-button-container flex w-full flex-row items-center gap-4"
					custom={animationDirection}
					variants={textVariants}
				>
					<PlayButton
						item={item}
						userId={user?.Id}
						itemType={item.Type ?? "Movie"}
						audio={
							item.Type === BaseItemKind.MusicAlbum ||
							item.Type === BaseItemKind.Audio ||
							item.Type === BaseItemKind.AudioBook ||
							item.Type === BaseItemKind.Playlist
						}
						playlistItem={item.Type === BaseItemKind.Playlist}
						playlistItemId={item.Id}
						morphRole="source"
					/>

					<Button
						size="lg"
						variant="outline"
						className="border-white/70 bg-transparent text-white"
						onClick={handleMoreInfo}
					>
						More info
						<span
							className="material-symbols-rounded text-2xl"
							data-icon="inline-end"
						>
							chevron_right
						</span>
					</Button>
					<div className="flex flex-row gap-2">
						<LikeButton
							itemId={item.Id}
							queryKey={["home", "latestMedia"]}
							userId={user?.Id}
							isFavorite={item.UserData?.IsFavorite}
							itemName={item.Name}
						/>
						<MarkPlayedButton
							itemId={item.Id}
							queryKey={["home", "latestMedia"]}
							userId={user?.Id}
							isPlayed={item.UserData?.Played}
							itemName={item.Name}
						/>
					</div>
				</motion.div>
			</motion.div>
		</div>
	);
};

export default CarouselSlide;
