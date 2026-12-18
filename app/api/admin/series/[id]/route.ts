import { Prisma } from "@/app/generated/prisma/client";
import {
  apiSuccess,
  conflict,
  genreIdsExist,
  invalidInput,
  notFound,
  prismaErrorResponse,
  readJsonBody,
  requireOttAdminApi,
  unsupportedQuery,
} from "@/lib/ott-admin-api";
import { prisma } from "@/lib/prisma";
import { parseResourceId, parseSeriesInput } from "@/lib/ott-admin-validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  const access = await requireOttAdminApi();
  if (!access.authorized) {
    return access.response;
  }

  const queryError = unsupportedQuery(new URL(request.url).searchParams, []);
  if (queryError) {
    return queryError;
  }
  const { id: rawId } = await context.params;
  const id = parseResourceId(rawId);
  if (!id) {
    return invalidInput("Series ID is invalid.");
  }

  try {
    const item = await prisma.series.findUnique({
      where: { id },
      include: {
        genres: { orderBy: { name: "asc" } },
        episodes: {
          orderBy: [{ seasonNumber: "asc" }, { episodeNumber: "asc" }],
        },
        _count: { select: { episodes: true, watchlistItems: true } },
      },
    });
    return item ? apiSuccess(item) : notFound("Series");
  } catch (error) {
    return prismaErrorResponse(error, "Admin series query");
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const access = await requireOttAdminApi();
  if (!access.authorized) {
    return access.response;
  }

  const { id: rawId } = await context.params;
  const id = parseResourceId(rawId);
  if (!id) {
    return invalidInput("Series ID is invalid.");
  }

  const body = await readJsonBody(request);
  if (!body.success) {
    return body.response;
  }

  const parsed = parseSeriesInput(body.data);
  if (!parsed.success) {
    return invalidInput(parsed.error);
  }
  if (Object.keys(parsed.data).length === 0) {
    return invalidInput("Provide at least one series field to update.");
  }
  const { genreIds, ...fields } = parsed.data;

  try {
    if (genreIds !== undefined && !(await genreIdsExist(genreIds))) {
      return invalidInput("One or more selected genres do not exist.");
    }

    const data: Prisma.SeriesUpdateInput = {
      ...fields,
      ...(genreIds !== undefined
        ? { genres: { set: genreIds.map((genreId) => ({ id: genreId })) } }
        : {}),
    };
    const item = await prisma.series.update({
      where: { id },
      data,
      include: {
        genres: { orderBy: { name: "asc" } },
        _count: { select: { episodes: true, watchlistItems: true } },
      },
    });
    return apiSuccess(item);
  } catch (error) {
    return prismaErrorResponse(error, "Admin series update");
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const access = await requireOttAdminApi();
  if (!access.authorized) {
    return access.response;
  }

  const { id: rawId } = await context.params;
  const id = parseResourceId(rawId);
  if (!id) {
    return invalidInput("Series ID is invalid.");
  }

  try {
    const result = await prisma.$transaction(
      async (transaction) => {
        const item = await transaction.series.findUnique({
          where: { id },
          select: {
            id: true,
            _count: { select: { episodes: true, watchlistItems: true } },
          },
        });
        if (!item) {
          return { kind: "missing" as const };
        }
        if (item._count.episodes > 0 || item._count.watchlistItems > 0) {
          return {
            kind: "referenced" as const,
            episodes: item._count.episodes,
            watchlistItems: item._count.watchlistItems,
          };
        }
        await transaction.series.delete({ where: { id } });
        return { kind: "deleted" as const };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    if (result.kind === "missing") {
      return notFound("Series");
    }
    if (result.kind === "referenced") {
      return conflict(
        `Series has ${result.episodes} episode(s) and ${result.watchlistItems} watchlist item(s); remove those references first.`,
      );
    }
    return apiSuccess({ id });
  } catch (error) {
    return prismaErrorResponse(error, "Admin series deletion");
  }
}
