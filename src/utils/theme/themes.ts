/**
 * Color themes for the whole app.
 *
 * Every theme is dark (Blink is a media app; the UI should recede behind
 * artwork). A theme sets the accent, a secondary hue used in gradients, and
 * three tinted background levels.
 */
export type AppThemeId =
	| "blink"
	| "projector"
	| "ember"
	| "velvet"
	| "sakura"
	| "nebula"
	| "cobalt"
	| "deepSea"
	| "aurora"
	| "citrus"
	| "royal"
	| "graphite"
	| "pitch";

export type AppThemeDef = {
	id: AppThemeId;
	name: string;
	accent: string;
	accentLight: string;
	accentDark: string;
	secondary: string;
	secondaryDark: string;
	/** Main page background. */
	background: string;
	/** Panels, sidebars, the window behind everything. */
	backgroundDark: string;
	/** Raised surfaces and gradient ends. */
	backgroundLight: string;
};

export const APP_THEMES: Record<AppThemeId, AppThemeDef> = {
	blink: {
		id: "blink",
		name: "Blink",
		accent: "#fb2376",
		accentLight: "#fecde0",
		accentDark: "#640228",
		secondary: "#6500b8",
		secondaryDark: "#22003d",
		background: "#08001f",
		backgroundDark: "#050014",
		backgroundLight: "#160052",
	},
	projector: {
		id: "projector",
		name: "Projector",
		accent: "#f9a424",
		accentLight: "#fde6c3",
		accentDark: "#613c05",
		secondary: "#ca4016",
		secondaryDark: "#38150a",
		background: "#150f0a",
		backgroundDark: "#0e0a07",
		backgroundLight: "#30261d",
	},
	ember: {
		id: "ember",
		name: "Ember",
		accent: "#ff6a2b",
		accentLight: "#ffd5c2",
		accentDark: "#6b2208",
		secondary: "#c81e3a",
		secondaryDark: "#3f0912",
		background: "#160b08",
		backgroundDark: "#0e0705",
		backgroundLight: "#33201a",
	},
	velvet: {
		id: "velvet",
		name: "Velvet",
		accent: "#f14159",
		accentLight: "#fbd0d5",
		accentDark: "#650b17",
		secondary: "#95185b",
		secondaryDark: "#340920",
		background: "#16090c",
		backgroundDark: "#0e0608",
		backgroundLight: "#321b21",
	},
	sakura: {
		id: "sakura",
		name: "Sakura",
		accent: "#ff8fb3",
		accentLight: "#ffdbe7",
		accentDark: "#6e2440",
		secondary: "#9b5de5",
		secondaryDark: "#2e1a47",
		background: "#150c13",
		backgroundDark: "#0e080d",
		backgroundLight: "#30202c",
	},
	nebula: {
		id: "nebula",
		name: "Nebula",
		accent: "#8b7cff",
		accentLight: "#dcd7ff",
		accentDark: "#2c2370",
		secondary: "#c026d3",
		secondaryDark: "#3d0a44",
		background: "#0c0a1c",
		backgroundDark: "#07060f",
		backgroundLight: "#1f1a3d",
	},
	cobalt: {
		id: "cobalt",
		name: "Cobalt",
		accent: "#4d7cff",
		accentLight: "#cbd8ff",
		accentDark: "#132a73",
		secondary: "#7b2ff7",
		secondaryDark: "#250b4d",
		background: "#080b1c",
		backgroundDark: "#050710",
		backgroundLight: "#18203f",
	},
	deepSea: {
		id: "deepSea",
		name: "Deep sea",
		accent: "#0ad2f5",
		accentLight: "#c5f4fc",
		accentDark: "#054357",
		secondary: "#164cdf",
		secondaryDark: "#071640",
		background: "#070d1d",
		backgroundDark: "#040913",
		backgroundLight: "#16213b",
	},
	aurora: {
		id: "aurora",
		name: "Aurora",
		accent: "#29d685",
		accentLight: "#ccf5e2",
		accentDark: "#0c452f",
		secondary: "#11809c",
		secondaryDark: "#062a32",
		background: "#091311",
		backgroundDark: "#060c0b",
		backgroundLight: "#1b2d29",
	},
	citrus: {
		id: "citrus",
		name: "Citrus",
		accent: "#c5e63a",
		accentLight: "#eef8c4",
		accentDark: "#4a5710",
		secondary: "#2f9e44",
		secondaryDark: "#0d3215",
		background: "#0d110a",
		backgroundDark: "#080b06",
		backgroundLight: "#222b1a",
	},
	royal: {
		id: "royal",
		name: "Royal",
		accent: "#e9c25b",
		accentLight: "#f9edcb",
		accentDark: "#5e4612",
		secondary: "#2547a8",
		secondaryDark: "#0b1636",
		background: "#0a0d18",
		backgroundDark: "#060810",
		backgroundLight: "#1c2238",
	},
	graphite: {
		id: "graphite",
		name: "Graphite",
		accent: "#e3e5e8",
		accentLight: "#f7f7f8",
		accentDark: "#464a53",
		secondary: "#636874",
		secondaryDark: "#212327",
		background: "#111113",
		backgroundDark: "#0b0b0c",
		backgroundLight: "#27272b",
	},
	pitch: {
		id: "pitch",
		name: "Pitch",
		accent: "#ffffff",
		accentLight: "#ffffff",
		accentDark: "#4d4d4d",
		secondary: "#5c5c5c",
		secondaryDark: "#1a1a1a",
		background: "#000000",
		backgroundDark: "#000000",
		backgroundLight: "#141414",
	},
};

export const DEFAULT_THEME_ID: AppThemeId = "blink";

function hexToRgb(hex: string): [number, number, number] {
	const n = Number.parseInt(hex.slice(1), 16);
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function hexChannels(hex: string) {
	return hexToRgb(hex).join(", ");
}

function relativeLuminance(hex: string) {
	const [r, g, b] = hexToRgb(hex).map((c) => {
		const s = c / 255;
		return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** White or near-black text, whichever reads better on the given color. */
export function contrastText(hex: string) {
	const l = relativeLuminance(hex);
	const contrastWithWhite = 1.05 / (l + 0.05);
	return contrastWithWhite >= 3 ? "#ffffff" : "rgba(0, 0, 0, 0.87)";
}

/**
 * Write the theme to CSS custom properties on :root, so SCSS
 * (`$clr-*` variables) and inline styles follow the selected theme.
 */
export function applyThemeCssVars(def: AppThemeDef) {
	if (typeof document === "undefined") return;
	const root = document.documentElement.style;
	root.setProperty("--clr-accent-default", def.accent);
	root.setProperty("--clr-accent-light", def.accentLight);
	root.setProperty("--clr-accent-dark", def.accentDark);
	root.setProperty("--clr-secondary-default", def.secondary);
	root.setProperty("--clr-secondary-dark", def.secondaryDark);
	root.setProperty("--clr-background-default", def.background);
	root.setProperty("--clr-background-dark", def.backgroundDark);
	root.setProperty("--clr-background-light", def.backgroundLight);
	root.setProperty("--clr-accent-foreground", contrastText(def.accent));
	// "r, g, b" form, for rgba(var(--clr-accent-channel), alpha) in SCSS.
	root.setProperty("--clr-accent-channel", hexChannels(def.accent));
	document
		.querySelector('meta[name="theme-color"]')
		?.setAttribute("content", def.backgroundDark);
}
