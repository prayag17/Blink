import type {
	CultureDto,
	UserConfiguration,
} from "@jellyfin/sdk/lib/generated-client";
import { getLocalizationApi } from "@jellyfin/sdk/lib/utils/api/localization-api";
import { getUserApi } from "@jellyfin/sdk/lib/utils/api/user-api";
import {
	Box,
	CircularProgress,
	Fade,
	MenuItem,
	Select,
	Stack,
	Switch,
	Typography,
} from "@mui/material";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useSnackbar } from "notistack";
import React, { useEffect, useState } from "react";
import CircularPageLoadingAnimation from "@/components/circularPageLoadingAnimation";
import {
	SettingsGroup,
	SettingsPage,
	SettingsRow,
	SettingsSection,
} from "@/components/settings";
import { SubtitleStyleSettings } from "@/components/subtitleStyleEditor";
import ThemePicker from "@/components/themePicker";
import { useApiInContext } from "@/utils/store/api";
import { useCentralStore } from "@/utils/store/central";

export const Route = createFileRoute("/_api/settings/preferences")({
	component: RouteComponent,
	pendingComponent: () => <CircularPageLoadingAnimation />,
});

type SaveStatus = "idle" | "saving" | "saved" | "error";

function SaveStatusIndicator({ status }: { status: SaveStatus }) {
	const content = {
		idle: null,
		saving: (
			<>
				<CircularProgress size={14} thickness={5} color="inherit" />
				Saving…
			</>
		),
		saved: (
			<>
				<Box
					component="span"
					className="material-symbols-rounded"
					sx={{ fontSize: 18 }}
				>
					cloud_done
				</Box>
				Saved to your account
			</>
		),
		error: (
			<>
				<Box
					component="span"
					className="material-symbols-rounded"
					sx={{ fontSize: 18 }}
				>
					cloud_off
				</Box>
				Not saved
			</>
		),
	}[status];

	return (
		<Box role="status" aria-live="polite" sx={{ minHeight: 24 }}>
			<Fade in={status !== "idle"}>
				<Typography
					variant="body2"
					component="div"
					sx={{
						display: "flex",
						alignItems: "center",
						gap: 0.75,
						color: status === "error" ? "error.main" : "text.secondary",
					}}
				>
					{content}
				</Typography>
			</Fade>
		</Box>
	);
}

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
	return (
		<Select
			size="small"
			displayEmpty
			value={value ?? ""}
			onChange={(e) => onChange(e.target.value)}
			inputProps={{
				"aria-labelledby": labelId,
				"aria-describedby": descriptionId,
			}}
			MenuProps={{ slotProps: { paper: { sx: { maxHeight: "22rem" } } } }}
			sx={{ width: { xs: "12rem", sm: "15rem" } }}
		>
			<MenuItem value="">Any language</MenuItem>
			{cultures.map((culture) => (
				<MenuItem
					key={culture.ThreeLetterISOLanguageName}
					value={culture.ThreeLetterISOLanguageName ?? ""}
				>
					{culture.DisplayName}
				</MenuItem>
			))}
		</Select>
	);
}

function RouteComponent() {
	const api = useApiInContext((s) => s.api);
	const user = useCentralStore((s) => s.currentUser);
	const fetchCurrentUser = useCentralStore((s) => s.fetchCurrentUser);
	const { enqueueSnackbar } = useSnackbar();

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

	const [status, setStatus] = useState<SaveStatus>("idle");
	useEffect(() => {
		if (status !== "saved") return;
		const timer = setTimeout(() => setStatus("idle"), 2500);
		return () => clearTimeout(timer);
	}, [status]);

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
				enqueueSnackbar(
					"Your preferences weren't saved. Check the connection to your server and try again.",
					{ variant: "error" },
				);
			},
		});
	};

	// Jellyfin stores "any language" as an empty value
	const toLanguage = (value: string) => (value === "" ? null : value);

	return (
		<SettingsPage
			title="Preferences"
			description="How Blink looks, and which audio and subtitles it plays."
			actions={<SaveStatusIndicator status={status} />}
		>
			<SettingsSection
				title="Theme"
				description="Colors for the whole app. Saved on this device."
			>
				<ThemePicker />
			</SettingsSection>

			<SettingsSection
				title="Audio"
				description="Saved to your Jellyfin account, so your other apps use it too."
			>
				<SettingsGroup>
					<SettingsRow
						title="Preferred language"
						description="Picked when a video has more than one audio track."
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
						title="Always play the default track"
						description="Play the track marked as default, even when it's in another language."
						control={(ids) => (
							<Switch
								edge="end"
								checked={Boolean(config.PlayDefaultAudioTrack)}
								onChange={(_, checked) =>
									update({ PlayDefaultAudioTrack: checked })
								}
								slotProps={{
									input: {
										"aria-labelledby": ids.labelId,
										"aria-describedby": ids.descriptionId,
									},
								}}
							/>
						)}
					/>
				</SettingsGroup>
			</SettingsSection>

			<SettingsSection
				title="Subtitles"
				description="Saved to your Jellyfin account."
			>
				<SettingsGroup>
					<SettingsRow
						title="Preferred language"
						description="Subtitles in this language are picked when available."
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
						title="Match the previous video"
						description="Pick the subtitle track closest to the one you used last."
						control={(ids) => (
							<Switch
								edge="end"
								checked={Boolean(config.RememberSubtitleSelections)}
								onChange={(_, checked) =>
									update({ RememberSubtitleSelections: checked })
								}
								slotProps={{
									input: {
										"aria-labelledby": ids.labelId,
										"aria-describedby": ids.descriptionId,
									},
								}}
							/>
						)}
					/>
				</SettingsGroup>
			</SettingsSection>

			<SettingsSection
				title="Subtitle appearance"
				description="For SRT and WebVTT subtitles, saved on this device. ASS/SSA and image-based subtitles keep their own styling."
			>
				<Stack spacing={2}>
					<SubtitleStyleSettings />
				</Stack>
			</SettingsSection>
		</SettingsPage>
	);
}
