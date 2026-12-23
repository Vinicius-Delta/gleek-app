"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { catalog, getAllSongs, getSongBySlug } from "@/lib/data";
import {
  buildPickForSong,
  getEarlierPicks,
  getPickForOffset,
  getRandomSongSlug,
  getUtcDateKey,
  type DailyPick,
} from "@/lib/picks";

type PickMode =
  | { kind: "today" }
  | { kind: "earlier"; offset: number }
  | { kind: "shuffle"; slug: string; nonce: number };

type PickState = {
  mode: PickMode;
  pick: DailyPick;
  earlierPicks: DailyPick[];
  canLoadMoreEarlier: boolean;
  selectOffset: (offset: number) => void;
  resetToToday: () => void;
  shuffle: () => void;
  loadMoreEarlier: () => void;
};

const INITIAL_EARLIER_COUNT = 6;
const EARLIER_PAGE_SIZE = 7;

const PickContext = createContext<PickState | null>(null);

/**
 * Shares the featured pick between the header shuffle button, Today's Pick card, and Earlier This Week list.
 * Seeds initial SSR/hydration with `catalog.generatedAt` UTC date to avoid hydration mismatches, then syncs to live UTC date.
 */
export function PickProvider({ children }: { children: ReactNode }) {
  const [dateKey, setDateKey] = useState(() => catalog.generatedAt.slice(0, 10));
  const [mode, setMode] = useState<PickMode>({ kind: "today" });
  const [earlierCount, setEarlierCount] = useState(INITIAL_EARLIER_COUNT);

  useEffect(() => {
    const liveDateKey = getUtcDateKey();
    if (liveDateKey !== dateKey) {
      setDateKey(liveDateKey);
    }
  }, [dateKey]);

  const maxEarlier = Math.max(0, getAllSongs().length - 1);

  const pick = useMemo<DailyPick>(() => {
    if (mode.kind === "earlier") {
      return getPickForOffset(mode.offset, dateKey);
    }
    if (mode.kind === "shuffle") {
      const song = getSongBySlug(mode.slug);
      if (song) {
        const [y, m, d] = dateKey.split("-").map(Number);
        return buildPickForSong(song, new Date(Date.UTC(y, m - 1, d)), -1);
      }
    }
    return getPickForOffset(0, dateKey);
  }, [mode, dateKey]);

  const earlierPicks = useMemo(
    () => getEarlierPicks(Math.min(earlierCount, maxEarlier), 1, dateKey),
    [earlierCount, maxEarlier, dateKey],
  );

  const selectOffset = useCallback((offset: number) => {
    setMode(offset <= 0 ? { kind: "today" } : { kind: "earlier", offset });
  }, []);

  const resetToToday = useCallback(() => {
    setMode({ kind: "today" });
  }, []);

  const shuffle = useCallback(() => {
    setMode((prev) => {
      const currentSlug =
        prev.kind === "shuffle"
          ? prev.slug
          : prev.kind === "earlier"
            ? getPickForOffset(prev.offset, dateKey).song.slug
            : getPickForOffset(0, dateKey).song.slug;
      const nextSlug = getRandomSongSlug(currentSlug);
      const nextNonce = prev.kind === "shuffle" ? prev.nonce + 1 : 1;
      return { kind: "shuffle", slug: nextSlug, nonce: nextNonce };
    });
  }, [dateKey]);

  const loadMoreEarlier = useCallback(() => {
    setEarlierCount((count) => Math.min(maxEarlier, count + EARLIER_PAGE_SIZE));
  }, [maxEarlier]);

  const value = useMemo<PickState>(
    () => ({
      mode,
      pick,
      earlierPicks,
      canLoadMoreEarlier: earlierPicks.length < maxEarlier,
      selectOffset,
      resetToToday,
      shuffle,
      loadMoreEarlier,
    }),
    [mode, pick, earlierPicks, maxEarlier, selectOffset, resetToToday, shuffle, loadMoreEarlier],
  );

  return <PickContext.Provider value={value}>{children}</PickContext.Provider>;
}

export function usePick() {
  const ctx = useContext(PickContext);
  if (!ctx) throw new Error("usePick must be used inside <PickProvider>");
  return ctx;
}
