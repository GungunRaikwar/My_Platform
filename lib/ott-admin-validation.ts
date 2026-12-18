export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

type FieldParser = (value: unknown) => ValidationResult<unknown>;
type InputRecord = Record<string, unknown>;

export type GenreInput = {
  name?: string;
  slug?: string;
};

export type MovieInput = {
  title?: string;
  slug?: string;
  description?: string | null;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  videoUrl?: string | null;
  releaseYear?: number | null;
  durationMinutes?: number | null;
  rating?: number | null;
  contentRating?: string | null;
  status?: "DRAFT" | "PUBLISHED";
  genreIds?: string[];
};

export type SeriesInput = {
  title?: string;
  slug?: string;
  description?: string | null;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  releaseYear?: number | null;
  seasonsCount?: number;
  rating?: number | null;
  contentRating?: string | null;
  status?: "DRAFT" | "PUBLISHED";
  genreIds?: string[];
};

export type EpisodeInput = {
  seriesId?: string;
  title?: string;
  description?: string | null;
  seasonNumber?: number;
  episodeNumber?: number;
  durationMinutes?: number | null;
  videoUrl?: string | null;
  status?: "DRAFT" | "PUBLISHED";
};

function isRecord(value: unknown): value is InputRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseRecord<T>(
  value: unknown,
  fields: Record<string, FieldParser>,
): ValidationResult<T> {
  if (!isRecord(value)) {
    return { success: false, error: "Request body must be an object." };
  }

  const parsed: InputRecord = {};
  for (const key of Object.keys(value)) {
    const parser = fields[key];
    if (!parser) {
      return { success: false, error: `Unsupported field: ${key}.` };
    }

    const result = parser(value[key]);
    if (!result.success) {
      return result;
    }
    parsed[key] = result.data;
  }

  return { success: true, data: parsed as T };
}

function textField(
  label: string,
  minimum: number,
  maximum: number,
): FieldParser {
  return (value) => {
    if (typeof value !== "string") {
      return { success: false, error: `${label} must be text.` };
    }
    const text = value.trim();
    if (text.length < minimum || text.length > maximum) {
      return {
        success: false,
        error: `${label} must contain ${minimum} to ${maximum} characters.`,
      };
    }
    return { success: true, data: text };
  };
}

function slugField(label: string, maximum: number): FieldParser {
  return (value) => {
    if (
      typeof value !== "string" ||
      value.length > maximum ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
    ) {
      return {
        success: false,
        error: `${label} must be a lowercase slug using letters, numbers, and hyphens.`,
      };
    }
    return { success: true, data: value };
  };
}

function nullableTextField(label: string, maximum: number): FieldParser {
  return (value) => {
    if (value === null) {
      return { success: true, data: null };
    }
    if (typeof value !== "string") {
      return { success: false, error: `${label} must be text or null.` };
    }
    const text = value.trim();
    if (text.length > maximum) {
      return {
        success: false,
        error: `${label} must be ${maximum} characters or fewer.`,
      };
    }
    return { success: true, data: text || null };
  };
}

function urlField(label: string): FieldParser {
  return (value) => {
    const parsedText = nullableTextField(label, 2048)(value);
    if (!parsedText.success) {
      return parsedText;
    }
    if (parsedText.data === null) {
      return { success: true, data: null };
    }
    if (typeof parsedText.data !== "string") {
      return { success: false, error: `${label} must be a URL or null.` };
    }

    const url = parsedText.data;
    if (
      url.startsWith("/") &&
      !url.startsWith("//") &&
      !url.includes("\\") &&
      !/[\u0000-\u001f]/.test(url)
    ) {
      return { success: true, data: url };
    }

    try {
      const parsedUrl = new URL(url);
      if (
        (parsedUrl.protocol === "https:" || parsedUrl.protocol === "http:") &&
        !parsedUrl.username &&
        !parsedUrl.password
      ) {
        return { success: true, data: url };
      }
    } catch {
      return {
        success: false,
        error: `${label} must be an HTTP(S) URL or a root-relative path.`,
      };
    }

    return {
      success: false,
      error: `${label} must be an HTTP(S) URL or a root-relative path.`,
    };
  };
}

function nullableIntegerField(
  label: string,
  minimum: number,
  maximum: number,
): FieldParser {
  return (value) => {
    if (value === null) {
      return { success: true, data: null };
    }
    if (
      typeof value !== "number" ||
      !Number.isSafeInteger(value) ||
      value < minimum ||
      value > maximum
    ) {
      return {
        success: false,
        error: `${label} must be null or a whole number from ${minimum} to ${maximum}.`,
      };
    }
    return { success: true, data: value };
  };
}

function integerField(
  label: string,
  minimum: number,
  maximum: number,
): FieldParser {
  return (value) => {
    if (
      typeof value !== "number" ||
      !Number.isSafeInteger(value) ||
      value < minimum ||
      value > maximum
    ) {
      return {
        success: false,
        error: `${label} must be a whole number from ${minimum} to ${maximum}.`,
      };
    }
    return { success: true, data: value };
  };
}

function ratingField(): FieldParser {
  return (value) => {
    if (value === null) {
      return { success: true, data: null };
    }
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 10) {
      return { success: false, error: "Rating must be null or a number from 0 to 10." };
    }
    return { success: true, data: value };
  };
}

function statusField(): FieldParser {
  return (value) =>
    value === "DRAFT" || value === "PUBLISHED"
      ? { success: true, data: value }
      : { success: false, error: "Status must be DRAFT or PUBLISHED." };
}

function genreIdsField(): FieldParser {
  return (value) => {
    if (!Array.isArray(value) || value.length > 50) {
      return { success: false, error: "genreIds must be a list of up to 50 genre IDs." };
    }

    const ids: string[] = [];
    for (const item of value) {
      if (typeof item !== "string" || !item.trim() || item.length > 128) {
        return { success: false, error: "Each genre ID must be non-empty text of at most 128 characters." };
      }
      ids.push(item.trim());
    }
    if (new Set(ids).size !== ids.length) {
      return { success: false, error: "genreIds must not contain duplicates." };
    }
    return { success: true, data: ids };
  };
}

function resourceIdField(label: string): FieldParser {
  return (value) => {
    if (
      typeof value !== "string" ||
      !value.trim() ||
      value.trim().length > 128 ||
      value.includes("\0")
    ) {
      return { success: false, error: `${label} is invalid.` };
    }
    return { success: true, data: value.trim() };
  };
}

const genreFields: Record<string, FieldParser> = {
  name: textField("Genre name", 2, 80),
  slug: slugField("Genre slug", 80),
};

const commonContentFields: Record<string, FieldParser> = {
  title: textField("Title", 2, 160),
  slug: slugField("Slug", 160),
  description: nullableTextField("Description", 5000),
  posterUrl: urlField("Poster URL"),
  backdropUrl: urlField("Backdrop URL"),
  releaseYear: nullableIntegerField("Release year", 1800, 9999),
  rating: ratingField(),
  contentRating: nullableTextField("Content rating", 40),
  status: statusField(),
  genreIds: genreIdsField(),
};

const movieFields: Record<string, FieldParser> = {
  ...commonContentFields,
  videoUrl: urlField("Video URL"),
  durationMinutes: nullableIntegerField("Duration", 1, 2_147_483_647),
};

const seriesFields: Record<string, FieldParser> = {
  ...commonContentFields,
  seasonsCount: integerField("Seasons count", 1, 2_147_483_647),
};

const episodeFields: Record<string, FieldParser> = {
  seriesId: resourceIdField("Series ID"),
  title: textField("Episode title", 1, 160),
  description: nullableTextField("Description", 5000),
  seasonNumber: integerField("Season number", 1, 2_147_483_647),
  episodeNumber: integerField("Episode number", 1, 2_147_483_647),
  durationMinutes: nullableIntegerField("Duration", 1, 2_147_483_647),
  videoUrl: urlField("Video URL"),
  status: statusField(),
};

export function parseGenreInput(value: unknown) {
  return parseRecord<GenreInput>(value, genreFields);
}

export function parseMovieInput(value: unknown) {
  return parseRecord<MovieInput>(value, movieFields);
}

export function parseSeriesInput(value: unknown) {
  return parseRecord<SeriesInput>(value, seriesFields);
}

export function parseEpisodeInput(value: unknown) {
  return parseRecord<EpisodeInput>(value, episodeFields);
}

export function parseResourceId(value: string) {
  const id = value.trim();
  return id && id.length <= 128 && !id.includes("\0") ? id : null;
}
