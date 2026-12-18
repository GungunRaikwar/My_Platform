import Link from "next/link";
import MediaImage from "@/components/media-image";

export default function Footer() {
  return (
    <footer className="site-footer" id="contact">
      <div className="footer-main">
        <div className="footer-brand-block">
          <Link aria-label="MyPlatform home" className="brand" href="/">
            <span className="brand-symbol" aria-hidden="true">
              <span />
            </span>
            <span>
              My<span className="brand-highlight">Platform</span>
            </span>
          </Link>
          <p>Smarter plans. Better stories. All in one place.</p>
        </div>
        <div className="footer-links">
          <Link href="/#about">About us</Link>
          <a href="mailto:hello@myplatform.example">Contact us</a>
          <Link href="/privacy">Privacy policy</Link>
          <Link href="/terms">Terms and conditions</Link>
          <Link href="/admin">Admin preview</Link>
        </div>
      </div>
      <div className="tmdb-site-attribution">
        <a
          aria-label="The Movie Database (TMDB)"
          href="https://www.themoviedb.org/"
          rel="noopener noreferrer"
          target="_blank"
        >
          <MediaImage
            alt="TMDB"
            className="tmdb-site-logo"
            src="https://www.themoviedb.org/assets/2/v4/logos/stacked-green.svg"
          />
        </a>
        <p>
          This website uses TMDB and the TMDB APIs but is not endorsed,
          certified, or otherwise approved by TMDB.
        </p>
      </div>
      <div className="footer-bottom">
        <p>© MyPlatform. All rights reserved.</p>
        <p>Plan details may change; verify current offers with the provider.</p>
      </div>
    </footer>
  );
}
