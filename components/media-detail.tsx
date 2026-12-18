"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  fetchMovie,
  fetchMovies,
  fetchSeries,
  fetchSeriesDetail,
  PublicApiError,
  type PublicEpisode,
  type PublicCatalogItem,
  type PublicMovie,
  type PublicSeriesDetail,
} from "@/components/ott-api";
import WatchlistButton from "@/components/watchlist-button";
import VideoPlayer from "@/components/video-player";
import MediaImage from "@/components/media-image";
import MediaShelf from "@/components/media-shelf";

type MediaKind = "movie" | "series";
type DetailItem =
  | (PublicMovie & { kind: "movie" })
  | (PublicSeriesDetail & { kind: "series" });

type DetailState =
  | { slug: string; kind: MediaKind; status: "loading" }
  | { slug: string; kind: MediaKind; status: "error"; message: string; notFound: boolean }
  | { slug: string; kind: MediaKind; status: "ready"; item: DetailItem };

function formatDuration(minutes: number | null) {
  if (minutes === null) {
    return null;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return [
    hours > 0 ? `${hours} hr${hours === 1 ? "" : "s"}` : "",
    remainingMinutes > 0 ? `${remainingMinutes} min` : "",
  ].filter(Boolean).join(" ");
}

function groupEpisodes(episodes: PublicEpisode[]) {
  const seasons = new Map<number, PublicEpisode[]>();
  for (const episode of episodes) {
    const season = seasons.get(episode.seasonNumber) ?? [];
    season.push(episode);
    seasons.set(episode.seasonNumber, season);
  }
  return [...seasons.entries()];
}

export default function MediaDetail({
  kind,
  slug,
}: {
  kind: MediaKind;
  slug: string;
}) {
  const [state, setState] = useState<DetailState>({
    slug: "",
    kind: "movie",
    status: "loading",
  });
  const [selectedEpisodeId, setSelectedEpisodeId] = useState("");
  const [selectedSeasonNumber, setSelectedSeasonNumber] = useState<number | null>(null);
  const [related, setRelated] = useState<{
    slug: string;
    kind: MediaKind;
    items: PublicCatalogItem[];
    unavailable?: boolean;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const request = kind === "movie"
      ? fetchMovie(slug, controller.signal).then((movie) => ({
          ...movie,
          kind: "movie" as const,
        }))
      : fetchSeriesDetail(slug, controller.signal).then((series) => ({
          ...series,
          kind: "series" as const,
        }));

    request
      .then((result) => {
        if (active) {
          setSelectedEpisodeId("");
          setSelectedSeasonNumber(null);
          setState({ slug, kind, status: "ready", item: result });
        }
      })
      .catch((requestError: unknown) => {
        if (
          active &&
          !(requestError instanceof Error && requestError.name === "AbortError")
        ) {
          setState({
            slug,
            kind,
            status: "error",
            notFound:
              requestError instanceof PublicApiError &&
              requestError.status === 404,
            message:
              requestError instanceof Error
                ? requestError.message
                : `Unable to load this ${kind}.`,
          });
        }
      })

    return () => {
      active = false;
      controller.abort();
    };
  }, [kind, slug]);

  useEffect(() => {
    if (state.status !== "ready") {
      return;
    }

    const item = state.item;
    const genre = item.genres[0];
    if (!genre) {
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams({
      page: "1",
      limit: "6",
      genre: genre.slug,
      sortBy: "recent",
    });
    const request: Promise<PublicCatalogItem[]> =
      item.kind === "movie"
        ? fetchMovies(params, controller.signal).then((result) =>
            result.data.map((movie) => ({ ...movie, kind: "movie" as const })),
          )
        : fetchSeries(params, controller.signal).then((result) =>
            result.data.map((series) => ({ ...series, kind: "series" as const })),
          );

    request
      .then((items) => {
        setRelated({
          slug: item.slug,
          kind: item.kind,
          items: items.filter((relatedItem) => relatedItem.id !== item.id),
          unavailable: false,
        });
      })
      .catch((requestError: unknown) => {
        if (
          !(requestError instanceof Error && requestError.name === "AbortError")
        ) {
          setRelated({
            slug: item.slug,
            kind: item.kind,
            items: [],
            unavailable: true,
          });
        }
      });

    return () => controller.abort();
  }, [state]);

  const catalogHref = kind === "movie" ? "/movies" : "/series";
  const isCurrentState = state.slug === slug && state.kind === kind;
  if (!isCurrentState || state.status === "loading") {
    return (
      <section className="media-detail-page">
        <p className="catalog-loading" role="status">Loading published {kind}...</p>
      </section>
    );
  }

  if (state.status === "error") {
    return (
      <section className="media-detail-page">
        <Link className="detail-back-link" href={catalogHref}>
          <span aria-hidden="true">←</span> Back to {kind === "movie" ? "movies" : "series"}
        </Link>
        <div className="empty-state" role={state.notFound ? "status" : "alert"}>
          <span aria-hidden="true">{state.notFound ? "⌕" : "!"}</span>
          <h2>{state.notFound ? "Title not found" : "Unable to load this title"}</h2>
          <p>
            {state.notFound
              ? `This ${kind} is unavailable or is not published.`
              : state.message || "Please try again later."}
          </p>
          <Link className="button button-outline" href={catalogHref}>
            Browse {kind === "movie" ? "movies" : "series"}
          </Link>
        </div>
      </section>
    );
  }

  const item = state.item;
  const genres = item.genres.map((genre) => genre.name).join(" · ") || "Genres unavailable";
  const duration = item.kind === "movie" ? formatDuration(item.durationMinutes) : null;
  const episodes = item.kind === "series" ? item.episodes : [];
  const seasons = groupEpisodes(episodes);
  const availableSeasonNumbers = seasons.map(([seasonNumber]) => seasonNumber);
  const activeSeasonNumber =
    selectedSeasonNumber !== null &&
    availableSeasonNumbers.includes(selectedSeasonNumber)
      ? selectedSeasonNumber
      : availableSeasonNumbers[0] ?? null;
  const seasonEpisodes =
    seasons.find(([seasonNumber]) => seasonNumber === activeSeasonNumber)?.[1] ?? [];
  const selectedEpisode = episodes.find((episode) => episode.id === selectedEpisodeId);
  const selectedEpisodeIndex = selectedEpisode
    ? episodes.findIndex((episode) => episode.id === selectedEpisode.id)
    : -1;
  const relatedItems =
    related?.slug === item.slug && related.kind === item.kind ? related.items : [];
  const relatedUnavailable =
    related?.slug === item.slug &&
    related.kind === item.kind &&
    related.unavailable;

  function selectEpisode(episode: PublicEpisode) {
    setSelectedSeasonNumber(episode.seasonNumber);
    setSelectedEpisodeId(episode.id);
  }

  function navigateEpisode(offset: number) {
    const episode = episodes[selectedEpisodeIndex + offset];
    if (episode) {
      selectEpisode(episode);
    }
  }

  return (
    <section className="media-detail-page">
      <Link className="detail-back-link" href={catalogHref}>
        <span aria-hidden="true">←</span> Back to {kind === "movie" ? "movies" : "series"}
      </Link>
      {item.backdropUrl && (
        <div className="media-detail-backdrop" role="img" aria-label={`${item.title} backdrop`}>
          <MediaImage alt="" className="media-backdrop-image" src={item.backdropUrl} />
        </div>
      )}
      <div className="media-detail-layout">
        <div
          aria-label={`Poster placeholder for ${item.title}`}
          className={`media-detail-poster ${item.kind === "movie" ? "art-neon" : "art-north"}`}
          role="img"
        >
          <span className="media-art-decoration" aria-hidden="true" />
          <MediaImage alt="" className="media-poster-image" src={item.posterUrl} />
          <span className="media-art-overlay" aria-hidden="true" />
          <span className="media-art-title">{item.title}</span>
          <span className="media-art-caption">{genres}</span>
        </div>
        <div className="media-detail-copy">
          <p className="eyebrow">{item.kind === "movie" ? "Movie" : "Web series"}</p>
          <h1>{item.title}</h1>
          <p className="media-detail-meta">
            {item.releaseYear ?? "Release year unavailable"}
            <span>·</span>
            {genres}
            {duration && <><span>·</span>{duration}</>}
            {item.kind === "series" && (
              <>
                <span>·</span>
                {item.seasonsCount} season{item.seasonsCount === 1 ? "" : "s"}
              </>
            )}
            {item.kind === "movie" && (
              <>
                <span>·</span>
                {item.videoUrl ? "Playback available" : "Playback unavailable"}
              </>
            )}
          </p>
          <p className="media-detail-description">
            {item.description ?? "A description for this title has not been added yet."}
          </p>
          <div className="media-detail-actions">
            {item.kind === "movie" && item.videoUrl && (
              <a className="button button-primary media-watch-now" href="#movie-player">
                Watch now <span aria-hidden="true">▶</span>
              </a>
            )}
            <WatchlistButton
              item={{ id: item.id, title: item.title, type: item.kind }}
              showLabel
            />
          </div>
        </div>
      </div>

      {item.kind === "movie" && (
        item.videoUrl ? (
          <div className="media-playback-anchor" id="movie-player">
            <VideoPlayer key={item.id} src={item.videoUrl} title={item.title} />
          </div>
        ) : (
          <div className="streaming-notice">
            <span aria-hidden="true">ⓘ</span>
            <p>Playback is unavailable until an authorized video source is configured.</p>
          </div>
        )
      )}

      {item.kind === "series" && (
        <section className="episode-section">
          <p className="eyebrow">Episodes</p>
          <h2>
            Explore {availableSeasonNumbers.length || item.seasonsCount} season
            {(availableSeasonNumbers.length || item.seasonsCount) === 1 ? "" : "s"}.
          </h2>
          {seasons.length > 0 ? (
            <>
              <div className="season-controls">
                <label className="form-field">
                  <span>Season</span>
                  <select
                    onChange={(event) => {
                      setSelectedSeasonNumber(Number(event.target.value));
                      setSelectedEpisodeId("");
                    }}
                    value={activeSeasonNumber ?? ""}
                  >
                    {seasons.map(([seasonNumber, seasonItems]) => (
                      <option key={seasonNumber} value={seasonNumber}>
                        Season {seasonNumber} ({seasonItems.length} published)
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>Episode</span>
                  <select
                    onChange={(event) => setSelectedEpisodeId(event.target.value)}
                    value={selectedEpisodeId}
                  >
                    <option value="">Select an episode</option>
                    {seasonEpisodes.map((episode) => (
                      <option key={episode.id} value={episode.id}>
                        Episode {episode.episodeNumber}: {episode.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <article className="season-card">
                <div className="season-heading">
                  <h3>Season {activeSeasonNumber}</h3>
                  <span>{seasonEpisodes.length} published episodes</span>
                </div>
                <ol className="episode-list">
                  {seasonEpisodes.map((episode) => (
                    <li key={episode.id}>
                      <span className="episode-number">
                        {String(episode.episodeNumber).padStart(2, "0")}
                      </span>
                      <div className="episode-summary">
                        <strong>{episode.title}</strong>
                        {episode.description && <p>{episode.description}</p>}
                      </div>
                      <span className="episode-label episode-runtime">
                        {formatDuration(episode.durationMinutes) ?? "Episode"}
                      </span>
                      <span className="episode-label episode-availability">
                        {episode.videoUrl ? "Playback available" : "Unavailable"}
                      </span>
                      {episode.videoUrl ? (
                        <a
                          className="episode-play-button"
                          href="#episode-player"
                          onClick={() => selectEpisode(episode)}
                        >
                          Play
                        </a>
                      ) : (
                        <button
                          className="episode-play-button"
                          onClick={() => selectEpisode(episode)}
                          type="button"
                        >
                          Details
                        </button>
                      )}
                    </li>
                  ))}
                </ol>
              </article>
              <div className="episode-player-section" id="episode-player">
                {selectedEpisode ? (
                  <>
                    <p className="eyebrow">
                      Season {selectedEpisode.seasonNumber} · Episode {selectedEpisode.episodeNumber}
                    </p>
                    <h3>{selectedEpisode.title}</h3>
                    {selectedEpisode.description && (
                      <p className="media-detail-description">{selectedEpisode.description}</p>
                    )}
                    {selectedEpisode.videoUrl ? (
                      <VideoPlayer
                        key={selectedEpisode.id}
                        src={selectedEpisode.videoUrl}
                        title={selectedEpisode.title}
                      />
                    ) : (
                      <div className="streaming-notice">
                        <span aria-hidden="true">ⓘ</span>
                        <p>Episode playback is unavailable until an authorized video source is configured.</p>
                      </div>
                    )}
                    <div className="episode-navigation">
                      <button
                        className="button button-outline"
                        disabled={selectedEpisodeIndex <= 0}
                        onClick={() => navigateEpisode(-1)}
                        type="button"
                      >
                        Previous episode
                      </button>
                      <button
                        className="button button-outline"
                        disabled={selectedEpisodeIndex < 0 || selectedEpisodeIndex >= episodes.length - 1}
                        onClick={() => navigateEpisode(1)}
                        type="button"
                      >
                        Next episode
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="empty-search">Select a published episode to view its details and playback.</p>
                )}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <span aria-hidden="true">⌕</span>
              <h3>No published episodes</h3>
              <p>There are no episodes available for this series yet.</p>
            </div>
          )}
        </section>
      )}
      {relatedUnavailable && (
        <p className="form-message form-message-error" role="status">
          Related titles are currently unavailable.
        </p>
      )}
      {relatedItems.length > 0 && (
        <MediaShelf
          eyebrow={`More in ${item.genres[0]?.name ?? "the catalog"}`}
          href={catalogHref}
          items={relatedItems}
          linkLabel={`Browse ${kind === "movie" ? "movies" : "series"}`}
          title={kind === "movie" ? "Related movies." : "Related series."}
        />
      )}
    </section>
  );
}
