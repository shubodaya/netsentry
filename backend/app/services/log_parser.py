import re
from dataclasses import asdict, dataclass
from datetime import datetime, timezone


IP_PATTERN = re.compile(r"\b(?:\d{1,3}\.){3}\d{1,3}\b")
PORT_PATTERN = re.compile(
    r"\b(?:s?port|dport|dst_port|src_port|destination port|source port|udp|tcp)[=:/\s]+(\d{1,5})\b",
    re.IGNORECASE,
)
MONTHS = {
    "Jan": 1,
    "Feb": 2,
    "Mar": 3,
    "Apr": 4,
    "May": 5,
    "Jun": 6,
    "Jul": 7,
    "Aug": 8,
    "Sep": 9,
    "Oct": 10,
    "Nov": 11,
    "Dec": 12,
}

FORTINET_TIMESTAMP_PATTERN = re.compile(
    r"\bdate=(?P<date>\d{4}-\d{2}-\d{2})\s+time=(?P<time>\d{2}:\d{2}:\d{2})\b",
    re.IGNORECASE,
)
ISO_TIMESTAMP_PATTERN = re.compile(
    r"\b(?P<timestamp>\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)\b"
)
SLASH_TIMESTAMP_PATTERN = re.compile(r"\b(?P<timestamp>\d{2}/\d{2}/\d{4}\s+\d{2}:\d{2}:\d{2})\b")
SYSLOG_TIMESTAMP_PATTERN = re.compile(
    r"\b(?P<month>Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+"
    r"(?P<day>\d{1,2})\s+(?P<time>\d{2}:\d{2}:\d{2})\b"
)

PROTOCOL_TERMS = [
    "tcp",
    "udp",
    "icmp",
    "ipsec",
    "ike",
    "isakmp",
    "esp",
    "ah",
    "ospf",
    "dns",
    "dhcp",
    "http",
    "https",
    "ssh",
    "ssl",
    "tls",
]

KEYWORD_GROUPS = {
    "vpn": [
        "vpn",
        "ipsec",
        "ike",
        "isakmp",
        "phase 1",
        "phase1",
        "phase 2",
        "phase2",
        "quick mode",
        "main mode",
        "proposal",
        "psk",
        "pre-shared",
        "nat-t",
        "ssl vpn",
        "sslvpn",
    ],
    "dns": [
        "dns",
        "resolver",
        "nxdomain",
        "servfail",
        "no servers could be reached",
        "temporary failure in name resolution",
        "query timed out",
        "split-dns",
        "forwarder",
    ],
    "dhcp": [
        "dhcp",
        "scope",
        "pool exhausted",
        "no free leases",
        "no available addresses",
        "lease",
        "discover",
        "offer",
        "nak",
    ],
    "routing": [
        "ospf",
        "neighbor down",
        "neighbour down",
        "adjacency",
        "dead timer",
        "hello",
        "lsa",
        "area mismatch",
        "mtu mismatch",
        "routing",
    ],
    "firewall": [
        "deny",
        "denied",
        "drop",
        "dropped",
        "blocked",
        "firewall",
        "policy",
        "rule",
        "access-list",
        "acl",
        "nat",
    ],
    "authentication": [
        "authentication failed",
        "auth failed",
        "invalid credentials",
        "bad password",
        "login failed",
        "radius",
        "ldap",
        "xauth failed",
        "mfa",
    ],
    "packet_loss": [
        "packet loss",
        "timed out",
        "timeout",
        "unreachable",
        "retransmit",
        "no route to host",
        "connection reset",
    ],
    "wan": [
        "wan failover",
        "failover",
        "link down",
        "gateway down",
        "interface down",
        "primary wan",
        "secondary wan",
        "circuit down",
    ],
    "ids_ips": [
        "ids",
        "ips",
        "intrusion",
        "signature",
        "exploit",
        "malware",
        "threat",
        "port scan",
        "cve-",
        "sql injection",
        "command injection",
    ],
}


@dataclass(frozen=True)
class ParsedSignals:
    ip_addresses: list[str]
    ports: list[int]
    protocols: list[str]
    timestamps: list[str]
    keyword_hits: dict[str, int]
    timeline: list[dict[str, str]]
    notable_lines: list[str]
    line_count: int

    def to_dict(self) -> dict[str, object]:
        return asdict(self)


@dataclass(frozen=True)
class TimestampMatch:
    display: str
    sort_key: datetime


def _is_valid_ip(value: str) -> bool:
    try:
        octets = [int(part) for part in value.split(".")]
    except ValueError:
        return False
    return len(octets) == 4 and all(0 <= part <= 255 for part in octets)


def _clean_line(line: str, max_length: int = 260) -> str:
    cleaned = " ".join(line.strip().split())
    if len(cleaned) <= max_length:
        return cleaned
    return f"{cleaned[: max_length - 3]}..."


def _format_timestamp(value: datetime, suffix: str = "") -> str:
    base = value.strftime("%Y-%m-%d %H:%M:%S")
    return f"{base}{suffix}"


def _extract_timestamp(line: str) -> TimestampMatch | None:
    fortinet_match = FORTINET_TIMESTAMP_PATTERN.search(line)
    if fortinet_match:
        value = datetime.strptime(
            f"{fortinet_match.group('date')} {fortinet_match.group('time')}",
            "%Y-%m-%d %H:%M:%S",
        )
        return TimestampMatch(display=_format_timestamp(value), sort_key=value)

    iso_match = ISO_TIMESTAMP_PATTERN.search(line)
    if iso_match:
        raw_value = iso_match.group("timestamp")
        parse_value = raw_value.replace("Z", "+00:00")
        if re.search(r"[+-]\d{4}$", parse_value):
            parse_value = f"{parse_value[:-2]}:{parse_value[-2:]}"
        value = datetime.fromisoformat(parse_value)
        sort_value = value.astimezone(timezone.utc).replace(tzinfo=None) if value.tzinfo else value
        suffix = " UTC" if raw_value.endswith("Z") or raw_value.endswith("+00:00") else ""
        return TimestampMatch(display=_format_timestamp(value.replace(tzinfo=None), suffix), sort_key=sort_value)

    slash_match = SLASH_TIMESTAMP_PATTERN.search(line)
    if slash_match:
        value = datetime.strptime(slash_match.group("timestamp"), "%m/%d/%Y %H:%M:%S")
        return TimestampMatch(display=_format_timestamp(value), sort_key=value)

    syslog_match = SYSLOG_TIMESTAMP_PATTERN.search(line)
    if syslog_match:
        year = datetime.now().year
        month = MONTHS[syslog_match.group("month")]
        day = int(syslog_match.group("day"))
        hour, minute, second = [int(part) for part in syslog_match.group("time").split(":")]
        value = datetime(year, month, day, hour, minute, second)
        return TimestampMatch(display=_format_timestamp(value), sort_key=value)

    return None


def _extract_ports(raw_log: str) -> list[int]:
    ports: set[int] = set()
    for match in PORT_PATTERN.findall(raw_log):
        port = int(match)
        if 0 < port <= 65535:
            ports.add(port)
    return sorted(ports)


def parse_log(raw_log: str) -> ParsedSignals:
    lines = [line for line in raw_log.splitlines() if line.strip()]
    lower_log = raw_log.lower()

    ip_addresses = sorted({match for match in IP_PATTERN.findall(raw_log) if _is_valid_ip(match)})
    ports = _extract_ports(raw_log)
    protocols = sorted({term.upper() for term in PROTOCOL_TERMS if re.search(rf"\b{re.escape(term)}\b", lower_log)})

    timestamps: list[str] = []
    timeline_events: list[tuple[datetime, dict[str, str]]] = []
    notable_lines: list[str] = []
    keyword_hits: dict[str, int] = {}

    for group, terms in KEYWORD_GROUPS.items():
        keyword_hits[group] = sum(lower_log.count(term) for term in terms)

    for line in lines:
        timestamp = _extract_timestamp(line)
        cleaned = _clean_line(line)
        lower_line = line.lower()

        if timestamp:
            timestamps.append(timestamp.display)
            timeline_events.append((timestamp.sort_key, {"timestamp": timestamp.display, "message": cleaned}))

        if any(term in lower_line for terms in KEYWORD_GROUPS.values() for term in terms):
            notable_lines.append(cleaned)

    timeline = [event for _, event in sorted(timeline_events, key=lambda item: item[0])]

    return ParsedSignals(
        ip_addresses=ip_addresses,
        ports=ports,
        protocols=protocols,
        timestamps=timestamps,
        keyword_hits=keyword_hits,
        timeline=timeline[:20],
        notable_lines=list(dict.fromkeys(notable_lines))[:20],
        line_count=len(lines),
    )
