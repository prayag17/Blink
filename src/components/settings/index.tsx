import {
	Box,
	Divider,
	List,
	ListItem,
	ListItemButton,
	ListItemIcon,
	ListItemText,
	Paper,
	Stack,
	Typography,
} from "@mui/material";
import React, { Children, Fragment, type ReactNode, useId } from "react";

/**
 * Shared building blocks for every settings page, so all pages share one
 * layout: page header → sections → grouped rows.
 */

const SURFACE = "rgb(255 255 255 / 0.035)";
const HAIRLINE = "rgb(255 255 255 / 0.08)";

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
		<Box
			component="main"
			sx={{
				height: "100%",
				overflowY: "auto",
				overflowX: "hidden",
				px: { xs: 2.5, sm: 5 },
				py: { xs: 3, sm: 5 },
			}}
		>
			<Stack spacing={5} sx={{ maxWidth: "48rem", width: "100%", mx: "auto" }}>
				<Stack
					direction="row"
					spacing={2.5}
					sx={{ alignItems: "center", minHeight: "3.5rem" }}
				>
					{media}
					<Box sx={{ flexGrow: 1, minWidth: 0 }}>
						<Typography
							component="h1"
							sx={{
								fontSize: "1.75rem",
								fontWeight: 700,
								letterSpacing: "-0.02em",
								lineHeight: 1.2,
							}}
						>
							{title}
						</Typography>
						{description && (
							<Typography
								variant="body2"
								sx={{ color: "text.secondary", mt: 0.75, maxWidth: "36rem" }}
							>
								{description}
							</Typography>
						)}
					</Box>
					{actions && <Box sx={{ flexShrink: 0 }}>{actions}</Box>}
				</Stack>
				{children}
			</Stack>
		</Box>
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
		<Box component="section" aria-labelledby={title ? id : undefined}>
			{(title || description) && (
				<Box sx={{ mb: 1.5, px: 0.5 }}>
					{title && (
						<Typography
							id={id}
							component="h2"
							sx={{ fontSize: "1.0625rem", fontWeight: 600 }}
						>
							{title}
						</Typography>
					)}
					{description && (
						<Typography
							variant="body2"
							sx={{ color: "text.secondary", mt: 0.25 }}
						>
							{description}
						</Typography>
					)}
				</Box>
			)}
			<Stack spacing={2}>{children}</Stack>
		</Box>
	);
}

/** A sub-heading inside a section, above a group. */
export function SettingsGroupLabel({ children }: { children: ReactNode }) {
	return (
		<Typography
			component="h3"
			sx={{
				fontSize: "0.8125rem",
				fontWeight: 600,
				color: "text.secondary",
				px: 0.5,
				mb: -1,
			}}
		>
			{children}
		</Typography>
	);
}

/** A rounded panel holding rows, separated by hairlines. */
export function SettingsGroup({ children }: { children: ReactNode }) {
	const items = Children.toArray(children).filter(Boolean);
	return (
		<Paper
			variant="outlined"
			sx={{
				bgcolor: SURFACE,
				borderColor: HAIRLINE,
				borderRadius: "14px",
				overflow: "hidden",
				backgroundImage: "none",
			}}
		>
			<List disablePadding>
				{items.map((child, i) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: static row order
					<Fragment key={i}>
						{i > 0 && <Divider component="li" sx={{ borderColor: HAIRLINE }} />}
						{child}
					</Fragment>
				))}
			</List>
		</Paper>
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
			<ListItemIcon sx={{ minWidth: 0, mr: 2, color: "text.secondary" }}>
				<Box
					component="span"
					className="material-symbols-rounded"
					sx={{ fontSize: 22 }}
				>
					{icon}
				</Box>
			</ListItemIcon>
		));

	const text = (
		<ListItemText
			sx={{ my: 0, flex: stacked ? "none" : "1 1 auto", minWidth: 0 }}
			primary={title}
			secondary={description}
			slotProps={{
				primary: {
					id: labelId,
					sx: { fontSize: "0.9375rem", fontWeight: 500 },
				},
				secondary: {
					id: descriptionId,
					sx: { fontSize: "0.8125rem", mt: 0.25, maxWidth: "32rem" },
				},
			}}
		/>
	);

	const controlNode =
		typeof control === "function"
			? control({ labelId, descriptionId })
			: control;

	const rowSx = {
		px: 2.5,
		py: 1.75,
		gap: stacked ? 1.25 : 3,
		minHeight: "4rem",
		flexDirection: stacked ? "column" : "row",
		alignItems: stacked ? "stretch" : "center",
	} as const;

	if (onClick) {
		return (
			<ListItem disablePadding>
				<ListItemButton onClick={onClick} disabled={disabled} sx={rowSx}>
					{leadingNode}
					{text}
					{trailingIcon && (
						<Box
							component="span"
							className="material-symbols-rounded"
							sx={{ color: "text.secondary", fontSize: 20 }}
						>
							{trailingIcon}
						</Box>
					)}
				</ListItemButton>
			</ListItem>
		);
	}

	return (
		<ListItem sx={rowSx}>
			{stacked ? (
				<Stack direction="row" sx={{ alignItems: "center" }}>
					{leadingNode}
					{text}
				</Stack>
			) : (
				<>
					{leadingNode}
					{text}
				</>
			)}
			{controlNode && (
				<Box
					sx={{
						flexShrink: 0,
						display: "flex",
						alignItems: "center",
						justifyContent: stacked ? "flex-start" : "flex-end",
						gap: 1,
						maxWidth: stacked ? "none" : "60%",
					}}
				>
					{controlNode}
				</Box>
			)}
		</ListItem>
	);
}
