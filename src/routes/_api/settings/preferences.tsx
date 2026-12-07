import {
	Button,
	FormControlLabel,
	MenuItem,
	Switch,
	TextField,
	Typography,
} from "@mui/material";
import { createFileRoute } from "@tanstack/react-router";
import React from "react";
import type { LanguageCode } from "@/i18n";
import { setLanguage, supportedLanguages, useTranslation } from "@/i18n";

import "../settings.scss";
import { getLocalizationApi } from "@jellyfin/sdk/lib/utils/api/localization-api";
import { getUserApi } from "@jellyfin/sdk/lib/utils/api/user-api";
// import { getDisplayPreferenceApi } from "@jellyfin/sdk/lib/utils/api/display-preference-api";
import { useForm } from "@tanstack/react-form";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useSnackbar } from "notistack";
import CircularPageLoadingAnimation from "@/components/circularPageLoadingAnimation";
import { useApiInContext } from "@/utils/store/api";
import { useCentralStore } from "@/utils/store/central";

export const Route = createFileRoute("/_api/settings/preferences")({
	component: RouteComponent,
	pendingComponent: () => <CircularPageLoadingAnimation />,
});

function RouteComponent() {
	const { t, language } = useTranslation();
	const api = useApiInContext((s) => s.api);
	const user = useCentralStore((s) => s.currentUser);
	const cultures = useSuspenseQuery({
		queryKey: ["settings", "cultures"],
		queryFn: async () => {
			if (!api) return;
			const result = await getLocalizationApi(api).getCultures();
			return result.data;
		},
	});

	const { enqueueSnackbar } = useSnackbar();

	const form = useForm({
		defaultValues: {
			preferredAudioLanguage:
				user?.Configuration?.AudioLanguagePreference ?? "anyLanguage",
			playDefaultAudioTrack: user?.Configuration?.PlayDefaultAudioTrack,
			preferredSubtitleLanguage: user?.Configuration?.SubtitleLanguagePreference
				? user?.Configuration?.SubtitleLanguagePreference
				: "anyLanguage",
			rememberSubtitleSelections:
				user?.Configuration?.RememberSubtitleSelections,
		},
		onSubmit: async (values) => {
			if (!api) return;
			await getUserApi(api).updateUserConfiguration({
				userId: user?.Id,
				userConfiguration: {
					AudioLanguagePreference: values.value.preferredAudioLanguage,
					PlayDefaultAudioTrack: values.value.playDefaultAudioTrack,
					SubtitleLanguagePreference: values.value.preferredSubtitleLanguage,
					RememberSubtitleSelections: values.value.rememberSubtitleSelections,
				},
			});
			// await getDisplayPreferenceApi(api).updateDisplayPreferences({
			// 	userId: user?.Id,
			// 	displayPreferencesId: api.deviceInfo.id,
			// 	client: "blink",
			// 	displayPreferencesDto: {
			// 		...displayPreferences.data,
			// 		CustomPrefs: {
			// 			RememberVolume: JSON.stringify(values.value.rememberVolume),
			// 		},
			// 	},
			// });
			enqueueSnackbar(t("settings.saved"), {
				variant: "success",
			});
		},
	});

	return (
		<div className="settings-page-scrollY">
			<Typography variant="h4">{t("settings.preferences")}</Typography>

			<FormControlLabel
				control={
					<TextField
						value={language}
						select
						hiddenLabel
						variant="filled"
						onChange={(e) => setLanguage(e.target.value as LanguageCode)}
						style={{
							width: "18em",
						}}
					>
						{supportedLanguages.map((option) => (
							<MenuItem key={option.code} value={option.code}>
								{option.label}
							</MenuItem>
						))}
					</TextField>
				}
				label={
					<div className="settings-option-info">
						<Typography
							variant="subtitle1"
							sx={{
								fontWeight: 400,
							}}
						>
							{t("settings.language")}
						</Typography>
						<Typography
							variant="caption"
							className="settings-option-info-caption"
						>
							{t("settings.languageDescription")}
						</Typography>
					</div>
				}
				labelPlacement="start"
				className="settings-option"
			/>
			{/* <form.Pro */}
			<form
				onSubmit={(e) => {
					e.preventDefault();
					e.stopPropagation();
					form.handleSubmit();
				}}
				onError={() =>
					enqueueSnackbar(t("settings.saveError"), { variant: "error" })
				}
				className="settings-form"
			>
				<form.Field
					name="preferredAudioLanguage"
					// children={}
				>
					{(field) => {
						return (
							<FormControlLabel
								control={
									<TextField
										defaultValue={field.state.value}
										select
										hiddenLabel
										variant="filled"
										onChange={(e) => field.handleChange(e.target.value)}
										onBlur={field.handleBlur}
										style={{
											width: "18em",
										}}
									>
										<MenuItem key={"anyLanguage"} value={"anyLanguage"}>
											{t("settings.anyLanguage")}
										</MenuItem>
										{cultures.data?.map((option) => (
											<MenuItem
												key={option.ThreeLetterISOLanguageName}
												value={option.ThreeLetterISOLanguageName ?? "none"}
											>
												{option.DisplayName}
											</MenuItem>
										))}
									</TextField>
								}
								label={
									<div className="settings-option-info">
										<Typography
											variant="subtitle1"
											sx={{
												fontWeight: 400,
											}}
										>
											{t("settings.audioLanguage")}
										</Typography>
										<Typography
											variant="caption"
											className="settings-option-info-caption"
										>
											{t("settings.audioLanguageDescription")}
										</Typography>
									</div>
								}
								labelPlacement="start"
								className="settings-option"
							/>
						);
					}}
				</form.Field>
				<form.Field
					name="playDefaultAudioTrack"
					// children={}
				>
					{(field) => {
						return (
							<FormControlLabel
								control={
									<Switch
										checked={field.state.value}
										onChange={(_, checked) => field.handleChange(checked)}
										onBlur={field.handleBlur}
									/>
								}
								label={
									<div className="settings-option-info">
										<Typography
											variant="subtitle1"
											sx={{
												fontWeight: 400,
											}}
										>
											{t("settings.playDefaultAudio")}
										</Typography>
										<Typography
											variant="caption"
											className="settings-option-info-caption"
										>
											{t("settings.playDefaultAudioDescription")}
										</Typography>
									</div>
								}
								labelPlacement="start"
								className="settings-option"
							/>
						);
					}}
				</form.Field>
				<form.Field
					name="preferredSubtitleLanguage"
					// children={}
				>
					{(field) => {
						return (
							<FormControlLabel
								control={
									<TextField
										defaultValue={field.state.value}
										select
										hiddenLabel
										variant="filled"
										onChange={(e) => field.handleChange(e.target.value)}
										onBlur={field.handleBlur}
										style={{
											width: "18em",
										}}
									>
										<MenuItem key={"anyLanguage"} value={"anyLanguage"}>
											{t("settings.anyLanguage")}
										</MenuItem>
										{cultures.data?.map((option) => (
											<MenuItem
												key={option.ThreeLetterISOLanguageName}
												value={option.ThreeLetterISOLanguageName ?? "none"}
											>
												{option.DisplayName}
											</MenuItem>
										))}
									</TextField>
								}
								label={
									<div className="settings-option-info">
										<Typography
											variant="subtitle1"
											sx={{
												fontWeight: 400,
											}}
										>
											{t("settings.subtitleLanguage")}
										</Typography>
										<Typography
											variant="caption"
											className="settings-option-info-caption"
										>
											{t("settings.subtitleLanguageDescription")}
										</Typography>
									</div>
								}
								labelPlacement="start"
								className="settings-option"
							/>
						);
					}}
				</form.Field>
				<form.Field
					name="rememberSubtitleSelections"
					// children={}
				>
					{(field) => {
						return (
							<FormControlLabel
								control={
									<Switch
										checked={field.state.value}
										onChange={(_, checked) => field.handleChange(checked)}
										onBlur={field.handleBlur}
									/>
								}
								label={
									<div className="settings-option-info">
										<Typography
											variant="subtitle1"
											sx={{
												fontWeight: 400,
											}}
										>
											{t("settings.rememberSubtitles")}
										</Typography>
										<Typography
											variant="caption"
											className="settings-option-info-caption"
										>
											{t("settings.rememberSubtitlesDescription")}
										</Typography>
									</div>
								}
								labelPlacement="start"
								className="settings-option"
							/>
						);
					}}
				</form.Field>
				<Button type="submit" size="large" variant="contained">
					{t("common.save")}
				</Button>
			</form>
		</div>
	);
}
