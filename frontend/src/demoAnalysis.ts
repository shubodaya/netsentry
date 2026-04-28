import type { AnalysePayload, IncidentAnalysis, IncidentSummary, Severity } from "./api";

const STORAGE_KEY = "netsentry-demo-incidents";

const categoryProfiles: Record<
  string,
  {
    severity: Severity;
    rootCause: string;
    commands: string[];
    remediation: string[];
    prevention: string[];
    terms: string[];
  }
> = {
  "IPsec VPN Phase 1 failure": {
    severity: "high",
    rootCause:
      "IKE Phase 1 negotiation is failing. Likely causes include proposal mismatch, PSK mismatch, peer reachability, NAT-T issues, or blocked UDP 500/4500.",
    commands: ["show crypto ikev2 sa", "show crypto isakmp sa", "ping <vpn_peer_public_ip>", "tcpdump -ni any 'udp port 500 or udp port 4500'"],
    remediation: ["Align IKE proposals and authentication settings on both peers.", "Verify the pre-shared key or certificate trust.", "Confirm UDP 500/4500 is permitted end to end."],
    prevention: ["Maintain a VPN peer configuration matrix.", "Alert on repeated IKE negotiation failures.", "Document upstream VPN ACL requirements."],
    terms: ["phase 1", "phase1", "ike", "isakmp", "main mode", "psk", "pre-shared", "udp/500"],
  },
  "IPsec VPN Phase 2 failure": {
    severity: "high",
    rootCause:
      "IPsec Phase 2 negotiation is failing. Likely causes include proxy ID or traffic selector mismatch, transform mismatch, PFS mismatch, or NAT policy drift.",
    commands: ["show crypto ipsec sa", "show vpn ipsec-sa", "show access-list <interesting_traffic_acl>", "packet-tracer input <inside_if> tcp <src_ip> 12345 <dst_ip> 443"],
    remediation: ["Align traffic selectors and transform settings.", "Confirm encryption domains match exactly.", "Clear stale SAs and regenerate interesting traffic."],
    prevention: ["Version-control VPN encryption domains.", "Validate peer Phase 2 changes before deployment.", "Monitor tunnel counters after changes."],
    terms: ["phase 2", "phase2", "quick mode", "proxy id", "traffic selector", "ipsec sa"],
  },
  "SSL VPN authentication failure": {
    severity: "medium",
    rootCause:
      "SSL VPN authentication is failing. Likely causes include invalid credentials, MFA failure, RADIUS/LDAP issues, group mapping mismatch, or disabled accounts.",
    commands: ["show vpn ssl monitor", "show aaa-server", "test aaa-server authentication <server> username <user> password <password>", "tail -f /var/log/auth.log"],
    remediation: ["Validate account status and MFA enrollment.", "Test identity provider reachability.", "Confirm VPN group mapping and policies."],
    prevention: ["Monitor failed VPN login rates.", "Document group mapping requirements.", "Correlate lockouts with source IPs."],
    terms: ["ssl vpn", "sslvpn", "authentication failed", "invalid credentials", "radius", "ldap", "mfa"],
  },
  "DNS resolution failure": {
    severity: "high",
    rootCause:
      "DNS resolution is failing. Likely causes include resolver unavailability, wrong DNS assignment, split-DNS mismatch, blocked port 53, or upstream forwarder failure.",
    commands: ["nslookup <hostname> <resolver_ip>", "dig @<resolver_ip> <hostname> A +trace", "dig @<resolver_ip> <hostname> A +tcp", "tcpdump -ni any 'port 53'"],
    remediation: ["Validate client DNS assignment.", "Test UDP and TCP 53 to resolvers.", "Review split-DNS and forwarder health."],
    prevention: ["Monitor resolver latency and SERVFAIL rate.", "Maintain redundant resolvers.", "Test split-DNS after VPN changes."],
    terms: ["dns", "servfail", "nxdomain", "query timed out", "temporary failure in name resolution", "resolver"],
  },
  "DHCP pool exhaustion": {
    severity: "high",
    rootCause:
      "The DHCP lease pool is exhausted. Likely causes include insufficient scope size, unexpected clients, stale leases, reservations, or lease timing issues.",
    commands: ["show ip dhcp pool", "show ip dhcp binding", "netsh dhcp server show scope", "Get-DhcpServerv4Scope | Format-Table"],
    remediation: ["Expand the scope after validating subnet capacity.", "Remove stale leases and reservations.", "Identify unknown clients consuming leases."],
    prevention: ["Alert when scope utilization exceeds 80 percent.", "Review lease duration during growth.", "Track unknown access-network clients."],
    terms: ["dhcp", "pool exhausted", "no free leases", "no available addresses", "scope", "lease"],
  },
  "OSPF neighbour down": {
    severity: "high",
    rootCause:
      "An OSPF adjacency is down. Likely causes include interface failure, MTU mismatch, timer mismatch, authentication mismatch, area mismatch, or packet loss.",
    commands: ["show ip ospf neighbor", "show ip ospf interface", "show interface <interface>", "show logging | include OSPF"],
    remediation: ["Verify interface state and neighbour reachability.", "Match area, timers, MTU, and authentication.", "Check ACLs dropping protocol 89."],
    prevention: ["Baseline routing protocol settings.", "Alert on adjacency state transitions.", "Validate routing changes before deployment."],
    terms: ["ospf", "neighbor down", "neighbour down", "dead timer", "adjacency", "mtu mismatch"],
  },
  "Firewall policy deny/drop": {
    severity: "medium",
    rootCause:
      "Traffic is being denied by policy. Likely causes include a missing allow rule, incorrect NAT, wrong zone, object mismatch, or rule ordering.",
    commands: ["show access-list", "show firewall policy", "show nat policy", "packet-tracer input <src_zone_if> tcp <src_ip> <src_port> <dst_ip> <dst_port>"],
    remediation: ["Confirm source, destination, service, zone, and identity.", "Add least-privilege allow policy above broad denies.", "Validate NAT lookup behavior."],
    prevention: ["Review hit counts and rule ownership.", "Require packet-trace validation for new policies.", "Centralize deny logs with rule IDs."],
    terms: ["deny", "denied", "drop", "dropped", "blocked", "firewall", "policy"],
  },
  "WAN failover or link down": {
    severity: "critical",
    rootCause:
      "WAN failover or link loss is indicated. Likely causes include physical circuit failure, ISP outage, gateway health-check failure, or route withdrawal.",
    commands: ["show interface status", "show ip route", "show sdwan health-check", "ping <isp_gateway>", "traceroute 8.8.8.8"],
    remediation: ["Validate cabling, optics, modem, and ISP handoff.", "Check health-check targets and thresholds.", "Confirm traffic restored to the intended path."],
    prevention: ["Monitor link state, SLA probes, packet loss, and jitter.", "Test failover during maintenance windows.", "Maintain ISP escalation details."],
    terms: ["wan failover", "link down", "gateway down", "interface down", "primary wan", "circuit down"],
  },
  "Suspicious IDS/IPS alert": {
    severity: "critical",
    rootCause:
      "IDS/IPS telemetry indicates suspicious activity. Likely causes include exploit attempts, scanning, malware callback traffic, or vulnerable service exposure.",
    commands: ["show ips alerts", "show security events", "tcpdump -ni any 'host <source_ip> or host <destination_ip>'", "whois <source_ip>"],
    remediation: ["Validate the alert with packet and asset context.", "Contain malicious sources or destinations.", "Patch or isolate vulnerable services."],
    prevention: ["Tune signatures with asset context.", "Maintain patch SLAs.", "Correlate IDS/IPS with endpoint and identity telemetry."],
    terms: ["ids", "ips", "intrusion", "signature", "exploit", "malware", "port scan", "cve-"],
  },
};

const fallbackProfile = {
  severity: "medium" as Severity,
  rootCause:
    "The logs indicate a general connectivity problem. Check routing, DNS, firewall, NAT, and endpoint service state in order.",
  commands: ["ping <destination>", "traceroute <destination>", "nslookup <hostname> <resolver>", "tcpdump -ni any host <ip>"],
  remediation: ["Test reachability hop by hop.", "Identify the first failing network segment.", "Collect packet captures if pathing appears asymmetric."],
  prevention: ["Maintain service path monitoring.", "Document dependencies and known choke points.", "Add synthetic checks for critical services."],
  terms: ["timeout", "unreachable", "packet loss", "connectivity"],
};

const ipPattern = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;
const portPattern = /\b(?:s?port|dport|dst_port|src_port|destination port|source port|udp|tcp)[=:/\s]+(\d{1,5})\b/gi;
const protocols = ["tcp", "udp", "icmp", "ipsec", "ike", "ospf", "dns", "dhcp", "http", "https", "ssl", "tls"];
const months: Record<string, number> = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

function loadIncidents(): IncidentAnalysis[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as IncidentAnalysis[];
  } catch {
    return [];
  }
}

function saveIncident(incident: IncidentAnalysis) {
  const incidents = [incident, ...loadIncidents().filter((item) => item.id !== incident.id)].slice(0, 100);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(incidents));
}

function classify(rawLog: string) {
  const lowerLog = rawLog.toLowerCase();
  let bestCategory = "Generic connectivity issue";
  let bestScore = 0;
  Object.entries(categoryProfiles).forEach(([category, profile]) => {
    const score = profile.terms.reduce((total, term) => (lowerLog.includes(term) ? total + 15 : total), 0);
    if (score > bestScore) {
      bestScore = score;
      bestCategory = category;
    }
  });
  const profile = categoryProfiles[bestCategory] ?? fallbackProfile;
  return { category: bestCategory, profile, confidence: Math.min(100, Math.max(42, bestScore + 35)) };
}

function cleanLine(line: string) {
  const cleaned = line.trim().replace(/\s+/g, " ");
  return cleaned.length > 260 ? `${cleaned.slice(0, 257)}...` : cleaned;
}

function formatDate(date: Date, utc = false) {
  const pad = (value: number) => String(value).padStart(2, "0");
  if (utc) {
    return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())} UTC`;
  }
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function extractTimestamp(line: string): { timestamp: string; sort: number } | null {
  const fortinet = /\bdate=(\d{4}-\d{2}-\d{2})\s+time=(\d{2}:\d{2}:\d{2})\b/i.exec(line);
  if (fortinet) {
    const date = new Date(`${fortinet[1]}T${fortinet[2]}`);
    return { timestamp: formatDate(date), sort: date.getTime() };
  }

  const iso = /\b(\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)\b/.exec(line);
  if (iso) {
    const hasUtc = iso[1].endsWith("Z") || iso[1].endsWith("+00:00");
    const value = iso[1].includes("T") ? iso[1] : iso[1].replace(" ", "T");
    const date = new Date(value);
    return { timestamp: formatDate(date, hasUtc), sort: date.getTime() };
  }

  const slash = /\b(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}:\d{2}:\d{2})\b/.exec(line);
  if (slash) {
    const date = new Date(`${slash[3]}-${slash[1]}-${slash[2]}T${slash[4]}`);
    return { timestamp: formatDate(date), sort: date.getTime() };
  }

  const syslog = /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2})\s+(\d{2}:\d{2}:\d{2})\b/.exec(line);
  if (syslog) {
    const [hour, minute, second] = syslog[3].split(":").map(Number);
    const date = new Date(new Date().getFullYear(), months[syslog[1]], Number(syslog[2]), hour, minute, second);
    return { timestamp: formatDate(date), sort: date.getTime() };
  }

  return null;
}

function buildSignals(rawLog: string) {
  const lines = rawLog.split(/\r?\n/).filter((line) => line.trim());
  const ip_addresses = Array.from(new Set(rawLog.match(ipPattern) ?? [])).sort();
  const ports = Array.from(rawLog.matchAll(portPattern))
    .map((match) => Number(match[1]))
    .filter((port) => port > 0 && port <= 65535)
    .filter((port, index, list) => list.indexOf(port) === index)
    .sort((a, b) => a - b);
  const lowerLog = rawLog.toLowerCase();
  const protocolHits = protocols.filter((protocol) => new RegExp(`\\b${protocol}\\b`, "i").test(lowerLog)).map((protocol) => protocol.toUpperCase());
  const timeline = lines
    .map((line) => {
      const timestamp = extractTimestamp(line);
      return timestamp ? { ...timestamp, message: cleanLine(line) } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a!.sort - b!.sort)
    .slice(0, 20)
    .map((item) => ({ timestamp: item!.timestamp, message: item!.message }));

  return {
    ip_addresses,
    ports,
    protocols: protocolHits,
    timestamps: timeline.map((item) => item.timestamp),
    timeline,
    line_count: lines.length,
  };
}

function collectEvidence(rawLog: string, terms: string[]) {
  const evidence = rawLog
    .split(/\r?\n/)
    .map(cleanLine)
    .filter((line) => terms.some((term) => line.toLowerCase().includes(term)))
    .slice(0, 8);
  return evidence.length ? evidence : rawLog.split(/\r?\n/).map(cleanLine).filter(Boolean).slice(0, 4);
}

export async function analyseDemoIncident(payload: AnalysePayload): Promise<IncidentAnalysis> {
  const { category, profile, confidence } = classify(payload.raw_log);
  const signals = buildSignals(payload.raw_log);
  const incident: IncidentAnalysis = {
    id: Date.now(),
    title: payload.title || category,
    source_type: payload.source_type,
    category,
    severity: profile.severity,
    confidence_score: confidence,
    evidence: collectEvidence(payload.raw_log, profile.terms),
    likely_root_cause: `${profile.rootCause} Demo mode used static frontend analysis; run Docker locally for backend persistence and API-generated reports.`,
    troubleshooting_commands: profile.commands,
    remediation_steps: profile.remediation,
    prevention_recommendations: profile.prevention,
    timeline: signals.timeline,
    signals,
    created_at: new Date().toISOString(),
  };
  saveIncident(incident);
  return incident;
}

export async function listDemoIncidents(): Promise<IncidentSummary[]> {
  return loadIncidents().map((incident) => ({
    id: incident.id,
    title: incident.title,
    source_type: incident.source_type,
    category: incident.category,
    severity: incident.severity,
    confidence_score: incident.confidence_score,
    created_at: incident.created_at,
  }));
}

export async function getDemoIncident(id: number): Promise<IncidentAnalysis> {
  const incident = loadIncidents().find((item) => item.id === id);
  if (!incident) {
    throw new Error("Demo incident not found. Analyse a sample log first.");
  }
  return incident;
}

export function demoReportUrl(id: number): string {
  const incident = loadIncidents().find((item) => item.id === id);
  if (!incident) {
    return "#";
  }
  const report = `# NetSentry Demo Incident Report

**Title:** ${incident.title}
**Category:** ${incident.category}
**Severity:** ${incident.severity.toUpperCase()}
**Confidence:** ${incident.confidence_score}/100

## Likely Root Cause

${incident.likely_root_cause}

## Evidence

${incident.evidence.map((item) => `- ${item}`).join("\n")}

## Timeline

${incident.timeline.length ? incident.timeline.map((item) => `- \`${item.timestamp}\` - ${item.message}`).join("\n") : "- No timestamps detected."}

## Troubleshooting Commands

${incident.troubleshooting_commands.map((item) => `- ${item}`).join("\n")}

Generated by NetSentry demo mode. Run Docker locally for the full FastAPI backend.
`;
  return `data:text/markdown;charset=utf-8,${encodeURIComponent(report)}`;
}
