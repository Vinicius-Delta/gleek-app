"use client";

import type { ComponentProps } from "react";
import * as m from "motion/react-m";
import { stampPress } from "@/lib/motion";

// Poster-stamp press: Motion moves the control into its ink shadow; `active:shadow-none` flattens it.
const base =
  "inline-flex items-center justify-center gap-2 rounded-[14px] border-2 border-ink text-[14px] font-semibold transition-colors duration-150";

const variants = {
  solid: "h-[46px] bg-accent text-white shadow-hard-sm active:shadow-none hover:bg-accent-dark",
  line: "h-[46px] bg-transparent text-ink hover:bg-tint",
  quiet: "h-[46px] w-full bg-transparent text-ink hover:bg-tint",
} as const;

type ButtonProps = ComponentProps<typeof m.button>;
type Props = Omit<ButtonProps, "children"> & {
  variant?: keyof typeof variants;
  children?: React.ReactNode;
};

export function Button({ variant = "line", className = "", type = "button", ...props }: Props) {
  return (
    <m.button
      type={type}
      {...stampPress(variant === "solid" ? "sm" : "flat")}
      className={`${base} ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

/** Small outlined pill, used for search suggestions and "Back to today". */
export function Chip({ className = "", type = "button", children, ...props }: Omit<ButtonProps, "children"> & { children?: React.ReactNode }) {
  return (
    <m.button
      type={type}
      {...stampPress("flat")}
      className={`h-9 whitespace-nowrap rounded-full border-2 border-ink bg-transparent px-3.5 text-[14px] font-semibold text-ink transition-colors duration-150 hover:bg-tint ${className}`}
      {...props}
    >
      {children}
    </m.button>
  );
}

export function PlayIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 12 12" fill="#fff" aria-hidden="true">
      <path d="M2.5 1.5v9l8-4.5z" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

/** 44px circular icon button with the hard poster shadow. */
export function RoundButton({
  red = false,
  className = "",
  type = "button",
  children,
  ...props
}: Omit<ButtonProps, "children"> & { red?: boolean; children?: React.ReactNode }) {
  return (
    <m.button
      type={type}
      {...stampPress("sm")}
      className={`grid size-11 flex-none place-items-center rounded-full border-2 border-ink shadow-hard-sm transition-colors duration-150 active:shadow-none ${
        red ? "bg-accent text-white hover:bg-accent-dark" : "bg-panel text-ink hover:bg-tint"
      } ${className}`}
      {...props}
    >
      {children}
    </m.button>
  );
}
