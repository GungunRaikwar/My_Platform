import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseTmdbGenreMap,
  parseTmdbSearchResults,
} from "../lib/tmdb-metadata";
import {
  createTmdbImportSlug,
  findExistingTmdbRecord,
} from "../lib/tmdb-import";

describe("TMDB metadata normalization", () => {
  it("maps valid search results into safe draft metadata", () => {
    const genreMap = parseTmdbGenreMap({
      genres: [{ id: 18, name: "Drama" }],
    });
    assert.ok(genreMap);

    const parsed = parseTmdbSearchResults(
      {
        page: 1,
        total_pages: 1,
        total_results: 1,
        results: [
          {
            id: 123,
            title: "Example title",
            overview: "A reviewed description.",
            release_date: "2025-03-10",
            genre_ids: [18],
            poster_path: "/poster.jpg",
            backdrop_path: "/backdrop.jpg",
            vote_average: 7.5,
          },
        ],
      },
      "movie",
      genreMap,
    );

    assert.deepEqual(parsed, {
      page: 1,
      totalPages: 1,
      totalResults: 1,
      results: [
        {
          tmdbId: 123,
          type: "movie",
          title: "Example title",
          overview: "A reviewed description.",
          releaseDate: "2025-03-10",
          releaseYear: 2025,
          genres: ["Drama"],
          posterUrl: "https://image.tmdb.org/t/p/w500/poster.jpg",
          backdropUrl: "https://image.tmdb.org/t/p/w1280/backdrop.jpg",
          rating: 7.5,
        },
      ],
    });
  });

  describe("TMDB import safeguards", () => {
    const result = {
      tmdbId: 123,
      type: "movie" as const,
      title: "Example title",
      overview: null,
      releaseDate: "2025-03-10",
      releaseYear: 2025,
      genres: [],
      posterUrl: null,
      backdropUrl: null,
      rating: null,
    };

    it("uses a bounded deterministic slug with the TMDB ID", () => {
      const slug = createTmdbImportSlug("A title with spaces", 123);
      assert.equal(slug, "a-title-with-spaces-tmdb-123");
      assert.ok(createTmdbImportSlug("x".repeat(300), 123).length <= 160);
    });

    it("detects an imported TMDB record even when its title has since changed", () => {
      const existing = {
        id: "movie-1",
        title: "Reviewed title",
        slug: "reviewed-title-tmdb-123",
        releaseYear: 2025,
        status: "DRAFT" as const,
      };

      assert.equal(findExistingTmdbRecord(result, [existing]), existing);
    });
  });

  it("rejects malformed metadata and unsafe image paths", () => {
    assert.equal(parseTmdbGenreMap({ genres: [{ id: -1, name: "Drama" }] }), null);

    const genreMap = new Map([[18, "Drama"]]);
    const parsed = parseTmdbSearchResults(
      {
        page: 1,
        total_pages: 1,
        total_results: 1,
        results: [
          {
            id: 123,
            title: "Example title",
            overview: null,
            release_date: "2025-03-10",
            genre_ids: [18],
            poster_path: "/../secret.jpg",
            backdrop_path: null,
            vote_average: 7.5,
          },
        ],
      },
      "movie",
      genreMap,
    );

    assert.equal(parsed?.results[0]?.posterUrl, null);
    assert.equal(
      parseTmdbSearchResults({ results: [] }, "movie", genreMap),
      null,
    );
  });

  it("normalizes TV search results and date fields", () => {
    const parsed = parseTmdbSearchResults(
      {
        page: 1,
        total_pages: 1,
        total_results: 1,
        results: [
          {
            id: 456,
            name: "Example series",
            overview: "",
            first_air_date: "2024-01-15",
            genre_ids: [],
            poster_path: null,
            backdrop_path: null,
            vote_average: 0,
          },
        ],
      },
      "series",
      new Map(),
    );

    assert.equal(parsed?.results[0]?.title, "Example series");
    assert.equal(parsed?.results[0]?.releaseYear, 2024);
    assert.equal(parsed?.results[0]?.overview, null);
  });
});
