import Link from "next/link";

export default function Hero() {
  return (
    <section className="hero">
      <div className="hero-glow hero-glow-one" aria-hidden="true" />
      <div className="hero-glow hero-glow-two" aria-hidden="true" />
      <div className="hero-inner">
        <div className="hero-copy">
          <p className="eyebrow hero-eyebrow">
            <span className="eyebrow-dot" />
            Your everyday, upgraded
          </p>
          <h1>
            Recharge Smart.
            <br />
            <span>Watch Unlimited.</span>
          </h1>
          <p className="hero-description">
            Compare stored mobile plan listings, then browse published movies and
            web series from MyPlatform.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" href="/plans">
              Compare plans <span aria-hidden="true">→</span>
            </Link>
            <Link className="button button-ghost" href="/movies">
              Explore movies <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <div className="hero-proof">
            <span className="proof-check" aria-hidden="true">
              ✓
            </span>
            <p>One destination for connectivity and entertainment</p>
          </div>
        </div>

        <div className="hero-art" aria-label="Discover more with MyPlatform">
          <div className="orbit orbit-one" aria-hidden="true" />
          <div className="orbit orbit-two" aria-hidden="true" />
          <div className="hero-art-panel">
            <div className="hero-art-topline">
              <span className="hero-art-kicker">THE GOOD STUFF</span>
              <span className="hero-art-live">CATALOG</span>
            </div>
            <div className="hero-poster-grid" aria-hidden="true">
              <div className="hero-poster poster-aurora">
                <span className="poster-orb" />
                <span className="hero-poster-title">MOVIES<br />& SERIES</span>
                <span className="poster-caption">PUBLISHED TITLES</span>
              </div>
              <div className="hero-poster poster-coast">
                <span className="poster-sun" />
                <span className="hero-poster-title">FIND<br />A STORY</span>
                <span className="poster-caption">EXPLORE THE CATALOG</span>
              </div>
            </div>
            <div className="hero-art-footer">
              <span>Explore something new</span>
              <span className="hero-art-arrow" aria-hidden="true">↗</span>
            </div>
          </div>
          <div className="floating-note floating-note-top">
            <span className="floating-icon" aria-hidden="true">✦</span>
            <span><strong>One smart move</strong><small>Plans & entertainment</small></span>
          </div>
          <div className="floating-note floating-note-bottom">
            <span className="floating-signal" aria-hidden="true"><i /><i /><i /></span>
            <span><strong>Stay connected</strong><small>Compare before you recharge</small></span>
          </div>
        </div>
      </div>
      <div className="hero-bottom-line">
        <span>01 — 02</span>
        <span className="hero-line" />
        <span>CONNECTED TO MORE</span>
      </div>
    </section>
  );
}
