"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  Brain,
  ChevronDown,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AiSettingsProvider } from "./AiSettingsContext";

const SECONDARY_LINKS = [
  { href: "/drugs", label: "Medicine check", note: "Check if medicines conflict" },
  { href: "/imaging", label: "Image quality check", note: "Brightness & balance only, not disease" },
  { href: "/history", label: "Saved cases", note: "Stored only in this browser" },
  { href: "/settings", label: "AI enhancement (optional)", note: "Session-only Google Gemini key" },
  { href: "/security", label: "Plain-English guide", note: "Short definitions for terms" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const isToolActive = SECONDARY_LINKS.some((item) => pathname.startsWith(item.href));

  useEffect(() => {
    setMenuOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setMobileOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  return (
    <AiSettingsProvider>
    <div className="min-h-screen flex flex-col bg-[#f8fafc]">
      {/* Accessible keyboard skip link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-teal-800 focus:text-white focus:text-sm focus:font-semibold"
      >
        Skip to main content
      </a>
      {/* Persistent, concise safety & emergency banner */}
      <div className="bg-slate-900 text-slate-100 text-xs no-print">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-center gap-2 text-center leading-snug">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-white">Not a medical device.</strong>{" "}
            <span className="hidden sm:inline">
              Educational tool only. Call emergency services for sudden weakness, facial droop, speech trouble, or seizures.
            </span>
            <span className="sm:hidden">Educational only. Call emergency services for urgent signs.</span>
          </span>
        </div>
      </div>

      {/* Minimal top bar: Brand, primary task, one Tools menu */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 shrink-0 rounded-lg py-1 pr-2 hover:opacity-90 transition-opacity"
          >
            <span className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center shrink-0">
              <Brain className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <span className="text-base font-semibold tracking-tight text-slate-900">
              NeuroAnalysis
            </span>
          </Link>

          <nav className="hidden sm:flex items-center gap-2" aria-label="Main navigation">
            <Link
              href="/assess"
              aria-current={pathname.startsWith("/assess") ? "page" : undefined}
              className={cn(
                "inline-flex items-center min-h-[40px] px-3.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap",
                pathname.startsWith("/assess")
                  ? "bg-teal-50 text-teal-900 ring-1 ring-teal-200"
                  : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              Assessment
            </Link>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => setMenuOpen((prev) => !prev)}
                className={cn(
                  "inline-flex items-center gap-1 min-h-[40px] px-3.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap",
                  isToolActive
                    ? "bg-teal-50 text-teal-900 ring-1 ring-teal-200"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <span>Tools</span>
                <ChevronDown
                  className={cn("h-4 w-4 transition-transform", menuOpen && "rotate-180")}
                  aria-hidden="true"
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-68 rounded-xl bg-white border border-slate-200 shadow-lg p-1.5 z-50"
                >
                  {SECONDARY_LINKS.map((item) => {
                    const active = pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        role="menuitem"
                        className={cn(
                          "block px-3 py-2.5 rounded-lg transition-colors",
                          active ? "bg-teal-50 text-teal-900" : "text-slate-800 hover:bg-slate-50"
                        )}
                      >
                        <span className="block text-sm font-medium">{item.label}</span>
                        <span className="block text-xs text-slate-600 mt-0.5">{item.note}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          <button
            type="button"
            className="sm:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-slate-700 hover:bg-slate-100"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {mobileOpen && (
          <nav
            className="sm:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1 shadow-sm"
            aria-label="Mobile navigation"
          >
            <Link
              href="/assess"
              aria-current={pathname.startsWith("/assess") ? "page" : undefined}
              className={cn(
                "flex items-center min-h-[44px] px-3 rounded-lg text-sm font-semibold",
                pathname.startsWith("/assess")
                  ? "bg-teal-50 text-teal-900"
                  : "text-slate-900 hover:bg-slate-100"
              )}
            >
              Assessment
            </Link>
            <div className="border-t border-slate-100 my-1 pt-1 space-y-1">
              {SECONDARY_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "block px-3 py-2.5 min-h-[44px] rounded-lg",
                    pathname.startsWith(item.href)
                      ? "bg-teal-50 text-teal-900"
                      : "text-slate-700 hover:bg-slate-100"
                  )}
                >
                  <span className="block text-sm font-medium">{item.label}</span>
                  <span className="block text-xs text-slate-600">{item.note}</span>
                </Link>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 outline-none">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white no-print">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
          <span>Educational prototype — not a medical device.</span>
          <div className="flex items-center gap-5">
            <Link href="/security" className="py-1 hover:text-teal-800 underline underline-offset-2">
              Guide
            </Link>
            <a
              href="https://github.com/Gunjannnn30/Neuro-analysis-agent"
              target="_blank"
              rel="noreferrer"
              className="py-1 hover:text-teal-800 underline underline-offset-2"
            >
              Source code
            </a>
          </div>
        </div>
      </footer>
    </div>
    </AiSettingsProvider>
  );
}
