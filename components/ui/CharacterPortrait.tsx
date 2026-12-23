import type { Character, SleeveTone } from "@/lib/data";

export const characterTileTones: Record<SleeveTone, string> = {
  red: "bg-accent text-white",
  ink: "bg-ink text-panel",
  brown: "bg-sleeve-brown text-panel",
  outline: "bg-tint text-ink",
};

type Props = {
  character: Pick<Character, "monogram" | "tone">;
  className?: string;
  monogramClassName?: string;
};

/** Poster Yellow monogram tile for a character. */
export function CharacterPortrait({ character, className = "", monogramClassName = "text-[30px]" }: Props) {
  return (
    <span
      aria-hidden="true"
      className={`grid place-items-center overflow-hidden border-2 border-ink font-display leading-none tracking-[-0.02em] ${characterTileTones[character.tone]} ${monogramClassName} ${className}`}
    >
      {character.monogram}
    </span>
  );
}
