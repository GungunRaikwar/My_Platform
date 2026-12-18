import Link from "next/link";

export default function TermsPage() {
  return (
    <section className="placeholder-page">
      <div className="placeholder-card legal-placeholder">
        <p className="eyebrow">MyPlatform information</p>
        <h1>Terms and conditions</h1>
        <p className="section-description">
          This preview provides sample plan and entertainment listings only.
          This page is not a complete set of terms and must be replaced with
          reviewed terms before launch.
        </p>
        <Link className="button button-outline" href="/">Back to MyPlatform</Link>
      </div>
    </section>
  );
}
