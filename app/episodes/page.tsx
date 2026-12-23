import type { Metadata } from "next";
import { Suspense } from "react";
import { EpisodesCatalog } from "@/components/episodes/EpisodesCatalog";
import { BackHeader } from "@/components/ui/BackHeader";
import { RouteTransition } from "@/components/ui/RouteTransition";

export const metadata: Metadata = {
  title: "Episodes — gleek",
  description: "Browse all 121 Glee episodes across Seasons 1–6 in broadcast order with song counts and tracklists.",
};

function EpisodesFallback() {
  return (
    <div className="panel mt-6 p-6 text-center text-[14px] text-muted">
      Loading episodes…
    </div>
  );
}

export default function EpisodesPage() {
  return (
    <RouteTransition>
      <BackHeader href="/" label="Home" />
      <Suspense fallback={<EpisodesFallback />}>
        <EpisodesCatalog />
      </Suspense>
    </RouteTransition>
  );
}
