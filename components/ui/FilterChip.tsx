"use client";

import type { ComponentProps, ReactNode } from "react";
import * as m from "motion/react-m";
import { MOTION_SPRINGS, stampPress } from "@/lib/motion";

type Props = Omit<ComponentProps<typeof m.button>, "children"> & {
  active: boolean;
  /** Shared across every chip in one filter row so the active pill glides between them. */
  layoutId: string;
  /** Pill colour: "ink" for the reset chip ("All"), "accent" for a concrete filter. */
  tone?: "ink" | "accent";
  children: ReactNode;
};

const pillTone = { ink: "bg-ink", accent: "bg-accent" } as const;
const textTone = { ink: "text-panel", accent: "text-white" } as const;

/** Filter pill whose active highlight is a shared `layoutId` element that glides to the new selection. */
export function FilterChip({ active, layoutId, tone = "accent", className = "", children, type = "button", ...props }: Props) {
  return (
    <m.button
      type={type}
      aria-pressed={active}
      {...stampPress("flat")}
      className={`relative h-9 whitespace-nowrap rounded-full border-2 border-ink bg-transparent px-3.5 text-[14px] font-semibold transition-colors duration-150 ${
        active ? "" : "hover:bg-tint"
      } ${className}`}
      {...props}
    >
      {active && (
        <m.span
          layoutId={layoutId}
          aria-hidden="true"
          className={`absolute inset-0 rounded-full ${pillTone[tone]}`}
          transition={MOTION_SPRINGS.snappy}
        />
      )}
      <span className={`relative ${active ? textTone[tone] : "text-ink"}`}>{children}</span>
    </m.button>
  );
}
