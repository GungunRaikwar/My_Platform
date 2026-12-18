"use client";

import { useState } from "react";
import useWatchlist from "@/components/use-watchlist";
import type { WatchlistTarget } from "@/components/watchlist-provider";

export default function WatchlistButton({
  item,
  showLabel = false,
}: {
  item: WatchlistTarget;
  showLabel?: boolean;
}) {
  const { isLoading, isSaved, toggleItem } = useWatchlist();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saved = isSaved(item.type, item.id);

  async function handleToggle() {
    setBusy(true);
    setError(null);
    try {
      await toggleItem(item);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The watchlist could not be updated.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        aria-label={saved ? `Remove ${item.title} from watchlist` : `Add ${item.title} to watchlist`}
        aria-pressed={saved}
        className={`watchlist-toggle${saved ? " is-saved" : ""}`}
        disabled={isLoading || busy}
        onClick={handleToggle}
        type="button"
      >
        <span aria-hidden="true">{saved ? "♥" : "♡"}</span>
        {showLabel && <span>{saved ? "Saved to watchlist" : "Add to watchlist"}</span>}
      </button>
      {error && (
        <span className="watchlist-toggle-error" role="alert">
          {error}
          {error.includes("Sign in") && (
            <a
              href={`/login?callbackUrl=${encodeURIComponent(
                typeof window === "undefined" ? "/watchlist" : window.location.pathname,
              )}`}
            >
              Sign in
            </a>
          )}
        </span>
      )}
    </>
  );
}
