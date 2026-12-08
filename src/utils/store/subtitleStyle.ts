import type { CSSProperties } from "react";
import { create } from "zustand";
import {
	getAppearanceSetting,
	setAppearanceSetting,
	takeLegacyLocalSetting,
} from "@/utils/storage/appearance";

export type SubtitleEdgeStyle =
	| "none"
	| "shadow"
	| "outline"
	| "raised"
	| "depressed";

export type SubtitleFontKey =
	| "default"
	| "jakarta"
	| "system"
	| "serif"
	| "mono"
	| "casual";

/**
 * Where subtitles are laid out:
 * - "screen": the whole player, so they sit in the black bars of widescreen films
 * - "picture": inside the video picture itself
 */
export type SubtitlePlacement = "screen" | "picture";

export interface SubtitleStyle {
	fontFamily: SubtitleFontKey;
	/** Percentage of the base size (100 = default). */
	fontSize: number;
	fontWeight: 400 | 500 | 700;
	textColor: string;
	/** 0 - 100 */
	textOpacity: number;
	edgeStyle: SubtitleEdgeStyle;
	edgeColor: string;
	backgroundColor: string;
	/** 0 - 100 */
	backgroundOpacity: number;
	placement: SubtitlePlacement;
	/** Distance from the bottom of the layout area, in % of its height. */
	bottomOffset: number;
	/** Move subtitles above the player controls while they are visible. */
	liftWithControls: boolean;
}

export const SUBTITLE_FONTS: Record<
	SubtitleFontKey,
	{ label: string; css: string }
> = {
	default: {
		label: "Noto Sans",
		css: '"Noto Sans Variable", "Noto Sans", sans-serif',
	},
	jakarta: {
		label: "Plus Jakarta Sans",
		css: '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", sans-serif',
	},
	system: {
		label: "System",
		css: 'system-ui, "Segoe UI", Roboto, Arial, sans-serif',
	},
	serif: {
		label: "Serif",
		css: 'Georgia, "Times New Roman", serif',
	},
	mono: {
		label: "Monospace",
		css: '"JetBrains Mono Variable", "JetBrains Mono", Consolas, monospace',
	},
	casual: {
		label: "Casual",
		css: '"Comic Sans MS", "Comic Neue", cursive',
	},
};

export const DEFAULT_SUBTITLE_STYLE: SubtitleStyle = {
	fontFamily: "default",
	fontSize: 100,
	fontWeight: 500,
	textColor: "#ffffff",
	textOpacity: 100,
	edgeStyle: "shadow",
	edgeColor: "#000000",
	backgroundColor: "#000000",
	backgroundOpacity: 0,
	placement: "screen",
	bottomOffset: 6,
	liftWithControls: true,
};

type SubtitleStyleStore = {
	style: SubtitleStyle;
	setStyle: (partial: Partial<SubtitleStyle>) => void;
	resetStyle: () => void;
};

// Fill in fields added in later versions with defaults
const withDefaults = (
	saved?: Partial<SubtitleStyle> | null,
): SubtitleStyle => ({
	...DEFAULT_SUBTITLE_STYLE,
	...(saved ?? {}),
});

async function loadSubtitleStyle(): Promise<SubtitleStyle> {
	const saved =
		await getAppearanceSetting<Partial<SubtitleStyle>>("subtitleStyle");
	if (saved) return withDefaults(saved);
	const legacy = takeLegacyLocalSetting<{ style?: Partial<SubtitleStyle> }>(
		"blink-subtitle-style",
	)?.style;
	if (legacy) {
		const style = withDefaults(legacy);
		await setAppearanceSetting("subtitleStyle", style);
		return style;
	}
	return DEFAULT_SUBTITLE_STYLE;
}

// Saved in tauri-store; read before the first render.
const initialStyle = await loadSubtitleStyle();

export const useSubtitleStyleStore = create<SubtitleStyleStore>()((set) => ({
	style: initialStyle,
	setStyle: (partial) => set((s) => ({ style: { ...s.style, ...partial } })),
	resetStyle: () => set({ style: DEFAULT_SUBTITLE_STYLE }),
}));

useSubtitleStyleStore.subscribe((state, prev) => {
	if (state.style !== prev.style) {
		void setAppearanceSetting("subtitleStyle", state.style);
	}
});

/** Base font size as a fraction of the layout height (≈48px at 1080p). */
export const SUBTITLE_BASE_SIZE_RATIO = 0.045;

function hexToRgba(hex: string, opacity: number) {
	let h = hex.replace("#", "");
	if (h.length === 3) {
		h = h
			.split("")
			.map((c) => c + c)
			.join("");
	}
	const num = Number.parseInt(h.slice(0, 6), 16);
	if (Number.isNaN(num)) return `rgba(255, 255, 255, ${opacity})`;
	const r = (num >> 16) & 255;
	const g = (num >> 8) & 255;
	const b = num & 255;
	return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

function getTextShadow(edge: SubtitleEdgeStyle, color: string) {
	switch (edge) {
		case "shadow":
			return `0 0.05em 0.1em ${hexToRgba(color, 0.9)}, 0 0 0.35em ${hexToRgba(color, 0.6)}`;
		case "outline": {
			const c = hexToRgba(color, 1);
			const w = "0.06em";
			return [
				`${w} 0 0 ${c}`,
				`-${w} 0 0 ${c}`,
				`0 ${w} 0 ${c}`,
				`0 -${w} 0 ${c}`,
				`${w} ${w} 0 ${c}`,
				`-${w} ${w} 0 ${c}`,
				`${w} -${w} 0 ${c}`,
				`-${w} -${w} 0 ${c}`,
				`0 0 0.12em ${c}`,
			].join(", ");
		}
		case "raised":
			return `0.04em 0.04em 0 ${hexToRgba(color, 1)}, 0.07em 0.07em 0.04em ${hexToRgba(color, 0.7)}`;
		case "depressed":
			return `-0.04em -0.04em 0 ${hexToRgba(color, 1)}, -0.07em -0.07em 0.04em ${hexToRgba(color, 0.7)}`;
		default:
			return "none";
	}
}

/**
 * CSS for a single subtitle line box.
 * @param sizeBase height the text is scaled against, in px
 */
export function getSubtitleLineCss(
	style: SubtitleStyle,
	sizeBase: number,
): CSSProperties {
	const fontSize = Math.max(
		10,
		sizeBase * SUBTITLE_BASE_SIZE_RATIO * (style.fontSize / 100),
	);
	return {
		fontFamily:
			SUBTITLE_FONTS[style.fontFamily]?.css ?? SUBTITLE_FONTS.default.css,
		fontSize: `${fontSize}px`,
		fontWeight: style.fontWeight,
		color: hexToRgba(style.textColor, style.textOpacity / 100),
		textShadow: getTextShadow(style.edgeStyle, style.edgeColor),
		backgroundColor: hexToRgba(
			style.backgroundColor,
			style.backgroundOpacity / 100,
		),
	};
}
