import { Clock, Loader2, Search } from "lucide-react";
import { useMemo, useState } from "react";

import type { IncidentSummary, Severity } from "../api";
import { SeverityBadge } from "./SeverityBadge";

interface IncidentHistoryProps {
  incidents: IncidentSummary[];
  loading: boolean;
  onSelect: (id: number) => void;
  compact?: boolean;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

const severityOptions: Array<Severity | "all"> = ["all", "low", "medium", "high", "critical"];

export function IncidentHistory({ incidents, loading, onSelect, compact = false }: IncidentHistoryProps) {
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState<Severity | "all">("all");
  const [category, setCategory] = useState("all");

  const categories = useMemo(
    () => Array.from(new Set(incidents.map((incident) => incident.category))).sort(),
    [incidents],
  );

  const filteredIncidents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return incidents.filter((incident) => {
      const matchesSearch =
        !query ||
        incident.title.toLowerCase().includes(query) ||
        incident.source_type.toLowerCase().includes(query) ||
        incident.category.toLowerCase().includes(query);
      const matchesSeverity = severity === "all" || incident.severity === severity;
      const matchesCategory = category === "all" || incident.category === category;
      return matchesSearch && matchesSeverity && matchesCategory;
    });
  }, [category, incidents, search, severity]);

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-panel">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-ink">Incident History</h2>
          <p className="mt-1 text-sm text-zinc-600">Last 100 analyses with search and filters.</p>
        </div>
        {loading ? <Loader2 className="h-5 w-5 animate-spin text-signal" /> : <Clock className="h-5 w-5 text-zinc-500" />}
      </div>

      <div className={`mb-4 grid gap-3 ${compact ? "grid-cols-1" : "md:grid-cols-[minmax(0,1fr)_220px_170px]"}`}>
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search title, source, or category"
            className="h-10 w-full rounded-md border border-zinc-300 pl-9 pr-3 text-sm outline-none transition focus:border-signal focus:ring-2 focus:ring-teal-100"
          />
        </label>
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm outline-none transition focus:border-signal focus:ring-2 focus:ring-teal-100"
        >
          <option value="all">All categories</option>
          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          value={severity}
          onChange={(event) => setSeverity(event.target.value as Severity | "all")}
          className="h-10 rounded-md border border-zinc-300 bg-white px-3 text-sm outline-none transition focus:border-signal focus:ring-2 focus:ring-teal-100"
        >
          {severityOptions.map((item) => (
            <option key={item} value={item}>
              {item === "all" ? "All severities" : item}
            </option>
          ))}
        </select>
      </div>

      {incidents.length === 0 ? (
        <p className="rounded-md bg-zinc-50 p-4 text-sm text-zinc-600">No saved incidents yet.</p>
      ) : filteredIncidents.length === 0 ? (
        <p className="rounded-md bg-zinc-50 p-4 text-sm text-zinc-600">No incidents match the current filters.</p>
      ) : (
        <div className={`grid gap-3 ${compact ? "grid-cols-1" : "md:grid-cols-2 xl:grid-cols-3"}`}>
          {filteredIncidents.map((incident) => (
            <button
              key={incident.id}
              type="button"
              onClick={() => onSelect(incident.id)}
              className="rounded-lg border border-zinc-200 p-4 text-left transition hover:border-teal-300 hover:bg-teal-50/40"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="line-clamp-1 text-sm font-semibold text-ink">{incident.title}</p>
                  <p className="mt-1 text-xs text-zinc-500">{formatDate(incident.created_at)} | {incident.source_type}</p>
                </div>
                <SeverityBadge severity={incident.severity} />
              </div>
              <p className="mt-3 line-clamp-2 text-sm text-zinc-600">{incident.category}</p>
              <p className="mt-3 text-xs font-semibold text-signal">{incident.confidence_score}% confidence</p>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
