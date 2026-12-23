import catalogRaw from "@/data/catalog.json";

export type SleeveTone = "red" | "ink" | "brown" | "outline";

export type SeasonSummary = {
  season: number;
  label: string;
  episodeCount: number;
  years: string;
};

export type Episode = {
  id: string;
  code: string;
  season: number;
  number: number;
  overallNumber: number;
  title: string;
  airDate: string;
  summary?: string;
  sourceUrl: string;
};

export type Character = {
  id: string;
  name: string;
  shortName: string;
  actor: string;
  featured: boolean;
  monogram: string;
  tone: SleeveTone;
};

export type ListenLinks = {
  spotifyUrl: string;
  youtubeUrl: string;
};

export type Performance = {
  episodeId: string;
  trackOrder: number;
  characterIds: string[];
  ensembles: string[];
  singerDisplay: string;
  sceneContext?: string;
  listen: ListenLinks;
};

export type Song = {
  slug: string;
  title: string;
  altTitles: string[];
  originalArtist?: string;
  isMashup: boolean;
  mashupParts: string[];
  tone: SleeveTone;
  performances: Performance[];
  sourceUrls: string[];
};

export type SourceAttribution = {
  label: string;
  url: string;
  license: string;
};

export type SeriesCatalog = {
  generatedAt: string;
  seasons: SeasonSummary[];
  sources: SourceAttribution[];
  episodes: Episode[];
  characters: Character[];
  songs: Song[];
};

export type EpisodeTrack = {
  song: Song;
  performance: Performance;
};

export const catalog = catalogRaw as SeriesCatalog;

const songBySlugMap = new Map(catalog.songs.map((song) => [song.slug, song]));
const episodeByIdMap = new Map(catalog.episodes.map((ep) => [ep.id.toLowerCase(), ep]));
const episodeByOverallMap = new Map(catalog.episodes.map((ep) => [ep.overallNumber, ep]));
const seasonSummaryMap = new Map(catalog.seasons.map((s) => [s.season, s]));
const characterByIdMap = new Map(catalog.characters.map((char) => [char.id, char]));
const sourceByUrlMap = new Map(catalog.sources.map((src) => [src.url, src]));

export function getAllSeasons(): SeasonSummary[] {
  return catalog.seasons;
}

export function getSeasonSummary(season: number): SeasonSummary | undefined {
  return seasonSummaryMap.get(season);
}

export function getAllSongs(): Song[] {
  return catalog.songs;
}

export function getSongBySlug(slug: string): Song | undefined {
  return songBySlugMap.get(slug);
}

export function getAllEpisodes(): Episode[] {
  return catalog.episodes;
}

export function getEpisodeById(id: string): Episode | undefined {
  return episodeByIdMap.get(id.toLowerCase());
}

export function getEpisodesBySeason(season: number): Episode[] {
  return catalog.episodes.filter((ep) => ep.season === season);
}

export function getEpisodeByOverallNumber(overallNumber: number): Episode | undefined {
  return episodeByOverallMap.get(overallNumber);
}

export function getEpisodeTracklist(episodeId: string): EpisodeTrack[] {
  const normalizedId = episodeId.toLowerCase();
  const tracks: EpisodeTrack[] = [];
  for (const song of catalog.songs) {
    for (const performance of song.performances) {
      if (performance.episodeId.toLowerCase() === normalizedId) {
        tracks.push({ song, performance });
      }
    }
  }
  tracks.sort((a, b) => a.performance.trackOrder - b.performance.trackOrder);
  return tracks;
}

export function getEpisodeSongCount(episodeId: string): number {
  const normalizedId = episodeId.toLowerCase();
  let count = 0;
  for (const song of catalog.songs) {
    for (const performance of song.performances) {
      if (performance.episodeId.toLowerCase() === normalizedId) count++;
    }
  }
  return count;
}

export function getSongsBySeason(season: number): Song[] {
  return catalog.songs.filter((song) =>
    song.performances.some((perf) => getEpisodeById(perf.episodeId)?.season === season),
  );
}

export function getAllCharacters(): Character[] {
  return catalog.characters;
}

export function getFeaturedCharacters(): Character[] {
  return catalog.characters.filter((c) => c.featured);
}

export function getCharacterById(id: string): Character | undefined {
  return characterByIdMap.get(id);
}

export function getSongsByCharacter(characterId: string): Song[] {
  return catalog.songs.filter((song) =>
    song.performances.some((perf) => perf.characterIds.includes(characterId)),
  );
}

export function episodeCode(episodeId: string): string {
  return getEpisodeById(episodeId)?.code ?? episodeId.toUpperCase();
}

export function formatEpisodeCode(season: number, number: number): string {
  return `S${season}E${String(number).padStart(2, "0")}`;
}

export function getSourceLabel(url: string): string {
  const matched = sourceByUrlMap.get(url);
  if (matched) return matched.label;
  const seasonMatch = url.match(/Glee_season_(\d+)/i);
  if (seasonMatch) {
    return `Wikipedia — List of songs in Glee season ${seasonMatch[1]}`;
  }
  return "Wikipedia";
}

export const totals = {
  songs: catalog.songs.length,
  episodes: catalog.episodes.length,
  characters: catalog.characters.length,
  seasons: catalog.seasons.length,
};

export const sources: SourceAttribution[] = catalog.sources;

export const searchChips = ["Defying Gravity", "Darren Criss", "Rumour Has It", "S2E15"];

const MUSICAL_SOURCES = new Set([
  "A Chorus Line",
  "Annie",
  "Annie Get Your Gun",
  "Anything Goes",
  "Bye Bye Birdie",
  "Cabaret",
  "Cats",
  "Chess",
  "Chicago",
  "Company",
  "Dreamgirls",
  "Evita",
  "Fame",
  "Funny Girl",
  "Grease",
  "Guys and Dolls",
  "Gypsy: A Musical Fable",
  "Hair",
  "Hairspray",
  "Hedwig and the Angry Inch",
  "Into the Woods",
  "Les Misérables",
  "Little Shop of Horrors",
  "Mamma Mia!",
  "My Fair Lady",
  "Oliver!",
  "Pippin",
  "Rent",
  "Saturday Night Fever",
  "Starlight Express",
  "Sweeney Todd: The Demon Barber of Fleet Street",
  "Sweet Charity",
  "The Phantom of the Opera",
  "The Rocky Horror Picture Show",
  "The Rocky Horror Show",
  "The Sound of Music",
  "The Wiz",
  "West Side Story",
  "Wicked",
]);

/** Formats the credit line shown on Pick cards and detail headers. */
export function formatSongCredit(song: Song, performance = song.performances[0]): string {
  const singer = performance?.singerDisplay ?? "Glee Cast";
  const artist = song.originalArtist;
  if (!artist || artist.toLowerCase() === "anon") {
    return `Sung by ${singer}`;
  }
  if (artist.toLowerCase() === "original composition") {
    return `Sung by ${singer} · Glee original`;
  }
  if (artist.toLowerCase().startsWith("original composition")) {
    return `Sung by ${singer} · ${artist}`;
  }
  const prefix = MUSICAL_SOURCES.has(artist) ? "from" : "first by";
  return `Sung by ${singer} · ${prefix} ${artist}`;
}
