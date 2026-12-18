import WatchlistContent from "@/components/watchlist-content";
import { WatchlistProvider } from "@/components/watchlist-provider";

export default function WatchlistPage() {
  return (
    <section className="catalog-page watchlist-page">
      <div className="catalog-heading">
        <div>
          <p className="eyebrow">Your personal collection</p>
          <h1>Saved for later.</h1>
          <p className="section-description">
            Keep your published movies and series together.
          </p>
        </div>
      </div>
      <WatchlistProvider>
        <WatchlistContent />
      </WatchlistProvider>
    </section>
  );
}
