"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import * as m from "motion/react-m";
import { stampPress, type StampSize } from "@/lib/motion";

const MotionLink = m.create(Link);

// DOM animation/drag handlers collide with Motion's own callbacks of the same name.
type Clashing = "onAnimationStart" | "onDrag" | "onDragStart" | "onDragEnd";
type StampProps = { stamp?: StampSize };

/** Next `<Link>` with poster-stamp press physics. Server pages can use it as a leaf. */
export function StampLink({
  stamp = "sm",
  ...props
}: Omit<ComponentProps<typeof Link>, Clashing> & StampProps) {
  return <MotionLink {...stampPress(stamp)} {...props} />;
}

/** External `<a>` with poster-stamp press physics. */
export function StampAnchor({ stamp = "sm", ...props }: Omit<ComponentProps<"a">, Clashing> & StampProps) {
  return <m.a {...stampPress(stamp)} {...props} />;
}
