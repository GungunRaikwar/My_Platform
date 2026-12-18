"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  fetchRechargePlans,
  type ApiRechargePlan,
} from "@/components/recharge-api";

export default function PlanPreviewGrid() {
  const [plans, setPlans] = useState<ApiRechargePlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const params = new URLSearchParams({
      sortBy: "price",
      sortOrder: "asc",
    });

    fetchRechargePlans(params, controller.signal)
      .then((result) => {
        if (active) {
          setPlans(result);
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
              : "Unable to load recharge plans.",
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

  const plansByProvider = new Map<string, ApiRechargePlan[]>();
  for (const plan of plans) {
    const providerPlans = plansByProvider.get(plan.providerId) ?? [];
    providerPlans.push(plan);
    plansByProvider.set(plan.providerId, providerPlans);
  }
  const previewPlans = [...plansByProvider.values()]
    .map((providerPlans) =>
      providerPlans.find((plan) => plan.isFeatured) ?? providerPlans[0],
    )
    .filter((plan): plan is ApiRechargePlan => plan !== undefined)
    .sort((first, second) => first.provider.name.localeCompare(second.provider.name));

  if (isLoading) {
    return <p className="empty-search" role="status">Loading plan listings...</p>;
  }

  if (error) {
    return <p className="form-message form-message-error" role="alert">{error}</p>;
  }

  if (previewPlans.length === 0) {
    return <p className="empty-search">No active plan listings are currently available.</p>;
  }

  return (
    <div className="plan-preview-grid">
      {previewPlans.map((plan) => (
        <article className="plan-preview-card" key={plan.id}>
          <div className="plan-preview-top">
            <span className="plan-provider">{plan.provider.name}</span>
            {plan.isFeatured && <span className="sample-badge sample-badge-inline">Featured</span>}
          </div>
          <p className="plan-preview-price">₹{plan.price}</p>
          <p className="plan-preview-info">
            {plan.dataPerDay} <span>·</span> {plan.validityDays} days
          </p>
          <Link className="plan-link" href="/plans">
            Compare details <span aria-hidden="true">↗</span>
          </Link>
        </article>
      ))}
    </div>
  );
}
