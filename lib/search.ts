import Fuse, { type IFuseOptions } from "fuse.js";
import {
  getAllSongs,
  getCharacterById,
  getEpisodeById,
  type Song,
} from "@/lib/data";

type SearchDoc = {
  song: Song;
  titleNorm: string;
  altTitlesNorm: string[];
  mashupPartsNorm: string[];
  originalArtistNorm: string;
  singerNamesNorm: string[];
  episodeTitlesNorm: string[];
  episodeCodesNorm: string[];
  episodeIds: string[];
  episodeNumbers: number[];
  seasons: number[];
};

export function normalizeSearchText(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

type ParsedCodeQuery =
  | { kind: "episodeId"; episodeId: string }
  | { kind: "season"; season: number }
  | { kind: "epNumber"; number: number };

function parseEpisodeCodeQuery(norm: string): ParsedCodeQuery | null {
  const fullEp =
    norm.match(/^s\s*(\d{1,2})\s*e\s*(\d{1,2})$/) ||
    norm.match(/^(\d{1,2})\s*x\s*(\d{1,2})$/);
  if (fullEp) {
    const season = Number(fullEp[1]);
    const ep = Number(fullEp[2]);
    if (season >= 1 && season <= 6 && ep >= 1 && ep <= 22) {
      return {
        kind: "episodeId",
        episodeId: `s${season}e${String(ep).padStart(2, "0")}`,
      };
    }
    return null;
  }

  const seasonOnly = norm.match(/^(?:s|season)\s*([1-6])$/);
  if (seasonOnly) {
    return { kind: "season", season: Number(seasonOnly[1]) };
  }

  const epOnly =
    norm.match(/^(?:ep|episode)\s*(\d{1,2})$/) ||
    norm.match(/^e(\d{1,2})$/);
  if (epOnly) {
    const num = Number(epOnly[1]);
    if (num >= 1 && num <= 22) {
      return { kind: "epNumber", number: num };
    }
  }

  return null;
}

function buildSearchDocs(songs: Song[]): SearchDoc[] {
  return songs.map((song) => {
    const singerSet = new Set<string>();
    const epTitleSet = new Set<string>();
    const epCodeSet = new Set<string>();
    const epIdSet = new Set<string>();
    const epNumSet = new Set<number>();
    const seasonSet = new Set<number>();

    for (const perf of song.performances) {
      if (perf.singerDisplay) {
        singerSet.add(normalizeSearchText(perf.singerDisplay));
      }
      for (const ens of perf.ensembles) {
        singerSet.add(normalizeSearchText(ens));
        if (ens.toLowerCase() === "dalton academy warblers") {
          singerSet.add("the warblers");
        }
      }
      for (const cid of perf.characterIds) {
        const ch = getCharacterById(cid);
        if (ch) {
          singerSet.add(normalizeSearchText(ch.name));
          singerSet.add(normalizeSearchText(ch.shortName));
          singerSet.add(normalizeSearchText(ch.actor));
        }
      }
      const ep = getEpisodeById(perf.episodeId);
      if (ep) {
        epTitleSet.add(normalizeSearchText(ep.title));
        epCodeSet.add(ep.id);
        epCodeSet.add(`${ep.season}x${String(ep.number).padStart(2, "0")}`);
        epCodeSet.add(`${ep.season}x${ep.number}`);
        epIdSet.add(ep.id);
        epNumSet.add(ep.number);
        seasonSet.add(ep.season);
      }
    }

    return {
      song,
      titleNorm: normalizeSearchText(song.title),
      altTitlesNorm: song.altTitles.map(normalizeSearchText).filter(Boolean),
      mashupPartsNorm: song.mashupParts.map(normalizeSearchText).filter(Boolean),
      originalArtistNorm: normalizeSearchText(song.originalArtist || ""),
      singerNamesNorm: [...singerSet].filter(Boolean),
      episodeTitlesNorm: [...epTitleSet].filter(Boolean),
      episodeCodesNorm: [...epCodeSet].filter(Boolean),
      episodeIds: [...epIdSet],
      episodeNumbers: [...epNumSet],
      seasons: [...seasonSet],
    };
  });
}

const FUSE_OPTIONS: IFuseOptions<SearchDoc> = {
  includeScore: true,
  ignoreLocation: true,
  threshold: 0.28,
  minMatchCharLength: 2,
  keys: [
    { name: "titleNorm", weight: 4 },
    { name: "altTitlesNorm", weight: 3.5 },
    { name: "mashupPartsNorm", weight: 3.2 },
    { name: "singerNamesNorm", weight: 2.2 },
    { name: "episodeTitlesNorm", weight: 1.8 },
    { name: "episodeCodesNorm", weight: 1.8 },
    { name: "originalArtistNorm", weight: 1.4 },
  ],
};

let cachedDocs: SearchDoc[] | null = null;
let cachedFuse: Fuse<SearchDoc> | null = null;

function getSearchIndex() {
  if (!cachedDocs || !cachedFuse) {
    cachedDocs = buildSearchDocs(getAllSongs());
    cachedFuse = new Fuse(cachedDocs, FUSE_OPTIONS);
  }
  return { docs: cachedDocs, fuse: cachedFuse };
}

export type SearchOptions = {
  characterId?: string;
  season?: number;
  limit?: number;
};

function matchesFilters(song: Song, characterId?: string, season?: number): boolean {
  if (!characterId && !season) return true;
  return song.performances.some((perf) => {
    if (characterId && !perf.characterIds.includes(characterId)) return false;
    if (season && getEpisodeById(perf.episodeId)?.season !== season) return false;
    return true;
  });
}

/**
 * Searches Season 1–6 songs using normalized Fuse.js fuzzy matching across titles, alt titles,
 * mashup parts, original artists, character/actor/ensemble names, and episode titles/codes.
 */
export function searchSongs(query: string, options: SearchOptions = {}): Song[] {
  const { characterId, season, limit } = options;
  const norm = normalizeSearchText(query);

  if (!norm) {
    const base = getAllSongs().filter((song) => matchesFilters(song, characterId, season));
    return typeof limit === "number" ? base.slice(0, limit) : base;
  }

  let matched: Song[];

  const parsedCode = parseEpisodeCodeQuery(norm);
  if (parsedCode !== null) {
    const { docs } = getSearchIndex();
    if (parsedCode.kind === "episodeId") {
      matched = docs
        .filter((doc) => doc.episodeIds.includes(parsedCode.episodeId))
        .map((doc) => doc.song);
    } else if (parsedCode.kind === "season") {
      matched = docs
        .filter((doc) => doc.seasons.includes(parsedCode.season))
        .map((doc) => doc.song);
    } else {
      matched = docs
        .filter((doc) => doc.episodeNumbers.includes(parsedCode.number))
        .map((doc) => doc.song);
    }
  } else if (norm.length === 1) {
    matched = getAllSongs().filter((song) => normalizeSearchText(song.title).includes(norm));
  } else {
    const { fuse } = getSearchIndex();
    const rawResults = fuse.search(norm);
    // Prioritize exact field matches above partial fuzzy matches while preserving Fuse score order
    rawResults.sort((a, b) => {
      const aExact =
        a.item.titleNorm === norm ||
        a.item.altTitlesNorm.includes(norm) ||
        a.item.mashupPartsNorm.includes(norm) ||
        a.item.singerNamesNorm.includes(norm) ||
        a.item.episodeTitlesNorm.includes(norm) ||
        a.item.episodeCodesNorm.includes(norm) ||
        a.item.originalArtistNorm === norm;
      const bExact =
        b.item.titleNorm === norm ||
        b.item.altTitlesNorm.includes(norm) ||
        b.item.mashupPartsNorm.includes(norm) ||
        b.item.singerNamesNorm.includes(norm) ||
        b.item.episodeTitlesNorm.includes(norm) ||
        b.item.episodeCodesNorm.includes(norm) ||
        b.item.originalArtistNorm === norm;
      if (aExact !== bExact) return aExact ? -1 : 1;
      return (a.score ?? 1) - (b.score ?? 1);
    });
    matched = rawResults.map((r) => r.item.song);
  }

  if (characterId || season) {
    matched = matched.filter((song) => matchesFilters(song, characterId, season));
  }

  return typeof limit === "number" ? matched.slice(0, limit) : matched;
}
