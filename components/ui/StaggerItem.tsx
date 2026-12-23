"use client";

import type { ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { MAX_STAGGER_ITEMS, rowEntrance } from "@/lib/motion";

type Props = {
  /** Position in the rendered list. Only the first `MAX_STAGGER_ITEMS` rows animate. */
  index: number;
  /** Wait for the row to scroll into view instead of animating on mount. */
  inView?: boolean;
  className?: string;
  children: ReactNode;
};

/**
 * A list row with a capped entrance stagger (transform/opacity only, never `layout`).
 * Rows past the cap, and everything under reduced motion, render as a plain `<li>`, so a 50-row
 * catalog chunk adds no per-row Motion work and no compounding delay.
 */
export function StaggerItem({ index, inView = false, className, children }: Props) {
  const reduce = useReducedMotion();
  if (reduce || index >= MAX_STAGGER_ITEMS) return <li className={className}>{children}</li>;
  return (
    <m.li className={className} {...rowEntrance(index, inView)}>
      {children}
    </m.li>
  );
}
