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
 *  - shared elements: the card a user clicked morphs into the item page
 *    poster (and back), and the play button morphs into the video player.
 *
 * A shared-element name may only be on one element per snapshot, and the
 * same item can appear in several carousels, so names are never rendered
 * statically. Each name is held by at most one element at a time, assigned
 * right before the old snapshot (on click) and right before the new one
 * (`onRendered`). Elements carry a `data-vt-name` attribute; the CSS only turns
 * it into a `view-transition-name` while a transition is running, so a named
 * element never acts as a backdrop root (which would break glass effects).
 */

export const VT_HERO = "item-hero";
export const VT_PLAYER = "player-surface";

type SharedName = typeof VT_HERO | typeof VT_PLAYER;

const holders = new Map<SharedName, HTMLElement>();

/** Give `name` to `el`, taking it away from whichever element had it. */
function assign(name: SharedName, el: HTMLElement | null | undefined) {
	const previous = holders.get(name);
	if (previous && previous !== el) {
		delete previous.dataset.vtName;
	}
	if (el) {
		el.dataset.vtName = name;
		holders.set(name, el);
	} else {
		holders.delete(name);
	}
}

/** The item whose poster is (or was last) the shared hero element. */
let heroItemId: string | null = null;
/** Whether the next navigation was started by clicking the tagged card. */
let heroArmed = false;

export const getHeroItemId = () => heroItemId;

/**
 * Call right before navigating from a card or thumbnail to an item page: the
 * element morphs into the page's `[data-vt-hero]` poster.
 */
export function morphFromCard(
	el: Element | null | undefined,
	itemId: string | null | undefined,
) {
	if (!(el instanceof HTMLElement) || !itemId) return;
	heroItemId = itemId;
	heroArmed = true;
	assign(VT_HERO, el);
}

/**
 * Call right before navigating to the video player: `el` (the play button)
 * expands into it, starting from its own colour and corner radius.
 */
export function morphIntoPlayer(el: Element | null | undefined) {
	const button = el instanceof HTMLElement && el.isConnected ? el : null;
	assign(VT_PLAYER, button);
	const root = document.documentElement.style;
	if (button) {
		const style = getComputedStyle(button);
		root.setProperty("--vt-player-from", style.backgroundColor);
		root.setProperty("--vt-player-radius", style.borderTopLeftRadius);
	} else {
		root.removeProperty("--vt-player-from");
		root.removeProperty("--vt-player-radius");
	}
}

/**
 * A card the hero landed on when coming back stays tagged so it can be found
 * again, but it should only fly when it is the card that was clicked.
 */
function disarmStaleHero() {
	const holder = holders.get(VT_HERO);
	if (!heroArmed && holder?.hasAttribute("data-vt-card")) {
		assign(VT_HERO, null);
	}
	heroArmed = false;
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

/** Router `defaultViewTransition.types`: returning false skips the transition. */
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
	if (!fromLocation || !pathChanged) return false;

	// Runs right before the "before" snapshot is taken.
	disarmStaleHero();
	if (isVideoPlayer(toLocation.pathname) && !holders.has(VT_PLAYER)) {
		// No button to grow from: the player zooms in on its own.
		morphIntoPlayer(null);
		document.documentElement.style.setProperty(
			"--vt-player-from",
			"transparent",
		);
	}

	const from = fromLocation.pathname;
	const to = toLocation.pathname;

	if (isVideoPlayer(to)) return ["player-open"];
	if (isVideoPlayer(from)) return ["player-close"];

	const fromIndex = historyIndex(fromLocation);
	const toIndex = historyIndex(toLocation);
	if (fromIndex !== undefined && toIndex !== undefined && toIndex < fromIndex) {
		return ["nav-back"];
	}

	const fromDepth = depthOf(from);
	const toDepth = depthOf(to);
	if (toDepth < fromDepth) return ["nav-back"];
	// Item to item (series, season, episode, similar title) is drilling in too.
	if (toDepth > fromDepth || toDepth === 2) return ["nav-forward"];
	return ["nav-lateral"];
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

/** The element in the newly rendered page that the hero should land on. */
function findHeroTarget(): HTMLElement | null {
	if (!heroItemId) return null;
	const id = CSS.escape(heroItemId);
	const poster = document.querySelector<HTMLElement>(`[data-vt-hero="${id}"]`);
	if (poster) return poster;
	// Going back to a list: land on the item's card, if one is on screen.
	for (const card of document.querySelectorAll<HTMLElement>(
		`[data-vt-card="${id}"]`,
	)) {
		if (isInViewport(card)) return card;
	}
	return null;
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
		assign(VT_HERO, findHeroTarget());
	});
}

export const supportsViewTransitions =
	typeof document !== "undefined" && "startViewTransition" in document;

/**
 * `initial` for a page's motion mount fade: the page transition already fades
 * pages in, and fading the live page as well makes it flash empty.
 */
export const pageMountInitial = supportsViewTransitions
	? false
	: { opacity: 0 };

const preloaded = new Map<string, Promise<void>>();

/**
 * Starts downloading and decoding an image. Resolves once it is ready or after
 * `maxWait` ms, whichever comes first, so a navigation can wait briefly for
 * the poster it is about to morph into without stalling on a slow server.
 */
export function preloadImage(url: string, maxWait = 0): Promise<void> {
	let ready = preloaded.get(url);
	if (!ready) {
		const img = new Image();
		img.decoding = "async";
		img.src = url;
		ready = img.decode().catch(() => undefined);
		preloaded.set(url, ready);
		// Keep the cache small; the browser's HTTP cache holds the bytes anyway.
		if (preloaded.size > 24) {
			preloaded.delete(preloaded.keys().next().value as string);
		}
	}
	return Promise.race([
		ready,
		new Promise<void>((resolve) => setTimeout(resolve, maxWait)),
	]);
}
