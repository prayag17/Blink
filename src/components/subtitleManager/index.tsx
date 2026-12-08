import type {
	BaseItemDto,
	CultureDto,
	MediaStream,
	RemoteSubtitleInfo,
} from "@jellyfin/sdk/lib/generated-client";
import { MediaStreamType } from "@jellyfin/sdk/lib/generated-client";
import {
	Box,
	Button,
	Checkbox,
	Chip,
	CircularProgress,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	FormControlLabel,
	IconButton,
	MenuItem,
	Stack,
	Switch,
	Tab,
	Tabs,
	TextField,
	Tooltip,
	Typography,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { enqueueSnackbar } from "notistack";
import React, { type ReactNode, useRef, useState } from "react";
import {
	canDeleteSubtitle,
	canEditSubtitle,
	canManageSubtitles,
	deleteSubtitle,
	downloadRemoteSubtitle,
	editSubtitle,
	findCulture,
	getCulturesQueryOptions,
	getFileExtension,
	getSubtitleFormat,
	guessSubtitleMeta,
	isImageSubtitle,
	type SubtitleMeta,
	saveSubtitleToDisk,
	searchRemoteSubtitles,
	UPLOAD_EXTENSIONS,
	uploadSubtitleFile,
} from "@/utils/methods/subtitleManagement";
import { useApiInContext } from "@/utils/store/api";
import { useCentralStore } from "@/utils/store/central";

type TabId = "tracks" | "upload" | "search";

const Icon = ({ name, size }: { name: string; size?: string }) => (
	<span
		className="material-symbols-rounded"
		style={size ? { fontSize: size } : undefined}
	>
		{name}
	</span>
);

const describeError = (error: unknown) => {
	if (isAxiosError(error)) {
		const status = error.response?.status;
		if (status === 401 || status === 403)
			return "You don't have permission to manage subtitles on this server.";
		if (status === 404) return "The subtitle could not be found on the server.";
	}
	return error instanceof Error ? error.message : String(error);
};

const showError = (prefix: string) => (error: unknown) => {
	console.error(error);
	enqueueSnackbar(`${prefix}: ${describeError(error)}`, { variant: "error" });
};

const LanguageSelect = ({
	value,
	onChange,
	cultures,
	label = "Language",
}: {
	value: string;
	onChange: (code: string) => void;
	cultures: CultureDto[];
	label?: string;
}) => {
	const sorted = [...cultures].sort((a, b) =>
		(a.DisplayName ?? "").localeCompare(b.DisplayName ?? ""),
	);
	// Keep a value the culture list doesn't know (e.g. "und") selectable.
	const known = sorted.some((c) => c.ThreeLetterISOLanguageName === value);
	return (
		<TextField
			select
			fullWidth
			size="small"
			label={label}
			value={value}
			onChange={(e) => onChange(e.target.value)}
			slotProps={{
				select: {
					MenuProps: { slotProps: { paper: { sx: { maxHeight: 360 } } } },
				},
			}}
		>
			{!known && value && <MenuItem value={value}>{value}</MenuItem>}
			{sorted.map((c) => (
				<MenuItem
					key={c.ThreeLetterISOLanguageName}
					value={c.ThreeLetterISOLanguageName ?? ""}
				>
					{c.DisplayName}
				</MenuItem>
			))}
		</TextField>
	);
};

const FlagFields = ({
	meta,
	onChange,
}: {
	meta: SubtitleMeta;
	onChange: (patch: Partial<SubtitleMeta>) => void;
}) => (
	<Stack direction="row" spacing={2}>
		<FormControlLabel
			control={
				<Checkbox
					size="small"
					checked={meta.isForced}
					onChange={(e) => onChange({ isForced: e.target.checked })}
				/>
			}
			label="Forced"
		/>
		<FormControlLabel
			control={
				<Checkbox
					size="small"
					checked={meta.isHearingImpaired}
					onChange={(e) => onChange({ isHearingImpaired: e.target.checked })}
				/>
			}
			label="Hearing impaired (SDH)"
		/>
	</Stack>
);

const FormatBadge = ({ label }: { label: string }) => (
	<Box
		sx={{
			flexShrink: 0,
			width: "3.25rem",
			height: "2.25rem",
			display: "grid",
			placeItems: "center",
			borderRadius: "8px",
			background: "rgb(255 255 255 / 0.08)",
			fontSize: "0.7rem",
			fontWeight: 700,
			letterSpacing: "0.06em",
			textTransform: "uppercase",
			color: "text.secondary",
		}}
	>
		{label}
	</Box>
);

const Row = ({
	badge,
	title,
	meta,
	actions,
	children,
}: {
	badge: ReactNode;
	title: ReactNode;
	meta?: ReactNode;
	actions?: ReactNode;
	children?: ReactNode;
}) => (
	<Box
		sx={{
			p: 1.5,
			borderRadius: "12px",
			background: "rgb(255 255 255 / 0.035)",
			border: "1px solid rgb(255 255 255 / 0.06)",
		}}
	>
		<Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
			{badge}
			<Box sx={{ flexGrow: 1, minWidth: 0 }}>
				<Typography noWrap sx={{ fontWeight: 600 }}>
					{title}
				</Typography>
				{meta && (
					<Stack
						direction="row"
						sx={{ mt: 0.5, gap: 0.5, flexWrap: "wrap", alignItems: "center" }}
					>
						{meta}
					</Stack>
				)}
			</Box>
			{actions && (
				<Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
					{actions}
				</Stack>
			)}
		</Stack>
		{children}
	</Box>
);

const Tag = ({ label, color }: { label: string; color?: "primary" }) => (
	<Chip
		size="small"
		variant="outlined"
		color={color}
		label={label}
		sx={{ height: 20, fontSize: "0.7rem" }}
	/>
);

const EmptyState = ({
	icon,
	children,
}: {
	icon: string;
	children: ReactNode;
}) => (
	<Stack
		spacing={1}
		sx={{
			alignItems: "center",
			textAlign: "center",
			py: 5,
			color: "text.secondary",
		}}
	>
		<Icon name={icon} size="2.5rem" />
		{children}
	</Stack>
);

type ManagerProps = {
	item: BaseItemDto;
	/** Re-fetches the item so the track list catches up with the server. */
	refreshItem: (afterLibraryScan?: boolean) => void;
	cultures: CultureDto[];
	defaultLanguage: string;
	canManage: boolean;
	onGoTo: (tab: TabId) => void;
};

const TracksTab = ({
	item,
	refreshItem,
	cultures,
	canManage,
	onGoTo,
}: ManagerProps) => {
	const api = useApiInContext((s) => s.api);
	const [editing, setEditing] = useState<{
		index: number;
		meta: SubtitleMeta;
	}>();
	const [confirmDelete, setConfirmDelete] = useState<number>();

	const tracks = (item.MediaStreams ?? []).filter(
		(s) => s.Type === MediaStreamType.Subtitle,
	);

	const saveToDisk = useMutation({
		mutationFn: async (stream: MediaStream) => {
			if (!api) throw new Error("Not connected to a server");
			return saveSubtitleToDisk(api, item, stream);
		},
		onSuccess: (saved) => {
			if (saved) enqueueSnackbar("Subtitle saved.", { variant: "success" });
		},
		onError: showError("Couldn't save the subtitle"),
	});

	const remove = useMutation({
		mutationFn: async (stream: MediaStream) => {
			if (!api || !item.Id) throw new Error("Not connected to a server");
			await deleteSubtitle(api, item.Id, stream);
		},
		onSuccess: () => {
			setConfirmDelete(undefined);
			enqueueSnackbar("Subtitle deleted.", { variant: "success" });
		},
		onError: showError("Couldn't delete the subtitle"),
		onSettled: () => refreshItem(),
	});

	const edit = useMutation({
		mutationFn: async (args: { stream: MediaStream; meta: SubtitleMeta }) => {
			if (!api) throw new Error("Not connected to a server");
			await editSubtitle(api, item, args.stream, args.meta);
		},
		onSuccess: () => {
			setEditing(undefined);
			enqueueSnackbar("Subtitle updated.", { variant: "success" });
		},
		onError: showError("Couldn't update the subtitle"),
		onSettled: () => refreshItem(true),
	});

	const busy = remove.isPending || edit.isPending;

	if (tracks.length === 0) {
		return (
			<EmptyState icon="subtitles_off">
				<Typography>This item has no subtitles yet.</Typography>
				{canManage && (
					<Stack direction="row" spacing={1} sx={{ pt: 1 }}>
						<Button
							variant="outlined"
							color="inherit"
							startIcon={<Icon name="upload" />}
							onClick={() => onGoTo("upload")}
						>
							Upload
						</Button>
						<Button
							variant="outlined"
							color="inherit"
							startIcon={<Icon name="travel_explore" />}
							onClick={() => onGoTo("search")}
						>
							Search online
						</Button>
					</Stack>
				)}
			</EmptyState>
		);
	}

	return (
		<Stack spacing={1}>
			{tracks.map((stream) => {
				const index = stream.Index ?? -1;
				const isEditing = editing?.index === index;
				const isConfirming = confirmDelete === index;
				const language =
					findCulture(cultures, stream.Language)?.DisplayName ??
					stream.LocalizedLanguage ??
					stream.Language;
				const image = isImageSubtitle(stream);

				const actions = isConfirming ? (
					<>
						<Button
							size="small"
							color="inherit"
							disabled={remove.isPending}
							onClick={() => setConfirmDelete(undefined)}
						>
							Cancel
						</Button>
						<Button
							size="small"
							color="error"
							variant="contained"
							loading={remove.isPending}
							onClick={() => remove.mutate(stream)}
						>
							Delete
						</Button>
					</>
				) : (
					<>
						<Tooltip
							title={
								image
									? "Image-based subtitles can't be saved as a file"
									: "Save to this computer"
							}
						>
							<span>
								<IconButton
									aria-label="Save subtitle to this computer"
									disabled={image || saveToDisk.isPending}
									onClick={() => saveToDisk.mutate(stream)}
								>
									<Icon name="download" />
								</IconButton>
							</span>
						</Tooltip>
						{canManage && canEditSubtitle(stream) && (
							<Tooltip title="Edit language and flags (renames the file on the server)">
								<span>
									<IconButton
										aria-label="Edit subtitle"
										disabled={busy}
										onClick={() =>
											setEditing(
												isEditing
													? undefined
													: {
															index,
															meta: {
																language: stream.Language || "und",
																isForced: Boolean(stream.IsForced),
																isHearingImpaired: Boolean(
																	stream.IsHearingImpaired,
																),
															},
														},
											)
										}
									>
										<Icon name="edit" />
									</IconButton>
								</span>
							</Tooltip>
						)}
						{canManage && canDeleteSubtitle(stream) && (
							<Tooltip title="Delete">
								<span>
									<IconButton
										aria-label="Delete subtitle"
										disabled={busy}
										onClick={() => {
											setEditing(undefined);
											setConfirmDelete(index);
										}}
									>
										<Icon name="delete" />
									</IconButton>
								</span>
							</Tooltip>
						)}
					</>
				);

				const original = {
					language: stream.Language || "und",
					isForced: Boolean(stream.IsForced),
					isHearingImpaired: Boolean(stream.IsHearingImpaired),
				};
				const unchanged =
					!editing ||
					(editing.meta.language === original.language &&
						editing.meta.isForced === original.isForced &&
						editing.meta.isHearingImpaired === original.isHearingImpaired);

				return (
					<Row
						key={index}
						badge={<FormatBadge label={getSubtitleFormat(stream)} />}
						title={stream.DisplayTitle ?? stream.Title ?? `Track ${index}`}
						meta={
							<>
								{language && <Tag label={language} />}
								<Tag label={stream.IsExternal ? "External" : "Embedded"} />
								{stream.IsDefault && <Tag label="Default" color="primary" />}
								{stream.IsForced && <Tag label="Forced" />}
								{stream.IsHearingImpaired && <Tag label="SDH" />}
							</>
						}
						actions={actions}
					>
						{isEditing && editing && (
							<Stack spacing={1.5} sx={{ mt: 2 }}>
								<LanguageSelect
									value={editing.meta.language}
									cultures={cultures}
									onChange={(language) =>
										setEditing({
											...editing,
											meta: { ...editing.meta, language },
										})
									}
								/>
								<FlagFields
									meta={editing.meta}
									onChange={(patch) =>
										setEditing({
											...editing,
											meta: { ...editing.meta, ...patch },
										})
									}
								/>
								<Stack
									direction="row"
									spacing={1}
									sx={{ justifyContent: "flex-end" }}
								>
									<Button
										color="inherit"
										disabled={edit.isPending}
										onClick={() => setEditing(undefined)}
									>
										Cancel
									</Button>
									<Button
										variant="contained"
										disabled={unchanged}
										loading={edit.isPending}
										onClick={() => edit.mutate({ stream, meta: editing.meta })}
									>
										Save
									</Button>
								</Stack>
							</Stack>
						)}
					</Row>
				);
			})}
			{!canManage && (
				<Typography variant="body2" sx={{ color: "text.secondary", pt: 1 }}>
					Ask an administrator for subtitle management permission to add, edit
					or delete subtitles.
				</Typography>
			)}
		</Stack>
	);
};

const UploadTab = ({
	item,
	refreshItem,
	cultures,
	defaultLanguage,
	onGoTo,
}: ManagerProps) => {
	const api = useApiInContext((s) => s.api);
	const inputRef = useRef<HTMLInputElement>(null);
	const [file, setFile] = useState<File>();
	const [dragging, setDragging] = useState(false);
	const [meta, setMeta] = useState<SubtitleMeta>({
		language: defaultLanguage,
		isForced: false,
		isHearingImpaired: false,
	});

	const pickFile = (picked: File | undefined) => {
		if (!picked) return;
		if (!UPLOAD_EXTENSIONS.includes(getFileExtension(picked.name))) {
			enqueueSnackbar(
				`Unsupported file type. Use one of: ${UPLOAD_EXTENSIONS.join(", ")}.`,
				{ variant: "error" },
			);
			return;
		}
		const guess = guessSubtitleMeta(picked.name, cultures);
		setFile(picked);
		setMeta((prev) => ({
			language: guess.language ?? prev.language,
			isForced: guess.isForced ?? false,
			isHearingImpaired: guess.isHearingImpaired ?? false,
		}));
	};

	const upload = useMutation({
		mutationFn: async () => {
			if (!api || !item.Id || !file) throw new Error("Choose a file first");
			await uploadSubtitleFile(api, item.Id, file, meta);
		},
		onSuccess: () => {
			setFile(undefined);
			enqueueSnackbar("Subtitle uploaded. It can take a moment to appear.", {
				variant: "success",
			});
			refreshItem(true);
			onGoTo("tracks");
		},
		onError: showError("Couldn't upload the subtitle"),
	});

	return (
		<Stack spacing={2}>
			<Box
				role="button"
				tabIndex={0}
				onClick={() => inputRef.current?.click()}
				onKeyDown={(e) => {
					if (e.key === "Enter" || e.key === " ") {
						e.preventDefault();
						inputRef.current?.click();
					}
				}}
				onDragOver={(e) => {
					e.preventDefault();
					setDragging(true);
				}}
				onDragLeave={() => setDragging(false)}
				onDrop={(e) => {
					e.preventDefault();
					setDragging(false);
					pickFile(e.dataTransfer.files[0]);
				}}
				sx={{
					cursor: "pointer",
					borderRadius: "12px",
					border: "1.5px dashed",
					borderColor: dragging ? "primary.main" : "rgb(255 255 255 / 0.2)",
					background: dragging ? "rgb(255 255 255 / 0.06)" : "transparent",
					transition: "border-color 150ms, background 150ms",
					py: 4,
					px: 2,
					textAlign: "center",
					"&:focus-visible": {
						outline: "2px solid",
						outlineColor: "primary.main",
					},
				}}
			>
				<Stack spacing={1} sx={{ alignItems: "center" }}>
					<Icon name={file ? "description" : "upload_file"} size="2rem" />
					<Typography sx={{ fontWeight: 600, wordBreak: "break-all" }}>
						{file ? file.name : "Choose a subtitle file or drop it here"}
					</Typography>
					<Typography variant="body2" sx={{ color: "text.secondary" }}>
						{file
							? "Click to choose a different file"
							: UPLOAD_EXTENSIONS.map((e) => `.${e}`).join("  ")}
					</Typography>
				</Stack>
				<input
					ref={inputRef}
					type="file"
					hidden
					accept={UPLOAD_EXTENSIONS.map((e) => `.${e}`).join(",")}
					onChange={(e) => {
						pickFile(e.target.files?.[0]);
						e.target.value = "";
					}}
				/>
			</Box>
			<LanguageSelect
				value={meta.language}
				cultures={cultures}
				onChange={(language) => setMeta((m) => ({ ...m, language }))}
			/>
			<FlagFields
				meta={meta}
				onChange={(patch) => setMeta((m) => ({ ...m, ...patch }))}
			/>
			<Stack direction="row" sx={{ justifyContent: "flex-end" }}>
				<Button
					variant="contained"
					startIcon={<Icon name="upload" />}
					disabled={!file}
					loading={upload.isPending}
					onClick={() => upload.mutate()}
				>
					Upload
				</Button>
			</Stack>
		</Stack>
	);
};

const remoteMeta = (result: RemoteSubtitleInfo) =>
	[
		result.ProviderName,
		result.Format?.toUpperCase(),
		result.DownloadCount != null &&
			`${result.DownloadCount.toLocaleString()} downloads`,
		result.CommunityRating != null &&
			result.CommunityRating > 0 &&
			`★ ${result.CommunityRating.toFixed(1)}`,
		result.DateCreated && new Date(result.DateCreated).toLocaleDateString(),
	]
		.filter(Boolean)
		.join(" · ");

const SearchTab = ({
	item,
	refreshItem,
	cultures,
	defaultLanguage,
}: ManagerProps) => {
	const api = useApiInContext((s) => s.api);
	const [language, setLanguage] = useState(defaultLanguage);
	const [perfectMatch, setPerfectMatch] = useState(false);
	const [submitted, setSubmitted] = useState<{
		language: string;
		perfectMatch: boolean;
	}>();
	const [added, setAdded] = useState<Set<string>>(() => new Set());

	const results = useQuery({
		queryKey: [
			"remoteSubtitles",
			item.Id,
			submitted?.language,
			submitted?.perfectMatch,
		],
		queryFn: async () => {
			if (!api || !item.Id || !submitted) return [];
			return searchRemoteSubtitles(
				api,
				item.Id,
				submitted.language,
				submitted.perfectMatch,
			);
		},
		enabled: Boolean(submitted),
		staleTime: 5 * 60 * 1000,
		retry: false,
	});

	const download = useMutation({
		mutationFn: async (subtitleId: string) => {
			if (!api || !item.Id) throw new Error("Not connected to a server");
			await downloadRemoteSubtitle(api, item.Id, subtitleId);
			return subtitleId;
		},
		onSuccess: (subtitleId) => {
			setAdded((prev) => new Set(prev).add(subtitleId));
			enqueueSnackbar("Subtitle added. It can take a moment to appear.", {
				variant: "success",
			});
			refreshItem(true);
		},
		onError: showError("Couldn't download the subtitle"),
	});

	const languageName =
		findCulture(cultures, submitted?.language)?.DisplayName ??
		submitted?.language;

	return (
		<Stack spacing={2}>
			<Stack
				component="form"
				direction={{ xs: "column", sm: "row" }}
				spacing={1.5}
				sx={{ alignItems: { sm: "center" } }}
				onSubmit={(e) => {
					e.preventDefault();
					setSubmitted({ language, perfectMatch });
				}}
			>
				<Box sx={{ flexGrow: 1 }}>
					<LanguageSelect
						value={language}
						cultures={cultures}
						onChange={setLanguage}
					/>
				</Box>
				<Tooltip title="Only show subtitles that match this exact release">
					<FormControlLabel
						sx={{ flexShrink: 0, mr: 0 }}
						control={
							<Switch
								size="small"
								checked={perfectMatch}
								onChange={(e) => setPerfectMatch(e.target.checked)}
							/>
						}
						label="Exact match"
					/>
				</Tooltip>
				<Button
					type="submit"
					variant="contained"
					startIcon={<Icon name="search" />}
					loading={results.isFetching}
					sx={{ flexShrink: 0 }}
				>
					Search
				</Button>
			</Stack>

			{!submitted ? (
				<EmptyState icon="travel_explore">
					<Typography>
						Search your server's subtitle providers for this item.
					</Typography>
				</EmptyState>
			) : results.isLoading ? (
				<Stack sx={{ alignItems: "center", py: 5 }}>
					<CircularProgress size={28} />
				</Stack>
			) : results.isError ? (
				<EmptyState icon="error">
					<Typography>{describeError(results.error)}</Typography>
					<Button color="inherit" onClick={() => results.refetch()}>
						Try again
					</Button>
				</EmptyState>
			) : results.data?.length ? (
				<Stack spacing={1}>
					{results.data.map((result) => {
						const id = result.Id ?? "";
						const isAdded = added.has(id);
						return (
							<Row
								key={id}
								badge={<FormatBadge label={result.Format ?? "sub"} />}
								title={result.Name ?? "Untitled"}
								meta={
									<>
										<Typography
											variant="caption"
											sx={{ color: "text.secondary", mr: 0.5 }}
										>
											{remoteMeta(result)}
										</Typography>
										{result.IsHashMatch && (
											<Tag label="Exact match" color="primary" />
										)}
										{result.Forced && <Tag label="Forced" />}
										{result.HearingImpaired && <Tag label="SDH" />}
										{(result.AiTranslated || result.MachineTranslated) && (
											<Tag label="Machine translated" />
										)}
									</>
								}
								actions={
									<Button
										size="small"
										variant={isAdded ? "text" : "outlined"}
										color="inherit"
										disabled={!id || isAdded}
										loading={download.isPending && download.variables === id}
										startIcon={<Icon name={isAdded ? "check" : "download"} />}
										onClick={() => download.mutate(id)}
									>
										{isAdded ? "Added" : "Download"}
									</Button>
								}
							/>
						);
					})}
				</Stack>
			) : (
				<EmptyState icon="search_off">
					<Typography>No {languageName} subtitles found.</Typography>
					<Typography variant="body2">
						Searching needs a subtitle provider plugin, such as Open Subtitles,
						installed and set up on your server.
					</Typography>
				</EmptyState>
			)}
		</Stack>
	);
};

/**
 * "Manage subtitles" button for a video item, opening a dialog to save, edit,
 * delete, upload and search for its subtitles.
 */
const SubtitleManager = ({ item }: { item: BaseItemDto }) => {
	const api = useApiInContext((s) => s.api);
	const user = useCentralStore((s) => s.currentUser);
	const queryClient = useQueryClient();
	const [open, setOpen] = useState(false);
	const [tab, setTab] = useState<TabId>("tracks");
	const canManage = canManageSubtitles(user);

	const cultures = useQuery({
		...getCulturesQueryOptions(api),
		enabled: open,
	});

	if (item.MediaType !== "Video" || !item.MediaSources?.length) return null;

	const subtitleCount = (item.MediaStreams ?? []).filter(
		(s) => s.Type === MediaStreamType.Subtitle,
	).length;

	const refreshItem = (afterLibraryScan = false) => {
		const refetch = () =>
			queryClient.invalidateQueries({
				queryKey: ["item", item.Id ?? ""],
				exact: true,
			});
		refetch();
		// Uploads and downloads queue a library refresh on the server, so the new
		// track shows up a little later.
		if (afterLibraryScan) {
			setTimeout(refetch, 2500);
			setTimeout(refetch, 7000);
		}
	};

	const managerProps: ManagerProps = {
		item,
		refreshItem,
		cultures: cultures.data ?? [],
		defaultLanguage: user?.Configuration?.SubtitleLanguagePreference || "eng",
		canManage,
		onGoTo: setTab,
	};

	return (
		<>
			<Button
				fullWidth
				color="inherit"
				variant="outlined"
				startIcon={<Icon name="subtitles" />}
				onClick={() => setOpen(true)}
				sx={{
					mt: "1em",
					justifyContent: "flex-start",
					borderColor: "rgb(255 255 255 / 0.15)",
					textTransform: "none",
				}}
			>
				Manage subtitles
				<Box component="span" sx={{ ml: "auto", color: "text.secondary" }}>
					{subtitleCount}
				</Box>
			</Button>
			<Dialog
				open={open}
				onClose={() => setOpen(false)}
				fullWidth
				maxWidth="sm"
				slotProps={{ paper: { className: "glass-dialog-paper" } }}
			>
				<DialogTitle sx={{ pb: 0 }}>
					Subtitles
					<Typography
						variant="body2"
						noWrap
						sx={{ color: "text.secondary", mt: 0.25 }}
					>
						{item.Name}
					</Typography>
				</DialogTitle>
				<Tabs
					value={canManage ? tab : "tracks"}
					onChange={(_, value: TabId) => setTab(value)}
					sx={{ px: 3, borderBottom: "1px solid rgb(255 255 255 / 0.1)" }}
				>
					<Tab value="tracks" label={`Tracks (${subtitleCount})`} />
					{canManage && <Tab value="upload" label="Upload" />}
					{canManage && <Tab value="search" label="Search online" />}
				</Tabs>
				<DialogContent sx={{ minHeight: "20rem", pt: "1.25rem !important" }}>
					{cultures.isLoading ? (
						<Stack sx={{ alignItems: "center", py: 5 }}>
							<CircularProgress size={28} />
						</Stack>
					) : !canManage || tab === "tracks" ? (
						<TracksTab {...managerProps} />
					) : tab === "upload" ? (
						<UploadTab {...managerProps} />
					) : (
						<SearchTab {...managerProps} />
					)}
				</DialogContent>
				<DialogActions>
					<Button color="inherit" onClick={() => setOpen(false)}>
						Close
					</Button>
				</DialogActions>
			</Dialog>
		</>
	);
};

export default SubtitleManager;
