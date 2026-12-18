"use client";

import { useEffect, useMemo, useState } from "react";
import {
  fetchRechargePlans,
  type ApiProvider,
  type ApiRechargePlan,
} from "@/components/recharge-api";

const MAX_COMPARE_PLANS = 4;

type SortOption =
  | "price-asc"
  | "price-desc"
  | "validityDays-asc"
  | "validityDays-desc";

const sortOptions: Record<
  SortOption,
  { sortBy: "price" | "validityDays"; sortOrder: "asc" | "desc" }
> = {
  "price-asc": { sortBy: "price", sortOrder: "asc" },
  "price-desc": { sortBy: "price", sortOrder: "desc" },
  "validityDays-asc": { sortBy: "validityDays", sortOrder: "asc" },
  "validityDays-desc": { sortBy: "validityDays", sortOrder: "desc" },
};

function isSortOption(value: string): value is SortOption {
  return Object.prototype.hasOwnProperty.call(sortOptions, value);
}

function formatPrice(price: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price);
}

function formatDailyCost(plan: ApiRechargePlan) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(plan.price / plan.validityDays);
}

function isValidPriceInput(value: string) {
  return value === "" || (/^\d+$/.test(value) && Number.isSafeInteger(Number(value)));
}

type PlanExplorerProps = {
  providers: ApiProvider[];
};

export default function PlanExplorer({ providers }: PlanExplorerProps) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [provider, setProvider] = useState("");
  const [minimumPrice, setMinimumPrice] = useState("");
  const [maximumPrice, setMaximumPrice] = useState("");
  const [validity, setValidity] = useState("all");
  const [dailyData, setDailyData] = useState("all");
  const [sort, setSort] = useState<SortOption>("price-asc");
  const [plans, setPlans] = useState<ApiRechargePlan[]>([]);
  const [planCatalog, setPlanCatalog] = useState<ApiRechargePlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showComparison, setShowComparison] = useState(false);
  const [selectionMessage, setSelectionMessage] = useState("");

  const min = minimumPrice === "" ? undefined : Number(minimumPrice);
  const max = maximumPrice === "" ? undefined : Number(maximumPrice);
  const invalidPrice =
    !isValidPriceInput(minimumPrice) || !isValidPriceInput(maximumPrice);
  const rangeIsInvalid =
    invalidPrice ||
    (min !== undefined && min < 0) ||
    (max !== undefined && max < 0) ||
    (min !== undefined && max !== undefined && min > max);
  const isSearchPending = query.trim() !== debouncedQuery;
  const isLoadingPlans = isLoading || isSearchPending;

  useEffect(() => {
    const nextQuery = query.trim();
    if (nextQuery === debouncedQuery) {
      return;
    }

    const timer = window.setTimeout(() => {
      setIsLoading(true);
      setApiError(null);
      setDebouncedQuery(nextQuery);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [debouncedQuery, query]);

  useEffect(() => {
    if (rangeIsInvalid) {
      return;
    }

    const controller = new AbortController();
    let active = true;
    const params = new URLSearchParams();
    const { sortBy, sortOrder } = sortOptions[sort];

    if (provider) {
      params.set("provider", provider);
    }
    if (debouncedQuery) {
      params.set("search", debouncedQuery);
    }
    if (minimumPrice) {
      params.set("minPrice", minimumPrice);
    }
    if (maximumPrice) {
      params.set("maxPrice", maximumPrice);
    }
    params.set("sortBy", sortBy);
    params.set("sortOrder", sortOrder);

    fetchRechargePlans(params, controller.signal)
      .then((result) => {
        if (!active) {
          return;
        }

        setPlans(result);
        setPlanCatalog((current) => {
          const plansById = new Map(
            current.map((plan) => [plan.id, plan] as const),
          );
          result.forEach((plan) => plansById.set(plan.id, plan));
          return Array.from(plansById.values());
        });
      })
      .catch((error: unknown) => {
        if (active && !(error instanceof Error && error.name === "AbortError")) {
          setApiError(
            error instanceof Error ? error.message : "Unable to load recharge plans.",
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
  }, [
    debouncedQuery,
    maximumPrice,
    minimumPrice,
    provider,
    rangeIsInvalid,
    retryCount,
    sort,
  ]);

  const validities = useMemo(
    () =>
      [...new Set(planCatalog.map((plan) => plan.validityDays))].sort(
        (first, second) => first - second,
      ),
    [planCatalog],
  );
  const dataAllowances = useMemo(
    () =>
      [
        ...new Set(planCatalog.map((plan) => plan.dataPerDay.trim()).filter(Boolean)),
      ].sort((first, second) => first.localeCompare(second)),
    [planCatalog],
  );
  const filteredPlans = useMemo(
    () =>
      plans.filter((plan) => {
        return (
          (validity === "all" || plan.validityDays === Number(validity)) &&
          (dailyData === "all" || plan.dataPerDay.trim() === dailyData)
        );
      }),
    [dailyData, plans, validity],
  );
  const selectedPlans = selectedIds
    .map((id) => planCatalog.find((plan) => plan.id === id))
    .filter((plan): plan is ApiRechargePlan => plan !== undefined);

  function togglePlan(plan: ApiRechargePlan) {
    setSelectionMessage("");
    if (selectedIds.includes(plan.id)) {
      setSelectedIds(selectedIds.filter((id) => id !== plan.id));
      return;
    }
    if (selectedIds.length >= MAX_COMPARE_PLANS) {
      setSelectionMessage(`Select up to ${MAX_COMPARE_PLANS} plans at a time.`);
      return;
    }
    setSelectedIds([...selectedIds, plan.id]);
  }

  function clearFilters() {
    const shouldRetry = apiError !== null;
    const needsRequest = Boolean(
      debouncedQuery ||
      provider ||
      minimumPrice ||
      maximumPrice ||
      sort !== "price-asc" ||
      shouldRetry,
    );
    setIsLoading(needsRequest);
    if (needsRequest) {
      setApiError(null);
    }
    if (shouldRetry) {
      setRetryCount((count) => count + 1);
    }
    setQuery("");
    setProvider("");
    setMinimumPrice("");
    setMaximumPrice("");
    setValidity("all");
    setDailyData("all");
    setSort("price-asc");
  }

  return (
    <div className="plan-explorer">
      <div className="plan-filter-panel">
        <label className="search-field plan-search">
          <span className="search-icon" aria-hidden="true">⌕</span>
          <span className="visually-hidden">Search plans by name</span>
          <input
            maxLength={100}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search plan names..."
            type="search"
            value={query}
          />
        </label>
        <div className="plan-filter-grid">
          <label className="filter-control">
            <span>Provider</span>
            <select
              onChange={(event) => {
                setIsLoading(true);
                setApiError(null);
                setProvider(event.target.value);
              }}
              value={provider}
            >
              <option value="">All providers</option>
              {providers.map((item) => (
                <option key={item.id} value={item.slug}>{item.name}</option>
              ))}
            </select>
          </label>
          <label className="filter-control">
            <span>Minimum price</span>
            <input
              min="0"
              onChange={(event) => {
                setIsLoading(true);
                setApiError(null);
                setMinimumPrice(event.target.value);
              }}
              placeholder="₹ min"
              step="1"
              type="number"
              value={minimumPrice}
            />
          </label>
          <label className="filter-control">
            <span>Maximum price</span>
            <input
              min="0"
              onChange={(event) => {
                setIsLoading(true);
                setApiError(null);
                setMaximumPrice(event.target.value);
              }}
              placeholder="₹ max"
              step="1"
              type="number"
              value={maximumPrice}
            />
          </label>
          <label className="filter-control">
            <span>Validity</span>
            <select onChange={(event) => setValidity(event.target.value)} value={validity}>
              <option value="all">Any duration</option>
              {validities.map((days) => (
                <option key={days} value={days}>{days} days</option>
              ))}
            </select>
          </label>
          <label className="filter-control">
            <span>Daily data</span>
            <select onChange={(event) => setDailyData(event.target.value)} value={dailyData}>
              <option value="all">Any allowance</option>
              {dataAllowances.map((allowance) => (
                <option key={allowance} value={allowance}>{allowance}</option>
              ))}
            </select>
          </label>
          <label className="filter-control">
            <span>Sort by</span>
            <select
              onChange={(event) => {
                const nextSort = event.target.value;
                if (isSortOption(nextSort)) {
                  setIsLoading(true);
                  setApiError(null);
                  setSort(nextSort);
                }
              }}
              value={sort}
            >
              <option value="price-asc">Price: Low to high</option>
              <option value="price-desc">Price: High to low</option>
              <option value="validityDays-desc">Validity: Longest first</option>
              <option value="validityDays-asc">Validity: Shortest first</option>
            </select>
          </label>
          <button className="filter-reset" onClick={clearFilters} type="button">
            Clear filters
          </button>
        </div>
      </div>

      <p className="sample-disclaimer">
        <span aria-hidden="true">ⓘ</span> Plan details are stored listings and may not
        reflect current offers. Verify prices and benefits with the provider.
      </p>
      {rangeIsInvalid && (
        <p className="form-message form-message-error" role="alert">
          {invalidPrice
            ? "Enter a non-negative whole number for each price filter."
            : min !== undefined && max !== undefined && min > max
              ? "Minimum price cannot be greater than maximum price."
              : "Price filters must be non-negative."}
        </p>
      )}

      <div className="plan-results-heading">
        <p>
          {rangeIsInvalid
            ? "No results"
            : isLoadingPlans
              ? "Loading plans..."
              : apiError
                ? "Plans unavailable"
                : `${filteredPlans.length} plan listings`}
        </p>
        <p>Select 2–{MAX_COMPARE_PLANS} plans to compare.</p>
      </div>

      {!rangeIsInvalid && (
        isLoadingPlans ? (
          <div className="empty-state" aria-live="polite">
            <span aria-hidden="true">⌕</span>
            <h2>Loading plans</h2>
            <p>Fetching active plan listings from PostgreSQL.</p>
          </div>
        ) : apiError ? (
          <div className="empty-state" role="alert">
            <span aria-hidden="true">!</span>
            <h2>Unable to load plans</h2>
            <p>{apiError}</p>
            <button
              className="button button-outline"
              onClick={() => {
                setIsLoading(true);
                setApiError(null);
                setRetryCount((count) => count + 1);
              }}
              type="button"
            >
              Try again
            </button>
          </div>
        ) : filteredPlans.length > 0 ? (
          <div className="plans-grid">
            {filteredPlans.map((plan) => {
              const isSelected = selectedIds.includes(plan.id);
              const selectionLimitReached =
                selectedIds.length >= MAX_COMPARE_PLANS && !isSelected;
              return (
                <article
                  className={`plan-card selectable-plan-card${isSelected ? " is-selected" : ""}`}
                  key={plan.id}
                >
                  <label className="plan-select">
                    <input
                      aria-label={`Select ${plan.provider.name} plan for ${formatPrice(plan.price)}`}
                      checked={isSelected}
                      disabled={selectionLimitReached}
                      onChange={() => togglePlan(plan)}
                      type="checkbox"
                    />
                    <span>{isSelected ? "Selected" : "Compare"}</span>
                  </label>
                  <div className="plan-card-top">
                    <span className="plan-provider">{plan.provider.name}</span>
                    <span className="plan-label">{plan.name}</span>
                  </div>
                  <p className="plan-price">{formatPrice(plan.price)}</p>
                  <p className="plan-price-caption">listed price</p>
                  <div className="plan-details">
                    <span><b>◉</b> {plan.dataPerDay}</span>
                    <span><b>◷</b> {plan.validityDays} days validity</span>
                    <span><b>☎</b> {plan.calls}</span>
                    <span><b>✉</b> {plan.sms}</span>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <span aria-hidden="true">⌕</span>
            <h2>No matching plans</h2>
            <p>Try changing a filter or clearing your search.</p>
            <button className="button button-outline" onClick={clearFilters} type="button">
              Reset filters
            </button>
          </div>
        )
      )}

      {selectionMessage && (
        <p className="form-message form-message-error" role="alert">{selectionMessage}</p>
      )}
      <div className="compare-controls">
        <p aria-live="polite">
          {selectedIds.length} of {MAX_COMPARE_PLANS} plans selected
        </p>
        <button
          className="button button-primary"
          disabled={selectedPlans.length < 2}
          onClick={() => setShowComparison((visible) => !visible)}
          type="button"
        >
          {showComparison ? "Hide comparison" : "Compare selected plans"}
        </button>
      </div>

      {selectedPlans.length < 2 && (
        <p className="compare-help">Choose at least two plans to enable comparison.</p>
      )}

      {showComparison && selectedPlans.length >= 2 && (
        <div className="comparison-panel" id="comparison-results">
          <div className="comparison-heading">
            <div>
              <p className="eyebrow">Side-by-side view</p>
              <h2>Compare your selected plans.</h2>
            </div>
            <button
              className="comparison-clear"
              onClick={() => {
                setSelectedIds([]);
                setShowComparison(false);
              }}
              type="button"
            >
              Clear selection
            </button>
          </div>
          <div className="comparison-table-wrap" role="region" aria-label="Plan comparison" tabIndex={0}>
            <table className="comparison-table">
              <caption className="visually-hidden">Comparison of selected recharge plan listings</caption>
              <thead>
                <tr>
                  <th scope="col">Plan detail</th>
                  {selectedPlans.map((plan) => (
                    <th scope="col" key={plan.id}>{plan.provider.name} · {formatPrice(plan.price)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr><th scope="row">Price</th>{selectedPlans.map((plan) => <td key={plan.id}>{formatPrice(plan.price)}</td>)}</tr>
                <tr><th scope="row">Validity</th>{selectedPlans.map((plan) => <td key={plan.id}>{plan.validityDays} days</td>)}</tr>
                <tr><th scope="row">Daily data</th>{selectedPlans.map((plan) => <td key={plan.id}>{plan.dataPerDay}</td>)}</tr>
                <tr><th scope="row">Calling</th>{selectedPlans.map((plan) => <td key={plan.id}>{plan.calls}</td>)}</tr>
                <tr><th scope="row">SMS benefit</th>{selectedPlans.map((plan) => <td key={plan.id}>{plan.sms}</td>)}</tr>
                <tr className="comparison-emphasis"><th scope="row">Daily cost</th>{selectedPlans.map((plan) => <td key={plan.id}>{formatDailyCost(plan)}</td>)}</tr>
              </tbody>
            </table>
          </div>
          <p className="comparison-note">
            Daily cost is calculated as listed price ÷ stated validity. Listings may
            not reflect current operator offers; verify before recharging.
          </p>
        </div>
      )}
    </div>
  );
}
