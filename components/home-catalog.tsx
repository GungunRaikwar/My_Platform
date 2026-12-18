"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import MediaShelf from "@/components/media-shelf";
import {
  fetchGenres,
  fetchMovies,
  fetchSeries,
  type PublicCatalogItem,
  type PublicGenre,
} from "@/components/ott-api";

const homePageSize = 4;

export default function HomeCatalog() {
  const [genres, setGenres] = useState<PublicGenre[]>([]);
  const [movies, setMovies] = useState<PublicCatalogItem[]>([]);
  const [series, setSeries] = useState<PublicCatalogItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      page: "1",
      limit: String(homePageSize),
      sortBy: "recent",
    });

    Promise.all([
      fetchGenres(controller.signal),
      fetchMovies(params, controller.signal),
      fetchSeries(params, controller.signal),
    ])
      .then(([nextGenres, nextMovies, nextSeries]) => {
        if (controller.signal.aborted) return;
        setGenres(nextGenres);
        setMovies(nextMovies.data.map((item) => ({ ...item, kind: "movie" })));
        setSeries(nextSeries.data.map((item) => ({ ...item, kind: "series" })));
        setError("");
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(requestError instanceof Error ? requestError.message : "Unable to load the published catalog.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [retryCount]);

  return (
    <>
      <section className="section section-space entertainment-section" id="entertainment">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Your next night in</p>
            <h2>Stories worth staying in for.</h2>
            <p className="section-description">
              Browse published movies and web series from the MyPlatform catalog.
            </p>
          </div>
          <Link className="text-link" href="/movies">
            Browse entertainment <span aria-hidden="true">↗</span>
          </Link>
        </div>
        {genres.length > 0 && (
          <div className="category-list" aria-label="Browse published genres">
            {genres.map((genre) => (
              <Link
                className="category-chip"
                href={`/movies?genre=${encodeURIComponent(genre.slug)}`}
                key={genre.id}
              >
                {genre.name}
              </Link>
            ))}
          </div>
        )}
        <form action="/movies" className="search-field home-media-search" method="get">
          <span className="search-icon" aria-hidden="true">⌕</span>
          <label className="visually-hidden" htmlFor="home-movie-search">
            Search movies by title
          </label>
          <input
            id="home-movie-search"
            maxLength={100}
            name="search"
            placeholder="Search published movies by title..."
            type="search"
          />
          <button aria-label="Search movies" className="search-submit" type="submit">
            Search
          </button>
        </form>
      </section>

      {isLoading ? (
        <section className="section section-space" aria-live="polite">
          <p className="catalog-loading" role="status">Loading published titles...</p>
        </section>
      ) : error ? (
        <section className="section section-space">
          <div className="empty-state" role="alert">
            <span aria-hidden="true">!</span>
            <h2>Catalog unavailable</h2>
            <p>{error}</p>
            <button
              className="button button-outline"
              onClick={() => {
                setIsLoading(true);
                setError("");
                setRetryCount((count) => count + 1);
              }}
              type="button"
            >
              Try again
            </button>
          </div>
        </section>
      ) : (
        <>
          {movies.length > 0 ? (
            <MediaShelf
              eyebrow="Recently added movies"
              href="/movies"
              id="featured-movies"
              items={movies}
              linkLabel="Explore movies"
              title="Pick your next movie."
            />
          ) : (
            <section className="section section-space">
              <p className="empty-search">No published movies are available yet.</p>
            </section>
          )}
          {series.length > 0 ? (
            <MediaShelf
              eyebrow="Recently added web series"
              href="/series"
              id="featured-series"
              items={series}
              linkLabel="Explore series"
              title="Stories with room to unfold."
            />
          ) : (
            <section className="section section-space">
              <p className="empty-search">No published web series are available yet.</p>
            </section>
          )}
        </>
      )}
    </>
  );
}
