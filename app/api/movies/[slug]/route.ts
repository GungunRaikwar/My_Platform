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
    return publicNotFound("Movie");
  }

  try {
    const movie = await prisma.movie.findFirst({
      where: { slug: slug.toLowerCase(), status: "PUBLISHED" },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        posterUrl: true,
        backdropUrl: true,
        releaseYear: true,
        durationMinutes: true,
        videoUrl: true,
        rating: true,
        contentRating: true,
        genres: {
          orderBy: { name: "asc" },
          select: { id: true, name: true, slug: true },
        },
      },
    });
    return movie
      ? Response.json({
          success: true,
          data: {
            ...movie,
            videoUrl: normalizeAuthorizedVideoUrl(movie.videoUrl),
          },
        })
      : publicNotFound("Movie");
  } catch (error) {
    return publicDatabaseError("Published movie detail query", error);
  }
}
