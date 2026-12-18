import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseWatchlistInput,
  parseWatchlistItemId,
} from "../lib/watchlist-validation";

describe("watchlist request validation", () => {
  it("accepts exactly one movie or series ID", () => {
    assert.deepEqual(parseWatchlistInput({ movieId: "movie-123" }), {
      success: true,
      data: { kind: "movie", contentId: "movie-123" },
    });
    assert.deepEqual(parseWatchlistInput({ seriesId: "series-123" }), {
      success: true,
      data: { kind: "series", contentId: "series-123" },
    });
  });

  it("rejects missing, duplicate, malformed, and unsupported targets", () => {
    assert.equal(parseWatchlistInput({}).success, false);
    assert.equal(
      parseWatchlistInput({ movieId: "movie-123", seriesId: "series-123" }).success,
      false,
    );
    assert.equal(parseWatchlistInput({ movieId: "" }).success, false);
    assert.equal(
      parseWatchlistInput({ movieId: "movie-123", extra: true }).success,
      false,
    );
    assert.equal(parseWatchlistInput(null).success, false);
  });

  it("validates deletion IDs", () => {
    assert.equal(parseWatchlistItemId("item-123"), "item-123");
    assert.equal(parseWatchlistItemId(""), null);
    assert.equal(parseWatchlistItemId("item\u0000id"), null);
  });
});
