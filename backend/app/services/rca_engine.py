from app.services.ai_enhancer import maybe_enhance_root_cause
from app.services.log_parser import ParsedSignals


RCA_EXPLANATIONS = {
    "IPsec VPN Phase 1 failure": (
        "The logs indicate IKE Phase 1 negotiation failure. Likely causes include an IKE proposal "
        "mismatch, pre-shared key mismatch, peer reachability issue, NAT-T problem, or blocked UDP "
        "500/4500 between VPN peers."
    ),
    "IPsec VPN Phase 2 failure": (
        "The logs indicate IPsec Phase 2 negotiation failure. Likely causes include proxy ID or "
        "traffic selector mismatch, transform set mismatch, PFS mismatch, missing interesting "
        "traffic, or policy/NAT definitions that do not align between peers."
    ),
    "SSL VPN authentication failure": (
        "The logs indicate failed SSL VPN user authentication. Likely causes include invalid "
        "credentials, disabled account, MFA rejection, RADIUS/LDAP reachability failure, group "
        "membership mismatch, or an expired password."
    ),
    "DNS resolution failure": (
        "The logs indicate DNS resolution failure. Likely causes include resolver unavailability, "
        "incorrect DNS server assignment, split-DNS policy mismatch, blocked UDP/TCP 53, or upstream "
        "forwarder failure."
    ),
    "DHCP pool exhaustion": (
        "The logs indicate DHCP lease exhaustion. Likely causes include a depleted address pool, rogue "
        "or unexpected clients, excessively long or short lease timing, stale reservations, or a scope "
        "sizing issue."
    ),
    "OSPF neighbour down": (
        "The logs indicate an OSPF adjacency failure. Likely causes include interface loss, MTU "
        "mismatch, hello/dead timer mismatch, authentication mismatch, area mismatch, or packet loss "
        "between routing peers."
    ),
    "Firewall policy deny/drop": (
        "The logs show traffic being denied or dropped by policy. Likely causes include a missing "
        "allow rule, incorrect NAT, wrong security zone, object/address mismatch, expired rule, or "
        "rule ordering where a broader deny is matched first."
    ),
    "WAN failover or link down": (
        "The logs indicate WAN degradation or failover. Likely causes include physical link failure, "
        "ISP outage, gateway health-check failure, routing withdrawal, or an interface state change "
        "that moved traffic to a secondary path."
    ),
    "Suspicious IDS/IPS alert": (
        "The logs indicate a security detection from IDS/IPS controls. Likely causes include exploit "
        "attempts, scanning activity, malware callback traffic, vulnerable service exposure, or a "
        "signature match that needs validation against asset context."
    ),
    "Generic connectivity issue": (
        "The logs indicate a general connectivity problem. Likely causes include packet loss, routing "
        "failure, access policy denial, endpoint service failure, DNS dependency failure, or asymmetric "
        "pathing."
    ),
}


def build_root_cause(category: str, evidence: list[str], source_type: str, signals: ParsedSignals) -> str:
    root_cause = RCA_EXPLANATIONS.get(category, RCA_EXPLANATIONS["Generic connectivity issue"])

    context: list[str] = []
    if source_type != "generic":
        context.append(f"Source type was supplied as {source_type}, so device-specific commands should be validated against that platform.")
    if signals.ip_addresses:
        context.append(f"Observed IPs include {', '.join(signals.ip_addresses[:6])}.")
    if signals.ports:
        context.append(f"Observed ports include {', '.join(str(port) for port in signals.ports[:8])}.")

    if context:
        root_cause = f"{root_cause} {' '.join(context)}"

    return maybe_enhance_root_cause(category, root_cause, evidence)
