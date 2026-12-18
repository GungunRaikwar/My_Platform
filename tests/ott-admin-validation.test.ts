import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseEpisodeInput,
  parseGenreInput,
  parseMovieInput,
  parseResourceId,
  parseSeriesInput,
} from "../lib/ott-admin-validation";

describe("OTT admin request validation", () => {
  it("accepts valid genre fields and rejects unsupported fields", () => {
    assert.deepEqual(
      parseGenreInput({ name: "Drama", slug: "drama" }),
      { success: true, data: { name: "Drama", slug: "drama" } },
    );
    assert.equal(parseGenreInput({ name: "Drama", slug: "Drama" }).success, false);
    assert.equal(
      parseGenreInput({ name: "Drama", slug: "drama", id: "supplied-id" }).success,
      false,
    );
  });

  it("validates movie fields, nullables, and genre ID lists", () => {
    const parsed = parseMovieInput({
      title: "Test Film",
      slug: "test-film",
      description: null,
      posterUrl: "/posters/test.webp",
      releaseYear: 2025,
      durationMinutes: 100,
      rating: 8.5,
      status: "DRAFT",
      genreIds: ["genre-1"],
    });
    assert.equal(parsed.success, true);

    assert.equal(
      parseMovieInput({ title: "Test Film", slug: "test-film", rating: 11 }).success,
      false,
    );
    assert.equal(
      parseMovieInput({ title: "Test Film", slug: "test-film", videoUrl: "javascript:alert(1)" }).success,
      false,
    );
    assert.equal(
      parseMovieInput({
        title: "Test Film",
        slug: "test-film",
        genreIds: ["genre-1", "genre-1"],
      }).success,
      false,
    );
  });

  it("accepts valid series fields and rejects invalid season counts", () => {
    assert.equal(
      parseSeriesInput({
        title: "Test Series",
        slug: "test-series",
        seasonsCount: 2,
        status: "PUBLISHED",
      }).success,
      true,
    );
    assert.equal(
      parseSeriesInput({ title: "Test Series", slug: "test-series", seasonsCount: 0 }).success,
      false,
    );
  });

  it("validates episode parent IDs, numbering, and optional video URLs", () => {
    assert.equal(
      parseEpisodeInput({
        seriesId: "series-1",
        title: "Episode 1",
        seasonNumber: 1,
        episodeNumber: 1,
        videoUrl: "https://cdn.example.test/video.mp4",
        status: "PUBLISHED",
      }).success,
      true,
    );
    assert.equal(
      parseEpisodeInput({ status: "UNKNOWN" }).success,
      false,
    );
    assert.equal(
      parseEpisodeInput({
        seriesId: "series-1",
        title: "Episode 1",
        seasonNumber: 0,
        episodeNumber: 1,
      }).success,
      false,
    );
  });

  it("rejects malformed resource IDs", () => {
    assert.equal(parseResourceId("  item-1  "), "item-1");
    assert.equal(parseResourceId(""), null);
    assert.equal(parseResourceId("invalid\u0000id"), null);
    assert.equal(parseResourceId("x".repeat(129)), null);
  });
});
