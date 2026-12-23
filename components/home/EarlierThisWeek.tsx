"use client";

import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { Button } from "@/components/ui/Button";
import { MorphSleeve } from "@/components/ui/MorphSleeve";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { usePick } from "@/components/pick-context";
import { useSleeveClaim } from "@/components/home/sleeve-claims";
import { MOTION_SPRINGS, MOTION_TIMING, staggerDelay } from "@/lib/motion";
import type { DailyPick } from "@/lib/picks";

function EarlierRow({ pick: w, active, enterIndex, onSelect }: { pick: DailyPick; active: boolean; enterIndex: number; onSelect: () => void }) {
  const claim = useSleeveClaim("earlier", w.song.slug);

  return (
    <m.li
      className="border-t border-hair first:border-t-0"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...MOTION_TIMING.expand, delay: staggerDelay(enterIndex) }}
    >
      <button
        type="button"
        aria-pressed={active}
        aria-label={`${w.day} ${w.num} ${w.month}: ${w.title}`}
        onClick={onSelect}
        className={`relative grid min-h-20 w-full grid-cols-[56px_1fr_40px] items-center gap-4 px-4 py-3 text-left transition-colors duration-150 hover:bg-tint-soft active:bg-tint focus-visible:rounded-xl focus-visible:outline-offset-[-3px] ${
          active ? "bg-tint" : ""
        }`}
      >
        {/* One shared accent rail that slides to whichever row is selected. */}
        {active && (
          <m.span
            layoutId="earlier-active-rail"
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-1 bg-accent"
            transition={MOTION_SPRINGS.snappy}
          />
        )}
        <MorphSleeve slug={w.song.slug} claim={claim} tone={w.tone} episodeCode={w.episode.code} />
        <span className="min-w-0">
          <span className="block truncate font-display text-[20px] leading-6">{w.title}</span>
          <span className="block truncate text-[14px] font-medium leading-5">{w.who}</span>
          <span className="block truncate text-[12px] leading-4 text-muted">
            {w.episode.code} · {w.episode.title}
          </span>
        </span>
        <span className="text-right">
          <b className="block text-[12px] font-semibold leading-4 text-muted">{w.short}</b>
          <span className={`block font-display text-[24px] leading-7 tabular-nums ${active ? "text-accent" : ""}`}>
            {w.num}
          </span>
        </span>
      </button>
    </m.li>
  );
}

export function EarlierThisWeek() {
  const { mode, earlierPicks, canLoadMoreEarlier, selectOffset, loadMoreEarlier } = usePick();
  const last = earlierPicks[earlierPicks.length - 1];
  // The first page renders in place; each later batch of 7 staggers in from its own first row.
  const initialCount = 6;
  const batchSize = 7;

  return (
    <section className="mt-10" aria-labelledby="earlier-heading">
      <SectionHeader
        id="earlier-heading"
        title="Earlier this week"
        count={{ value: earlierPicks.length, label: "picks" }}
      />

      <div className="panel overflow-hidden">
        {earlierPicks.length === 0 ? (
          <p className="px-4 py-6 text-center text-[14px] leading-5 text-muted">
            No earlier picks yet. Today’s song is the first one on the shelf.
          </p>
        ) : (
          <ul>
            <AnimatePresence initial={false}>
              {earlierPicks.map((w, i) => (
                <EarlierRow
                  key={w.dateKey}
                  pick={w}
                  active={mode.kind === "earlier" && mode.offset === w.offset}
                  enterIndex={Math.max(0, i - initialCount) % batchSize}
                  onSelect={() => selectOffset(w.offset)}
                />
              ))}
            </AnimatePresence>
          </ul>
        )}
        {canLoadMoreEarlier && last && (
          <div className="border-t border-hair p-4">
            <Button variant="quiet" layout="position" className="!h-11" onClick={loadMoreEarlier}>
              See picks before {last.num} {last.shortMonth}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
