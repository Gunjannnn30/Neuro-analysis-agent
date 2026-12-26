"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Brain,
  ClipboardPlus,
  Pill,
  ScanLine,
  History,
  ShieldCheck,
  LayoutDashboard,
  Menu,
  X,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/assess", label: "Assess Case", icon: ClipboardPlus },
  { href: "/drugs", label: "Drug Checker", icon: Pill },
  { href: "/imaging", label: "Imaging QA", icon: ScanLine },
  { href: "/history", label: "Case History", icon: History },
  { href: "/security", label: "Security & Guide", icon: ShieldCheck },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8fa]">
      {/* Subtle educational safety notice */}
      <div className="bg-slate-900 text-slate-200 text-xs no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex items-center justify-center gap-2 text-center">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
          <span>
            <strong className="text-white">Educational Decision-Support Prototype:</strong>{" "}
            Not a medical device. All outputs are capped at 85% confidence and require licensed clinical verification.
          </span>
        </div>
      </div>

      {/* Primary sticky navigation */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="w-9 h-9 rounded-lg bg-teal-700 text-white flex items-center justify-center shadow-sm group-hover:bg-teal-800 transition-colors">
              <Brain className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold tracking-tight text-slate-900">
                NeuroAnalysis
              </div>
              <div className="text-[11px] text-slate-500 font-medium">
                Clinical Agent
              </div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap",
                    active
                      ? "bg-teal-50 text-teal-800 ring-1 ring-teal-200"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile menu drawer */}
        {mobileOpen && (
          <nav
            className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1"
            aria-label="Mobile navigation"
          >
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                    active
                      ? "bg-teal-50 text-teal-800"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            <strong className="text-slate-700">NeuroAnalysis Agent</strong> — Open-source educational neurological decision-support platform. Demo cases adapted from peer-reviewed open literature (PMC / Frontiers in Neurology / Univ. of Utah).
          </p>
          <div className="flex items-center gap-4 shrink-0">
            <Link href="/security?tab=glossary" className="hover:text-teal-700 underline underline-offset-2">
              Glossary
            </Link>
            <Link href="/assess" className="hover:text-teal-700 underline underline-offset-2">
              Run Assessment
            </Link>
            <a
              href="https://github.com/Gunjannnn30/Neuro-analysis-agent"
              target="_blank"
              rel="noreferrer"
              className="hover:text-teal-700 underline underline-offset-2"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
