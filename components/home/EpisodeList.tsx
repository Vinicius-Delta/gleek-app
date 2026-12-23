import { StampLink } from "@/components/ui/Press";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { getAllSeasons, totals } from "@/lib/data";

export function EpisodeList() {
  const seasons = getAllSeasons();

  return (
    <section className="mt-10" aria-labelledby="episodes-heading">
      <SectionHeader id="episodes-heading" title="Seasons" count={{ value: totals.episodes, label: "episodes" }} />
      <div className="panel p-4">
        <ul className="grid grid-cols-2 gap-3">
          {seasons.map((s) => (
            <li key={s.season}>
              <StampLink
                href={`/episodes?season=${s.season}`}
                transitionTypes={["nav-forward"]}
                stamp="flat"
                className="group flex flex-col rounded-[14px] border-2 border-ink bg-tint-soft p-3.5 transition-colors duration-150 hover:bg-tint"
              >
                <span className="font-display text-[24px] leading-7 text-ink transition-colors duration-150 group-hover:text-accent">
                  {s.label}
                </span>
                <span className="mt-1 text-[13px] font-semibold leading-4 text-ink tabular-nums">
                  {s.episodeCount} episodes
                </span>
                <span className="mt-0.5 text-[12px] leading-4 text-muted">{s.years}</span>
              </StampLink>
            </li>
          ))}
        </ul>
        <StampLink
          href="/episodes"
          transitionTypes={["nav-forward"]}
          stamp="flat"
          className="mt-4 inline-flex h-[46px] w-full items-center justify-center rounded-[14px] border-2 border-ink bg-transparent text-[14px] font-semibold text-ink transition-colors duration-150 hover:bg-tint"
        >
          See all {totals.episodes} episodes
        </StampLink>
      </div>
    </section>
  );
}
