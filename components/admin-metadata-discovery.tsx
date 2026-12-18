"use client";

import { useEffect, useState, type FormEvent } from "react";
import MediaImage from "@/components/media-image";
import { requestAdminApi } from "@/components/admin-api";
import {
  createTmdbImportSlug,
  findExistingTmdbRecord,
  type TmdbLibraryRecord,
} from "@/lib/tmdb-import";
import type {
  TmdbContentType,
  TmdbMetadataResult,
} from "@/lib/tmdb-metadata";

type LibraryItem = TmdbLibraryRecord;
type GenreOption = { id: string; name: string; slug: string };
type SearchPage = {
  page: number;
  totalPages: number;
  totalResults: number;
  results: TmdbMetadataResult[];
};
type ReviewDraft = {
  title: string;
  description: string;
  releaseYear: string;
  posterUrl: string;
  backdropUrl: string;
  genreIds: string[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTmdbResult(value: unknown): value is TmdbMetadataResult {
  return (
    isRecord(value) &&
    typeof value.tmdbId === "number" &&
    (value.type === "movie" || value.type === "series") &&
    typeof value.title === "string" &&
    (typeof value.overview === "string" || value.overview === null) &&
    (typeof value.releaseDate === "string" || value.releaseDate === null) &&
    (typeof value.releaseYear === "number" || value.releaseYear === null) &&
    Array.isArray(value.genres) &&
    value.genres.every((genre) => typeof genre === "string") &&
    (typeof value.posterUrl === "string" || value.posterUrl === null) &&
    (typeof value.backdropUrl === "string" || value.backdropUrl === null) &&
    (typeof value.rating === "number" || value.rating === null)
  );
}

function isSearchPage(value: unknown): value is SearchPage {
  return (
    isRecord(value) &&
    typeof value.page === "number" &&
    typeof value.totalPages === "number" &&
    typeof value.totalResults === "number" &&
    Array.isArray(value.results) &&
    value.results.every(isTmdbResult)
  );
}

function isLibraryItem(value: unknown): value is LibraryItem {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.slug === "string" &&
    (typeof value.releaseYear === "number" || value.releaseYear === null) &&
    (value.status === "DRAFT" || value.status === "PUBLISHED")
  );
}

function isLibraryList(value: unknown): value is LibraryItem[] {
  return Array.isArray(value) && value.every(isLibraryItem);
}

function isGenre(value: unknown): value is GenreOption {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.slug === "string"
  );
}

function isGenreList(value: unknown): value is GenreOption[] {
  return Array.isArray(value) && value.every(isGenre);
}

function createSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function AdminMetadataDiscovery({
  type,
  onCountsChange,
}: {
  type: TmdbContentType;
  onCountsChange: (total: number, published: number) => void;
}) {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [searchVersion, setSearchVersion] = useState(0);
  const [results, setResults] = useState<TmdbMetadataResult[]>([]);
  const [totalResults, setTotalResults] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [genres, setGenres] = useState<GenreOption[]>([]);
  const [library, setLibrary] = useState<LibraryItem[]>([]);
  const [review, setReview] = useState<TmdbMetadataResult | null>(null);
  const [reviewDraft, setReviewDraft] = useState<ReviewDraft | null>(null);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [libraryError, setLibraryError] = useState("");
  const [searchError, setSearchError] = useState("");
  const [importError, setImportError] = useState("");
  const [success, setSuccess] = useState("");

  const mediaLabel = type === "movie" ? "movie" : "web series";
  const libraryEndpoint =
    type === "movie" ? "/api/admin/movies" : "/api/admin/series";
  const contentEndpoint = libraryEndpoint;

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      requestAdminApi<LibraryItem[]>(libraryEndpoint, {
        signal: controller.signal,
        isResponse: isLibraryList,
      }),
      requestAdminApi<GenreOption[]>("/api/admin/genres", {
        signal: controller.signal,
        isResponse: isGenreList,
      }),
    ])
      .then(([items, nextGenres]) => {
        if (controller.signal.aborted) return;
        setLibrary(items);
        setGenres(nextGenres);
        onCountsChange(
          items.length,
          items.filter((item) => item.status === "PUBLISHED").length,
        );
        setLibraryError("");
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setLibraryError(
            requestError instanceof Error
              ? requestError.message
              : `Unable to load existing ${mediaLabel} records.`,
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingLibrary(false);
      });

    return () => controller.abort();
  }, [libraryEndpoint, mediaLabel, onCountsChange]);

  useEffect(() => {
    const normalizedQuery = query.trim();
    if (normalizedQuery.length < 2) {
      return;
    }

    const controller = new AbortController();
    let active = true;
    const params = new URLSearchParams({
      type,
      query: normalizedQuery,
      page: String(page),
    });

    requestAdminApi<SearchPage>(`/api/admin/tmdb/search?${params}`, {
      signal: controller.signal,
      isResponse: isSearchPage,
    })
      .then((response) => {
        if (!active) return;
        setResults(response.results);
        setTotalResults(response.totalResults);
        setTotalPages(response.totalPages);
      })
      .catch((requestError: unknown) => {
        if (
          active &&
          !(requestError instanceof Error && requestError.name === "AbortError")
        ) {
          setResults([]);
          setTotalResults(0);
          setTotalPages(0);
          setSearchError(
            requestError instanceof Error
              ? requestError.message
              : `Unable to search TMDB for ${mediaLabel}.`,
          );
        }
      })
      .finally(() => {
        if (active) setIsSearching(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [mediaLabel, page, query, searchVersion, type]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setQuery(input.trim());
    setIsSearching(true);
    setSearchVersion((current) => current + 1);
    setSearchError("");
    setReview(null);
    setReviewDraft(null);
    setImportError("");
    setSuccess("");
  }

  function inspectResult(result: TmdbMetadataResult) {
    const matchedGenreIds = genres
      .filter((genre) =>
        result.genres.some(
          (tmdbGenre) =>
            tmdbGenre.toLocaleLowerCase() === genre.name.toLocaleLowerCase() ||
            createSlug(tmdbGenre) === genre.slug,
        ),
      )
      .map((genre) => genre.id);

    setReview(result);
    setReviewDraft({
      title: result.title,
      description: result.overview ?? "",
      releaseYear: result.releaseYear?.toString() ?? "",
      posterUrl: result.posterUrl ?? "",
      backdropUrl: result.backdropUrl ?? "",
      genreIds: matchedGenreIds,
    });
    setImportError("");
    setSuccess("");
  }

  async function reloadLibrary() {
    const [items, nextGenres] = await Promise.all([
      requestAdminApi<LibraryItem[]>(libraryEndpoint, {
        isResponse: isLibraryList,
      }),
      requestAdminApi<GenreOption[]>("/api/admin/genres", {
        isResponse: isGenreList,
      }),
    ]);
    setLibrary(items);
    setGenres(nextGenres);
    onCountsChange(
      items.length,
      items.filter((item) => item.status === "PUBLISHED").length,
    );
    return items;
  }

  async function importReviewedResult(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!review || !reviewDraft) return;
    setImportError("");
    setSuccess("");

    const title = reviewDraft.title.trim();
    if (title.length < 2 || title.length > 160) {
      setImportError("Title must contain 2 to 160 characters.");
      return;
    }

    let releaseYear: number | null = null;
    if (reviewDraft.releaseYear.trim()) {
      releaseYear = Number(reviewDraft.releaseYear);
      if (!Number.isSafeInteger(releaseYear) || releaseYear < 1800 || releaseYear > 9999) {
        setImportError("Release year must be a whole number from 1800 to 9999.");
        return;
      }
    }

    setIsImporting(true);
    try {
      const currentLibrary = await reloadLibrary();
      if (findExistingTmdbRecord(review, currentLibrary)) {
        setImportError(
          `A matching ${mediaLabel} is already in MyPlatform. Review the existing record instead.`,
        );
        return;
      }

      const payload = {
        title,
        slug: createTmdbImportSlug(review.title, review.tmdbId),
        description: reviewDraft.description.trim() || null,
        posterUrl: reviewDraft.posterUrl.trim() || null,
        backdropUrl: reviewDraft.backdropUrl.trim() || null,
        releaseYear,
        rating: review.rating,
        contentRating: null,
        genreIds: reviewDraft.genreIds,
        status: "DRAFT" as const,
        ...(type === "movie"
          ? { durationMinutes: null, videoUrl: null }
          : { seasonsCount: 1 }),
      };

      await requestAdminApi<unknown>(contentEndpoint, {
        method: "POST",
        body: payload,
      });
      setSuccess(`${mediaLabel} imported as a draft. Review it before publishing.`);
      setReview(null);
      setReviewDraft(null);
      try {
        await reloadLibrary();
        setLibraryError("");
      } catch (refreshError) {
        setLibraryError(
          refreshError instanceof Error
            ? `The draft was imported, but the library could not be refreshed: ${refreshError.message}`
            : "The draft was imported, but the library could not be refreshed.",
        );
      }
    } catch (requestError) {
      setImportError(
        requestError instanceof Error
          ? requestError.message
          : `Unable to import this ${mediaLabel}.`,
      );
    } finally {
      setIsImporting(false);
    }
  }

  const selectedDuplicate =
    review && !isLoadingLibrary
      ? findExistingTmdbRecord(review, library)
      : undefined;

  return (
    <section className="admin-manager tmdb-discovery">
      <div className="admin-manager-heading">
        <div>
          <p className="eyebrow">External metadata</p>
          <h2>Discover {type === "movie" ? "Movies" : "Web Series"}</h2>
        </div>
        <span className="tmdb-powered-label">Powered by TMDB</span>
      </div>

      <p className="tmdb-discovery-description">
        Search TMDB metadata, review the details, then import an unpublished
        draft into MyPlatform. No video or streaming source is imported.
      </p>

      <form className="tmdb-search-form" onSubmit={submitSearch}>
        <label className="form-field">
          <span>Search {mediaLabel} title</span>
          <input
            autoComplete="off"
            maxLength={100}
            minLength={2}
            onChange={(event) => {
              setInput(event.target.value);
              setQuery("");
              setResults([]);
              setTotalResults(0);
              setTotalPages(0);
              setIsSearching(false);
              setReview(null);
              setReviewDraft(null);
              setSearchError("");
            }}
            placeholder={`Search TMDB for a ${mediaLabel}...`}
            type="search"
            value={input}
          />
        </label>
        <button
          className="button button-primary"
          disabled={input.trim().length < 2 || isSearching}
          type="submit"
        >
          {isSearching ? "Searching..." : "Search TMDB"}
        </button>
      </form>

      {libraryError && (
        <p className="form-message form-message-error" role="alert">
          Library status: {libraryError}
        </p>
      )}
      {success && (
        <p className="form-message form-message-success" role="status">{success}</p>
      )}
      {searchError && (
        <p className="form-message form-message-error" role="alert">{searchError}</p>
      )}

      {isSearching ? (
        <p className="catalog-loading" role="status">Searching TMDB...</p>
      ) : searchError ? null : query.trim().length < 2 ? (
        <p className="empty-search">Enter at least two characters to discover metadata.</p>
      ) : results.length > 0 ? (
        <>
          <p className="tmdb-result-count" aria-live="polite">
            {totalResults} result{totalResults === 1 ? "" : "s"}
          </p>
          <div className="tmdb-result-grid">
            {results.map((result) => {
              const existing = findExistingTmdbRecord(result, library);
              return (
                <article className="tmdb-result-card" key={result.tmdbId}>
                  <div className="tmdb-result-poster">
                    <MediaImage
                      alt={`Poster for ${result.title}`}
                      className="tmdb-result-image"
                      src={result.posterUrl}
                    />
                    {!result.posterUrl && <span>Poster unavailable</span>}
                  </div>
                  <div className="tmdb-result-copy">
                    <p className="tmdb-result-meta">
                      {result.releaseYear ?? "Release year unavailable"}
                      {result.rating !== null && <> · TMDB {result.rating.toFixed(1)}</>}
                    </p>
                    <h3>{result.title}</h3>
                    <p className="tmdb-result-genres">
                      {result.genres.join(" · ") || "Genres unavailable"}
                    </p>
                    <p className="tmdb-result-overview">
                      {result.overview ?? "No description is available."}
                    </p>
                    {existing ? (
                      <p className="tmdb-existing-status" role="status">
                        Already in MyPlatform · {existing.status === "PUBLISHED" ? "Published" : "Draft"}
                      </p>
                    ) : (
                      <p className="tmdb-existing-status is-new">Not in MyPlatform</p>
                    )}
                    <button
                      className="button button-outline"
                      onClick={() => inspectResult(result)}
                      type="button"
                    >
                      Review metadata
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          {totalPages > 1 && (
            <nav aria-label="TMDB search pages" className="catalog-pagination">
              <button
                className="button button-outline"
                disabled={page <= 1 || isSearching}
                onClick={() => {
                  setIsSearching(true);
                  setPage((current) => current - 1);
                }}
                type="button"
              >
                Previous
              </button>
              <span aria-live="polite">
                Page {page} of {totalPages}
              </span>
              <button
                className="button button-outline"
                disabled={page >= totalPages || isSearching}
                onClick={() => {
                  setIsSearching(true);
                  setPage((current) => current + 1);
                }}
                type="button"
              >
                Next
              </button>
            </nav>
          )}
        </>
      ) : query.trim().length >= 2 ? (
        <p className="empty-search">No TMDB results found for this search.</p>
      ) : null}

      {review && reviewDraft && (
        <form className="tmdb-review-panel" onSubmit={importReviewedResult}>
          <div className="tmdb-review-heading">
            <div>
              <p className="eyebrow">Review before import</p>
              <h3>{review.title}</h3>
            </div>
            <button
              className="button button-outline"
              onClick={() => {
                setReview(null);
                setReviewDraft(null);
                setImportError("");
              }}
              type="button"
            >
              Close review
            </button>
          </div>
          <div className="tmdb-review-layout">
            <div className="tmdb-review-art">
              <MediaImage
                alt={`Poster for ${review.title}`}
                className="tmdb-result-image"
                src={reviewDraft.posterUrl || null}
              />
              {!reviewDraft.posterUrl && <span>Poster unavailable</span>}
            </div>
            <div className="tmdb-review-fields">
              <div className="admin-form-grid">
                <label className="form-field">
                  <span>Title</span>
                  <input
                    maxLength={160}
                    minLength={2}
                    onChange={(event) =>
                      setReviewDraft({ ...reviewDraft, title: event.target.value })
                    }
                    required
                    value={reviewDraft.title}
                  />
                </label>
                <label className="form-field">
                  <span>Release year</span>
                  <input
                    max="9999"
                    min="1800"
                    onChange={(event) =>
                      setReviewDraft({ ...reviewDraft, releaseYear: event.target.value })
                    }
                    type="number"
                    value={reviewDraft.releaseYear}
                  />
                </label>
                <label className="form-field">
                  <span>Genres in MyPlatform</span>
                  <select
                    multiple
                    onChange={(event) =>
                      setReviewDraft({
                        ...reviewDraft,
                        genreIds: Array.from(
                          event.currentTarget.selectedOptions,
                          (option) => option.value,
                        ),
                      })
                    }
                    size={Math.min(Math.max(genres.length, 3), 6)}
                    value={reviewDraft.genreIds}
                  >
                    {genres.map((genre) => (
                      <option key={genre.id} value={genre.id}>{genre.name}</option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>Poster URL</span>
                  <input
                    maxLength={2048}
                    onChange={(event) =>
                      setReviewDraft({ ...reviewDraft, posterUrl: event.target.value })
                    }
                    value={reviewDraft.posterUrl}
                  />
                </label>
                <label className="form-field">
                  <span>Backdrop URL</span>
                  <input
                    maxLength={2048}
                    onChange={(event) =>
                      setReviewDraft({ ...reviewDraft, backdropUrl: event.target.value })
                    }
                    value={reviewDraft.backdropUrl}
                  />
                </label>
                <label className="form-field form-field-wide">
                  <span>Description</span>
                  <textarea
                    maxLength={5000}
                    onChange={(event) =>
                      setReviewDraft({ ...reviewDraft, description: event.target.value })
                    }
                    rows={4}
                    value={reviewDraft.description}
                  />
                </label>
              </div>
              <p className="admin-form-note">
                TMDB genres are matched to existing MyPlatform genres. Create
                missing genres in Manage Genres; no genre records are created
                automatically.
              </p>
              {type === "series" && (
                <p className="admin-form-note">
                  Season count is not included in search results and will use
                  the existing default of 1. Review it in Manage Web Series.
                </p>
              )}
              {selectedDuplicate && (
                <p className="form-message form-message-error" role="alert">
                  A matching title is already in MyPlatform as a{" "}
                  {selectedDuplicate.status === "PUBLISHED" ? "published" : "draft"} record.
                  Import is disabled to prevent duplicates.
                </p>
              )}
              {importError && (
                <p className="form-message form-message-error" role="alert">{importError}</p>
              )}
              <p className="tmdb-import-slug">
                Draft URL slug: {createTmdbImportSlug(review.title, review.tmdbId)}
              </p>
              <div className="admin-form-actions">
                <button
                  className="button button-primary"
                  disabled={
                    isImporting ||
                    isLoadingLibrary ||
                    Boolean(libraryError) ||
                    Boolean(selectedDuplicate)
                  }
                  type="submit"
                >
                  {isImporting ? "Importing draft..." : `Import ${type === "movie" ? "Movie" : "Series"} as Draft`}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      <p className="admin-form-note tmdb-attribution-note">
        Metadata and images are supplied by TMDB. Imported titles remain drafts
        until reviewed and published by an administrator.
      </p>
    </section>
  );
}
