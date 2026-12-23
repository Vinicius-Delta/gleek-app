"use client";

import { LazyMotion, MotionConfig, domMax } from "motion/react";
import type { ReactNode } from "react";

/**
 * Root Motion provider. `domMax` is required for `layout`/`layoutId` (tab pill, filter pills)
 * and `drag` (Listen sheet). `strict` forces every component onto the lightweight `m.*` imports.
 * `reducedMotion="user"` drops transform travel when `prefers-reduced-motion: reduce` is set.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
