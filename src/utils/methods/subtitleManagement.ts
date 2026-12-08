import type { Api } from "@jellyfin/sdk";
import {
	type BaseItemDto,
	type CultureDto,
	type MediaStream,
	SubtitleApiAxiosParamCreator,
	type UserDto,
} from "@jellyfin/sdk/lib/generated-client";
import { getLocalizationApi } from "@jellyfin/sdk/lib/utils/api/localization-api";
import { getSubtitleApi } from "@jellyfin/sdk/lib/utils/api/subtitle-api";
import { queryOptions } from "@tanstack/react-query";
import { save } from "@tauri-apps/plugin-dialog";
import { download } from "@tauri-apps/plugin-upload";

/**
 * Subtitle management for an item: everything that talks to the server goes
 * through the Jellyfin SDK's SubtitleApi.
 */

/** Text formats the server can write a subtitle out as, keyed by stream codec. */
const CODEC_FORMATS: Record<string, string> = {
	subrip: "srt",
	srt: "srt",
	mov_text: "srt",
	text: "srt",
	ass: "ass",
	ssa: "ssa",
	webvtt: "vtt",
	vtt: "vtt",
	ttml: "ttml",
};

/** Bitmap subtitle codecs: these can't be converted to a text file. */
const IMAGE_CODECS = new Set([
	"pgssub",
	"pgs",
	"hdmv_pgs_subtitle",
	"sup",
	"dvdsub",
	"dvd_subtitle",
	"vobsub",
	"dvbsub",
	"dvb_subtitle",
	"xsub",
]);

/** File extensions accepted for upload. */
export const UPLOAD_EXTENSIONS = [
	"srt",
	"ass",
	"ssa",
	"vtt",
	"sub",
	"smi",
	"sami",
	"ttml",
];

export const isImageSubtitle = (stream: MediaStream) =>
	IMAGE_CODECS.has(stream.Codec?.toLowerCase() ?? "");

/** The text format a subtitle stream is saved as (unknown text codecs convert to SRT). */
export const getSubtitleFormat = (stream: MediaStream) =>
	CODEC_FORMATS[stream.Codec?.toLowerCase() ?? ""] ?? "srt";

export const canManageSubtitles = (user: UserDto | null | undefined) =>
	Boolean(
		user?.Policy?.IsAdministrator || user?.Policy?.EnableSubtitleManagement,
	);

/** The server only deletes subtitle files that sit next to the media, not embedded tracks. */
export const canDeleteSubtitle = (stream: MediaStream) =>
	Boolean(stream.IsExternal) && stream.Index != null;

/** Editing re-uploads the file's text, so it needs an external, text-based track. */
export const canEditSubtitle = (stream: MediaStream) =>
	canDeleteSubtitle(stream) && !isImageSubtitle(stream);

export const getMediaSourceId = (item: BaseItemDto) =>
	item.MediaSources?.[0]?.Id ?? item.Id ?? "";

export const getCulturesQueryOptions = (api: Api | undefined) =>
	queryOptions({
		queryKey: ["settings", "cultures"],
		queryFn: async () => {
			if (!api) return [];
			const result = await getLocalizationApi(api).getCultures();
			return result.data.filter((c) => c.ThreeLetterISOLanguageName);
		},
		staleTime: Number.POSITIVE_INFINITY,
	});

/** Finds a culture by any of its ISO codes, e.g. "en", "eng", "fre" or "fra". */
export const findCulture = (
	cultures: CultureDto[] | undefined,
	code: string | null | undefined,
) => {
	const needle = code?.toLowerCase();
	if (!needle) return undefined;
	return cultures?.find(
		(c) =>
			c.ThreeLetterISOLanguageName?.toLowerCase() === needle ||
			c.TwoLetterISOLanguageName?.toLowerCase() === needle ||
			c.ThreeLetterISOLanguageNames?.some((n) => n.toLowerCase() === needle),
	);
};

const arrayBufferToBase64 = (buffer: ArrayBuffer) => {
	const bytes = new Uint8Array(buffer);
	let binary = "";
	const chunk = 0x8000;
	for (let i = 0; i < bytes.length; i += chunk) {
		binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
	}
	return btoa(binary);
};

export type SubtitleMeta = {
	/** Three-letter ISO language code. */
	language: string;
	isForced: boolean;
	isHearingImpaired: boolean;
};

/** Reads hints such as `movie.en.forced.sdh.srt` from a file name. */
export const guessSubtitleMeta = (
	fileName: string,
	cultures: CultureDto[] | undefined,
): Partial<SubtitleMeta> => {
	const tokens = fileName.toLowerCase().split(".").slice(1, -1);
	const language = tokens
		.map((t) => findCulture(cultures, t)?.ThreeLetterISOLanguageName)
		.find(Boolean);
	return {
		language: language ?? undefined,
		isForced: tokens.includes("forced"),
		isHearingImpaired: tokens.some((t) => ["sdh", "cc", "hi"].includes(t)),
	};
};

export const getFileExtension = (fileName: string) =>
	fileName.split(".").pop()?.toLowerCase() ?? "";

export const uploadSubtitle = async (
	api: Api,
	itemId: string,
	meta: SubtitleMeta & { format: string; data: string },
) => {
	await getSubtitleApi(api).uploadSubtitle({
		itemId,
		uploadSubtitleDto: {
			Language: meta.language,
			Format: meta.format,
			IsForced: meta.isForced,
			IsHearingImpaired: meta.isHearingImpaired,
			Data: meta.data,
		},
	});
};

export const uploadSubtitleFile = async (
	api: Api,
	itemId: string,
	file: File,
	meta: SubtitleMeta,
) =>
	uploadSubtitle(api, itemId, {
		...meta,
		format: getFileExtension(file.name),
		data: arrayBufferToBase64(await file.arrayBuffer()),
	});

export const deleteSubtitle = async (
	api: Api,
	itemId: string,
	stream: MediaStream,
) => {
	if (stream.Index == null) throw new Error("Subtitle has no index");
	await getSubtitleApi(api).deleteSubtitle({ itemId, index: stream.Index });
};

/** The subtitle's contents, base64 encoded, in its own text format. */
const fetchSubtitleBase64 = async (
	api: Api,
	item: BaseItemDto,
	stream: MediaStream,
) => {
	if (!item.Id || stream.Index == null) throw new Error("Invalid subtitle");
	const result = await getSubtitleApi(api).getSubtitle(
		{
			routeItemId: item.Id,
			routeMediaSourceId: getMediaSourceId(item),
			routeIndex: stream.Index,
			routeFormat: getSubtitleFormat(stream),
		},
		{ responseType: "arraybuffer" },
	);
	return arrayBufferToBase64(result.data as unknown as ArrayBuffer);
};

/**
 * Changes an external subtitle's language and flags, which also renames its
 * file on the server. The server has no rename call, so the file is read,
 * deleted and uploaded again; if the upload fails the original is restored.
 */
export const editSubtitle = async (
	api: Api,
	item: BaseItemDto,
	stream: MediaStream,
	next: SubtitleMeta,
) => {
	if (!item.Id) throw new Error("Invalid item");
	const format = getSubtitleFormat(stream);
	const data = await fetchSubtitleBase64(api, item, stream);
	const original: SubtitleMeta = {
		language: stream.Language || "und",
		isForced: Boolean(stream.IsForced),
		isHearingImpaired: Boolean(stream.IsHearingImpaired),
	};
	// Delete first: the upload queues a library refresh, which can renumber the
	// tracks, so the old index is only reliable before it.
	await deleteSubtitle(api, item.Id, stream);
	try {
		await uploadSubtitle(api, item.Id, { ...next, format, data });
	} catch (error) {
		await uploadSubtitle(api, item.Id, { ...original, format, data }).catch(
			(restoreError) => {
				throw new Error(
					`Saving failed and the original subtitle could not be restored: ${restoreError}`,
				);
			},
		);
		throw error;
	}
};

const sanitizeFileName = (name: string) =>
	name.replace(/[<>:"/\\|?*]/g, "").trim() || "subtitle";

/**
 * Asks where to save a subtitle and downloads it there. Returns false when the
 * user cancels the save dialog.
 */
export const saveSubtitleToDisk = async (
	api: Api,
	item: BaseItemDto,
	stream: MediaStream,
) => {
	if (!item.Id || stream.Index == null) throw new Error("Invalid subtitle");
	const format = getSubtitleFormat(stream);
	const nameParts = [
		item.Name ?? "subtitle",
		stream.Language,
		stream.IsForced && "forced",
		stream.IsHearingImpaired && "sdh",
		format,
	].filter(Boolean);
	const path = await save({
		defaultPath: sanitizeFileName(nameParts.join(".")),
		filters: [{ name: "Subtitle", extensions: [format] }],
	});
	if (!path) return false;

	const request = await SubtitleApiAxiosParamCreator(
		api.configuration,
	).getSubtitle(item.Id, getMediaSourceId(item), stream.Index, format);
	await download(
		`${api.basePath}${request.url}`,
		path,
		undefined,
		new Map([["Authorization", api.authorizationHeader]]),
	);
	return true;
};

export const searchRemoteSubtitles = async (
	api: Api,
	itemId: string,
	language: string,
	isPerfectMatch: boolean,
) => {
	const result = await getSubtitleApi(api).searchRemoteSubtitles({
		itemId,
		language,
		isPerfectMatch,
	});
	return result.data;
};

export const downloadRemoteSubtitle = async (
	api: Api,
	itemId: string,
	subtitleId: string,
) => {
	await getSubtitleApi(api).downloadRemoteSubtitles({ itemId, subtitleId });
};
