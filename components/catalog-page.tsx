import { Suspense } from "react";
import ContentCatalog from "@/components/content-catalog";

type CatalogPageProps = {
  eyebrow: string;
  title: string;
  description: string;
  type: "Movie" | "Series";
};

export default function CatalogPage({
  eyebrow,
  title,
  description,
  type,
}: CatalogPageProps) {
  return (
    <section className="catalog-page">
      <div className="catalog-heading">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="section-description">{description}</p>
        </div>
        <span className="catalog-sample-note">Published content</span>
      </div>
      <Suspense fallback={<div className="catalog-loading" role="status">Loading titles…</div>}>
      <ContentCatalog type={type} />
      </Suspense>
      <div className="catalog-note">
        <span className="catalog-note-icon" aria-hidden="true">✦</span>
      <p>Catalog results include published titles stored in MyPlatform.</p>
      </div>
    </section>
  );
}
