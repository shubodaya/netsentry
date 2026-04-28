export type SourceType = "sonicwall" | "fortinet" | "cisco" | "windows" | "linux" | "generic";
export type Severity = "low" | "medium" | "high" | "critical";

export interface TimelineEvent {
  timestamp: string;
  message: string;
}

export interface IncidentAnalysis {
  id: number;
  title: string;
  source_type: SourceType;
  category: string;
  severity: Severity;
  confidence_score: number;
  evidence: string[];
  likely_root_cause: string;
  troubleshooting_commands: string[];
  remediation_steps: string[];
  prevention_recommendations: string[];
  timeline: TimelineEvent[];
  signals: {
    ip_addresses?: string[];
    ports?: number[];
    protocols?: string[];
    keyword_hits?: Record<string, number>;
    line_count?: number;
    [key: string]: unknown;
  };
  created_at: string;
}

export interface IncidentSummary {
  id: number;
  title: string;
  source_type: SourceType;
  category: string;
  severity: Severity;
  confidence_score: number;
  created_at: string;
}

export interface AnalysePayload {
  raw_log: string;
  title?: string;
  source_type: SourceType;
}

import {
  analyseDemoIncident,
  demoReportUrl,
  getDemoIncident,
  listDemoIncidents,
} from "./demoAnalysis";

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
export const isDemoMode = import.meta.env.VITE_DEMO_MODE === "true";

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.ok) {
    return response.json() as Promise<T>;
  }

  let message = `Request failed with status ${response.status}`;
  try {
    const payload = await response.json();
    if (typeof payload.detail === "string") {
      message = payload.detail;
    } else if (Array.isArray(payload.detail)) {
      message = payload.detail
        .map((item: unknown) => {
          if (typeof item === "object" && item !== null && "msg" in item) {
            return String((item as { msg: unknown }).msg);
          }
          return JSON.stringify(item);
        })
        .join("; ");
    }
  } catch {
    message = response.statusText || message;
  }

  throw new Error(message);
}

export async function analyseIncident(payload: AnalysePayload): Promise<IncidentAnalysis> {
  if (isDemoMode) {
    return analyseDemoIncident(payload);
  }

  const response = await fetch(`${API_BASE_URL}/api/incidents/analyse`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  return parseResponse<IncidentAnalysis>(response);
}

export async function listIncidents(): Promise<IncidentSummary[]> {
  if (isDemoMode) {
    return listDemoIncidents();
  }

  const response = await fetch(`${API_BASE_URL}/api/incidents`);
  return parseResponse<IncidentSummary[]>(response);
}

export async function getIncident(id: number): Promise<IncidentAnalysis> {
  if (isDemoMode) {
    return getDemoIncident(id);
  }

  const response = await fetch(`${API_BASE_URL}/api/incidents/${id}`);
  return parseResponse<IncidentAnalysis>(response);
}

export function reportUrl(id: number): string {
  if (isDemoMode) {
    return demoReportUrl(id);
  }

  return `${API_BASE_URL}/api/incidents/${id}/report`;
}
