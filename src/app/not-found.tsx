import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="max-w-lg py-14 space-y-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-teal-800">
        404 — Page not found
      </p>
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">
        We could not find that page
      </h1>
      <p className="text-sm text-slate-600 leading-relaxed">
        The link may be outdated or mistyped. Return to the home page or jump straight to the symptom assessment.
      </p>
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Link
          href="/"
          className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-lg bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to home
        </Link>
        <Link
          href="/assess"
          className="inline-flex items-center min-h-[44px] px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50"
        >
          Start assessment
        </Link>
      </div>
    </div>
  );
}
