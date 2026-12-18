import { prisma } from "@/lib/prisma";
import {
  publicCollection,
  publicDatabaseError,
  rejectQueryParameters,
} from "@/lib/public-ott-api";

export async function GET(request: Request) {
  const queryError = rejectQueryParameters(request);
  if (queryError) {
    return queryError;
  }

  try {
    const genres = await prisma.genre.findMany({
      where: {
        OR: [
          { movies: { some: { status: "PUBLISHED" } } },
          { series: { some: { status: "PUBLISHED" } } },
        ],
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
      },
    });
    return publicCollection(genres);
  } catch (error) {
    return publicDatabaseError("Published genre query", error);
  }
}
