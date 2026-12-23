"use client";

import Link from "next/link";
import { PlayIcon, RoundButton } from "@/components/ui/Button";
import { MorphSleeve } from "@/components/ui/MorphSleeve";
import { StaggerItem } from "@/components/ui/StaggerItem";
import { useListen } from "@/components/listen-context";
import { episodeCode, type EpisodeTrack } from "@/lib/data";

export function EpisodeTracklist({ tracks }: { tracks: EpisodeTrack[] }) {
  const { openListen } = useListen();
  // A song can appear twice in one episode; only its first row may carry the view-transition name.
  const seen = new Set<string>();

  return (
    <div className="panel overflow-hidden">
      <ul>
        {tracks.map(({ song, performance }, index) => {
          const epCode = episodeCode(performance.episodeId);
          const claim = !seen.has(song.slug);
          seen.add(song.slug);
          return (
            <StaggerItem
              key={`${song.slug}-${performance.trackOrder}`}
              index={index}
              className="group flex items-center gap-3 border-t border-hair px-4 py-3 first:border-t-0"
            >
              <span className="w-6 flex-none font-display text-[18px] leading-6 tabular-nums text-muted">
                {String(performance.trackOrder).padStart(2, "0")}
              </span>
              <Link
                href={`/songs/${song.slug}`}
                transitionTypes={["nav-forward"]}
                className="flex min-w-0 flex-1 items-center gap-3"
              >
                <MorphSleeve slug={song.slug} claim={claim} tone={song.tone} episodeCode={epCode} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[16px] font-semibold leading-[22px] text-ink transition-colors duration-150 group-hover:text-accent">
                      {song.title}
                    </span>
                    {song.isMashup && (
                      <span className="flex-none rounded-full border border-ink/25 bg-gold/30 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink">
                        Mashup
                      </span>
                    )}
                  </div>
                  <div className="truncate text-[13px] leading-5 text-muted">{performance.singerDisplay}</div>
                  {performance.sceneContext && (
                    <div className="mt-0.5 line-clamp-2 text-[12px] leading-4 text-muted">
                      {performance.sceneContext}
                    </div>
                  )}
                </div>
              </Link>
              <RoundButton
                red
                aria-label={`Listen to ${song.title}`}
                onClick={() =>
                  openListen({
                    title: song.title,
                    singerDisplay: performance.singerDisplay,
                    episodeCode: epCode,
                    tone: song.tone,
                    listen: performance.listen,
                  })
                }
              >
                <PlayIcon />
              </RoundButton>
            </StaggerItem>
          );
        })}
      </ul>
    </div>
  );
}
