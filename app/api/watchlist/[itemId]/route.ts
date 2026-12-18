import {
  rejectWatchlistQuery,
  requireWatchlistUser,
  watchlistApiError,
  watchlistDatabaseError,
} from "@/lib/watchlist-api";
import { prisma } from "@/lib/prisma";
import { parseWatchlistItemId } from "@/lib/watchlist-validation";

type RouteContext = { params: Promise<{ itemId: string }> };

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const access = await requireWatchlistUser();
    if (!access.authorized) {
      return access.response;
    }

    const queryError = rejectWatchlistQuery(request);
    if (queryError) {
      return queryError;
    }

    const { itemId: rawItemId } = await context.params;
    const itemId = parseWatchlistItemId(rawItemId);
    if (!itemId) {
      return watchlistApiError(
        "VALIDATION_ERROR",
        "Watchlist item ID is invalid.",
        400,
      );
    }

    const deleted = await prisma.watchlistItem.deleteMany({
      where: {
        id: itemId,
        watchlist: { is: { userId: access.userId } },
      },
    });
    if (deleted.count === 0) {
      return watchlistApiError(
        "NOT_FOUND",
        "Watchlist item was not found.",
        404,
      );
    }

    return Response.json({ success: true, data: { id: itemId } });
  } catch (error) {
    return watchlistDatabaseError("Watchlist item deletion", error);
  }
}
