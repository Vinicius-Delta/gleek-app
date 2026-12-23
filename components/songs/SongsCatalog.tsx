"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Button, PlayIcon, RoundButton } from "@/components/ui/Button";
import { FilterChip } from "@/components/ui/FilterChip";
import { MorphSleeve } from "@/components/ui/MorphSleeve";
import { StaggerItem } from "@/components/ui/StaggerItem";
import * as m from "motion/react-m";
import { CharacterPortrait } from "@/components/ui/CharacterPortrait";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { useListen } from "@/components/listen-context";
import {
  episodeCode,
  getAllCharacters,
  getAllSeasons,
  getCharacterById,
  getEpisodeById,
} from "@/lib/data";
import { searchSongs } from "@/lib/search";

const CHUNK_SIZE = 50;

function parseSeasonParam(raw: string | null): number | null {
  if (!raw) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 6 ? n : null;
}

export function SongsCatalog() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { openListen } = useListen();
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const urlQ = searchParams.get("q") ?? "";
  const rawChar = searchParams.get("character") ?? "";
  const activeCharacter = rawChar ? getCharacterById(rawChar) : undefined;
  const activeCharacterId = activeCharacter?.id ?? "";
  const activeSeason = parseSeasonParam(searchParams.get("season"));

  const [query, setQuery] = useState(urlQ);
  const filterKey = `${query.trim()}|${activeSeason ?? ""}|${activeCharacterId}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  const [visibleCount, setVisibleCount] = useState(CHUNK_SIZE);

  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setVisibleCount(CHUNK_SIZE);
  }

  // Sync external URL changes (e.g. back/forward or TabBar reset) without clobbering active typing.
  useEffect(() => {
    if (document.activeElement !== inputRef.current) {
      setQuery(urlQ);
    }
  }, [urlQ]);

  const commitUrl = useCallback(
    (nextQ: string, nextCharId: string, nextSeason: number | null) => {
      const params = new URLSearchParams();
      const trimmedQ = nextQ.trim();
      if (trimmedQ) params.set("q", trimmedQ);
      if (nextSeason) params.set("season", String(nextSeason));
      if (nextCharId) params.set("character", nextCharId);
      const qs = params.toString();
      router.replace(qs ? `/songs?${qs}` : "/songs", { scroll: false });
    },
    [router],
  );

  const scheduleUrlSync = useCallback(
    (nextQ: string, nextCharId: string, nextSeason: number | null) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        debounceTimerRef.current = null;
        commitUrl(nextQ, nextCharId, nextSeason);
      }, 150);
    },
    [commitUrl],
  );

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const seasons = useMemo(() => getAllSeasons(), []);
  const characters = useMemo(() => getAllCharacters(), []);

  const results = useMemo(
    () =>
      searchSongs(query, {
        characterId: activeCharacterId || undefined,
        season: activeSeason ?? undefined,
      }),
    [query, activeCharacterId, activeSeason],
  );

  const visibleResults = results.slice(0, visibleCount);
  const remainingCount = Math.max(0, results.length - visibleResults.length);
  const hasActiveFilter =
    query.trim().length > 0 || Boolean(activeCharacterId) || Boolean(activeSeason);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (value === "") {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      commitUrl("", activeCharacterId, activeSeason);
    } else {
      scheduleUrlSync(value, activeCharacterId, activeSeason);
    }
  };

  const handleSelectSeason = (season: number | null) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const nextSeason = season === activeSeason ? null : season;
    commitUrl(query, activeCharacterId, nextSeason);
  };

  const handleSelectCharacter = (charId: string) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const nextId = charId === activeCharacterId ? "" : charId;
    commitUrl(query, nextId, activeSeason);
  };

  const clearAllFilters = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setQuery("");
    commitUrl("", "", null);
    inputRef.current?.focus();
  };

  return (
    <section className="mt-3" aria-labelledby="songs-catalog-heading">
      <SectionHeader
        id="songs-catalog-heading"
        title={activeSeason ? `Season ${activeSeason} songs` : "All songs"}
        count={{ value: results.length, label: results.length === 1 ? "song" : "songs" }}
      />

      <label
        htmlFor={inputId}
        className="flex h-13 items-center gap-3 rounded-full border-2 border-ink bg-white px-4 shadow-hard-sm focus-within:border-accent"
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#1A1208"
          strokeWidth="2.4"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.8-3.8" />
        </svg>
        <input
          id={inputId}
          name="q"
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          placeholder="Filter by song, singer or episode (e.g. S2E15)"
          aria-label="Filter Glee songs"
          className="min-w-0 flex-1 border-0 bg-transparent text-[15px] outline-none placeholder:text-muted"
        />
        {query.length > 0 && (
          <button
            type="button"
            onClick={() => handleQueryChange("")}
            aria-label="Clear search query"
            className="grid size-7 flex-none place-items-center rounded-full text-muted transition-colors hover:bg-tint hover:text-ink"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        )}
      </label>

      {/* layoutScroll keeps the gliding pills correct while the chip rows scroll horizontally. */}
      <m.div
        layoutScroll
        className="scroll-hidden -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1"
        role="group"
        aria-label="Filter by season"
      >
        <FilterChip
          layoutId="songs-season-pill"
          tone="ink"
          active={!activeSeason}
          onClick={() => handleSelectSeason(null)}
        >
          All seasons
        </FilterChip>
        {seasons.map((s) => (
          <FilterChip
            key={s.season}
            layoutId="songs-season-pill"
            active={s.season === activeSeason}
            onClick={() => handleSelectSeason(s.season)}
          >
            S{s.season}
          </FilterChip>
        ))}
      </m.div>

      <m.div
        layoutScroll
        className="scroll-hidden -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1"
        role="group"
        aria-label="Filter by character"
      >
        <FilterChip
          layoutId="songs-character-pill"
          tone="ink"
          active={!activeCharacterId}
          onClick={() => handleSelectCharacter("")}
        >
          All cast
        </FilterChip>
        {characters.map((c) => (
          <FilterChip
            key={c.id}
            layoutId="songs-character-pill"
            active={c.id === activeCharacterId}
            onClick={() => handleSelectCharacter(c.id)}
          >
            {c.shortName}
          </FilterChip>
        ))}
      </m.div>

      {hasActiveFilter && (
        activeCharacter ? (
          <div className="panel mt-3 flex items-center gap-3 px-3.5 py-2.5">
            <CharacterPortrait
              character={activeCharacter}
              className="size-11 flex-none rounded-[12px]"
              monogramClassName="text-[16px]"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-[18px] leading-5 text-ink">{activeCharacter.name}</p>
              <p className="truncate text-[12px] leading-4 text-muted">
                {activeCharacter.actor}
                {activeSeason ? ` · Season ${activeSeason}` : ""}
                {query.trim() ? ` · “${query.trim()}”` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={clearAllFilters}
              className="flex-none text-[13px] font-semibold text-accent underline underline-offset-2 hover:text-accent-dark"
            >
              Clear
            </button>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted">
            <span>
              {activeSeason ? (
                <>
                  <strong className="font-semibold text-ink">Season {activeSeason}</strong>
                  {" · "}
                </>
              ) : null}
              All singers
              {query.trim() ? (
                <>
                  {" "}
                  matching <strong className="font-semibold text-ink">“{query.trim()}”</strong>
                </>
              ) : null}
            </span>
            <button
              type="button"
              onClick={clearAllFilters}
              className="font-semibold text-accent underline underline-offset-2 hover:text-accent-dark"
            >
              Clear filters
            </button>
          </div>
        )
      )}

      <div className="panel mt-4 overflow-hidden">
        {results.length === 0 ? (
          <div className="px-5 py-8 text-center">
            <p className="font-display text-[20px] leading-6 text-ink">No matching songs</p>
            <p className="mt-1.5 text-[14px] leading-5 text-muted">
              No songs matched your current search, season, or singer filter.
            </p>
            <Button
              variant="solid"
              onClick={clearAllFilters}
              className="mt-4 !h-10 !rounded-[12px] px-4"
            >
              Reset filters
            </Button>
          </div>
        ) : (
          <>
            <ul>
              {visibleResults.map((song, index) => {
                const matchingPerf =
                  song.performances.find(
                    (p) =>
                      (!activeCharacterId || p.characterIds.includes(activeCharacterId)) &&
                      (!activeSeason || getEpisodeById(p.episodeId)?.season === activeSeason),
                  ) ?? song.performances[0];
                const ep = getEpisodeById(matchingPerf.episodeId);
                const epCode = ep?.code ?? episodeCode(matchingPerf.episodeId);
                const extraEps = song.performances.length - 1;

                return (
                  <StaggerItem
                    key={song.slug}
                    index={index}
                    className="group flex items-center gap-3 border-t border-hair px-4 py-3 first:border-t-0"
                  >
                    <Link
                      href={`/songs/${song.slug}`}
                      transitionTypes={["nav-forward"]}
                      className="flex min-w-0 flex-1 items-center gap-3"
                    >
                      <MorphSleeve slug={song.slug} tone={song.tone} episodeCode={epCode} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[16px] font-semibold leading-[22px] transition-colors duration-150 group-hover:text-accent">
                            {song.title}
                          </span>
                          {song.isMashup && (
                            <span className="flex-none rounded-full border border-ink/25 bg-gold/30 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink">
                              Mashup
                            </span>
                          )}
                        </div>
                        <div className="truncate text-[13px] leading-5 text-muted">
                          {matchingPerf.singerDisplay}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px] leading-4 text-muted">
                          <span>
                            {epCode}
                            {ep ? ` · ${ep.title}` : ""}
                          </span>
                          {extraEps > 0 && (
                            <span className="font-semibold text-accent">
                              +{extraEps} {extraEps === 1 ? "reprise" : "reprises"}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                    <RoundButton
                      red
                      aria-label={`Listen to ${song.title}`}
                      onClick={() =>
                        openListen({
                          title: song.title,
                          singerDisplay: matchingPerf.singerDisplay,
                          episodeCode: epCode,
                          tone: song.tone,
                          listen: matchingPerf.listen,
                        })
                      }
                    >
                      <PlayIcon />
                    </RoundButton>
                  </StaggerItem>
                );
              })}
            </ul>
            {remainingCount > 0 && (
              <div className="border-t border-hair p-4">
                <Button
                  variant="quiet"
                  className="!h-11"
                  onClick={() => setVisibleCount((count) => count + CHUNK_SIZE)}
                >
                  Show more ({Math.min(CHUNK_SIZE, remainingCount)} of {remainingCount} left)
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
