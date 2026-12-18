"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { requestAdminApi } from "@/components/admin-api";

type ProviderRecord = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  description: string | null;
  isActive: boolean;
  _count: { plans: number };
};

type ProviderDraft = {
  name: string;
  slug: string;
  logoUrl: string;
  description: string;
  isActive: boolean;
};

const blankDraft: ProviderDraft = {
  name: "",
  slug: "",
  logoUrl: "",
  description: "",
  isActive: true,
};

function isProvider(value: unknown): value is ProviderRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  const count = record._count;
  return (
    typeof record.id === "string" &&
    typeof record.name === "string" &&
    typeof record.slug === "string" &&
    (typeof record.logoUrl === "string" || record.logoUrl === null) &&
    (typeof record.description === "string" || record.description === null) &&
    typeof record.isActive === "boolean" &&
    typeof count === "object" &&
    count !== null &&
    "plans" in count &&
    typeof count.plans === "number"
  );
}

function isProviderList(value: unknown): value is ProviderRecord[] {
  return Array.isArray(value) && value.every(isProvider);
}

function createSlug(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export default function AdminProviderManager({
  onCountsChange,
}: {
  onCountsChange: (total: number, active: number) => void;
}) {
  const [providers, setProviders] = useState<ProviderRecord[]>([]);
  const [draft, setDraft] = useState<ProviderDraft>(blankDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProviders = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    try {
      const result = await requestAdminApi<ProviderRecord[]>("/api/admin/providers", {
        isResponse: isProviderList,
      });
      setProviders(result);
      onCountsChange(result.length, result.filter((provider) => provider.isActive).length);
      setError("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to load providers.");
    } finally {
      setIsLoading(false);
    }
  }, [onCountsChange]);

  useEffect(() => {
    const controller = new AbortController();
    requestAdminApi<ProviderRecord[]>("/api/admin/providers", {
      signal: controller.signal,
      isResponse: isProviderList,
    })
      .then((result) => {
        if (controller.signal.aborted) return;
        setProviders(result);
        onCountsChange(result.length, result.filter((provider) => provider.isActive).length);
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(requestError instanceof Error ? requestError.message : "Unable to load providers.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [onCountsChange]);

  function resetForm() {
    setDraft(blankDraft);
    setEditingId(null);
    setError("");
    setSuccess("");
  }

  function editProvider(provider: ProviderRecord) {
    setEditingId(provider.id);
    setDraft({
      name: provider.name,
      slug: provider.slug,
      logoUrl: provider.logoUrl ?? "",
      description: provider.description ?? "",
      isActive: provider.isActive,
    });
    setError("");
    setSuccess("");
  }

  async function saveProvider(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const payload = {
      name: draft.name.trim(),
      slug: draft.slug.trim(),
      logoUrl: draft.logoUrl.trim() || null,
      description: draft.description.trim() || null,
      isActive: draft.isActive,
    };
    if (payload.name.length < 2 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(payload.slug)) {
      setError("Enter a provider name and a valid lowercase slug.");
      return;
    }

    setIsSaving(true);
    try {
      await requestAdminApi<ProviderRecord>(
        editingId ? `/api/admin/providers/${encodeURIComponent(editingId)}` : "/api/admin/providers",
        {
          method: editingId ? "PATCH" : "POST",
          body: payload,
          isResponse: isProvider,
        },
      );
      resetForm();
      setSuccess(editingId ? "Provider updated." : "Provider added.");
      await loadProviders(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to save provider.");
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleActive(provider: ProviderRecord) {
    setBusyId(provider.id);
    setError("");
    setSuccess("");
    try {
      await requestAdminApi<ProviderRecord>(`/api/admin/providers/${encodeURIComponent(provider.id)}`, {
        method: "PATCH",
        body: { isActive: !provider.isActive },
        isResponse: isProvider,
      });
      setSuccess(provider.isActive ? "Provider deactivated." : "Provider activated.");
      await loadProviders(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to update provider.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteProvider(provider: ProviderRecord) {
    if (provider._count.plans > 0) {
      setError("This provider has recharge plans. Move or remove those plans before deleting it.");
      return;
    }
    if (!window.confirm(`Delete provider "${provider.name}"?`)) return;

    setBusyId(provider.id);
    setError("");
    setSuccess("");
    try {
      await requestAdminApi<{ id: string }>(`/api/admin/providers/${encodeURIComponent(provider.id)}`, {
        method: "DELETE",
      });
      if (editingId === provider.id) resetForm();
      setSuccess("Provider deleted.");
      await loadProviders(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to delete provider.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="admin-manager">
      <div className="admin-manager-heading">
        <div><p className="eyebrow">Network directory</p><h2>Manage providers</h2></div>
        <span>{providers.length} total · {providers.filter((provider) => provider.isActive).length} active</span>
      </div>
      <form className="admin-form" onSubmit={saveProvider}>
        <h3>{editingId ? "Edit provider" : "Add a provider"}</h3>
        <div className="admin-form-grid">
          <label className="form-field"><span>Provider name</span><input maxLength={80} onChange={(event) => {
            const name = event.target.value;
            setDraft((current) => ({ ...current, name, ...(editingId ? {} : { slug: createSlug(name) }) }));
          }} required value={draft.name} /></label>
          <label className="form-field"><span>Slug</span><input maxLength={80} onChange={(event) => setDraft({ ...draft, slug: event.target.value })} pattern="[a-z0-9]+(-[a-z0-9]+)*" required value={draft.slug} /></label>
          <label className="form-field"><span>Logo URL (optional)</span><input maxLength={2048} onChange={(event) => setDraft({ ...draft, logoUrl: event.target.value })} value={draft.logoUrl} /></label>
          <label className="form-field"><span>Description (optional)</span><input maxLength={500} onChange={(event) => setDraft({ ...draft, description: event.target.value })} value={draft.description} /></label>
          <label className="form-field"><span>Status</span><select onChange={(event) => setDraft({ ...draft, isActive: event.target.value === "true" })} value={String(draft.isActive)}><option value="true">Active</option><option value="false">Inactive</option></select></label>
        </div>
        {error && <p className="form-message form-message-error" role="alert">{error}</p>}
        {success && <p className="form-message form-message-success" role="status">{success}</p>}
        <div className="admin-form-actions">
          <button className="button button-primary" disabled={isSaving} type="submit">{isSaving ? "Saving..." : editingId ? "Save provider" : "Add provider"}</button>
          {editingId && <button className="button button-outline" onClick={resetForm} type="button">Cancel edit</button>}
        </div>
        <p className="admin-form-note">Deactivated providers and their plans are hidden from the public catalog.</p>
      </form>
      {isLoading ? (
        <p className="catalog-loading" role="status">Loading providers...</p>
      ) : providers.length ? (
        <div className="admin-record-list">
          {providers.map((provider) => (
            <article className="admin-record" key={provider.id}>
              <span className={`provider-logo provider-${provider.slug}`} aria-hidden="true">{provider.name.slice(0, 2)}</span>
              <div className="admin-record-main"><strong>{provider.name} <span>· {provider.slug}</span></strong><span>{provider.description ?? "No description"} · {provider._count.plans} plan(s)</span></div>
              <span className={`admin-status${provider.isActive ? " is-published" : ""}`}>{provider.isActive ? "Active" : "Inactive"}</span>
              <div className="admin-record-actions">
                <button disabled={busyId === provider.id} onClick={() => void toggleActive(provider)} type="button">{provider.isActive ? "Deactivate" : "Activate"}</button>
                <button disabled={busyId === provider.id} onClick={() => editProvider(provider)} type="button">Edit</button>
                <button className="is-danger" disabled={busyId === provider.id || provider._count.plans > 0} onClick={() => void deleteProvider(provider)} title={provider._count.plans > 0 ? "Provider has plans; deletion is blocked." : undefined} type="button">Delete</button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="empty-search">No providers in the database yet.</p>
      )}
    </section>
  );
}
