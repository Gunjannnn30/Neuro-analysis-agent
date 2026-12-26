import React from "react";
import { AlertOctagon, AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import type { InteractionSeverity, TriageLevel } from "@/lib/types";
import { cn } from "@/lib/utils";

export function TriageBadge({
  level,
  className,
}: {
  level: TriageLevel;
  className?: string;
}) {
  const styles: Record<
    TriageLevel,
    { label: string; cls: string; icon: React.ReactNode }
  > = {
    emergency: {
      label: "Emergency",
      cls: "bg-rose-50 text-rose-900 border-rose-300",
      icon: <AlertOctagon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    urgent: {
      label: "Urgent",
      cls: "bg-amber-50 text-amber-900 border-amber-300",
      icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    routine: {
      label: "Routine",
      cls: "bg-emerald-50 text-emerald-900 border-emerald-300",
      icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
  };
  const cfg = styles[level];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap",
        cfg.cls,
        className
      )}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  );
}

export function SeverityBadge({
  severity,
  className,
}: {
  severity: InteractionSeverity;
  className?: string;
}) {
  const map: Record<
    InteractionSeverity,
    { label: string; cls: string; icon: React.ReactNode }
  > = {
    contraindicated: {
      label: "Do not combine",
      cls: "bg-rose-100 text-rose-950 border-rose-300",
      icon: <AlertOctagon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    severe: {
      label: "Serious risk",
      cls: "bg-orange-100 text-orange-950 border-orange-300",
      icon: <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    moderate: {
      label: "Use with caution",
      cls: "bg-amber-50 text-amber-900 border-amber-300",
      icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
    minor: {
      label: "Minor note",
      cls: "bg-sky-50 text-sky-900 border-sky-300",
      icon: <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
    },
  };
  const cfg = map[severity];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap",
        cfg.cls,
        className
      )}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  );
}

export function HelpHint({ text, id }: { text: string; id?: string }) {
  return (
    <p id={id} className="mt-1.5 text-xs text-slate-600 leading-relaxed flex items-start gap-1.5">
      <Info className="h-3.5 w-3.5 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
      <span>{text}</span>
    </p>
  );
}
