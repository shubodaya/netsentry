import { AlertCircle, ArrowRight, FileSearch, ListChecks, Network, ShieldAlert, Wrench } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import type { IncidentSummary, SourceType } from "../api";
import { analyseIncident, listIncidents } from "../api";
import { IncidentHistory } from "../components/IncidentHistory";
import { LogUpload } from "../components/LogUpload";
import { sampleLogs } from "../sampleLogs";

const workflow = [
  { label: "Ingest logs", icon: <FileSearch className="h-5 w-5" /> },
  { label: "Extract indicators", icon: <Network className="h-5 w-5" /> },
  { label: "Classify incident", icon: <ShieldAlert className="h-5 w-5" /> },
  { label: "Generate RCA", icon: <ListChecks className="h-5 w-5" /> },
  { label: "Recommend fixes", icon: <Wrench className="h-5 w-5" /> },
  { label: "Export report", icon: <ArrowRight className="h-5 w-5" /> },
];

export function InputPage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [rawLog, setRawLog] = useState("");
  const [sourceType, setSourceType] = useState<SourceType>("generic");
  const [selectedSample, setSelectedSample] = useState("");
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
      await refreshHistory();
      navigate(`/analysis/${result.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed.");
    } finally {
      setLoading(false);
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
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {error ? (
        <div className="mb-5 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">
        <div className="space-y-6">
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

          <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-panel">
            <h2 className="text-base font-semibold text-ink">How It Works</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {workflow.map((item) => (
                <div key={item.label} className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-teal-700 text-white">
                    {item.icon}
                  </span>
                  <span className="text-sm font-semibold text-zinc-800">{item.label}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <IncidentHistory
          incidents={history}
          loading={historyLoading}
          onSelect={(id) => navigate(`/analysis/${id}`)}
          compact
        />
      </div>
    </div>
  );
}
