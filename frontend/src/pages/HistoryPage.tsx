import { AlertCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import type { IncidentSummary } from "../api";
import { listIncidents } from "../api";
import { IncidentHistory } from "../components/IncidentHistory";

export function HistoryPage() {
  const navigate = useNavigate();
  const [history, setHistory] = useState<IncidentSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadHistory = async () => {
      setLoading(true);
      try {
        setHistory(await listIncidents());
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load incident history.");
      } finally {
        setLoading(false);
      }
    };
    void loadHistory();
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {error ? (
        <div className="mb-5 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
          <span>{error}</span>
        </div>
      ) : null}

      <IncidentHistory incidents={history} loading={loading} onSelect={(id) => navigate(`/analysis/${id}`)} />
    </div>
  );
}
