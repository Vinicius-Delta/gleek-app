"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import { FilterChip } from "@/components/ui/FilterChip";
import { StaggerItem } from "@/components/ui/StaggerItem";
import * as m from "motion/react-m";
import { SectionHeader } from "@/components/ui/SectionHeader";
import {
  getAllEpisodes,
  getAllSeasons,
  getEpisodeSongCount,
  getEpisodesBySeason,
} from "@/lib/data";

function parseSeasonParam(raw: string | null): number | null {
  if (!raw) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 6 ? n : null;
}

export function EpisodesCatalog() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeSeason = parseSeasonParam(searchParams.get("season"));

  const seasons = useMemo(() => getAllSeasons(), []);
  const episodes = useMemo(
    () => (activeSeason ? getEpisodesBySeason(activeSeason) : getAllEpisodes()),
    [activeSeason],
  );

  const handleSelectSeason = useCallback(
    (season: number | null) => {
      const nextSeason = season === activeSeason ? null : season;
      router.replace(nextSeason ? `/episodes?season=${nextSeason}` : "/episodes", { scroll: false });
    },
    [activeSeason, router],
  );

  return (
    <section className="mt-3" aria-labelledby="all-episodes-heading">
      <SectionHeader
        id="all-episodes-heading"
        title={activeSeason ? `Season ${activeSeason} episodes` : "All episodes"}
        count={{ value: episodes.length, label: episodes.length === 1 ? "episode" : "episodes" }}
      />

      {/* layoutScroll keeps the gliding pill correct while the chip row scrolls horizontally. */}
      <m.div
        layoutScroll
        className="scroll-hidden -mx-4 mt-1 flex gap-2 overflow-x-auto px-4 pb-1"
        role="group"
        aria-label="Filter by season"
      >
        <FilterChip
          layoutId="episodes-season-pill"
          tone="ink"
          active={!activeSeason}
          onClick={() => handleSelectSeason(null)}
        >
          All
        </FilterChip>
        {seasons.map((s) => (
          <FilterChip
            key={s.season}
            layoutId="episodes-season-pill"
            active={activeSeason === s.season}
            onClick={() => handleSelectSeason(s.season)}
          >
            S{s.season}
          </FilterChip>
        ))}
      </m.div>

      <div className="panel mt-4 overflow-hidden">
        <ul>
          {episodes.map((ep, index) => {
            const count = getEpisodeSongCount(ep.id);
            return (
              <StaggerItem key={ep.id} index={index} className="border-t border-hair first:border-t-0">
                <Link
                  href={`/episodes/${ep.id}`}
                  transitionTypes={["nav-forward"]}
                  className="group flex items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-tint-soft active:bg-tint focus-visible:outline-offset-[-3px]"
                >
                  <span className="w-16 flex-none font-display text-[19px] leading-7 tabular-nums text-ink transition-colors duration-150 group-hover:text-accent">
                    {ep.code}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[16px] font-semibold leading-[22px] text-ink transition-colors duration-150 group-hover:text-accent">
                      {ep.title}
                    </div>
                    <div className="text-[13px] leading-5 text-muted">
                      Season {ep.season} · {ep.airDate}
                    </div>
                  </div>
                  <span className="flex-none rounded-full border border-ink/25 bg-tint px-2.5 py-0.5 text-[12px] font-semibold tabular-nums text-ink">
                    {count} {count === 1 ? "song" : "songs"}
                  </span>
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
                    className="flex-none"
                  >
                    <path d="m9 5 7 7-7 7" />
                  </svg>
                </Link>
              </StaggerItem>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
