import { prisma } from "@/lib/prisma";
import {
  publicDatabaseError,
  publicNotFound,
  rejectQueryParameters,
} from "@/lib/public-ott-api";
import { normalizeAuthorizedVideoUrl } from "@/lib/video-url";

type RouteContext = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const queryError = rejectQueryParameters(_request);
  if (queryError) {
    return queryError;
  }

  const { slug } = await context.params;
  if (!slug || slug.length > 160 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(slug)) {
    return publicNotFound("Series");
  }

  try {
    const item = await prisma.series.findFirst({
      where: { slug: slug.toLowerCase(), status: "PUBLISHED" },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        posterUrl: true,
        backdropUrl: true,
        releaseYear: true,
        seasonsCount: true,
        rating: true,
        contentRating: true,
        genres: {
          orderBy: { name: "asc" },
          select: { id: true, name: true, slug: true },
        },
        episodes: {
          where: { status: "PUBLISHED" },
          orderBy: [
            { seasonNumber: "asc" },
            { episodeNumber: "asc" },
            { id: "asc" },
          ],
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
        },
      },
    });
    return item
      ? Response.json({
          success: true,
          data: {
            ...item,
            episodes: item.episodes.map((episode) => ({
              ...episode,
              videoUrl: normalizeAuthorizedVideoUrl(episode.videoUrl),
            })),
          },
        })
      : publicNotFound("Series");
  } catch (error) {
    return publicDatabaseError("Published series detail query", error);
  }
}
