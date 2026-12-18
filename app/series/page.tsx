import CatalogPage from "@/components/catalog-page";
import { WatchlistProvider } from "@/components/watchlist-provider";

export default function SeriesPage() {
  return (
    <WatchlistProvider>
      <CatalogPage
        description="Discover published web series from the MyPlatform catalog."
        eyebrow="One more episode?"
        title="Stories that stay with you."
        type="Series"
      />
    </WatchlistProvider>
  );
}
