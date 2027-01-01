import { getGenreApi } from "@jellyfin/sdk/lib/utils/api/genre-api";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import React, { useMemo, useRef, useState } from "react";
import { useShallow } from "zustand/shallow";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import type { TranslationKey } from "@/i18n";
import { useTranslation } from "@/i18n";
import type { FILTERS } from "@/utils/constants/library";
import { getLibraryQueryOptions } from "@/utils/queries/library";
import { useLibraryStateStore } from "@/utils/store/libraryState";

const route = getRouteApi("/_api/library/$id");

/** One collapsible group of filter checkboxes. */
const FilterSection = ({
	value,
	title,
	children,
}: {
	value: string;
	title: string;
	children: React.ReactNode;
}) => (
	<AccordionItem value={value} className="border-white/12">
		<AccordionTrigger className="hover:no-underline">{title}</AccordionTrigger>
		<AccordionContent className="px-3 pt-1 pb-3">
			<FieldGroup className="gap-3">{children}</FieldGroup>
		</AccordionContent>
	</AccordionItem>
);

const FilterCheckbox = ({
	id,
	label,
	checked,
	onToggle,
}: {
	id: string;
	label: string;
	checked: boolean;
	onToggle: () => void;
}) => (
	<Field orientation="horizontal">
		<Checkbox id={id} checked={checked} onCheckedChange={onToggle} />
		<FieldLabel htmlFor={id} className="font-normal">
			{label}
		</FieldLabel>
	</Field>
);

const FILTER_LABELS: Record<FILTERS, TranslationKey> = {
	isPlayed: "library.filters.played",
	isUnPlayed: "library.filters.unplayed",
	isResumable: "library.filters.resumable",
	isFavorite: "library.filters.favorite",
	hasSubtitles: "library.filters.hasSubtitles",
	hasTrailer: "library.filters.hasTrailer",
	hasSpecialFeature: "library.filters.specialFeature",
	hasThemeSong: "library.filters.themeSong",
	hasThemeVideo: "library.filters.themeVideo",
	isSD: "library.filters.sd",
	isHD: "library.filters.hd",
	is4K: "library.filters.4k",
	is3D: "library.filters.3d",
};

const MEDIA_TYPE_LABELS: Record<
	"BluRay" | "Dvd" | "Iso" | "VideoFile",
	TranslationKey
> = {
	BluRay: "library.filters.mediaType.bluRay",
	Dvd: "library.filters.mediaType.dvd",
	Iso: "library.filters.mediaType.iso",
	VideoFile: "library.filters.mediaType.videoFile",
};

interface FiltersDialogProps {
	open: boolean;
	onClose: () => void;
}

export const FiltersDialog: React.FC<FiltersDialogProps> = React.memo(
	({ open, onClose }) => {
		const { t } = useTranslation();
		const { id: currentLibraryId } = route.useParams();
		const { api, user } = route.useRouteContext();
		const { routeFilters, routeVideoTypes, routeGenreIds } =
			useLibraryStateStore(
				useShallow((s) => {
					const slice = s.libraries[currentLibraryId || ""];
					return {
						routeFilters: slice?.filters,
						routeVideoTypes: slice?.videoTypesState,
						routeGenreIds: slice?.genreIds,
					};
				}),
			);
		const updateLibrary = useLibraryStateStore((s) => s.updateLibrary);
		const initial = useMemo(
			() => ({ ...(routeFilters || {}) }),
			[routeFilters],
		);
		const [localFilters, setLocalFilters] =
			useState<Record<string, boolean | undefined>>(initial);
		const initialVideo = useMemo(
			() => ({ ...(routeVideoTypes || {}) }),
			[routeVideoTypes],
		);
		const [localVideoTypes, setLocalVideoTypes] =
			useState<Record<string, boolean>>(initialVideo);
		const initialGenres = useMemo(
			() => [...(routeGenreIds || [])] as string[],
			[routeGenreIds],
		);
		const [localGenreIds, setLocalGenreIds] = useState<string[]>(initialGenres);
		const dirty = useMemo(
			() =>
				JSON.stringify(initial) !== JSON.stringify(localFilters) ||
				JSON.stringify(initialVideo) !== JSON.stringify(localVideoTypes) ||
				JSON.stringify(initialGenres) !== JSON.stringify(localGenreIds),
			[
				initial,
				localFilters,
				initialVideo,
				localVideoTypes,
				initialGenres,
				localGenreIds,
			],
		);
		const debounceRef = useRef<number | null>(null);
		const currentLibrary = useSuspenseQuery(
			getLibraryQueryOptions(api, user?.Id, currentLibraryId),
		);
		const collectionType = currentLibrary.data.CollectionType;
		const isVideoCollection = ["movies", "tvshows", "boxsets"].includes(
			String(collectionType || "").toLowerCase(),
		);

		// Fetch genres for this library (music uses music-genres API)
		const { data: genresData } = useQuery({
			queryKey: ["library", "genres", currentLibraryId, collectionType],
			queryFn: async () => {
				if (!api || !user?.Id || !currentLibraryId) return { Items: [] } as any;
				if (String(collectionType || "").toLowerCase() === "music") {
					const res = await getGenreApi(api).getGenres({
						parentId: currentLibraryId,
						userId: user.Id,
					});
					return res.data;
				}
				const res = await getGenreApi(api).getGenres({
					parentId: currentLibraryId,
					userId: user.Id,
				});
				return res.data;
			},
			staleTime: 10 * 60 * 1000,
			enabled: !!open && !!api && !!user?.Id && !!currentLibraryId,
		});

		const handleToggle = (key: FILTERS) => {
			setLocalFilters((prev) => {
				const next = { ...prev };
				// isHD special: undefined if unchecked instead of false
				if (key === "isHD") {
					if (next[key]) delete next[key];
					else next[key] = true;
				} else {
					next[key] = !next[key];
				}
				return next;
			});
		};

		const apply = () => {
			if (!currentLibraryId) return;
			if (debounceRef.current) window.clearTimeout(debounceRef.current);
			debounceRef.current = window.setTimeout(() => {
				updateLibrary(currentLibraryId, {
					filters: localFilters as any,
					videoTypesState: localVideoTypes as any,
					genreIds: localGenreIds as any,
				});
				onClose();
			}, 40);
		};

		const clearAll = () => {
			setLocalFilters({});
			setLocalVideoTypes({});
			setLocalGenreIds([]);
		};

		const restore = () => setLocalFilters(initial);
		const restoreVideo = () => setLocalVideoTypes(initialVideo);
		const restoreGenres = () => setLocalGenreIds(initialGenres);

		return (
			<Dialog open={open} onOpenChange={(next) => !next && onClose()}>
				<DialogContent
					showCloseButton={false}
					className="flex max-h-[90vh] flex-col sm:max-w-xl"
				>
					<DialogHeader>
						<DialogTitle>{t("library.filters.title")}</DialogTitle>
					</DialogHeader>
					<div className="-mx-4 min-h-0 overflow-y-auto border-y border-white/10 px-4">
						<Accordion type="multiple">
							<FilterSection value="general" title={t("common.general")}>
								{(
									[
										"isPlayed",
										"isUnPlayed",
										"isResumable",
										"isFavorite",
									] as FILTERS[]
								).map((k) => (
									<FilterCheckbox
										key={k}
										id={`filter-${k}`}
										label={t(FILTER_LABELS[k])}
										checked={!!localFilters[k]}
										onToggle={() => handleToggle(k)}
									/>
								))}
							</FilterSection>

							{isVideoCollection && (
								<FilterSection
									value="video"
									title={t("library.filters.videoFeatures")}
								>
									{(
										[
											"hasSubtitles",
											"hasTrailer",
											"hasSpecialFeature",
											"hasThemeSong",
											"hasThemeVideo",
										] as FILTERS[]
									).map((k) => (
										<FilterCheckbox
											key={k}
											id={`filter-${k}`}
											label={t(FILTER_LABELS[k])}
											checked={!!localFilters[k]}
											onToggle={() => handleToggle(k)}
										/>
									))}
								</FilterSection>
							)}

							{isVideoCollection && (
								<FilterSection
									value="resolution"
									title={t("library.filters.resolution")}
								>
									{(["isSD", "isHD", "is4K", "is3D"] as FILTERS[]).map((k) => (
										<FilterCheckbox
											key={k}
											id={`filter-${k}`}
											label={t(FILTER_LABELS[k])}
											checked={!!localFilters[k]}
											onToggle={() => handleToggle(k)}
										/>
									))}
								</FilterSection>
							)}

							{isVideoCollection && (
								<FilterSection
									value="mediaType"
									title={t("library.filters.mediaType")}
								>
									{(["BluRay", "Dvd", "Iso", "VideoFile"] as const).map((k) => (
										<FilterCheckbox
											key={k}
											id={`filter-media-${k}`}
											label={t(MEDIA_TYPE_LABELS[k])}
											checked={!!(localVideoTypes as any)[k]}
											onToggle={() =>
												setLocalVideoTypes((prev) => ({
													...(prev || {}),
													[k]: !(prev as any)?.[k],
												}))
											}
										/>
									))}
								</FilterSection>
							)}

							{/* Genres (all collection types) */}
							{(genresData?.Items?.length || 0) > 0 && (
								<FilterSection value="genres" title={t("library.view.genres")}>
									{(genresData?.Items || []).map((g: any) => (
										<FilterCheckbox
											key={g.Id}
											id={`filter-genre-${g.Id}`}
											label={g.Name}
											checked={localGenreIds.includes(g.Id)}
											onToggle={() =>
												setLocalGenreIds((prev) =>
													prev.includes(g.Id)
														? prev.filter((id) => id !== g.Id)
														: [...prev, g.Id],
												)
											}
										/>
									))}
								</FilterSection>
							)}
						</Accordion>
					</div>
					<DialogFooter>
						<Button
							variant="ghost"
							onClick={clearAll}
							disabled={Object.keys(localFilters).length === 0}
						>
							{t("common.clear")}
						</Button>
						<Button
							variant="ghost"
							onClick={() => {
								restore();
								restoreVideo();
								restoreGenres();
							}}
							disabled={!dirty}
						>
							{t("common.reset")}
						</Button>
						<Button variant="outline" onClick={onClose}>
							{t("common.cancel")}
						</Button>
						<Button onClick={apply} disabled={!dirty}>
							{t("common.apply")}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		);
	},
);
(FiltersDialog as any).displayName = "FiltersDialog";

export const FiltersDialogTrigger: React.FC = () => {
	const { t } = useTranslation();
	const [open, setOpen] = React.useState(false);
	const { id: currentLibraryId } = route.useParams();
	const { filters, videoTypesState, genreIds } = useLibraryStateStore(
		useShallow((s) => {
			const slice = s.libraries[currentLibraryId || ""];
			return {
				filters: slice?.filters,
				videoTypesState: slice?.videoTypesState,
				genreIds: slice?.genreIds,
			};
		}),
	);
	const activeCount = useMemo(() => {
		const a = Object.values(filters || {}).filter((v) => v === true).length;
		const b = Object.values(videoTypesState || {}).filter(
			(v) => v === true,
		).length;
		const c = (genreIds || []).length;
		return a + b + c;
	}, [filters, videoTypesState, genreIds]);
	return (
		<>
			<Tooltip>
				<TooltipTrigger asChild>
					<Button
						variant="ghost"
						size="icon-round"
						onClick={() => setOpen(true)}
						aria-label={t("library.filters.open")}
					>
						<span className="material-symbols-rounded relative">
							filter_list
							{activeCount > 0 && (
								<span className="absolute -top-0.5 -right-1 rounded-lg bg-[#ff4081] px-1 py-0.5 font-sans text-[10px] leading-none text-white">
									{activeCount}
								</span>
							)}
						</span>
					</Button>
				</TooltipTrigger>
				<TooltipContent>
					{activeCount
						? t("library.filters.activeCount", { count: activeCount })
						: t("library.filters.title")}
				</TooltipContent>
			</Tooltip>
			<FiltersDialog open={open} onClose={() => setOpen(false)} />
		</>
	);
};

export default FiltersDialog;
