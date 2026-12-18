import { prisma } from "@/lib/prisma";
import {
  rejectWatchlistQuery,
  requireWatchlistUser,
  watchlistApiError,
  watchlistDatabaseError,
} from "@/lib/watchlist-api";
import { parseWatchlistInput } from "@/lib/watchlist-validation";

const publicMovieSelect = {
  id: true,
  title: true,
  slug: true,
  description: true,
  posterUrl: true,
  backdropUrl: true,
  releaseYear: true,
  durationMinutes: true,
  rating: true,
  contentRating: true,
  genres: {
    orderBy: { name: "asc" as const },
    select: { id: true, name: true, slug: true },
  },
};

const publicSeriesSelect = {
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
    orderBy: { name: "asc" as const },
    select: { id: true, name: true, slug: true },
  },
};

export async function GET(request: Request) {
  try {
    const access = await requireWatchlistUser();
    if (!access.authorized) {
      return access.response;
    }

    const queryError = rejectWatchlistQuery(request);
    if (queryError) {
      return queryError;
    }

    const watchlist = await prisma.watchlist.findUnique({
      where: { userId: access.userId },
      select: {
        items: {
          where: {
            OR: [
              { movie: { is: { status: "PUBLISHED" } } },
              { series: { is: { status: "PUBLISHED" } } },
            ],
          },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            createdAt: true,
            movie: { select: publicMovieSelect },
            series: { select: publicSeriesSelect },
          },
        },
      },
    });

    const data = (watchlist?.items ?? [])
      .map((item) => {
        if (item.movie) {
          return { id: item.id, type: "movie" as const, item: item.movie };
        }
        if (item.series) {
          return { id: item.id, type: "series" as const, item: item.series };
        }
        return null;
      })
      .filter((item) => item !== null);

    return Response.json({ success: true, data, count: data.length });
  } catch (error) {
    return watchlistDatabaseError("Watchlist query", error);
  }
}

export async function POST(request: Request) {
  try {
    const access = await requireWatchlistUser();
    if (!access.authorized) {
      return access.response;
    }

    const queryError = rejectWatchlistQuery(request);
    if (queryError) {
      return queryError;
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return watchlistApiError(
        "INVALID_JSON",
        "Request body must be valid JSON.",
        400,
      );
    }

    const parsed = parseWatchlistInput(body);
    if (!parsed.success) {
      return watchlistApiError("VALIDATION_ERROR", parsed.error, 400);
    }

    const target = parsed.data;
    const content = target.kind === "movie"
      ? await prisma.movie.findFirst({
          where: { id: target.contentId, status: "PUBLISHED" },
          select: { id: true },
        })
      : await prisma.series.findFirst({
          where: { id: target.contentId, status: "PUBLISHED" },
          select: { id: true },
        });

    if (!content) {
      return watchlistApiError(
        "NOT_FOUND",
        "Published content was not found.",
        404,
      );
    }

    const watchlist = await prisma.watchlist.upsert({
      where: { userId: access.userId },
      create: { user: { connect: { id: access.userId } } },
      update: {},
      select: { id: true },
    });

    const item = target.kind === "movie"
      ? await prisma.watchlistItem.upsert({
          where: {
            watchlistId_movieId: {
              watchlistId: watchlist.id,
              movieId: content.id,
            },
          },
          create: { watchlistId: watchlist.id, movieId: content.id },
          update: {},
          select: { id: true },
        })
      : await prisma.watchlistItem.upsert({
          where: {
            watchlistId_seriesId: {
              watchlistId: watchlist.id,
              seriesId: content.id,
            },
          },
          create: { watchlistId: watchlist.id, seriesId: content.id },
          update: {},
          select: { id: true },
        });

    return Response.json({ success: true, data: { id: item.id } });
  } catch (error) {
    return watchlistDatabaseError("Watchlist update", error);
  }
}
