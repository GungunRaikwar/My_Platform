import Link from "next/link";

export default function NotFound() {
  return (
    <section className="placeholder-page">
      <div className="placeholder-card">
        <span className="placeholder-icon" aria-hidden="true">404</span>
        <p className="eyebrow">That page is off the map</p>
        <h1>We can’t find that page.</h1>
        <p className="section-description">
          The link may be out of date, or the page may have moved.
        </p>
        <div className="empty-state-actions">
          <Link className="button button-primary" href="/">Back home</Link>
          <Link className="button button-outline" href="/movies">Browse movies</Link>
        </div>
      </div>
    </section>
  );
}
