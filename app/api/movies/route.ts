import type { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  parsePublicListQuery,
  publicDatabaseError,
  publicPage,
} from "@/lib/public-ott-api";

export async function GET(request: Request) {
  const query = parsePublicListQuery(request, {
    search: true,
    genre: true,
    sortBy: true,
  });
  if (!query.success) {
    return query.response;
  }

  const where: Prisma.MovieWhereInput = {
    status: "PUBLISHED",
    ...(query.data.search
      ? {
          title: {
            contains: query.data.search,
            mode: "insensitive",
          },
        }
      : {}),
    ...(query.data.genre
      ? { genres: { some: { slug: query.data.genre } } }
      : {}),
  };

  try {
    const [movies, total] = await Promise.all([
      prisma.movie.findMany({
        where,
        orderBy: query.data.sortBy === "recent"
          ? [{ createdAt: "desc" }, { id: "desc" }]
          : [{ title: "asc" }, { id: "asc" }],
        skip: query.data.skip,
        take: query.data.limit,
        select: {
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
            orderBy: { name: "asc" },
            select: { id: true, name: true, slug: true },
          },
        },
      }),
      prisma.movie.count({ where }),
    ]);

    return publicPage(movies, {
      page: query.data.page,
      limit: query.data.limit,
      total,
    });
  } catch (error) {
    return publicDatabaseError("Published movie query", error);
  }
}
