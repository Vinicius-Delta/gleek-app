import type { Transition } from "motion/react";

/**
 * Gleek motion vocabulary. Four tiers, one set of numbers:
 *  1. vinyl   - signature hero (disc slide-out, rotational settle)
 *  2. snappy / sheet - spatial clarity (tab pill, filter pills, Listen sheet)
 *  3. press   - poster-stamp controls, shuffle kick
 *  4. reveal  - quiet ambient entrances (ease-out, never springy)
 *
 * Everything animates compositor-friendly properties only (transform, opacity).
 */
export const MOTION_SPRINGS = {
  vinyl: { type: "spring", stiffness: 260, damping: 22, mass: 0.9 },
  snappy: { type: "spring", stiffness: 460, damping: 34 },
  press: { type: "spring", stiffness: 600, damping: 32 },
  sheet: { type: "spring", stiffness: 420, damping: 38, mass: 0.9 },
} as const satisfies Record<string, Transition>;

export const MOTION_TIMING = {
  /** Tier 4 section reveal: short ease-out. */
  reveal: { duration: 0.22, ease: "easeOut" },
  /** Backdrop / quick presence fades. */
  fade: { duration: 0.18, ease: "easeOut" },
  /** Inline search preview open/close. Must never feel like a gate. */
  preview: { duration: 0.16, ease: "easeOut" },
  /** Expand/collapse of inline grids and archive rows. */
  expand: { duration: 0.2, ease: "easeOut" },
} as const satisfies Record<string, Transition>;

/** y-offset (px) for Tier 4 reveals. */
export const REVEAL_OFFSET = 12;

/** Viewport options shared by every once-only `whileInView` reveal. */
export const REVEAL_VIEWPORT = { once: true, amount: 0.15 } as const;

/** Poster-stamp press: the control travels into its hard ink shadow. */
export const STAMP_OFFSET = 2;
export const STAMP_OFFSET_SM = 1.5;

/** Only the first batch of rows animates in; long lists never compound delay. */
export const MAX_STAGGER_ITEMS = 8;
export const STAGGER_STEP = 0.03;
const ROW_OFFSET = 8;

/** Entrance delay for row `index`; rows past the cap get none. */
export function staggerDelay(index: number): number {
  return index < MAX_STAGGER_ITEMS ? index * STAGGER_STEP : 0;
}

/**
 * Props for a capped, GPU-only row entrance (`transform` + `opacity`).
 * `inView` waits until the row scrolls into view (for lists below the fold) instead of animating on mount.
 */
export function rowEntrance(index: number, inView = false) {
  const transition = { ...MOTION_TIMING.reveal, delay: staggerDelay(index) };
  const hidden = { opacity: 0, y: ROW_OFFSET };
  const shown = { opacity: 1, y: 0 };
  return inView
    ? { initial: hidden, whileInView: shown, viewport: REVEAL_VIEWPORT, transition }
    : { initial: hidden, animate: shown, transition };
}

/**
 * Poster-stamp press: the control travels down-right into its hard ink shadow, then rebounds.
 * `md` = shadow-hard (3px), `sm` = shadow-hard-sm (2px), `flat` = no shadow (hairline nudge).
 */
export const STAMP_OFFSETS = { md: STAMP_OFFSET, sm: STAMP_OFFSET_SM, flat: 1 } as const;
export type StampSize = keyof typeof STAMP_OFFSETS;

export function stampPress(size: StampSize = "sm") {
  const offset = STAMP_OFFSETS[size];
  return { whileTap: { x: offset, y: offset }, transition: MOTION_SPRINGS.press };
}
