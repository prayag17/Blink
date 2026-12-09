import { createLink } from "@tanstack/react-router";
import React, { forwardRef, type ReactNode } from "react";
import { Item, ItemContent, ItemMedia, ItemTitle } from "@/components/ui/item";
import { cn } from "@/lib/utils";

interface ListItemLinkProps extends React.ComponentPropsWithoutRef<"a"> {
	icon?: ReactNode;
	primary: string;
}

const CreatedListItemLink = forwardRef<HTMLAnchorElement, ListItemLinkProps>(
	({ icon, primary, className, ...props }, ref) => (
		<Item asChild size="sm" className={cn("list-item-link", className)}>
			<a ref={ref} {...props}>
				<ItemMedia>
					<span className="material-symbols-rounded">{icon}</span>
				</ItemMedia>
				<ItemContent>
					<ItemTitle className="list-item-link-label">{primary}</ItemTitle>
				</ItemContent>
			</a>
		</Item>
	),
);

const ListItemLink = createLink(CreatedListItemLink);

export default ListItemLink;
