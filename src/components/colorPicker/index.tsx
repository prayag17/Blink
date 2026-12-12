import React, {
	type KeyboardEvent,
	type PointerEvent,
	useEffect,
	useRef,
	useState,
} from "react";
import { Button } from "@/components/ui/button";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
} from "@/components/ui/input-group";
import {
	Popover,
	PopoverAnchor,
	PopoverContent,
} from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { useTranslation } from "@/i18n";

type Hsv = { h: number; s: number; v: number };

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

export function hexToHsv(hex: string): Hsv {
	const n = Number.parseInt(hex.replace("#", "").slice(0, 6), 16) || 0;
	const r = ((n >> 16) & 255) / 255;
	const g = ((n >> 8) & 255) / 255;
	const b = (n & 255) / 255;
	const max = Math.max(r, g, b);
	const d = max - Math.min(r, g, b);
	let h = 0;
	if (d) {
		if (max === r) h = ((g - b) / d) % 6;
		else if (max === g) h = (b - r) / d + 2;
		else h = (r - g) / d + 4;
		h *= 60;
		if (h < 0) h += 360;
	}
	return { h, s: max ? d / max : 0, v: max };
}

export function hsvToHex({ h, s, v }: Hsv): string {
	const f = (k: number) => {
		const x = (k + h / 60) % 6;
		return v - v * s * Math.max(0, Math.min(x, 4 - x, 1));
	};
	return `#${[f(5), f(3), f(1)]
		.map((c) =>
			Math.round(c * 255)
				.toString(16)
				.padStart(2, "0"),
		)
		.join("")}`;
}

const HEX_RE = /^#?([0-9a-f]{6})$/i;

/** Two-axis picker: saturation left→right, brightness bottom→top. */
function SaturationArea({
	hsv,
	onChange,
}: {
	hsv: Hsv;
	onChange: (hsv: Hsv) => void;
}) {
	const { t } = useTranslation();
	const ref = useRef<HTMLDivElement>(null);

	const updateFromPointer = (e: PointerEvent<HTMLDivElement>) => {
		const rect = ref.current?.getBoundingClientRect();
		if (!rect) return;
		onChange({
			...hsv,
			s: clamp((e.clientX - rect.left) / rect.width),
			v: clamp(1 - (e.clientY - rect.top) / rect.height),
		});
	};

	const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
		const step = e.shiftKey ? 0.1 : 0.02;
		const moves: Record<string, Partial<Hsv>> = {
			ArrowLeft: { s: clamp(hsv.s - step) },
			ArrowRight: { s: clamp(hsv.s + step) },
			ArrowUp: { v: clamp(hsv.v + step) },
			ArrowDown: { v: clamp(hsv.v - step) },
		};
		const move = moves[e.key];
		if (!move) return;
		e.preventDefault();
		onChange({ ...hsv, ...move });
	};

	return (
		<div
			ref={ref}
			role="slider"
			tabIndex={0}
			aria-label={t("colorPicker.saturationBrightness")}
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={Math.round(hsv.s * 100)}
			aria-valuetext={`Saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(hsv.v * 100)}%`}
			onPointerDown={(e) => {
				e.currentTarget.setPointerCapture(e.pointerId);
				updateFromPointer(e);
			}}
			onPointerMove={(e) => {
				if (e.currentTarget.hasPointerCapture(e.pointerId))
					updateFromPointer(e);
			}}
			onKeyDown={handleKeyDown}
			className="relative h-[148px] cursor-crosshair touch-none rounded-xl shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)] outline-none focus-visible:shadow-[0_0_0_2px_rgb(255_255_255/0.9)]"
			style={{
				background: `linear-gradient(to top, #000, transparent),
					linear-gradient(to right, #fff, hsl(${hsv.h} 100% 50%))`,
			}}
		>
			<div
				className="pointer-events-none absolute size-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.35),0_2px_6px_rgb(0_0_0/0.5)]"
				style={{
					left: `${hsv.s * 100}%`,
					top: `${(1 - hsv.v) * 100}%`,
					backgroundColor: hsvToHex(hsv),
				}}
			/>
		</div>
	);
}

type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> };

type ColorPickerPopoverProps = {
	anchorEl: HTMLElement | null;
	onClose: () => void;
	value: string;
	onChange: (hex: string) => void;
};

/** A glassy, in-app color picker (no system dialog). */
export default function ColorPickerPopover({
	anchorEl,
	onClose,
	value,
	onChange,
}: ColorPickerPopoverProps) {
	const { t } = useTranslation();
	const open = Boolean(anchorEl);
	// Keep HSV locally so the hue survives when saturation or brightness hits 0
	const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value));
	const [hexText, setHexText] = useState(value.replace("#", ""));

	useEffect(() => {
		if (open) {
			setHsv(hexToHsv(value));
			setHexText(value.replace("#", ""));
		}
		// Only re-seed when the picker opens
	}, [open]);

	const commit = (next: Hsv) => {
		setHsv(next);
		const hex = hsvToHex(next);
		setHexText(hex.slice(1));
		onChange(hex);
	};

	const EyeDropper = (window as unknown as { EyeDropper?: EyeDropperCtor })
		.EyeDropper;

	return (
		<Popover open={open} onOpenChange={(next) => !next && onClose()}>
			<PopoverAnchor virtualRef={{ current: anchorEl }} />
			<PopoverContent
				side="bottom"
				align="center"
				className="glass flex w-66 flex-col gap-4 rounded-[18px] p-3"
				onInteractOutside={(e) => {
					// The anchor toggles the picker itself
					if (anchorEl?.contains(e.target as Node)) e.preventDefault();
				}}
			>
				<SaturationArea hsv={hsv} onChange={commit} />
				<div className="px-2">
					<Slider
						min={0}
						max={359}
						value={[Math.round(hsv.h)]}
						onValueChange={([h]) => commit({ ...hsv, h })}
						aria-label={t("colorPicker.hue")}
						className="py-2 [&_[data-slot=slider-range]]:hidden [&_[data-slot=slider-thumb]]:size-[18px] [&_[data-slot=slider-thumb]]:border-2 [&_[data-slot=slider-thumb]]:border-white [&_[data-slot=slider-thumb]]:bg-(--hue) [&_[data-slot=slider-thumb]]:shadow-[0_0_0_1px_rgb(0_0_0/0.35),0_2px_6px_rgb(0_0_0/0.5)] [&_[data-slot=slider-track]]:h-2.5! [&_[data-slot=slider-track]]:bg-[linear-gradient(to_right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)]"
						style={{ "--hue": `hsl(${hsv.h} 100% 50%)` } as React.CSSProperties}
					/>
				</div>
				<div className="flex items-center gap-2">
					<div
						aria-hidden
						className="size-9 shrink-0 rounded-[10px] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.15)]"
						style={{ backgroundColor: hsvToHex(hsv) }}
					/>
					<InputGroup className="flex-1">
						<InputGroupAddon>#</InputGroupAddon>
						<InputGroupInput
							value={hexText}
							aria-label={t("colorPicker.hexColor")}
							spellCheck={false}
							className="uppercase tabular-nums"
							onChange={(e) => {
								const text = e.target.value.replace("#", "").slice(0, 6);
								setHexText(text);
								const match = HEX_RE.exec(text);
								if (match) {
									const hex = `#${match[1].toLowerCase()}`;
									setHsv(hexToHsv(hex));
									onChange(hex);
								}
							}}
							onBlur={() => setHexText(hsvToHex(hsv).slice(1))}
						/>
					</InputGroup>
					{EyeDropper && (
						<Tooltip>
							<TooltipTrigger asChild>
								<Button
									variant="ghost"
									size="icon-round"
									aria-label={t("colorPicker.pickFromScreenAria")}
									onClick={async () => {
										try {
											const result = await new EyeDropper().open();
											commit(hexToHsv(result.sRGBHex));
										} catch {
											// Cancelled
										}
									}}
								>
									<span className="material-symbols-rounded">colorize</span>
								</Button>
							</TooltipTrigger>
							<TooltipContent>{t("colorPicker.pickFromScreen")}</TooltipContent>
						</Tooltip>
					)}
				</div>
			</PopoverContent>
		</Popover>
	);
}
