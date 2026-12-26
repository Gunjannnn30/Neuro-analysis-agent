"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ChevronDown,
  Search,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { GLOSSARY_ENTRIES } from "@/lib/glossary";
import { SECURITY_LAYERS, SECURITY_TEST_PRESETS } from "@/lib/sanitizer";
import type { SecurityScanResult } from "@/lib/types";
import type { TokenVerificationResult } from "@/lib/auth";

function GuideContent() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState("");
  const [devOpen, setDevOpen] = useState(false);

  // Developer labs state (collapsed by default)
  const [payload, setPayload] = useState("");
  const [scanResult, setScanResult] = useState<SecurityScanResult | null>(null);
  const [scanning, setScanning] = useState(false);

  const [jwtToken, setJwtToken] = useState("");
  const [jwtResult, setJwtResult] = useState<TokenVerificationResult | null>(null);

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t === "security" || t === "jwt") {
      setDevOpen(true);
    }
  }, [searchParams]);

  const filteredGlossary = GLOSSARY_ENTRIES.filter((entry) => {
    const q = query.toLowerCase().trim();
    if (!q) return true;
    return (
      entry.term.toLowerCase().includes(q) ||
      entry.short.toLowerCase().includes(q) ||
      entry.detail.toLowerCase().includes(q)
    );
  });

  const runScan = async (text?: string) => {
    const target = (text ?? payload).trim();
    if (!target) return;
    setScanning(true);
    try {
      const res = await fetch("/api/v1/security/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: target }),
      });
      setScanResult((await res.json()) as SecurityScanResult);
    } finally {
      setScanning(false);
    }
  };

  const mintToken = async () => {
    const res = await fetch("/api/v1/auth/demo-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: "demo-clinician" }),
    });
    const data = await res.json();
    setJwtToken(data.access_token);
    setJwtResult(data.inspection);
  };

  const verifyToken = async (override?: string) => {
    const token = override ?? jwtToken;
    if (!token) return;
    const res = await fetch("/api/v1/auth/demo-token", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    setJwtResult((await res.json()) as TokenVerificationResult);
  };

  return (
    <div className="container page page-narrow stack">
      <div>
        <h1 className="h1">
          Plain-English guide
        </h1>
        <p className="lede mt-2">
          Short explanations for medical and technical words used in this app.
        </p>
      </div>

      {/* Single search field */}
      <div className="relative max-w-md">
        <label htmlFor="glossary-search" className="sr-only">
          Search definitions
        </label>
        <Search className="h-4 w-4 text-slate-500 absolute left-3 top-3" aria-hidden="true" />
        <input
          id="glossary-search"
          type="text"
          placeholder="Search words (e.g., DDx, triage, confidence)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="field w-full min-h-[42px] rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900"
        />
      </div>

      {filteredGlossary.length === 0 ? (
        <div className="empty bg-white rounded-xl border border-dashed border-slate-300 p-8 text-center space-y-3">
          <p className="text-sm font-medium text-slate-800">
            No definitions matched “{query}”.
          </p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="btn btn-secondary min-h-[40px] px-4 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredGlossary.map((entry) => (
            <div key={entry.term} className="card bg-white rounded-xl border border-slate-200 p-4 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900">{entry.term}</h2>
                <span className="text-[11px] font-medium text-slate-600">{entry.category}</span>
              </div>
              <p className="text-sm text-slate-800">{entry.short}</p>
              <p className="text-xs text-slate-600 leading-relaxed">{entry.detail}</p>
            </div>
          ))}
        </div>
      )}

      {/* Developer safety & auth labs tucked cleanly behind one disclosure */}
      <details
        open={devOpen}
        onToggle={(e) => setDevOpen((e.currentTarget as HTMLDetailsElement).open)}
        className="disclosure border-t pt-4"
      >
        <summary className="disclosure-summary cursor-pointer inline-flex items-center gap-2 min-h-[40px] text-sm font-medium text-slate-800 hover:text-teal-800">
          <span>For developers: input safety &amp; API sign-in labs</span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>

        <div className="mt-4 space-y-6">
          {/* Input Safety Lab */}
          <div className="card bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Input safety check ({SECURITY_LAYERS.length} automatic rules)
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Checks typed notes for hidden commands (prompt injection) or unsafe web code (XSS) and replaces them with <code className="bg-slate-100 px-1 rounded">[REDACTED]</code>.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {SECURITY_TEST_PRESETS.slice(0, 3).map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setPayload(p.payload);
                    void runScan(p.payload);
                  }}
                  className="min-h-[36px] px-3 rounded-lg text-xs font-medium bg-slate-50 border border-slate-200 text-slate-800 hover:bg-teal-50"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="scan-input" className="block text-xs font-medium text-slate-700 mb-1">
                Test text
              </label>
              <textarea
                id="scan-input"
                rows={2}
                placeholder="Paste text to test..."
                value={payload}
                onChange={(e) => setPayload(e.target.value)}
                className="field w-full rounded-lg border border-slate-300 p-2.5 font-mono text-xs text-slate-900"
              />
            </div>

            <button
              type="button"
              disabled={scanning || !payload.trim()}
              onClick={() => void runScan()}
              className="btn btn-primary inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              {scanning ? "Checking..." : "Check text"}
            </button>

            {scanResult && (
              <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                {scanResult.is_flagged ? (
                  <span className="inline-flex items-center gap-1.5 text-amber-950 bg-amber-50 border border-amber-300 px-2.5 py-1 rounded-full font-semibold">
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    {scanResult.detections.length} unsafe pattern(s) redacted
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-emerald-950 bg-emerald-50 border border-emerald-300 px-2.5 py-1 rounded-full font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    No threats detected
                  </span>
                )}
                <div className="rounded-lg bg-slate-900 text-emerald-300 font-mono p-3 break-words">
                  {scanResult.sanitized_text}
                </div>
              </div>
            )}
          </div>

          {/* JWT Lab */}
          <div className="card bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                API sign-in check (JWT token, 7 checks)
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                A <strong>JWT</strong> is a signed pass proving an API call is genuine and unexpired.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void mintToken()}
                className="btn btn-primary min-h-[38px] px-3.5 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
              >
                Create test token
              </button>
              <button
                type="button"
                disabled={!jwtToken}
                onClick={() => void verifyToken()}
                className="btn btn-secondary min-h-[38px] px-3.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40"
              >
                Verify
              </button>
              <button
                type="button"
                disabled={!jwtToken}
                onClick={() => {
                  const tampered = jwtToken.slice(0, -2) + (jwtToken.endsWith("a") ? "b" : "a");
                  setJwtToken(tampered);
                  void verifyToken(tampered);
                }}
                className="min-h-[38px] px-3.5 rounded-lg border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-950 disabled:opacity-40"
              >
                Alter token
              </button>
            </div>

            {jwtResult && (
              <div className="text-xs space-y-1.5">
                <div className={jwtResult.valid ? "text-emerald-800 font-semibold flex items-center gap-1" : "text-rose-800 font-semibold flex items-center gap-1"}>
                  {jwtResult.valid ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Valid (all 7 checks passed)
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4" aria-hidden="true" /> Rejected: {jwtResult.error}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </details>
    </div>
  );
}

export default function SecurityPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-600 py-8">Loading guide...</div>}>
      <GuideContent />
    </Suspense>
  );
}
