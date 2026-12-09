import { ItemSortBy } from "@jellyfin/sdk/lib/generated-client";
import { getLibraryApi } from "@jellyfin/sdk/lib/utils/api/library-api";
import { getSearchApi } from "@jellyfin/sdk/lib/utils/api/search-api";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { register } from "@tauri-apps/plugin-global-shortcut";
import React, {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useShallow } from "zustand/shallow";
import { Button } from "@/components/ui/button";
import {
	Command,
	CommandDialog,
	CommandGroup,
	CommandInput,
	CommandList,
} from "@/components/ui/command";
import {
	Empty,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import { InputGroupButton } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import useDebounce from "@/utils/hooks/useDebounce";
import getImageUrlsApi from "@/utils/methods/getImageUrlsApi";
import { useApiInContext } from "@/utils/store/api";
import { useCentralStore } from "@/utils/store/central";
import useSearchStore from "@/utils/store/search";
import SearchItem from "./item";

const Search = () => {
	const { isOpen, handleClose, toggleSearchDialog } = useSearchStore(
		useShallow((s) => ({
			isOpen: s.showSearchDialog,
			handleClose: s.toggleSearchDialog,
			toggleSearchDialog: s.toggleSearchDialog,
		})),
	);
	const api = useApiInContext((s) => s.api);
	const userId = useCentralStore((s) => s.currentUser?.Id || "");
	const suggestions = useQuery({
		queryKey: ["search", "suggestions"],
		queryFn: async () =>
			api &&
			(
				await getLibraryApi(api).getItems({
					userId: userId,
					limit: 5,
					sortBy: [ItemSortBy.IsFavoriteOrLiked, ItemSortBy.Random],
					includeItemTypes: ["Movie", "Series", "MusicArtist"],
					enableImages: true,
					recursive: true,
				})
			).data,
	});

	const [searchTerm, setSearchTerm] = useState("");
	const debouncedSearchTerm = useDebounce(searchTerm, 300);
	const inputRef = useRef<HTMLInputElement>(null);


	const searchResults = useQuery({
		queryKey: ["search", debouncedSearchTerm],
		queryFn: async () => {
			if (!api) return null;
			if (debouncedSearchTerm.trim() === "") {
				return null;
			}

			return (
				await getSearchApi(api).getSearchHints({
					searchTerm: debouncedSearchTerm,
					userId: userId,
					limit: 10,
					includeItemTypes: [
						"Movie",
						"Series",
						"MusicAlbum",
						"Person",
						"Audio",
						"Photo",
						"PhotoAlbum",
						"Playlist",
					],
					// enableImages: true,
				})
			).data;
		},
	});

	const showSuggestions = useMemo(
		() =>
			(debouncedSearchTerm.length === 0 || searchResults.isLoading) &&
			(suggestions.data?.Items?.length ?? 0) > 0,
		[
			debouncedSearchTerm.length,
			searchResults.isLoading,
			suggestions.data?.Items?.length,
		],
	);

	const navigate = useNavigate();
	const handleClearSearch = useCallback(() => {
		setSearchTerm("");
		inputRef.current?.focus();
	}, []);
	const handleAdvancedSearch = useCallback(() => {
		navigate({ to: "/search", search: { query: debouncedSearchTerm } });
		toggleSearchDialog();
	}, [navigate, toggleSearchDialog, debouncedSearchTerm]);

	useEffect(() => {
		async function registerglobalShortcut() {
			await register("CommandOrControl+K", (e) => {
				if (e.state === "Pressed") {
					toggleSearchDialog();
				}
			});
		}
		registerglobalShortcut();
	}, []);

	const hasResults =
		debouncedSearchTerm.length > 0 &&
		(searchResults.data?.SearchHints?.length ?? 0) > 0;
	const noResults =
		debouncedSearchTerm.length > 0 &&
		searchResults.isSuccess &&
		searchResults.data?.SearchHints?.length === 0;

	return (
		<CommandDialog
			open={isOpen}
			onOpenChange={(open) => !open && handleClose()}
			title="Search"
			description="Search movies, shows, music and people on your server."
		>
			{/* Results come from the server, so cmdk must not filter them again. */}
			<Command shouldFilter={false} loop>
				<CommandInput
					ref={inputRef}
					autoFocus
					placeholder="Search movies, shows, and more..."
					value={searchTerm}
					onValueChange={setSearchTerm}
					aria-label="Search"
				>
					{searchResults.isFetching && debouncedSearchTerm ? (
						<Spinner className="size-5 text-muted-foreground" />
					) : (
						searchTerm && (
							<InputGroupButton
								size="icon-sm"
								className="rounded-full text-muted-foreground"
								onClick={handleClearSearch}
								aria-label="Clear search"
							>
								<span className="material-symbols-rounded text-xl">close</span>
							</InputGroupButton>
						)
					)}
				</CommandInput>

				<CommandList className={cn(!hasResults && !showSuggestions && "min-h-38")}>
					{hasResults && (
						<CommandGroup heading="Results">
							{searchResults.data?.SearchHints?.map((item) => (
								<SearchItem
									key={item.Id}
									itemName={item.Name || "Untitled"}
									imageUrl={
										api &&
										item.PrimaryImageTag &&
										getImageUrlsApi(api).getItemImageUrl(item, "Primary", {
											maxWidth: 90,
											maxHeight: 140,
											tag: item.PrimaryImageTag,
										})
									}
									itemYear={
										item.Type === "Series"
												? `${item.ProductionYear?.toString()} - ${new Date(item.EndDate ?? "").getFullYear().toString()}`
												: item.ProductionYear?.toString()
									}
									itemType={item.Type}
									itemId={item.Id ?? ""}
								/>
							))}
						</CommandGroup>
					)}

					{showSuggestions && (
						<CommandGroup heading="Suggestions">
							{suggestions.data?.Items?.map((item) => (
								<SearchItem
									key={item.Id}
									itemName={item.Name || "Untitled"}
									imageUrl={
										api &&
										item.ImageTags?.Primary &&
										getImageUrlsApi(api).getItemImageUrl(item, "Primary", {
											maxWidth: 90,
											maxHeight: 140,
										})
									}
									itemYear={
										item.Type === "Series"
												? `${item.ProductionYear?.toString()} - ${new Date(item.EndDate ?? "").getFullYear().toString()}`
												: item.ProductionYear?.toString()
									}
									itemType={item.Type}
									seriesId={item.SeriesId}
									itemId={item.Id ?? ""}
								/>
							))}
						</CommandGroup>
					)}

					{noResults && (
						<Empty className="min-h-50 border-0">
							<EmptyHeader>
								<EmptyMedia variant="icon">
									<span className="material-symbols-rounded">search_off</span>
								</EmptyMedia>
								<EmptyTitle>No results found for "{debouncedSearchTerm}"</EmptyTitle>
							</EmptyHeader>
						</Empty>
					)}
				</CommandList>
			</Command>

			<div className="flex flex-row justify-end border-t border-white/8 p-2">
				<Button
					variant="ghost"
					onClick={handleAdvancedSearch}
					className="text-muted-foreground hover:text-primary"
				>
					Advanced Search
					<span className="material-symbols-rounded text-xl" data-icon="inline-end">
						arrow_forward
					</span>
				</Button>
			</div>
		</CommandDialog>
	);
};

export default Search;
