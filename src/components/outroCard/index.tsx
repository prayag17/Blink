import { useApiInContext } from "@/utils/store/api";
import { playItemFromQueue } from "@/utils/store/playback";
import useQueue from "@/utils/store/queue";
import React from "react";
import { Button } from "@/components/ui/button";
import { getTypeIcon } from "../utils/iconsCollection";

import "./outroCard.scss";
import getImageUrlsApi from "@/utils/methods/getImageUrlsApi";
import { useCentralStore } from "@/utils/store/central";
import { useMutation } from "@tanstack/react-query";

const OutroCard = (props: { handleShowCredits: () => void }) => {
	const api = useApiInContext((s) => s.api);
	const [nextItemIndex, queueItems] = useQueue((s) => [
		s.currentItemIndex,
		s.tracks,
	]);
	const item = queueItems?.[nextItemIndex + 1];
	const user = useCentralStore((s) => s.currentUser);
	const handlePlayNext = useMutation({
		mutationKey: ["playNextButton"],
		mutationFn: () => playItemFromQueue("next", user?.Id, api),
		onError: (error) => [console.error(error)],
	});
	if (!item || !item.Type) return null;
	return (
		<div className="outro-card">
			<h2 className="text-4xl">Up Next</h2>
			<div className="outro-card-content">
				{item?.ImageTags?.Primary ? (
					<img
						className="outro-card-content-image"
						alt={item.Name ?? "Cover"}
						src={
							api &&
							getImageUrlsApi(api).getItemImageUrlById(
								item.Id ?? "",
								"Primary",
								{
									tag: item.ImageTags.Primary,
									quality: 80,
								},
							)
						}
					/>
				) : (
					<div className="outro-card-content-image icon">
						{getTypeIcon(item.Type)}
					</div>
				)}
				<h3 className="outro-card-content-title text-2xl">{item.Name}</h3>
				<p className="outro-card-content-overview text-sm font-medium">
					{item.Overview}
				</p>
				<div className="outro-card-content-buttons">
					<Button
						size="lg"
						variant="contrast"
						onClick={() => handlePlayNext.mutate()}
					>
						<span
							className="material-symbols-rounded fill text-[2em]"
							data-icon="inline-start"
						>
							play_arrow
						</span>
						Play Now
					</Button>
					<Button size="lg" variant="outline" onClick={props.handleShowCredits}>
						Watch Credits
					</Button>
				</div>
			</div>
		</div>
	);
};

export default OutroCard;
