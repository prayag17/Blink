import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import React, { useEffect, useRef, useState } from "react";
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
	const textRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (textRef.current) {
			if (textRef.current.offsetHeight < textRef.current.scrollHeight) {
				setIsOverflowing(true);
			} else {
				setIsOverflowing(false);
			}
			// textRef.current.
		}
	}, []);
	return (
		<div
			className="flex flex-column"
			{...extraProps}
			style={{
				alignItems: "flex-end",
				gap: "1em",
				opacity: 0.8,
			}}
		>
			<Typography
				ref={textRef}
				key={displayFull ? "full" : "collapsed"}
				style={{
					display: "-webkit-box",
					textOverflow: "ellipsis",
					overflow: "hidden",
					WebkitLineClamp: displayFull ? "none" : (collapsedLines ?? 2),
					WebkitBoxOrient: "vertical",
					width: "100%",
				}}
				variant="subtitle2"
				sx={{
					fontWeight: 300,
				}}
			>
				{content}
			</Typography>
			{content.length > 0 && isOverflowing && (
				<Button
					//@ts-ignore
					color="white"
					variant="outlined"
					onClick={() => setDisplayFull((state) => !state)}
					// key={displayFull}
				>
					{displayFull ? t("common.showLess") : t("common.showMore")}
				</Button>
			)}
		</div>
	);
};
export default ShowMoreText;
