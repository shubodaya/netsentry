import {
  AlertTriangle,
  Check,
  Clipboard,
  Download,
  FileText,
  Network,
  Server,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";

import type { IncidentAnalysis } from "../api";
import { reportUrl } from "../api";
import { SeverityBadge } from "./SeverityBadge";

interface IncidentResultProps {
  incident: IncidentAnalysis | null;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(value));
}

function SummaryCard({ label, value, icon }: { label: string; value: ReactNode; icon: ReactNode }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase text-zinc-500">{label}</p>
        <span className="text-zinc-400">{icon}</span>
      </div>
      <div className="mt-3 text-base font-semibold text-ink">{value}</div>
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-2 text-base font-semibold text-ink">
        {icon}
        {title}
      </div>
      {children}
    </section>
  );
}

function ItemList({ items, emptyText }: { items: string[]; emptyText: string }) {
  if (!items.length) {
    return <p className="rounded-md bg-zinc-50 p-4 text-sm text-zinc-600">{emptyText}</p>;
  }

  return (
    <ul className="space-y-2 text-sm leading-6 text-zinc-700">
      {items.map((item) => (
        <li key={item} className="rounded-md bg-zinc-50 px-3 py-2">
          {item}
        </li>
      ))}
    </ul>
  );
}

function CommandList({ commands }: { commands: string[] }) {
  const [copied, setCopied] = useState("");

  const copyCommand = async (command: string) => {
    await navigator.clipboard.writeText(command);
    setCopied(command);
    window.setTimeout(() => setCopied(""), 1400);
  };

  if (!commands.length) {
    return <p className="rounded-md bg-zinc-50 p-4 text-sm text-zinc-600">No troubleshooting commands were generated.</p>;
  }

  return (
    <div className="space-y-2">
      {commands.map((command) => (
        <div key={command} className="flex flex-col gap-2 rounded-md bg-zinc-950 p-3 sm:flex-row sm:items-center sm:justify-between">
          <code className="break-all font-mono text-sm text-zinc-100">{command}</code>
          <button
            type="button"
            onClick={() => void copyCommand(command)}
            className="inline-flex h-8 items-center justify-center gap-2 rounded-md border border-zinc-700 px-3 text-xs font-semibold text-zinc-100 hover:bg-zinc-800"
          >
            {copied === command ? <Check className="h-3.5 w-3.5" /> : <Clipboard className="h-3.5 w-3.5" />}
            {copied === command ? "Copied" : "Copy"}
          </button>
        </div>
      ))}
    </div>
  );
}

export function IncidentResult({ incident }: IncidentResultProps) {
  if (!incident) {
    return (
      <section className="flex min-h-[520px] items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-white p-6 text-center shadow-panel">
        <div>
          <ShieldCheck className="mx-auto h-10 w-10 text-signal" />
          <h2 className="mt-4 text-lg font-semibold text-ink">Incident not loaded</h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-zinc-600">Return to the analyse page and submit a log sample.</p>
        </div>
      </section>
    );
  }

  const observedIps = incident.signals.ip_addresses?.slice(0, 10) ?? [];
  const observedPorts = incident.signals.ports?.slice(0, 10) ?? [];
  const protocols = incident.signals.protocols?.slice(0, 10) ?? [];

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-zinc-200 bg-white p-6 shadow-panel">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-4xl">
            <p className="text-xs font-semibold uppercase text-zinc-500">Incident Analysis</p>
            <h2 className="mt-2 text-3xl font-bold text-ink">{incident.title}</h2>
            <p className="mt-3 text-lg font-semibold text-zinc-700">{incident.category}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-zinc-600">
              <span>Source: {incident.source_type}</span>
              <span className="hidden h-1 w-1 rounded-full bg-zinc-300 sm:inline-block" />
              <span>Created: {formatDate(incident.created_at)}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <SeverityBadge severity={incident.severity} />
            <span className="rounded-md bg-teal-50 px-3 py-1.5 text-sm font-semibold text-signal ring-1 ring-teal-200">
              {incident.confidence_score}% confidence
            </span>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <SummaryCard label="Severity" value={<SeverityBadge severity={incident.severity} />} icon={<AlertTriangle className="h-5 w-5" />} />
        <SummaryCard label="Confidence" value={`${incident.confidence_score}%`} icon={<ShieldCheck className="h-5 w-5" />} />
        <SummaryCard label="Observed IPs" value={observedIps.length ? observedIps.join(", ") : "None"} icon={<Network className="h-5 w-5" />} />
        <SummaryCard label="Ports" value={observedPorts.length ? observedPorts.join(", ") : "None"} icon={<Server className="h-5 w-5" />} />
        <SummaryCard label="Protocols" value={protocols.length ? protocols.join(", ") : "None"} icon={<FileText className="h-5 w-5" />} />
      </section>

      <Section title="Likely Root Cause" icon={<Network className="h-5 w-5 text-signal" />}>
        <p className="rounded-lg border border-teal-100 bg-teal-50 p-4 text-sm leading-6 text-teal-950">{incident.likely_root_cause}</p>
      </Section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Section title="Evidence" icon={<AlertTriangle className="h-5 w-5 text-ember" />}>
          <ItemList items={incident.evidence} emptyText="No evidence lines were extracted." />
        </Section>

        <Section title="Incident Timeline" icon={<FileText className="h-5 w-5 text-zinc-600" />}>
          {incident.timeline.length > 0 ? (
            <ol className="space-y-4">
              {incident.timeline.map((item, index) => (
                <li key={`${item.timestamp}-${index}`} className="border-l-2 border-teal-200 pl-4">
                  <p className="font-mono text-xs font-semibold text-signal">{item.timestamp}</p>
                  <p className="mt-1 text-sm leading-6 text-zinc-700">{item.message}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="rounded-md bg-zinc-50 p-4 text-sm text-zinc-600">
              No timestamps were detected. NetSentry checks Fortinet key-value, ISO, syslog, and common firewall date formats.
            </p>
          )}
        </Section>
      </div>

      <Section title="Troubleshooting Commands" icon={<Terminal className="h-5 w-5 text-signal" />}>
        <CommandList commands={incident.troubleshooting_commands} />
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Remediation Steps" icon={<ShieldCheck className="h-5 w-5 text-signal" />}>
          <ItemList items={incident.remediation_steps} emptyText="No remediation steps were generated." />
        </Section>

        <Section title="Prevention Recommendations" icon={<FileText className="h-5 w-5 text-zinc-600" />}>
          <ItemList items={incident.prevention_recommendations} emptyText="No prevention recommendations were generated." />
        </Section>
      </div>

      <Section title="Report Download" icon={<Download className="h-5 w-5 text-signal" />}>
        <a
          href={reportUrl(incident.id)}
          download={`netsentry-incident-${incident.id}.md`}
          className="inline-flex h-10 items-center gap-2 rounded-md bg-signal px-4 text-sm font-semibold text-white hover:bg-teal-800"
        >
          <Download className="h-4 w-4" />
          Download Markdown Report
        </a>
      </Section>
    </div>
  );
}
