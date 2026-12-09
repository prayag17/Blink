import React from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useAppThemeStore } from "@/utils/store/appTheme";
import {
	APP_THEMES,
	type AppThemeDef,
	type AppThemeId,
} from "@/utils/theme/themes";

/** A miniature of the app (sidebar, poster row, accent) in a theme's colors. */
function ThemeMiniature({ def }: { def: AppThemeDef }) {
	return (
		<div
			aria-hidden
			className="flex h-18 w-full overflow-hidden rounded-[10px] border border-white/8"
			style={{
				background: `radial-gradient(90% 80% at 100% 0%, ${def.secondary}55, transparent 70%), ${def.background}`,
			}}
		>
			<div
				className="flex w-[26%] flex-col gap-1 p-1.5"
				style={{ backgroundColor: def.backgroundDark }}
			>
				<div
					className="h-1.5 rounded-sm"
					style={{ backgroundColor: def.accent }}
				/>
				<div
					className="h-1.5 rounded-sm"
					style={{ backgroundColor: def.backgroundLight }}
				/>
				<div
					className="h-1.5 rounded-sm"
					style={{ backgroundColor: def.backgroundLight }}
				/>
			</div>
			<div className="flex grow flex-col gap-1.5 p-1.5">
				<div className="h-[7px] w-[55%] rounded-sm bg-white/75" />
				<div className="flex grow flex-row gap-1">
					{[0, 1, 2].map((i) => (
						<div
							key={i}
							className="flex-1 rounded-sm"
							style={{
								background:
									i === 0
										? `linear-gradient(160deg, ${def.accent}, ${def.secondary})`
										: def.backgroundLight,
							}}
						/>
					))}
				</div>
			</div>
		</div>
	);
}

type ThemePickerProps = { labelledBy?: string };

const ThemePicker = ({ labelledBy }: ThemePickerProps) => {
	const themeId = useAppThemeStore((s) => s.themeId);
	const setThemeId = useAppThemeStore((s) => s.setThemeId);

	return (
		<ToggleGroup
			type="single"
			variant="outline"
			spacing={3}
			value={themeId}
			onValueChange={(value) => value && setThemeId(value as AppThemeId)}
			aria-labelledby={labelledBy}
			aria-label={labelledBy ? undefined : "App theme"}
			className="grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"
		>
			{Object.values(APP_THEMES).map((def) => {
				const selected = def.id === themeId;
				return (
					<ToggleGroupItem
						key={def.id}
						value={def.id}
						aria-label={`${def.name} theme`}
						style={{ "--tile-accent": def.accent } as React.CSSProperties}
						className="h-auto flex-col items-stretch gap-2 rounded-[14px] border-white/8 bg-white/3 p-2 text-foreground data-[state=on]:border-(--tile-accent) data-[state=on]:bg-(--tile-accent)/8 data-[state=on]:ring-1 data-[state=on]:ring-(--tile-accent)"
					>
						<ThemeMiniature def={def} />
						<span className="flex min-h-6 flex-row items-center justify-between px-1">
							<span className="text-sm font-semibold">{def.name}</span>
							{selected && (
								<span
									className="material-symbols-rounded fill text-xl"
									style={{ color: def.accent }}
								>
									check_circle
								</span>
							)}
						</span>
					</ToggleGroupItem>
				);
			})}
		</ToggleGroup>
	);
};

export default ThemePicker;
