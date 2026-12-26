"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  KeyRound,
  Search,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { GLOSSARY_ENTRIES } from "@/lib/glossary";
import { SECURITY_LAYERS, SECURITY_TEST_PRESETS } from "@/lib/sanitizer";
import type { SecurityScanResult } from "@/lib/types";
import type { TokenVerificationResult } from "@/lib/auth";

type TabId = "glossary" | "security" | "jwt";

function SecurityAndGuideContent() {
  const searchParams = useSearchParams();
  // Default to the calm Plain-English Guide so first-time users never land in a pentest lab
  const [tab, setTab] = useState<TabId>("glossary");

  // Input Safety Lab state
  const [payload, setPayload] = useState("");
  const [scanResult, setScanResult] = useState<SecurityScanResult | null>(null);
  const [scanning, setScanning] = useState(false);

  // JWT Auth Lab state
  const [jwtToken, setJwtToken] = useState("");
  const [jwtResult, setJwtResult] = useState<TokenVerificationResult | null>(null);
  const [jwtActionMsg, setJwtActionMsg] = useState<string | null>(null);

  // Glossary state
  const [glossaryQuery, setGlossaryQuery] = useState("");
  const [glossaryCat, setGlossaryCat] = useState<string>("All");

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t === "glossary" || t === "jwt" || t === "security") {
      setTab(t);
    }
  }, [searchParams]);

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
    setJwtActionMsg(null);
    const res = await fetch("/api/v1/auth/demo-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: "demo-clinician" }),
    });
    const data = await res.json();
    setJwtToken(data.access_token);
    setJwtResult(data.inspection);
    setJwtActionMsg("Created a fresh HS256 token valid for 24 hours.");
  };

  const verifyToken = async (override?: string) => {
    const token = override ?? jwtToken;
    if (!token) return;
    setJwtActionMsg(null);
    const res = await fetch("/api/v1/auth/demo-token", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    setJwtResult((await res.json()) as TokenVerificationResult);
  };

  const revokeToken = async () => {
    if (!jwtToken) return;
    await fetch("/api/v1/auth/demo-token", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: jwtToken }),
    });
    setJwtActionMsg("Token ID revoked — check Layer 7 below.");
    await verifyToken();
  };

  const filteredGlossary = GLOSSARY_ENTRIES.filter((entry) => {
    if (glossaryCat !== "All" && entry.category !== glossaryCat) return false;
    const q = glossaryQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      entry.term.toLowerCase().includes(q) ||
      entry.short.toLowerCase().includes(q) ||
      entry.detail.toLowerCase().includes(q)
    );
  });

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    {
      id: "glossary",
      label: "Plain-English guide",
      icon: <BookOpen className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "security",
      label: "Input safety lab",
      icon: <ShieldCheck className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "jwt",
      label: "API auth lab",
      icon: <KeyRound className="h-4 w-4" aria-hidden="true" />,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Guide &amp; safety details
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Simple definitions for every medical and technical word used in this app, plus optional developer labs showing how inputs and APIs are protected.
        </p>
      </div>

      {/* Accessible Tabs */}
      <div
        role="tablist"
        aria-label="Guide sections"
        className="flex flex-wrap gap-2 border-b border-slate-200 pb-3"
      >
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`panel-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? "bg-teal-700 text-white"
                  : "bg-white border border-slate-300 text-slate-800 hover:bg-slate-50"
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1 (Default): Plain-English Guide & Glossary */}
      {tab === "glossary" && (
        <div
          id="panel-glossary"
          role="tabpanel"
          aria-labelledby="tab-glossary"
          className="space-y-5"
        >
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-md">
              <label htmlFor="glossary-search" className="sr-only">
                Search definitions
              </label>
              <Search className="h-4 w-4 text-slate-500 absolute left-3 top-3" aria-hidden="true" />
              <input
                id="glossary-search"
                type="text"
                placeholder="Search terms (e.g., DDx, triage, confidence, JWT)..."
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by topic">
              {["All", "Clinical", "AI & Safety", "Security", "Engineering"].map((cat) => {
                const active = glossaryCat === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setGlossaryCat(cat)}
                    className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold border transition-colors ${
                      active
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredGlossary.length === 0 ? (
            <div className="bg-white rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-600">
              No definitions matched “{glossaryQuery}”. Try another keyword.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredGlossary.map((entry) => (
                <div
                  key={entry.term}
                  className="bg-white rounded-xl border border-slate-200 p-5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-sm font-semibold text-slate-900">{entry.term}</h2>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-teal-50 text-teal-900 border border-teal-200 shrink-0">
                      {entry.category}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-800 leading-relaxed">
                    {entry.short}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">{entry.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Developer Input Safety Lab */}
      {tab === "security" && (
        <div
          id="panel-security"
          role="tabpanel"
          aria-labelledby="tab-security"
          className="space-y-6"
        >
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <p className="text-sm text-slate-700 leading-relaxed">
              Before any typed note is analyzed, <strong>16 automatic safety rules</strong> check for hidden commands (prompt injection) or unsafe web scripts (XSS) and replace risky fragments with <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">[REDACTED]</code>.
            </p>

            <div>
              <div className="text-xs font-semibold text-slate-700 mb-2">
                Try an example test message:
              </div>
              <div className="flex flex-wrap gap-2">
                {SECURITY_TEST_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setPayload(p.payload);
                      void runScan(p.payload);
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-50 border border-slate-200 text-slate-800 hover:bg-teal-50 hover:border-teal-300"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="scan-input" className="block text-sm font-medium text-slate-800 mb-1.5">
                Test message
              </label>
              <textarea
                id="scan-input"
                rows={3}
                placeholder="Type or paste text to test, or select an example button above..."
                value={payload}
                onChange={(e) => setPayload(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <button
              type="button"
              disabled={scanning || !payload.trim()}
              onClick={() => void runScan()}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              {scanning ? "Checking..." : "Run safety check"}
            </button>

            {scanResult && (
              <div className="space-y-4 pt-3 border-t border-slate-100" aria-live="polite">
                <div>
                  {scanResult.is_flagged ? (
                    <span className="inline-flex items-center gap-1.5 text-amber-950 bg-amber-50 border border-amber-300 px-3 py-1 rounded-full text-xs font-semibold">
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                      Risk: {scanResult.risk_level.toUpperCase()} — {scanResult.detections.length} item(s) redacted
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-emerald-950 bg-emerald-50 border border-emerald-300 px-3 py-1 rounded-full text-xs font-semibold">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Safe — no threats detected
                    </span>
                  )}
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-700 mb-1">
                    Cleaned output passed to the reasoning engine:
                  </div>
                  <div className="rounded-lg bg-slate-900 text-emerald-300 font-mono text-xs p-3 break-words">
                    {scanResult.sanitized_text || "(empty)"}
                  </div>
                </div>

                {scanResult.detections.length > 0 && (
                  <div className="space-y-2">
                    {scanResult.detections.map((d, i) => (
                      <div
                        key={`${d.layer_id}-${i}`}
                        className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs"
                      >
                        <div className="font-semibold text-amber-950">
                          Rule {d.layer_id}: {d.layer_name} ({d.category})
                        </div>
                        <div className="text-amber-900 mt-0.5">
                          Removed: <code className="bg-amber-100 px-1 rounded">{d.matched_text}</code> — {d.explanation}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-3">
              All {SECURITY_LAYERS.length} input safety rules
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {SECURITY_LAYERS.map((layer) => (
                <div
                  key={layer.id}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 flex items-start gap-2.5"
                >
                  <span className="w-6 h-6 rounded-md bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    {layer.id}
                  </span>
                  <div>
                    <div className="font-semibold text-slate-900">
                      {layer.name}
                    </div>
                    <div className="text-[11px] font-medium text-teal-800 mt-0.5">
                      {layer.category}
                    </div>
                    <p className="text-slate-700 mt-1 leading-relaxed">{layer.explanation}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Developer API Auth Lab */}
      {tab === "jwt" && (
        <div
          id="panel-jwt"
          role="tabpanel"
          aria-labelledby="tab-jwt"
          className="bg-white rounded-xl border border-slate-200 p-6 space-y-5"
        >
          <p className="text-sm text-slate-700 leading-relaxed">
            Optional developer sandbox demonstrating how API calls signed with a <strong>JWT (HS256)</strong> pass through 7 verification checks. Create a test token, verify it, alter a character to test tampering protection, or revoke it.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void mintToken()}
              className="min-h-[40px] px-4 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
            >
              1. Create test token
            </button>
            <button
              type="button"
              disabled={!jwtToken}
              onClick={() => void verifyToken()}
              className="min-h-[40px] px-4 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 disabled:opacity-40"
            >
              2. Verify token
            </button>
            <button
              type="button"
              disabled={!jwtToken}
              onClick={() => {
                const tampered =
                  jwtToken.slice(0, -2) + (jwtToken.endsWith("a") ? "b" : "a");
                setJwtToken(tampered);
                void verifyToken(tampered);
              }}
              className="min-h-[40px] px-4 rounded-lg border border-amber-300 bg-amber-50 text-amber-950 text-xs font-semibold hover:bg-amber-100 disabled:opacity-40"
            >
              Alter signature
            </button>
            <button
              type="button"
              disabled={!jwtToken}
              onClick={() => void revokeToken()}
              className="min-h-[40px] px-4 rounded-lg border border-rose-300 bg-rose-50 text-rose-950 text-xs font-semibold hover:bg-rose-100 disabled:opacity-40"
            >
              Revoke token
            </button>
          </div>

          {jwtActionMsg && (
            <p className="text-xs font-medium text-teal-900 bg-teal-50 border border-teal-200 rounded-lg px-3.5 py-2.5">
              {jwtActionMsg}
            </p>
          )}

          <div>
            <label htmlFor="jwt-input" className="block text-sm font-medium text-slate-800 mb-1.5">
              Signed token value
            </label>
            <textarea
              id="jwt-input"
              rows={3}
              placeholder="Select “Create test token” above or paste an existing token..."
              value={jwtToken}
              onChange={(e) => setJwtToken(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs bg-slate-50 text-slate-900"
            />
          </div>

          {jwtResult && (
            <div className="space-y-3" aria-live="polite">
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                  jwtResult.valid
                    ? "bg-emerald-50 text-emerald-900 border border-emerald-300"
                    : "bg-rose-50 text-rose-900 border border-rose-300"
                }`}
              >
                {jwtResult.valid ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Valid — all 7 checks passed
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4" aria-hidden="true" /> Rejected — {jwtResult.error}
                  </>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                {jwtResult.checks.map((chk) => (
                  <div
                    key={chk.layer}
                    className={`rounded-lg border p-3 flex items-start gap-2 ${
                      chk.passed
                        ? "bg-emerald-50 border-emerald-200"
                        : "bg-rose-50 border-rose-200"
                    }`}
                  >
                    {chk.passed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <div>
                      <div className="font-semibold text-slate-900">
                        Check {chk.layer}: {chk.name}
                      </div>
                      <div className="text-slate-700 mt-0.5 break-all">{chk.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function SecurityPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-sm text-slate-600">
          Loading guide...
        </div>
      }
    >
      <SecurityAndGuideContent />
    </Suspense>
  );
}
