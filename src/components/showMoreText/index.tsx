import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/i18n";

const ShowMoreText = ({
	content,
	collapsedLines,
	extraProps,
}: {
	content: string;
	collapsedLines: number;
	extraProps?: Record<string, any>;
}) => {
	const { t } = useTranslation();
	const [displayFull, setDisplayFull] = useState(false);
	const [isOverflowing, setIsOverflowing] = useState(false);
	const textRef = useRef<HTMLParagraphElement>(null);

	useEffect(() => {
		if (textRef.current) {
			setIsOverflowing(
				textRef.current.offsetHeight < textRef.current.scrollHeight,
			);
		}
	}, []);
	return (
		<div
			{...extraProps}
			className="flex flex-col items-end gap-4 opacity-80"
		>
			<p
				ref={textRef}
				key={displayFull ? "full" : "collapsed"}
				className="w-full overflow-hidden text-sm font-light text-ellipsis"
				style={{
					display: "-webkit-box",
					WebkitLineClamp: displayFull ? "none" : (collapsedLines ?? 2),
					WebkitBoxOrient: "vertical",
				}}
			>
				{content}
			</p>
			{content.length > 0 && isOverflowing && (
				<Button
					variant="outline"
					onClick={() => setDisplayFull((state) => !state)}
				>
					{displayFull ? t("common.showLess") : t("common.showMore")}
				</Button>
			)}
		</div>
	);
};
export default ShowMoreText;
