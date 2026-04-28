import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import type { IncidentAnalysis } from "../api";
import { getIncident } from "../api";
import { IncidentResult } from "../components/IncidentResult";

export function AnalysisPage() {
  const { id } = useParams();
  const [incident, setIncident] = useState<IncidentAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadIncident = async () => {
      setLoading(true);
      setError("");
      try {
        if (!id) {
          throw new Error("Missing incident id.");
        }
        setIncident(await getIncident(Number(id)));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load incident.");
      } finally {
        setLoading(false);
      }
    };

    void loadIncident();
  }, [id]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <Link
        to="/"
        className="mb-5 inline-flex h-10 items-center gap-2 rounded-md border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Analyse Another Log
      </Link>

      {loading ? (
        <div className="flex min-h-[420px] items-center justify-center rounded-lg border border-zinc-200 bg-white shadow-panel">
          <Loader2 className="h-8 w-8 animate-spin text-signal" />
        </div>
      ) : error ? (
        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
          <span>{error}</span>
        </div>
      ) : (
        <IncidentResult incident={incident} />
      )}
    </div>
  );
}
