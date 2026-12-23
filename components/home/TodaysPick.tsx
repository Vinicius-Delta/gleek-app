"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { Button, Chip, PlayIcon } from "@/components/ui/Button";
import { StampLink } from "@/components/ui/Press";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { VinylHero } from "@/components/ui/VinylHero";
import { usePick } from "@/components/pick-context";
import { useListen } from "@/components/listen-context";
import { useSleeveClaim } from "@/components/home/sleeve-claims";
import { MOTION_TIMING } from "@/lib/motion";

/** Swaps its content on `swapKey`: the old pick fades up and out, the new one rises in (opacity/transform only). */
function PickSwap({ swapKey, className, children }: { swapKey: string; className?: string; children: ReactNode }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <m.div
        key={swapKey}
        className={className}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={MOTION_TIMING.fade}
      >
        {children}
      </m.div>
    </AnimatePresence>
  );
}

export function TodaysPick() {
  const { pick, mode, resetToToday } = usePick();
  const { openListen } = useListen();
  const sectionRef = useRef<HTMLElement>(null);
  const first = useRef(true);
  const isToday = mode.kind === "today";
  const claimSleeve = useSleeveClaim("today", pick.song.slug);

  const selectionKey =
    mode.kind === "today"
      ? `today-${pick.dateKey}`
      : mode.kind === "earlier"
        ? `earlier-${mode.offset}`
        : `shuffle-${mode.slug}-${mode.nonce}`;

  // When a pick is chosen from the list below or shuffled, bring the card into view if scrolled past.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = sectionRef.current;
    if (el && el.getBoundingClientRect().top < 0) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    }
  }, [selectionKey]);

  const titleText =
    mode.kind === "today"
      ? "Today’s pick"
      : mode.kind === "shuffle"
        ? "Surprise pick"
        : `${pick.day}’s pick`;

  return (
    <section ref={sectionRef} className="mt-10 scroll-mt-4" aria-labelledby="pick-heading">
      <SectionHeader
        id="pick-heading"
        title={titleText}
        action={
          !isToday && (
            <Chip className="!h-7 !text-[12px]" onClick={resetToToday}>
              Back to today
            </Chip>
          )
        }
      />

      <div className="panel p-4" aria-live="polite">
        <div className="flex items-start justify-between">
          <Link
            href={`/songs/${pick.song.slug}`}
            transitionTypes={["nav-forward"]}
            tabIndex={-1}
            aria-hidden="true"
            className="relative block h-[150px] w-[220px] flex-none"
          >
            {/* Keyed so each new pick gets a fresh disc slide-out; the old record fades out beneath it. */}
            <AnimatePresence mode="popLayout">
              <m.div key={selectionKey} className="absolute inset-0" exit={{ opacity: 0, transition: MOTION_TIMING.fade }}>
                <VinylHero
                  slug={pick.song.slug}
                  tone={pick.tone}
                  episodeCode={pick.episode.code}
                  claimName={claimSleeve}
                />
              </m.div>
            </AnimatePresence>
          </Link>
          <PickSwap swapKey={selectionKey} className="pt-1 text-right">
            <div className="font-display text-[56px] leading-[52px] tabular-nums">{pick.num}</div>
            <div className="mt-2 text-[14px] font-semibold leading-5">{pick.day}</div>
            <div className="text-[14px] leading-5 text-muted">{pick.month}</div>
          </PickSwap>
        </div>

        <PickSwap swapKey={selectionKey} className="mt-4">
          <h3 className="font-display text-[28px] leading-8">
            <Link
              href={`/songs/${pick.song.slug}`}
              transitionTypes={["nav-forward"]}
              className="text-ink transition-colors duration-150 hover:text-accent"
            >
              {pick.title}
            </Link>
          </h3>
          <p className="mt-1 text-[14px] font-medium leading-5">{pick.credit}</p>
          <p className="text-[14px] leading-5 text-muted">
            {pick.episode.code} · {pick.episode.title} · {pick.episode.airDate}
          </p>
        </PickSwap>

        <div className="mt-4 grid grid-cols-[1.5fr_1fr] gap-3">
          <Button
            variant="solid"
            onClick={() =>
              openListen({
                title: pick.title,
                singerDisplay: pick.who,
                episodeCode: pick.episode.code,
                tone: pick.tone,
                listen: pick.performance.listen,
              })
            }
          >
            <PlayIcon />
            Listen
          </Button>
          <StampLink
            href={`/episodes/${pick.episode.id}`}
            transitionTypes={["nav-forward"]}
            stamp="flat"
            className="inline-flex h-[46px] items-center justify-center gap-2 rounded-[14px] border-2 border-ink bg-transparent text-[14px] font-semibold text-ink transition-colors duration-150 hover:bg-tint"
          >
            Episode
          </StampLink>
        </div>
      </div>
    </section>
  );
}
