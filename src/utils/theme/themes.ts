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
	| "deepSea"
	| "velvet"
	| "aurora"
	| "graphite";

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
