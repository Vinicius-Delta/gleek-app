import type { Metadata } from "next";
import { Suspense } from "react";
import { BackHeader } from "@/components/ui/BackHeader";
import { RouteTransition } from "@/components/ui/RouteTransition";
import { SongsCatalog } from "@/components/songs/SongsCatalog";

export const metadata: Metadata = {
  title: "Songs — gleek",
  description: "Search and filter every Glee song across Seasons 1–6 by title, singer, actor, season, or episode.",
};

function CatalogFallback() {
  return (
    <div className="panel mt-6 p-6 text-center text-[14px] text-muted">
      Loading song catalog…
    </div>
  );
}

export default function SongsPage() {
  return (
    <RouteTransition>
      <BackHeader href="/" label="Home" />
      <Suspense fallback={<CatalogFallback />}>
        <SongsCatalog />
      </Suspense>
    </RouteTransition>
  );
}
