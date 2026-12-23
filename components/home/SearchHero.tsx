"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, useIsPresent } from "motion/react";
import * as m from "motion/react-m";
import { Chip } from "@/components/ui/Button";
import { MorphSleeve } from "@/components/ui/MorphSleeve";
import { StampLink } from "@/components/ui/Press";
import { useSetSearchClaims, useSleeveClaim } from "@/components/home/sleeve-claims";
import { episodeCode, getEpisodeById, searchChips, type Song } from "@/lib/data";
import { MOTION_TIMING } from "@/lib/motion";
import { searchSongs } from "@/lib/search";

const INLINE_PREVIEW_CAP = 6;

function PreviewRow({ song }: { song: Song }) {
  // An exiting panel is still mounted for a moment: it must not hold a view-transition name.
  const isPresent = useIsPresent();
  const claim = useSleeveClaim("search", song.slug);
  const firstPerf = song.performances[0];
  const ep = getEpisodeById(firstPerf.episodeId);
  const epCode = ep?.code ?? episodeCode(firstPerf.episodeId);
  const extraEps = song.performances.length - 1;

  return (
    <li className="border-t border-hair first:border-t-0">
      <Link
        href={`/songs/${song.slug}`}
        transitionTypes={["nav-forward"]}
        className="group flex items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-tint-soft active:bg-tint focus-visible:outline-offset-[-3px]"
      >
        <MorphSleeve slug={song.slug} claim={claim && isPresent} tone={song.tone} episodeCode={epCode} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[16px] font-semibold leading-[22px] transition-colors duration-150 group-hover:text-accent">
            {song.title}
          </div>
          <div className="truncate text-[13px] leading-5 text-muted">{firstPerf.singerDisplay}</div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded-full border border-ink/25 bg-tint px-2 py-0.5 text-[11px] font-semibold leading-4 text-ink">
              {epCode}
              {ep ? ` · ${ep.title}` : ""}
            </span>
            {extraEps > 0 && <span className="text-[11px] font-semibold text-accent">+{extraEps} more</span>}
          </div>
        </div>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#1A1208"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="flex-none text-muted transition-transform duration-150 group-hover:translate-x-0.5"
        >
          <path d="m9 5 7 7-7 7" />
        </svg>
      </Link>
    </li>
  );
}

export function SearchHero() {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const statusId = useId();
  const [query, setQuery] = useState("");

  const trimmed = query.trim();
  const isActive = trimmed.length >= 2;

  const matches = useMemo(() => (isActive ? searchSongs(trimmed) : []), [isActive, trimmed]);
  const preview = matches.slice(0, INLINE_PREVIEW_CAP);
  const noMatch = isActive && matches.length === 0;

  // Publish which sleeves the preview shows so Home's other sections yield their view-transition names.
  const setSearchClaims = useSetSearchClaims();
  const previewSlugs = preview.map((s) => s.slug).join("|");
  useEffect(() => {
    setSearchClaims(previewSlugs ? previewSlugs.split("|") : []);
  }, [previewSlugs, setSearchClaims]);

  return (
    <section className="mt-2" aria-labelledby="search-title">
      <h1 id="search-title" className="font-display text-[36px] leading-[38px] tracking-[-0.01em]">
        Who sang that song?
      </h1>

      <label
        htmlFor={inputId}
        className="mt-4 flex h-14 items-center gap-3 rounded-full border-2 border-ink bg-white px-5 shadow-hard focus-within:border-accent"
      >
        <svg
          width="20"
          height="20"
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
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search a song, singer or episode"
          aria-label="Search a song, singer or episode"
          aria-describedby={statusId}
          className="min-w-0 flex-1 border-0 bg-transparent text-[16px] outline-none placeholder:text-muted"
        />
        {query.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="grid size-7 flex-none place-items-center rounded-full text-muted transition-colors hover:bg-tint hover:text-ink"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        )}
      </label>

      <div className="scroll-hidden -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
        {searchChips.map((chip) => (
          <Chip
            key={chip}
            onClick={() => {
              setQuery(chip);
              inputRef.current?.focus();
            }}
          >
            {chip}
          </Chip>
        ))}
      </div>

      {/* Only the preview panel animates; heading, input and chips render instantly. */}
      <AnimatePresence initial={false}>
        {preview.length > 0 && (
          <m.div
            key="preview"
            className="panel mt-4 overflow-hidden"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={MOTION_TIMING.preview}
          >
            <ul>
              {preview.map((song) => (
                <PreviewRow key={song.slug} song={song} />
              ))}
            </ul>
            {matches.length > INLINE_PREVIEW_CAP && (
              <div className="border-t border-hair px-4 py-3">
                <StampLink
                  href={`/songs?q=${encodeURIComponent(trimmed)}`}
                  transitionTypes={["nav-forward"]}
                  stamp="flat"
                  className="inline-flex h-10 w-full items-center justify-center rounded-[12px] border-2 border-ink bg-transparent text-[14px] font-semibold text-ink transition-colors duration-150 hover:bg-tint"
                >
                  See all {matches.length} matches
                </StampLink>
              </div>
            )}
          </m.div>
        )}
      </AnimatePresence>

      <p
        id={statusId}
        role="status"
        className={noMatch ? "mt-3 text-[14px] leading-5 text-muted" : "sr-only"}
      >
        {noMatch
          ? `Nothing for “${trimmed}” across Seasons 1–6. Try a singer like Rachel or Blaine, or part of a title.`
          : isActive
            ? `Showing ${preview.length} of ${matches.length} matches across Seasons 1–6 for ${trimmed}.`
            : ""}
      </p>
    </section>
  );
}
