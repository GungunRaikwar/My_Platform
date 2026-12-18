import { Prisma } from "@/app/generated/prisma/client";
import {
  apiCollection,
  apiSuccess,
  genreIdsExist,
  invalidInput,
  prismaErrorResponse,
  readJsonBody,
  requireOttAdminApi,
  unsupportedQuery,
} from "@/lib/ott-admin-api";
import { prisma } from "@/lib/prisma";
import { parseSeriesInput } from "@/lib/ott-admin-validation";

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
    const series = await prisma.series.findMany({
      orderBy: [{ updatedAt: "desc" }, { title: "asc" }],
      include: {
        genres: { orderBy: { name: "asc" } },
        _count: { select: { episodes: true, watchlistItems: true } },
      },
    });
    return apiCollection(series);
  } catch (error) {
    return prismaErrorResponse(error, "Admin series query");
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

  const parsed = parseSeriesInput(body.data);
  if (!parsed.success) {
    return invalidInput(parsed.error);
  }
  const { title, slug, genreIds, ...fields } = parsed.data;
  if (!title || !slug) {
    return invalidInput("Title and slug are required.");
  }

  try {
    if (genreIds && !(await genreIdsExist(genreIds))) {
      return invalidInput("One or more selected genres do not exist.");
    }

    const data: Prisma.SeriesCreateInput = {
      title,
      slug,
      ...fields,
      ...(genreIds !== undefined
        ? { genres: { connect: genreIds.map((id) => ({ id })) } }
        : {}),
    };
    const item = await prisma.series.create({
      data,
      include: {
        genres: { orderBy: { name: "asc" } },
        _count: { select: { episodes: true, watchlistItems: true } },
      },
    });
    return apiSuccess(item, 201);
  } catch (error) {
    return prismaErrorResponse(error, "Admin series creation");
  }
}
