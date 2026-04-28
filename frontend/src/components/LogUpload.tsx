import { FileUp, Play, RotateCcw } from "lucide-react";
import type { ChangeEvent } from "react";

import type { SourceType } from "../api";
import { sampleLogs } from "../sampleLogs";

interface LogUploadProps {
  title: string;
  rawLog: string;
  sourceType: SourceType;
  selectedSample: string;
  loading: boolean;
  onTitleChange: (value: string) => void;
  onRawLogChange: (value: string) => void;
  onSourceTypeChange: (value: SourceType) => void;
  onSampleChange: (value: string) => void;
  onAnalyse: () => void;
  onReset: () => void;
}

const sourceTypes: SourceType[] = ["generic", "sonicwall", "fortinet", "cisco", "windows", "linux"];

export function LogUpload({
  title,
  rawLog,
  sourceType,
  selectedSample,
  loading,
  onTitleChange,
  onRawLogChange,
  onSourceTypeChange,
  onSampleChange,
  onAnalyse,
  onReset,
}: LogUploadProps) {
  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      onRawLogChange(String(reader.result ?? ""));
      if (!title) {
        onTitleChange(file.name.replace(/\.[^.]+$/, ""));
      }
    };
    reader.readAsText(file);
  };

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-panel">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-ink">Incident Input</h2>
          <p className="mt-1 text-sm text-zinc-600">Paste device logs, select a sample, or load a local text file.</p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-9 items-center gap-2 rounded-md border border-zinc-300 px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-semibold uppercase text-zinc-500">Incident title</span>
          <input
            value={title}
            onChange={(event) => onTitleChange(event.target.value)}
            placeholder="Optional title"
            className="mt-1 h-11 w-full rounded-md border border-zinc-300 px-3 text-sm outline-none transition focus:border-signal focus:ring-2 focus:ring-teal-100"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase text-zinc-500">Source type</span>
          <select
            value={sourceType}
            onChange={(event) => onSourceTypeChange(event.target.value as SourceType)}
            className="mt-1 h-11 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm outline-none transition focus:border-signal focus:ring-2 focus:ring-teal-100"
          >
            {sourceTypes.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
        <label className="block">
          <span className="text-xs font-semibold uppercase text-zinc-500">Sample log</span>
          <select
            value={selectedSample}
            onChange={(event) => onSampleChange(event.target.value)}
            className="mt-1 h-11 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm outline-none transition focus:border-signal focus:ring-2 focus:ring-teal-100"
          >
            <option value="">Select a sample incident</option>
            {sampleLogs.map((sample) => (
              <option key={sample.id} value={sample.id}>
                {sample.name}
              </option>
            ))}
          </select>
        </label>

        <label className="mt-5 inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-zinc-300 px-4 text-sm font-medium text-zinc-700 hover:bg-zinc-50">
          <FileUp className="h-4 w-4" />
          Load file
          <input type="file" accept=".log,.txt,text/plain" onChange={handleFileChange} className="sr-only" />
        </label>
      </div>

      <label className="mt-4 block">
        <span className="text-xs font-semibold uppercase text-zinc-500">Raw log text</span>
        <textarea
          value={rawLog}
          onChange={(event) => onRawLogChange(event.target.value)}
          rows={16}
          spellCheck={false}
          placeholder="Paste firewall, VPN, DNS, DHCP, routing, IDS/IPS, or connectivity logs here."
          className="mt-1 min-h-[320px] w-full resize-y rounded-md border border-zinc-300 bg-zinc-950 p-4 font-mono text-sm leading-6 text-zinc-100 outline-none transition placeholder:text-zinc-500 focus:border-signal focus:ring-2 focus:ring-teal-100"
        />
      </label>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-zinc-500">{rawLog.trim().split(/\s+/).filter(Boolean).length.toLocaleString()} words loaded</p>
        <button
          type="button"
          onClick={onAnalyse}
          disabled={loading || rawLog.trim().length < 10}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-signal px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-zinc-300"
        >
          <Play className="h-4 w-4" />
          {loading ? "Analysing..." : "Analyse Incident"}
        </button>
      </div>
    </section>
  );
}
