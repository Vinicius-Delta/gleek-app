import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackHeader } from "@/components/ui/BackHeader";
import { CharacterPortrait } from "@/components/ui/CharacterPortrait";
import { StampAnchor, StampLink } from "@/components/ui/Press";
import { RouteTransition } from "@/components/ui/RouteTransition";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Sleeve } from "@/components/ui/Sleeve";
import { VinylHero } from "@/components/ui/VinylHero";
import {
  episodeCode,
  formatSongCredit,
  getAllSongs,
  getCharacterById,
  getEpisodeById,
  getSongBySlug,
  getSourceLabel,
  type Character,
} from "@/lib/data";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return getAllSongs().map((song) => ({ slug: song.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const song = getSongBySlug(slug);
  if (!song) {
    return { title: "Song not found — gleek" };
  }
  const firstEp = getEpisodeById(song.performances[0].episodeId);
  return {
    title: `${song.title} — gleek`,
    description: `${song.title} (${formatSongCredit(song)})${firstEp ? ` · ${firstEp.code} ${firstEp.title}` : ""}.`,
  };
}

export default async function SongDetailPage({ params }: Props) {
  const { slug } = await params;
  const song = getSongBySlug(slug);
  if (!song) {
    notFound();
  }

  const primaryPerf = song.performances[0];
  const primaryEp = getEpisodeById(primaryPerf.episodeId);
  const primaryCode = primaryEp?.code ?? episodeCode(primaryPerf.episodeId);
  const isReprise = song.performances.length > 1;

  // Deduplicate credited characters and ensembles across all performances of this song
  const characterMap = new Map<string, Character>();
  const ensembleSet = new Set<string>();
  for (const perf of song.performances) {
    for (const cid of perf.characterIds) {
      const char = getCharacterById(cid);
      if (char && !characterMap.has(char.id)) {
        characterMap.set(char.id, char);
      }
    }
    for (const ens of perf.ensembles) {
      ensembleSet.add(ens);
    }
  }
  const creditedCharacters = [...characterMap.values()];
  const creditedEnsembles = [...ensembleSet];

  return (
    <RouteTransition>
      <BackHeader href="/songs" label="All songs" />

      <section className="panel mt-3 p-5" aria-labelledby="song-title">
        <div className="flex items-start justify-between gap-3">
          <VinylHero slug={song.slug} tone={song.tone} episodeCode={primaryCode} />
          <div className="text-right">
            <span className="inline-block rounded-full border-2 border-ink bg-tint px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em] text-ink">
              {isReprise ? `${song.performances.length} episodes` : primaryCode}
            </span>
            {song.isMashup && (
              <span className="mt-2 block rounded-full border-2 border-ink bg-gold px-2.5 py-0.5 text-center text-[11px] font-bold uppercase tracking-[0.06em] text-ink">
                Mashup
              </span>
            )}
          </div>
        </div>

        <h1 id="song-title" className="mt-5 font-display text-[32px] leading-9 tracking-[-0.01em] text-ink">
          {song.title}
        </h1>
        <p className="mt-1.5 text-[14px] font-medium leading-5 text-ink">
          {formatSongCredit(song, primaryPerf)}
        </p>
        {primaryEp && (
          <p className="mt-0.5 text-[14px] leading-5 text-muted">
            {isReprise ? "First heard in " : "Performed in "}
            {primaryEp.code} · {primaryEp.title} ({primaryEp.airDate})
          </p>
        )}

        {song.isMashup && song.mashupParts.length > 0 && (
          <div className="mt-3 rounded-[14px] border border-hair bg-tint-soft px-3.5 py-2.5 text-[13px] leading-5">
            <span className="font-semibold text-ink">Mashup parts: </span>
            <span className="text-muted">{song.mashupParts.join(" + ")}</span>
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <StampAnchor
            href={primaryPerf.listen.spotifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-[46px] items-center justify-center gap-2 rounded-[14px] border-2 border-ink bg-accent px-3 text-[14px] font-semibold text-white shadow-hard-sm transition-colors duration-150 hover:bg-accent-dark active:shadow-none"
          >
            Open in Spotify
          </StampAnchor>
          <StampAnchor
            href={primaryPerf.listen.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-[46px] items-center justify-center gap-2 rounded-[14px] border-2 border-ink bg-panel px-3 text-[14px] font-semibold text-ink shadow-hard-sm transition-colors duration-150 hover:bg-tint active:shadow-none"
          >
            Open in YouTube
          </StampAnchor>
        </div>
      </section>

      <section className="mt-8" aria-labelledby="singers-heading">
        <SectionHeader
          id="singers-heading"
          title="Who sang it"
          count={{ value: creditedCharacters.length + creditedEnsembles.length, label: "credits" }}
        />
        <div className="panel p-4">
          <div className="flex flex-wrap gap-2">
            {creditedCharacters.map((char) => (
              <StampLink
                key={char.id}
                href={`/songs?character=${encodeURIComponent(char.id)}`}
                transitionTypes={["nav-forward"]}
                className="inline-flex max-w-full items-center gap-2 rounded-full border-2 border-ink bg-panel py-1 pl-1 pr-3 text-[13px] font-semibold text-ink shadow-hard-sm transition-colors duration-150 hover:bg-tint active:shadow-none"
              >
                <CharacterPortrait
                  character={char}
                  className="size-7 flex-none rounded-full !border"
                  monogramClassName="text-[11px]"
                />
                <span className="truncate">{char.name}</span>
                <span className="truncate text-[12px] font-normal text-muted">{char.actor}</span>
              </StampLink>
            ))}
            {creditedEnsembles.map((ens) => (
              <span
                key={ens}
                className="inline-flex items-center rounded-full border-2 border-ink bg-tint px-3 py-1.5 text-[13px] font-semibold text-ink"
              >
                {ens}
              </span>
            ))}
          </div>
          {creditedCharacters.length > 0 && (
            <p className="mt-3 text-[12px] leading-4 text-muted">
              Tap any character to browse all their songs.
            </p>
          )}
        </div>
      </section>

      <section className="mt-8" aria-labelledby="episodes-appearances-heading">
        <SectionHeader
          id="episodes-appearances-heading"
          title={isReprise ? "Episode appearances" : "Episode"}
          count={{ value: song.performances.length, label: isReprise ? "performances" : "episode" }}
        />
        <div className="panel overflow-hidden">
          <ul>
            {song.performances.map((perf, idx) => {
              const ep = getEpisodeById(perf.episodeId);
              const epCode = ep?.code ?? episodeCode(perf.episodeId);
              return (
                <li key={`${perf.episodeId}-${perf.trackOrder}-${idx}`} className="border-t border-hair p-4 first:border-t-0">
                  <Link
                    href={`/episodes/${perf.episodeId}`}
                    transitionTypes={["nav-forward"]}
                    className="group flex items-center gap-3.5"
                  >
                    <Sleeve tone={song.tone} episodeCode={epCode} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-display text-[20px] leading-6 text-ink transition-colors duration-150 group-hover:text-accent">
                          {ep ? ep.title : epCode}
                        </span>
                      </div>
                      <p className="text-[13px] font-medium leading-5 text-ink">
                        {epCode}
                        {ep ? ` · ${ep.airDate}` : ""} · Track #{perf.trackOrder}
                      </p>
                      <p className="text-[13px] leading-5 text-muted">Sung by {perf.singerDisplay}</p>
                    </div>
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#1A1208"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className="flex-none"
                    >
                      <path d="m9 5 7 7-7 7" />
                    </svg>
                  </Link>

                  {perf.sceneContext && (
                    <p className="mt-3 rounded-[12px] border border-hair bg-tint-soft px-3 py-2 text-[13px] leading-5 text-ink">
                      {perf.sceneContext}
                    </p>
                  )}

                  {isReprise && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a
                        href={perf.listen.spotifyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center rounded-full border border-ink bg-panel px-3 text-[12px] font-semibold text-ink transition-colors hover:bg-tint"
                      >
                        Spotify
                      </a>
                      <a
                        href={perf.listen.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center rounded-full border border-ink bg-panel px-3 text-[12px] font-semibold text-ink transition-colors hover:bg-tint"
                      >
                        YouTube
                      </a>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <footer className="mt-8 border-t border-hair pt-4 text-[12px] leading-[18px] text-muted">
        Metadata sourced from{" "}
        {song.sourceUrls.map((url, i) => (
          <span key={url}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-[3px] hover:text-ink"
            >
              {getSourceLabel(url)}
            </a>
            {i < song.sourceUrls.length - 1 ? ", " : ""}
          </span>
        ))}{" "}
        (CC BY-SA 4.0). Cast version link-outs only.
      </footer>
    </RouteTransition>
  );
}
