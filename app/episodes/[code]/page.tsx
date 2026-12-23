import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EpisodeTracklist } from "@/components/episodes/EpisodeTracklist";
import { BackHeader } from "@/components/ui/BackHeader";
import { RouteTransition } from "@/components/ui/RouteTransition";
import { StampLink } from "@/components/ui/Press";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Sleeve } from "@/components/ui/Sleeve";
import {
  getAllEpisodes,
  getEpisodeById,
  getEpisodeByOverallNumber,
  getEpisodeTracklist,
} from "@/lib/data";

type Props = {
  params: Promise<{ code: string }>;
};

export async function generateStaticParams() {
  return getAllEpisodes().map((ep) => ({ code: ep.id }));
}

function parseEpisodeParam(raw: string) {
  const normalized = raw.trim().toLowerCase();
  if (!/^s[1-6]e\d{2}$/.test(normalized)) return undefined;
  return getEpisodeById(normalized);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const episode = parseEpisodeParam(code);
  if (!episode) {
    return { title: "Episode not found — gleek" };
  }
  return {
    title: `${episode.code} ${episode.title} — gleek`,
    description: `All Glee songs performed in ${episode.code}: ${episode.title} (${episode.airDate}).`,
  };
}

export default async function EpisodeDetailPage({ params }: Props) {
  const { code } = await params;
  const episode = parseEpisodeParam(code);
  if (!episode) {
    notFound();
  }

  const tracks = getEpisodeTracklist(episode.id);
  const prevEp = getEpisodeByOverallNumber(episode.overallNumber - 1);
  const nextEp = getEpisodeByOverallNumber(episode.overallNumber + 1);

  return (
    <RouteTransition>
      <BackHeader href={`/episodes?season=${episode.season}`} label={`Season ${episode.season}`} />

      <section className="panel mt-3 p-5" aria-labelledby="episode-title">
        <div className="flex items-center gap-4">
          <Sleeve tone="red" episodeCode={episode.code} size="sm" className="!size-16 !text-[15px]" />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-muted">
              {episode.code} · {episode.airDate}
            </p>
            <h1 id="episode-title" className="font-display text-[30px] leading-8 tracking-[-0.01em] text-ink">
              {episode.title}
            </h1>
          </div>
        </div>

        {episode.summary && (
          <p className="mt-4 text-[14px] leading-5 text-muted">{episode.summary}</p>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3">
          {prevEp ? (
            <StampLink
              href={`/episodes/${prevEp.id}`}
              transitionTypes={["nav-back"]}
              stamp="flat"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[14px] border-2 border-ink bg-transparent px-3 text-[13px] font-semibold text-ink transition-colors hover:bg-tint"
            >
              ← {prevEp.code}
            </StampLink>
          ) : (
            <span className="inline-flex h-11 items-center justify-center rounded-[14px] border border-hair text-[13px] text-muted">
              Series premiere
            </span>
          )}

          {nextEp ? (
            <StampLink
              href={`/episodes/${nextEp.id}`}
              transitionTypes={["nav-forward"]}
              stamp="flat"
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[14px] border-2 border-ink bg-transparent px-3 text-[13px] font-semibold text-ink transition-colors hover:bg-tint"
            >
              {nextEp.code} →
            </StampLink>
          ) : (
            <span className="inline-flex h-11 items-center justify-center rounded-[14px] border border-hair text-[13px] text-muted">
              Series finale
            </span>
          )}
        </div>
      </section>

      <section className="mt-8" aria-labelledby="tracklist-heading">
        <SectionHeader
          id="tracklist-heading"
          title="Tracklist"
          count={{ value: tracks.length, label: tracks.length === 1 ? "song" : "songs" }}
        />
        <EpisodeTracklist tracks={tracks} />
      </section>

      <footer className="mt-8 border-t border-hair pt-4 text-[12px] leading-[18px] text-muted">
        Episode details sourced from{" "}
        <a
          href={episode.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-[3px] hover:text-ink"
        >
          Wikipedia — {episode.title}
        </a>{" "}
        (CC BY-SA 4.0).
      </footer>
    </RouteTransition>
  );
}
