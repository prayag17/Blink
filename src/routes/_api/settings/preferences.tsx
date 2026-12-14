import type {
	CultureDto,
	UserConfiguration,
} from "@jellyfin/sdk/lib/generated-client";
import { getLocalizationApi } from "@jellyfin/sdk/lib/utils/api/localization-api";
import { getUserApi } from "@jellyfin/sdk/lib/utils/api/user-api";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import CircularPageLoadingAnimation from "@/components/circularPageLoadingAnimation";
import {
	SettingsGroup,
	SettingsPage,
	SettingsRow,
	SettingsSection,
} from "@/components/settings";
import { SubtitleStyleSettings } from "@/components/subtitleStyleEditor";
import ThemePicker from "@/components/themePicker";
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
import type { LanguageCode } from "@/i18n";
import { setLanguage, supportedLanguages, useTranslation } from "@/i18n";
import { cn } from "@/lib/utils";
import { useApiInContext } from "@/utils/store/api";
import { useAppThemeStore } from "@/utils/store/appTheme";
import { useBackdropPreferences } from "@/utils/store/backdropPreferences";
import { useCentralStore } from "@/utils/store/central";
import { useSubtitleStyleStore } from "@/utils/store/subtitleStyle";

export const Route = createFileRoute("/_api/settings/preferences")({
	component: RouteComponent,
	pendingComponent: () => <CircularPageLoadingAnimation />,
});

type SaveStatus = "idle" | "saving" | "saved" | "error";

/**
 * Floating pill pinned to the bottom of the page, so the result of a change
 * is visible wherever the control is on the page.
 */
function SaveStatusIndicator({ status }: { status: SaveStatus }) {
	const { t } = useTranslation();
	// Keep the last message while the pill fades out
	const lastShown = useRef<Exclude<SaveStatus, "idle">>("saved");
	if (status !== "idle") lastShown.current = status;
	const shown = lastShown.current;

	const content = {
		saving: (
			<>
				<Spinner className="size-4" />
				{t("settings.saving")}
			</>
		),
		saved: (
			<>
				<span className="material-symbols-rounded fill text-lg text-primary">
					check_circle
				</span>
				{t("settings.changesSaved")}
			</>
		),
		error: (
			<>
				<span className="material-symbols-rounded text-lg">error</span>
				{t("settings.changesNotSaved")}
			</>
		),
	}[shown];

	return (
		<div className="pointer-events-none sticky bottom-6 z-10 -mt-10 flex h-0 justify-center">
			<div
				role="status"
				aria-live="polite"
				className={cn(
					"flex h-10 -translate-y-full items-center gap-2 rounded-full border border-white/10 bg-popover/90 px-4 text-sm font-medium shadow-lg backdrop-blur-md transition-[opacity,translate] duration-200 ease-out motion-reduce:transition-none",
					status === "idle" && "translate-y-[calc(-100%+0.5rem)] opacity-0",
					shown === "error" && "text-destructive",
				)}
			>
				{content}
			</div>
		</div>
	);
}

/** Save status for the page, covering both account and on-device settings. */
function useSaveStatus() {
	// `at` restarts the hide timer when saves come in quick succession
	const [state, setState] = useState<{ status: SaveStatus; at: number }>({
		status: "idle",
		at: 0,
	});
	const setStatus = useCallback(
		(status: SaveStatus) => setState({ status, at: Date.now() }),
		[],
	);

	useEffect(() => {
		if (state.status !== "saved") return;
		const timer = setTimeout(() => setStatus("idle"), 2000);
		return () => clearTimeout(timer);
	}, [state, setStatus]);

	// On-device settings are written straight to the local store
	useEffect(() => {
		const markSaved = () => setStatus("saved");
		const unsubscribers = [
			useAppThemeStore.subscribe(
				(s, prev) => s.themeId !== prev.themeId && markSaved(),
			),
			useBackdropPreferences.subscribe(
				(s, prev) => s.seasonBackdrops !== prev.seasonBackdrops && markSaved(),
			),
			useSubtitleStyleStore.subscribe(
				(s, prev) => s.style !== prev.style && markSaved(),
			),
		];
		return () => {
			for (const unsubscribe of unsubscribers) unsubscribe();
		};
	}, [setStatus]);

	return [state.status, setStatus] as const;
}

/** Radix Select items can't use an empty value, so "any language" gets a stand-in. */
const ANY_LANGUAGE = "__any__";

function LanguageSelect({
	value,
	onChange,
	cultures,
	labelId,
	descriptionId,
}: {
	value: string | null | undefined;
	onChange: (value: string) => void;
	cultures: CultureDto[];
	labelId: string;
	descriptionId?: string;
}) {
	const { t } = useTranslation();
	return (
		<Select
			value={value || ANY_LANGUAGE}
			onValueChange={(v) => onChange(v === ANY_LANGUAGE ? "" : v)}
		>
			<SelectTrigger
				aria-labelledby={labelId}
				aria-describedby={descriptionId}
				className="w-48 sm:w-60"
			>
				<SelectValue />
			</SelectTrigger>
			<SelectContent position="popper" className="max-h-88">
				<SelectGroup>
					<SelectItem value={ANY_LANGUAGE}>
						{t("settings.anyLanguage")}
					</SelectItem>
					{cultures
						.filter((culture) => culture.ThreeLetterISOLanguageName)
						.map((culture) => (
							<SelectItem
								key={culture.ThreeLetterISOLanguageName}
								value={culture.ThreeLetterISOLanguageName ?? ""}
							>
								{culture.DisplayName}
							</SelectItem>
						))}
				</SelectGroup>
			</SelectContent>
		</Select>
	);
}

function RouteComponent() {
	const { t, language } = useTranslation();
	const api = useApiInContext((s) => s.api);
	const user = useCentralStore((s) => s.currentUser);
	const fetchCurrentUser = useCentralStore((s) => s.fetchCurrentUser);
	const seasonBackdrops = useBackdropPreferences((s) => s.seasonBackdrops);
	const setSeasonBackdrops = useBackdropPreferences(
		(s) => s.setSeasonBackdrops,
	);

	const cultures = useSuspenseQuery({
		queryKey: ["settings", "cultures"],
		queryFn: async () => {
			if (!api) return [];
			const result = await getLocalizationApi(api).getCultures();
			return result.data.filter((c) => c.ThreeLetterISOLanguageName);
		},
	});

	// Local copy so controls respond instantly; the server is updated behind it.
	const [config, setConfig] = useState<UserConfiguration>(
		() => user?.Configuration ?? {},
	);
	useEffect(() => {
		if (user?.Configuration) setConfig(user.Configuration);
		// Only re-seed when the signed-in user changes, not after each save
	}, [user?.Id]);

	const [status, setStatus] = useSaveStatus();

	const save = useMutation({
		mutationFn: async (next: UserConfiguration) => {
			if (!api || !user?.Id) throw new Error("Not signed in");
			// The endpoint replaces the whole configuration, so always send all of it
			await getUserApi(api).updateUserConfiguration({
				userId: user.Id,
				userConfiguration: next,
			});
		},
		onMutate: () => setStatus("saving"),
		onSuccess: () => {
			setStatus("saved");
			fetchCurrentUser(api);
		},
	});

	const update = (patch: Partial<UserConfiguration>) => {
		const previous = config;
		const next = { ...config, ...patch };
		setConfig(next);
		save.mutate(next, {
			onError: () => {
				setConfig(previous);
				setStatus("error");
				toast.error(t("settings.saveFailedToast"));
			},
		});
	};

	// Jellyfin stores "any language" as an empty value
	const toLanguage = (value: string) => (value === "" ? null : value);

	return (
		<SettingsPage title={t("settings.preferences")}>
			<SettingsSection
				title={t("settings.language")}
				description={t("settings.languageDescription")}
			>
				<SettingsGroup>
					<SettingsRow
						title={t("settings.language")}
						description={t("settings.languageDescription")}
						control={(ids) => (
							<Select
								value={language}
								onValueChange={(value) => setLanguage(value as LanguageCode)}
							>
								<SelectTrigger
									aria-labelledby={ids.labelId}
									aria-describedby={ids.descriptionId}
									className="w-48 sm:w-60"
								>
									<SelectValue />
								</SelectTrigger>
								<SelectContent position="popper" className="max-h-88">
									<SelectGroup>
										{supportedLanguages.map((option) => (
											<SelectItem key={option.code} value={option.code}>
												{option.label}
											</SelectItem>
										))}
									</SelectGroup>
								</SelectContent>
							</Select>
						)}
					/>
				</SettingsGroup>
			</SettingsSection>

			<SettingsSection
				title={t("settings.theme")}
				description={t("settings.themeDescription")}
			>
				<ThemePicker />
			</SettingsSection>

			<SettingsSection
				title={t("settings.backdrops")}
				description={t("settings.backdropsDescription")}
			>
				<SettingsGroup>
					<SettingsRow
						title={t("settings.seasonBackdrops")}
						description={t("settings.seasonBackdropsDescription")}
						control={(ids) => (
							<Switch
								checked={seasonBackdrops}
								onCheckedChange={setSeasonBackdrops}
								aria-labelledby={ids.labelId}
								aria-describedby={ids.descriptionId}
							/>
						)}
					/>
				</SettingsGroup>
			</SettingsSection>

			<SettingsSection
				title={t("settings.audioSection")}
				description={t("settings.audioSectionDescription")}
			>
				<SettingsGroup>
					<SettingsRow
						title={t("settings.audio.preferredLanguage")}
						description={t("settings.audio.preferredLanguageDescription")}
						control={(ids) => (
							<LanguageSelect
								{...ids}
								cultures={cultures.data ?? []}
								value={config.AudioLanguagePreference}
								onChange={(v) =>
									update({ AudioLanguagePreference: toLanguage(v) })
								}
							/>
						)}
					/>
					<SettingsRow
						title={t("settings.audio.alwaysDefault")}
						description={t("settings.audio.alwaysDefaultDescription")}
						control={(ids) => (
							<Switch
								checked={Boolean(config.PlayDefaultAudioTrack)}
								onCheckedChange={(checked) =>
									update({ PlayDefaultAudioTrack: checked })
								}
								aria-labelledby={ids.labelId}
								aria-describedby={ids.descriptionId}
							/>
						)}
					/>
				</SettingsGroup>
			</SettingsSection>

			<SettingsSection
				title={t("settings.subtitlesSection")}
				description={t("settings.subtitlesSectionDescription")}
			>
				<SettingsGroup>
					<SettingsRow
						title={t("settings.subtitles.preferredLanguage")}
						description={t("settings.subtitles.preferredLanguageDescription")}
						control={(ids) => (
							<LanguageSelect
								{...ids}
								cultures={cultures.data ?? []}
								value={config.SubtitleLanguagePreference}
								onChange={(v) =>
									update({ SubtitleLanguagePreference: toLanguage(v) })
								}
							/>
						)}
					/>
					<SettingsRow
						title={t("settings.subtitles.matchPrevious")}
						description={t("settings.subtitles.matchPreviousDescription")}
						control={(ids) => (
							<Switch
								checked={Boolean(config.RememberSubtitleSelections)}
								onCheckedChange={(checked) =>
									update({ RememberSubtitleSelections: checked })
								}
								aria-labelledby={ids.labelId}
								aria-describedby={ids.descriptionId}
							/>
						)}
					/>
				</SettingsGroup>
			</SettingsSection>

			<SettingsSection
				title={t("settings.subtitleAppearance")}
				description={t("settings.subtitleAppearanceDescription")}
			>
				<div className="flex flex-col gap-4">
					<SubtitleStyleSettings />
				</div>
			</SettingsSection>

			<SaveStatusIndicator status={status} />
		</SettingsPage>
	);
}
