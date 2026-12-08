import {
	IconButton,
	ListItemIcon,
	MenuItem,
	MenuList,
	Popover,
	Switch,
	TextField,
	Typography,
} from "@mui/material";
import { toNumber } from "lodash";
import React, {
	type ChangeEventHandler,
	useCallback,
	useEffect,
	useMemo,
	useState,
	useTransition,
} from "react";
import { useShallow } from "zustand/shallow";
import SubtitleStyleEditor from "@/components/subtitleStyleEditor";
import { useApiInContext } from "@/utils/store/api";
import {
	changeAudioTrack,
	changeSubtitleTrack,
	usePlaybackStore,
} from "@/utils/store/playback";

type VideoPlayerSettingsMenuProps = {
	settingsMenuRef: HTMLButtonElement | null;
	handleClose: () => void;
};

const VideoPlayerSettingsMenu = ({
	settingsMenuRef,
	handleClose,
}: VideoPlayerSettingsMenuProps) => {
	const settingsMenuOpen = useMemo(() => {
		return Boolean(settingsMenuRef);
	}, [settingsMenuRef]);

	const api = useApiInContext((state) => state.api);

	const [view, setView] = useState<"main" | "subtitleStyle">("main");
	// Always reopen on the main view
	useEffect(() => {
		if (!settingsMenuOpen) setView("main");
	}, [settingsMenuOpen]);

	const {
		mediaSource,
		setIsBuffering,
		showStatsForNerds,
		toggleShowStatsForNerds,
	} = usePlaybackStore(
		useShallow((state) => ({
			mediaSource: state.mediaSource,
			setIsBuffering: state.setIsBuffering,
			showStatsForNerds: state.playerState.showStatsForNerds,
			toggleShowStatsForNerds: state.toggleShowStatsForNerds,
		})),
	);

	const [subtitleIsChanging, startSubtitleChange] = useTransition();
	const handleSubtitleChange: ChangeEventHandler<
		HTMLInputElement | HTMLTextAreaElement
	> = useCallback(
		(e) => {
			startSubtitleChange(() => {
				if (mediaSource.subtitle.allTracks) {
					changeSubtitleTrack(
						toNumber(e.target.value),
						mediaSource.subtitle.allTracks,
					);
					handleClose();
				}
			});
		},
		[mediaSource.subtitle?.allTracks],
	);

	const [audioTackIsChanging, startAudioTrackChange] = useTransition();
	const handleAudioTrackChange: ChangeEventHandler<
		HTMLInputElement | HTMLTextAreaElement
	> = (e) => {
		// setPlaying(false);
		startAudioTrackChange(() => {
			if (api && mediaSource.audio.allTracks) {
				changeAudioTrack(toNumber(e.target.value), api);
				handleClose();
				setIsBuffering(true);
			}
		});

		// setPlaying(true);
	};

	return (
		<Popover
			anchorEl={settingsMenuRef}
			open={settingsMenuOpen}
			onClose={handleClose}
			slotProps={{
				paper: {
					style: {
						maxHeight: "min(36em, 80vh)",
						overflowY: "auto",
						display: "flex",
						flexDirection: "column",
						gap: "1em",
						width: "24em",
						padding: "1em",
						borderRadius: "12px",
					},
					className: "glass",
				},
			}}
			anchorOrigin={{
				vertical: "bottom",
				horizontal: "right",
			}}
			transformOrigin={{
				vertical: "top",
				horizontal: "right",
			}}
		>
			{view === "subtitleStyle" ? (
				<>
					<div style={{ display: "flex", alignItems: "center", gap: "0.5em" }}>
						<IconButton
							size="small"
							onClick={() => setView("main")}
							aria-label="Back"
						>
							<span className="material-symbols-rounded">arrow_back</span>
						</IconButton>
						<Typography variant="subtitle1" sx={{ fontWeight: 500 }}>
							Subtitle appearance
						</Typography>
					</div>
					<SubtitleStyleEditor />
				</>
			) : (
				<>
					<TextField
						select
						label="Audio"
						variant="outlined"
						value={mediaSource.audio?.track}
						onChange={handleAudioTrackChange}
						fullWidth
						disabled={audioTackIsChanging}
					>
						{mediaSource.audio?.allTracks?.map((sub) => (
							<MenuItem key={sub.Index} value={sub.Index}>
								{sub.DisplayTitle}
							</MenuItem>
						))}
					</TextField>
					<TextField
						select
						label="Subtitles"
						variant="outlined"
						value={mediaSource.subtitle?.track}
						onChange={handleSubtitleChange}
						fullWidth
						disabled={mediaSource.subtitle?.track === -2 || subtitleIsChanging}
					>
						<MenuItem key={-1} value={-1}>
							No Subtitle
						</MenuItem>
						{mediaSource.subtitle?.allTracks?.map((sub) => (
							<MenuItem key={sub.Index} value={sub.Index}>
								{sub.DisplayTitle}
							</MenuItem>
						))}
					</TextField>
					<MenuList disablePadding>
						<MenuItem onClick={() => setView("subtitleStyle")}>
							<ListItemIcon>
								<span className="material-symbols-rounded">subtitles</span>
							</ListItemIcon>
							<Typography sx={{ flexGrow: 1 }}>Subtitle appearance</Typography>
							<span className="material-symbols-rounded">chevron_right</span>
						</MenuItem>
						<MenuItem onClick={toggleShowStatsForNerds}>
							<Typography
								sx={{
									flexGrow: 1,
								}}
							>
								Stats for Nerds
							</Typography>
							<Switch checked={showStatsForNerds} />
						</MenuItem>
					</MenuList>
				</>
			)}
		</Popover>
	);
};

export default VideoPlayerSettingsMenu;
