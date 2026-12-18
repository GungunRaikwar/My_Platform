"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { requestAdminApi } from "@/components/admin-api";

type SeriesOption = {
  id: string;
  title: string;
  slug: string;
  status: "DRAFT" | "PUBLISHED";
};

type EpisodeRecord = {
  id: string;
  seriesId: string;
  title: string;
  description: string | null;
  seasonNumber: number;
  episodeNumber: number;
  durationMinutes: number | null;
  videoUrl: string | null;
  status: "DRAFT" | "PUBLISHED";
  series: SeriesOption;
};

type EpisodeDraft = {
  seriesId: string;
  title: string;
  description: string;
  seasonNumber: string;
  episodeNumber: string;
  durationMinutes: string;
  videoUrl: string;
  status: "DRAFT" | "PUBLISHED";
};

const blankDraft: EpisodeDraft = {
  seriesId: "",
  title: "",
  description: "",
  seasonNumber: "1",
  episodeNumber: "1",
  durationMinutes: "",
  videoUrl: "",
  status: "DRAFT",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSeriesOption(value: unknown): value is SeriesOption {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.slug === "string" &&
    (value.status === "DRAFT" || value.status === "PUBLISHED")
  );
}

function isEpisode(value: unknown): value is EpisodeRecord {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.seriesId === "string" &&
    typeof value.title === "string" &&
    (typeof value.description === "string" || value.description === null) &&
    typeof value.seasonNumber === "number" &&
    typeof value.episodeNumber === "number" &&
    (typeof value.durationMinutes === "number" || value.durationMinutes === null) &&
    (typeof value.videoUrl === "string" || value.videoUrl === null) &&
    (value.status === "DRAFT" || value.status === "PUBLISHED") &&
    isSeriesOption(value.series)
  );
}

function isEpisodeList(value: unknown): value is EpisodeRecord[] {
  return Array.isArray(value) && value.every(isEpisode);
}

function isSeriesList(value: unknown): value is SeriesOption[] {
  return Array.isArray(value) && value.every(isSeriesOption);
}

function parsePositiveInteger(value: string, label: string, optional = false) {
  if (optional && !value.trim()) return { value: null as number | null };
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return { error: `${label} must be a positive whole number.` } as const;
  }
  return { value: parsed } as const;
}

export default function AdminEpisodeManager({
  onCountChange,
}: {
  onCountChange: (total: number, published: number) => void;
}) {
  const [episodes, setEpisodes] = useState<EpisodeRecord[]>([]);
  const [series, setSeries] = useState<SeriesOption[]>([]);
  const [draft, setDraft] = useState<EpisodeDraft>(blankDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadEpisodes = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    try {
      const [nextEpisodes, nextSeries] = await Promise.all([
        requestAdminApi<EpisodeRecord[]>("/api/admin/episodes", { isResponse: isEpisodeList }),
        requestAdminApi<SeriesOption[]>("/api/admin/series", { isResponse: isSeriesList }),
      ]);
      setEpisodes(nextEpisodes);
      setSeries(nextSeries);
      onCountChange(
        nextEpisodes.length,
        nextEpisodes.filter((episode) => episode.status === "PUBLISHED").length,
      );
      setError("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to load episodes.");
    } finally {
      setIsLoading(false);
    }
  }, [onCountChange]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      requestAdminApi<EpisodeRecord[]>("/api/admin/episodes", {
        signal: controller.signal,
        isResponse: isEpisodeList,
      }),
      requestAdminApi<SeriesOption[]>("/api/admin/series", {
        signal: controller.signal,
        isResponse: isSeriesList,
      }),
    ])
      .then(([nextEpisodes, nextSeries]) => {
        if (controller.signal.aborted) return;
        setEpisodes(nextEpisodes);
        setSeries(nextSeries);
        onCountChange(
          nextEpisodes.length,
          nextEpisodes.filter((episode) => episode.status === "PUBLISHED").length,
        );
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) {
          setError(requestError instanceof Error ? requestError.message : "Unable to load episodes.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [onCountChange]);

  function resetForm() {
    setDraft({ ...blankDraft, seriesId: series[0]?.id ?? "" });
    setEditingId(null);
    setError("");
    setSuccess("");
  }

  function editEpisode(episode: EpisodeRecord) {
    setEditingId(episode.id);
    setDraft({
      seriesId: episode.seriesId,
      title: episode.title,
      description: episode.description ?? "",
      seasonNumber: String(episode.seasonNumber),
      episodeNumber: String(episode.episodeNumber),
      durationMinutes: episode.durationMinutes?.toString() ?? "",
      videoUrl: episode.videoUrl ?? "",
      status: episode.status,
    });
    setError("");
    setSuccess("");
  }

  async function saveEpisode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const seasonNumber = parsePositiveInteger(draft.seasonNumber, "Season number");
    const episodeNumber = parsePositiveInteger(draft.episodeNumber, "Episode number");
    const durationMinutes = parsePositiveInteger(draft.durationMinutes, "Duration", true);
    if (seasonNumber.error) {
      setError(seasonNumber.error);
      return;
    }
    if (episodeNumber.error) {
      setError(episodeNumber.error);
      return;
    }
    if (durationMinutes.error) {
      setError(durationMinutes.error);
      return;
    }
    if (!draft.seriesId || draft.title.trim().length < 1) {
      setError("Choose a series and enter an episode title.");
      return;
    }

    const payload = {
      seriesId: draft.seriesId,
      title: draft.title.trim(),
      description: draft.description.trim() || null,
      seasonNumber: seasonNumber.value,
      episodeNumber: episodeNumber.value,
      durationMinutes: durationMinutes.value,
      videoUrl: draft.videoUrl.trim() || null,
      status: draft.status,
    };

    setIsSaving(true);
    try {
      await requestAdminApi<EpisodeRecord>(
        editingId ? `/api/admin/episodes/${encodeURIComponent(editingId)}` : "/api/admin/episodes",
        {
          method: editingId ? "PATCH" : "POST",
          body: payload,
          isResponse: isEpisode,
        },
      );
      resetForm();
      setSuccess(editingId ? "Episode updated." : "Episode added.");
      await loadEpisodes(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to save episode.");
    } finally {
      setIsSaving(false);
    }
  }

  async function togglePublished(episode: EpisodeRecord) {
    setBusyId(episode.id);
    setError("");
    setSuccess("");
    try {
      await requestAdminApi<EpisodeRecord>(`/api/admin/episodes/${encodeURIComponent(episode.id)}`, {
        method: "PATCH",
        body: { status: episode.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED" },
        isResponse: isEpisode,
      });
      setSuccess(episode.status === "PUBLISHED" ? "Episode unpublished." : "Episode published.");
      await loadEpisodes(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to update episode.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteEpisode(episode: EpisodeRecord) {
    if (!window.confirm(`Delete "${episode.title}" from ${episode.series.title}?`)) return;
    setBusyId(episode.id);
    setError("");
    setSuccess("");
    try {
      await requestAdminApi<{ id: string }>(`/api/admin/episodes/${encodeURIComponent(episode.id)}`, {
        method: "DELETE",
      });
      if (editingId === episode.id) resetForm();
      setSuccess("Episode deleted.");
      await loadEpisodes(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to delete episode.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="admin-manager">
      <div className="admin-manager-heading">
        <div><p className="eyebrow">Series library</p><h2>Manage episodes</h2></div>
        <div><span>{episodes.length} total · {episodes.filter((episode) => episode.status === "PUBLISHED").length} published</span><button className="button button-outline" disabled={isLoading} onClick={() => void loadEpisodes()} type="button">Refresh</button></div>
      </div>
      <form className="admin-form" onSubmit={saveEpisode}>
        <h3>{editingId ? "Edit episode" : "Add an episode"}</h3>
        <div className="admin-form-grid">
          <label className="form-field"><span>Series</span><select onChange={(event) => setDraft({ ...draft, seriesId: event.target.value })} required value={draft.seriesId}><option value="">Choose series</option>{series.map((item) => <option key={item.id} value={item.id}>{item.title}{item.status === "DRAFT" ? " (draft)" : ""}</option>)}</select></label>
          <label className="form-field"><span>Episode title</span><input maxLength={160} onChange={(event) => setDraft({ ...draft, title: event.target.value })} required value={draft.title} /></label>
          <label className="form-field"><span>Season number</span><input min="1" onChange={(event) => setDraft({ ...draft, seasonNumber: event.target.value })} required type="number" value={draft.seasonNumber} /></label>
          <label className="form-field"><span>Episode number</span><input min="1" onChange={(event) => setDraft({ ...draft, episodeNumber: event.target.value })} required type="number" value={draft.episodeNumber} /></label>
          <label className="form-field"><span>Duration in minutes (optional)</span><input min="1" onChange={(event) => setDraft({ ...draft, durationMinutes: event.target.value })} type="number" value={draft.durationMinutes} /></label>
          <label className="form-field"><span>Publication status</span><select onChange={(event) => setDraft({ ...draft, status: event.target.value === "PUBLISHED" ? "PUBLISHED" : "DRAFT" })} value={draft.status}><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option></select></label>
          <label className="form-field form-field-wide"><span>Authorized video URL (optional)</span><input maxLength={2048} onChange={(event) => setDraft({ ...draft, videoUrl: event.target.value })} value={draft.videoUrl} /></label>
          <label className="form-field form-field-wide"><span>Description (optional)</span><textarea maxLength={5000} onChange={(event) => setDraft({ ...draft, description: event.target.value })} rows={3} value={draft.description} /></label>
        </div>
        {error && <p className="form-message form-message-error" role="alert">{error}</p>}
        {success && <p className="form-message form-message-success" role="status">{success}</p>}
        <div className="admin-form-actions">
          <button className="button button-primary" disabled={isSaving || series.length === 0} type="submit">{isSaving ? "Saving..." : editingId ? "Save episode" : "Add episode"}</button>
          {editingId && <button className="button button-outline" onClick={resetForm} type="button">Cancel edit</button>}
        </div>
        <p className="admin-form-note">Episode numbering is unique within each series and season. Published episodes appear only when their series is published.</p>
        {series.length === 0 && <p className="admin-form-note">Create a series before adding episodes.</p>}
      </form>

      {isLoading ? (
        <p className="catalog-loading" role="status">Loading episodes...</p>
      ) : episodes.length ? (
        <div className="admin-record-list">
          {episodes.map((episode) => (
            <article className="admin-record" key={episode.id}>
              <span className="episode-number">S{episode.seasonNumber} · E{episode.episodeNumber}</span>
              <div className="admin-record-main"><strong>{episode.title} <span>· {episode.series.title}</span></strong><span>{episode.durationMinutes ?? "Duration not set"} min · {episode.series.status === "PUBLISHED" ? "Series published" : "Series draft"}</span><span>{episode.description ?? "No description"}</span></div>
              <span className={`admin-status${episode.status === "PUBLISHED" ? " is-published" : ""}`}>{episode.status === "PUBLISHED" ? "Published" : "Draft"}</span>
              <div className="admin-record-actions">
                <button disabled={busyId === episode.id} onClick={() => void togglePublished(episode)} type="button">{episode.status === "PUBLISHED" ? "Unpublish" : "Publish"}</button>
                <button disabled={busyId === episode.id} onClick={() => editEpisode(episode)} type="button">Edit</button>
                <button className="is-danger" disabled={busyId === episode.id} onClick={() => void deleteEpisode(episode)} type="button">Delete</button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="empty-search">No episodes in the database yet.</p>
      )}
    </section>
  );
}
