import type { AnyRouter, ParsedLocation } from "@tanstack/react-router";

/**
 * View transitions
 *
 * TanStack Router wraps every navigation in `document.startViewTransition`
 * (`defaultViewTransition` in main.tsx) and only lets the browser capture the
 * new state after React has rendered the new route. This module adds:
 *
 *  - transition *types* (nav-forward / nav-back / player-open / …) that the CSS
 *    in styles/viewTransitions.scss keys its page animations on, and
 *  - shared elements: parts of an item fly between where it was clicked and
 *    its item page (and back). A card's poster becomes the page's poster; the
 *    home hero slide's backdrop, logo and play button become the page's. The
 *    play button also expands into the video player.
 *
 * Elements mark what they show with `data-vt-part` plus `data-vt-source`
 * (a card or slide, where a morph starts) or `data-vt-target` (the item
 * page), both set to the item id; `morphSource` / `morphTarget` build these.
 * Sources sit inside an element marked `data-vt-origin` ("card" / "slide").
 *
 * A shared-element name may only be on one element per snapshot, and the
 * same item can appear in several carousels, so names are never rendered
 * statically. Each name is held by at most one element at a time, assigned
 * right before the old snapshot (on click, or before a back navigation) and
 * right before the new one (`onRendered`). Elements carry a `data-vt-name`
 * attribute; the CSS only turns it into a `view-transition-name` while a
 * transition is running, so a named element never acts as a backdrop root
 * (which would break glass effects).
 */

export const VT_PLAYER = "player-surface";

export type MorphPart =
	| "poster"
	| "backdrop"
	| "logo"
	| "play"
	/** Text on the backdrop (slide: overview and buttons, page: title and meta). */
	| "info"
	/** The item page's button row. */
	| "actions";

type Role = "source" | "target";
type Origin = "card" | "slide";

/**
 * The parts that fly for each kind of origin. The backdrop is lifted above
 * the page while it grows, so everything drawn on top of it on either page
 * has to be lifted with it or it would be hidden until the end.
 */
const ORIGIN_PARTS: Record<Origin, MorphPart[]> = {
	card: ["poster"],
	slide: ["backdrop", "poster", "logo", "play", "info", "actions"],
};

const ALL_PARTS = ORIGIN_PARTS.slide;

/** The view-transition-name of a part; styles/viewTransitions.scss uses these. */
function nameOf(part: MorphPart, role: Role) {
	if (part === "poster") return "item-hero";
	// The slide's text and the page's are different things: never morph them.
	if (part === "info" && role === "source") return "slide-info";
	return `item-${part}`;
}

/** Marks an element as a part of `itemId` that a morph can start from. */
export const morphSource = (part: MorphPart, itemId?: string | null) =>
	itemId ? { "data-vt-source": itemId, "data-vt-part": part } : {};

/** Marks an element as a part of `itemId`'s item page that a morph lands on. */
export const morphTarget = (part: MorphPart, itemId?: string | null) =>
	itemId ? { "data-vt-target": itemId, "data-vt-part": part } : {};

const holders = new Map<string, HTMLElement>();

/** Give `name` to `el`, taking it away from whichever element had it. */
function assign(name: string, el: HTMLElement | null | undefined) {
	const previous = holders.get(name);
	if (previous && previous !== el && previous.dataset.vtName === name) {
		delete previous.dataset.vtName;
	}
	if (el) {
		// An element holds one name: the play button gives up item-play when it
		// becomes the player surface.
		const other = el.dataset.vtName;
		if (other && other !== name && holders.get(other) === el) {
			holders.delete(other);
		}
		el.dataset.vtName = name;
		holders.set(name, el);
	} else {
		holders.delete(name);
	}
}

/**
 * A corner radius in px that keyframes can interpolate: `rounded-full`
 * computes to an astronomically large length (or a percentage), which would
 * keep a growing shape fully round until the very last frame.
 */
function cornerRadius(el: HTMLElement) {
	const rect = el.getBoundingClientRect();
	const shortSide = Math.min(rect.width, rect.height);
	const raw = getComputedStyle(el).borderTopLeftRadius;
	const value = Number.parseFloat(raw) || 0;
	const px = raw.includes("%") ? (value / 100) * shortSide : value;
	return `${Math.min(px, shortSide / 2)}px`;
}

const rootStyle = () => document.documentElement.style;

/** Corner radii of the parts in each snapshot, for the CSS to morph between. */
const radiusVar = (name: string, phase: "old" | "new") =>
	`--vt-${name}-r-${phase}`;

function clearRadii() {
	for (const part of ALL_PARTS) {
		for (const role of ["source", "target"] as const) {
			rootStyle().removeProperty(radiusVar(nameOf(part, role), "old"));
			rootStyle().removeProperty(radiusVar(nameOf(part, role), "new"));
		}
	}
}

/** The item whose parts are (or last were) flying. */
let morphItemId: string | null = null;
let morphOrigin: Origin = "card";
/** Whether the next navigation was started by clicking a source. */
let armed = false;
/** Which role the next page's parts play, decided when the transition starts. */
let landOn: Role | null = null;

export const getMorphItemId = () => morphItemId;

/** The parts about to fly into `itemId`'s page, so its loader can wait for their images. */
export const getPendingMorphParts = (itemId: string): MorphPart[] =>
	armed && morphItemId === itemId ? ORIGIN_PARTS[morphOrigin] : [];

/** Whether any part of the morphing item is named for `role`. */
const hasParts = (role: Role) =>
	ALL_PARTS.some((part) => holders.has(nameOf(part, role)));

function clearParts() {
	for (const part of ALL_PARTS) {
		assign(nameOf(part, "source"), null);
		assign(nameOf(part, "target"), null);
	}
}

const isInViewport = (el: HTMLElement) => {
	const rect = el.getBoundingClientRect();
	return (
		rect.width > 0 &&
		rect.bottom > 0 &&
		rect.right > 0 &&
		rect.top < window.innerHeight &&
		rect.left < window.innerWidth
	);
};

/** Names the on-screen parts of the morphing item that play `role`. */
function tagParts(
	role: Role,
	phase: "old" | "new",
	scope: ParentNode = document,
) {
	if (!morphItemId) return;
	const id = CSS.escape(morphItemId);
	// Sources only count inside the kind of element the morph started from:
	// coming back to home from a slide, the poster must not fly into a card.
	const within = role === "source" ? `[data-vt-origin="${morphOrigin}"] ` : "";
	for (const part of ORIGIN_PARTS[morphOrigin]) {
		const name = nameOf(part, role);
		const selector = `${within}[data-vt-${role}="${id}"][data-vt-part="${part}"]`;
		const el = Array.from(scope.querySelectorAll<HTMLElement>(selector)).find(
			isInViewport,
		);
		assign(name, el);
		if (el) rootStyle().setProperty(radiusVar(name, phase), cornerRadius(el));
	}
}

/**
 * Call right before navigating to an item page from a card (`origin` "card")
 * or the home hero slide ("slide"): the parts marked with `morphSource`
 * inside `scope` fly into the page's.
 */
export function morphFrom(
	origin: Origin,
	scope: Element | null | undefined,
	itemId: string | null | undefined,
) {
	if (!(scope instanceof HTMLElement) || !itemId) return;
	clearParts();
	clearRadii();
	morphItemId = itemId;
	morphOrigin = origin;
	armed = true;
	tagParts("source", "old", scope);
}

/**
 * Call right before navigating to the video player: `el` (the play button)
 * expands into it, starting from its own colour and corner radius.
 */
export function morphIntoPlayer(el: Element | null | undefined) {
	const button = el instanceof HTMLElement && el.isConnected ? el : null;
	assign(VT_PLAYER, button);
	if (button) {
		const style = getComputedStyle(button);
		rootStyle().setProperty("--vt-player-from", style.backgroundColor);
		rootStyle().setProperty("--vt-player-radius", cornerRadius(button));
	} else {
		rootStyle().removeProperty("--vt-player-from");
		rootStyle().removeProperty("--vt-player-radius");
	}
}

const isVideoPlayer = (pathname: string) =>
	pathname === "/player" || pathname === "/player/";

/** How deep a page sits in the app; moving deeper slides forward. */
const depthOf = (pathname: string) => {
	if (pathname.startsWith("/player")) return 3;
	if (/^\/(item|music\/(album|artist|playlist))\//.test(pathname)) return 2;
	if (pathname.startsWith("/library/")) return 1;
	return 0;
};

const historyIndex = (location: ParsedLocation) =>
	(location.state as { __TSR_index?: number } | undefined)?.__TSR_index;

function navigationType(from: ParsedLocation, to: ParsedLocation) {
	if (isVideoPlayer(to.pathname)) return "player-open";
	if (isVideoPlayer(from.pathname)) return "player-close";

	const fromIndex = historyIndex(from);
	const toIndex = historyIndex(to);
	if (fromIndex !== undefined && toIndex !== undefined && toIndex < fromIndex) {
		return "nav-back";
	}

	const fromDepth = depthOf(from.pathname);
	const toDepth = depthOf(to.pathname);
	if (toDepth < fromDepth) return "nav-back";
	// Item to item (series, season, episode, similar title) is drilling in too.
	if (toDepth > fromDepth || toDepth === 2) return "nav-forward";
	return "nav-lateral";
}

/**
 * Router `defaultViewTransition.types`, called right before the "before"
 * snapshot is taken. Returning false skips the transition.
 */
export function getViewTransitionTypes({
	fromLocation,
	toLocation,
	pathChanged,
}: {
	fromLocation?: ParsedLocation;
	toLocation: ParsedLocation;
	pathChanged: boolean;
}): string[] | false {
	// First load, search-param-only updates (filters, search typing) and
	// hash changes are not navigations worth animating.
	if (!fromLocation || !pathChanged) {
		armed = false;
		return false;
	}

	const type = navigationType(fromLocation, toLocation);

	if (type === "player-open" || type === "player-close") {
		// The page dims (or settles) as a whole around the player.
		clearParts();
		landOn = null;
		if (type === "player-open" && !holders.has(VT_PLAYER)) {
			// No button to grow from: the player zooms in on its own.
			morphIntoPlayer(null);
			rootStyle().setProperty("--vt-player-from", "transparent");
		}
	} else if (armed) {
		// Sources were tagged on click.
		landOn = hasParts("source") ? "target" : null;
	} else if (type === "nav-back") {
		// Leaving the item page: its parts fly back to where they came from.
		clearParts();
		clearRadii();
		tagParts("target", "old");
		landOn = hasParts("target") ? "source" : null;
	} else {
		// Anywhere else the whole page moves together.
		clearParts();
		landOn = null;
	}
	armed = false;
	return [type];
}

/**
 * Tags the new page's shared elements. `onRendered` fires inside the router's
 * view-transition update callback, after React has committed the new route
 * and after scroll restoration, so the browser captures these names in the
 * new snapshot.
 */
export function setupViewTransitions(router: AnyRouter) {
	return router.subscribe("onRendered", ({ toLocation }) => {
		assign(
			VT_PLAYER,
			isVideoPlayer(toLocation.pathname)
				? document.querySelector<HTMLElement>(".video-player")
				: null,
		);
		// The old page is gone: only the new page's elements may hold names.
		const role = landOn;
		landOn = null;
		clearParts();
		if (role) tagParts(role, "new");
	});
}

export const supportsViewTransitions =
	typeof document !== "undefined" && "startViewTransition" in document;

/** Whether a view transition is running, e.g. a page rendering into one. */
export function isViewTransitionActive() {
	try {
		return document.documentElement.matches(":active-view-transition");
	} catch {
		return false;
	}
}

/**
 * `initial` for a page's motion mount fade: the page transition already fades
 * pages in, and fading the live page as well makes it flash empty.
 */
export const pageMountInitial = supportsViewTransitions
	? false
	: { opacity: 0 };

const preloaded = new Map<string, Promise<void>>();
const decoded = new Set<string>();

/** Whether `url` was preloaded and is ready to paint without fading in. */
export const isImageReady = (url: string | null | undefined) =>
	!!url && decoded.has(url);

/**
 * Starts downloading and decoding an image. Resolves once it is ready or after
 * `maxWait` ms, whichever comes first, so a navigation can wait briefly for
 * the images it is about to morph into without stalling on a slow server.
 */
export function preloadImage(
	url: string | null | undefined,
	maxWait = 0,
): Promise<void> {
	if (!url) return Promise.resolve();
	let ready = preloaded.get(url);
	if (!ready) {
		const img = new Image();
		img.decoding = "async";
		img.src = url;
		ready = img.decode().then(
			() => {
				decoded.add(url);
			},
			() => undefined,
		);
		preloaded.set(url, ready);
		// Keep the cache small; the browser's HTTP cache holds the bytes anyway.
		if (preloaded.size > 24) {
			const oldest = preloaded.keys().next().value as string;
			preloaded.delete(oldest);
			decoded.delete(oldest);
		}
	}
	return Promise.race([
		ready,
		new Promise<void>((resolve) => setTimeout(resolve, maxWait)),
	]);
}

/**
 * `ref` for an image that starts hidden and fades in on load: show it at once
 * when it is already decoded (preloaded for a morph), so the transition
 * captures the image instead of an empty box fading in.
 */
export const showIfLoaded = (img: HTMLImageElement | null) => {
	if (img?.complete && img.naturalWidth > 0) {
		img.style.opacity = "1";
	}
};
