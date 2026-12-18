import { Prisma } from "@/app/generated/prisma/client";
import {
  apiCollection,
  apiSuccess,
  invalidInput,
  notFound,
  prismaErrorResponse,
  readJsonBody,
  requireOttAdminApi,
  unsupportedQuery,
} from "@/lib/ott-admin-api";
import { prisma } from "@/lib/prisma";
import { parseEpisodeInput, parseResourceId } from "@/lib/ott-admin-validation";
import {
  normalizeAuthorizedVideoUrl,
  videoUrlValidationError,
} from "@/lib/video-url";

export async function GET(request: Request) {
  const access = await requireOttAdminApi();
  if (!access.authorized) {
    return access.response;
  }

  const searchParams = new URL(request.url).searchParams;
  const queryError = unsupportedQuery(searchParams, ["seriesId"]);
  if (queryError) {
    return queryError;
  }

  const rawSeriesId = searchParams.get("seriesId");
  const seriesId = rawSeriesId === null ? null : parseResourceId(rawSeriesId);
  if (rawSeriesId !== null && !seriesId) {
    return invalidInput("Series ID is invalid.");
  }

  try {
    if (
      seriesId &&
      !(await prisma.series.findUnique({
        where: { id: seriesId },
        select: { id: true },
      }))
    ) {
      return notFound("Series");
    }

    const episodes = await prisma.episode.findMany({
      where: seriesId ? { seriesId } : undefined,
      orderBy: [
        { seriesId: "asc" },
        { seasonNumber: "asc" },
        { episodeNumber: "asc" },
      ],
      include: {
        series: {
          select: { id: true, title: true, slug: true, status: true },
        },
      },
    });
    return apiCollection(
      episodes.map((episode) => ({
        ...episode,
        videoUrl: normalizeAuthorizedVideoUrl(episode.videoUrl),
      })),
    );
  } catch (error) {
    return prismaErrorResponse(error, "Admin episode query");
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

  const parsed = parseEpisodeInput(body.data);
  if (!parsed.success) {
    return invalidInput(parsed.error);
  }
  const videoError = videoUrlValidationError(parsed.data.videoUrl);
  if (videoError) {
    return invalidInput(videoError);
  }
  const { seriesId, title, seasonNumber, episodeNumber, ...fields } = parsed.data;
  if (!seriesId || !title || seasonNumber === undefined || episodeNumber === undefined) {
    return invalidInput("Series ID, title, season number, and episode number are required.");
  }

  try {
    const series = await prisma.series.findUnique({
      where: { id: seriesId },
      select: { id: true },
    });
    if (!series) {
      return invalidInput("Selected series does not exist.");
    }

    const data: Prisma.EpisodeCreateInput = {
      title,
      seasonNumber,
      episodeNumber,
      ...fields,
      series: { connect: { id: seriesId } },
    };
    const episode = await prisma.episode.create({
      data,
      include: {
        series: {
          select: { id: true, title: true, slug: true, status: true },
        },
      },
    });
    return apiSuccess(episode, 201);
  } catch (error) {
    return prismaErrorResponse(error, "Admin episode creation");
  }
}
