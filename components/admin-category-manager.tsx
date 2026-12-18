"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { requestAdminApi } from "@/components/admin-api";

type GenreRecord = {
  id: string;
  name: string;
  slug: string;
  _count: { movies: number; series: number };
};

function isGenre(value: unknown): value is GenreRecord {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  const counts = record._count;
  return (
    typeof record.id === "string" &&
    typeof record.name === "string" &&
    typeof record.slug === "string" &&
    typeof counts === "object" &&
    counts !== null &&
    "movies" in counts &&
    typeof counts.movies === "number" &&
    "series" in counts &&
    typeof counts.series === "number"
  );
}

function isGenreList(value: unknown): value is GenreRecord[] {
  return Array.isArray(value) && value.every(isGenre);
}

function createSlug(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export default function AdminCategoryManager({
  onCountChange,
}: {
  onCountChange: (count: number) => void;
}) {
  const [genres, setGenres] = useState<GenreRecord[]>([]);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadGenres = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    try {
      const result = await requestAdminApi<GenreRecord[]>("/api/admin/genres", {
        isResponse: isGenreList,
      });
      setGenres(result);
      onCountChange(result.length);
      setError("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to load genres.");
    } finally {
      setIsLoading(false);
    }
  }, [onCountChange]);

  useEffect(() => {
    const controller = new AbortController();
    requestAdminApi<GenreRecord[]>("/api/admin/genres", {
      signal: controller.signal,
      isResponse: isGenreList,
    })
      .then((result) => {
        if (controller.signal.aborted) return;
        setGenres(result);
        onCountChange(result.length);
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(requestError instanceof Error ? requestError.message : "Unable to load genres.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [onCountChange]);

  function resetForm() {
    setName("");
    setSlug("");
    setEditingId(null);
    setError("");
    setSuccess("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const payload = { name: name.trim(), slug: slug.trim() };
    if (payload.name.length < 2 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(payload.slug)) {
      setError("Enter a genre name and a valid lowercase slug.");
      return;
    }

    setIsSaving(true);
    try {
      await requestAdminApi<GenreRecord>(
        editingId ? `/api/admin/genres/${encodeURIComponent(editingId)}` : "/api/admin/genres",
        {
          method: editingId ? "PATCH" : "POST",
          body: payload,
          isResponse: isGenre,
        },
      );
      resetForm();
      setSuccess(editingId ? "Genre updated." : "Genre added.");
      await loadGenres(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to save genre.");
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteGenre(genre: GenreRecord) {
    if (genre._count.movies > 0 || genre._count.series > 0) {
      setError("This genre is assigned to content. Remove its relationships before deleting it.");
      return;
    }
    if (!window.confirm(`Delete genre "${genre.name}"?`)) return;

    setBusyId(genre.id);
    setError("");
    setSuccess("");
    try {
      await requestAdminApi<{ id: string }>(`/api/admin/genres/${encodeURIComponent(genre.id)}`, {
        method: "DELETE",
      });
      if (editingId === genre.id) resetForm();
      setSuccess("Genre deleted.");
      await loadGenres(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to delete genre.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="admin-manager">
      <div className="admin-manager-heading">
        <div><p className="eyebrow">Catalog taxonomy</p><h2>Manage genres</h2></div>
        <span>{genres.length} total</span>
      </div>
      <form className="admin-form" onSubmit={submit}>
        <h3>{editingId ? "Edit genre" : "Add a genre"}</h3>
        <div className="admin-form-grid">
          <label className="form-field"><span>Genre name</span><input maxLength={80} onChange={(event) => {
            setName(event.target.value);
            setSlug(createSlug(event.target.value));
          }} required value={name} /></label>
          <label className="form-field"><span>Slug</span><input maxLength={80} onChange={(event) => setSlug(event.target.value)} pattern="[a-z0-9]+(-[a-z0-9]+)*" required value={slug} /></label>
        </div>
        {error && <p className="form-message form-message-error" role="alert">{error}</p>}
        {success && <p className="form-message form-message-success" role="status">{success}</p>}
        <div className="admin-form-actions">
          <button className="button button-primary" disabled={isSaving} type="submit">{isSaving ? "Saving..." : editingId ? "Save genre" : "Add genre"}</button>
          {editingId && <button className="button button-outline" onClick={resetForm} type="button">Cancel edit</button>}
        </div>
        <p className="admin-form-note">Genres used by movies or series cannot be deleted until their relationships are removed.</p>
      </form>
      {isLoading ? (
        <p className="catalog-loading" role="status">Loading genres...</p>
      ) : genres.length ? (
        <ul className="admin-category-list">
          {genres.map((genre) => {
            const assignedCount = genre._count.movies + genre._count.series;
            return (
              <li key={genre.id}>
                <span className="admin-record-main"><strong>{genre.name}</strong><span>/{genre.slug} · {genre._count.movies} movie(s), {genre._count.series} series</span></span>
                <div className="admin-record-actions">
                  <button disabled={busyId === genre.id} onClick={() => {
                    setEditingId(genre.id);
                    setName(genre.name);
                    setSlug(genre.slug);
                    setError("");
                    setSuccess("");
                  }} type="button">Edit</button>
                  <button className="is-danger" disabled={busyId === genre.id || assignedCount > 0} onClick={() => void deleteGenre(genre)} title={assignedCount > 0 ? "Genre is assigned to content." : undefined} type="button">Delete</button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="empty-search">No genres in the database yet.</p>
      )}
    </section>
  );
}
