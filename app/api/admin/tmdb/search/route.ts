import {
  apiError,
  apiSuccess,
  invalidInput,
  requireOttAdminApi,
  unsupportedQuery,
} from "@/lib/ott-admin-api";
import { searchTmdbMetadata, TmdbApiError } from "@/lib/tmdb-api";
import type { TmdbContentType } from "@/lib/tmdb-metadata";

export async function GET(request: Request) {
  const access = await requireOttAdminApi();
  if (!access.authorized) {
    return access.response;
  }

  const searchParams = new URL(request.url).searchParams;
  const queryError = unsupportedQuery(searchParams, ["type", "query", "page"]);
  if (queryError) {
    return queryError;
  }

  const rawType = searchParams.get("type");
  if (rawType !== "movie" && rawType !== "series") {
    return invalidInput("type must be movie or series.");
  }
  const type: TmdbContentType = rawType;
  const query = searchParams.get("query")?.trim() ?? "";
  if (query.length < 2 || query.length > 100) {
    return invalidInput("query must contain 2 to 100 characters.");
  }

  const rawPage = searchParams.get("page") ?? "1";
  const page = Number(rawPage);
  if (!/^\d+$/.test(rawPage) || !Number.isSafeInteger(page) || page < 1 || page > 500) {
    return invalidInput("page must be a whole number from 1 to 500.");
  }

  const token = process.env.TMDB_API_READ_ACCESS_TOKEN?.trim();
  if (process.env.TMDB_API_ENABLED !== "true" || !token) {
    return apiError(
      "TMDB_NOT_CONFIGURED",
      "TMDB discovery is disabled. Configure the server-side access token and enable TMDB after reviewing its terms.",
      503,
    );
  }

  try {
    return apiSuccess(await searchTmdbMetadata(type, query, page, token));
  } catch (error) {
    if (error instanceof TmdbApiError) {
      console.error(
        `TMDB metadata search failed (status=${error.status ?? "network"}).`,
      );
    } else {
      const errorType = error instanceof Error ? error.name : "UnknownError";
      console.error(`TMDB metadata search failed (${errorType}).`);
    }
    return apiError(
      "TMDB_UNAVAILABLE",
      "TMDB search is temporarily unavailable. Check the server configuration and try again.",
      502,
    );
  }
}
