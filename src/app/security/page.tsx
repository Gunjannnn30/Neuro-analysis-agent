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

function SecurityAndGuideContent() {
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<"security" | "jwt" | "glossary">("security");

  // Prompt Injection Lab state
  const [payload, setPayload] = useState(SECURITY_TEST_PRESETS[0].payload);
  const [scanResult, setScanResult] = useState<SecurityScanResult | null>(null);
  const [scanning, setScanning] = useState(false);

  // JWT Lab state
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
    const target = text ?? payload;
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
    setJwtActionMsg("Fresh HS256 JWT signed with a 24-hour expiration and unique JTI.");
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
    setJwtActionMsg("Token JTI added to server revocation blacklist — re-verify to watch Layer 7 block it.");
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Security Lab &amp; Plain-English Glossary
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Inspect how NeuroAnalysis Agent protects AI prompts and API endpoints — and look up any medical or engineering term in simple words.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setTab("security")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === "security"
              ? "bg-teal-700 text-white"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <ShieldCheck className="h-4 w-4" /> 16-Layer Injection Guard
        </button>
        <button
          type="button"
          onClick={() => setTab("jwt")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === "jwt"
              ? "bg-teal-700 text-white"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <KeyRound className="h-4 w-4" /> 7-Layer JWT Auth
        </button>
        <button
          type="button"
          onClick={() => setTab("glossary")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === "glossary"
              ? "bg-teal-700 text-white"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <BookOpen className="h-4 w-4" /> Clinical &amp; Tech Glossary
        </button>
      </div>

      {/* Tab 1: Prompt Injection Lab */}
      {tab === "security" && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                Click an Attack Preset to Test Live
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
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-50 border border-slate-200 text-slate-700 hover:bg-teal-50 hover:border-teal-300"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={3}
              value={payload}
              onChange={(e) => setPayload(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              type="button"
              disabled={scanning}
              onClick={() => void runScan()}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4" />
              Scan Input Through All 16 Layers
            </button>

            {scanResult && (
              <div className="space-y-4 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  {scanResult.is_flagged ? (
                    <span className="inline-flex items-center gap-1.5 text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full text-xs">
                      <ShieldAlert className="h-4 w-4" />
                      Risk: {scanResult.risk_level.toUpperCase()} — {scanResult.detections.length} pattern(s) redacted
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs">
                      <CheckCircle2 className="h-4 w-4" />
                      Safe — No prompt injection or markup threats detected
                    </span>
                  )}
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-500 mb-1">
                    Sanitized Output Passed to Clinical Engine:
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
                        className="rounded-lg bg-amber-50/70 border border-amber-200 p-3 text-xs"
                      >
                        <div className="font-semibold text-amber-900">
                          Layer {d.layer_id}: {d.layer_name} ({d.category})
                        </div>
                        <div className="text-amber-800 mt-0.5">
                          Matched: <code className="bg-amber-100 px-1 rounded">{d.matched_text}</code> — {d.explanation}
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
              All {SECURITY_LAYERS.length} Defense Layers
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {SECURITY_LAYERS.map((layer) => (
                <div
                  key={layer.id}
                  className="rounded-lg border border-slate-100 bg-slate-50 p-3 flex items-start gap-2.5"
                >
                  <span className="w-6 h-6 rounded-md bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                    {layer.id}
                  </span>
                  <div>
                    <div className="font-semibold text-slate-900">
                      {layer.name}{" "}
                      <span className="text-[10px] font-medium text-slate-500">
                        · {layer.category}
                      </span>
                    </div>
                    <p className="text-slate-600 mt-0.5">{layer.explanation}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: JWT Inspector */}
      {tab === "jwt" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
          <div className="text-sm text-slate-600">
            Test our <strong>7-layer HS256 JWT verification pipeline</strong>: mint a real signed token, verify all 7 security checks, tamper with a character to trigger Layer 2 signature rejection, or revoke the token ID (JTI) to trigger Layer 7 blacklist rejection.
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void mintToken()}
              className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800"
            >
              1. Mint Demo JWT (HS256)
            </button>
            <button
              type="button"
              disabled={!jwtToken}
              onClick={() => void verifyToken()}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 disabled:opacity-40"
            >
              2. Verify Token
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
              className="px-4 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold hover:bg-amber-100 disabled:opacity-40"
            >
              Tamper Signature
            </button>
            <button
              type="button"
              disabled={!jwtToken}
              onClick={() => void revokeToken()}
              className="px-4 py-2 rounded-lg border border-rose-300 bg-rose-50 text-rose-900 text-xs font-semibold hover:bg-rose-100 disabled:opacity-40"
            >
              Revoke Token (JTI)
            </button>
          </div>

          {jwtActionMsg && (
            <p className="text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg px-3 py-2">
              {jwtActionMsg}
            </p>
          )}

          <textarea
            rows={3}
            placeholder="Click 'Mint Demo JWT (HS256)' or paste any JWT here..."
            value={jwtToken}
            onChange={(e) => setJwtToken(e.target.value)}
            className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />

          {jwtResult && (
            <div className="space-y-3">
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                  jwtResult.valid
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-rose-50 text-rose-800 border border-rose-200"
                }`}
              >
                {jwtResult.valid ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> VALID — All 7 layers passed
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4" /> REJECTED — {jwtResult.error}
                  </>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                {jwtResult.checks.map((chk) => (
                  <div
                    key={chk.layer}
                    className={`rounded-lg border p-3 flex items-start gap-2 ${
                      chk.passed
                        ? "bg-emerald-50/50 border-emerald-200"
                        : "bg-rose-50 border-rose-200"
                    }`}
                  >
                    {chk.passed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="font-semibold text-slate-900">
                        Layer {chk.layer}: {chk.name}
                      </div>
                      <div className="text-slate-600 mt-0.5 break-all">{chk.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Interactive Glossary */}
      {tab === "glossary" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search terms (e.g., ICD-10, JWT, Serotonin, Cache)..."
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {["All", "Clinical", "AI & Safety", "Security", "Engineering"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setGlossaryCat(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                    glossaryCat === cat
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredGlossary.map((entry) => (
              <div
                key={entry.term}
                className="bg-white rounded-xl border border-slate-200 p-5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{entry.term}</h3>
                  <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 shrink-0">
                    {entry.category}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-700">{entry.short}</p>
                <p className="text-xs text-slate-600 leading-relaxed">{entry.detail}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function SecurityPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-sm text-slate-500">
          Loading security lab &amp; glossary...
        </div>
      }
    >
      <SecurityAndGuideContent />
    </Suspense>
  );
}
