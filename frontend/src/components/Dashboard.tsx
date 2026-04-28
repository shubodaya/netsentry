import { Activity, AlertCircle, Database, ShieldCheck, Wifi } from "lucide-react";
import { useEffect, useState } from "react";

import type { IncidentAnalysis, IncidentSummary, SourceType } from "../api";
import { analyseIncident, getIncident, listIncidents } from "../api";
import { sampleLogs } from "../sampleLogs";
import { IncidentHistory } from "./IncidentHistory";
import { IncidentResult } from "./IncidentResult";
import { LogUpload } from "./LogUpload";

export function Dashboard() {
  const [title, setTitle] = useState("");
  const [rawLog, setRawLog] = useState("");
  const [sourceType, setSourceType] = useState<SourceType>("generic");
  const [selectedSample, setSelectedSample] = useState("");
  const [incident, setIncident] = useState<IncidentAnalysis | null>(null);
  const [history, setHistory] = useState<IncidentSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState("");

  const refreshHistory = async () => {
    setHistoryLoading(true);
    try {
      setHistory(await listIncidents());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load incident history.");
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    void refreshHistory();
  }, []);

  const handleSampleChange = (sampleId: string) => {
    setSelectedSample(sampleId);
    const sample = sampleLogs.find((item) => item.id === sampleId);
    if (!sample) {
      return;
    }
    setTitle(sample.title);
    setRawLog(sample.content);
    setSourceType(sample.sourceType);
    setError("");
  };

  const handleAnalyse = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await analyseIncident({
        title: title || undefined,
        raw_log: rawLog,
        source_type: sourceType,
      });
      setIncident(result);
      await refreshHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectIncident = async (id: number) => {
    setError("");
    try {
      setIncident(await getIncident(id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load incident.");
    }
  };

  const handleReset = () => {
    setTitle("");
    setRawLog("");
    setSourceType("generic");
    setSelectedSample("");
    setError("");
  };

  return (
    <main className="min-h-screen bg-[#f7f8fb] text-ink">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-teal-700 text-white">
                  <ShieldCheck className="h-6 w-6" />
                </span>
                <div>
                  <h1 className="text-2xl font-bold text-ink">NetSentry</h1>
                  <p className="mt-1 text-sm text-zinc-600">AI-ready network incident triage for firewall, VPN, DNS, DHCP, routing, and connectivity logs.</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:min-w-[420px]">
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase text-zinc-500">
                  <Activity className="h-4 w-4 text-signal" />
                  Offline
                </div>
                <p className="mt-2 text-lg font-semibold text-ink">Rule-based</p>
              </div>
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase text-zinc-500">
                  <Database className="h-4 w-4 text-signal" />
                  SQLite
                </div>
                <p className="mt-2 text-lg font-semibold text-ink">{history.length}</p>
              </div>
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase text-zinc-500">
                  <Wifi className="h-4 w-4 text-signal" />
                  API
                </div>
                <p className="mt-2 text-lg font-semibold text-ink">FastAPI</p>
              </div>
            </div>
          </div>

          {error ? (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
              <span>{error}</span>
            </div>
          ) : null}
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(420px,0.95fr)] lg:px-8">
        <LogUpload
          title={title}
          rawLog={rawLog}
          sourceType={sourceType}
          selectedSample={selectedSample}
          loading={loading}
          onTitleChange={setTitle}
          onRawLogChange={setRawLog}
          onSourceTypeChange={setSourceType}
          onSampleChange={handleSampleChange}
          onAnalyse={handleAnalyse}
          onReset={handleReset}
        />
        <IncidentResult incident={incident} />
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
        <IncidentHistory incidents={history} loading={historyLoading} onSelect={handleSelectIncident} />
      </div>
    </main>
  );
}
