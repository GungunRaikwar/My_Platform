import "server-only";
import {
  parseTmdbGenreMap,
  parseTmdbSearchResults,
  type TmdbContentType,
} from "@/lib/tmdb-metadata";

const apiBaseUrl = "https://api.themoviedb.org/3";

export class TmdbApiError extends Error {
  constructor(readonly status: number | null) {
    super("TMDB metadata request failed.");
    this.name = "TmdbApiError";
  }
}

export async function searchTmdbMetadata(
  type: TmdbContentType,
  query: string,
  page: number,
  token: string,
) {
  const endpoint = type === "movie" ? "movie" : "tv";
  const language = "en-US";
  const searchUrl = new URL(`${apiBaseUrl}/search/${endpoint}`);
  searchUrl.searchParams.set("query", query);
  searchUrl.searchParams.set("include_adult", "false");
  searchUrl.searchParams.set("language", language);
  searchUrl.searchParams.set("page", String(page));

  const genreUrl = new URL(`${apiBaseUrl}/genre/${endpoint}/list`);
  genreUrl.searchParams.set("language", language);

  let searchResponse: Response;
  let genreResponse: Response;
  try {
    [searchResponse, genreResponse] = await Promise.all([
      fetch(searchUrl, {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      }),
      fetch(genreUrl, {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      }),
    ]);
  } catch {
    throw new TmdbApiError(null);
  }

  if (!searchResponse.ok || !genreResponse.ok) {
    throw new TmdbApiError(
      !searchResponse.ok ? searchResponse.status : genreResponse.status,
    );
  }

  let searchPayload: unknown;
  let genrePayload: unknown;
  try {
    [searchPayload, genrePayload] = await Promise.all([
      searchResponse.json(),
      genreResponse.json(),
    ]);
  } catch {
    throw new TmdbApiError(null);
  }

  const genreMap = parseTmdbGenreMap(genrePayload);
  const result = genreMap
    ? parseTmdbSearchResults(searchPayload, type, genreMap)
    : null;
  if (!result) {
    throw new TmdbApiError(null);
  }

  return result;
}
