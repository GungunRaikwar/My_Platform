import Link from "next/link";

export default function PrivacyPage() {
  return (
    <section className="placeholder-page">
      <div className="placeholder-card legal-placeholder">
        <p className="eyebrow">MyPlatform information</p>
        <h1>Privacy policy</h1>
        <p className="section-description">
          This preview does not collect account or payment information. This
          sample page is not a legal privacy policy and must be replaced with
          reviewed policy text before launch.
        </p>
        <Link className="button button-outline" href="/">Back to MyPlatform</Link>
      </div>
    </section>
  );
}
