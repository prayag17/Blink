import {
	BaseItemKind,
	CollectionType,
	ItemSortBy,
} from "@jellyfin/sdk/lib/generated-client";
import type { TranslationKey } from "@/i18n";

export const AVAILABLE_VIEWS: Array<{
	titleKey: TranslationKey;
	value: BaseItemKind | "Artist";
	compatibleCollectionTypes: CollectionType[];
}> = [
	{
		titleKey: "library.view.movies",
		value: BaseItemKind.Movie,
		compatibleCollectionTypes: [CollectionType.Movies],
	},
	{
		titleKey: "library.view.shows",
		value: BaseItemKind.Series,
		compatibleCollectionTypes: [CollectionType.Tvshows],
	},
	{
		titleKey: "library.view.albums",
		value: BaseItemKind.MusicAlbum,
		compatibleCollectionTypes: [CollectionType.Music],
	},
	{
		titleKey: "library.view.collections",
		value: BaseItemKind.CollectionFolder,
		compatibleCollectionTypes: [CollectionType.Movies, CollectionType.Boxsets],
	},
	{
		titleKey: "library.view.books",
		value: BaseItemKind.Book,
		compatibleCollectionTypes: [CollectionType.Books],
	},
	{
		titleKey: "library.view.genres",
		compatibleCollectionTypes: [
			CollectionType.Movies,
			CollectionType.Tvshows,
			CollectionType.Music,
		],
		value: BaseItemKind.Genre,
	},
	{
		titleKey: "library.view.trailers",
		value: BaseItemKind.Trailer,
		compatibleCollectionTypes: [CollectionType.Movies],
	},
	{
		titleKey: "library.view.tvNetworks",
		value: BaseItemKind.Studio,
		compatibleCollectionTypes: [CollectionType.Tvshows],
	},
	{
		titleKey: "library.view.albumArtist",
		value: BaseItemKind.MusicArtist,
		compatibleCollectionTypes: [CollectionType.Music],
	},
	{
		titleKey: "library.view.artist",
		value: "Artist",
		compatibleCollectionTypes: [CollectionType.Music],
	},
	{
		titleKey: "library.view.playlist",
		value: BaseItemKind.Playlist,
		compatibleCollectionTypes: [CollectionType.Music, CollectionType.Playlists],
	},
	{
		titleKey: "library.view.songs",
		value: BaseItemKind.Audio,
		compatibleCollectionTypes: [CollectionType.Music],
	},
];

export const SORT_BY_OPTIONS: Array<{
	titleKey: TranslationKey;
	value: ItemSortBy | ItemSortBy[];
	compatibleCollectionTypes?: CollectionType[];
	compatibleViewTypes?: BaseItemKind[];
}> = [
	{
		titleKey: "library.sort.name",
		value: ItemSortBy.SortName,
		compatibleCollectionTypes: [
			CollectionType.Movies,
			CollectionType.Tvshows,
			CollectionType.Boxsets,
			CollectionType.Books,
		],
	},
	{
		titleKey: "library.sort.trackName",
		value: ItemSortBy.Name,
		compatibleViewTypes: [
			BaseItemKind.Audio,
			BaseItemKind.MusicAlbum,
			BaseItemKind.Playlist,
		],
	},
	{
		titleKey: "library.sort.album",
		value: ItemSortBy.Album,
		compatibleViewTypes: [BaseItemKind.Audio],
	},
	{
		titleKey: "library.sort.albumArtist",
		value: ItemSortBy.AlbumArtist,
		compatibleViewTypes: [BaseItemKind.Audio, BaseItemKind.MusicAlbum],
	},
	{
		titleKey: "library.sort.artist",
		value: ItemSortBy.Artist,
		compatibleViewTypes: [BaseItemKind.Audio],
	},
	{
		titleKey: "library.sort.dateAdded",
		value: ItemSortBy.DateCreated,
		compatibleViewTypes: [
			BaseItemKind.MusicAlbum,
			BaseItemKind.Audio,
			BaseItemKind.Playlist,
		],
		compatibleCollectionTypes: [
			CollectionType.Movies,
			CollectionType.Boxsets,
			CollectionType.Tvshows,
		],
	},
	{
		titleKey: "library.sort.datePlayed",
		value: ItemSortBy.DatePlayed,
		compatibleViewTypes: [BaseItemKind.Audio, BaseItemKind.Playlist],
		compatibleCollectionTypes: [
			CollectionType.Movies,
			CollectionType.Tvshows,
			CollectionType.Boxsets,
		],
	},
	{
		titleKey: "library.sort.playCount",
		value: ItemSortBy.PlayCount,
		compatibleViewTypes: [BaseItemKind.Audio, BaseItemKind.Playlist],
		compatibleCollectionTypes: [CollectionType.Movies, CollectionType.Boxsets],
	},
	{
		titleKey: "library.sort.releaseDate",
		value: ItemSortBy.PremiereDate,
		compatibleViewTypes: [
			BaseItemKind.MusicAlbum,
			BaseItemKind.Audio,
			BaseItemKind.Playlist,
		],
		compatibleCollectionTypes: [
			CollectionType.Movies,
			CollectionType.Tvshows,
			CollectionType.Boxsets,
		],
	},
	{
		titleKey: "library.sort.runtime",
		value: ItemSortBy.Runtime,
		compatibleViewTypes: [
			BaseItemKind.MusicAlbum,
			BaseItemKind.Audio,
			BaseItemKind.Playlist,
		],
		compatibleCollectionTypes: [CollectionType.Movies, CollectionType.Boxsets],
	},
	{
		titleKey: "library.sort.random",
		value: ItemSortBy.Random,
		compatibleViewTypes: [
			// BaseItemKind.MusicAlbum,
			// BaseItemKind.Audio,
			// BaseItemKind.Playlist,
		],
		compatibleCollectionTypes: [
			// CollectionType.Movies,
			// CollectionType.Tvshows,
			// CollectionType.Boxsets,
		],
	},
	{
		titleKey: "library.sort.communityRating",
		value: ItemSortBy.CommunityRating,
		compatibleViewTypes: [
			BaseItemKind.MusicAlbum,
			BaseItemKind.Audio,
			BaseItemKind.Playlist,
		],
		compatibleCollectionTypes: [
			CollectionType.Movies,
			CollectionType.Tvshows,
			CollectionType.Boxsets,
		],
	},
	{
		titleKey: "library.sort.criticsRating",
		value: ItemSortBy.CriticRating,
		compatibleViewTypes: [
			BaseItemKind.MusicAlbum,
			BaseItemKind.Audio,
			BaseItemKind.Playlist,
		],
		compatibleCollectionTypes: [CollectionType.Movies, CollectionType.Boxsets],
	},
	{
		titleKey: "library.sort.folder",
		value: [ItemSortBy.IsFolder, ItemSortBy.SortName],
		compatibleViewTypes: [BaseItemKind.Playlist],
	},
	{
		titleKey: "library.sort.parentalRating",
		value: ItemSortBy.OfficialRating,
		compatibleViewTypes: [BaseItemKind.Playlist],
		compatibleCollectionTypes: [
			CollectionType.Movies,
			CollectionType.Tvshows,
			CollectionType.Boxsets,
		],
	},
	{
		titleKey: "library.sort.releaseDate",
		value: [
			ItemSortBy.ProductionYear,
			ItemSortBy.PremiereDate,
			ItemSortBy.SortName,
		],
		compatibleViewTypes: [
			BaseItemKind.MusicAlbum,
			BaseItemKind.Audio,
			BaseItemKind.Playlist,
		],
	},
	{
		titleKey: "library.sort.dateEpisodeAdded",
		value: ItemSortBy.DateLastContentAdded,
		compatibleCollectionTypes: [CollectionType.Tvshows],
	},
];

export const getDefaultSortByForCollectionType = (
	collectionType: CollectionType,
): ItemSortBy => {
	const option = SORT_BY_OPTIONS.find((opt) =>
		opt.compatibleCollectionTypes?.includes(collectionType),
	);
	return Array.isArray(option?.value)
		? option.value[0]
		: option?.value || ItemSortBy.SortName;
};

export type FILTERS =
	| "isPlayed"
	| "isUnPlayed"
	| "isResumable"
	| "isFavorite"
	| "hasSubtitles"
	| "hasTrailer"
	| "hasSpecialFeature"
	| "hasThemeSong"
	| "hasThemeVideo"
	| "isSD"
	| "isHD"
	| "is4K"
	| "is3D";
