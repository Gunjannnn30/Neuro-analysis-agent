"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, ChevronDown, Menu, Pill, ScanLine, X } from "lucide-react";
import { AiSettingsProvider } from "./AiSettingsContext";

const PRIMARY = [
  { href: "/assess", label: "Assessment", icon: Activity },
  { href: "/drugs", label: "Medicines", icon: Pill },
  { href: "/imaging", label: "Image check", icon: ScanLine },
];

const SECONDARY = [
  { href: "/history", label: "Saved cases", note: "Kept only in this browser" },
  { href: "/security", label: "Plain-English guide", note: "Every term explained" },
  { href: "/settings", label: "AI enhancement", note: "Optional, your own key" },
];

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
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement | null>(null);

  const isSecondaryActive = SECONDARY.some((item) => pathname.startsWith(item.href));

  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setMoreOpen(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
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

              <div className="relative" ref={moreRef}>
                <button
                  type="button"
                  className="nav-link"
                  aria-expanded={moreOpen}
                  aria-haspopup="menu"
                  aria-current={isSecondaryActive ? "page" : undefined}
                  onClick={() => setMoreOpen((v) => !v)}
                >
                  More
                  <ChevronDown
                    className="h-3.5 w-3.5 transition-transform"
                    style={{ transform: moreOpen ? "rotate(180deg)" : undefined }}
                    aria-hidden="true"
                  />
                </button>
                {moreOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-72 rounded-xl bg-white border shadow-lg p-1.5 z-50"
                    style={{ borderColor: "var(--line)" }}
                  >
                    {SECONDARY.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        role="menuitem"
                        className="block px-3 py-2.5 rounded-lg hover:bg-[var(--surface-2)]"
                      >
                        <span className="block text-sm font-semibold text-[var(--text)]">{item.label}</span>
                        <span className="block text-xs text-[var(--text-3)] mt-0.5">{item.note}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <Link href="/assess" className="btn btn-primary btn-sm ml-2">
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
              {[...PRIMARY, ...SECONDARY].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="mobile-link"
                  aria-current={pathname.startsWith(item.href) ? "page" : undefined}
                >
                  {item.label}
                  {"note" in item && item.note ? <small>{item.note}</small> : null}
                </Link>
              ))}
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
              <Link href="/security">Guide</Link>
              <Link href="/settings">AI settings</Link>
              <a href="https://github.com/Gunjannnn30/Neuro-analysis-agent" target="_blank" rel="noreferrer">
                Source code
              </a>
            </span>
          </div>
        </footer>
      </div>
    </AiSettingsProvider>
  );
}
