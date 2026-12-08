import {
	Box,
	Button,
	ButtonBase,
	MenuItem,
	Select,
	Slider,
	Stack,
	Switch,
	ToggleButton,
	ToggleButtonGroup,
	Typography,
} from "@mui/material";
import React, { Fragment, type ReactNode, useId, useState } from "react";
import { useShallow } from "zustand/shallow";
import ColorPickerPopover from "@/components/colorPicker";
import {
	SettingsGroup,
	SettingsGroupLabel,
	SettingsRow,
} from "@/components/settings";
import {
	getSubtitleLineCss,
	SUBTITLE_FONTS,
	type SubtitleEdgeStyle,
	type SubtitleFontKey,
	type SubtitlePlacement,
	type SubtitleStyle,
	useSubtitleStyleStore,
} from "@/utils/store/subtitleStyle";

type Swatch = { hex: string; name: string };

const TEXT_COLORS: Swatch[] = [
	{ hex: "#ffffff", name: "White" },
	{ hex: "#ffeb3b", name: "Yellow" },
	{ hex: "#00e5ff", name: "Cyan" },
	{ hex: "#76ff03", name: "Green" },
	{ hex: "#ff4081", name: "Pink" },
	{ hex: "#000000", name: "Black" },
];
const EDGE_COLORS: Swatch[] = [
	{ hex: "#000000", name: "Black" },
	{ hex: "#424242", name: "Dark grey" },
	{ hex: "#ffffff", name: "White" },
	{ hex: "#1a237e", name: "Navy" },
];
const BACKGROUND_COLORS: Swatch[] = [
	{ hex: "#000000", name: "Black" },
	{ hex: "#212121", name: "Charcoal" },
	{ hex: "#ffffff", name: "White" },
	{ hex: "#0d47a1", name: "Blue" },
];

const EDGE_OPTIONS: { value: SubtitleEdgeStyle; label: string }[] = [
	{ value: "none", label: "None" },
	{ value: "shadow", label: "Drop shadow" },
	{ value: "outline", label: "Outline" },
	{ value: "raised", label: "Raised" },
	{ value: "depressed", label: "Depressed" },
];

type Ids = { labelId: string; descriptionId?: string };

function ColorSwatches({
	value,
	swatches,
	onChange,
	ids,
}: {
	value: string;
	swatches: Swatch[];
	onChange: (color: string) => void;
	ids: Ids;
}) {
	const [pickerAnchor, setPickerAnchor] = useState<HTMLElement | null>(null);
	const current = value.toLowerCase();
	const isCustom = !swatches.some((s) => s.hex === current);
	const ringSx = {
		width: 28,
		height: 28,
		borderRadius: "50%",
		border: "2px solid rgb(255 255 255 / 0.25)",
		transition: "transform 120ms ease, box-shadow 120ms ease",
		"&:hover": { transform: "scale(1.08)" },
		"&.Mui-focusVisible": {
			outline: "2px solid white",
			outlineOffset: "2px",
		},
	} as const;
	const selectedSx = {
		borderColor: "common.white",
		boxShadow: "inset 0 0 0 2px rgb(0 0 0 / 0.55)",
	} as const;

	return (
		<Stack
			component="fieldset"
			direction="row"
			aria-labelledby={ids.labelId}
			sx={{ flexWrap: "wrap", gap: 1, border: 0, m: 0, p: 0, minWidth: 0 }}
		>
			{swatches.map((s) => {
				const selected = current === s.hex;
				return (
					<ButtonBase
						key={s.hex}
						aria-label={s.name}
						aria-pressed={selected}
						onClick={() => onChange(s.hex)}
						sx={[ringSx, { bgcolor: s.hex }, selected && selectedSx]}
					/>
				);
			})}
			<ButtonBase
				aria-label="Custom color"
				aria-haspopup="dialog"
				aria-pressed={isCustom}
				onClick={(e) => setPickerAnchor(e.currentTarget)}
				sx={[
					ringSx,
					{
						background: isCustom
							? value
							: "conic-gradient(#ff5252, #ffeb3b, #69f0ae, #40c4ff, #e040fb, #ff5252)",
					},
					isCustom && selectedSx,
				]}
			>
				{!isCustom && (
					<Box
						component="span"
						className="material-symbols-rounded"
						sx={{
							fontSize: 16,
							color: "white",
							textShadow: "0 1px 3px rgb(0 0 0 / 0.6)",
						}}
					>
						add
					</Box>
				)}
			</ButtonBase>
			<ColorPickerPopover
				anchorEl={pickerAnchor}
				onClose={() => setPickerAnchor(null)}
				value={value}
				onChange={onChange}
			/>
		</Stack>
	);
}

function ValueSlider({
	value,
	min,
	max,
	step,
	onChange,
	ids,
}: {
	value: number;
	min: number;
	max: number;
	step: number;
	onChange: (v: number) => void;
	ids: Ids;
}) {
	return (
		<Stack
			direction="row"
			spacing={2}
			sx={{ alignItems: "center", width: "100%", minWidth: { sm: "15rem" } }}
		>
			<Slider
				size="small"
				min={min}
				max={max}
				step={step}
				value={value}
				onChange={(_, v) => onChange(v as number)}
				getAriaValueText={(v) => `${v}%`}
				slotProps={{
					input: {
						"aria-labelledby": ids.labelId,
						"aria-describedby": ids.descriptionId,
					},
				}}
			/>
			<Typography
				variant="body2"
				aria-hidden
				sx={{
					width: "3rem",
					flexShrink: 0,
					textAlign: "right",
					fontVariantNumeric: "tabular-nums",
					color: "text.secondary",
				}}
			>
				{value}%
			</Typography>
		</Stack>
	);
}

export function SubtitleStylePreview({
	style,
	sticky,
}: {
	style: SubtitleStyle;
	sticky?: boolean;
}) {
	// Render as if on a ~720p picture so the preview text is legible
	const lineCss = getSubtitleLineCss(style, 400);
	return (
		<Box
			aria-hidden
			sx={{
				position: sticky ? "sticky" : "relative",
				top: sticky ? 0 : undefined,
				zIndex: 2,
				height: "9.5rem",
				borderRadius: "14px",
				overflow: "hidden",
				display: "flex",
				alignItems: "flex-end",
				justifyContent: "center",
				p: 2.5,
				boxShadow: sticky ? "0 12px 24px rgb(0 0 0 / 0.45)" : "none",
				// A bright-ish scene so edge and background settings stay visible
				background: `radial-gradient(circle at 22% 28%, #f3c98b 0%, transparent 42%),
					radial-gradient(circle at 82% 72%, #5f8fbf 0%, transparent 50%),
					linear-gradient(160deg, #c9d6df 0%, #52616b 58%, #1e2022 100%)`,
			}}
		>
			<Box sx={{ textAlign: "center", maxWidth: "90%" }}>
				<Box
					component="span"
					sx={{
						display: "inline",
						whiteSpace: "pre-line",
						lineHeight: 1.35,
						px: "0.35em",
						py: "0.08em",
						borderRadius: "0.15em",
						boxDecorationBreak: "clone",
						WebkitBoxDecorationBreak: "clone",
					}}
					style={lineCss}
				>
					{"Subtitles will look like this.\n"}
					<i>Italics too.</i>
				</Box>
			</Box>
		</Box>
	);
}

type Field = {
	key: string;
	title: string;
	description?: string;
	control: (ids: Ids) => ReactNode;
	/** Keep the control beside the title in the compact layout. */
	inline?: boolean;
	hidden?: boolean;
};

type Group = { title: string; fields: Field[] };

const selectSx = { minWidth: { sm: "15rem" } } as const;

function useSubtitleStyleGroups() {
	const { style, setStyle, resetStyle } = useSubtitleStyleStore(
		useShallow((s) => ({
			style: s.style,
			setStyle: s.setStyle,
			resetStyle: s.resetStyle,
		})),
	);

	const groups: Group[] = [
		{
			title: "Text",
			fields: [
				{
					key: "font",
					title: "Font",
					control: (ids) => (
						<Select
							size="small"
							fullWidth
							value={style.fontFamily}
							onChange={(e) =>
								setStyle({ fontFamily: e.target.value as SubtitleFontKey })
							}
							inputProps={{ "aria-labelledby": ids.labelId }}
							sx={selectSx}
						>
							{(Object.keys(SUBTITLE_FONTS) as SubtitleFontKey[]).map((key) => (
								<MenuItem
									key={key}
									value={key}
									sx={{ fontFamily: SUBTITLE_FONTS[key].css }}
								>
									{SUBTITLE_FONTS[key].label}
								</MenuItem>
							))}
						</Select>
					),
				},
				{
					key: "size",
					title: "Size",
					control: (ids) => (
						<ValueSlider
							ids={ids}
							min={50}
							max={200}
							step={5}
							value={style.fontSize}
							onChange={(fontSize) => setStyle({ fontSize })}
						/>
					),
				},
				{
					key: "weight",
					title: "Weight",
					control: (ids) => (
						<ToggleButtonGroup
							size="small"
							exclusive
							fullWidth
							aria-labelledby={ids.labelId}
							value={style.fontWeight}
							onChange={(_, v) => v && setStyle({ fontWeight: v })}
							sx={[
								selectSx,
								{ "& .MuiToggleButton-root": { textTransform: "none" } },
							]}
						>
							<ToggleButton value={400}>Regular</ToggleButton>
							<ToggleButton value={500}>Medium</ToggleButton>
							<ToggleButton value={700}>Bold</ToggleButton>
						</ToggleButtonGroup>
					),
				},
				{
					key: "color",
					title: "Color",
					control: (ids) => (
						<ColorSwatches
							ids={ids}
							value={style.textColor}
							swatches={TEXT_COLORS}
							onChange={(textColor) => setStyle({ textColor })}
						/>
					),
				},
				{
					key: "opacity",
					title: "Opacity",
					control: (ids) => (
						<ValueSlider
							ids={ids}
							min={25}
							max={100}
							step={5}
							value={style.textOpacity}
							onChange={(textOpacity) => setStyle({ textOpacity })}
						/>
					),
				},
			],
		},
		{
			title: "Edge",
			fields: [
				{
					key: "edge",
					title: "Style",
					description: "Keeps text readable over bright scenes.",
					control: (ids) => (
						<Select
							size="small"
							fullWidth
							value={style.edgeStyle}
							onChange={(e) =>
								setStyle({ edgeStyle: e.target.value as SubtitleEdgeStyle })
							}
							inputProps={{ "aria-labelledby": ids.labelId }}
							sx={selectSx}
						>
							{EDGE_OPTIONS.map((o) => (
								<MenuItem key={o.value} value={o.value}>
									{o.label}
								</MenuItem>
							))}
						</Select>
					),
				},
				{
					key: "edgeColor",
					title: "Color",
					hidden: style.edgeStyle === "none",
					control: (ids) => (
						<ColorSwatches
							ids={ids}
							value={style.edgeColor}
							swatches={EDGE_COLORS}
							onChange={(edgeColor) => setStyle({ edgeColor })}
						/>
					),
				},
			],
		},
		{
			title: "Background",
			fields: [
				{
					key: "bgOpacity",
					title: "Opacity",
					description: "A box behind each line. 0% turns it off.",
					control: (ids) => (
						<ValueSlider
							ids={ids}
							min={0}
							max={100}
							step={5}
							value={style.backgroundOpacity}
							onChange={(backgroundOpacity) => setStyle({ backgroundOpacity })}
						/>
					),
				},
				{
					key: "bgColor",
					title: "Color",
					hidden: style.backgroundOpacity === 0,
					control: (ids) => (
						<ColorSwatches
							ids={ids}
							value={style.backgroundColor}
							swatches={BACKGROUND_COLORS}
							onChange={(backgroundColor) => setStyle({ backgroundColor })}
						/>
					),
				},
			],
		},
		{
			title: "Position",
			fields: [
				{
					key: "placement",
					title: "Placement",
					description:
						"For widescreen films that show black bars above and below.",
					control: (ids) => (
						<ToggleButtonGroup
							size="small"
							exclusive
							fullWidth
							aria-labelledby={ids.labelId}
							value={style.placement}
							onChange={(_, v: SubtitlePlacement | null) =>
								v && setStyle({ placement: v })
							}
							sx={[
								selectSx,
								{ "& .MuiToggleButton-root": { textTransform: "none" } },
							]}
						>
							<ToggleButton value="screen">In the bars</ToggleButton>
							<ToggleButton value="picture">On the picture</ToggleButton>
						</ToggleButtonGroup>
					),
				},
				{
					key: "offset",
					title: "Distance from bottom",
					description:
						"As a share of the screen height, or the picture height when placed on the picture.",
					control: (ids) => (
						<ValueSlider
							ids={ids}
							min={0}
							max={40}
							step={1}
							value={style.bottomOffset}
							onChange={(bottomOffset) => setStyle({ bottomOffset })}
						/>
					),
				},
				{
					key: "lift",
					title: "Move above player controls",
					description: "Lifts subtitles while the controls are on screen.",
					inline: true,
					control: (ids) => (
						<Switch
							edge="end"
							checked={style.liftWithControls}
							onChange={(_, checked) => setStyle({ liftWithControls: checked })}
							slotProps={{
								input: {
									"aria-labelledby": ids.labelId,
									"aria-describedby": ids.descriptionId,
								},
							}}
						/>
					),
				},
			],
		},
	];

	return { groups, reset: resetStyle, style };
}

function ResetButton({ onClick }: { onClick: () => void }) {
	return (
		<Button
			variant="text"
			size="small"
			color="inherit"
			onClick={onClick}
			startIcon={<span className="material-symbols-rounded">restart_alt</span>}
			sx={{ alignSelf: "flex-start", color: "text.secondary" }}
		>
			Reset appearance
		</Button>
	);
}

/** Full editor for the Preferences page, built from settings rows. */
export function SubtitleStyleSettings() {
	const { groups, reset, style } = useSubtitleStyleGroups();
	return (
		<>
			<SubtitleStylePreview style={style} sticky />
			{groups.map((group) => (
				<Fragment key={group.title}>
					<SettingsGroupLabel>{group.title}</SettingsGroupLabel>
					<SettingsGroup>
						{group.fields
							.filter((f) => !f.hidden)
							.map((f) => (
								<SettingsRow
									key={f.key}
									title={f.title}
									description={f.description}
									control={f.control}
								/>
							))}
					</SettingsGroup>
				</Fragment>
			))}
			<ResetButton onClick={reset} />
		</>
	);
}

function CompactField({ field }: { field: Field }) {
	const id = useId();
	const ids = { labelId: `${id}-label` };
	return (
		<Stack
			direction={field.inline ? "row" : "column"}
			spacing={field.inline ? 2 : 0.75}
			sx={{
				alignItems: field.inline ? "center" : "stretch",
				justifyContent: "space-between",
			}}
		>
			<Typography id={ids.labelId} variant="body2" sx={{ fontWeight: 500 }}>
				{field.title}
			</Typography>
			{field.control(ids)}
		</Stack>
	);
}

/** Compact editor for the video player's settings popover. */
const SubtitleStyleEditor = () => {
	const { groups, reset } = useSubtitleStyleGroups();
	return (
		<Stack spacing={2.5}>
			{groups.map((group) => (
				<Stack key={group.title} spacing={1.5} component="section">
					<Typography
						component="h3"
						variant="body2"
						sx={{ color: "text.secondary", fontWeight: 600 }}
					>
						{group.title}
					</Typography>
					{group.fields
						.filter((f) => !f.hidden)
						.map((f) => (
							<CompactField key={f.key} field={f} />
						))}
				</Stack>
			))}
			<ResetButton onClick={reset} />
		</Stack>
	);
};

export default SubtitleStyleEditor;
