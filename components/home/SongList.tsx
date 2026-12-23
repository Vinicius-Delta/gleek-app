"use client";

import Link from "next/link";
import { PlayIcon, RoundButton } from "@/components/ui/Button";
import { MorphSleeve } from "@/components/ui/MorphSleeve";
import { StampLink } from "@/components/ui/Press";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StaggerItem } from "@/components/ui/StaggerItem";
import { useListen } from "@/components/listen-context";
import { useSleeveClaim } from "@/components/home/sleeve-claims";
import { episodeCode, totals, type Song } from "@/lib/data";
import { getFeaturedSongs } from "@/lib/featured";

function SongRow({ song, index }: { song: Song; index: number }) {
  const { openListen } = useListen();
  const claim = useSleeveClaim("list", song.slug);
  const first = song.performances[0];
  const epCode = episodeCode(first.episodeId);
  const extraCount = song.performances.length - 1;

  return (
    <StaggerItem index={index} inView className="group flex items-center gap-3 border-t border-hair py-2.5 first:border-t-0">
      <Link
        href={`/songs/${song.slug}`}
        transitionTypes={["nav-forward"]}
        className="flex min-w-0 flex-1 items-center gap-3"
      >
        <MorphSleeve slug={song.slug} claim={claim} tone={song.tone} episodeCode={epCode} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[16px] font-semibold leading-[22px] transition-colors duration-150 group-hover:text-accent">
            {song.title}
          </div>
          <div className="flex items-center gap-1 text-[14px] leading-5 text-muted">
            <span className="min-w-0 truncate">{first.singerDisplay}</span>
            <span className="flex-none">
              · {epCode}
              {extraCount > 0 ? ` (+${extraCount})` : ""}
            </span>
          </div>
        </div>
      </Link>
      <RoundButton
        red
        aria-label={`Listen to ${song.title}`}
        onClick={() =>
          openListen({
            title: song.title,
            singerDisplay: first.singerDisplay,
            episodeCode: epCode,
            tone: song.tone,
            listen: first.listen,
          })
        }
      >
        <PlayIcon />
      </RoundButton>
    </StaggerItem>
  );
}

export function SongList() {
  const songs = getFeaturedSongs();

  return (
    <section className="mt-10" aria-labelledby="songs-heading">
      <SectionHeader id="songs-heading" title="Songs" count={{ value: totals.songs, label: "songs" }} />
      <div className="panel px-4 pb-4 pt-1">
        <ul>
          {songs.map((s, i) => (
            <SongRow key={s.slug} song={s} index={i} />
          ))}
        </ul>
        <StampLink
          href="/songs"
          transitionTypes={["nav-forward"]}
          stamp="flat"
          className="mt-2 inline-flex h-[46px] w-full items-center justify-center rounded-[14px] border-2 border-ink bg-transparent text-[14px] font-semibold text-ink transition-colors duration-150 hover:bg-tint"
        >
          See all {totals.songs} songs
        </StampLink>
      </div>
    </section>
  );
}
