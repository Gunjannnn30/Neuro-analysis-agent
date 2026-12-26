export default function Loading() {
  return (
    <div className="max-w-2xl py-8 space-y-4 animate-pulse" aria-busy="true" aria-label="Loading page">
      <div className="h-8 w-56 rounded-lg bg-slate-200" />
      <div className="h-4 w-96 max-w-full rounded bg-slate-200/80" />
      <div className="mt-6 h-44 rounded-xl bg-white border border-slate-200" />
    </div>
  );
}
