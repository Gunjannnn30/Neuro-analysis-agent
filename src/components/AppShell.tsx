"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { AiSettingsProvider } from "./AiSettingsContext";

const PRIMARY = [
  { href: "/assess", label: "Assessment" },
  { href: "/drugs", label: "Medicines" },
  { href: "/imaging", label: "Image check" },
  { href: "/settings", label: "AI" },
];

const FOOTER_LINKS = [
  { href: "/history", label: "Saved cases" },
  { href: "/security", label: "Guide" },
];

const REPO_URL = "https://github.com/Gunjannnn30/Neuro-analysis-agent";

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2.5 12h3.2l1.9-4.6 3 9.2 2.1-4.6h6.8" />
      </svg>
    </span>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <AiSettingsProvider>
      <div className="min-h-screen flex flex-col">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <div className="safety-strip no-print">
          <div className="container safety-strip-inner">
            <span aria-hidden="true" className="dot" style={{ background: "#f0b429" }} />
            <span>
              <strong>Not a medical device.</strong>{" "}
              <span className="hidden sm:inline">
                Educational tool. Call emergency services for sudden weakness, facial droop, speech trouble or a seizure.
              </span>
              <span className="sm:hidden">Call emergency services for urgent signs.</span>
            </span>
          </div>
        </div>

        <header className="topbar on-ink no-print">
          <div className="container topbar-inner">
            <Link href="/" className="brand" aria-label="NeuroAnalysis home">
              <BrandMark />
              <span>
                Neuro<span style={{ color: "#6fe3cd" }}>Analysis</span>
              </span>
            </Link>

            <nav className="nav hidden md:flex" aria-label="Main">
              {PRIMARY.map((item) => {
                const active = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="nav-link"
                    aria-current={active ? "page" : undefined}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <Link href="/assess" className="btn btn-primary btn-sm ml-2 hidden lg:inline-flex">
                Start assessment
              </Link>
            </nav>

            <button
              type="button"
              className="icon-btn md:hidden"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>

          {mobileOpen && (
            <nav className="mobile-sheet md:hidden" aria-label="Mobile">
              <Link href="/assess" className="btn btn-primary w-full mb-2">
                Start assessment
              </Link>
              {PRIMARY.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="mobile-link"
                  aria-current={pathname.startsWith(item.href) ? "page" : undefined}
                >
                  {item.label}
                </Link>
              ))}
              {FOOTER_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="mobile-link"
                  aria-current={pathname.startsWith(item.href) ? "page" : undefined}
                >
                  {item.label}
                </Link>
              ))}
              <a href={REPO_URL} target="_blank" rel="noreferrer" className="mobile-link">
                Source code
              </a>
            </nav>
          )}
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>

        <footer className="footer no-print">
          <div className="container footer-inner">
            <span>
              Educational prototype, not a medical device. Confidence is capped at 85% on purpose.
            </span>
            <span className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {FOOTER_LINKS.map((item) => (
                <Link key={item.href} href={item.href}>
                  {item.label}
                </Link>
              ))}
              <a href={REPO_URL} target="_blank" rel="noreferrer">
                Source code
              </a>
            </span>
          </div>
        </footer>
      </div>
    </AiSettingsProvider>
  );
}
