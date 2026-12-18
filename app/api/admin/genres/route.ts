import {
  apiCollection,
  apiSuccess,
  conflict,
  invalidInput,
  prismaErrorResponse,
  readJsonBody,
  requireOttAdminApi,
  unsupportedQuery,
} from "@/lib/ott-admin-api";
import { prisma } from "@/lib/prisma";
import { parseGenreInput } from "@/lib/ott-admin-validation";

export async function GET(request: Request) {
  const access = await requireOttAdminApi();
  if (!access.authorized) {
    return access.response;
  }

  const queryError = unsupportedQuery(new URL(request.url).searchParams, []);
  if (queryError) {
    return queryError;
  }

  try {
    const genres = await prisma.genre.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { movies: true, series: true },
        },
      },
    });
    return apiCollection(genres);
  } catch (error) {
    return prismaErrorResponse(error, "Admin genre query");
  }
}

export async function POST(request: Request) {
  const access = await requireOttAdminApi();
  if (!access.authorized) {
    return access.response;
  }

  const body = await readJsonBody(request);
  if (!body.success) {
    return body.response;
  }

  const parsed = parseGenreInput(body.data);
  if (!parsed.success) {
    return invalidInput(parsed.error);
  }
  if (!parsed.data.name || !parsed.data.slug) {
    return invalidInput("Genre name and slug are required.");
  }

  try {
    const duplicate = await prisma.genre.findFirst({
      where: {
        OR: [
          { name: { equals: parsed.data.name, mode: "insensitive" } },
          { slug: parsed.data.slug },
        ],
      },
      select: { id: true },
    });
    if (duplicate) {
      return conflict("A genre with this name or slug already exists.");
    }

    const genre = await prisma.genre.create({
      data: {
        name: parsed.data.name,
        slug: parsed.data.slug,
      },
      include: {
        _count: {
          select: { movies: true, series: true },
        },
      },
    });
    return apiSuccess(genre, 201);
  } catch (error) {
    return prismaErrorResponse(error, "Admin genre creation");
  }
}
