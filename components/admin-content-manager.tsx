"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { requestAdminApi } from "@/components/admin-api";

type GenreRecord = { id: string; name: string; slug: string };
type SharedContent = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  releaseYear: number | null;
  rating: number | null;
  contentRating: string | null;
  status: "DRAFT" | "PUBLISHED";
  genres: GenreRecord[];
};
type MovieRecord = SharedContent & {
  durationMinutes: number | null;
  videoUrl: string | null;
};
type SeriesRecord = SharedContent & { seasonsCount: number };
type ContentType = "Movie" | "Series";

type ContentDraft = {
  title: string;
  slug: string;
  description: string;
  posterUrl: string;
  backdropUrl: string;
  releaseYear: string;
  rating: string;
  contentRating: string;
  status: "DRAFT" | "PUBLISHED";
  genreIds: string[];
  durationMinutes: string;
  videoUrl: string;
  seasonsCount: string;
};

const blankDraft: ContentDraft = {
  title: "",
  slug: "",
  description: "",
  posterUrl: "",
  backdropUrl: "",
  releaseYear: "",
  rating: "",
  contentRating: "",
  status: "DRAFT",
  genreIds: [],
  durationMinutes: "",
  videoUrl: "",
  seasonsCount: "1",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isGenre(value: unknown): value is GenreRecord {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.slug === "string"
  );
}

function isSharedContent(value: unknown): value is SharedContent {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.slug === "string" &&
    (typeof value.description === "string" || value.description === null) &&
    (typeof value.posterUrl === "string" || value.posterUrl === null) &&
    (typeof value.backdropUrl === "string" || value.backdropUrl === null) &&
    (typeof value.releaseYear === "number" || value.releaseYear === null) &&
    (typeof value.rating === "number" || value.rating === null) &&
    (typeof value.contentRating === "string" || value.contentRating === null) &&
    (value.status === "DRAFT" || value.status === "PUBLISHED") &&
    Array.isArray(value.genres) &&
    value.genres.every(isGenre)
  );
}

function isMovie(value: unknown): value is MovieRecord {
  if (!isRecord(value)) return false;
  const durationMinutes = value.durationMinutes;
  const videoUrl = value.videoUrl;
  return (
    isSharedContent(value) &&
    (typeof durationMinutes === "number" || durationMinutes === null) &&
    (typeof videoUrl === "string" || videoUrl === null)
  );
}

function isSeries(value: unknown): value is SeriesRecord {
  if (!isRecord(value)) return false;
  const seasonsCount = value.seasonsCount;
  return isSharedContent(value) && typeof seasonsCount === "number";
}

function isRecordList<T>(
  value: unknown,
  isItem: (item: unknown) => item is T,
): value is T[] {
  return Array.isArray(value) && value.every(isItem);
}

function createSlug(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function optionalInteger(value: string, label: string, minimum: number) {
  if (!value.trim()) return { value: null as number | null };
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < minimum) {
    return { error: `${label} must be a whole number of at least ${minimum}.` } as const;
  }
  return { value: parsed } as const;
}

export default function AdminContentManager({
  type,
  onCountsChange,
}: {
  type: ContentType;
  onCountsChange: (total: number, published: number) => void;
}) {
  const [records, setRecords] = useState<Array<MovieRecord | SeriesRecord>>([]);
  const [genres, setGenres] = useState<GenreRecord[]>([]);
  const [draft, setDraft] = useState<ContentDraft>(blankDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const endpoint = type === "Movie" ? "/api/admin/movies" : "/api/admin/series";
  const isItem = useCallback(
    (value: unknown): value is MovieRecord | SeriesRecord =>
      type === "Movie" ? isMovie(value) : isSeries(value),
    [type],
  );
  const resourceName = type === "Movie" ? "movie" : "series";

  const loadContent = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    try {
      const [nextRecords, nextGenres] = await Promise.all([
        requestAdminApi<Array<MovieRecord | SeriesRecord>>(endpoint, {
          isResponse: (value): value is Array<MovieRecord | SeriesRecord> =>
            isRecordList<MovieRecord | SeriesRecord>(value, isItem),
        }),
        requestAdminApi<GenreRecord[]>("/api/admin/genres", {
          isResponse: (value): value is GenreRecord[] => isRecordList(value, isGenre),
        }),
      ]);
      setRecords(nextRecords);
      setGenres(nextGenres);
      onCountsChange(
        nextRecords.length,
        nextRecords.filter((item) => item.status === "PUBLISHED").length,
      );
      setError("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : `Unable to load ${resourceName}s.`);
    } finally {
      setIsLoading(false);
    }
  }, [endpoint, isItem, onCountsChange, resourceName]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      requestAdminApi<Array<MovieRecord | SeriesRecord>>(endpoint, {
        signal: controller.signal,
        isResponse: (value): value is Array<MovieRecord | SeriesRecord> =>
          isRecordList<MovieRecord | SeriesRecord>(value, isItem),
      }),
      requestAdminApi<GenreRecord[]>("/api/admin/genres", {
        signal: controller.signal,
        isResponse: (value): value is GenreRecord[] => isRecordList(value, isGenre),
      }),
    ])
      .then(([nextRecords, nextGenres]) => {
        if (controller.signal.aborted) return;
        setRecords(nextRecords);
        setGenres(nextGenres);
        onCountsChange(
          nextRecords.length,
          nextRecords.filter((item) => item.status === "PUBLISHED").length,
        );
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(requestError instanceof Error ? requestError.message : `Unable to load ${resourceName}s.`);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [endpoint, isItem, onCountsChange, resourceName]);

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    return records.filter((record) =>
      !query ||
      record.title.toLowerCase().includes(query) ||
      record.slug.toLowerCase().includes(query),
    );
  }, [records, search]);

  function resetForm() {
    setDraft(blankDraft);
    setEditingId(null);
    setError("");
    setSuccess("");
  }

  function editRecord(record: MovieRecord | SeriesRecord) {
    setEditingId(record.id);
    setDraft({
      title: record.title,
      slug: record.slug,
      description: record.description ?? "",
      posterUrl: record.posterUrl ?? "",
      backdropUrl: record.backdropUrl ?? "",
      releaseYear: record.releaseYear?.toString() ?? "",
      rating: record.rating?.toString() ?? "",
      contentRating: record.contentRating ?? "",
      status: record.status,
      genreIds: record.genres.map((genre) => genre.id),
      durationMinutes: isMovie(record)
        ? record.durationMinutes?.toString() ?? ""
        : "",
      videoUrl: isMovie(record)
        ? record.videoUrl ?? ""
        : "",
      seasonsCount: isSeries(record)
        ? String(record.seasonsCount)
        : "1",
    });
    setError("");
    setSuccess("");
  }

  async function saveRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const releaseYear = optionalInteger(draft.releaseYear, "Release year", 1800);
    if (releaseYear.error) {
      setError(releaseYear.error);
      return;
    }
    let rating: number | null = null;
    if (draft.rating.trim()) {
      rating = Number(draft.rating);
      if (!Number.isFinite(rating) || rating < 0 || rating > 10) {
        setError("Rating must be a number from 0 to 10.");
        return;
      }
    }

    const commonPayload = {
      title: draft.title.trim(),
      slug: draft.slug.trim(),
      description: draft.description.trim() || null,
      posterUrl: draft.posterUrl.trim() || null,
      backdropUrl: draft.backdropUrl.trim() || null,
      releaseYear: releaseYear.value,
      rating,
      contentRating: draft.contentRating.trim() || null,
      status: draft.status,
      genreIds: draft.genreIds,
    };
    if (commonPayload.title.length < 2 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(commonPayload.slug)) {
      setError("Enter a title and a valid lowercase slug.");
      return;
    }

    let payload: Record<string, unknown> = commonPayload;
    if (type === "Movie") {
      const duration = optionalInteger(draft.durationMinutes, "Duration", 1);
      if (duration.error) {
        setError(duration.error);
        return;
      }
      payload = {
        ...commonPayload,
        durationMinutes: duration.value,
        videoUrl: draft.videoUrl.trim() || null,
      };
    } else {
      const seasonsCount = optionalInteger(draft.seasonsCount, "Season count", 1);
      if (seasonsCount.error || seasonsCount.value === null) {
        setError("Season count must be a whole number of at least 1.");
        return;
      }
      payload = { ...commonPayload, seasonsCount: seasonsCount.value };
    }

    setIsSaving(true);
    try {
      await requestAdminApi<MovieRecord | SeriesRecord>(
        editingId ? `${endpoint}/${encodeURIComponent(editingId)}` : endpoint,
        {
          method: editingId ? "PATCH" : "POST",
          body: payload,
          isResponse: isItem,
        },
      );
      resetForm();
      setSuccess(editingId ? `${type} updated.` : `${type} added.`);
      await loadContent(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : `Unable to save ${resourceName}.`);
    } finally {
      setIsSaving(false);
    }
  }

  async function togglePublished(record: MovieRecord | SeriesRecord) {
    setBusyId(record.id);
    setError("");
    setSuccess("");
    try {
      await requestAdminApi<MovieRecord | SeriesRecord>(
        `${endpoint}/${encodeURIComponent(record.id)}`,
        {
          method: "PATCH",
          body: { status: record.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED" },
          isResponse: isItem,
        },
      );
      setSuccess(record.status === "PUBLISHED" ? `${type} unpublished.` : `${type} published.`);
      await loadContent(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : `Unable to update ${resourceName}.`);
    } finally {
      setBusyId(null);
    }
  }

  async function deleteRecord(record: MovieRecord | SeriesRecord) {
    if (!window.confirm(`Delete "${record.title}"? This cannot be undone.`)) return;
    setBusyId(record.id);
    setError("");
    setSuccess("");
    try {
      await requestAdminApi<{ id: string }>(`${endpoint}/${encodeURIComponent(record.id)}`, {
        method: "DELETE",
      });
      if (editingId === record.id) resetForm();
      setSuccess(`${type} deleted.`);
      await loadContent(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : `Unable to delete ${resourceName}.`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="admin-manager">
      <div className="admin-manager-heading">
        <div><p className="eyebrow">Entertainment library</p><h2>Manage {type === "Movie" ? "movies" : "web series"}</h2></div>
        <div><span>{records.length} total · {records.filter((item) => item.status === "PUBLISHED").length} published</span><button className="button button-outline" disabled={isLoading} onClick={() => void loadContent()} type="button">Refresh</button></div>
      </div>
      <form className="admin-form" onSubmit={saveRecord}>
        <h3>{editingId ? `Edit ${resourceName}` : `Add a ${resourceName}`}</h3>
        <div className="admin-form-grid">
          <label className="form-field"><span>Title</span><input maxLength={160} onChange={(event) => {
            const title = event.target.value;
            setDraft((current) => ({ ...current, title, ...(editingId ? {} : { slug: createSlug(title) }) }));
          }} required value={draft.title} /></label>
          <label className="form-field"><span>Slug</span><input maxLength={160} onChange={(event) => setDraft({ ...draft, slug: event.target.value })} pattern="[a-z0-9]+(-[a-z0-9]+)*" required value={draft.slug} /></label>
          <label className="form-field"><span>Release year (optional)</span><input max="9999" min="1800" onChange={(event) => setDraft({ ...draft, releaseYear: event.target.value })} type="number" value={draft.releaseYear} /></label>
          <label className="form-field"><span>Rating (0–10, optional)</span><input max="10" min="0" onChange={(event) => setDraft({ ...draft, rating: event.target.value })} step="0.1" type="number" value={draft.rating} /></label>
          <label className="form-field"><span>Content rating (optional)</span><input maxLength={40} onChange={(event) => setDraft({ ...draft, contentRating: event.target.value })} value={draft.contentRating} /></label>
          <label className="form-field"><span>Publication status</span><select onChange={(event) => setDraft({ ...draft, status: event.target.value === "PUBLISHED" ? "PUBLISHED" : "DRAFT" })} value={draft.status}><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option></select></label>
          <label className="form-field"><span>Genres</span><select multiple onChange={(event) => setDraft({ ...draft, genreIds: Array.from(event.currentTarget.selectedOptions, (option) => option.value) })} size={Math.min(Math.max(genres.length, 3), 6)} value={draft.genreIds}>{genres.map((genre) => <option key={genre.id} value={genre.id}>{genre.name}</option>)}</select></label>
          <label className="form-field"><span>Poster URL (optional)</span><input maxLength={2048} onChange={(event) => setDraft({ ...draft, posterUrl: event.target.value })} value={draft.posterUrl} /></label>
          <label className="form-field"><span>Backdrop URL (optional)</span><input maxLength={2048} onChange={(event) => setDraft({ ...draft, backdropUrl: event.target.value })} value={draft.backdropUrl} /></label>
          {type === "Movie" ? (
            <>
              <label className="form-field"><span>Duration in minutes (optional)</span><input min="1" onChange={(event) => setDraft({ ...draft, durationMinutes: event.target.value })} type="number" value={draft.durationMinutes} /></label>
              <label className="form-field"><span>Authorized video URL (optional)</span><input maxLength={2048} onChange={(event) => setDraft({ ...draft, videoUrl: event.target.value })} value={draft.videoUrl} /></label>
            </>
          ) : (
            <label className="form-field"><span>Season count</span><input min="1" onChange={(event) => setDraft({ ...draft, seasonsCount: event.target.value })} required type="number" value={draft.seasonsCount} /></label>
          )}
          <label className="form-field form-field-wide"><span>Description (optional)</span><textarea maxLength={5000} onChange={(event) => setDraft({ ...draft, description: event.target.value })} rows={3} value={draft.description} /></label>
        </div>
        {error && <p className="form-message form-message-error" role="alert">{error}</p>}
        {success && <p className="form-message form-message-success" role="status">{success}</p>}
        <div className="admin-form-actions">
          <button className="button button-primary" disabled={isSaving} type="submit">{isSaving ? "Saving..." : editingId ? `Save ${resourceName}` : `Add ${resourceName}`}</button>
          {editingId && <button className="button button-outline" onClick={resetForm} type="button">Cancel edit</button>}
        </div>
        {type === "Movie" && <p className="admin-form-note">Playback accepts only HTTPS media URLs on the configured allowlist with a supported video file extension.</p>}
      </form>

      <label className="form-field admin-content-search"><span>Search {type === "Movie" ? "movies" : "series"}</span><input maxLength={100} onChange={(event) => setSearch(event.target.value)} type="search" value={search} /></label>
      {isLoading ? (
        <p className="catalog-loading" role="status">Loading {type.toLowerCase()} records...</p>
      ) : filteredRecords.length ? (
        <div className="admin-record-list">
          {filteredRecords.map((record) => (
            <article className="admin-record" key={record.id}>
              <div className="admin-record-main"><strong>{record.title} <span>· {record.slug}</span></strong><span>{record.releaseYear ?? "Year not set"} · {record.genres.map((genre) => genre.name).join(" · ") || "No genres"}{type === "Movie" && "durationMinutes" in record ? ` · ${record.durationMinutes ?? "Duration not set"} min` : type === "Series" && "seasonsCount" in record ? ` · ${record.seasonsCount} season(s)` : ""}</span><span>{record.description ?? "No description"}</span></div>
              <span className={`admin-status${record.status === "PUBLISHED" ? " is-published" : ""}`}>{record.status === "PUBLISHED" ? "Published" : "Draft"}</span>
              <div className="admin-record-actions">
                <button disabled={busyId === record.id} onClick={() => void togglePublished(record)} type="button">{record.status === "PUBLISHED" ? "Unpublish" : "Publish"}</button>
                <button disabled={busyId === record.id} onClick={() => editRecord(record)} type="button">Edit</button>
                <button className="is-danger" disabled={busyId === record.id} onClick={() => void deleteRecord(record)} type="button">Delete</button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="empty-search">{records.length ? `No ${resourceName}s match this search.` : `No ${resourceName}s in the database yet.`}</p>
      )}
    </section>
  );
}
