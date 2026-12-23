import { Wordmark } from "@/components/ui/Wordmark";
import { sources, totals } from "@/lib/data";

const link = "underline underline-offset-[3px] transition-colors duration-150 hover:text-ink";

export function Footer() {
  return (
    <footer className="mt-10 border-t-2 border-ink pt-6 text-[12px] leading-[18px] text-muted">
      <Wordmark className="!text-[30px] !leading-7" />
      <p className="mt-3 text-[14px] font-medium leading-5 text-ink">
        An unofficial fan project, built because someone always asks which episode that song was in.
      </p>
      <p className="mt-1">
        Not affiliated with or endorsed by the makers of Glee. Song titles and recordings belong to their rights
        holders. All {totals.seasons} seasons: {totals.songs} songs, {totals.episodes} episodes,{" "}
        {totals.characters} characters.
      </p>
      <p className="mt-3">
        Episode &amp; song metadata sourced from Wikipedia (CC BY-SA 4.0):{" "}
        {sources.map((src, i) => (
          <span key={src.url}>
            <a className={link} href={src.url} target="_blank" rel="noopener noreferrer">
              {src.label.replace(/^Wikipedia — /, "")}
            </a>
            {i < sources.length - 1 ? ", " : "."}
          </span>
        ))}
      </p>
    </footer>
  );
}
