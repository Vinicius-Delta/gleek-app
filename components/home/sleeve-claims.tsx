"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { usePick } from "@/components/pick-context";
import { getFeaturedSongs } from "@/lib/featured";

/**
 * Two elements sharing a `view-transition-name` abort the whole view transition, and on Home one song
 * can show up in the open search preview, Today's pick, Earlier this week and the Songs list at once.
 * Each slug is therefore claimed by exactly one owner, in priority order:
 * search preview -> Today's pick -> Earlier this week -> Songs list.
 */
export type SleeveOwner = "search" | "today" | "earlier" | "list";

type ClaimContextValue = {
  claims: ReadonlyMap<string, SleeveOwner>;
  setSearchSlugs: (slugs: readonly string[]) => void;
};

const SleeveClaimContext = createContext<ClaimContextValue | null>(null);
const NO_SLUGS: readonly string[] = [];

function sameSlugs(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((slug, i) => slug === b[i]);
}

export function SleeveClaimProvider({ children }: { children: ReactNode }) {
  const { pick, earlierPicks } = usePick();
  const [searchSlugs, setSearchSlugsState] = useState<readonly string[]>(NO_SLUGS);

  const setSearchSlugs = useCallback((slugs: readonly string[]) => {
    setSearchSlugsState((prev) => (sameSlugs(prev, slugs) ? prev : slugs));
  }, []);

  const todaySlug = pick.song.slug;
  const claims = useMemo(() => {
    const taken = new Map<string, SleeveOwner>();
    const claim = (owner: SleeveOwner, slugs: readonly string[]) => {
      for (const slug of slugs) if (!taken.has(slug)) taken.set(slug, owner);
    };
    claim("search", searchSlugs);
    claim("today", [todaySlug]);
    claim("earlier", earlierPicks.map((p) => p.song.slug));
    claim(
      "list",
      getFeaturedSongs().map((s) => s.slug),
    );
    return taken;
  }, [searchSlugs, todaySlug, earlierPicks]);

  const value = useMemo(() => ({ claims, setSearchSlugs }), [claims, setSearchSlugs]);
  return <SleeveClaimContext.Provider value={value}>{children}</SleeveClaimContext.Provider>;
}

function useClaimContext() {
  const ctx = useContext(SleeveClaimContext);
  if (!ctx) throw new Error("Sleeve claims must be used inside <SleeveClaimProvider>");
  return ctx;
}

/** True when `owner` is the one element allowed to carry `sleeve-<slug>` right now. */
export function useSleeveClaim(owner: SleeveOwner, slug: string): boolean {
  return useClaimContext().claims.get(slug) === owner;
}

/** Lets the search preview publish the slugs it is currently showing. */
export function useSetSearchClaims() {
  return useClaimContext().setSearchSlugs;
}
