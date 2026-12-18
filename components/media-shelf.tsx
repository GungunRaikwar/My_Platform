import Link from "next/link";
import MovieCard from "@/components/movie-card";
import type { PublicCatalogItem } from "@/components/ott-api";

type MediaShelfProps = {
  eyebrow: string;
  title: string;
  items: PublicCatalogItem[];
  href: string;
  linkLabel: string;
  id?: string;
};

export default function MediaShelf({
  eyebrow,
  title,
  items,
  href,
  linkLabel,
  id,
}: MediaShelfProps) {
  return (
    <section className="section section-space media-shelf" id={id}>
      <div className="section-heading">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
        </div>
        <Link className="text-link" href={href}>
          {linkLabel} <span aria-hidden="true">↗</span>
        </Link>
      </div>
      <div className="media-grid media-grid-featured">
        {items.map((item) => <MovieCard item={item} key={item.id} />)}
      </div>
    </section>
  );
}
