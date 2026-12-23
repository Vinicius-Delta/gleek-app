"use client";

import { useIsPresent, useReducedMotion, type Variants } from "motion/react";
import * as m from "motion/react-m";
import type { SleeveTone } from "@/lib/data";
import { MOTION_SPRINGS } from "@/lib/motion";
import { MorphSleeve } from "@/components/ui/MorphSleeve";

type Props = {
  slug: string;
  tone: SleeveTone;
  episodeCode: string;
  /** Own the `sleeve-<slug>` view-transition name (see MorphSleeve). */
  claimName?: boolean;
};

const DISC_REST_X = 70;

const motionVariants: Variants = {
  hidden: { x: 0, rotate: -38 },
  settled: { x: DISC_REST_X, rotate: 0, transition: MOTION_SPRINGS.vinyl },
  peek: { x: DISC_REST_X + 8, rotate: 10, transition: MOTION_SPRINGS.press },
};

// Reduced motion: no travel or spin, just an opacity reveal at the resting position.
const reducedVariants: Variants = {
  hidden: { x: DISC_REST_X, rotate: 0, opacity: 0 },
  settled: { x: DISC_REST_X, rotate: 0, opacity: 1, transition: { duration: 0.2 } },
  peek: { x: DISC_REST_X, rotate: 0, opacity: 1 },
};

/**
 * The signature record: sleeve with the vinyl disc sliding out from behind it on a spring, then a
 * tactile peek on hover/press. The disc is a Motion sibling behind the sleeve; only the sleeve shell
 * carries the cross-route view-transition name, so the two engines never touch the same node.
 */
export function VinylHero({ slug, tone, episodeCode, claimName = true }: Props) {
  const reduce = useReducedMotion();
  // An exiting copy (AnimatePresence) must release its view-transition name immediately.
  const isPresent = useIsPresent();

  return (
    <m.div
      className="relative h-[150px] w-[220px] flex-none"
      initial="hidden"
      animate="settled"
      whileHover={reduce ? undefined : "peek"}
      whileTap={reduce ? undefined : "peek"}
    >
      <m.div className="disc" aria-hidden="true" variants={reduce ? reducedVariants : motionVariants}>
        <div className="disc-label" />
      </m.div>
      <MorphSleeve
        slug={slug}
        claim={claimName && isPresent}
        tone={tone}
        episodeCode={episodeCode}
        size="lg"
        className="absolute left-0 top-0"
      />
    </m.div>
  );
}
