import React from "react";
import { AlertOctagon, AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import type { InteractionSeverity, TriageLevel } from "@/lib/types";
import { cn } from "@/lib/utils";

export function TriageBadge({ level, className }: { level: TriageLevel; className?: string }) {
  const styles: Record<TriageLevel, { label: string; cls: string; icon: React.ReactNode }> = {
    emergency: {
      label: "Emergency",
      cls: "bg-rose-50 text-rose-800 border-rose-200",
      icon: <AlertOctagon className="h-3.5 w-3.5" />,
    },
    urgent: {
      label: "Urgent",
      cls: "bg-amber-50 text-amber-800 border-amber-200",
      icon: <AlertTriangle className="h-3.5 w-3.5" />,
    },
    routine: {
      label: "Routine",
      cls: "bg-emerald-50 text-emerald-800 border-emerald-200",
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    },
  };
  const cfg = styles[level];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border",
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
  const map: Record<InteractionSeverity, { label: string; cls: string; icon: React.ReactNode }> = {
    contraindicated: {
      label: "Contraindicated",
      cls: "bg-rose-100 text-rose-900 border-rose-300",
      icon: <AlertOctagon className="h-3 w-3" />,
    },
    severe: {
      label: "Severe",
      cls: "bg-orange-100 text-orange-900 border-orange-300",
      icon: <ShieldAlert className="h-3 w-3" />,
    },
    moderate: {
      label: "Moderate",
      cls: "bg-amber-50 text-amber-800 border-amber-200",
      icon: <AlertTriangle className="h-3 w-3" />,
    },
    minor: {
      label: "Minor",
      cls: "bg-sky-50 text-sky-800 border-sky-200",
      icon: <Info className="h-3 w-3" />,
    },
  };
  const cfg = map[severity];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border uppercase tracking-wide",
        cfg.cls,
        className
      )}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  );
}

export function HelpHint({ text }: { text: string }) {
  return (
    <p className="mt-1 text-xs text-slate-500 leading-relaxed flex items-start gap-1">
      <Info className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
      <span>{text}</span>
    </p>
  );
}
