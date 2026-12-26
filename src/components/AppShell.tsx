"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  Brain,
  ChevronDown,
  ClipboardPlus,
  History,
  LayoutDashboard,
  Menu,
  Pill,
  ScanLine,
  ShieldCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const PRIMARY_NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/assess", label: "Assessment", icon: ClipboardPlus },
  { href: "/drugs", label: "Medications", icon: Pill },
  { href: "/history", label: "History", icon: History },
];

const MORE_NAV = [
  {
    href: "/imaging",
    label: "Scan Image Check",
    description: "Inspect PNG/JPEG image quality (not a diagnosis)",
    icon: ScanLine,
  },
  {
    href: "/security",
    label: "Plain-English Guide",
    description: "Glossary & optional technical safety tools",
    icon: BookOpen,
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement | null>(null);

  const isMoreActive =
    pathname.startsWith("/imaging") || pathname.startsWith("/security");

  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMoreOpen(false);
        setMobileOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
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
    <div className="min-h-screen flex flex-col bg-[#f8fafc]">
      {/* Concise, unambiguous safety notice */}
      <div className="bg-slate-900 text-slate-100 text-xs no-print">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-center gap-2 text-center leading-snug">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-white">Educational tool only — not a medical device.</strong>{" "}
            <span className="hidden sm:inline">
              For sudden weakness, facial droop, speech trouble, or seizures, call emergency services now.
            </span>
            <span className="sm:hidden">Always seek emergency care for urgent symptoms.</span>
          </span>
        </div>
      </div>

      {/* Calm, simplified sticky header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 shrink-0 rounded-lg py-1 pr-2 hover:opacity-90 transition-opacity"
          >
            <span className="w-9 h-9 rounded-lg bg-teal-700 text-white flex items-center justify-center shrink-0">
              <Brain className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-base font-semibold tracking-tight text-slate-900">
              NeuroAnalysis
            </span>
          </Link>

          {/* Desktop nav: 4 core tasks + 1 grouped menu */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {PRIMARY_NAV.map(({ href, label, icon: Icon }) => {
              const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap",
                    active
                      ? "bg-teal-50 text-teal-900 ring-1 ring-teal-200"
                      : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}

            <div className="relative" ref={moreRef}>
              <button
                type="button"
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                onClick={() => setMoreOpen((prev) => !prev)}
                className={cn(
                  "inline-flex items-center gap-1 min-h-[40px] px-3.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap",
                  isMoreActive
                    ? "bg-teal-50 text-teal-900 ring-1 ring-teal-200"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <span>More</span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 transition-transform",
                    moreOpen && "rotate-180"
                  )}
                  aria-hidden="true"
                />
              </button>

              {moreOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-72 rounded-xl bg-white border border-slate-200 shadow-lg p-2 space-y-1 z-50"
                >
                  {MORE_NAV.map(({ href, label, description, icon: Icon }) => {
                    const active = pathname.startsWith(href);
                    return (
                      <Link
                        key={href}
                        href={href}
                        role="menuitem"
                        className={cn(
                          "flex items-start gap-3 px-3 py-2.5 rounded-lg transition-colors",
                          active
                            ? "bg-teal-50 text-teal-900"
                            : "text-slate-800 hover:bg-slate-50"
                        )}
                      >
                        <Icon className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <span className="leading-snug">
                          <span className="block text-sm font-medium">{label}</span>
                          <span className="block text-xs text-slate-600 mt-0.5">
                            {description}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                  <div className="border-t border-slate-100 mt-1 pt-1">
                    <Link
                      href="/security?tab=security"
                      role="menuitem"
                      className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <ShieldCheck className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
                      <span>Technical Safety Lab (advanced)</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Mobile menu button (>= 44px touch target) */}
          <button
            type="button"
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-slate-700 hover:bg-slate-100"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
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

        {/* Grouped mobile drawer */}
        {mobileOpen && (
          <nav
            className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-4 shadow-sm"
            aria-label="Mobile navigation"
          >
            <div className="space-y-1">
              <p className="px-3 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Main tasks
              </p>
              {PRIMARY_NAV.map(({ href, label, icon: Icon }) => {
                const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 px-3 min-h-[44px] rounded-lg text-sm font-medium transition-colors",
                      active
                        ? "bg-teal-50 text-teal-900"
                        : "text-slate-700 hover:bg-slate-100"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="space-y-1 border-t border-slate-100 pt-3">
              <p className="px-3 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                More tools &amp; help
              </p>
              {MORE_NAV.map(({ href, label, description, icon: Icon }) => {
                const active = pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={cn(
                      "flex items-start gap-3 px-3 py-2.5 min-h-[44px] rounded-lg transition-colors",
                      active
                        ? "bg-teal-50 text-teal-900"
                        : "text-slate-700 hover:bg-slate-100"
                    )}
                  >
                    <Icon className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      <span className="block text-sm font-medium">{label}</span>
                      <span className="block text-xs text-slate-600">{description}</span>
                    </span>
                  </Link>
                );
              })}
              <Link
                href="/security?tab=security"
                className="flex items-center gap-3 px-3 min-h-[44px] rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <ShieldCheck className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
                <span>Technical Safety Lab (advanced)</span>
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12 no-print">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-600">
          <p className="max-w-xl leading-relaxed">
            <strong className="text-slate-800">NeuroAnalysis Agent</strong> is an educational demo — not a medical device. Sample cases come from public medical literature with no real patient identities.
          </p>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Link
              href="/security"
              className="py-1.5 text-slate-700 hover:text-teal-800 underline underline-offset-2"
            >
              Glossary &amp; Guide
            </Link>
            <Link
              href="/assess"
              className="py-1.5 text-slate-700 hover:text-teal-800 underline underline-offset-2"
            >
              Start Assessment
            </Link>
            <a
              href="https://github.com/Gunjannnn30/Neuro-analysis-agent"
              target="_blank"
              rel="noreferrer"
              className="py-1.5 text-slate-700 hover:text-teal-800 underline underline-offset-2"
            >
              Source Code
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
