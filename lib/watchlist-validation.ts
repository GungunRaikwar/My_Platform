import { parseResourceId } from "@/lib/ott-admin-validation";

export type WatchlistTarget =
  | { kind: "movie"; contentId: string }
  | { kind: "series"; contentId: string };

export type WatchlistInputResult =
  | { success: true; data: WatchlistTarget }
  | { success: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseWatchlistInput(value: unknown): WatchlistInputResult {
  if (!isRecord(value)) {
    return { success: false, error: "Request body must be an object." };
  }

  const keys = Object.keys(value);
  if (keys.some((key) => key !== "movieId" && key !== "seriesId")) {
    return { success: false, error: "Only movieId or seriesId is supported." };
  }

  const hasMovieId = Object.prototype.hasOwnProperty.call(value, "movieId");
  const hasSeriesId = Object.prototype.hasOwnProperty.call(value, "seriesId");
  if (hasMovieId === hasSeriesId) {
    return { success: false, error: "Provide exactly one movieId or seriesId." };
  }

  const rawId = hasMovieId ? value.movieId : value.seriesId;
  if (typeof rawId !== "string") {
    return { success: false, error: "Content ID must be text." };
  }
  const contentId = parseResourceId(rawId);
  if (!contentId) {
    return { success: false, error: "Content ID is invalid." };
  }

  return {
    success: true,
    data: hasMovieId
      ? { kind: "movie", contentId }
      : { kind: "series", contentId },
  };
}

export function parseWatchlistItemId(value: string) {
  return parseResourceId(value);
}
