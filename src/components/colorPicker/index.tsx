import {
	Box,
	IconButton,
	InputAdornment,
	Popover,
	Slider,
	Stack,
	TextField,
	Tooltip,
} from "@mui/material";
import React, {
	type KeyboardEvent,
	type PointerEvent,
	useEffect,
	useRef,
	useState,
} from "react";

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
		<Box
			ref={ref}
			role="slider"
			tabIndex={0}
			aria-label="Saturation and brightness"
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
			sx={{
				position: "relative",
				height: 148,
				borderRadius: "12px",
				cursor: "crosshair",
				touchAction: "none",
				outline: "none",
				boxShadow: "inset 0 0 0 1px rgb(255 255 255 / 0.08)",
				background: `linear-gradient(to top, #000, transparent),
					linear-gradient(to right, #fff, hsl(${hsv.h} 100% 50%))`,
				"&:focus-visible": {
					boxShadow: "0 0 0 2px rgb(255 255 255 / 0.9)",
				},
			}}
		>
			<Box
				sx={{
					position: "absolute",
					left: `${hsv.s * 100}%`,
					top: `${(1 - hsv.v) * 100}%`,
					width: 18,
					height: 18,
					borderRadius: "50%",
					border: "2px solid white",
					boxShadow: "0 0 0 1px rgb(0 0 0 / 0.35), 0 2px 6px rgb(0 0 0 / 0.5)",
					transform: "translate(-50%, -50%)",
					bgcolor: hsvToHex(hsv),
					pointerEvents: "none",
				}}
			/>
		</Box>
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
		<Popover
			open={open}
			anchorEl={anchorEl}
			onClose={onClose}
			anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
			transformOrigin={{ vertical: "top", horizontal: "center" }}
			slotProps={{
				paper: {
					className: "glass",
					sx: {
						mt: 1,
						p: 1.5,
						width: 264,
						borderRadius: "18px",
						backgroundImage: "none",
					},
				},
			}}
		>
			<Stack spacing={2}>
				<SaturationArea hsv={hsv} onChange={commit} />
				<Box sx={{ px: 1 }}>
					<Slider
						min={0}
						max={359}
						value={Math.round(hsv.h)}
						onChange={(_, h) => commit({ ...hsv, h: h as number })}
						aria-label="Hue"
						sx={{
							height: 10,
							py: "9px !important",
							"& .MuiSlider-rail": {
								opacity: 1,
								background:
									"linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)",
							},
							"& .MuiSlider-track": { display: "none" },
							"& .MuiSlider-thumb": {
								width: 18,
								height: 18,
								bgcolor: `hsl(${hsv.h} 100% 50%)`,
								border: "2px solid white",
								boxShadow:
									"0 0 0 1px rgb(0 0 0 / 0.35), 0 2px 6px rgb(0 0 0 / 0.5)",
								"&::before": { display: "none" },
							},
						}}
					/>
				</Box>
				<Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
					<Box
						aria-hidden
						sx={{
							width: 36,
							height: 36,
							flexShrink: 0,
							borderRadius: "10px",
							bgcolor: hsvToHex(hsv),
							boxShadow: "inset 0 0 0 1px rgb(255 255 255 / 0.15)",
						}}
					/>
					<TextField
						size="small"
						value={hexText}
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
						slotProps={{
							htmlInput: {
								"aria-label": "Hex color",
								spellCheck: false,
								style: {
									fontVariantNumeric: "tabular-nums",
									textTransform: "uppercase",
								},
							},
							input: {
								startAdornment: (
									<InputAdornment position="start" sx={{ mr: 0.25 }}>
										#
									</InputAdornment>
								),
							},
						}}
						sx={{ flexGrow: 1 }}
					/>
					{EyeDropper && (
						<Tooltip title="Pick from screen">
							<IconButton
								aria-label="Pick a color from the screen"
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
							</IconButton>
						</Tooltip>
					)}
				</Stack>
			</Stack>
		</Popover>
	);
}
