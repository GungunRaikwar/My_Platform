import type { TmdbMetadataResult } from "@/lib/tmdb-metadata";

export type TmdbLibraryRecord = {
  id: string;
  title: string;
  slug: string;
  releaseYear: number | null;
  status: "DRAFT" | "PUBLISHED";
};

function createSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function createTmdbImportSlug(title: string, tmdbId: number) {
  const suffix = `-tmdb-${tmdbId}`;
  const base = createSlug(title) || "untitled";
  return `${base.slice(0, 160 - suffix.length).replace(/-+$/g, "")}${suffix}`;
}

export function findExistingTmdbRecord(
  result: TmdbMetadataResult,
  records: TmdbLibraryRecord[],
) {
  const importSlug = createTmdbImportSlug(result.title, result.tmdbId);
  const tmdbSuffix = `-tmdb-${result.tmdbId}`;
  const normalizedTitle = result.title.toLocaleLowerCase();

  return records.find(
    (record) =>
      record.slug === importSlug ||
      record.slug.endsWith(tmdbSuffix) ||
      (result.releaseYear !== null &&
        record.title.toLocaleLowerCase() === normalizedTitle &&
        record.releaseYear === result.releaseYear),
  );
}
