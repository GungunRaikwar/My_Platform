"use client";

import { useCallback, useState } from "react";
import AdminCategoryManager from "@/components/admin-category-manager";
import AdminContentManager from "@/components/admin-content-manager";
import AdminEpisodeManager from "@/components/admin-episode-manager";
import AdminMetadataDiscovery from "@/components/admin-metadata-discovery";
import AdminPlanManager from "@/components/admin-plan-manager";
import AdminProviderManager from "@/components/admin-provider-manager";

const tabs = [
  { id: "overview", label: "Overview" },
  { id: "plans", label: "Recharge plans" },
  { id: "providers", label: "Providers" },
  { id: "genres", label: "Manage Genres" },
  { id: "movies", label: "Manage Movies" },
  { id: "discover-movies", label: "Discover Movies" },
  { id: "series", label: "Manage Web Series" },
  { id: "discover-series", label: "Discover Web Series" },
  { id: "episodes", label: "Manage Episodes" },
] as const;

type AdminTab = (typeof tabs)[number]["id"];

type DashboardCounts = {
  plans: number;
  activePlans: number;
  providers: number;
  activeProviders: number;
  genres: number;
  movies: number;
  publishedMovies: number;
  series: number;
  publishedSeries: number;
  episodes: number;
  publishedEpisodes: number;
};

export default function AdminDashboard({
  initialCounts,
}: {
  initialCounts: DashboardCounts;
}) {
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [counts, setCounts] = useState(initialCounts);

  const updatePlanCounts = useCallback((plans: number, activePlans: number) => {
    setCounts((current) => ({ ...current, plans, activePlans }));
  }, []);
  const updateProviderCounts = useCallback((providers: number, activeProviders: number) => {
    setCounts((current) => ({ ...current, providers, activeProviders }));
  }, []);
  const updateGenreCount = useCallback((genres: number) => {
    setCounts((current) => ({ ...current, genres }));
  }, []);
  const updateMovieCounts = useCallback((movies: number, publishedMovies: number) => {
    setCounts((current) => ({ ...current, movies, publishedMovies }));
  }, []);
  const updateSeriesCounts = useCallback((series: number, publishedSeries: number) => {
    setCounts((current) => ({ ...current, series, publishedSeries }));
  }, []);
  const updateEpisodeCounts = useCallback((episodes: number, publishedEpisodes: number) => {
    setCounts((current) => ({ ...current, episodes, publishedEpisodes }));
  }, []);

  return (
    <section className="admin-page">
      <header className="admin-heading">
        <div>
          <p className="eyebrow">Workspace controls</p>
          <h1>Admin dashboard.</h1>
          <p className="section-description">
            Manage recharge and entertainment records stored in PostgreSQL.
          </p>
        </div>
        <span className="catalog-sample-note">Live database</span>
      </header>

      <div className="admin-warning" role="note">
        <span aria-hidden="true">ⓘ</span>
        <p>
          Changes are saved immediately. Deletion is blocked when a record is still
          referenced by plans, episodes, genres, or watchlists.
        </p>
      </div>

      <div className="admin-tabs" role="tablist" aria-label="Admin sections">
        {tabs.map((tab) => (
          <button
            aria-controls={`admin-panel-${tab.id}`}
            aria-selected={activeTab === tab.id}
            className={activeTab === tab.id ? "is-active" : ""}
            id={`admin-tab-${tab.id}`}
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            role="tab"
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div
        aria-labelledby={`admin-tab-${activeTab}`}
        className="admin-panel"
        id={`admin-panel-${activeTab}`}
        role="tabpanel"
        tabIndex={0}
      >
        {activeTab === "overview" && (
          <div className="admin-overview">
            <div className="admin-stat-grid">
              <article className="admin-stat-card"><span>Recharge plans</span><strong>{counts.plans}</strong><small>{counts.activePlans} active</small></article>
              <article className="admin-stat-card"><span>Providers</span><strong>{counts.providers}</strong><small>{counts.activeProviders} active</small></article>
              <article className="admin-stat-card"><span>Genres</span><strong>{counts.genres}</strong><small>Database records</small></article>
              <article className="admin-stat-card"><span>Movies</span><strong>{counts.movies}</strong><small>{counts.publishedMovies} published</small></article>
              <article className="admin-stat-card"><span>Web series</span><strong>{counts.series}</strong><small>{counts.publishedSeries} published</small></article>
              <article className="admin-stat-card"><span>Episodes</span><strong>{counts.episodes}</strong><small>{counts.publishedEpisodes} published</small></article>
            </div>
            <div className="admin-overview-note">
              <p className="eyebrow">Database inventory</p>
              <h2>One place to manage your catalog.</h2>
              <p>
                Counts are loaded from PostgreSQL. Public pages show only active
                recharge listings and published entertainment content.
              </p>
            </div>
          </div>
        )}
        {activeTab === "plans" && (
          <AdminPlanManager onCountsChange={updatePlanCounts} />
        )}
        {activeTab === "providers" && (
          <AdminProviderManager onCountsChange={updateProviderCounts} />
        )}
        {activeTab === "genres" && (
          <AdminCategoryManager onCountChange={updateGenreCount} />
        )}
        {activeTab === "movies" && (
          <AdminContentManager onCountsChange={updateMovieCounts} type="Movie" />
        )}
        {activeTab === "series" && (
          <AdminContentManager onCountsChange={updateSeriesCounts} type="Series" />
        )}
        {activeTab === "discover-movies" && (
          <AdminMetadataDiscovery
            onCountsChange={updateMovieCounts}
            type="movie"
          />
        )}
        {activeTab === "discover-series" && (
          <AdminMetadataDiscovery
            onCountsChange={updateSeriesCounts}
            type="series"
          />
        )}
        {activeTab === "episodes" && (
          <AdminEpisodeManager onCountChange={updateEpisodeCounts} />
        )}
      </div>
    </section>
  );
}
