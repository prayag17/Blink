import React, {
	type CSSProperties,
	type ImgHTMLAttributes,
	type ReactNode,
	type Ref,
	type SyntheticEvent,
	useCallback,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { BlurhashCanvas } from "react-blurhash";
import { useInView } from "react-intersection-observer";
import { cn } from "@/lib/utils";
import { isImageReady, isViewTransitionActive } from "@/utils/viewTransition";
import "./image.scss";

/** Device pixels the image is shown at, rounded up to `SIZE_STEP`. */
export type ImageSize = { width: number; height: number };

/**
 * A URL, or a function that builds one for the size the image is shown at.
 * The function is only called once the box has been measured.
 */
export type ImageSource =
	| string
	| null
	| undefined
	| ((size: ImageSize) => string | null | undefined);

export type ImageAnimation = "zoom" | "fade" | "none";

interface BaseImageProps
	extends Omit<
		ImgHTMLAttributes<HTMLImageElement>,
		"src" | "srcSet" | "className" | "style" | "ref" | "loading"
	> {
	alt: string;
	imgRef?: Ref<HTMLImageElement>;
	/** `object-fit` of the image. Default "cover" for the fill layout. */
	fit?: "cover" | "contain";
	/** `object-position` of the image. */
	position?: CSSProperties["objectPosition"];
	/** How the image appears once loaded. Default "zoom" (fade and settle). */
	animation?: ImageAnimation;
	/** Loads right away at high priority instead of lazily. */
	priority?: boolean;
	/**
	 * Fades in even when the image is already loaded (cached), as when one
	 * image replaces another. Off, a cached image shows at once (cards
	 * scrolling back into view). Either way it shows at once while a view
	 * transition runs, so the transition captures it.
	 */
	animateCached?: boolean;
}

/**
 * The default layout: a wrapper that fills its parent (or whatever
 * `className` makes it), with the image covering it.
 */
export interface FillImageProps extends BaseImageProps {
	layout?: "fill";
	src: ImageSource;
	/** Classes for the wrapper. */
	className?: string;
	/** Style for the wrapper. */
	style?: CSSProperties;
	imgClassName?: string;
	/** Shown blurred behind the image while it loads. */
	blurhash?: string | null;
	/** Shown when there is no URL or the image fails to load. */
	fallback?: ReactNode;
	/**
	 * Removes the `<img>` while the image is off screen, which frees its
	 * decoded pixels. Use it for long lists and grids, such as cards.
	 */
	hideWhenOutOfView?: boolean;
	/** How far outside the viewport an image counts as in view. */
	rootMargin?: string;
}

/**
 * A bare `<img>` sized by its own CSS (`width: auto`, `max-height`, …), for
 * images whose box depends on the image, such as logos. It has no box to
 * measure, so `src` is a plain URL.
 */
export interface IntrinsicImageProps extends BaseImageProps {
	layout: "intrinsic";
	src: string | null | undefined;
	/** Classes for the `<img>`. */
	className?: string;
	/** Style for the `<img>`. */
	style?: CSSProperties;
	/** Rendered in place of the image when there is no URL or it fails. */
	fallback?: ReactNode;
}

export type ImageProps = FillImageProps | IntrinsicImageProps;

const SIZE_STEP = 100;
const MAX_SIZE = 3840;

/** Rounds up so small layout changes reuse the same URL (and cache entry). */
const toRequestSize = (cssPx: number) => {
	if (cssPx <= 0) return 0;
	const px = cssPx * (window.devicePixelRatio || 1);
	return Math.min(MAX_SIZE, Math.ceil(px / SIZE_STEP) * SIZE_STEP);
};

/**
 * The size to request for the element's box. It only grows: a box that
 * shrinks keeps the larger image instead of downloading a smaller one.
 */
function useRequestSize(
	ref: React.RefObject<HTMLElement | null>,
	enabled: boolean,
) {
	const [size, setSize] = useState<ImageSize | null>(null);

	// A layout effect, so the first URL is known before the first paint: a
	// card a poster is morphing back into must show its image at once.
	useLayoutEffect(() => {
		const el = ref.current;
		if (!enabled || !el) return;

		const update = (width: number, height: number) => {
			setSize((prev) => {
				const next = {
					width: Math.max(prev?.width ?? 0, toRequestSize(width)),
					height: Math.max(prev?.height ?? 0, toRequestSize(height)),
				};
				if (!next.width && !next.height) return prev;
				if (prev?.width === next.width && prev?.height === next.height) {
					return prev;
				}
				return next;
			});
		};

		// offset* ignore transforms (press feedback, morphs), unlike getBoundingClientRect.
		update(el.offsetWidth, el.offsetHeight);
		const observer = new ResizeObserver(([entry]) => {
			const box = entry.borderBoxSize?.[0];
			if (box) update(box.inlineSize, box.blockSize);
			else update(entry.contentRect.width, entry.contentRect.height);
		});
		observer.observe(el);
		return () => observer.disconnect();
	}, [enabled]);

	return size;
}

/** An image that is ready to paint without loading or decoding. */
const isPaintable = (img: HTMLImageElement) =>
	img.complete && img.naturalWidth > 0;

type Status = "loading" | "loaded" | "error";

const NOT_LOADED = { status: "loading", instant: false } as const;
const READY_ON_MOUNT = { status: "loaded", instant: true } as const;

/**
 * Load state of an `<img>` showing `url`, and the props that drive it and
 * its load-in animation.
 */
function useImageLoad({
	url,
	mounted,
	imgRef,
	onLoad,
	onError,
	animation,
	priority,
	fit,
	position,
	animateCached,
}: {
	url: string | null;
	/** Whether the `<img>` is rendered. */
	mounted: boolean;
	imgRef: Ref<HTMLImageElement> | undefined;
	onLoad: ImgHTMLAttributes<HTMLImageElement>["onLoad"];
	onError: ImgHTMLAttributes<HTMLImageElement>["onError"];
	animation: ImageAnimation;
	priority: boolean;
	fit: BaseImageProps["fit"];
	position: BaseImageProps["position"];
	animateCached: boolean;
}) {
	const [{ status, instant }, setLoad] = useState<{
		status: Status;
		/** Shown without the fade because it was ready when mounted. */
		instant: boolean;
	}>(NOT_LOADED);

	// A remounted <img> starts over. A new URL replacing a shown image keeps
	// it on screen (the browser swaps once the new one loads); after an
	// error, the new URL gets a fresh try.
	const [prev, setPrev] = useState({ mounted, url });
	if (prev.mounted !== mounted || prev.url !== url) {
		setPrev({ mounted, url });
		if (!mounted || status === "error") setLoad(NOT_LOADED);
	}

	const ref = useCallback(
		(img: HTMLImageElement | null) => {
			if (typeof imgRef === "function") imgRef(img);
			else if (imgRef) imgRef.current = img;
			if (img && animateCached && !isViewTransitionActive()) {
				// Resolve its hidden style now: a cached image's load event can
				// come before the browser has styled it, and then revealing it
				// would not transition.
				void getComputedStyle(img).opacity;
				return;
			}
			if (
				img &&
				(isPaintable(img) || isImageReady(img.currentSrc || img.src))
			) {
				// Show it in this frame, so a view transition captures the image
				// rather than an empty box about to fade in. Only before it has
				// loaded: a ref re-run mid-fade must not cut the fade short.
				setLoad((s) => (s.status === "loading" ? READY_ON_MOUNT : s));
			}
		},
		[imgRef, animateCached],
	);

	const imgProps = {
		ref,
		loading: priority ? "eager" : "lazy",
		fetchPriority: priority ? "high" : undefined,
		decoding: "async",
		"data-state": status,
		"data-animation": animation,
		"data-instant": instant || undefined,
		onLoad: (e: SyntheticEvent<HTMLImageElement, Event>) => {
			setLoad((s) =>
				s.status === "loaded" ? s : { status: "loaded", instant: false },
			);
			onLoad?.(e);
		},
		onError: (e: SyntheticEvent<HTMLImageElement, Event>) => {
			setLoad({ status: "error", instant: false });
			onError?.(e);
		},
	} as const;

	const fitStyle: CSSProperties = {
		...(fit && { objectFit: fit }),
		...(position !== undefined && { objectPosition: position }),
	};

	return { status, imgProps, fitStyle };
}

function FillImage({
	src,
	alt,
	className,
	style,
	imgClassName,
	imgRef,
	fit = "cover",
	position,
	blurhash,
	fallback,
	animation = "zoom",
	hideWhenOutOfView = false,
	rootMargin = "300px",
	priority = false,
	animateCached = false,
	onLoad,
	onError,
	layout: _layout,
	...rest
}: FillImageProps) {
	const wrapperRef = useRef<HTMLDivElement | null>(null);
	const { ref: inViewRef, inView } = useInView({
		rootMargin,
		skip: !hideWhenOutOfView,
	});
	const visible = !hideWhenOutOfView || inView;

	const setWrapperRef = useCallback(
		(el: HTMLDivElement | null) => {
			wrapperRef.current = el;
			inViewRef(el);
		},
		[inViewRef],
	);

	const size = useRequestSize(wrapperRef, typeof src === "function");
	const url =
		typeof src === "function"
			? size
				? (src(size) ?? null)
				: null
			: (src ?? null);
	const showImg = visible && !!url;

	const { status, imgProps, fitStyle } = useImageLoad({
		url,
		mounted: showImg,
		imgRef,
		onLoad,
		onError,
		animation,
		priority,
		fit,
		position,
		animateCached,
	});

	return (
		<div
			ref={setWrapperRef}
			className={cn("blink-image", className)}
			style={style}
			data-state={showImg ? status : "empty"}
		>
			{/* Stays under the image while it fades in. */}
			{blurhash && visible && status !== "error" && (
				<BlurhashCanvas
					hash={blurhash}
					width={32}
					height={32}
					className="blink-image-placeholder"
					aria-hidden
				/>
			)}
			{showImg && (
				<img
					{...rest}
					{...imgProps}
					src={url}
					alt={alt}
					className={cn("blink-image-img", imgClassName)}
					style={fitStyle}
				/>
			)}
			{fallback && (!url || status === "error") && (
				<div className="blink-image-fallback">{fallback}</div>
			)}
		</div>
	);
}

function IntrinsicImage({
	src,
	alt,
	className,
	style,
	imgRef,
	fit,
	position,
	fallback,
	animation = "zoom",
	priority = false,
	animateCached = false,
	onLoad,
	onError,
	layout: _layout,
	...rest
}: IntrinsicImageProps) {
	const url = src ?? null;
	const { status, imgProps, fitStyle } = useImageLoad({
		url,
		mounted: !!url,
		imgRef,
		onLoad,
		onError,
		animation,
		priority,
		fit,
		position,
		animateCached,
	});

	if (!url || (status === "error" && fallback)) return <>{fallback}</>;

	return (
		<img
			{...rest}
			{...imgProps}
			src={url}
			alt={alt}
			className={cn("blink-image-img", className)}
			style={{ ...fitStyle, ...style }}
		/>
	);
}

/**
 * The app's standard image: fades in once it has loaded, requests only the
 * size it is shown at (fill layout with a `src` function), and can drop the
 * image while it is off screen (`hideWhenOutOfView`).
 */
export function Image(props: ImageProps) {
	return props.layout === "intrinsic" ? (
		<IntrinsicImage {...props} />
	) : (
		<FillImage {...props} />
	);
}

export default Image;
