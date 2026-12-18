"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { useState } from "react";

const links = [
  { href: "/", label: "Home" },
  { href: "/plans", label: "Compare plans" },
  { href: "/movies", label: "Movies" },
  { href: "/series", label: "Web series" },
  { href: "/watchlist", label: "Watchlist" },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const { data: session, status } = useSession();

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link
          aria-label="MyPlatform home"
          className="brand"
          href="/"
          onClick={() => setMenuOpen(false)}
        >
          <span className="brand-symbol" aria-hidden="true">
            <span />
          </span>
          <span>
            My<span className="brand-highlight">Platform</span>
          </span>
        </Link>

        <button
          aria-controls="primary-navigation"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          className={`menu-toggle${menuOpen ? " is-open" : ""}`}
          onClick={() => setMenuOpen((open) => !open)}
          type="button"
        >
          <span />
          <span />
        </button>

        <nav
          aria-label="Main navigation"
          className={`primary-navigation${menuOpen ? " is-open" : ""}`}
          id="primary-navigation"
        >
          {links.map((link) => (
            <Link
              className="nav-link"
              href={link.href}
              key={link.href}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          {status === "loading" ? (
            <span className="nav-session-status" role="status">Loading account...</span>
          ) : session?.user ? (
            <>
              <span className="nav-user-name">{session.user.name ?? session.user.email}</span>
              <button
                className="button button-small button-primary nav-login nav-logout"
                disabled={isSigningOut}
                onClick={async () => {
                  setIsSigningOut(true);
                  await signOut({ redirectTo: "/" });
                  setMenuOpen(false);
                }}
                type="button"
              >
                {isSigningOut ? "Signing out..." : "Sign out"}
              </button>
            </>
          ) : (
            <Link
              className="button button-small button-primary nav-login"
              href="/login"
              onClick={() => setMenuOpen(false)}
            >
              Login / Sign up
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
