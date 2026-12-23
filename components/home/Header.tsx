"use client";

import { useState } from "react";
import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { RoundButton } from "@/components/ui/Button";
import { Wordmark } from "@/components/ui/Wordmark";
import { usePick } from "@/components/pick-context";
import { MOTION_SPRINGS } from "@/lib/motion";

export { Wordmark };

export function Header() {
  const { shuffle } = usePick();
  const reduce = useReducedMotion();
  // Each tap adds a half turn; a spring chases the target so rapid taps stay responsive and interruptible.
  const [kicks, setKicks] = useState(0);

  return (
    <header className="flex h-[60px] items-center justify-between">
      <Wordmark />
      <RoundButton
        aria-label="Surprise me with a song"
        title="Surprise me"
        onClick={() => {
          setKicks((n) => n + 1);
          shuffle();
        }}
      >
        <m.svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          animate={{ rotate: reduce ? 0 : kicks * 180 }}
          transition={MOTION_SPRINGS.press}
        >
          <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
        </m.svg>
      </RoundButton>
    </header>
  );
}
