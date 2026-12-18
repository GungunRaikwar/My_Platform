"use client";

import Link from "next/link";
import MovieCard from "@/components/movie-card";
import useWatchlist from "@/components/use-watchlist";

export default function WatchlistContent() {
  const { items, error, isAuthenticated, isLoading, refresh } = useWatchlist();

  if (isLoading) {
    return <p className="catalog-loading" role="status">Loading your watchlist...</p>;
  }

  if (!isAuthenticated) {
    if (error) {
      return (
        <div className="empty-state" role="alert">
          <span aria-hidden="true">!</span>
          <h2>Unable to load your watchlist</h2>
          <p>{error}</p>
          <button className="button button-outline" onClick={() => void refresh()} type="button">
            Try again
          </button>
        </div>
      );
    }

    return (
      <div className="empty-state watchlist-empty">
        <span aria-hidden="true">♡</span>
        <h2>Sign in to see your watchlist.</h2>
        <p>Your saved movies and series are available when you sign in.</p>
        <Link
          className="button button-primary"
          href={`/login?callbackUrl=${encodeURIComponent("/watchlist")}`}
        >
          Sign in
        </Link>
      </div>
    );
  }

  const catalogItems = items.map((entry) =>
    entry.type === "movie"
      ? { ...entry.item, kind: "movie" as const }
      : { ...entry.item, kind: "series" as const },
  );

  return (
    <>
      {error && (
        <p className="form-message form-message-error" role="alert">
          {error}
          <button className="watchlist-retry" onClick={() => void refresh()} type="button">
            Try again
          </button>
        </p>
      )}
      {catalogItems.length > 0 ? (
        <div className="media-grid">
          {catalogItems.map((item) => <MovieCard item={item} key={item.id} />)}
        </div>
      ) : (
        <div className="empty-state watchlist-empty">
          <span aria-hidden="true">♡</span>
          <h2>Your watchlist is empty.</h2>
          <p>Save a published movie or series and it will appear here.</p>
          <div className="empty-state-actions">
            <Link className="button button-primary" href="/movies">Explore movies</Link>
            <Link className="button button-outline" href="/series">Explore series</Link>
          </div>
        </div>
      )}
    </>
  );
}
