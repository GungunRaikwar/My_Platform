"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import PlanExplorer from "@/components/plan-explorer";
import ProviderCard from "@/components/provider-card";
import { fetchProviders, type ApiProvider } from "@/components/recharge-api";

export default function PlansPage() {
  const [providers, setProviders] = useState<ApiProvider[]>([]);
  const [providersLoading, setProvidersLoading] = useState(true);
  const [providersError, setProvidersError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchProviders(controller.signal)
      .then((result) => {
        if (active) {
          setProviders(result);
        }
      })
      .catch((error: unknown) => {
        if (active && !(error instanceof Error && error.name === "AbortError")) {
          setProvidersError(
            error instanceof Error ? error.message : "Unable to load mobile providers.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setProvidersLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return (
    <section className="catalog-page plans-page">
      <div className="catalog-heading">
        <div>
          <p className="eyebrow">Recharge with a little more clarity</p>
          <h1>Compare mobile plans.</h1>
          <p className="section-description">
            Compare available plan listings. Confirm prices and benefits with the provider.
          </p>
        </div>
        <span className="catalog-sample-note">Stored listings</span>
      </div>
      <PlanExplorer providers={providers} />
      <div className="provider-directory">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Explore by provider</p>
            <h2>Choose your network.</h2>
          </div>
          <Link className="text-link" href="/#compare">Back to home <span aria-hidden="true">↗</span></Link>
        </div>
        {providersLoading ? (
          <p className="empty-search" role="status">Loading providers...</p>
        ) : providersError ? (
          <p className="form-message form-message-error" role="alert">{providersError}</p>
        ) : providers.length > 0 ? (
          <div className="provider-grid">
            {providers.map((provider) => (
              <ProviderCard key={provider.id} provider={provider} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <span aria-hidden="true">⌕</span>
            <h2>No providers available</h2>
            <p>There are no active mobile providers to display.</p>
          </div>
        )}
      </div>
    </section>
  );
}
