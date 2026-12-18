import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parsePublicListQuery,
  rejectQueryParameters,
} from "../lib/public-ott-api";

function request(path: string) {
  return new Request(`http://localhost${path}`);
}

describe("public OTT query validation", () => {
  it("uses safe default pagination", () => {
    const result = parsePublicListQuery(request("/api/movies"), {
      search: true,
      genre: true,
    });
    assert.deepEqual(result, {
      success: true,
      data: { page: 1, limit: 20, skip: 0 },
    });
  });

  it("parses pagination, search, and case-insensitive slug filters", () => {
    const result = parsePublicListQuery(
      request("/api/movies?page=2&limit=5&search=quiet&genre=SCI-FI"),
      { search: true, genre: true },
    );
    assert.deepEqual(result, {
      success: true,
      data: {
        page: 2,
        limit: 5,
        skip: 5,
        search: "quiet",
        genre: "sci-fi",
      },
    });
  });

  it("allows recent sorting only for movie and series catalog queries", () => {
    const movies = parsePublicListQuery(
      request("/api/movies?sortBy=recent&genre=drama"),
      { search: true, genre: true, sortBy: true },
    );
    assert.deepEqual(movies, {
      success: true,
      data: { page: 1, limit: 20, skip: 0, genre: "drama", sortBy: "recent" },
    });

    for (const path of ["/api/movies?sortBy=title", "/api/episodes?sortBy=recent"]) {
      const invalid = parsePublicListQuery(request(path), {
        search: true,
        genre: true,
        ...(path.startsWith("/api/movies") ? { sortBy: true } : {}),
      });
      assert.equal(invalid.success, false, path);
      if (!invalid.success) {
        assert.equal(invalid.response.status, 400, path);
      }
    }
  });

  it("rejects malformed, excessive, duplicate, and unsupported query values", () => {
    const invalidPaths = [
      "/api/movies?page=0",
      "/api/movies?page=1.5",
      "/api/movies?limit=101",
      "/api/movies?search=" + "x".repeat(101),
      "/api/movies?genre=not_a_slug",
      "/api/movies?page=1&page=2",
      "/api/movies?unexpected=true",
    ];

    for (const path of invalidPaths) {
      const result = parsePublicListQuery(request(path), {
        search: true,
        genre: true,
      });
      assert.equal(result.success, false, path);
      if (!result.success) {
        assert.equal(result.response.status, 400, path);
      }
    }
  });

  it("permits series slug filtering only for the episode collection", () => {
    const episodes = parsePublicListQuery(
      request("/api/episodes?seriesSlug=The-North-Line"),
      { seriesSlug: true },
    );
    assert.deepEqual(episodes, {
      success: true,
      data: { page: 1, limit: 20, skip: 0, seriesSlug: "the-north-line" },
    });

    const movies = parsePublicListQuery(
      request("/api/movies?seriesSlug=the-north-line"),
      { search: true, genre: true },
    );
    assert.equal(movies.success, false);
  });

  it("allows pagination but rejects unsupported filters for series episode routes", () => {
    const episodes = parsePublicListQuery(
      request("/api/series/the-north-line/episodes?page=2&limit=5"),
    );
    assert.deepEqual(episodes, {
      success: true,
      data: { page: 2, limit: 5, skip: 5 },
    });

    const unsupported = parsePublicListQuery(
      request("/api/series/the-north-line/episodes?search=pilot"),
    );
    assert.equal(unsupported.success, false);
    if (!unsupported.success) {
      assert.equal(unsupported.response.status, 400);
    }
  });

  it("rejects query parameters on genre and detail endpoints", () => {
    assert.equal(rejectQueryParameters(request("/api/genres?search=drama"))?.status, 400);
    assert.equal(rejectQueryParameters(request("/api/movies/test-movie?page=1"))?.status, 400);
    assert.equal(rejectQueryParameters(request("/api/series/test-series")), null);
  });
});
