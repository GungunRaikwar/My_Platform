import { Prisma } from "@/app/generated/prisma/client";
import {
  apiSuccess,
  conflict,
  invalidInput,
  notFound,
  prismaErrorResponse,
  readJsonBody,
  requireOttAdminApi,
  unsupportedQuery,
} from "@/lib/ott-admin-api";
import { prisma } from "@/lib/prisma";
import { parseGenreInput, parseResourceId } from "@/lib/ott-admin-validation";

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
    return invalidInput("Genre ID is invalid.");
  }

  try {
    const genre = await prisma.genre.findUnique({
      where: { id },
      include: {
        _count: {
          select: { movies: true, series: true },
        },
      },
    });
    return genre ? apiSuccess(genre) : notFound("Genre");
  } catch (error) {
    return prismaErrorResponse(error, "Admin genre query");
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
    return invalidInput("Genre ID is invalid.");
  }

  const body = await readJsonBody(request);
  if (!body.success) {
    return body.response;
  }

  const parsed = parseGenreInput(body.data);
  if (!parsed.success) {
    return invalidInput(parsed.error);
  }
  if (Object.keys(parsed.data).length === 0) {
    return invalidInput("Provide at least one genre field to update.");
  }

  try {
    if (parsed.data.name || parsed.data.slug) {
      const duplicate = await prisma.genre.findFirst({
        where: {
          id: { not: id },
          OR: [
            ...(parsed.data.name
              ? [{ name: { equals: parsed.data.name, mode: "insensitive" as const } }]
              : []),
            ...(parsed.data.slug ? [{ slug: parsed.data.slug }] : []),
          ],
        },
        select: { id: true },
      });
      if (duplicate) {
        return conflict("A genre with this name or slug already exists.");
      }
    }

    const genre = await prisma.genre.update({
      where: { id },
      data: parsed.data,
      include: {
        _count: {
          select: { movies: true, series: true },
        },
      },
    });
    return apiSuccess(genre);
  } catch (error) {
    return prismaErrorResponse(error, "Admin genre update");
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
    return invalidInput("Genre ID is invalid.");
  }

  try {
    const result = await prisma.$transaction(
      async (transaction) => {
        const genre = await transaction.genre.findUnique({
          where: { id },
          select: {
            id: true,
            _count: { select: { movies: true, series: true } },
          },
        });
        if (!genre) {
          return { kind: "missing" as const };
        }
        if (genre._count.movies > 0 || genre._count.series > 0) {
          return {
            kind: "referenced" as const,
            movies: genre._count.movies,
            series: genre._count.series,
          };
        }
        await transaction.genre.delete({ where: { id } });
        return { kind: "deleted" as const };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    if (result.kind === "missing") {
      return notFound("Genre");
    }
    if (result.kind === "referenced") {
      return conflict(
        `Genre is in use by ${result.movies} movie(s) and ${result.series} series.`,
      );
    }
    return apiSuccess({ id });
  } catch (error) {
    return prismaErrorResponse(error, "Admin genre deletion");
  }
}
