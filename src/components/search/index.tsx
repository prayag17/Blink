import { ItemSortBy } from "@jellyfin/sdk/lib/generated-client";
import { getLibraryApi } from "@jellyfin/sdk/lib/utils/api/library-api";
import { getSearchApi } from "@jellyfin/sdk/lib/utils/api/search-api";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { register } from "@tauri-apps/plugin-global-shortcut";
import React, {
	type ChangeEvent,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useShallow } from "zustand/shallow";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	Empty,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "@/components/ui/input-group";
import { Separator } from "@/components/ui/separator";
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

	useEffect(() => {
		if (isOpen) {
			setTimeout(() => {
				inputRef.current?.focus();
			}, 100);
		}
	}, [isOpen]);

	const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
		setSearchTerm(e.target.value);
	};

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

	const hasContent =
		showSuggestions ||
		(debouncedSearchTerm && searchResults.data?.SearchHints?.length !== 0);

	return (
		<Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
			<DialogContent
				showCloseButton={false}
				onOpenAutoFocus={(e) => {
					e.preventDefault();
					inputRef.current?.focus();
				}}
				className="glass-panel gap-0 overflow-hidden rounded-2xl p-0 will-change-[opacity,transform,backdrop-filter] sm:max-w-xl"
			>
				<DialogTitle className="sr-only">Search</DialogTitle>
				<DialogDescription className="sr-only">
					Search movies, shows, music and people on your server.
				</DialogDescription>
				<div className="relative">
					<InputGroup className="h-auto border-0 bg-transparent px-4 py-3 shadow-none has-[[data-slot=input-group-control]:focus-visible]:ring-0 dark:bg-transparent">
						<InputGroupAddon>
							<span className="material-symbols-rounded text-[1.75rem] text-muted-foreground opacity-70">
								search
							</span>
						</InputGroupAddon>
						<InputGroupInput
							ref={inputRef}
							placeholder="Search movies, shows, and more..."
							onChange={handleSearchChange}
							value={searchTerm}
							aria-label="Search"
							className="text-xl placeholder:text-muted-foreground/60"
						/>
						{searchTerm && (
							<InputGroupAddon align="inline-end">
								<InputGroupButton
									size="icon-sm"
									className="rounded-full bg-white/5 text-muted-foreground hover:bg-white/15"
									onClick={handleClearSearch}
									aria-label="Clear search"
								>
									<span className="material-symbols-rounded text-xl">close</span>
								</InputGroupButton>
							</InputGroupAddon>
						)}
					</InputGroup>
					{searchResults.isLoading && (
						<div
							aria-hidden
							className="search-dialog-progress absolute inset-x-0 bottom-0 h-0.5 overflow-hidden"
						>
							<div className="search-dialog-progress-bar h-full w-1/3" />
						</div>
					)}
					<Separator className="mx-4 w-auto! opacity-10" />
				</div>

				<div
					className={cn(
						"search-dialog-results flex max-h-[55vh] flex-col gap-2 overflow-y-auto p-2",
						!hasContent && "min-h-38",
					)}
				>
					{debouncedSearchTerm.length > 0 &&
						searchResults.data?.SearchHints &&
						searchResults.data.SearchHints.length > 0 && (
							<section>
								<h3 className="block px-4 py-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
									Results
								</h3>
								<div className="flex flex-col gap-1 px-2">
									{searchResults.data.SearchHints.map((item) => (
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
								</div>
							</section>
						)}

					{showSuggestions && (
						<section>
							<h3 className="block px-4 py-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
								Suggestions
							</h3>
							<div className="flex flex-col gap-1 px-2">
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
										itemId={item.Id ?? ""}
									/>
								))}
							</div>
						</section>
					)}

					{searchResults.isSuccess &&
						searchResults.data?.SearchHints?.length === 0 && (
							<Empty className="min-h-50">
								<EmptyHeader>
									<EmptyMedia variant="icon">
										<span className="material-symbols-rounded">search_off</span>
									</EmptyMedia>
									<EmptyTitle>
										No results found for "{debouncedSearchTerm}"
									</EmptyTitle>
								</EmptyHeader>
							</Empty>
						)}
				</div>

				<div className="mt-2 flex flex-row justify-end bg-linear-to-t from-black/20 to-transparent p-3">
					<Button
						variant="ghost"
						onClick={handleAdvancedSearch}
						className="rounded-lg px-4 text-muted-foreground hover:text-primary"
					>
						Advanced Search
						<span className="material-symbols-rounded text-xl" data-icon="inline-end">
							arrow_forward
						</span>
					</Button>
				</div>
			</DialogContent>
		</Dialog>
	);
};

export default Search;
