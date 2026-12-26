import React from "react";
import { AlertOctagon, AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import type { InteractionSeverity, TriageLevel } from "@/lib/types";
import { cn } from "@/lib/utils";

const TRIAGE: Record<TriageLevel, { label: string; cls: string; icon: React.ReactNode }> = {
  emergency: {
    label: "Emergency",
    cls: "badge-emergency",
    icon: <AlertOctagon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  urgent: {
    label: "Urgent",
    cls: "badge-urgent",
    icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  routine: {
    label: "Routine",
    cls: "badge-routine",
    icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
};

export function TriageBadge({
  level,
  className,
}: {
  level: TriageLevel;
  className?: string;
}) {
  const cfg = TRIAGE[level];
  return (
    <span className={cn("badge", cfg.cls, className)}>
      {cfg.icon}
      {cfg.label}
    </span>
  );
}

const SEVERITY: Record<
  InteractionSeverity,
  { label: string; cls: string; icon: React.ReactNode; style?: React.CSSProperties }
> = {
  contraindicated: {
    label: "Do not combine",
    cls: "badge-emergency",
    icon: <AlertOctagon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  severe: {
    label: "Serious risk",
    cls: "badge-urgent",
    icon: <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  moderate: {
    label: "Use with caution",
    cls: "badge",
    style: { background: "var(--amber-soft)", color: "var(--amber-ink)", borderColor: "var(--amber-line)" },
    icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
  minor: {
    label: "Minor note",
    cls: "badge",
    style: { background: "var(--sky-soft)", color: "#0b4e73", borderColor: "#c3ddec" },
    icon: <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
  },
};

export function SeverityBadge({
  severity,
  className,
}: {
  severity: InteractionSeverity;
  className?: string;
}) {
  const cfg = SEVERITY[severity];
  return (
    <span className={cn("badge", cfg.cls, className)} style={cfg.style}>
      {cfg.icon}
      {cfg.label}
    </span>
  );
}

export function HelpHint({ text, id }: { text: string; id?: string }) {
  return (
    <p id={id} className="field-hint flex items-start gap-1.5">
      <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
      <span>{text}</span>
    </p>
  );
}
