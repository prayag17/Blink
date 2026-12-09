import { relaunch } from "@tauri-apps/plugin-process";
import { open } from "@tauri-apps/plugin-shell";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { toast } from "sonner";
import React, { useCallback, useLayoutEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";

const brandGradient =
	"linear-gradient(135deg, var(--primary) 0%, var(--clr-secondary-default) 100%)";

export default function Updater() {
	const [updateDialog, setUpdateDialog] = useState(false);
	const [updateDialogButton, setUpdateDialogButton] = useState(false);
	const [updateInfo, setUpdateInfo] = useState<Update | undefined>(undefined);

	useLayoutEffect(() => {
		async function checkForUpdates() {
			try {
				const update = await check();
				if (update) {
					setUpdateInfo(update);
					setUpdateDialog(true);

					console.info(`Update found : ${update.version}, ${update.date}`);
				}
			} catch (error) {
				console.error(error);
			}
		}
		checkForUpdates();
	}, []);
	const [downloadProgress, setDownloadProgress] = useState(0);
	const [downloadSize, setDownloadSize] = useState(0);
	const handleUpdate = useCallback(async () => {
		try {
			setUpdateDialogButton(true);
			await updateInfo?.downloadAndInstall((e) => {
				switch (e.event) {
					case "Started":
						setDownloadSize(e.data.contentLength ?? 0);
						break;
					case "Progress":
						setDownloadProgress((s) => s + e.data.chunkLength);
						break;
					case "Finished":
						setDownloadProgress(downloadSize);
						break;
				}
			});
			toast.success("Update has been installed! You need to relaunch Blink.");
			await relaunch();
		} catch (error) {
			console.error(error);
			toast.error(`Failed to update Blink. ${error}`);
		}
		setUpdateDialogButton(false);
	}, [updateInfo, downloadSize]);

	if (!updateInfo) return null;

	const percent =
		downloadSize > 0
			? Math.min(100, Math.round((downloadProgress / downloadSize) * 100))
			: null;

	return (
		<Dialog open={updateDialog}>
			<DialogContent
				showCloseButton={false}
				// Only the buttons close this dialog
				onEscapeKeyDown={(e) => e.preventDefault()}
				onInteractOutside={(e) => e.preventDefault()}
				className="glass gap-0 overflow-hidden rounded-3xl p-0 sm:max-w-sm"
			>
				<div
					aria-hidden
					className="absolute inset-x-0 top-0 z-0 h-35 -translate-y-1/2 scale-150 opacity-50 blur-[40px]"
					style={{ background: brandGradient }}
				/>

				<div className="relative z-1 flex flex-col items-center gap-6 px-6 pt-10 pb-6">
					<div
						className="mb-2 flex size-18 items-center justify-center rounded-full shadow-[0_10px_25px_-5px_color-mix(in_srgb,var(--primary)_50%,transparent)]"
						style={{ background: brandGradient }}
					>
						<span className="material-symbols-rounded text-4xl text-white">
							rocket_launch
						</span>
					</div>

					<div className="flex flex-col gap-2 text-center">
						<DialogTitle
							className="bg-clip-text text-2xl font-black text-transparent"
							style={{
								backgroundImage:
									"linear-gradient(135deg, color-mix(in srgb, var(--primary) 70%, white) 0%, color-mix(in srgb, var(--clr-secondary-default) 70%, white) 100%)",
							}}
						>
							Update Available
						</DialogTitle>
						<DialogDescription className="max-w-[25ch]">
							A new version of Blink is ready for you.
						</DialogDescription>
					</div>

					<div className="flex w-full items-center justify-between rounded-2xl border border-white/5 bg-white/[0.03] p-5">
						<div className="flex flex-col">
							<span className="mb-1 text-xs text-muted-foreground">Current</span>
							<span className="text-base font-bold">
								v{updateInfo.currentVersion}
							</span>
						</div>

						<div className="flex size-8 items-center justify-center rounded-full bg-white/5">
							<span className="material-symbols-rounded text-base text-white/50">
								arrow_forward
							</span>
						</div>

						<div className="flex flex-col items-end">
							<span className="mb-1 text-xs text-primary">New Version</span>
							<span className="text-base font-bold text-primary">
								v{updateInfo.version}
							</span>
						</div>
					</div>

					<Button
						variant="ghost"
						size="sm"
						onClick={() =>
							open(
								`https://github.com/prayag17/Blink/releases/v${updateInfo.version}`,
							)
						}
						className="text-muted-foreground hover:text-primary"
					>
						See what's new
						<span className="material-symbols-rounded" data-icon="inline-end">
							open_in_new
						</span>
					</Button>
				</div>

				<DialogFooter className="relative z-1 flex-row gap-3 px-6 pt-0 pb-6">
					<Button
						variant="ghost"
						size="xl"
						onClick={() => setUpdateDialog(false)}
						disabled={updateDialogButton}
						className="h-12 flex-1 rounded-[14px] text-muted-foreground hover:text-foreground"
					>
						Later
					</Button>
					<Button
						size="xl"
						onClick={handleUpdate}
						disabled={updateDialogButton}
						className="h-12 flex-1 rounded-[14px] text-white shadow-[0_8px_20px_-5px_color-mix(in_srgb,var(--primary)_38%,transparent)] hover:opacity-90"
						style={{ background: brandGradient }}
					>
						{updateDialogButton ? (
							<>
								<Spinner data-icon="inline-start" />
								{percent !== null ? `${percent}%` : "Updating"}
							</>
						) : (
							"Update"
						)}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
