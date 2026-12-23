import { PickProvider } from "@/components/pick-context";
import { SleeveClaimProvider } from "@/components/home/sleeve-claims";
import { Header } from "@/components/home/Header";
import { SearchHero } from "@/components/home/SearchHero";
import { TodaysPick } from "@/components/home/TodaysPick";
import { EarlierThisWeek } from "@/components/home/EarlierThisWeek";
import { CharacterGrid } from "@/components/home/CharacterGrid";
import { SongList } from "@/components/home/SongList";
import { EpisodeList } from "@/components/home/EpisodeList";
import { Footer } from "@/components/home/Footer";
import { RevealSection } from "@/components/ui/RevealSection";
import { RouteTransition } from "@/components/ui/RouteTransition";

export default function HomePage() {
  return (
    <PickProvider>
      <SleeveClaimProvider>
        <RouteTransition>
          <Header />
          {/* Search stays un-delayed above the fold; everything below rises in once on first scroll. */}
          <SearchHero />
          <RevealSection>
            <TodaysPick />
          </RevealSection>
          <RevealSection>
            <EarlierThisWeek />
          </RevealSection>
          <RevealSection>
            <CharacterGrid />
          </RevealSection>
          <RevealSection>
            <SongList />
          </RevealSection>
          <RevealSection>
            <EpisodeList />
          </RevealSection>
          <Footer />
        </RouteTransition>
      </SleeveClaimProvider>
    </PickProvider>
  );
}
