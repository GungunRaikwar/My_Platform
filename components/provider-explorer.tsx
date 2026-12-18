"use client";

import { useEffect, useMemo, useState } from "react";
import ProviderCard from "@/components/provider-card";
import { fetchProviders, type ApiProvider } from "@/components/recharge-api";

export default function ProviderExplorer() {
  const [query, setQuery] = useState("");
  const [providers, setProviders] = useState<ApiProvider[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchProviders(controller.signal)
      .then((result) => {
        if (active) {
          setProviders(result);
        }
      })
      .catch((requestError: unknown) => {
        if (
          active &&
          !(requestError instanceof Error && requestError.name === "AbortError")
        ) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Unable to load mobile providers.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const filteredProviders = useMemo(
    () =>
      providers.filter((provider) =>
        provider.name.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    [providers, query],
  );

  return (
    <>
      <label className="search-field provider-search">
        <span className="search-icon" aria-hidden="true">⌕</span>
        <span className="visually-hidden">Search mobile providers</span>
        <input
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search operators..."
          type="search"
          value={query}
        />
        <span className="search-shortcut" aria-hidden="true">↵</span>
      </label>
      {isLoading ? (
        <p className="empty-search" role="status">Loading providers...</p>
      ) : error ? (
        <p className="form-message form-message-error" role="alert">{error}</p>
      ) : filteredProviders.length > 0 ? (
        <div className="provider-grid">
          {filteredProviders.map((provider) => (
            <ProviderCard key={provider.id} provider={provider} />
          ))}
        </div>
      ) : (
        <p className="empty-search">
          {providers.length === 0
            ? "No active mobile providers are available."
            : `No providers match “${query}”. Try Jio, Airtel, Vi, or BSNL.`}
        </p>
      )}
    </>
  );
}
