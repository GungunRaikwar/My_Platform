"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import type { ApiRechargePlan } from "@/components/recharge-api";

type AdminProviderOption = {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
};

type AdminPlanResponse = {
  success: true;
  data: ApiRechargePlan[];
  providers: AdminProviderOption[];
  count: number;
};

type PlanPayload = {
  providerId: string;
  name: string;
  price: number;
  validityDays: number;
  dataPerDay: string;
  totalData: string | null;
  calls: string;
  sms: string | null;
  benefits: string[];
  isActive: boolean;
  isFeatured: boolean;
};

type PlanDraft = {
  providerId: string;
  name: string;
  price: string;
  validityDays: string;
  dataPerDay: string;
  totalData: string;
  calls: string;
  sms: string;
  benefits: string;
  isActive: boolean;
  isFeatured: boolean;
};

const blankDraft: PlanDraft = {
  providerId: "",
  name: "",
  price: "",
  validityDays: "",
  dataPerDay: "",
  totalData: "",
  calls: "",
  sms: "",
  benefits: "",
  isActive: true,
  isFeatured: false,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAdminPlanResponse(value: unknown): value is AdminPlanResponse {
  return (
    isRecord(value) &&
    value.success === true &&
    Array.isArray(value.data) &&
    Array.isArray(value.providers) &&
    typeof value.count === "number"
  );
}

function getErrorMessage(value: unknown): string | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  if (typeof value.error === "string") {
    return value.error;
  }
  return isRecord(value.error) && typeof value.error.message === "string"
    ? value.error.message
    : undefined;
}

function getPlanPayload(plan: ApiRechargePlan, isActive = plan.isActive): PlanPayload {
  return {
    providerId: plan.providerId,
    name: plan.name,
    price: plan.price,
    validityDays: plan.validityDays,
    dataPerDay: plan.dataPerDay,
    totalData: plan.totalData,
    calls: plan.calls,
    sms: plan.sms,
    benefits: plan.benefits,
    isActive,
    isFeatured: plan.isFeatured,
  };
}

async function sendPlanRequest(
  url: string,
  method: "POST" | "PATCH" | "DELETE",
  payload?: PlanPayload,
): Promise<void> {
  const response = await fetch(url, {
    method,
    cache: "no-store",
    ...(payload
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      : {}),
  });
  const result: unknown = await response.json();

  if (!response.ok) {
    throw new Error(
      getErrorMessage(result) ?? "Unable to save the recharge plan. Please try again.",
    );
  }
}

async function fetchAdminPlans(signal?: AbortSignal): Promise<AdminPlanResponse> {
  const response = await fetch("/api/admin/plans", {
    cache: "no-store",
    signal,
  });
  const result: unknown = await response.json();

  if (!response.ok || !isAdminPlanResponse(result)) {
    throw new Error(getErrorMessage(result) ?? "Unable to load recharge plans.");
  }
  return result;
}

export default function AdminPlanManager({
  onCountsChange,
}: {
  onCountsChange: (total: number, active: number) => void;
}) {
  const [plans, setPlans] = useState<ApiRechargePlan[]>([]);
  const [providers, setProviders] = useState<AdminProviderOption[]>([]);
  const [draft, setDraft] = useState<PlanDraft>(blankDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [providerFilter, setProviderFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadPlans = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setIsLoading(true);
    }

    try {
      const result = await fetchAdminPlans();
      setPlans(result.data);
      setProviders(result.providers);
      onCountsChange(
        result.data.length,
        result.data.filter((plan) => plan.isActive).length,
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to load recharge plans.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [onCountsChange]);

  useEffect(() => {
    const controller = new AbortController();
    fetchAdminPlans(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) {
          return;
        }
        setPlans(result.data);
        setProviders(result.providers);
        onCountsChange(
          result.data.length,
          result.data.filter((plan) => plan.isActive).length,
        );
        setIsLoading(false);
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Unable to load recharge plans.",
        );
        setIsLoading(false);
      });
    return () => controller.abort();
  }, [onCountsChange]);

  const filteredPlans = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return plans.filter((plan) => {
      const matchesSearch =
        !normalizedSearch ||
        plan.name.toLowerCase().includes(normalizedSearch) ||
        plan.provider.name.toLowerCase().includes(normalizedSearch);
      const matchesProvider =
        !providerFilter || plan.providerId === providerFilter;
      return matchesSearch && matchesProvider;
    });
  }, [plans, providerFilter, search]);

  function resetForm() {
    setDraft({
      ...blankDraft,
      providerId: providers.find((provider) => provider.isActive)?.id ??
        providers[0]?.id ??
        "",
    });
    setEditingId(null);
    setError("");
  }

  function editPlan(plan: ApiRechargePlan) {
    setEditingId(plan.id);
    setDraft({
      providerId: plan.providerId,
      name: plan.name,
      price: String(plan.price),
      validityDays: String(plan.validityDays),
      dataPerDay: plan.dataPerDay,
      totalData: plan.totalData ?? "",
      calls: plan.calls,
      sms: plan.sms ?? "",
      benefits: plan.benefits.join("\n"),
      isActive: plan.isActive,
      isFeatured: plan.isFeatured,
    });
    setError("");
    setSuccess("");
  }

  async function savePlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const price = Number(draft.price);
    const validityDays = Number(draft.validityDays);
    if (!draft.providerId || !draft.name.trim() || !draft.dataPerDay.trim() || !draft.calls.trim()) {
      setError("Choose a provider and complete the required plan details.");
      return;
    }
    if (
      !Number.isSafeInteger(price) ||
      price < 1 ||
      !Number.isSafeInteger(validityDays) ||
      validityDays < 1
    ) {
      setError("Price and validity must be positive whole numbers.");
      return;
    }

    const payload: PlanPayload = {
      providerId: draft.providerId,
      name: draft.name.trim(),
      price,
      validityDays,
      dataPerDay: draft.dataPerDay.trim(),
      totalData: draft.totalData.trim() || null,
      calls: draft.calls.trim(),
      sms: draft.sms.trim() || null,
      benefits: draft.benefits
        .split(/\r?\n/)
        .map((benefit) => benefit.trim())
        .filter(Boolean),
      isActive: draft.isActive,
      isFeatured: draft.isFeatured,
    };

    setIsSaving(true);
    try {
      await sendPlanRequest(
        editingId ? `/api/admin/plans/${encodeURIComponent(editingId)}` : "/api/admin/plans",
        editingId ? "PATCH" : "POST",
        payload,
      );
      setSuccess(editingId ? "Recharge plan updated." : "Recharge plan added.");
      resetForm();
      await loadPlans(false);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to save the recharge plan.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleActive(plan: ApiRechargePlan) {
    setBusyPlanId(plan.id);
    setError("");
    setSuccess("");
    try {
      await sendPlanRequest(
        `/api/admin/plans/${encodeURIComponent(plan.id)}`,
        "PATCH",
        getPlanPayload(plan, !plan.isActive),
      );
      setSuccess(
        plan.isActive ? "Recharge plan deactivated." : "Recharge plan activated.",
      );
      await loadPlans(false);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to update plan status.",
      );
    } finally {
      setBusyPlanId(null);
    }
  }

  async function deletePlan(plan: ApiRechargePlan) {
    if (!window.confirm(`Delete "${plan.name}" from ${plan.provider.name}?`)) {
      return;
    }

    setBusyPlanId(plan.id);
    setError("");
    setSuccess("");
    try {
      await sendPlanRequest(
        `/api/admin/plans/${encodeURIComponent(plan.id)}`,
        "DELETE",
      );
      setSuccess("Recharge plan deleted.");
      if (editingId === plan.id) {
        resetForm();
      }
      await loadPlans(false);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to delete the recharge plan.",
      );
    } finally {
      setBusyPlanId(null);
    }
  }

  return (
    <section className="admin-manager">
      <div className="admin-manager-heading">
        <div>
          <p className="eyebrow">Recharge inventory</p>
          <h2>Manage recharge plans</h2>
        </div>
        <div>
          <span>{plans.length} total · {plans.filter((plan) => plan.isActive).length} active</span>
          <button
            className="button button-outline"
            disabled={isLoading}
            onClick={() => {
              setError("");
              void loadPlans();
            }}
            type="button"
          >
            Refresh
          </button>
        </div>
      </div>

      <form className="admin-form" onSubmit={savePlan}>
        <h3>{editingId ? "Edit recharge plan" : "Add a recharge plan"}</h3>
        <div className="admin-form-grid">
          <label className="form-field">
            <span>Provider</span>
            <select
              onChange={(event) => setDraft({ ...draft, providerId: event.target.value })}
              required
              value={draft.providerId}
            >
              <option value="">Choose provider</option>
              {providers.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.name}{provider.isActive ? "" : " (inactive)"}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>Plan name</span>
            <input
              maxLength={120}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              required
              value={draft.name}
            />
          </label>
          <label className="form-field">
            <span>Price (₹)</span>
            <input
              min="1"
              onChange={(event) => setDraft({ ...draft, price: event.target.value })}
              required
              step="1"
              type="number"
              value={draft.price}
            />
          </label>
          <label className="form-field">
            <span>Validity (days)</span>
            <input
              min="1"
              onChange={(event) => setDraft({ ...draft, validityDays: event.target.value })}
              required
              step="1"
              type="number"
              value={draft.validityDays}
            />
          </label>
          <label className="form-field">
            <span>Data per day</span>
            <input
              maxLength={80}
              onChange={(event) => setDraft({ ...draft, dataPerDay: event.target.value })}
              placeholder="e.g. 1.5 GB/day"
              required
              value={draft.dataPerDay}
            />
          </label>
          <label className="form-field">
            <span>Total data (optional)</span>
            <input
              maxLength={80}
              onChange={(event) => setDraft({ ...draft, totalData: event.target.value })}
              value={draft.totalData}
            />
          </label>
          <label className="form-field">
            <span>Calls</span>
            <input
              maxLength={200}
              onChange={(event) => setDraft({ ...draft, calls: event.target.value })}
              required
              value={draft.calls}
            />
          </label>
          <label className="form-field">
            <span>SMS (optional)</span>
            <input
              maxLength={100}
              onChange={(event) => setDraft({ ...draft, sms: event.target.value })}
              value={draft.sms}
            />
          </label>
          <label className="form-field">
            <span>Active</span>
            <select
              onChange={(event) => setDraft({ ...draft, isActive: event.target.value === "true" })}
              value={String(draft.isActive)}
            >
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </label>
          <label className="form-field">
            <span>Featured</span>
            <select
              onChange={(event) => setDraft({ ...draft, isFeatured: event.target.value === "true" })}
              value={String(draft.isFeatured)}
            >
              <option value="false">Not featured</option>
              <option value="true">Featured</option>
            </select>
          </label>
          <label className="form-field form-field-wide">
            <span>Benefits (one per line)</span>
            <textarea
              maxLength={5000}
              onChange={(event) => setDraft({ ...draft, benefits: event.target.value })}
              value={draft.benefits}
            />
          </label>
        </div>

        {error && <p className="form-message form-message-error" role="alert">{error}</p>}
        {success && <p className="form-message form-message-success" role="status">{success}</p>}

        <div className="admin-form-actions">
          <button
            className="button button-primary"
            disabled={isSaving || providers.length === 0}
            type="submit"
          >
            {isSaving ? "Saving..." : editingId ? "Save changes" : "Add plan"}
          </button>
          {editingId && (
            <button className="button button-outline" onClick={resetForm} type="button">
              Cancel edit
            </button>
          )}
          {providers.length === 0 && (
            <p className="admin-form-note">Add a provider before creating plans.</p>
          )}
        </div>
        <p className="admin-form-note">Plan updates are saved to PostgreSQL.</p>
      </form>

      <div className="admin-form-grid">
        <label className="form-field">
          <span>Search plans</span>
          <input
            maxLength={100}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by plan or provider"
            type="search"
            value={search}
          />
        </label>
        <label className="form-field">
          <span>Filter by provider</span>
          <select
            onChange={(event) => setProviderFilter(event.target.value)}
            value={providerFilter}
          >
            <option value="">All providers</option>
            {providers.map((provider) => (
              <option key={provider.id} value={provider.id}>{provider.name}</option>
            ))}
          </select>
        </label>
      </div>

      {isLoading && <p className="empty-search" role="status">Loading recharge plans...</p>}
      {error && !isSaving && <p className="form-message form-message-error" role="alert">{error}</p>}
      {!isLoading && (!error || plans.length > 0) && (
        <div className="admin-record-list">
          {filteredPlans.length ? filteredPlans.map((plan) => (
            <article className="admin-record" key={plan.id}>
              <div className="admin-record-main">
                <strong>{plan.provider.name} · {plan.name} · ₹{plan.price}</strong>
                <span>
                  {plan.validityDays} days · {plan.dataPerDay}
                  {plan.totalData ? ` (${plan.totalData} total)` : ""}
                  {" · "}{plan.calls} · {plan.sms ?? "No SMS benefit"}
                  {plan.benefits.length ? ` · ${plan.benefits.join(", ")}` : ""}
                  {plan.isFeatured ? " · Featured" : ""}
                </span>
              </div>
              <span className={`admin-status${plan.isActive ? " is-published" : ""}`}>
                {plan.isActive ? "Active" : "Inactive"}
              </span>
              <div className="admin-record-actions">
                <button
                  disabled={busyPlanId === plan.id}
                  onClick={() => editPlan(plan)}
                  type="button"
                >
                  Edit
                </button>
                <button
                  disabled={busyPlanId === plan.id}
                  onClick={() => void toggleActive(plan)}
                  type="button"
                >
                  {plan.isActive ? "Deactivate" : "Activate"}
                </button>
                <button
                  className="is-danger"
                  disabled={busyPlanId === plan.id}
                  onClick={() => void deletePlan(plan)}
                  type="button"
                >
                  Delete
                </button>
              </div>
            </article>
          )) : (
            <p className="empty-search">
              {plans.length ? "No plans match these filters." : "No recharge plans are stored in the database yet."}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
