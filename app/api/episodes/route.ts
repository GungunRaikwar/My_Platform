import type { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  parsePublicListQuery,
  publicDatabaseError,
  publicPage,
} from "@/lib/public-ott-api";
import { normalizeAuthorizedVideoUrl } from "@/lib/video-url";

export async function GET(request: Request) {
  const query = parsePublicListQuery(request, { seriesSlug: true });
  if (!query.success) {
    return query.response;
  }

  const where: Prisma.EpisodeWhereInput = {
    status: "PUBLISHED",
    series: {
      is: {
        status: "PUBLISHED",
        ...(query.data.seriesSlug ? { slug: query.data.seriesSlug } : {}),
      },
    },
  };

  try {
    const [episodes, total] = await Promise.all([
      prisma.episode.findMany({
        where,
        orderBy: [
          { series: { title: "asc" } },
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
          series: {
            select: { id: true, title: true, slug: true },
          },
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
    return publicDatabaseError("Published episode query", error);
  }
}
