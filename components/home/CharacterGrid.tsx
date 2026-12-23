"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { Button } from "@/components/ui/Button";
import { CharacterPortrait } from "@/components/ui/CharacterPortrait";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { getAllCharacters, getFeaturedCharacters, totals } from "@/lib/data";
import { MOTION_TIMING, staggerDelay } from "@/lib/motion";

export function CharacterGrid() {
  const [expanded, setExpanded] = useState(false);
  const featured = getFeaturedCharacters();
  const all = getAllCharacters();
  const visible = expanded ? all : featured;
  const featuredIds = new Set(featured.map((c) => c.id));
  const hasMore = all.length > featured.length;
  let extraIndex = 0;

  return (
    <section className="mt-10" aria-labelledby="characters-heading">
      <SectionHeader
        id="characters-heading"
        title="Meet the glee club"
        count={{ value: totals.characters, label: "characters" }}
      />
      <div className="panel p-4">
        {/* Featured tiles stay mounted; the rest fade up in a short capped stagger and leave via popLayout. */}
        <ul className="relative grid grid-cols-3 gap-x-3 gap-y-5">
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map((c) => {
              const isExtra = !featuredIds.has(c.id);
              const delay = isExtra ? staggerDelay(extraIndex++) : 0;
              return (
                <m.li
                  key={c.id}
                  initial={isExtra ? { opacity: 0, y: 10 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  transition={{ ...MOTION_TIMING.expand, delay }}
                >
                  <Link
                    href={`/songs?character=${encodeURIComponent(c.id)}`}
                    transitionTypes={["nav-forward"]}
                    aria-label={`${c.name}, played by ${c.actor}`}
                    className="group flex w-full flex-col text-left"
                  >
                    <CharacterPortrait
                      character={c}
                      className="aspect-square w-full rounded-[14px] transition-colors duration-150 group-hover:border-accent"
                    />
                    <span className="mt-2 block truncate font-display text-[20px] leading-6 transition-colors duration-150 group-hover:text-accent">
                      {c.shortName}
                    </span>
                    <span className="mt-0.5 block truncate text-[12px] leading-4 text-muted">{c.actor}</span>
                  </Link>
                </m.li>
              );
            })}
          </AnimatePresence>
        </ul>
        {hasMore && (
          <Button
            variant="quiet"
            layout="position"
            className="mt-5"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? "Show featured cast" : `See all ${totals.characters} characters`}
          </Button>
        )}
      </div>
    </section>
  );
}
