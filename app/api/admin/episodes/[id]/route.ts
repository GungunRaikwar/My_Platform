import { Prisma } from "@/app/generated/prisma/client";
import {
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
    return invalidInput("Episode ID is invalid.");
  }

  try {
    const episode = await prisma.episode.findUnique({
      where: { id },
      include: {
        series: {
          select: { id: true, title: true, slug: true, status: true },
        },
      },
    });
    return episode
      ? apiSuccess({
          ...episode,
          videoUrl: normalizeAuthorizedVideoUrl(episode.videoUrl),
        })
      : notFound("Episode");
  } catch (error) {
    return prismaErrorResponse(error, "Admin episode query");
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
    return invalidInput("Episode ID is invalid.");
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
  if (Object.keys(parsed.data).length === 0) {
    return invalidInput("Provide at least one episode field to update.");
  }
  const { seriesId, ...fields } = parsed.data;

  try {
    if (seriesId) {
      const series = await prisma.series.findUnique({
        where: { id: seriesId },
        select: { id: true },
      });
      if (!series) {
        return invalidInput("Selected series does not exist.");
      }
    }

    const data: Prisma.EpisodeUpdateInput = {
      ...fields,
      ...(seriesId ? { series: { connect: { id: seriesId } } } : {}),
    };
    const episode = await prisma.episode.update({
      where: { id },
      data,
      include: {
        series: {
          select: { id: true, title: true, slug: true, status: true },
        },
      },
    });
    return apiSuccess(episode);
  } catch (error) {
    return prismaErrorResponse(error, "Admin episode update");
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
    return invalidInput("Episode ID is invalid.");
  }

  try {
    await prisma.episode.delete({ where: { id } });
    return apiSuccess({ id });
  } catch (error) {
    return prismaErrorResponse(error, "Admin episode deletion");
  }
}
