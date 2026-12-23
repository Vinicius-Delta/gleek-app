import { getAllSongs, getSongBySlug, type Song } from "@/lib/data";

/** Songs shown in the Home "Songs" preview. */
export const FEATURED_SLUGS = [
  "dont-stop-believin",
  "teenage-dream",
  "rumour-has-it-someone-like-you",
  "the-scientist",
  "make-you-feel-my-love",
  "i-lived",
];

export function getFeaturedSongs(): Song[] {
  const picked = FEATURED_SLUGS.map((slug) => getSongBySlug(slug)).filter((s): s is Song => Boolean(s));
  return picked.length === FEATURED_SLUGS.length ? picked : getAllSongs().slice(0, FEATURED_SLUGS.length);
}
