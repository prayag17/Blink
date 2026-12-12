import { motion, useScroll, useTransform } from "motion/react";
import React, {
	type ReactNode,
	type RefObject,
	useEffect,
	useState,
} from "react";
import Image from "@/components/image";

interface ItemBackdropProps {
	targetRef: RefObject<HTMLElement | null>;
	backdropSrc?: string;
	fallbackSrc: string;
	alt: string;
	distance?: number; // parallax distance
	className?: string;
	onLoad?: (e: React.SyntheticEvent<HTMLImageElement>) => void;
}

/** A little longer than the image's fade-in (image.scss). */
const FADE_MS = 450;

/** Moves the backdrop with the page's scroll. */
function ParallaxLayer({
	targetRef,
	distance,
	className,
	children,
}: {
	targetRef: RefObject<HTMLElement | null>;
	distance: number;
	className: string;
	children: ReactNode;
}) {
	const { scrollYProgress } = useScroll({
		target: targetRef,
		offset: ["start start", "60vh start"],
	});
	const y = useTransform(scrollYProgress, [0, 1], [-distance, distance]);
	return (
		<motion.div className={className} style={{ y }}>
			{children}
		</motion.div>
	);
}

function StaticLayer({
	className,
	children,
}: {
	targetRef: RefObject<HTMLElement | null>;
	distance: number;
	className: string;
	children: ReactNode;
}) {
	return <div className={className}>{children}</div>;
}

type BackdropLayer = { key: number; src: string };

/**
 * ItemBackdrop delays applying motion-driven parallax until after mount
 * to avoid hydration timing errors ("Target ref is defined but not hydrated").
 * It accepts a scroll container ref from the parent; if the ref is not yet
 * attached, it renders a static backdrop to prevent motion from touching an
 * unhydrated DOM node.
 *
 * A new backdrop (another season) fades in over the current one, which stays
 * until the new one has loaded and faded in: no gap on a slow load, and no
 * dip in the middle of the crossfade. The first backdrop shows at once when
 * it was preloaded for a view transition (the URL must match).
 */
export function ItemBackdrop({
	targetRef,
	backdropSrc,
	fallbackSrc,
	alt,
	distance = 50,
	className = "item-hero-backdrop",
	onLoad,
}: ItemBackdropProps) {
	const src = backdropSrc || fallbackSrc;
	const [ready, setReady] = useState(false);
	// Poll a few animation frames until the target ref hydrates to avoid premature motion initialization.
	useEffect(() => {
		if (ready) return;
		let frame = 0;
		let raf: number;
		const tick = () => {
			if (targetRef.current || frame > 5) {
				setReady(true);
				return;
			}
			frame++;
			raf = requestAnimationFrame(tick);
		};
		tick();
		return () => cancelAnimationFrame(raf);
	}, [targetRef, ready]);

	// Bottom to top; the last is the current backdrop.
	const [layers, setLayers] = useState<BackdropLayer[]>(() => [
		{ key: 0, src },
	]);
	const top = layers[layers.length - 1];
	if (top.src !== src) {
		setLayers([...layers, { key: top.key + 1, src }]);
	}

	/** Once `key`'s image has faded in, drop the layers under it. */
	const handleLoaded = (key: number) => {
		setTimeout(
			() => setLayers((current) => current.filter((l) => l.key >= key)),
			FADE_MS,
		);
	};

	// Static until the scroll target is attached.
	const Layer = ready ? ParallaxLayer : StaticLayer;

	return (
		<>
			{layers.map((layer) => (
				<Layer
					key={layer.key}
					targetRef={targetRef}
					distance={distance}
					className={className}
				>
					<Image
						src={layer.src}
						alt={alt}
						position="top"
						animation="fade"
						priority
						// The first one may be preloaded for a morph; later ones
						// replace a backdrop and always fade in.
						animateCached={layer.key > 0}
						onLoad={(e) => {
							handleLoaded(layer.key);
							onLoad?.(e);
						}}
					/>
				</Layer>
			))}
		</>
	);
}

export default ItemBackdrop;
