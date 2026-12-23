"use client";

import type { ReactNode } from "react";
import * as m from "motion/react-m";
import { MOTION_TIMING, REVEAL_OFFSET, REVEAL_VIEWPORT } from "@/lib/motion";

/**
 * Tier 4 ambient reveal: a short, once-only rise as a below-the-fold section scrolls into view.
 * `transform` + `opacity` only; never replays. Keep above-the-fold interactive content outside it.
 */
export function RevealSection({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: REVEAL_OFFSET }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={REVEAL_VIEWPORT}
      transition={MOTION_TIMING.reveal}
    >
      {children}
    </m.div>
  );
}
