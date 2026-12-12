import React, { Children, type ReactNode, useId } from "react";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemMedia,
	ItemSeparator,
	ItemTitle,
} from "@/components/ui/item";
import { cn } from "@/lib/utils";

/**
 * Shared building blocks for every settings page, so all pages share one
 * layout: page header → sections → grouped rows.
 */

type SettingsPageProps = {
	title: ReactNode;
	description?: ReactNode;
	/** Shown at the leading edge of the header, e.g. an app icon. */
	media?: ReactNode;
	/** Shown at the trailing edge of the header, e.g. a save status. */
	actions?: ReactNode;
	children: ReactNode;
};

export function SettingsPage({
	title,
	description,
	media,
	actions,
	children,
}: SettingsPageProps) {
	return (
		<main className="h-full overflow-x-hidden overflow-y-auto px-5 py-6 sm:px-10 sm:py-10">
			<div className="mx-auto flex w-full max-w-3xl flex-col gap-10">
				<div className="flex min-h-14 flex-row items-center gap-5">
					{media}
					<div className="min-w-0 grow">
						<h1 className="text-[1.75rem] leading-tight font-bold tracking-[-0.02em]">
							{title}
						</h1>
						{description && (
							<p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
								{description}
							</p>
						)}
					</div>
					{actions && <div className="shrink-0">{actions}</div>}
				</div>
				{children}
			</div>
		</main>
	);
}

type SettingsSectionProps = {
	title?: ReactNode;
	description?: ReactNode;
	children: ReactNode;
};

export function SettingsSection({
	title,
	description,
	children,
}: SettingsSectionProps) {
	const id = useId();
	return (
		<section aria-labelledby={title ? id : undefined}>
			{(title || description) && (
				<div className="mb-3 px-1">
					{title && (
						<h2 id={id} className="text-[1.0625rem] font-semibold">
							{title}
						</h2>
					)}
					{description && (
						<p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
					)}
				</div>
			)}
			<div className="flex flex-col gap-4">{children}</div>
		</section>
	);
}

/** A sub-heading inside a section, above a group. */
export function SettingsGroupLabel({ children }: { children: ReactNode }) {
	return (
		<h3 className="-mb-2 px-1 text-[0.8125rem] font-semibold text-muted-foreground">
			{children}
		</h3>
	);
}

/** A rounded panel holding rows, separated by hairlines. */
export function SettingsGroup({ children }: { children: ReactNode }) {
	const items = Children.toArray(children).filter(Boolean);
	return (
		<ul className="flex flex-col overflow-hidden rounded-[14px] border border-white/8 bg-white/[0.035]">
			{items.map((child, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: static row order
				<li key={i}>
					{i > 0 && <ItemSeparator className="my-0 bg-white/8" />}
					{child}
				</li>
			))}
		</ul>
	);
}

type SettingsRowProps = {
	title: ReactNode;
	description?: ReactNode;
	/** Material Symbols icon name. */
	icon?: string;
	/** Leading element instead of an icon, e.g. an Avatar. */
	leading?: ReactNode;
	/**
	 * The control. Receives ids so it can be labelled by the row:
	 * pass `labelId` to `aria-labelledby` and `descriptionId` to `aria-describedby`.
	 */
	control?:
		| ReactNode
		| ((ids: { labelId: string; descriptionId?: string }) => ReactNode);
	/** Stack the control under the text instead of beside it. */
	stacked?: boolean;
	/** Makes the whole row a button (e.g. a link or navigation row). */
	onClick?: () => void;
	/** Trailing icon for clickable rows. */
	trailingIcon?: string;
	disabled?: boolean;
};

export function SettingsRow({
	title,
	description,
	icon,
	leading,
	control,
	stacked,
	onClick,
	trailingIcon,
	disabled,
}: SettingsRowProps) {
	const id = useId();
	const labelId = `${id}-label`;
	const descriptionId = description ? `${id}-desc` : undefined;

	const leadingNode =
		leading ??
		(icon && (
			<ItemMedia className="mr-1.5 text-muted-foreground">
				<span className="material-symbols-rounded text-[22px]">{icon}</span>
			</ItemMedia>
		));

	const text = (
		<ItemContent className={cn("min-w-0", stacked && "flex-none")}>
			<ItemTitle id={labelId} className="line-clamp-none text-[0.9375rem]">
				{title}
			</ItemTitle>
			{description && (
				<ItemDescription
					id={descriptionId}
					className="line-clamp-none max-w-lg text-[0.8125rem]"
				>
					{description}
				</ItemDescription>
			)}
		</ItemContent>
	);

	const controlNode =
		typeof control === "function"
			? control({ labelId, descriptionId })
			: control;

	const rowClassName = cn(
		"min-h-16 rounded-none px-5 py-3.5",
		stacked ? "flex-col items-stretch gap-2.5" : "flex-nowrap gap-6",
	);

	if (onClick) {
		return (
			<Item asChild className={cn(rowClassName, "text-left hover:bg-muted")}>
				<button type="button" onClick={onClick} disabled={disabled}>
					{leadingNode}
					{text}
					{trailingIcon && (
						<span className="material-symbols-rounded text-xl text-muted-foreground">
							{trailingIcon}
						</span>
					)}
				</button>
			</Item>
		);
	}

	return (
		<Item className={rowClassName}>
			{stacked ? (
				<div className="flex flex-row items-center">
					{leadingNode}
					{text}
				</div>
			) : (
				<>
					{leadingNode}
					{text}
				</>
			)}
			{controlNode && (
				<ItemActions
					className={cn(
						"shrink-0",
						stacked ? "max-w-none justify-start" : "max-w-[60%] justify-end",
					)}
				>
					{controlNode}
				</ItemActions>
			)}
		</Item>
	);
}
