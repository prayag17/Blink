import type { Api } from "@jellyfin/sdk";
import type { BaseItemDto } from "@jellyfin/sdk/lib/generated-client";
import { Link } from "@tanstack/react-router";
import React, { type ReactNode, type RefObject } from "react";
import { Blurhash } from "react-blurhash";
import heroBg from "@/assets/herobg.png";
import ultraHdIcon from "@/assets/icons/4k.svg";
import dolbyAtmosIcon from "@/assets/icons/dolby-atmos.svg";
import dolbyDigitalIcon from "@/assets/icons/dolby-digital.svg";
import dolbyTrueHDIcon from "@/assets/icons/dolby-truehd.svg";
import dolbyVisionIcon from "@/assets/icons/dolby-vision.svg";
import dolbyVisionAtmosIcon from "@/assets/icons/dolby-vision-atmos.png";
import dtsIcon from "@/assets/icons/dts.svg";
import dtsHdMaIcon from "@/assets/icons/dts-hd-ma.svg";
import hdIcon from "@/assets/icons/hd.svg";
import hdrIcon from "@/assets/icons/hdr.svg";
import hdr10Icon from "@/assets/icons/hdr10.svg";
import hdr10PlusIcon from "@/assets/icons/hdr10-plus.svg";
import sdIcon from "@/assets/icons/sd.svg";
import sdrIcon from "@/assets/icons/sdr.svg";
import Image from "@/components/image";
import ItemBackdrop from "@/components/itemBackdrop";
import { Badge } from "@/components/ui/badge";
import { getTypeIcon } from "@/components/utils/iconsCollection";
import { endsAt, getRuntime } from "@/utils/date/time";
import {
	getItemBackdropUrl,
	getItemLogoUrl,
} from "@/utils/methods/getItemHeroImages";
import getPosterUrl from "@/utils/methods/getPosterUrl";
import { useBackdropPreferences } from "@/utils/store/backdropPreferences";
import type MediaQualityInfo from "@/utils/types/mediaQualityInfo";
import { morphTarget } from "@/utils/viewTransition";
import "./itemHeader.scss";

interface ItemHeaderProps {
	item: BaseItemDto;
	api: Api | undefined;
	mediaQualityInfo?: MediaQualityInfo;
	scrollTargetRef?: RefObject<HTMLDivElement | null>;
	children?: ReactNode;
	backdropSrc?: string | null;
}

const ItemHeader = ({
	item,
	api,
	mediaQualityInfo,
	scrollTargetRef,
	children,
	backdropSrc,
}: ItemHeaderProps) => {
	const isEpisode = item.Type === "Episode";
	// A runtime / "ends at" is meaningless for people and artists (it sums their whole catalogue)
	const showRuntime = item.Type !== "MusicArtist" && item.Type !== "Person";
	// Episodes link their (series) logo to the series page.
	const seriesId = isEpisode ? (item.SeriesId ?? item.Id) : null;
	const logoSrc = getItemLogoUrl(api, item);
	const seasonBackdrops = useBackdropPreferences((s) => s.seasonBackdrops);

	const logo = logoSrc ? (
		// Same URL the slide preloads, so a morph finds it decoded.
		<Image
			layout="intrinsic"
			alt={item.Name ?? ""}
			src={logoSrc}
			className="item-hero-logo"
			animation="fade"
			priority
			{...morphTarget("logo", item.Id)}
		/>
	) : (
		<h1
			className="mb-4 text-6xl font-extralight"
			{...morphTarget("logo", item.Id)}
		>
			{isEpisode ? item.SeriesName : item.Name}
		</h1>
	);

	return (
		<div className="item-hero">
			<div
				className="item-hero-backdrop-container"
				{...morphTarget("backdrop", item.Id)}
			>
				{scrollTargetRef && (
					<ItemBackdrop
						targetRef={scrollTargetRef}
						alt={item.Name ?? ""}
						backdropSrc={
							backdropSrc ?? getItemBackdropUrl(api, item, seasonBackdrops)
						}
						fallbackSrc={heroBg}
					/>
				)}
			</div>
			<div
				className="item-hero-image-container"
				{...morphTarget("poster", item.Id)}
				style={{
					aspectRatio: item.PrimaryImageAspectRatio ?? 1,
				}}
			>
				{item.ImageTags?.Primary ? (
					<div>
						<Blurhash
							hash={
								item.ImageBlurHashes?.Primary?.[item.ImageTags.Primary] ?? ""
							}
							className="item-hero-image-blurhash"
						/>
						{/* Same URL a card preloads on click, so a morph finds it decoded. */}
						<Image
							layout="intrinsic"
							alt={item.Name ?? ""}
							src={
								api && getPosterUrl(api, item.Id ?? "", item.ImageTags.Primary)
							}
							className="item-hero-image"
							priority
						/>
					</div>
				) : (
					<div className="item-hero-image-icon">
						{getTypeIcon(item.Type ?? "Movie")}
					</div>
				)}
			</div>
			<div
				className="item-hero-detail flex flex-column"
				{...morphTarget("info", item.Id)}
			>
				{seriesId ? (
					<Link
						to="/item/$id"
						params={{ id: seriesId }}
						search={{ type: "Series" }}
						style={{
							textDecoration: "none",
							color: "inherit",
							width: "fit-content",
						}}
					>
						{logo}
					</Link>
				) : (
					logo
				)}
				{isEpisode && (
					<h2 className="mb-4 text-4xl font-extralight">
						{item.ParentIndexNumber !== undefined &&
						item.IndexNumber !== undefined
							? `S${item.ParentIndexNumber}:E${item.IndexNumber} - `
							: ""}
						{item.Name}
					</h2>
				)}
				<div className="flex flex-row items-center gap-4">
					{mediaQualityInfo?.isUHD && (
						<img
							src={ultraHdIcon}
							alt="ultra hd"
							className="item-hero-mediaInfo badge"
						/>
					)}
					{mediaQualityInfo?.isHD && (
						<img src={hdIcon} alt="hd" className="item-hero-mediaInfo badge" />
					)}
					{mediaQualityInfo?.isSD && (
						<img src={sdIcon} alt="sd" className="item-hero-mediaInfo badge" />
					)}
					{mediaQualityInfo?.isSDR && (
						<img
							src={sdrIcon}
							alt="sdr"
							className="item-hero-mediaInfo badge"
						/>
					)}
					{mediaQualityInfo?.isHDR &&
						!mediaQualityInfo?.isHDR10 &&
						!mediaQualityInfo?.isHDR10Plus && (
							<img
								src={hdrIcon}
								alt="hdr"
								className="item-hero-mediaInfo badge"
							/>
						)}
					{mediaQualityInfo?.isHDR10 && (
						<img
							src={hdr10Icon}
							alt="hdr10"
							className="item-hero-mediaInfo badge"
						/>
					)}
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

					{showRuntime && item.RunTimeTicks && (
						<span className="text-sm font-medium opacity-80">
							{getRuntime(item.RunTimeTicks)}
						</span>
					)}
					{showRuntime && item.RunTimeTicks && (
						<span className="text-sm font-medium opacity-80">
							{endsAt(
								item.RunTimeTicks - (item.UserData?.PlaybackPositionTicks ?? 0),
							)}
						</span>
					)}
					<span className="text-sm font-medium opacity-80">
						{item.Genres?.slice(0, 4).join(" / ")}
					</span>
				</div>
				{mediaQualityInfo && (
					<div className="flex flex-row items-center gap-4">
						{mediaQualityInfo?.isHDR10Plus && (
							<img
								src={hdr10PlusIcon}
								alt="hdr10+"
								className="item-hero-mediaInfo"
							/>
						)}
						{mediaQualityInfo.isDts && (
							<img src={dtsIcon} alt="dts" className="item-hero-mediaInfo" />
						)}
						{mediaQualityInfo.isDtsHDMA && (
							<img
								src={dtsHdMaIcon}
								alt="dts-hd ma"
								className="item-hero-mediaInfo"
							/>
						)}
						{mediaQualityInfo.isAtmos && mediaQualityInfo.isDolbyVision && (
							<img
								src={dolbyVisionAtmosIcon}
								alt="dolby vision atmos"
								className="item-hero-mediaInfo"
							/>
						)}
						{mediaQualityInfo.isAtmos && !mediaQualityInfo.isDolbyVision && (
							<img
								src={dolbyAtmosIcon}
								alt="dolby atmos"
								className="item-hero-mediaInfo"
							/>
						)}
						{mediaQualityInfo.isDolbyVision && !mediaQualityInfo.isAtmos && (
							<img
								src={dolbyVisionIcon}
								alt="dolby vision"
								className="item-hero-mediaInfo"
							/>
						)}
						{mediaQualityInfo.isTrueHD && (
							<img
								src={dolbyTrueHDIcon}
								alt="dolby truehd"
								className="item-hero-mediaInfo"
							/>
						)}
						{mediaQualityInfo.isDD && (
							<img
								src={dolbyDigitalIcon}
								alt="dolby digital"
								className="item-hero-mediaInfo"
							/>
						)}
					</div>
				)}
			</div>
			{children}
		</div>
	);
};

export default ItemHeader;
