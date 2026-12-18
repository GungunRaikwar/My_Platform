import type { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  parsePublicListQuery,
  publicDatabaseError,
  publicNotFound,
  publicPage,
} from "@/lib/public-ott-api";
import { normalizeAuthorizedVideoUrl } from "@/lib/video-url";

type RouteContext = { params: Promise<{ slug: string }> };

export async function GET(request: Request, context: RouteContext) {
  const query = parsePublicListQuery(request);
  if (!query.success) {
    return query.response;
  }

  const { slug } = await context.params;
  if (!slug || slug.length > 160 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(slug)) {
    return publicNotFound("Series");
  }

  try {
    const series = await prisma.series.findFirst({
      where: { slug: slug.toLowerCase(), status: "PUBLISHED" },
      select: { id: true },
    });
    if (!series) {
      return publicNotFound("Series");
    }

    const where: Prisma.EpisodeWhereInput = {
      seriesId: series.id,
      status: "PUBLISHED",
    };
    const [episodes, total] = await Promise.all([
      prisma.episode.findMany({
        where,
        orderBy: [
          { seasonNumber: "asc" },
          { episodeNumber: "asc" },
          { id: "asc" },
        ],
        skip: query.data.skip,
        take: query.data.limit,
        select: {
          id: true,
          seriesId: true,
          title: true,
          description: true,
          seasonNumber: true,
          episodeNumber: true,
          durationMinutes: true,
          videoUrl: true,
        },
      }),
      prisma.episode.count({ where }),
    ]);

    return publicPage(
      episodes.map((episode) => ({
        ...episode,
        videoUrl: normalizeAuthorizedVideoUrl(episode.videoUrl),
      })),
      {
        page: query.data.page,
        limit: query.data.limit,
        total,
      },
    );
  } catch (error) {
    return publicDatabaseError("Published series episode query", error);
  }
}
