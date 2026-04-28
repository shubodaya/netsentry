from dataclasses import dataclass

from app.services.log_parser import ParsedSignals


@dataclass(frozen=True)
class RuleTerm:
    term: str
    weight: int


@dataclass(frozen=True)
class IncidentRule:
    category: str
    severity: str
    terms: tuple[RuleTerm, ...]
    minimum_score: int = 30


@dataclass(frozen=True)
class ClassificationResult:
    category: str
    severity: str
    confidence_score: int
    evidence: list[str]
    matched_terms: list[str]


INCIDENT_RULES: tuple[IncidentRule, ...] = (
    IncidentRule(
        category="IPsec VPN Phase 1 failure",
        severity="high",
        terms=(
            RuleTerm("phase 1", 34),
            RuleTerm("phase1", 34),
            RuleTerm("main mode", 24),
            RuleTerm("ike", 20),
            RuleTerm("isakmp", 20),
            RuleTerm("ipsec", 14),
            RuleTerm("no proposal chosen", 26),
            RuleTerm("pre-shared", 22),
            RuleTerm("psk", 20),
            RuleTerm("peer not responding", 22),
            RuleTerm("nat-t", 14),
            RuleTerm("udp 500", 12),
            RuleTerm("udp/500", 12),
            RuleTerm("4500", 8),
        ),
    ),
    IncidentRule(
        category="IPsec VPN Phase 2 failure",
        severity="high",
        terms=(
            RuleTerm("phase 2", 34),
            RuleTerm("phase2", 34),
            RuleTerm("quick mode", 26),
            RuleTerm("proxy id", 24),
            RuleTerm("traffic selector", 24),
            RuleTerm("ipsec sa", 20),
            RuleTerm("transform set", 16),
            RuleTerm("esp", 12),
            RuleTerm("policy mismatch", 20),
            RuleTerm("no proposal chosen", 18),
        ),
    ),
    IncidentRule(
        category="SSL VPN authentication failure",
        severity="medium",
        terms=(
            RuleTerm("ssl vpn", 30),
            RuleTerm("sslvpn", 30),
            RuleTerm("netextender", 18),
            RuleTerm("authentication failed", 28),
            RuleTerm("auth failed", 24),
            RuleTerm("invalid credentials", 22),
            RuleTerm("login failed", 18),
            RuleTerm("radius", 12),
            RuleTerm("ldap", 12),
            RuleTerm("mfa", 10),
        ),
    ),
    IncidentRule(
        category="DNS resolution failure",
        severity="high",
        terms=(
            RuleTerm("dns", 22),
            RuleTerm("resolver", 18),
            RuleTerm("servfail", 28),
            RuleTerm("nxdomain", 20),
            RuleTerm("query timed out", 28),
            RuleTerm("no servers could be reached", 30),
            RuleTerm("temporary failure in name resolution", 30),
            RuleTerm("split-dns", 18),
            RuleTerm("forwarder", 12),
            RuleTerm("port 53", 12),
        ),
    ),
    IncidentRule(
        category="DHCP pool exhaustion",
        severity="high",
        terms=(
            RuleTerm("dhcp", 22),
            RuleTerm("pool exhausted", 34),
            RuleTerm("no free leases", 34),
            RuleTerm("no available addresses", 34),
            RuleTerm("scope", 14),
            RuleTerm("lease", 12),
            RuleTerm("discover", 8),
            RuleTerm("offer failed", 18),
            RuleTerm("nak", 10),
        ),
    ),
    IncidentRule(
        category="OSPF neighbour down",
        severity="high",
        terms=(
            RuleTerm("ospf", 30),
            RuleTerm("neighbor down", 30),
            RuleTerm("neighbour down", 30),
            RuleTerm("adjacency down", 26),
            RuleTerm("full to down", 22),
            RuleTerm("dead timer", 24),
            RuleTerm("hello", 10),
            RuleTerm("area mismatch", 22),
            RuleTerm("mtu mismatch", 22),
            RuleTerm("authentication mismatch", 20),
        ),
    ),
    IncidentRule(
        category="Firewall policy deny/drop",
        severity="medium",
        terms=(
            RuleTerm("firewall", 18),
            RuleTerm("policy", 18),
            RuleTerm("deny", 28),
            RuleTerm("denied", 28),
            RuleTerm("drop", 22),
            RuleTerm("dropped", 22),
            RuleTerm("blocked", 20),
            RuleTerm("access-list", 16),
            RuleTerm("acl", 12),
            RuleTerm("rule", 10),
            RuleTerm("nat", 8),
        ),
    ),
    IncidentRule(
        category="WAN failover or link down",
        severity="critical",
        terms=(
            RuleTerm("wan failover", 34),
            RuleTerm("failover", 24),
            RuleTerm("link down", 30),
            RuleTerm("gateway down", 28),
            RuleTerm("interface down", 24),
            RuleTerm("primary wan", 20),
            RuleTerm("secondary wan", 14),
            RuleTerm("circuit down", 26),
        ),
    ),
    IncidentRule(
        category="Suspicious IDS/IPS alert",
        severity="critical",
        terms=(
            RuleTerm("ids", 18),
            RuleTerm("ips", 18),
            RuleTerm("intrusion", 24),
            RuleTerm("signature", 20),
            RuleTerm("exploit", 24),
            RuleTerm("malware", 28),
            RuleTerm("threat", 18),
            RuleTerm("port scan", 18),
            RuleTerm("cve-", 18),
            RuleTerm("sql injection", 22),
            RuleTerm("command injection", 22),
        ),
    ),
    IncidentRule(
        category="Generic connectivity issue",
        severity="medium",
        terms=(
            RuleTerm("packet loss", 22),
            RuleTerm("timeout", 18),
            RuleTerm("timed out", 18),
            RuleTerm("unreachable", 22),
            RuleTerm("no route to host", 24),
            RuleTerm("connection reset", 14),
            RuleTerm("retransmit", 14),
            RuleTerm("connectivity", 10),
        ),
        minimum_score=18,
    ),
)


def _clean_line(line: str) -> str:
    return " ".join(line.strip().split())


def _score_rule(lower_log: str, rule: IncidentRule) -> tuple[int, list[str]]:
    score = 0
    matched_terms: list[str] = []
    for rule_term in rule.terms:
        if rule_term.term in lower_log:
            occurrences = max(1, lower_log.count(rule_term.term))
            score += rule_term.weight + min(occurrences - 1, 3) * 4
            matched_terms.append(rule_term.term)
    return score, matched_terms


def _collect_evidence(raw_log: str, matched_terms: list[str], fallback: list[str]) -> list[str]:
    evidence: list[str] = []
    for line in raw_log.splitlines():
        lower_line = line.lower()
        if any(term in lower_line for term in matched_terms):
            evidence.append(_clean_line(line))
        if len(evidence) >= 8:
            break

    if not evidence:
        evidence = fallback[:8]

    return list(dict.fromkeys(evidence))[:8]


def classify_incident(raw_log: str, signals: ParsedSignals) -> ClassificationResult:
    lower_log = raw_log.lower()
    best_rule: IncidentRule | None = None
    best_score = 0
    best_terms: list[str] = []

    for rule in INCIDENT_RULES:
        score, matched_terms = _score_rule(lower_log, rule)
        if score > best_score:
            best_score = score
            best_rule = rule
            best_terms = matched_terms

    if best_rule is None or best_score < best_rule.minimum_score:
        best_rule = INCIDENT_RULES[-1]
        best_score = max(35, best_score)
        best_terms = best_terms or ["connectivity"]

    signal_bonus = 0
    if signals.timestamps:
        signal_bonus += 4
    if signals.ip_addresses:
        signal_bonus += 4
    if signals.ports:
        signal_bonus += 3
    if len(best_terms) >= 3:
        signal_bonus += 8

    confidence_score = min(100, max(0, best_score + signal_bonus))
    evidence = _collect_evidence(raw_log, best_terms, signals.notable_lines)

    return ClassificationResult(
        category=best_rule.category,
        severity=best_rule.severity,
        confidence_score=confidence_score,
        evidence=evidence,
        matched_terms=best_terms,
    )
