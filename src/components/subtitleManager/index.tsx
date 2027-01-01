import type {
	BaseItemDto,
	CultureDto,
	MediaStream,
	RemoteSubtitleInfo,
} from "@jellyfin/sdk/lib/generated-client";
import { MediaStreamType } from "@jellyfin/sdk/lib/generated-client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import React, { type ReactNode, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import { Field, FieldLabel } from "@/components/ui/field";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { t, useTranslation } from "@/i18n";
import { cn } from "@/lib/utils";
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

const Icon = ({
	name,
	size,
	className,
	...props
}: { name: string; size?: string } & React.HTMLAttributes<HTMLSpanElement>) => (
	<span
		className={cn("material-symbols-rounded", className)}
		style={size ? { fontSize: size } : undefined}
		{...props}
	>
		{name}
	</span>
);

/** Shows a spinner in place of the leading icon while busy. */
const ButtonIcon = ({ name, busy }: { name: string; busy?: boolean }) =>
	busy ? (
		<Spinner data-icon="inline-start" />
	) : (
		<Icon name={name} data-icon="inline-start" />
	);

const describeError = (error: unknown) => {
	if (isAxiosError(error)) {
		const status = error.response?.status;
		if (status === 401 || status === 403)
			return t("subtitleManager.error.noPermission");
		if (status === 404) return t("subtitleManager.error.notFound");
	}
	return error instanceof Error ? error.message : String(error);
};

const showError = (prefix: string) => (error: unknown) => {
	console.error(error);
	toast.error(`${prefix}: ${describeError(error)}`);
};

const LanguageSelect = ({
	value,
	onChange,
	cultures,
	label,
}: {
	value: string;
	onChange: (code: string) => void;
	cultures: CultureDto[];
	label?: string;
}) => {
	const { t } = useTranslation();
	const resolvedLabel = label ?? t("subtitleManager.language");
	const sorted = [...cultures].sort((a, b) =>
		(a.DisplayName ?? "").localeCompare(b.DisplayName ?? ""),
	);
	// Keep a value the culture list doesn't know (e.g. "und") selectable.
	const known = sorted.some((c) => c.ThreeLetterISOLanguageName === value);
	const id = useId();
	return (
		<Field>
			<FieldLabel htmlFor={id}>{resolvedLabel}</FieldLabel>
			<Select value={value} onValueChange={onChange}>
				<SelectTrigger id={id} className="w-full">
					<SelectValue />
				</SelectTrigger>
				<SelectContent position="popper" className="max-h-90">
					<SelectGroup>
						{!known && value && <SelectItem value={value}>{value}</SelectItem>}
						{sorted
							.filter((c) => c.ThreeLetterISOLanguageName)
							.map((c) => (
								<SelectItem
									key={c.ThreeLetterISOLanguageName}
									value={c.ThreeLetterISOLanguageName ?? ""}
								>
									{c.DisplayName}
								</SelectItem>
							))}
					</SelectGroup>
				</SelectContent>
			</Select>
		</Field>
	);
};

const FlagFields = ({
	meta,
	onChange,
}: {
	meta: SubtitleMeta;
	onChange: (patch: Partial<SubtitleMeta>) => void;
}) => {
	const { t } = useTranslation();
	const id = useId();
	return (
		<div className="flex flex-wrap gap-6">
			<Field orientation="horizontal" className="w-auto">
				<Checkbox
					id={`${id}-forced`}
					checked={meta.isForced}
					onCheckedChange={(checked) =>
						onChange({ isForced: checked === true })
					}
				/>
				<FieldLabel htmlFor={`${id}-forced`}>
					{t("subtitleManager.forced")}
				</FieldLabel>
			</Field>
			<Field orientation="horizontal" className="w-auto">
				<Checkbox
					id={`${id}-sdh`}
					checked={meta.isHearingImpaired}
					onCheckedChange={(checked) =>
						onChange({ isHearingImpaired: checked === true })
					}
				/>
				<FieldLabel htmlFor={`${id}-sdh`}>
					{t("subtitleManager.sdh")}
				</FieldLabel>
			</Field>
		</div>
	);
};

const FormatBadge = ({ label }: { label: string }) => (
	<div className="grid h-9 w-13 shrink-0 place-items-center rounded-lg bg-white/8 text-[0.7rem] font-bold tracking-[0.06em] text-muted-foreground uppercase">
		{label}
	</div>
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
	<div className="rounded-xl border border-white/6 bg-white/[0.035] p-3">
		<div className="flex items-center gap-3">
			{badge}
			<div className="min-w-0 flex-1">
				<p className="truncate font-semibold">{title}</p>
				{meta && (
					<div className="mt-1 flex flex-wrap items-center gap-1">{meta}</div>
				)}
			</div>
			{actions && (
				<div className="flex shrink-0 items-center gap-1">{actions}</div>
			)}
		</div>
		{children}
	</div>
);

const Tag = ({ label, color }: { label: string; color?: "primary" }) => (
	<Badge
		variant="outline"
		className={cn(
			"h-5 text-[0.7rem]",
			color === "primary" && "border-primary text-primary",
		)}
	>
		{label}
	</Badge>
);

const EmptyState = ({
	icon,
	title,
	description,
	children,
}: {
	icon: string;
	title: ReactNode;
	description?: ReactNode;
	children?: ReactNode;
}) => (
	<Empty className="py-10">
		<EmptyHeader>
			<EmptyMedia variant="icon">
				<Icon name={icon} className="text-2xl" />
			</EmptyMedia>
			<EmptyTitle>{title}</EmptyTitle>
			{description && <EmptyDescription>{description}</EmptyDescription>}
		</EmptyHeader>
		{children && <EmptyContent>{children}</EmptyContent>}
	</Empty>
);

/** Icon button with a tooltip that still shows when the button is disabled. */
const TipIconButton = ({
	tip,
	icon,
	label,
	disabled,
	onClick,
}: {
	tip: string;
	icon: string;
	label: string;
	disabled?: boolean;
	onClick: () => void;
}) => (
	<Tooltip>
		<TooltipTrigger asChild>
			<span className="inline-flex">
				<Button
					variant="ghost"
					size="icon-round"
					aria-label={label}
					disabled={disabled}
					onClick={onClick}
				>
					<Icon name={icon} />
				</Button>
			</span>
		</TooltipTrigger>
		<TooltipContent>{tip}</TooltipContent>
	</Tooltip>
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
	const { t } = useTranslation();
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
			if (saved) toast.success("Subtitle saved.");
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
			toast.success("Subtitle deleted.");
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
			toast.success("Subtitle updated.");
		},
		onError: showError("Couldn't update the subtitle"),
		onSettled: () => refreshItem(true),
	});

	const busy = remove.isPending || edit.isPending;

	if (tracks.length === 0) {
		return (
			<EmptyState
				icon="subtitles_off"
				title={t("subtitleManager.noSubtitlesYet")}
			>
				{canManage && (
					<div className="flex gap-2">
						<Button variant="outline" onClick={() => onGoTo("upload")}>
							<Icon name="upload" data-icon="inline-start" />
							Upload
						</Button>
						<Button variant="outline" onClick={() => onGoTo("search")}>
							<Icon name="travel_explore" data-icon="inline-start" />
							Search online
						</Button>
					</div>
				)}
			</EmptyState>
		);
	}

	return (
		<div className="flex flex-col gap-2">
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
							size="sm"
							variant="ghost"
							disabled={remove.isPending}
							onClick={() => setConfirmDelete(undefined)}
						>
							Cancel
						</Button>
						<Button
							size="sm"
							variant="destructive"
							disabled={remove.isPending}
							onClick={() => remove.mutate(stream)}
						>
							{remove.isPending && <Spinner data-icon="inline-start" />}
							Delete
						</Button>
					</>
				) : (
					<>
						<TipIconButton
							tip={
								image
									? "Image-based subtitles can't be saved as a file"
									: "Save to this computer"
							}
							icon="download"
							label={t("subtitleManager.saveToComputer")}
							disabled={image || saveToDisk.isPending}
							onClick={() => saveToDisk.mutate(stream)}
						/>
						{canManage && canEditSubtitle(stream) && (
							<TipIconButton
								tip="Edit language and flags (renames the file on the server)"
								icon="edit"
								label={t("subtitleManager.edit")}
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
							/>
						)}
						{canManage && canDeleteSubtitle(stream) && (
							<TipIconButton
								tip="Delete"
								icon="delete"
								label={t("subtitleManager.delete")}
								disabled={busy}
								onClick={() => {
									setEditing(undefined);
									setConfirmDelete(index);
								}}
							/>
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
						title={
							stream.DisplayTitle ??
							stream.Title ??
							t("subtitleManager.track", { index })
						}
						meta={
							<>
								{language && <Tag label={language} />}
								<Tag
									label={
										stream.IsExternal
											? t("subtitleManager.external")
											: t("subtitleManager.embedded")
									}
								/>
								{stream.IsDefault && (
									<Tag label={t("subtitleManager.default")} color="primary" />
								)}
								{stream.IsForced && <Tag label={t("subtitleManager.forced")} />}
								{stream.IsHearingImpaired && (
									<Tag label={t("subtitleManager.sdhTag")} />
								)}
							</>
						}
						actions={actions}
					>
						{isEditing && editing && (
							<div className="mt-4 flex flex-col gap-3">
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
								<div className="flex justify-end gap-2">
									<Button
										variant="ghost"
										disabled={edit.isPending}
										onClick={() => setEditing(undefined)}
									>
										Cancel
									</Button>
									<Button
										disabled={unchanged || edit.isPending}
										onClick={() => edit.mutate({ stream, meta: editing.meta })}
									>
										{edit.isPending && <Spinner data-icon="inline-start" />}
										Save
									</Button>
								</div>
							</div>
						)}
					</Row>
				);
			})}
			{!canManage && (
				<p className="pt-2 text-sm text-muted-foreground">
					Ask an administrator for subtitle management permission to add, edit
					or delete subtitles.
				</p>
			)}
		</div>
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
			toast.error(
				`Unsupported file type. Use one of: ${UPLOAD_EXTENSIONS.join(", ")}.`,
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
			toast.success("Subtitle uploaded. It can take a moment to appear.");
			refreshItem(true);
			onGoTo("tracks");
		},
		onError: showError("Couldn't upload the subtitle"),
	});

	return (
		<div className="flex flex-col gap-4">
			<button
				type="button"
				onClick={() => inputRef.current?.click()}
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
				className={cn(
					"flex cursor-pointer flex-col items-center gap-2 rounded-xl border-[1.5px] border-dashed px-4 py-8 text-center transition-[border-color,background-color] duration-150 outline-none focus-visible:outline-2 focus-visible:outline-primary",
					dragging
						? "border-primary bg-white/6"
						: "border-white/20 bg-transparent",
				)}
			>
				<Icon name={file ? "description" : "upload_file"} size="2rem" />
				<span className="font-semibold break-all">
					{file ? file.name : "Choose a subtitle file or drop it here"}
				</span>
				<span className="text-sm text-muted-foreground">
					{file
						? "Click to choose a different file"
						: UPLOAD_EXTENSIONS.map((e) => `.${e}`).join("  ")}
				</span>
			</button>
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
			<LanguageSelect
				value={meta.language}
				cultures={cultures}
				onChange={(language) => setMeta((m) => ({ ...m, language }))}
			/>
			<FlagFields
				meta={meta}
				onChange={(patch) => setMeta((m) => ({ ...m, ...patch }))}
			/>
			<div className="flex justify-end">
				<Button
					disabled={!file || upload.isPending}
					onClick={() => upload.mutate()}
				>
					<ButtonIcon name="upload" busy={upload.isPending} />
					Upload
				</Button>
			</div>
		</div>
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
	const { t } = useTranslation();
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
			toast.success("Subtitle added. It can take a moment to appear.");
			refreshItem(true);
		},
		onError: showError("Couldn't download the subtitle"),
	});

	const languageName =
		findCulture(cultures, submitted?.language)?.DisplayName ??
		submitted?.language;

	return (
		<div className="flex flex-col gap-4">
			<form
				className="flex flex-col gap-3 sm:flex-row sm:items-end"
				onSubmit={(e) => {
					e.preventDefault();
					setSubmitted({ language, perfectMatch });
				}}
			>
				<div className="flex-1">
					<LanguageSelect
						value={language}
						cultures={cultures}
						onChange={setLanguage}
					/>
				</div>
				<Tooltip>
					<TooltipTrigger asChild>
						<Field orientation="horizontal" className="h-9 w-auto shrink-0">
							<Switch
								id={`${item.Id}-perfect-match`}
								checked={perfectMatch}
								onCheckedChange={setPerfectMatch}
							/>
							<FieldLabel htmlFor={`${item.Id}-perfect-match`}>
								Exact match
							</FieldLabel>
						</Field>
					</TooltipTrigger>
					<TooltipContent>
						Only show subtitles that match this exact release
					</TooltipContent>
				</Tooltip>
				<Button
					type="submit"
					disabled={results.isFetching}
					className="shrink-0"
				>
					<ButtonIcon name="search" busy={results.isFetching} />
					Search
				</Button>
			</form>

			{!submitted ? (
				<EmptyState
					icon="travel_explore"
					title={t("subtitleManager.searchProviders")}
				/>
			) : results.isLoading ? (
				<div className="flex justify-center py-10">
					<Spinner className="size-7 text-primary" />
				</div>
			) : results.isError ? (
				<EmptyState icon="error" title={describeError(results.error)}>
					<Button variant="ghost" onClick={() => results.refetch()}>
						Try again
					</Button>
				</EmptyState>
			) : results.data?.length ? (
				<div className="flex flex-col gap-2">
					{results.data.map((result) => {
						const id = result.Id ?? "";
						const isAdded = added.has(id);
						const isDownloading =
							download.isPending && download.variables === id;
						return (
							<Row
								key={id}
								badge={<FormatBadge label={result.Format ?? "sub"} />}
								title={result.Name ?? t("subtitleManager.untitled")}
								meta={
									<>
										<span className="mr-1 text-xs text-muted-foreground">
											{remoteMeta(result)}
										</span>
										{result.IsHashMatch && (
											<Tag
												label={t("subtitleManager.exactMatch")}
												color="primary"
											/>
										)}
										{result.Forced && (
											<Tag label={t("subtitleManager.forced")} />
										)}
										{result.HearingImpaired && (
											<Tag label={t("subtitleManager.sdhTag")} />
										)}
										{(result.AiTranslated || result.MachineTranslated) && (
											<Tag label={t("subtitleManager.machineTranslated")} />
										)}
									</>
								}
								actions={
									<Button
										size="sm"
										variant={isAdded ? "ghost" : "outline"}
										disabled={!id || isAdded || isDownloading}
										onClick={() => download.mutate(id)}
									>
										<ButtonIcon
											name={isAdded ? "check" : "download"}
											busy={isDownloading}
										/>
										{isAdded ? "Added" : "Download"}
									</Button>
								}
							/>
						);
					})}
				</div>
			) : (
				<EmptyState
					icon="search_off"
					title={t("subtitleManager.noneFound", {
						language: languageName ?? "",
					})}
					description={t("subtitleManager.searchNeedsPlugin")}
				/>
			)}
		</div>
	);
};

/**
 * "Manage subtitles" button for a video item, opening a dialog to save, edit,
 * delete, upload and search for its subtitles.
 */
const SubtitleManager = ({ item }: { item: BaseItemDto }) => {
	const { t } = useTranslation();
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
				variant="outline"
				className="mt-4 w-full justify-start"
				onClick={() => setOpen(true)}
			>
				<Icon name="subtitles" data-icon="inline-start" />
				Manage subtitles
				<span className="ml-auto text-muted-foreground">{subtitleCount}</span>
			</Button>
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent
					showCloseButton={false}
					className="flex max-h-[90vh] flex-col sm:max-w-xl"
				>
					<DialogHeader>
						<DialogTitle>{t("subtitleManager.title")}</DialogTitle>
						<DialogDescription className="truncate">
							{item.Name}
						</DialogDescription>
					</DialogHeader>
					<Tabs
						value={canManage ? tab : "tracks"}
						onValueChange={(value) => setTab(value as TabId)}
						className="min-h-0 flex-1"
					>
						<TabsList variant="line" className="w-full justify-start border-b">
							<TabsTrigger value="tracks" className="flex-none">
								Tracks ({subtitleCount})
							</TabsTrigger>
							{canManage && (
								<TabsTrigger value="upload" className="flex-none">
									Upload
								</TabsTrigger>
							)}
							{canManage && (
								<TabsTrigger value="search" className="flex-none">
									Search online
								</TabsTrigger>
							)}
						</TabsList>
						<div className="min-h-80 overflow-y-auto pt-5">
							{cultures.isLoading ? (
								<div className="flex justify-center py-10">
									<Spinner className="size-7 text-primary" />
								</div>
							) : !canManage || tab === "tracks" ? (
								<TracksTab {...managerProps} />
							) : tab === "upload" ? (
								<UploadTab {...managerProps} />
							) : (
								<SearchTab {...managerProps} />
							)}
						</div>
					</Tabs>
					<DialogFooter>
						<Button variant="ghost" onClick={() => setOpen(false)}>
							Close
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
};

export default SubtitleManager;
