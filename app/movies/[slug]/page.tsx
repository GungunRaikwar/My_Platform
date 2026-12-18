import { Suspense } from "react";
import MediaDetail from "@/components/media-detail";
import { WatchlistProvider } from "@/components/watchlist-provider";

export default function MovieDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <WatchlistProvider>
      <Suspense
        fallback={
          <section className="media-detail-page">
            <p className="catalog-loading" role="status">Loading published movie...</p>
          </section>
        }
      >
        <MovieDetailContent params={params} />
      </Suspense>
    </WatchlistProvider>
  );
}

async function MovieDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <MediaDetail kind="movie" slug={slug} />;
}
