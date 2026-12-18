import { Suspense } from "react";
import MediaDetail from "@/components/media-detail";
import { WatchlistProvider } from "@/components/watchlist-provider";

export default function SeriesDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <WatchlistProvider>
      <Suspense
        fallback={
          <section className="media-detail-page">
            <p className="catalog-loading" role="status">Loading published series...</p>
          </section>
        }
      >
        <SeriesDetailContent params={params} />
      </Suspense>
    </WatchlistProvider>
  );
}

async function SeriesDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <MediaDetail kind="series" slug={slug} />;
}
