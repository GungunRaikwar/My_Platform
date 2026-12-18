export type PublicGenre = {
  id: string;
  name: string;
  slug: string;
};

export type PublicEpisode = {
  id: string;
  seriesId: string;
  title: string;
  description: string | null;
  seasonNumber: number;
  episodeNumber: number;
  durationMinutes: number | null;
  videoUrl?: string | null;
};

type PublicMediaFields = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  releaseYear: number | null;
  rating: number | null;
  contentRating: string | null;
  genres: PublicGenre[];
};

export type PublicMovie = PublicMediaFields & {
  durationMinutes: number | null;
  videoUrl?: string | null;
};

export type PublicSeries = PublicMediaFields & {
  seasonsCount: number;
};

export type PublicSeriesDetail = PublicSeries & {
  episodes: PublicEpisode[];
};

export type PublicCatalogItem =
  | (PublicMovie & { kind: "movie" })
  | (PublicSeries & { kind: "series" });

export type PublicPage<T> = {
  data: T[];
  count: number;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export class PublicApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "PublicApiError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isGenre(value: unknown): value is PublicGenre {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.slug === "string"
  );
}

function hasPublicMediaFields(
  value: unknown,
): value is PublicMediaFields & Record<string, unknown> {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.slug === "string" &&
    (typeof value.description === "string" || value.description === null) &&
    (typeof value.posterUrl === "string" || value.posterUrl === null) &&
    (typeof value.backdropUrl === "string" || value.backdropUrl === null) &&
    (typeof value.releaseYear === "number" || value.releaseYear === null) &&
    (typeof value.rating === "number" || value.rating === null) &&
    (typeof value.contentRating === "string" || value.contentRating === null) &&
    Array.isArray(value.genres) &&
    value.genres.every(isGenre)
  );
}

export function isPublicMovie(
  value: unknown,
): value is PublicMovie & Record<string, unknown> {
  return (
    isRecord(value) &&
    hasPublicMediaFields(value) &&
    (typeof value.durationMinutes === "number" || value.durationMinutes === null) &&
    hasValidOptionalVideoUrl(value)
  );
}

export function isPublicSeries(
  value: unknown,
): value is PublicSeries & Record<string, unknown> {
  return (
    isRecord(value) &&
    hasPublicMediaFields(value) &&
    typeof value.seasonsCount === "number"
  );
}

function isPublicEpisode(value: unknown): value is PublicEpisode {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.seriesId === "string" &&
    typeof value.title === "string" &&
    (typeof value.description === "string" || value.description === null) &&
    typeof value.seasonNumber === "number" &&
    typeof value.episodeNumber === "number" &&
    (typeof value.durationMinutes === "number" || value.durationMinutes === null) &&
    hasValidOptionalVideoUrl(value)
  );
}

function hasValidOptionalVideoUrl(value: Record<string, unknown>) {
  if (value.videoUrl === undefined || value.videoUrl === null) {
    return true;
  }
  if (typeof value.videoUrl !== "string") {
    return false;
  }

  try {
    const url = new URL(value.videoUrl);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      /\.(?:mp4|webm|ogg)$/i.test(url.pathname)
    );
  } catch {
    return false;
  }
}

function responseError(value: unknown): string | undefined {
  if (!isRecord(value) || !isRecord(value.error)) {
    return undefined;
  }
  return typeof value.error.message === "string" ? value.error.message : undefined;
}

function isPageResponse<T>(
  value: unknown,
  isItem: (item: unknown) => item is T,
): value is { success: true; data: T[]; count: number; pagination: PublicPage<T>["pagination"] } {
  if (
    !isRecord(value) ||
    value.success !== true ||
    !Array.isArray(value.data) ||
    !value.data.every(isItem) ||
    typeof value.count !== "number" ||
    !isRecord(value.pagination)
  ) {
    return false;
  }

  const pagination = value.pagination;
  return (
    typeof pagination.page === "number" &&
    typeof pagination.limit === "number" &&
    typeof pagination.total === "number" &&
    typeof pagination.totalPages === "number"
  );
}

async function fetchPage<T>(
  url: string,
  signal: AbortSignal,
  isItem: (item: unknown) => item is T,
  fallbackMessage: string,
): Promise<PublicPage<T>> {
  const response = await fetch(url, { cache: "no-store", signal });
  const payload: unknown = await response.json();

  if (!response.ok) {
    throw new PublicApiError(
      responseError(payload) ?? fallbackMessage,
      response.status,
    );
  }
  if (!isPageResponse(payload, isItem)) {
    throw new Error(fallbackMessage);
  }

  return payload;
}

async function fetchCollection<T>(
  url: string,
  signal: AbortSignal,
  isItem: (item: unknown) => item is T,
  fallbackMessage: string,
): Promise<T[]> {
  const response = await fetch(url, { cache: "no-store", signal });
  const payload: unknown = await response.json();

  if (!response.ok) {
    throw new PublicApiError(
      responseError(payload) ?? fallbackMessage,
      response.status,
    );
  }
  if (
    !isRecord(payload) ||
    payload.success !== true ||
    !Array.isArray(payload.data) ||
    !payload.data.every(isItem)
  ) {
    throw new Error(fallbackMessage);
  }

  return payload.data;
}

async function fetchDetail<T>(
  url: string,
  signal: AbortSignal,
  isItem: (item: unknown) => item is T,
  fallbackMessage: string,
): Promise<T> {
  const response = await fetch(url, { cache: "no-store", signal });
  const payload: unknown = await response.json();

  if (!response.ok) {
    throw new PublicApiError(
      responseError(payload) ?? fallbackMessage,
      response.status,
    );
  }
  if (
    !isRecord(payload) ||
    payload.success !== true ||
    !isItem(payload.data)
  ) {
    throw new Error(fallbackMessage);
  }

  return payload.data;
}

export function fetchGenres(signal: AbortSignal): Promise<PublicGenre[]> {
  return fetchCollection(
    "/api/genres",
    signal,
    isGenre,
    "Unable to load available genres.",
  );
}

export function fetchMovies(
  params: URLSearchParams,
  signal: AbortSignal,
): Promise<PublicPage<PublicMovie>> {
  const query = params.toString();
  return fetchPage(
    query ? `/api/movies?${query}` : "/api/movies",
    signal,
    isPublicMovie,
    "Unable to load published movies.",
  );
}

export function fetchSeries(
  params: URLSearchParams,
  signal: AbortSignal,
): Promise<PublicPage<PublicSeries>> {
  const query = params.toString();
  return fetchPage(
    query ? `/api/series?${query}` : "/api/series",
    signal,
    isPublicSeries,
    "Unable to load published series.",
  );
}

export function fetchMovie(
  slug: string,
  signal: AbortSignal,
): Promise<PublicMovie> {
  return fetchDetail(
    `/api/movies/${encodeURIComponent(slug)}`,
    signal,
    isPublicMovie,
    "Unable to load this movie.",
  );
}

export function fetchSeriesDetail(
  slug: string,
  signal: AbortSignal,
): Promise<PublicSeriesDetail> {
  return fetchDetail(
    `/api/series/${encodeURIComponent(slug)}`,
    signal,
    (value): value is PublicSeriesDetail =>
      isPublicSeries(value) &&
      Array.isArray(value.episodes) &&
      value.episodes.every(isPublicEpisode),
    "Unable to load this series.",
  );
}
