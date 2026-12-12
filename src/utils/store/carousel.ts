import { shallow } from "zustand/shallow";
import { createWithEqualityFn } from "zustand/traditional";

type CarouselStore = {
	direction: "left" | "right";
	setDirection: (dir: "left" | "right") => void;
	/**
	 * The slide's item, kept across visits so coming back to home shows the
	 * same slide (and the item page can morph back into it).
	 */
	activeItemId: string | null;
	setActiveItemId: (id: string | null) => void;
};
export const useCarouselStore = createWithEqualityFn<CarouselStore>(
	(set) => ({
		direction: "right",
		setDirection: (dir) => set(() => ({ direction: dir })),
		activeItemId: null,
		setActiveItemId: (id) => set(() => ({ activeItemId: id })),
	}),
	shallow,
);
