import Link from "next/link";
import FeatureCard from "@/components/feature-card";
import Hero from "@/components/hero";
import HomeCatalog from "@/components/home-catalog";
import PlanPreviewGrid from "@/components/plan-preview-grid";
import ProviderExplorer from "@/components/provider-explorer";

const features = [
  {
    number: "01",
    icon: "↔",
    title: "Compare recharge listings",
    description: "Review available plan details side by side before you recharge.",
    className: "feature-blue",
  },
  {
    number: "02",
    icon: "▶",
    title: "Movies and web series",
    description: "Discover published titles from the MyPlatform catalog.",
    className: "feature-violet",
  },
  {
    number: "03",
    icon: "♡",
    title: "A personal watchlist",
    description: "Save published titles to your account and return to them later.",
    className: "feature-peach",
  },
];

export default function Home() {
  return (
    <>
      <Hero />

      <section className="section section-space" id="compare">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Make every recharge count</p>
            <h2>Find the plan that fits.</h2>
            <p className="section-description">
              Explore available providers and compare stored plan listings.
            </p>
          </div>
          <Link className="text-link" href="/plans">
            View all plans <span aria-hidden="true">↗</span>
          </Link>
        </div>

        <ProviderExplorer />

        <div className="popular-plans-heading">
          <div>
            <p className="eyebrow">Available plan listings</p>
            <h3>A quick look before you compare.</h3>
          </div>
          <Link className="quiet-link" href="/plans">All plan details <span aria-hidden="true">→</span></Link>
        </div>
        <PlanPreviewGrid />

        <div className="compare-banner">
          <div className="compare-banner-mark" aria-hidden="true">↔</div>
          <div className="compare-banner-copy">
            <p className="eyebrow">A clearer choice starts here</p>
            <h3>More value. Less guesswork.</h3>
            <p>Compare listed prices, validity, data, and benefits side by side.</p>
          </div>
          <Link className="button button-light" href="/plans">
            Compare plans <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <HomeCatalog />

      <section className="section watchlist-promo">
        <div className="watchlist-promo-mark" aria-hidden="true">♡</div>
        <div>
          <p className="eyebrow">Keep your favourites close</p>
          <h2>Make a list for later.</h2>
          <p>Save published movies and series to your account watchlist.</p>
        </div>
        <Link className="button button-primary" href="/watchlist">
          Open watchlist <span aria-hidden="true">→</span>
        </Link>
      </section>

      <section className="section section-space features-section" id="about">
        <div className="section-heading section-heading-centered">
          <div>
            <p className="eyebrow">One platform, two good decisions</p>
            <h2>Made for your everyday.</h2>
            <p className="section-description">
              A simpler way to find a better connection and your next favourite story.
            </p>
          </div>
        </div>
        <div className="feature-grid">
          {features.map((feature) => (
            <FeatureCard feature={feature} key={feature.title} />
          ))}
        </div>
      </section>
    </>
  );
}
