import React, { memo } from "react";

import anidbIcon from "../../assets/icons/anidb.png";
import anilistIcon from "../../assets/icons/anilist.svg";
import audioDBIcon from "../../assets/icons/audioDB.png";
import imdbIcon from "../../assets/icons/imdb.svg";
import kitsuIcon from "../../assets/icons/kitsu.svg";
import musicBrainzIcon from "../../assets/icons/musicbrainz.svg";
import tvDbIcon from "../../assets/icons/the-tvdb.svg";
import tmdbIcon from "../../assets/icons/themoviedatabase.svg";
import traktIcon from "../../assets/icons/trakt.svg";
import tvMazeIcon from "../../assets/icons/tvmaze.png";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "../ui/tooltip";

/**
 * Provider icons, matched by the start of the normalized link name (so "TMDB",
 * "TheMovieDb", "The Movie Database", "TVDB" or "MusicBrainz Artist" all match)
 * or, failing that, by the link's domain, since servers rename providers.
 */
const providerIcons: [prefixes: string[], domains: string[], icon: string][] = [
	[["imdb"], ["imdb.com"], imdbIcon],
	[["tmdb", "themoviedb", "themoviedatabase"], ["themoviedb.org"], tmdbIcon],
	[["tvdb", "thetvdb"], ["thetvdb.com"], tvDbIcon],
	[["trakt"], ["trakt.tv"], traktIcon],
	[["musicbrainz"], ["musicbrainz.org"], musicBrainzIcon],
	[["anidb"], ["anidb.net"], anidbIcon],
	[["anilist"], ["anilist.co"], anilistIcon],
	[["tvmaze"], ["tvmaze.com"], tvMazeIcon],
	[["theaudiodb", "audiodb"], ["theaudiodb.com"], audioDBIcon],
	[["kitsu"], ["kitsu.app", "kitsu.io"], kitsuIcon],
];

const getHostname = (url: string) => {
	try {
		return new URL(url).hostname.toLowerCase();
	} catch {
		return "";
	}
};

export const getProviderIcon = (name: string, url = "") => {
	const normalized = name.toLowerCase().replace(/[^a-z0-9]/g, "");
	const byName = providerIcons.find(([prefixes]) =>
		prefixes.some((prefix) => normalized.startsWith(prefix)),
	);
	if (byName) return byName[2];
	const host = getHostname(url);
	return providerIcons.find(([, domains]) =>
		domains.some((domain) => host === domain || host.endsWith(`.${domain}`)),
	)?.[2];
};

/** TMDB's icon, for checking whether an item's links already include TMDB. */
export const TMDB_ICON = tmdbIcon;

const IconLink = memo(({ name, url }: { name: string; url: string }) => {
	const icon = getProviderIcon(name, url);
	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<a
					target="_blank"
					rel="noreferrer"
					href={url}
					className="item-detail-link"
					aria-label={name}
				>
					{icon ? (
						<img src={icon} alt={name} />
					) : (
						<span className="material-symbols-rounded item-detail-link-generic">
							link
						</span>
					)}
				</a>
			</TooltipTrigger>
			<TooltipContent>{name}</TooltipContent>
		</Tooltip>
	);
});

export default IconLink;
