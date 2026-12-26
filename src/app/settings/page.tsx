"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { useAiSettings } from "@/components/AiSettingsContext";

export default function SettingsPage() {
  const {
    apiKey,
    enabled,
    selectedModel,
    testStatus,
    statusMessage,
    setApiKey,
    setEnabled,
    setSelectedModel,
    setTestFeedback,
    clearKey,
  } = useAiSettings();
  const [showKey, setShowKey] = useState(false);

  const hasKey = apiKey.trim().length > 0;

  const handleTest = async () => {
    if (!hasKey) {
      setTestFeedback("error", "Enter a Google Gemini API key first.");
      return;
    }

    setTestFeedback("testing", null);
    try {
      const headers: Record<string, string> = {
        "x-gemini-api-key": apiKey.trim(),
      };
      if (selectedModel) {
        headers["x-gemini-model"] = selectedModel;
      }
      const res = await fetch("/api/v1/ai/test", {
        method: "POST",
        headers,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        model?: string;
        message?: string;
      };
      if (res.ok && data.ok) {
        if (data.model) setSelectedModel(data.model);
        setTestFeedback(
          "connected",
          data.message || "Connected to Google Gemini."
        );
      } else {
        setSelectedModel(null);
        setTestFeedback(
          "error",
          data.message || "Could not verify this key. Check it and try again."
        );
      }
    } catch {
      setTestFeedback(
        "error",
        "Network error while testing connection. Please try again."
      );
    }
  };

  return (
    <div className="container page page-narrow stack">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow mb-3">AI layer</p>
          <h1 className="h1">The AI layer reads your words</h1>
          <p className="lede mt-2">
            The built-in engine scores conditions by matching the words you use. That is fast, free and
            predictable, and it is still keyword matching: it misses how you phrased something and it cannot
            reason about a detail it was never written for. Adding your own Google Gemini key puts a language
            model on top of the same rules. It reads the whole description, weighs the details against each
            other, and writes the reasoning in sentences you can follow.
          </p>
        </div>
        <span
          className={
            enabled && hasKey
              ? "badge badge-routine shrink-0"
              : testStatus === "error"
                ? "badge badge-emergency shrink-0"
                : "badge badge-neutral shrink-0"
          }
        >
          {enabled && hasKey
            ? "Active for session"
            : testStatus === "connected"
              ? "Connected (off)"
              : testStatus === "error"
                ? "Needs attention"
                : "Rule-based only"}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card card-pad stack-sm">
          <p className="h3">Without a key</p>
          <ul className="stack-sm text-sm" style={{ color: "var(--text-2)" }}>
            <li>The ranking comes from keyword rules only, so it is coarser.</li>
            <li>Wording that the rules do not expect can slip past them.</li>
            <li>The reasoning is a fixed template, not an answer about your case.</li>
          </ul>
        </div>
        <div className="card card-pad stack-sm">
          <p className="h3">With your key</p>
          <ul className="stack-sm text-sm" style={{ color: "var(--text-2)" }}>
            <li>The whole description is read, not just matched words.</li>
            <li>Details are weighed against each other before the ranking is written.</li>
            <li>The reasoning explains your case in plain sentences.</li>
          </ul>
        </div>
      </div>

      <div className="card card-pad stack-sm" style={{ background: "var(--rose-soft)", borderColor: "var(--rose-line)" }}>
        <p className="h3">What does not change with a key</p>
        <p>
          Emergency checks, medicine-conflict checks and the 85% confidence cap run in this app&rsquo;s own code,
          before and after the AI call. The AI layer cannot lift a score above 85%, cannot hide a warning sign
          and cannot change the urgency level on its own. If Google fails or times out, the rule-based result is
          what you get, and the page says so.
        </p>
      </div>

      <h2 className="h2">Add your key</h2>

      {/* Consent & Session-Only Privacy Notice */}
      <div className="card card-pad stack-sm">
        <p className="h3 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-teal-700 shrink-0" aria-hidden="true" />
          Privacy &amp; consent
        </p>
        <p>
          <strong>Session memory only:</strong> Your key is kept only in browser memory while this tab stays open. It is never saved to localStorage, cookies, URLs, analytics, or server logs, and clears automatically when you reload or close the page.
        </p>
        <p>
          <strong>Sending data to Google:</strong> If you turn AI enhancement on, the symptom and case text you submit is sent over HTTPS through this app server to Google Gemini for processing. Emergency checks, medicine-conflict checks, and the 85% confidence limit stay enforced.
        </p>
      </div>

      {/* Key Configuration Form */}
      <div className="card bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-5">
        <div>
          <label htmlFor="gemini-key-input" className="block text-sm font-medium text-slate-800 mb-1.5">
            Google Gemini API key
          </label>
          <div className="flex gap-2">
            <input
              id="gemini-key-input"
              type={showKey ? "text" : "password"}
              autoComplete="off"
              spellCheck={false}
              placeholder="Paste your key for this session only"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="field flex-1 min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400"
            />
            <button
              type="button"
              aria-label={showKey ? "Hide API key" : "Show API key"}
              aria-pressed={showKey}
              onClick={() => setShowKey((prev) => !prev)}
              className="btn btn-secondary inline-flex items-center justify-center w-11 h-11 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 shrink-0"
            >
              {showKey ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <p className="mt-1.5 text-xs text-slate-600">
            Keys are masked by default and redacted from errors. Testing automatically selects an active Gemini model available to your key.
            {selectedModel ? (
              <>
                {" "}Active model: <code className="bg-slate-100 px-1 rounded text-slate-800">{selectedModel}</code>
              </>
            ) : null}
          </p>
        </div>

        {/* Enable / Disable Toggle */}
        <label className="flex items-start gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={enabled && hasKey}
            disabled={!hasKey}
            onChange={(e) => setEnabled(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600 disabled:opacity-40"
          />
          <span className="text-sm leading-snug">
            <span className="font-medium text-slate-900 block">
              Enable AI enhancement for this session
            </span>
            <span className="text-xs text-slate-600 block mt-0.5">
              {hasKey
                ? "I understand that entered case text will be sent to Google Gemini when enabled. If Google fails, the app falls back to rule-based analysis."
                : "Enter a key above to enable this option."}
            </span>
          </span>
        </label>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            disabled={!hasKey || testStatus === "testing"}
            onClick={() => void handleTest()}
            className="btn btn-primary inline-flex items-center gap-2 min-h-[42px] px-4 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 disabled:opacity-50"
          >
            {testStatus === "testing" && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            Test connection
          </button>

          <button
            type="button"
            disabled={!hasKey && !enabled}
            onClick={() => {
              clearKey();
              setShowKey(false);
            }}
            className="btn btn-secondary inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-rose-50 hover:text-rose-800 hover:border-rose-200 disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Clear key
          </button>
        </div>

        {/* Status Feedback */}
        {statusMessage && (
          <div
            role="status"
            aria-live="polite"
            className={
              testStatus === "connected"
                ? "rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-950 flex items-start gap-2"
                : testStatus === "error"
                  ? "rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-950 flex items-start gap-2"
                  : "rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-800"
            }
          >
            {testStatus === "connected" && (
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            {testStatus === "error" && (
              <XCircle className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span>{statusMessage}</span>
          </div>
        )}
      </div>

      <p className="text-sm text-slate-700">
        Ready to try it?{" "}
        <Link href="/assess" className="font-medium text-teal-800 underline underline-offset-4">
          Open symptom assessment
        </Link>
      </p>

      {/* Developer Server-Side Env Instructions */}
      <details className="disclosure border-t pt-4">
        <summary className="disclosure-summary cursor-pointer inline-flex items-center gap-2 min-h-[40px] text-sm font-medium text-slate-800 hover:text-teal-800">
          <span>For developers: server-side GEMINI_API_KEY setup</span>
          <ChevronDown
            className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="mt-3 space-y-2.5 text-xs text-slate-700 leading-relaxed">
          <p>
            To enable Gemini server-side without asking visitors for a key, set <code className="bg-slate-100 px-1 rounded">GEMINI_API_KEY</code> (and optionally <code className="bg-slate-100 px-1 rounded">GEMINI_MODEL</code>, defaulting to <code className="bg-slate-100 px-1 rounded">gemini-3.5-flash-lite</code> with automatic model discovery fallback) in your host environment or local <code className="bg-slate-100 px-1 rounded">.env.local</code>.
          </p>
          <pre className="rounded-lg bg-slate-900 text-slate-100 p-3 overflow-x-auto font-mono text-[11px]">
{`GEMINI_API_KEY=your_server_key_here
GEMINI_MODEL=gemini-3.5-flash-lite`}
          </pre>
          <p>
            Never commit <code className="bg-slate-100 px-1 rounded">.env.local</code> or real secrets to Git. The server sends the key using the <code className="bg-slate-100 px-1 rounded">x-goog-api-key</code> HTTP header, redacts error messages, enforces the 85% cap, and falls back to the built-in rule engine if a call fails.
          </p>
        </div>
      </details>
    </div>
  );
}
