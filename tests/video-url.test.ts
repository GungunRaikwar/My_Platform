import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import {
  normalizeAuthorizedVideoUrl,
  videoUrlValidationError,
} from "../lib/video-url";

describe("authorized video URL validation", () => {
  const previousAllowedHosts = process.env.PUBLIC_VIDEO_ALLOWED_HOSTS;

  it("allows supported HTTPS media from an exact configured host", () => {
    process.env.PUBLIC_VIDEO_ALLOWED_HOSTS = "video.example.test, cdn.example.test";
    assert.equal(
      normalizeAuthorizedVideoUrl("https://cdn.example.test/catalog/movie.mp4"),
      "https://cdn.example.test/catalog/movie.mp4",
    );
    assert.equal(videoUrlValidationError(null), null);
    assert.equal(videoUrlValidationError(undefined), null);
  });

  it("rejects unapproved hosts, insecure URLs, credentials, query strings, and unsupported formats", () => {
    process.env.PUBLIC_VIDEO_ALLOWED_HOSTS = "video.example.test";
    const invalidUrls = [
      "https://other.example.test/movie.mp4",
      "https://video.example.test.attacker.test/movie.mp4",
      "http://video.example.test/movie.mp4",
      "https://user:password@video.example.test/movie.mp4",
      "https://video.example.test/movie.mp4?token=private",
      "https://video.example.test/movie.mp4#fragment",
      "https://video.example.test/playlist.m3u8",
      "/videos/movie.mp4",
    ];

    for (const url of invalidUrls) {
      assert.equal(normalizeAuthorizedVideoUrl(url), null, url);
      assert.notEqual(videoUrlValidationError(url), null, url);
    }
  });

  it("fails closed when no host allowlist is configured", () => {
    delete process.env.PUBLIC_VIDEO_ALLOWED_HOSTS;
    assert.equal(
      normalizeAuthorizedVideoUrl("https://video.example.test/movie.mp4"),
      null,
    );
    assert.notEqual(
      videoUrlValidationError("https://video.example.test/movie.mp4"),
      null,
    );
  });

  after(() => {
    if (previousAllowedHosts === undefined) {
      delete process.env.PUBLIC_VIDEO_ALLOWED_HOSTS;
    } else {
      process.env.PUBLIC_VIDEO_ALLOWED_HOSTS = previousAllowedHosts;
    }
  });
});
