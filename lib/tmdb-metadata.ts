export type TmdbContentType = "movie" | "series";

export type TmdbMetadataResult = {
  tmdbId: number;
  type: TmdbContentType;
  title: string;
  overview: string | null;
  releaseDate: string | null;
  releaseYear: number | null;
  genres: string[];
  posterUrl: string | null;
  backdropUrl: string | null;
  rating: number | null;
};

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeDate(value: unknown) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number(value.slice(0, 4)) < 1800
  ) {
    return null;
  }
  return value;
}

function safeImageUrl(value: unknown, size: "w500" | "w1280") {
  if (
    typeof value !== "string" ||
    !/^\/[A-Za-z0-9._-]+$/.test(value) ||
    value.includes("..")
  ) {
    return null;
  }
  return `https://image.tmdb.org/t/p/${size}${value}`;
}

export function parseTmdbGenreMap(value: unknown): Map<number, string> | null {
  if (!isRecord(value) || !Array.isArray(value.genres)) {
    return null;
  }

  const genres = new Map<number, string>();
  for (const item of value.genres) {
    if (
      !isRecord(item) ||
      typeof item.id !== "number" ||
      !Number.isSafeInteger(item.id) ||
      item.id <= 0 ||
      typeof item.name !== "string" ||
      item.name.trim().length === 0 ||
      item.name.length > 80
    ) {
      return null;
    }
    genres.set(item.id, item.name.trim());
  }
  return genres;
}

export function parseTmdbSearchResults(
  value: unknown,
  type: TmdbContentType,
  genreMap: Map<number, string>,
): {
  page: number;
  totalPages: number;
  totalResults: number;
  results: TmdbMetadataResult[];
} | null {
  if (
    !isRecord(value) ||
    !Array.isArray(value.results) ||
    typeof value.page !== "number" ||
    !Number.isSafeInteger(value.page) ||
    typeof value.total_pages !== "number" ||
    !Number.isSafeInteger(value.total_pages) ||
    typeof value.total_results !== "number" ||
    !Number.isSafeInteger(value.total_results)
  ) {
    return null;
  }

  const results: TmdbMetadataResult[] = [];
  for (const item of value.results) {
    const title = isRecord(item)
      ? type === "movie"
        ? item.title
        : item.name
      : undefined;
    const rawDate = isRecord(item)
      ? type === "movie"
        ? item.release_date
        : item.first_air_date
      : undefined;
    const rawGenres = isRecord(item) ? item.genre_ids : undefined;

    if (
      !isRecord(item) ||
      typeof item.id !== "number" ||
      !Number.isSafeInteger(item.id) ||
      item.id <= 0 ||
      typeof title !== "string" ||
      title.trim().length === 0 ||
      title.length > 300 ||
      (typeof item.overview !== "string" && item.overview !== null) ||
      (typeof rawDate !== "string" && rawDate !== null) ||
      !Array.isArray(rawGenres) ||
      !rawGenres.every(
        (genreId) =>
          typeof genreId === "number" &&
          Number.isSafeInteger(genreId) &&
          genreId > 0,
      ) ||
      (typeof item.poster_path !== "string" && item.poster_path !== null) ||
      (typeof item.backdrop_path !== "string" && item.backdrop_path !== null) ||
      (typeof item.vote_average !== "number" &&
        item.vote_average !== null)
    ) {
      return null;
    }

    const releaseDate = safeDate(rawDate);
    const rating =
      typeof item.vote_average === "number" &&
      Number.isFinite(item.vote_average) &&
      item.vote_average >= 0 &&
      item.vote_average <= 10
        ? item.vote_average
        : null;

    results.push({
      tmdbId: item.id,
      type,
      title: title.trim(),
      overview:
        typeof item.overview === "string" && item.overview.trim()
          ? item.overview.trim().slice(0, 5000)
          : null,
      releaseDate,
      releaseYear: releaseDate ? Number(releaseDate.slice(0, 4)) : null,
      genres: rawGenres
        .map((genreId) => genreMap.get(genreId))
        .filter((name): name is string => name !== undefined),
      posterUrl: safeImageUrl(item.poster_path, "w500"),
      backdropUrl: safeImageUrl(item.backdrop_path, "w1280"),
      rating,
    });
  }

  return {
    page: value.page,
    totalPages: Math.min(value.total_pages, 500),
    totalResults: value.total_results,
    results,
  };
}
