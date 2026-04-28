GENERIC_COMMANDS = [
    "ping <destination>",
    "traceroute <destination>",
    "mtr <destination>",
    "nslookup <hostname> <resolver>",
    "tcpdump -ni any host <ip>",
]


COMMANDS_BY_CATEGORY = {
    "IPsec VPN Phase 1 failure": [
        "show crypto ikev2 sa",
        "show crypto isakmp sa",
        "show vpn ike-sa",
        "ping <vpn_peer_public_ip>",
        "traceroute <vpn_peer_public_ip>",
        "tcpdump -ni any 'udp port 500 or udp port 4500'",
    ],
    "IPsec VPN Phase 2 failure": [
        "show crypto ipsec sa",
        "show crypto ikev2 sa detail",
        "show vpn ipsec-sa",
        "show access-list <interesting_traffic_acl>",
        "packet-tracer input <inside_if> tcp <src_ip> 12345 <dst_ip> 443",
    ],
    "SSL VPN authentication failure": [
        "show vpn ssl monitor",
        "show aaa-server",
        "test aaa-server authentication <server> username <user> password <password>",
        "tail -f /var/log/auth.log",
        "net user <username> /domain",
    ],
    "DNS resolution failure": [
        "nslookup <hostname> <resolver_ip>",
        "dig @<resolver_ip> <hostname> A +trace",
        "dig @<resolver_ip> <hostname> A +tcp",
        "ipconfig /all",
        "resolvectl status",
        "tcpdump -ni any 'port 53'",
    ],
    "DHCP pool exhaustion": [
        "show ip dhcp pool",
        "show ip dhcp binding",
        "show dhcp lease",
        "netsh dhcp server show scope",
        "Get-DhcpServerv4Scope | Format-Table",
        "arp -a",
    ],
    "OSPF neighbour down": [
        "show ip ospf neighbor",
        "show ip ospf interface",
        "show ip route ospf",
        "show interface <interface>",
        "show logging | include OSPF",
        "ping <neighbor_ip> source <interface_ip>",
    ],
    "Firewall policy deny/drop": [
        "show access-list",
        "show firewall policy",
        "show nat policy",
        "packet-tracer input <src_zone_if> tcp <src_ip> <src_port> <dst_ip> <dst_port>",
        "tcpdump -ni any 'host <src_ip> and host <dst_ip>'",
    ],
    "WAN failover or link down": [
        "show interface status",
        "show ip route",
        "show sdwan health-check",
        "show track",
        "ping <isp_gateway>",
        "traceroute 8.8.8.8",
    ],
    "Suspicious IDS/IPS alert": [
        "show ips alerts",
        "show security events",
        "tcpdump -ni any 'host <source_ip> or host <destination_ip>'",
        "whois <source_ip>",
        "nmap -sV <destination_ip>",
    ],
    "Generic connectivity issue": GENERIC_COMMANDS,
}


REMEDIATION_BY_CATEGORY = {
    "IPsec VPN Phase 1 failure": [
        "Verify both peers use matching IKE version, encryption, integrity, DH group, lifetime, and authentication method.",
        "Confirm the pre-shared key or certificate trust chain matches on both VPN endpoints.",
        "Validate peer public IP reachability and allow UDP 500/4500 through upstream firewalls.",
        "Enable NAT-T if either peer is behind NAT and confirm no double-NAT path is breaking negotiation.",
    ],
    "IPsec VPN Phase 2 failure": [
        "Align Phase 2 transform settings, PFS group, lifetime, and traffic selectors on both peers.",
        "Confirm local and remote encryption domains match exactly and are not NAT-translated unexpectedly.",
        "Generate interesting traffic after clearing stale SAs to force renegotiation.",
    ],
    "SSL VPN authentication failure": [
        "Validate the user account status, password state, MFA challenge outcome, and group membership.",
        "Test RADIUS/LDAP connectivity from the VPN gateway and confirm shared secrets or bind credentials.",
        "Review lockout policies and recent failed login attempts for brute-force or account misuse indicators.",
    ],
    "DNS resolution failure": [
        "Confirm clients are receiving the intended DNS servers and suffix search list.",
        "Test UDP and TCP 53 to the resolver and upstream forwarders.",
        "Review split-DNS rules, conditional forwarders, and resolver health.",
        "Fail over clients to a known-good resolver while the primary path is repaired.",
    ],
    "DHCP pool exhaustion": [
        "Increase the scope size or shorten lease duration after validating normal client churn.",
        "Remove stale leases and reservations that no longer map to active devices.",
        "Identify rogue or unexpected clients consuming leases.",
        "Add monitoring for utilization thresholds before the pool reaches exhaustion.",
    ],
    "OSPF neighbour down": [
        "Verify the interface is up/up and can reach the neighbour IP directly.",
        "Match OSPF area, network type, hello/dead timers, MTU, and authentication on both sides.",
        "Check for ACLs or CoPP policies dropping protocol 89.",
        "Clear the OSPF process only during an approved maintenance window if adjacency state is stuck.",
    ],
    "Firewall policy deny/drop": [
        "Confirm the source, destination, service, zone, and user identity match the intended allow policy.",
        "Add or correct the least-privilege allow rule and place it above broader deny rules.",
        "Validate NAT is applied before or after policy lookup according to the platform behavior.",
        "Retest with packet capture or policy trace to confirm the expected rule is matched.",
    ],
    "WAN failover or link down": [
        "Validate physical layer, optic/cable status, modem/ISP handoff, and upstream gateway reachability.",
        "Confirm health-check targets and failover thresholds are not too aggressive.",
        "Review routing changes and ensure critical traffic prefers the intended restored path.",
    ],
    "Suspicious IDS/IPS alert": [
        "Validate the detection against packet captures, asset criticality, and vulnerability exposure.",
        "Contain the source or destination if malicious activity is confirmed.",
        "Patch or isolate vulnerable services and tune signatures only after confirming false positives.",
        "Create an incident ticket for SOC review if exploit or malware activity is credible.",
    ],
    "Generic connectivity issue": [
        "Test reachability hop-by-hop and identify the first failing network segment.",
        "Check routing, DNS, firewall, NAT, and endpoint service state in that order.",
        "Collect packet captures from both sides if the path appears asymmetric.",
    ],
}


PREVENTION_BY_CATEGORY = {
    "IPsec VPN Phase 1 failure": [
        "Keep a peer configuration matrix for IKE proposals, keys, lifetimes, and NAT-T settings.",
        "Monitor tunnel negotiation failures and alert on repeated Phase 1 retries.",
        "Document upstream ACL requirements for UDP 500/4500 and ESP where applicable.",
    ],
    "IPsec VPN Phase 2 failure": [
        "Version-control VPN encryption domains and traffic selector changes.",
        "Use change templates that require both peer Phase 2 settings before deployment.",
        "Monitor SA establishment and traffic counters after firewall or NAT changes.",
    ],
    "SSL VPN authentication failure": [
        "Monitor authentication failure rates by username, source IP, and identity provider.",
        "Document VPN group mapping and MFA enrollment requirements.",
        "Integrate account lockout and impossible travel events into security monitoring.",
    ],
    "DNS resolution failure": [
        "Monitor resolver latency, SERVFAIL rate, and upstream forwarder health.",
        "Maintain redundant resolvers across separate network paths.",
        "Document split-DNS rules and test them after VPN or domain changes.",
    ],
    "DHCP pool exhaustion": [
        "Alert when DHCP scope utilization exceeds 80 percent.",
        "Review lease duration and scope sizing during network growth.",
        "Track unknown clients and rogue DHCP activity on access networks.",
    ],
    "OSPF neighbour down": [
        "Baseline OSPF timers, MTU, area IDs, authentication, and network types.",
        "Alert on adjacency state transitions and interface error counters.",
        "Use configuration validation for routing protocol changes.",
    ],
    "Firewall policy deny/drop": [
        "Use policy recertification and hit-count reviews to keep rules intentional.",
        "Require packet-trace validation for new NAT and access policy changes.",
        "Centralize deny logging with rule IDs and business-service metadata.",
    ],
    "WAN failover or link down": [
        "Monitor link state, SLA probes, packet loss, jitter, and failover events.",
        "Test failover and failback during scheduled maintenance windows.",
        "Maintain ISP escalation details and circuit IDs in runbooks.",
    ],
    "Suspicious IDS/IPS alert": [
        "Tune IDS/IPS signatures with asset context and known-good traffic baselines.",
        "Maintain patch SLAs for internet-facing and high-value systems.",
        "Correlate IDS/IPS alerts with endpoint, identity, and firewall telemetry.",
    ],
    "Generic connectivity issue": [
        "Maintain path monitoring for important services.",
        "Document network dependencies and known choke points.",
        "Add synthetic checks for user-facing services.",
    ],
}


def get_troubleshooting_commands(category: str) -> list[str]:
    return COMMANDS_BY_CATEGORY.get(category, GENERIC_COMMANDS)


def get_remediation_steps(category: str) -> list[str]:
    return REMEDIATION_BY_CATEGORY.get(category, REMEDIATION_BY_CATEGORY["Generic connectivity issue"])


def get_prevention_recommendations(category: str) -> list[str]:
    return PREVENTION_BY_CATEGORY.get(category, PREVENTION_BY_CATEGORY["Generic connectivity issue"])
