import { BaseItemKind } from "@jellyfin/sdk/lib/generated-client";
import { getLibraryApi } from "@jellyfin/sdk/lib/utils/api/library-api";
import { getPersonApi } from "@jellyfin/sdk/lib/utils/api/person-api";
import { getSearchApi } from "@jellyfin/sdk/lib/utils/api/search-api";
import { useQuery } from "@tanstack/react-query";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Card } from "@/components/card/card";
import CardScroller from "@/components/cardScroller/cardScroller";
import { useBackdropStore } from "@/utils/store/backdrop";
import "./search.scss";
import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useShallow } from "zustand/shallow";
import BackButton from "@/components/buttons/backButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuLabel,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import useScrollTrigger from "@/utils/hooks/useScrollTrigger";
import { UserAvatarMenu } from "@/components/userAvatarMenu";
import useDebounce from "@/utils/hooks/useDebounce";
import { useCentralStore } from "@/utils/store/central";
import useSearchStore from "@/utils/store/search";

export const Route = createFileRoute("/_api/search/")({
	component: SearchPage,
	validateSearch: (search: Record<string, unknown>): { query: string } => {
		return { query: search.query as string };
	},
});

const CATEGORIES = [
	{ label: "Movies", value: "Movie", kind: BaseItemKind.Movie },
	{ label: "TV Shows", value: "Series", kind: BaseItemKind.Series },
	{ label: "Episodes", value: "Episode", kind: "Episode" },
	{ label: "Music", value: "MusicAlbum", kind: BaseItemKind.MusicAlbum },
	{ label: "Artists", value: "MusicArtist", kind: BaseItemKind.MusicArtist },
	{ label: "People", value: "Person", kind: "Person" },
	{ label: "Books", value: "Book", kind: BaseItemKind.Book },
];

function SearchPage() {
	const api = Route.useRouteContext().api;
	const navigate = useNavigate();
	const { query } = Route.useSearch();
	const [setBackdrop] = useBackdropStore(useShallow((s) => [s.setBackdrop]));
	const user = useCentralStore((s) => s.currentUser);

	const [searchTerm, setSearchTerm] = useState(query ?? "");
	const debouncedSearchTerm = useDebounce(searchTerm, 300);
	const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

	useEffect(() => {
		if (query && query !== searchTerm) {
			setSearchTerm(query);
		}
	}, [query]);

	useEffect(() => {
		if (debouncedSearchTerm !== query) {
			navigate({
				to: "/search",
				search: { query: debouncedSearchTerm ?? "" },
				replace: true,
			});
		}
	}, [debouncedSearchTerm, navigate]);

	useEffect(() => {
		setBackdrop("");
	}, []);

	const handleCategoryToggle = (value: string, checked: boolean) => {
		setSelectedCategories((prev) =>
			checked ? [...prev, value] : prev.filter((v) => v !== value),
		);
	};

	const activeCategories = useMemo(() => {
		if (selectedCategories.length === 0) return CATEGORIES;
		return CATEGORIES.filter((cat) => selectedCategories.includes(cat.value));
	}, [selectedCategories]);

	return (
		<div className="search-page scrollY">
			<div
				className={`search-page-bg ${debouncedSearchTerm ? "active" : ""}`}
			/>

			<SearchAppBar
				searchTerm={searchTerm}
				setSearchTerm={setSearchTerm}
				selectedCategories={selectedCategories}
				handleCategoryToggle={handleCategoryToggle}
				handleClearCategories={() => setSelectedCategories([])}
			/>

			<div
				className="search-page-content"
				style={{
					paddingTop: "2.4em",
				}}
			>
				{debouncedSearchTerm ? (
					<SearchResultsList
						categories={activeCategories}
						query={debouncedSearchTerm}
						api={api}
						user={user}
					/>
				) : (
					<div className="search-page-empty-state animate-in duration-800 fade-in-0">
						<div className="icon-stack">
							<span className="material-symbols-rounded icon-lg">movie</span>
							<span className="material-symbols-rounded icon-sm">
								music_note
							</span>
							<span className="material-symbols-rounded icon-md">tv</span>
						</div>
						<h2 className="mb-[0.35em] text-4xl font-semibold">
							Explore your library
						</h2>
						<p className="max-w-100 opacity-60">
							Search for movies, tv shows, music, people and more.
						</p>
					</div>
				)}
			</div>
			<Outlet />
		</div>
	);
}

interface SearchAppBarProps {
	searchTerm: string;
	setSearchTerm: (term: string) => void;
	selectedCategories: string[];
	handleCategoryToggle: (value: string, checked: boolean) => void;
	handleClearCategories: () => void;
}

function SearchAppBar({
	searchTerm,
	setSearchTerm,
	selectedCategories,
	handleCategoryToggle,
	handleClearCategories,
}: SearchAppBarProps) {
	const scrollTrigger = useScrollTrigger(20);

	const navigate = useNavigate();
	const handleNavigateToHome = useCallback(() => navigate({ to: "/home" }), []);
	const handleNavigateToFavorite = useCallback(() => {
		navigate({ to: "/favorite" });
	}, []);

	const toggleSearchDialog = useSearchStore(
		useShallow((s) => s.toggleSearchDialog),
	);

	return (
		<header
			className={cn(
				"appBar search-header flex flex-row bg-transparent",
				scrollTrigger && "scrolling",
			)}
		>
			<div className="flex flex-row" style={{ gap: "0.6em" }}>
				<Button variant="ghost" size="icon-round" disabled aria-label="Menu">
					<span className="material-symbols-rounded">menu</span>
				</Button>
				<BackButton />
				<Button
					variant="ghost"
					size="icon-round"
					onClick={handleNavigateToHome}
					aria-label="Home"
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
				className="flex flex-row library-header-center"
				style={{ gap: "0.6em" }}
			>
				<div className="search-input-container">
					<span className="material-symbols-rounded search-icon">search</span>
					<div className="search-input flex items-center">
						<input
							className="search-input-field w-full bg-transparent outline-none"
							placeholder="Search library..."
							aria-label="Search library"
							// biome-ignore lint/a11y/noAutofocus: the page exists to search
							autoFocus
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
						{searchTerm && (
							<Button
								variant="ghost"
								size="icon-round-sm"
								onClick={() => setSearchTerm("")}
								aria-label="Clear search"
								className="text-white"
							>
								<span className="material-symbols-rounded text-[1.2rem]">
									close
								</span>
							</Button>
						)}
					</div>

					<div className="search-category-select flex items-center">
						<DropdownMenu modal={false}>
							<DropdownMenuTrigger asChild>
								<Button
									variant="ghost"
									className="search-category-trigger min-w-0 flex-1 justify-between"
								>
									{selectedCategories.length === 0 ? (
										<span className="text-sm text-muted-foreground opacity-70">
											Types
										</span>
									) : (
										<span className="flex max-w-full flex-nowrap gap-1 overflow-hidden mask-r-from-85%">
											{selectedCategories.map((value) => (
												<Badge key={value} variant="secondary" className="h-6">
													{CATEGORIES.find((c) => c.value === value)?.label ??
														value}
												</Badge>
											))}
										</span>
									)}
									<span
										className="material-symbols-rounded"
										data-icon="inline-end"
									>
										expand_more
									</span>
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent
								align="end"
								className="glass-menu-paper w-auto min-w-44"
							>
								<DropdownMenuGroup>
									<DropdownMenuLabel>Filter by Type</DropdownMenuLabel>
									{CATEGORIES.map((cat) => (
										<DropdownMenuCheckboxItem
											key={cat.value}
											checked={selectedCategories.includes(cat.value)}
											onCheckedChange={(checked) =>
												handleCategoryToggle(cat.value, checked)
											}
											onSelect={(e) => e.preventDefault()}
										>
											{cat.label}
										</DropdownMenuCheckboxItem>
									))}
								</DropdownMenuGroup>
							</DropdownMenuContent>
						</DropdownMenu>
						{selectedCategories.length > 0 && (
							<Button
								variant="ghost"
								size="icon-round-sm"
								onClick={handleClearCategories}
								aria-label="Clear type filter"
							>
								<span className="material-symbols-rounded text-base">close</span>
							</Button>
						)}
					</div>
				</div>
			</div>
			<div className="flex flex-row" style={{ gap: "0.6em" }}>
				<Button
					variant="ghost"
					size="icon-round"
					onClick={toggleSearchDialog}
					aria-label="Quick search"
				>
					<span className="material-symbols-rounded">search</span>
				</Button>
				<Button
					variant="ghost"
					size="icon-round"
					onClick={handleNavigateToFavorite}
					aria-label="Favorites"
				>
					<span className="material-symbols-rounded">favorite</span>
				</Button>
				<UserAvatarMenu />
			</div>
		</header>
	);
}

function SearchResultsList({ categories, query, api, user }: any) {
	// Lift state to know if we have ANY results
	const [resultsStatus, setResultsStatus] = useState<Record<string, boolean>>(
		{},
	);

	const handleResultUpdate = (catValue: string, hasResults: boolean) => {
		setResultsStatus((prev) => {
			if (prev[catValue] === hasResults) return prev;
			return { ...prev, [catValue]: hasResults };
		});
	};

	// Derived state: are *all* queried categories empty?
	// We only know for sure if all active categories have reported back false.
	// This is tricky with async. A better way implies checking isLoading.
	// For now, we render the sections; if they are empty, they render null.
	// If ALL render null, we show "No Results".

	// Simpler visual fix: Render "No results found" at the bottom if nothing appears?
	// No, that looks broken.

	// Let's use a timeout or assume if no results update to true after X time.

	const _hasAnyResults = Object.values(resultsStatus).some((v) => v);

	return (
		<div className="flex flex-col gap-[1em] pb-8">
			{categories.map((cat: any) => (
				<CategorySection
					key={cat.value}
					category={cat}
					query={query}
					api={api}
					user={user}
					onResult={(hasItems: boolean) =>
						handleResultUpdate(cat.value, hasItems)
					}
				/>
			))}

			{/* 
               Only show "No results" if we are confident. 
               Since we don't have a global loading state here, 
               checking `!hasAnyResults` immediately causes flickers.
               Better to handle "No results" inside the sections or leave it blank?
               User asked for "User needs to know search result is empty".
             */}
			<NoResultsDetector
				categories={categories}
				resultsStatus={resultsStatus}
			/>
		</div>
	);
}

function NoResultsDetector({ categories, resultsStatus }: any) {
	// Wait for all categories to report status
	const allReported = categories.every(
		(c: any) => resultsStatus[c.value] !== undefined,
	);
	const hasAny = Object.values(resultsStatus).some((v) => v);

	if (allReported && !hasAny) {
		return (
			<Empty className="search-page-no-results animate-in fade-in-0">
				<EmptyHeader>
					<EmptyTitle className="text-xl">No results found</EmptyTitle>
					<EmptyDescription>
						Try adjusting your search or filters.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		);
	}
	return null;
}

function CategorySection({ category, query, api, user, onResult }: any) {
	const limit = 20;

	const { data, isLoading } = useQuery({
		queryKey: ["search", "category", category.value, query],
		queryFn: async () => {
			if (!api || !user?.Id) return { items: [], total: 0 };

			if (category.value === "Person") {
				const res = await getPersonApi(api).getPersons({
					userId: user.Id,
					searchTerm: query,
					limit,
				});
				return { items: res.data.Items, total: res.data.TotalRecordCount };
			}

			if (category.value === "Episode") {
				const res = await getSearchApi(api).getSearchHints({
					userId: user.Id,
					searchTerm: query,
					limit,
					includeItemTypes: ["Episode"],
				});
				return {
					items: res.data.SearchHints,
					total: res.data.TotalRecordCount,
				};
			}

			const res = await getLibraryApi(api).getItems({
				userId: user.Id,
				searchTerm: query,
				includeItemTypes: [category.kind],
				recursive: true,
				limit,
			});
			return { items: res.data.Items, total: res.data.TotalRecordCount };
		},
		enabled: !!query,
	});

	useEffect(() => {
		if (!isLoading && data) {
			onResult((data.items?.length || 0) > 0);
		} else if (!isLoading && !data) {
			onResult(false);
		}
	}, [data, isLoading, onResult]);

	if (isLoading) return <CategorySkeleton />;
	if (!data?.items || data.items.length === 0) return null;

	// ... (Card mapping logic same as before) ...
	return (
		<div className="animate-in duration-300 fade-in-0 zoom-in-95">
				<CardScroller
					title={category.label}
					displayCards={category.value === "Episode" ? 4 : 7}
					disableDecoration
				>
					{data.items.map((item: any) => {
						let props: any = {
							cardTitle: item?.Name,
							imageType: "Primary",
							cardCaption: item?.ProductionYear,
							cardType: "portrait",
						};

						if (category.value === "Series") {
							props.cardCaption = `${item.ProductionYear || ""}`;
						} else if (
							category.value === "MusicAlbum" ||
							category.value === "MusicArtist" ||
							category.value === "Person"
						) {
							props.cardType = "square";
						} else if (category.value === "Episode") {
							props = {
								cardTitle: item.Series,
								imageType: "Primary",
								cardCaption: `S${item.ParentIndexNumber}:E${item.IndexNumber} - ${item.Name}`,
								cardType: "thumb",
							};
						}

						return (
							<Card
								key={item.Id}
								item={item}
								{...props}
								queryKey={["search", "category", category.value, query]}
								userId={user?.Id}
							/>
						);
					})}
				</CardScroller>
		</div>
	);
}

function CategorySkeleton() {
	return (
		<div className="mx-4 mb-8">
			<Skeleton className="mb-4 h-8 w-50 rounded-lg bg-white/5" />
			<div className="flex gap-4 overflow-hidden">
				{[1, 2, 3, 4, 5, 6].map((i) => (
					<Skeleton
						key={i}
						className="h-65 min-w-[170px] rounded-xl bg-white/[0.03]"
					/>
				))}
			</div>
		</div>
	);
}

export default SearchPage;
