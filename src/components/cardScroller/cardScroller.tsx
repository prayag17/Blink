import React, { type ReactNode, useRef, useState } from "react";
import CarouselModule from "react-multi-carousel";
import "react-multi-carousel/lib/styles.css";

// react-multi-carousel is CJS with `exports.default`; Vite 8 hands default imports the whole
// `module.exports`, so unwrap `.default` when present.
const Carousel = ((
	CarouselModule as unknown as { default?: typeof CarouselModule }
).default ?? CarouselModule) as typeof CarouselModule;

import { Button } from "@/components/ui/button";

import "./cardScroller.scss";

// Custom Header + Button Group component
const ScrollerHeader = ({
	onNext,
	onPrevious,
	title,
	headingProps,
	disableDecoration,
	currentSlide = 0,
	isNextDisabled = false,
}: any) => {
	// Basic disable logic for visual feedback
	const isFirst = currentSlide === 0;

	return (
		<div
			className={`card-scroller-header-container ${disableDecoration ? "hidden-decoration" : ""}`}
		>
			<h2
				className="card-scroller-heading text-2xl text-foreground"
				{...headingProps}
			>
				<span className="card-scroller-heading-decoration" />
				{title}
			</h2>

			<div className="card-scroller-controls">
				<Button
					variant="ghost"
					size="icon-round-sm"
					onClick={onPrevious}
					disabled={isFirst}
					className="scroller-nav-btn"
					aria-label={`Previous ${title}`}
				>
					<span className="material-symbols-rounded">chevron_left</span>
				</Button>
				<Button
					variant="ghost"
					size="icon-round-sm"
					onClick={onNext}
					disabled={isNextDisabled}
					className="scroller-nav-btn"
					aria-label={`Next ${title}`}
				>
					<span className="material-symbols-rounded">chevron_right</span>
				</Button>
			</div>
		</div>
	);
};

type CardScrollerProps = {
	children: ReactNode;
	displayCards: number;
	title: string;
	headingProps?: React.ComponentProps<"h2">;
	disableDecoration?: boolean;
	boxProps?: object;
};

export default function CardScroller({
	children,
	displayCards,
	title,
	headingProps,
	disableDecoration = false,
	boxProps,
}: CardScrollerProps) {
	const carouselRef = useRef<any>(null);
	const [currentSlide, setCurrentSlide] = useState(0);
	const [slidesToShow, setSlidesToShow] = useState(displayCards);
	const totalItems = React.Children.count(children);

	const responsive = {
		superLargeDesktop: {
			breakpoint: { max: 4000, min: 3000 },
			items: displayCards + 1,
			slidesToSlide: displayCards + 1,
			partialVisibilityGutter: 40,
		},
		desktop: {
			breakpoint: { max: 3000, min: 925 },
			items: displayCards,
			slidesToSlide: displayCards,
			partialVisibilityGutter: 30,
		},
		tablet: {
			breakpoint: { max: 925, min: 600 },
			items: displayCards - 3,
			slidesToSlide: displayCards - 3,
			partialVisibilityGutter: 20,
		},
		mobile: {
			breakpoint: { max: 600, min: 424 },
			items: displayCards - 5,
			slidesToSlide: displayCards - 5,
			partialVisibilityGutter: 10,
		},
		smallScreen: {
			breakpoint: { max: 424, min: 0 },
			items: 1,
			slidesToSlide: 1,
			partialVisibilityGutter: 10,
		},
	};

	const handleNext = () => {
		if (carouselRef.current) {
			carouselRef.current.next();
		}
	};

	const handlePrevious = () => {
		if (carouselRef.current) {
			carouselRef.current.previous();
		}
	};

	return (
		<div {...boxProps} className="card-scroller-container">
			<ScrollerHeader
				title={title}
				headingProps={headingProps}
				disableDecoration={disableDecoration}
				onNext={handleNext}
				onPrevious={handlePrevious}
				currentSlide={currentSlide}
				isNextDisabled={currentSlide + slidesToShow >= totalItems}
			/>
			<Carousel
				ref={carouselRef}
				swipeable
				draggable
				responsive={responsive}
				arrows={false}
				className="card-scroller"
				customTransition="transform 400ms ease-in-out"
				transitionDuration={400}
				containerClass="card-scroller-track"
				itemClass="card-scroller-item"
				beforeChange={(nextSlide, state) => {
					setCurrentSlide(nextSlide);
					setSlidesToShow(state.slidesToShow);
				}}
			>
				{children}
			</Carousel>
		</div>
	);
}
