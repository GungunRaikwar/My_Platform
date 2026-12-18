"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import MovieCard from "@/components/movie-card";
import {
  fetchGenres,
  fetchMovies,
  fetchSeries,
  type PublicCatalogItem,
  type PublicGenre,
} from "@/components/ott-api";

type ContentCatalogProps = {
  type: "Movie" | "Series";
};

const pageSize = 12;

function toGenreSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function ContentCatalog({ type }: ContentCatalogProps) {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get("search") ?? searchParams.get("q") ?? "";
  const initialGenre = searchParams.get("genre") ?? "";
  const [query, setQuery] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch.trim());
  const [selectedGenre, setSelectedGenre] = useState(initialGenre);
  const [sortBy, setSortBy] = useState<"title" | "recent">("title");
  const [genres, setGenres] = useState<PublicGenre[]>([]);
  const [items, setItems] = useState<PublicCatalogItem[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingGenres, setIsLoadingGenres] = useState(true);
  const [error, setError] = useState("");
  const [genreError, setGenreError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const totalPages = Math.ceil(total / pageSize);
  const resultCountLabel =
    type === "Movie"
      ? `${total} movie${total === 1 ? "" : "s"}`
      : `${total} series`;
  const matchedGenre = genres.find(
    (genre) =>
      genre.slug.toLowerCase() === selectedGenre.toLowerCase() ||
      genre.name.toLowerCase() === selectedGenre.toLowerCase(),
  );
  const selectedGenreSlug = selectedGenre
    ? matchedGenre?.slug ?? (isLoadingGenres ? toGenreSlug(selectedGenre) : "")
    : "";

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(query.trim()),
      250,
    );
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchGenres(controller.signal)
      .then((result) => {
        if (active) {
          setGenres(result);
          setGenreError("");
        }
      })
      .catch((requestError: unknown) => {
        if (
          active &&
          !(requestError instanceof Error && requestError.name === "AbortError")
        ) {
          setGenreError(
            requestError instanceof Error
              ? requestError.message
              : "Unable to load available genres.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoadingGenres(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const params = new URLSearchParams({
      page: String(page),
      limit: String(pageSize),
    });

    if (debouncedSearch) {
      params.set("search", debouncedSearch);
    }
    if (selectedGenreSlug) {
      params.set("genre", selectedGenreSlug);
    }
    if (sortBy === "recent") {
      params.set("sortBy", "recent");
    }

    const fetchCatalog: Promise<{ items: PublicCatalogItem[]; total: number }> =
      type === "Movie"
        ? fetchMovies(params, controller.signal).then((result) => ({
            items: result.data.map(
              (item): PublicCatalogItem => ({ ...item, kind: "movie" }),
            ),
            total: result.pagination.total,
          }))
        : fetchSeries(params, controller.signal).then((result) => ({
            items: result.data.map(
              (item): PublicCatalogItem => ({ ...item, kind: "series" }),
            ),
            total: result.pagination.total,
          }));

    fetchCatalog
      .then(({ items: nextItems, total: nextTotal }) => {
        if (active) {
          setItems(nextItems);
          setTotal(nextTotal);
        }
      })
      .catch((requestError: unknown) => {
        if (
          active &&
          !(requestError instanceof Error && requestError.name === "AbortError")
        ) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : `Unable to load published ${type.toLowerCase()}.`,
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [debouncedSearch, page, retryCount, selectedGenreSlug, sortBy, type]);

  return (
    <>
      <div className="catalog-tools">
        <div className="catalog-search-row">
          <label className="search-field catalog-search">
            <span className="search-icon" aria-hidden="true">⌕</span>
            <span className="visually-hidden">Search {type.toLowerCase()} by title</span>
            <input
              maxLength={100}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
                setIsLoading(true);
                setError("");
              }}
              placeholder={`Search ${type.toLowerCase()} by title...`}
              type="search"
              value={query}
            />
          </label>
          {query && (
            <button
              className="catalog-clear-search"
              onClick={() => {
                setQuery("");
                setPage(1);
                setIsLoading(true);
                setError("");
              }}
              type="button"
            >
              Clear search
            </button>
          )}
        </div>
        <label className="catalog-sort">
          <span>Sort by</span>
          <select
            onChange={(event) => {
              const nextSort = event.target.value;
              if (nextSort === "title" || nextSort === "recent") {
                setSortBy(nextSort);
                setPage(1);
                setIsLoading(true);
                setError("");
              }
            }}
            value={sortBy}
          >
            <option value="title">Title A–Z</option>
            <option value="recent">Recently added</option>
          </select>
        </label>
        <span className="catalog-result-count" aria-live="polite">
          {isLoading ? "Loading titles..." : resultCountLabel}
        </span>
      </div>
      <div className="category-list" aria-label="Filter by genre">
        <button
          aria-pressed={!selectedGenre}
          className={`category-chip${!selectedGenreSlug ? " is-active" : ""}`}
          onClick={() => {
            setSelectedGenre("");
            setPage(1);
            setIsLoading(true);
            setError("");
          }}
          type="button"
        >
          All titles
        </button>
        {genres.map((genre) => (
          <button
            aria-pressed={selectedGenreSlug === genre.slug}
            className={`category-chip${selectedGenreSlug === genre.slug ? " is-active" : ""}`}
            disabled={isLoadingGenres}
            key={genre.id}
            onClick={() => {
              setSelectedGenre(genre.slug);
              setPage(1);
              setIsLoading(true);
              setError("");
            }}
            type="button"
          >
            {genre.name}
          </button>
        ))}
      </div>
      {genreError && (
        <p className="form-message form-message-error" role="alert">
          Genre filters are unavailable: {genreError}
        </p>
      )}
      {isLoading ? (
        <p className="catalog-loading" role="status">
          Loading published {type.toLowerCase()}...
        </p>
      ) : error ? (
        <div className="empty-state" role="alert">
          <span aria-hidden="true">!</span>
          <h2>Unable to load titles</h2>
          <p>{error}</p>
          <button
            className="button button-outline"
            onClick={() => {
              setError("");
              setIsLoading(true);
              setRetryCount((count) => count + 1);
            }}
            type="button"
          >
            Try again
          </button>
        </div>
      ) : items.length > 0 ? (
        <>
          <div className="media-grid">
            {items.map((item) => <MovieCard item={item} key={item.id} />)}
          </div>
          {totalPages > 1 && (
            <nav aria-label={`${type} catalog pages`} className="catalog-pagination">
              <button
                className="button button-outline"
                disabled={page <= 1}
                onClick={() => {
                  setIsLoading(true);
                  setError("");
                  setPage((current) => current - 1);
                }}
                type="button"
              >
                Previous
              </button>
              <span aria-live="polite">Page {page} of {totalPages}</span>
              <button
                className="button button-outline"
                disabled={page >= totalPages}
                onClick={() => {
                  setIsLoading(true);
                  setError("");
                  setPage((current) => current + 1);
                }}
                type="button"
              >
                Next
              </button>
            </nav>
          )}
        </>
      ) : (
        <div className="empty-state">
          <span aria-hidden="true">⌕</span>
          <h2>No published titles found</h2>
          <p>Try a different title search or genre, or check back later.</p>
          <button
            className="button button-outline"
            onClick={() => {
              setQuery("");
              setSelectedGenre("");
              setPage(1);
              setIsLoading(true);
              setError("");
            }}
            type="button"
          >
            Clear search and genre
          </button>
        </div>
      )}
    </>
  );
}
