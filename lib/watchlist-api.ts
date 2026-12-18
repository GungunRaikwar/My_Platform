import "server-only";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export type WatchlistAccess =
  | { authorized: true; userId: string }
  | { authorized: false; response: Response };

export function watchlistApiError(
  code: string,
  message: string,
  status: number,
) {
  return Response.json(
    { success: false, error: { code, message } },
    { status },
  );
}

export async function requireWatchlistUser(): Promise<WatchlistAccess> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return {
      authorized: false,
      response: watchlistApiError(
        "UNAUTHORIZED",
        "Sign in to access your watchlist.",
        401,
      ),
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, isActive: true },
  });
  if (!user) {
    return {
      authorized: false,
      response: watchlistApiError(
        "UNAUTHORIZED",
        "Sign in to access your watchlist.",
        401,
      ),
    };
  }
  if (!user.isActive) {
    return {
      authorized: false,
      response: watchlistApiError(
        "FORBIDDEN",
        "This account cannot access its watchlist.",
        403,
      ),
    };
  }

  return { authorized: true, userId: user.id };
}

export function rejectWatchlistQuery(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const key = searchParams.keys().next().value;
  return key === undefined
    ? null
    : watchlistApiError("INVALID_QUERY", `Unsupported query parameter: ${key}.`, 400);
}

export function watchlistDatabaseError(operation: string, error: unknown) {
  const errorType = error instanceof Error ? error.name : "UnknownError";
  console.error(`${operation} failed (${errorType}).`);
  return watchlistApiError(
    "DATABASE_UNAVAILABLE",
    "Unable to access the watchlist.",
    503,
  );
}
