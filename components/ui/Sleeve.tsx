import type { SleeveTone } from "@/lib/data";

const tones: Record<SleeveTone, string> = {
  red: "bg-accent text-white",
  ink: "bg-ink text-panel",
  brown: "bg-sleeve-brown text-panel",
  outline: "bg-panel text-ink",
};

const sizes = {
  /** 56px thumbnail used in the week list and song rows. */
  sm: "size-14 rounded-lg px-1.5 pb-[5px] text-[14px] leading-4",
  /** 150px sleeve on the pick card. */
  lg: "size-[150px] rounded-md p-3.5 text-[42px] leading-[42px] tracking-[-0.03em]",
} as const;

type Props = {
  tone: SleeveTone;
  episodeCode: string;
  size?: keyof typeof sizes;
  className?: string;
};

/** Flat record sleeve showing the episode code (e.g. S2E15). Decorative: the code is repeated in text nearby. */
export function Sleeve({ tone, episodeCode, size = "sm", className = "" }: Props) {
  return (
    <span
      aria-hidden="true"
      className={`relative flex flex-none items-end overflow-hidden border-2 border-ink font-display tabular-nums ${tones[tone]} ${sizes[size]} ${className}`}
    >
      {episodeCode}
    </span>
  );
}
