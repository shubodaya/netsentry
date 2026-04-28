import type { Severity } from "../api";

interface SeverityBadgeProps {
  severity: Severity;
}

const styles: Record<Severity, string> = {
  low: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  medium: "bg-amber-50 text-amber-800 ring-amber-200",
  high: "bg-orange-50 text-orange-800 ring-orange-200",
  critical: "bg-rose-50 text-rose-800 ring-rose-200",
};

export function SeverityBadge({ severity }: SeverityBadgeProps) {
  return (
    <span className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold uppercase ring-1 ${styles[severity]}`}>
      {severity}
    </span>
  );
}
