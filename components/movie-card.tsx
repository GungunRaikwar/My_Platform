import Link from "next/link";
import type { PublicCatalogItem } from "@/components/ott-api";
import MediaImage from "@/components/media-image";
import WatchlistButton from "@/components/watchlist-button";

export default function MovieCard({ item }: { item: PublicCatalogItem }) {
  const kind = item.kind;
  const typeLabel = kind === "movie" ? "Movie" : "Series";
  const genres = item.genres.map((genre) => genre.name).join(" · ");
  const year = item.releaseYear?.toString() ?? "—";
  const description = item.description ?? "A description has not been added yet.";
  const artClass = kind === "movie" ? "art-neon" : "art-north";
  const href = kind === "movie" ? `/movies/${item.slug}` : `/series/${item.slug}`;

  return (
    <article className="media-card">
      <div className="media-art-frame">
        <Link
          aria-label={`View ${kind} ${item.title}`}
          className={`media-art ${artClass}`}
          href={href}
        >
          <span className="media-art-decoration" aria-hidden="true" />
          <MediaImage alt="" className="media-poster-image" src={item.posterUrl} />
          <span className="media-art-overlay" aria-hidden="true" />
          <span className="media-art-title">{item.title}</span>
          {genres && <span className="media-art-caption">{genres}</span>}
          <span className="media-play" aria-hidden="true">↗</span>
        </Link>
        <WatchlistButton item={{ id: item.id, title: item.title, type: kind }} />
      </div>
      <div className="media-card-details">
        <div>
          <p className="media-meta">{typeLabel} <span>·</span> {year}</p>
          <h3><Link href={href}>{item.title}</Link></h3>
          {description && <p className="media-description">{description}</p>}
        </div>
        <span className="media-card-arrow" aria-hidden="true">↗</span>
      </div>
    </article>
  );
}
