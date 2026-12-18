export type PublicListQuery = {
  page: number;
  limit: number;
  skip: number;
  search?: string;
  genre?: string;
  seriesSlug?: string;
  sortBy?: "recent";
};

export type PublicListQueryResult =
  | { success: true; data: PublicListQuery }
  | { success: false; response: Response };

type SupportedFilters = {
  search?: boolean;
  genre?: boolean;
  seriesSlug?: boolean;
  sortBy?: boolean;
};

const maximumPage = 1_000_000;
const maximumPageSize = 100;
const defaultPageSize = 20;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;

export function publicApiError(
  code: string,
  message: string,
  status: number,
): Response {
  return Response.json(
    { success: false, error: { code, message } },
    { status },
  );
}

export function publicCollection<T>(data: T[]): Response {
  return Response.json({ success: true, data, count: data.length });
}

export function publicPage<T>(
  data: T[],
  pagination: { page: number; limit: number; total: number },
): Response {
  return Response.json({
    success: true,
    data,
    count: data.length,
    pagination: {
      ...pagination,
      totalPages: Math.ceil(pagination.total / pagination.limit),
    },
  });
}

export function rejectQueryParameters(request: Request): Response | null {
  const searchParams = new URL(request.url).searchParams;
  const key = searchParams.keys().next().value;
  return key === undefined
    ? null
    : publicApiError("INVALID_QUERY", `Unsupported query parameter: ${key}.`, 400);
}

export function parsePublicListQuery(
  request: Request,
  filters: SupportedFilters = {},
): PublicListQueryResult {
  const searchParams = new URL(request.url).searchParams;
  const allowed = new Set(["page", "limit"]);
  if (filters.search) {
    allowed.add("search");
  }
  if (filters.genre) {
    allowed.add("genre");
  }
  if (filters.seriesSlug) {
    allowed.add("seriesSlug");
  }
  if (filters.sortBy) {
    allowed.add("sortBy");
  }

  for (const key of searchParams.keys()) {
    if (!allowed.has(key)) {
      return {
        success: false,
        response: publicApiError(
          "INVALID_QUERY",
          `Unsupported query parameter: ${key}.`,
          400,
        ),
      };
    }
    if (searchParams.getAll(key).length > 1) {
      return {
        success: false,
        response: publicApiError(
          "INVALID_QUERY",
          `Query parameter "${key}" must be provided only once.`,
          400,
        ),
      };
    }
  }

  const rawPage = searchParams.get("page");
  const page = rawPage === null ? 1 : Number(rawPage);
  if (
    (rawPage !== null && !/^\d+$/.test(rawPage)) ||
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > maximumPage
  ) {
    return {
      success: false,
      response: publicApiError(
        "INVALID_QUERY",
        `page must be a whole number from 1 to ${maximumPage}.`,
        400,
      ),
    };
  }

  const rawLimit = searchParams.get("limit");
  const limit = rawLimit === null ? defaultPageSize : Number(rawLimit);
  if (
    (rawLimit !== null && !/^\d+$/.test(rawLimit)) ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > maximumPageSize
  ) {
    return {
      success: false,
      response: publicApiError(
        "INVALID_QUERY",
        `limit must be a whole number from 1 to ${maximumPageSize}.`,
        400,
      ),
    };
  }

  const rawSearch = searchParams.get("search");
  const search = rawSearch?.trim();
  if (search && search.length > 100) {
    return {
      success: false,
      response: publicApiError(
        "INVALID_QUERY",
        "search must be 100 characters or fewer.",
        400,
      ),
    };
  }

  const rawGenre = searchParams.get("genre");
  if (
    rawGenre !== null &&
    (rawGenre.length > 80 || !slugPattern.test(rawGenre))
  ) {
    return {
      success: false,
      response: publicApiError("INVALID_QUERY", "genre must be a valid genre slug.", 400),
    };
  }

  const rawSeriesSlug = searchParams.get("seriesSlug");
  if (
    rawSeriesSlug !== null &&
    (rawSeriesSlug.length > 160 || !slugPattern.test(rawSeriesSlug))
  ) {
    return {
      success: false,
      response: publicApiError(
        "INVALID_QUERY",
        "seriesSlug must be a valid series slug.",
        400,
      ),
    };
  }

  const rawSortBy = searchParams.get("sortBy");
  if (rawSortBy !== null && (!filters.sortBy || rawSortBy !== "recent")) {
    return {
      success: false,
      response: publicApiError(
        "INVALID_QUERY",
        "sortBy must be recent.",
        400,
      ),
    };
  }

  return {
    success: true,
    data: {
      page,
      limit,
      skip: (page - 1) * limit,
      ...(search ? { search } : {}),
      ...(rawGenre ? { genre: rawGenre.toLowerCase() } : {}),
      ...(rawSeriesSlug ? { seriesSlug: rawSeriesSlug.toLowerCase() } : {}),
      ...(rawSortBy ? { sortBy: "recent" as const } : {}),
    },
  };
}

export function publicDatabaseError(operation: string, error: unknown): Response {
  const errorType = error instanceof Error ? error.name : "UnknownError";
  console.error(`${operation} failed (${errorType}).`);
  return publicApiError(
    "DATABASE_UNAVAILABLE",
    "Unable to fetch published OTT content.",
    503,
  );
}

export function publicNotFound(resource: string): Response {
  return publicApiError("NOT_FOUND", `${resource} was not found.`, 404);
}
