import React, { Fragment, type ReactNode, useId, useState } from "react";
import { useShallow } from "zustand/shallow";
import ColorPickerPopover from "@/components/colorPicker";
import {
	SettingsGroup,
	SettingsGroupLabel,
	SettingsRow,
} from "@/components/settings";
import { Button } from "@/components/ui/button";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { TranslationKey } from "@/i18n";
import { useTranslation } from "@/i18n";
import { cn } from "@/lib/utils";
import {
	getSubtitleLineCss,
	SUBTITLE_FONTS,
	type SubtitleEdgeStyle,
	type SubtitleFontKey,
	type SubtitlePlacement,
	type SubtitleStyle,
	useSubtitleStyleStore,
} from "@/utils/store/subtitleStyle";

type Swatch = { hex: string; nameKey: TranslationKey };

const TEXT_COLORS: Swatch[] = [
	{ hex: "#ffffff", nameKey: "color.white" },
	{ hex: "#ffeb3b", nameKey: "color.yellow" },
	{ hex: "#00e5ff", nameKey: "color.cyan" },
	{ hex: "#76ff03", nameKey: "color.green" },
	{ hex: "#ff4081", nameKey: "color.pink" },
	{ hex: "#000000", nameKey: "color.black" },
];
const EDGE_COLORS: Swatch[] = [
	{ hex: "#000000", nameKey: "color.black" },
	{ hex: "#424242", nameKey: "color.darkGrey" },
	{ hex: "#ffffff", nameKey: "color.white" },
	{ hex: "#1a237e", nameKey: "color.navy" },
];
const BACKGROUND_COLORS: Swatch[] = [
	{ hex: "#000000", nameKey: "color.black" },
	{ hex: "#212121", nameKey: "color.charcoal" },
	{ hex: "#ffffff", nameKey: "color.white" },
	{ hex: "#0d47a1", nameKey: "color.blue" },
];

const EDGE_OPTIONS: { value: SubtitleEdgeStyle; labelKey: TranslationKey }[] = [
	{ value: "none", labelKey: "subtitleStyle.edge.none" },
	{ value: "shadow", labelKey: "subtitleStyle.edge.shadow" },
	{ value: "outline", labelKey: "subtitleStyle.edge.outline" },
	{ value: "raised", labelKey: "subtitleStyle.edge.raised" },
	{ value: "depressed", labelKey: "subtitleStyle.edge.depressed" },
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
	const { t } = useTranslation();
	const [pickerAnchor, setPickerAnchor] = useState<HTMLElement | null>(null);
	const current = value.toLowerCase();
	const isCustom = !swatches.some((s) => s.hex === current);
	const ring =
		"flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-white/25 transition-[transform,box-shadow] duration-120 outline-none hover:scale-108 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
	const selectedRing = "border-white shadow-[inset_0_0_0_2px_rgb(0_0_0/0.55)]";

	return (
		<fieldset
			aria-labelledby={ids.labelId}
			className="m-0 flex min-w-0 flex-wrap gap-2 border-0 p-0"
		>
			{swatches.map((s) => {
				const selected = current === s.hex;
				return (
					<button
						type="button"
						key={s.hex}
						aria-label={t(s.nameKey)}
						aria-pressed={selected}
						onClick={() => onChange(s.hex)}
						className={cn(ring, selected && selectedRing)}
						style={{ backgroundColor: s.hex }}
					/>
				);
			})}
			<button
				type="button"
				aria-label={t("subtitleStyle.customColor")}
				aria-haspopup="dialog"
				aria-pressed={isCustom}
				onClick={(e) => {
					const target = e.currentTarget;
					setPickerAnchor((prev) => (prev ? null : target));
				}}
				className={cn(ring, isCustom && selectedRing)}
				style={{
					background: isCustom
						? value
						: "conic-gradient(#ff5252, #ffeb3b, #69f0ae, #40c4ff, #e040fb, #ff5252)",
				}}
			>
				{!isCustom && (
					<span className="material-symbols-rounded text-base text-white [text-shadow:0_1px_3px_rgb(0_0_0/0.6)]">
						add
					</span>
				)}
			</button>
			<ColorPickerPopover
				anchorEl={pickerAnchor}
				onClose={() => setPickerAnchor(null)}
				value={value}
				onChange={onChange}
			/>
		</fieldset>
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
		<div className="flex w-full items-center gap-4 sm:min-w-60">
			<Slider
				min={min}
				max={max}
				step={step}
				value={[value]}
				onValueChange={([v]) => onChange(v)}
				aria-labelledby={ids.labelId}
				aria-describedby={ids.descriptionId}
				aria-valuetext={`${value}%`}
			/>
			<span
				aria-hidden
				className="w-12 shrink-0 text-right text-sm text-muted-foreground tabular-nums"
			>
				{value}%
			</span>
		</div>
	);
}

export function SubtitleStylePreview({
	style,
	sticky,
}: {
	style: SubtitleStyle;
	sticky?: boolean;
}) {
	const { t } = useTranslation();
	// Render as if on a ~720p picture so the preview text is legible
	const lineCss = getSubtitleLineCss(style, 400);
	return (
		<div
			aria-hidden
			className={cn(
				"z-2 flex h-38 items-end justify-center overflow-hidden rounded-[14px] p-5",
				sticky
					? "sticky top-0 shadow-[0_12px_24px_rgb(0_0_0/0.45)]"
					: "relative",
			)}
			style={{
				// A bright-ish scene so edge and background settings stay visible
				background: `radial-gradient(circle at 22% 28%, #f3c98b 0%, transparent 42%),
					radial-gradient(circle at 82% 72%, #5f8fbf 0%, transparent 50%),
					linear-gradient(160deg, #c9d6df 0%, #52616b 58%, #1e2022 100%)`,
			}}
		>
			<div className="max-w-[90%] text-center">
				<span
					className="inline rounded-[0.15em] px-[0.35em] py-[0.08em] leading-[1.35] whitespace-pre-line box-decoration-clone"
					style={lineCss}
				>
					{t("subtitleStyle.preview")}
					<i>{t("subtitleStyle.previewItalics")}</i>
				</span>
			</div>
		</div>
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

function useSubtitleStyleGroups() {
	const { t } = useTranslation();
	const { style, setStyle, resetStyle } = useSubtitleStyleStore(
		useShallow((s) => ({
			style: s.style,
			setStyle: s.setStyle,
			resetStyle: s.resetStyle,
		})),
	);

	const groups: Group[] = [
		{
			title: t("subtitleStyle.field.text"),
			fields: [
				{
					key: "font",
					title: t("subtitleStyle.field.font"),
					control: (ids) => (
						<Select
							value={style.fontFamily}
							onValueChange={(v) =>
								setStyle({ fontFamily: v as SubtitleFontKey })
							}
						>
							<SelectTrigger
								aria-labelledby={ids.labelId}
								className="w-full sm:min-w-60"
							>
								<SelectValue />
							</SelectTrigger>
							<SelectContent position="popper">
								<SelectGroup>
									{(Object.keys(SUBTITLE_FONTS) as SubtitleFontKey[]).map(
										(key) => (
											<SelectItem
												key={key}
												value={key}
												style={{ fontFamily: SUBTITLE_FONTS[key].css }}
											>
												{SUBTITLE_FONTS[key].label}
											</SelectItem>
										),
									)}
								</SelectGroup>
							</SelectContent>
						</Select>
					),
				},
				{
					key: "size",
					title: t("subtitleStyle.field.size"),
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
					title: t("subtitleStyle.field.weight"),
					control: (ids) => (
						<ToggleGroup
							type="single"
							variant="outline"
							spacing={0}
							aria-labelledby={ids.labelId}
							value={String(style.fontWeight)}
							onValueChange={(v) =>
								v &&
								setStyle({
									fontWeight: Number(v) as SubtitleStyle["fontWeight"],
								})
							}
							className="w-full sm:min-w-60 *:flex-1"
						>
							<ToggleGroupItem value="400">
								{t("subtitleStyle.weight.regular")}
							</ToggleGroupItem>
							<ToggleGroupItem value="500">
								{t("subtitleStyle.weight.medium")}
							</ToggleGroupItem>
							<ToggleGroupItem value="700">
								{t("subtitleStyle.weight.bold")}
							</ToggleGroupItem>
						</ToggleGroup>
					),
				},
				{
					key: "color",
					title: t("subtitleStyle.field.color"),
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
					title: t("subtitleStyle.field.opacity"),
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
			title: t("subtitleStyle.field.edge"),
			fields: [
				{
					key: "edge",
					title: t("subtitleStyle.field.style"),
					description: t("subtitleStyle.field.edgeDescription"),
					control: (ids) => (
						<Select
							value={style.edgeStyle}
							onValueChange={(v) =>
								setStyle({ edgeStyle: v as SubtitleEdgeStyle })
							}
						>
							<SelectTrigger
								aria-labelledby={ids.labelId}
								className="w-full sm:min-w-60"
							>
								<SelectValue />
							</SelectTrigger>
							<SelectContent position="popper">
								<SelectGroup>
									{EDGE_OPTIONS.map((o) => (
										<SelectItem key={o.value} value={o.value}>
											{t(o.labelKey)}
										</SelectItem>
									))}
								</SelectGroup>
							</SelectContent>
						</Select>
					),
				},
				{
					key: "edgeColor",
					title: t("subtitleStyle.field.color"),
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
			title: t("subtitleStyle.field.background"),
			fields: [
				{
					key: "bgOpacity",
					title: t("subtitleStyle.field.opacity"),
					description: t("subtitleStyle.field.backgroundDescription"),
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
					title: t("subtitleStyle.field.color"),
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
			title: t("subtitleStyle.field.position"),
			fields: [
				{
					key: "placement",
					title: t("subtitleStyle.field.placement"),
					description: t("subtitleStyle.field.placementDescription"),
					control: (ids) => (
						<ToggleGroup
							type="single"
							variant="outline"
							spacing={0}
							aria-labelledby={ids.labelId}
							value={style.placement}
							onValueChange={(v) =>
								v && setStyle({ placement: v as SubtitlePlacement })
							}
							className="w-full sm:min-w-60 *:flex-1"
						>
							<ToggleGroupItem value="screen">
								{t("subtitleStyle.placement.screen")}
							</ToggleGroupItem>
							<ToggleGroupItem value="picture">
								{t("subtitleStyle.placement.picture")}
							</ToggleGroupItem>
						</ToggleGroup>
					),
				},
				{
					key: "offset",
					title: t("subtitleStyle.field.distanceFromBottom"),
					description: t("subtitleStyle.field.distanceFromBottomDescription"),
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
					title: t("subtitleStyle.field.moveAboveControls"),
					description: t("subtitleStyle.field.moveAboveControlsDescription"),
					inline: true,
					control: (ids) => (
						<Switch
							checked={style.liftWithControls}
							onCheckedChange={(checked) =>
								setStyle({ liftWithControls: checked })
							}
							aria-labelledby={ids.labelId}
							aria-describedby={ids.descriptionId}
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
			variant="ghost"
			size="sm"
			onClick={onClick}
			className="self-start text-muted-foreground"
		>
			<span className="material-symbols-rounded" data-icon="inline-start">
				restart_alt
			</span>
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
		<div
			className={cn(
				"flex justify-between",
				field.inline ? "flex-row items-center gap-4" : "flex-col gap-1.5",
			)}
		>
			<span id={ids.labelId} className="text-sm font-medium">
				{field.title}
			</span>
			{field.control(ids)}
		</div>
	);
}

/** Compact editor for the video player's settings popover. */
const SubtitleStyleEditor = () => {
	const { groups, reset } = useSubtitleStyleGroups();
	return (
		<div className="flex flex-col gap-5">
			{groups.map((group) => (
				<section key={group.title} className="flex flex-col gap-3">
					<h3 className="text-sm font-semibold text-muted-foreground">
						{group.title}
					</h3>
					{group.fields
						.filter((f) => !f.hidden)
						.map((f) => (
							<CompactField key={f.key} field={f} />
						))}
				</section>
			))}
			<ResetButton onClick={reset} />
		</div>
	);
};

export default SubtitleStyleEditor;
