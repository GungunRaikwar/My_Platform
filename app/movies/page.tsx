import CatalogPage from "@/components/catalog-page";
import { WatchlistProvider } from "@/components/watchlist-provider";

export default function MoviesPage() {
  return (
    <WatchlistProvider>
      <CatalogPage
        description="Browse published movies from the MyPlatform catalog."
        eyebrow="Find your next favourite"
        title="Movies for every mood."
        type="Movie"
      />
    </WatchlistProvider>
  );
}
