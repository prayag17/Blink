import type { BaseItemKind } from "@jellyfin/sdk/lib/generated-client";
import { ItemSortBy, SortOrder } from "@jellyfin/sdk/lib/generated-client";
import { getLibraryApi } from "@jellyfin/sdk/lib/utils/api/library-api";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useShallow } from "zustand/shallow";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/i18n";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectLabel,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import useScrollTrigger from "@/utils/hooks/useScrollTrigger";
import { AVAILABLE_VIEWS, SORT_BY_OPTIONS } from "@/utils/constants/library";
import { getLibraryQueryOptions } from "@/utils/queries/library";
// import removed: header reads name/count from Zustand slice
import { useLibraryStateStore } from "@/utils/store/libraryState";
import useSearchStore from "@/utils/store/search";
import { NavigationDrawer } from "../appBar/navigationDrawer";
import BackButton from "../buttons/backButton";
import { FiltersDialogTrigger } from "../filtersDialog";
import { UserAvatarMenu } from "../userAvatarMenu";
import "./libraryHeader.scss";

const route = getRouteApi("/_api/library/$id");

const MemoizeBackButton = React.memo(BackButton);

export const LibraryHeader = () => {
	const { t } = useTranslation();
	const { id: currentLibraryId } = route.useParams();
	const { api, user } = route.useRouteContext();
	const navigate = useNavigate();
	const queryClient = useQueryClient();

	// Zustand library state (selected via shallow comparator)
	const {
		currentViewType,
		storeSortBy,
		storeSortAscending,
		filters,
		vts,
		nameStartsWith,
		genreIds,
		libraryNameFromStore,
		itemsTotalCount,
	} = useLibraryStateStore(
		useShallow((s) => {
			const slice = s.libraries[currentLibraryId || ""];
			return {
				currentViewType: slice?.currentViewType,
				storeSortBy: slice?.sortBy,
				storeSortAscending: slice?.sortAscending,
				filters: slice?.filters,
				vts: slice?.videoTypesState,
				nameStartsWith: slice?.nameStartsWith,
				genreIds: slice?.genreIds,
				libraryNameFromStore: slice?.libraryName,
				itemsTotalCount: slice?.itemsTotalCount,
			};
		}),
	);
	const { initLibrary, updateLibrary } = useLibraryStateStore(
		useShallow((s) => ({
			initLibrary: s.initLibrary,
			updateLibrary: s.updateLibrary,
		})),
	);

	useEffect(() => {
		if (!currentLibraryId) return;
		// If the slice isn't initialized, these fields will be undefined
		if (
			currentViewType === undefined &&
			storeSortBy === undefined &&
			storeSortAscending === undefined
		) {
			initLibrary(currentLibraryId, {
				sortBy: ItemSortBy.Name,
				sortAscending: true,
			});
		}
	}, [
		currentLibraryId,
		currentViewType,
		storeSortBy,
		storeSortAscending,
		initLibrary,
	]);
	const currentLibrary = useSuspenseQuery(
		getLibraryQueryOptions(api, user?.Id, currentLibraryId),
	);
	const scrollTrigger = useScrollTrigger(20);

	const compatibleViews = useMemo(
		() =>
			AVAILABLE_VIEWS.filter((v) =>
				v.compatibleCollectionTypes.includes(
					currentLibrary.data.CollectionType as any,
				),
			),
		[currentLibrary.data.CollectionType],
	);
	// Values from store
	const sortBy = (storeSortBy ?? ItemSortBy.Name) as string;
	const sortAscending = storeSortAscending ?? true;
	const effectiveViewType = currentViewType as any;
	const effectiveSortByRaw = sortBy;
	const effectiveSortAscending = sortAscending;

	const normalizedViewType = useMemo(() => {
		const values = compatibleViews.map((v) => v.value);
		if (effectiveViewType && values.includes(effectiveViewType as any))
			return effectiveViewType as any;
		return values[0] as BaseItemKind | "Artist";
	}, [effectiveViewType, compatibleViews]);

	const normalizedSortBy = useMemo(() => {
		const compatibleOptions = SORT_BY_OPTIONS.filter(
			(option) =>
				option.compatibleViewTypes?.includes(normalizedViewType as any) ||
				option.compatibleCollectionTypes?.includes(
					currentLibrary.data.CollectionType as any,
				),
		);
		const compatibleValues = compatibleOptions.map((opt) =>
			Array.isArray(opt.value) ? opt.value.join(",") : String(opt.value),
		);
		const current = String(effectiveSortByRaw ?? "");
		if (current && compatibleValues.includes(current)) return current;
		return compatibleValues[0] ?? String(ItemSortBy.Name);
	}, [
		effectiveSortByRaw,
		normalizedViewType,
		currentLibrary.data.CollectionType,
	]);

	const handleChangeViewType = (value: string) => {
		const next = value as BaseItemKind | "Artist";
		if (currentLibraryId)
			updateLibrary(currentLibraryId, { currentViewType: next });
	};
	const handleChangeSortBy = (next: string) => {
		if (currentLibraryId) updateLibrary(currentLibraryId, { sortBy: next });
	};
	const handleSortAscendingToggle = () => {
		if (currentLibraryId)
			updateLibrary(currentLibraryId, {
				sortAscending: !effectiveSortAscending,
			});
	};

	// (Video type multi-select temporarily removed; logic cleaned to reduce overhead.)

	// Prefetch helpers to reduce perceived latency on sort changes
	// filters, vts, nameStartsWith, genreIds are already selected above
	// Prefetch handler will be attached on menu items below
	const prefetchItems = useCallback(
		async (sortByValue: string, asc: boolean) => {
			if (!api || !user?.Id || !currentLibraryId || !normalizedViewType) return;
			const key = [
				"library",
				"items",
				currentLibraryId,
				{
					currentViewType: normalizedViewType,
					sortAscending: asc,
					sortBy: sortByValue,
					filters,
					videoTypesState: vts,
					nameStartsWith,
					genreIds,
				},
			] as const;
			await queryClient.prefetchQuery({
				queryKey: key,
				queryFn: async () => {
					const result = await getLibraryApi(api).getItems({
						userId: user.Id!,
						parentId: currentLibraryId,
						recursive: true,
						includeItemTypes: [normalizedViewType as any],
						sortOrder: [asc ? SortOrder.Ascending : SortOrder.Descending],
						sortBy: String(sortByValue).split(",") as any,
						enableUserData: true,
						nameStartsWith: nameStartsWith || undefined,
						genreIds: genreIds && genreIds.length > 0 ? genreIds : undefined,
					});
					return result.data;
				},
				staleTime: 5_000,
			});
		},
		[
			api,
			user?.Id,
			currentLibraryId,
			normalizedViewType,
			filters,
			vts,
			nameStartsWith,
			genreIds,
			queryClient,
		],
	);

	const disableSortOption = useMemo(
		() =>
			!normalizedViewType ||
			!SORT_BY_OPTIONS.some(
				(option) =>
					option.compatibleViewTypes?.includes(normalizedViewType as any) ||
					option.compatibleCollectionTypes?.includes(
						currentLibrary.data.CollectionType as any,
					),
			),
		[normalizedViewType, currentLibrary.data.CollectionType],
	);

	// Read values from Zustand: name set by route, count set by grid
	const libraryName = libraryNameFromStore ?? currentLibrary.data.Name;
	const totalCount = itemsTotalCount;

	const toggleSearchDialog = useSearchStore(
		useShallow((s) => s.toggleSearchDialog),
	);
	const handleNavigateToHome = useCallback(
		() => navigate({ to: "/home" }),
		[navigate],
	);
	const handleNavigateToFavorite = useCallback(
		() => navigate({ to: "/favorite" }),
		[navigate],
	);

	const [showDrawer, setShowDrawer] = useState(false);

	const handleDrawerClose = useCallback(() => {
		setShowDrawer(false);
	}, []);

	const handleDrawerOpen = useCallback(() => {
		setShowDrawer(true);
	}, []);

	return (
		<>
			<header
				className={cn(
					"library-header flex flex-row bg-transparent",
					scrollTrigger && "scrolling",
				)}
			>
				<div className="flex flex-row" style={{ gap: "0.6em" }}>
					<Button
						variant="ghost"
						size="icon-round"
						onClick={handleDrawerOpen}
						aria-label={t("nav.openNavigation")}
					>
						<span className="material-symbols-rounded">menu</span>
					</Button>
					<MemoizeBackButton />
					<Button
						variant="ghost"
						size="icon-round"
						onClick={handleNavigateToHome}
						aria-label={t("nav.home")}
					>
						<span
							className={cn(
								"material-symbols-rounded",
								location.pathname === "/home" && "fill",
							)}
						>
							home
						</span>
					</Button>
				</div>
				<div
					className="flex flex-row items-center library-header-center"
					style={{ gap: "0.6em" }}
				>
					<div
						className="library-title-count flex flex-row flex-align-center"
						title={
							typeof totalCount === "number"
								? t("library.itemsCount", {
										name: libraryName ?? "",
										count: totalCount.toLocaleString(),
									})
								: (libraryName ?? undefined)
						}
					>
						<span className="truncate text-center text-base">
							{libraryName}
						</span>
						{typeof totalCount === "number" && (
							<Badge variant="secondary" className="ml-2">
								{totalCount}
							</Badge>
						)}
					</div>
					<Select
						value={String(normalizedViewType)}
						onValueChange={handleChangeViewType}
					>
						<SelectTrigger aria-label={t("common.view")}>
							<SelectValue />
						</SelectTrigger>
						<SelectContent position="popper">
							<SelectGroup>
								<SelectLabel>{t("common.view")}</SelectLabel>
								{compatibleViews.map((v) => (
									<SelectItem key={String(v.value)} value={String(v.value)}>
										{t(v.titleKey)}
									</SelectItem>
								))}
							</SelectGroup>
						</SelectContent>
					</Select>
					<Button
						variant="ghost"
						size="icon-round"
						onClick={handleSortAscendingToggle}
						aria-label={t("library.sort.toggleOrder")}
					>
						<span
							className="material-symbols-rounded"
							style={{
								transform: sortAscending ? "rotateX(0deg)" : "rotateX(180deg)",
							}}
						>
							sort
						</span>
					</Button>
					<Select
						value={normalizedSortBy}
						onValueChange={handleChangeSortBy}
						disabled={disableSortOption}
					>
						<SelectTrigger aria-label={t("library.sort.by")}>
							<SelectValue />
						</SelectTrigger>
						<SelectContent position="popper">
							<SelectGroup>
								<SelectLabel>{t("common.sortBy")}</SelectLabel>
								{SORT_BY_OPTIONS.map((option) => {
									const isCompatible =
										option.compatibleViewTypes?.includes(
											currentViewType as any,
										) ||
										option.compatibleCollectionTypes?.includes(
											currentLibrary.data.CollectionType as any,
										);
									if (!isCompatible) return null;
									const valueStr = Array.isArray(option.value)
										? option.value.join(",")
										: option.value;
									return (
										<SelectItem
											key={valueStr}
											value={valueStr}
											onMouseEnter={() =>
												prefetchItems(String(valueStr), sortAscending)
											}
										>
											{t(option.titleKey)}
										</SelectItem>
									);
								})}
							</SelectGroup>
						</SelectContent>
					</Select>
					<FiltersDialogTrigger />
				</div>
				<div className="flex flex-row" style={{ gap: "0.6em" }}>
					<Button
						variant="ghost"
						size="icon-round"
						onClick={toggleSearchDialog}
						aria-label={t("common.search")}
					>
						<span className="material-symbols-rounded">search</span>
					</Button>
					<Button
						variant="ghost"
						size="icon-round"
						onClick={handleNavigateToFavorite}
						aria-label={t("common.favorites")}
					>
						<span className="material-symbols-rounded">favorite</span>
					</Button>
					<UserAvatarMenu />
				</div>
			</header>
			<NavigationDrawer open={showDrawer} onClose={handleDrawerClose} />
		</>
	);
};
