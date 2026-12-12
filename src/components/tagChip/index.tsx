import { Link, type LinkProps } from "@tanstack/react-router";
import React from "react";

import "./tagChip.scss";

const TagChip = ({
	label,
	linkProps,
}: {
	label: string;
	linkProps?: LinkProps;
}) => {
	return (
		<Link className="tag" to="/search" search={{ query: label }} {...linkProps}>
			<span className="tag-label text-sm font-light">{label}</span>
		</Link>
	);
};

export default TagChip;
