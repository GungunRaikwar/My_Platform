"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  isPublicMovie,
  isPublicSeries,
  type PublicMovie,
  type PublicSeries,
} from "@/components/ott-api";

export type WatchlistEntry =
  | {
      id: string;
      type: "movie";
      item: PublicMovie;
    }
  | {
      id: string;
      type: "series";
      item: PublicSeries;
    };

export type WatchlistTarget = {
  id: string;
  title: string;
  type: "movie" | "series";
};

export class WatchlistRequestError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "WatchlistRequestError";
  }
}

type WatchlistContextValue = {
  items: WatchlistEntry[];
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  toggleItem: (target: WatchlistTarget) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  isSaved: (type: WatchlistTarget["type"], contentId: string) => boolean;
};

const WatchlistContext = createContext<WatchlistContextValue | null>(null);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isWatchlistEntry(value: unknown): value is WatchlistEntry {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    (value.type === "movie" || value.type === "series") &&
    (value.type === "movie"
      ? isPublicMovie(value.item)
      : isPublicSeries(value.item))
  );
}

async function responseError(response: Response): Promise<WatchlistRequestError> {
  let message = "The watchlist request could not be completed.";
  try {
    const body: unknown = await response.json();
    if (
      isRecord(body) &&
      isRecord(body.error) &&
      typeof body.error.message === "string"
    ) {
      message = body.error.message;
    }
  } catch {
    // Keep the explicit fallback message when the server response is not JSON.
  }
  return new WatchlistRequestError(message, response.status);
}

export function WatchlistProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<WatchlistEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadWatchlist = useCallback(
    async (showLoading: boolean, signal?: AbortSignal) => {
      if (showLoading) {
        setIsLoading(true);
      }

      try {
        const response = await fetch("/api/watchlist", {
          cache: "no-store",
          signal,
        });
        if (response.status === 401) {
          setItems([]);
          setIsAuthenticated(false);
          setError(null);
          return false;
        }
        if (!response.ok) {
          throw await responseError(response);
        }

        const body: unknown = await response.json();
        if (
          !isRecord(body) ||
          body.success !== true ||
          !Array.isArray(body.data) ||
          !body.data.every(isWatchlistEntry)
        ) {
          throw new WatchlistRequestError(
            "The server returned an invalid watchlist response.",
            response.status,
          );
        }

        setItems(body.data);
        setIsAuthenticated(true);
        setError(null);
        return true;
      } catch (loadError) {
        if (
          signal?.aborted ||
          (loadError instanceof DOMException && loadError.name === "AbortError")
        ) {
          return false;
        }
        setItems([]);
        setIsAuthenticated(false);
        setError(
          loadError instanceof Error
            ? loadError.message
            : "The watchlist could not be loaded.",
        );
        return false;
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [],
  );

  const refresh = useCallback(async () => {
    await loadWatchlist(true);
  }, [loadWatchlist]);

  useEffect(() => {
    const controller = new AbortController();
    async function loadInitialWatchlist() {
      try {
        const response = await fetch("/api/watchlist", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (response.status === 401) {
          setItems([]);
          setIsAuthenticated(false);
          setError(null);
          return;
        }
        if (!response.ok) {
          throw await responseError(response);
        }

        const body: unknown = await response.json();
        if (
          !isRecord(body) ||
          body.success !== true ||
          !Array.isArray(body.data) ||
          !body.data.every(isWatchlistEntry)
        ) {
          throw new WatchlistRequestError(
            "The server returned an invalid watchlist response.",
            response.status,
          );
        }

        setItems(body.data);
        setIsAuthenticated(true);
        setError(null);
      } catch (loadError) {
        if (
          controller.signal.aborted ||
          (loadError instanceof DOMException && loadError.name === "AbortError")
        ) {
          return;
        }
        setItems([]);
        setIsAuthenticated(false);
        setError(
          loadError instanceof Error
            ? loadError.message
            : "The watchlist could not be loaded.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadInitialWatchlist();
    return () => controller.abort();
  }, []);

  const removeItem = useCallback(
    async (itemId: string) => {
      const response = await fetch(
        `/api/watchlist/${encodeURIComponent(itemId)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        throw await responseError(response);
      }
      if (!(await loadWatchlist(false))) {
        throw new WatchlistRequestError(
          "The item was removed, but the watchlist could not be refreshed.",
          503,
        );
      }
    },
    [loadWatchlist],
  );

  const isSaved = useCallback(
    (type: WatchlistTarget["type"], contentId: string) =>
      items.some((entry) => entry.type === type && entry.item.id === contentId),
    [items],
  );

  const toggleItem = useCallback(
    async (target: WatchlistTarget) => {
      const existing = items.find(
        (entry) => entry.type === target.type && entry.item.id === target.id,
      );
      if (existing) {
        await removeItem(existing.id);
        return;
      }

      const response = await fetch("/api/watchlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          target.type === "movie"
            ? { movieId: target.id }
            : { seriesId: target.id },
        ),
      });
      if (!response.ok) {
        throw await responseError(response);
      }
      if (!(await loadWatchlist(false))) {
        throw new WatchlistRequestError(
          "The item was saved, but the watchlist could not be refreshed.",
          503,
        );
      }
    },
    [items, loadWatchlist, removeItem],
  );

  return (
    <WatchlistContext.Provider
      value={{
        items,
        isLoading,
        isAuthenticated,
        error,
        refresh,
        toggleItem,
        removeItem,
        isSaved,
      }}
    >
      {children}
    </WatchlistContext.Provider>
  );
}

export function useWatchlistContext() {
  const context = useContext(WatchlistContext);
  if (!context) {
    throw new Error("useWatchlistContext must be used within WatchlistProvider.");
  }
  return context;
}
