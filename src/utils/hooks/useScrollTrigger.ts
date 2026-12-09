import { useEffect, useState } from "react";

/**
 * True once the window has scrolled past `threshold` pixels.
 * Replaces MUI's useScrollTrigger({ disableHysteresis: true }).
 */
export default function useScrollTrigger(threshold = 100) {
	const [triggered, setTriggered] = useState(
		() => typeof window !== "undefined" && window.scrollY > threshold,
	);

	useEffect(() => {
		const onScroll = () => setTriggered(window.scrollY > threshold);
		onScroll();
		window.addEventListener("scroll", onScroll, { passive: true });
		return () => window.removeEventListener("scroll", onScroll);
	}, [threshold]);

	return triggered;
}
