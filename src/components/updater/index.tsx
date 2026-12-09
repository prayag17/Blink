import { useRouterState } from "@tanstack/react-router";
import { relaunch } from "@tauri-apps/plugin-process";
import { open } from "@tauri-apps/plugin-shell";
import { check, type Update } from "@tauri-apps/plugin-updater";
import React, { useCallback, useEffect, useId, useState } from "react";
import { toast } from "sonner";
import blinkIcon from "@/assets/icon.svg";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

type Phase = "idle" | "downloading" | "installing";

const formatMB = (bytes: number) => (bytes / 1024 / 1024).toFixed(1);

/**
 * Non-blocking update card, shown top-right on launch when a newer version
 * exists. Stays out of the way: never over the video player, and Blink stays
 * usable while the update downloads.
 */
export default function Updater() {
	const titleId = useId();
	const [update, setUpdate] = useState<Update | null>(null);
	const [dismissed, setDismissed] = useState(false);
	const [phase, setPhase] = useState<Phase>("idle");
	const [downloaded, setDownloaded] = useState(0);
	const [total, setTotal] = useState(0);
	const onPlayer = useRouterState({
		select: (s) => s.location.pathname.startsWith("/player"),
	});

	useEffect(() => {
		let cancelled = false;
		check()
			.then((result) => {
				if (!cancelled && result) setUpdate(result);
			})
			.catch((error) => console.error("Failed to check for updates", error));
		return () => {
			cancelled = true;
		};
	}, []);

	const install = useCallback(async () => {
		if (!update) return;
		setDownloaded(0);
		setTotal(0);
		setPhase("downloading");
		try {
			await update.downloadAndInstall((e) => {
				if (e.event === "Started") setTotal(e.data.contentLength ?? 0);
				else if (e.event === "Progress")
					setDownloaded((s) => s + e.data.chunkLength);
				else setPhase("installing");
			});
			// On Windows the installer closes Blink before this point.
			await relaunch();
		} catch (error) {
			console.error(error);
			toast.error(`Couldn't update Blink. ${error}`);
			setPhase("idle");
		}
	}, [update]);

	if (!update || dismissed || (onPlayer && phase === "idle")) return null;

	const busy = phase !== "idle";
	const percent =
		total > 0 ? Math.min(100, Math.round((downloaded / total) * 100)) : null;

	let status: React.ReactNode;
	if (phase === "installing") status = "Installing. Blink will restart.";
	else if (phase === "downloading")
		status =
			total > 0
				? `${formatMB(downloaded)} of ${formatMB(total)} MB`
				: "Downloading…";
	else
		status = (
			<>
				You have {update.currentVersion}.{" "}
				<button
					type="button"
					onClick={() =>
						open(
							`https://github.com/prayag17/Blink/releases/tag/v${update.version}`,
						)
					}
					className="cursor-pointer text-foreground underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
				>
					What's new
				</button>
			</>
		);

	return (
		<section
			aria-labelledby={titleId}
			className="surface-glass fixed top-18 right-4 z-(--z-overlay) w-[min(22rem,calc(100vw-2rem))] rounded-xl p-4 text-popover-foreground animate-in fade-in slide-in-from-top-2 duration-300 motion-reduce:animate-none"
		>
			<div className="flex gap-3">
				<img src={blinkIcon} alt="" className="mt-0.5 size-9 shrink-0" />
				<div className="flex min-w-0 flex-1 flex-col gap-0.5">
					<h2 id={titleId} className="text-sm font-semibold">
						Version {update.version} is available
					</h2>
					<p
						className="text-xs text-muted-foreground tabular-nums"
						aria-live="polite"
					>
						{status}
					</p>
				</div>
				{!busy && (
					<Button
						variant="ghost"
						size="icon-sm"
						aria-label="Dismiss"
						onClick={() => setDismissed(true)}
						className="-mt-1 -mr-1 shrink-0 text-muted-foreground"
					>
						<span className="material-symbols-rounded text-lg">close</span>
					</Button>
				)}
			</div>

			{busy ? (
				<Progress
					value={phase === "installing" ? 100 : (percent ?? 0)}
					aria-label="Update progress"
					className="mt-4 h-1"
				/>
			) : (
				<div className="mt-4 flex justify-end gap-2">
					<Button variant="ghost" size="sm" onClick={() => setDismissed(true)}>
						Later
					</Button>
					<Button size="sm" onClick={install}>
						Update and restart
					</Button>
				</div>
			)}
		</section>
	);
}
