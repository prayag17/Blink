import type { BaseItemPerson } from "@jellyfin/sdk/lib/generated-client";
import { Link } from "@tanstack/react-router";
import React, { useMemo } from "react";
import { ItemImage } from "@/components/image/itemImage";
import { getTypeIcon } from "@/components/utils/iconsCollection";
import type { TranslationKey } from "@/i18n";
import { useTranslation } from "@/i18n";

const groups: Array<{ type: string; titleKey: TranslationKey }> = [
	{ type: "Actor", titleKey: "item.cast.actors" },
	{ type: "Writer", titleKey: "item.cast.writers" },
	{ type: "Director", titleKey: "item.cast.directors" },
	{ type: "Producer", titleKey: "item.cast.producers" },
];

type CastAndCrewProps = {
	people: BaseItemPerson[] | null | undefined;
};

const CastAndCrew = ({ people }: CastAndCrewProps) => {
	const { t } = useTranslation();
	const grouped = useMemo(
		() =>
			groups.map((group) => ({
				...group,
				people: people?.filter((person) => person.Type === group.type) ?? [],
			})),
		[people],
	);

	if (!people?.length) return null;

	return (
		<div className="item-detail-cast">
			<h2 className="mb-4 text-2xl">{t("common.castAndCrew")}</h2>
			{grouped.map(
				(group) =>
					group.people.length > 0 && (
						<div className="item-detail-cast-container" key={group.type}>
							<h3 className="item-detail-cast-title text-xl font-medium">
								{t(group.titleKey)}
							</h3>
							<div className="item-detail-cast-grid">
								{group.people.map((person) => (
									<Link
										className="item-detail-cast-card"
										key={person.Id}
										to="/item/$id"
										params={{ id: person.Id ?? "" }}
										search={{ type: "Person" }}
									>
										{person.PrimaryImageTag ? (
											<ItemImage
												alt={person.Name ?? ""}
												itemId={person.Id}
												tag={person.PrimaryImageTag}
												blurhash={
													person.ImageBlurHashes?.Primary?.[
														person.PrimaryImageTag
													]
												}
												quality={80}
												className="item-detail-cast-card-image"
											/>
										) : (
											<div className="item-detail-cast-card-icon">
												{getTypeIcon("Person")}
											</div>
										)}
										<div className="item-detail-cast-card-text">
											<p className="text-base">{person.Name}</p>
											<p className="text-sm font-medium opacity-50">
												{person.Role}
											</p>
										</div>
									</Link>
								))}
							</div>
						</div>
					),
			)}
		</div>
	);
};

export default CastAndCrew;
