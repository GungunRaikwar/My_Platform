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
import { parseMovieInput } from "@/lib/ott-admin-validation";
import {
  normalizeAuthorizedVideoUrl,
  videoUrlValidationError,
} from "@/lib/video-url";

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
    const movies = await prisma.movie.findMany({
      orderBy: [{ updatedAt: "desc" }, { title: "asc" }],
      include: {
        genres: { orderBy: { name: "asc" } },
        _count: { select: { watchlistItems: true } },
      },
    });
    return apiCollection(
      movies.map((movie) => ({
        ...movie,
        videoUrl: normalizeAuthorizedVideoUrl(movie.videoUrl),
      })),
    );
  } catch (error) {
    return prismaErrorResponse(error, "Admin movie query");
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

  const parsed = parseMovieInput(body.data);
  if (!parsed.success) {
    return invalidInput(parsed.error);
  }
  const videoError = videoUrlValidationError(parsed.data.videoUrl);
  if (videoError) {
    return invalidInput(videoError);
  }
  const { title, slug, genreIds, ...fields } = parsed.data;
  if (!title || !slug) {
    return invalidInput("Title and slug are required.");
  }

  try {
    if (genreIds && !(await genreIdsExist(genreIds))) {
      return invalidInput("One or more selected genres do not exist.");
    }

    const data: Prisma.MovieCreateInput = {
      title,
      slug,
      ...fields,
      ...(genreIds !== undefined
        ? { genres: { connect: genreIds.map((id) => ({ id })) } }
        : {}),
    };
    const movie = await prisma.movie.create({
      data,
      include: {
        genres: { orderBy: { name: "asc" } },
        _count: { select: { watchlistItems: true } },
      },
    });
    return apiSuccess(movie, 201);
  } catch (error) {
    return prismaErrorResponse(error, "Admin movie creation");
  }
}
