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
import { parseMovieInput, parseResourceId } from "@/lib/ott-admin-validation";
import {
  normalizeAuthorizedVideoUrl,
  videoUrlValidationError,
} from "@/lib/video-url";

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
    return invalidInput("Movie ID is invalid.");
  }

  try {
    const movie = await prisma.movie.findUnique({
      where: { id },
      include: {
        genres: { orderBy: { name: "asc" } },
        _count: { select: { watchlistItems: true } },
      },
    });
    return movie
      ? apiSuccess({
          ...movie,
          videoUrl: normalizeAuthorizedVideoUrl(movie.videoUrl),
        })
      : notFound("Movie");
  } catch (error) {
    return prismaErrorResponse(error, "Admin movie query");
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
    return invalidInput("Movie ID is invalid.");
  }

  const body = await readJsonBody(request);
  if (!body.success) {
    return body.response;
  }

  const parsed = parseMovieInput(body.data);
  if (!parsed.success) {
    return invalidInput(parsed.error);
  }
  const videoError = videoUrlValidationError(parsed.data.videoUrl);
  if (videoError) {
    return invalidInput(videoError);
  }
  if (Object.keys(parsed.data).length === 0) {
    return invalidInput("Provide at least one movie field to update.");
  }
  const { genreIds, ...fields } = parsed.data;

  try {
    if (genreIds !== undefined && !(await genreIdsExist(genreIds))) {
      return invalidInput("One or more selected genres do not exist.");
    }

    const data: Prisma.MovieUpdateInput = {
      ...fields,
      ...(genreIds !== undefined
        ? { genres: { set: genreIds.map((genreId) => ({ id: genreId })) } }
        : {}),
    };
    const movie = await prisma.movie.update({
      where: { id },
      data,
      include: {
        genres: { orderBy: { name: "asc" } },
        _count: { select: { watchlistItems: true } },
      },
    });
    return apiSuccess(movie);
  } catch (error) {
    return prismaErrorResponse(error, "Admin movie update");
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
    return invalidInput("Movie ID is invalid.");
  }

  try {
    const result = await prisma.$transaction(
      async (transaction) => {
        const movie = await transaction.movie.findUnique({
          where: { id },
          select: {
            id: true,
            _count: { select: { watchlistItems: true } },
          },
        });
        if (!movie) {
          return { kind: "missing" as const };
        }
        if (movie._count.watchlistItems > 0) {
          return {
            kind: "referenced" as const,
            watchlistItems: movie._count.watchlistItems,
          };
        }
        await transaction.movie.delete({ where: { id } });
        return { kind: "deleted" as const };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    if (result.kind === "missing") {
      return notFound("Movie");
    }
    if (result.kind === "referenced") {
      return conflict(
        `Movie is saved in ${result.watchlistItems} watchlist item(s) and cannot be deleted.`,
      );
    }
    return apiSuccess({ id });
  } catch (error) {
    return prismaErrorResponse(error, "Admin movie deletion");
  }
}
