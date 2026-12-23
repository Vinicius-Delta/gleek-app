import {
  formatSongCredit,
  getAllSongs,
  getEpisodeById,
  type Episode,
  type Performance,
  type SleeveTone,
  type Song,
} from "@/lib/data";

const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WEEKDAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export type DailyPick = {
  offset: number;
  dateKey: string;
  short: string;
  day: string;
  num: number;
  month: string;
  shortMonth: string;
  song: Song;
  performance: Performance;
  episode: Episode;
  tone: SleeveTone;
  title: string;
  who: string;
  credit: string;
};

/** Deterministic seeded permutation of all Season 1–6 songs so consecutive days never repeat across the cycle. */
function buildDeterministicOrder(songs: Song[]): Song[] {
  const ordered = [...songs];
  let seed = 20090519; // Pilot original air date seed
  for (let i = ordered.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = ordered[i];
    ordered[i] = ordered[j];
    ordered[j] = tmp;
  }
  return ordered;
}

let cachedOrder: Song[] | null = null;
function getOrderedRotation(): Song[] {
  if (!cachedOrder) {
    cachedOrder = buildDeterministicOrder(getAllSongs());
  }
  return cachedOrder;
}

export function getUtcDateKey(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseUtcDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function dayIndexFromDate(date: Date): number {
  return Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86_400_000);
}

export function buildPickForSong(song: Song, date: Date = new Date(), offset = 0): DailyPick {
  const performance = song.performances[0];
  const episode = getEpisodeById(performance.episodeId)!;
  const weekday = date.getUTCDay();
  const monthIdx = date.getUTCMonth();
  const month = MONTHS_LONG[monthIdx];

  return {
    offset,
    dateKey: getUtcDateKey(date),
    short: WEEKDAYS_SHORT[weekday],
    day: WEEKDAYS_LONG[weekday],
    num: date.getUTCDate(),
    month,
    shortMonth: month.slice(0, 3),
    song,
    performance,
    episode,
    tone: song.tone,
    title: song.title,
    who: performance.singerDisplay,
    credit: formatSongCredit(song, performance),
  };
}

/**
 * Returns the deterministic DailyPick for `offset` days before `baseDateKey` (in UTC).
 * `offset = 0` is today, `offset = 1` is yesterday, etc.
 */
export function getPickForOffset(offset: number, baseDateKey: string = getUtcDateKey()): DailyPick {
  const baseDate = parseUtcDateKey(baseDateKey);
  const targetDate = new Date(baseDate.getTime() - offset * 86_400_000);
  const rotation = getOrderedRotation();
  const dayIdx = dayIndexFromDate(targetDate);
  const idx = ((dayIdx % rotation.length) + rotation.length) % rotation.length;
  return buildPickForSong(rotation[idx], targetDate, offset);
}

/**
 * Returns `count` earlier daily picks starting `startOffset` days back (default `startOffset = 1`).
 */
export function getEarlierPicks(
  count: number,
  startOffset = 1,
  baseDateKey: string = getUtcDateKey(),
): DailyPick[] {
  const picks: DailyPick[] = [];
  for (let i = 0; i < count; i++) {
    picks.push(getPickForOffset(startOffset + i, baseDateKey));
  }
  return picks;
}

/**
 * Picks a random song slug from the full Season 1–6 catalog, guaranteeing no consecutive repeat.
 */
export function getRandomSongSlug(excludeSlug?: string): string {
  const songs = getAllSongs();
  if (songs.length === 0) {
    throw new Error("Song catalog is empty");
  }
  if (songs.length === 1) {
    return songs[0].slug;
  }
  const pool = excludeSlug ? songs.filter((s) => s.slug !== excludeSlug) : songs;
  const candidatePool = pool.length > 0 ? pool : songs;
  return candidatePool[Math.floor(Math.random() * candidatePool.length)].slug;
}
