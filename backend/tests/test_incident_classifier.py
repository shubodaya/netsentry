from app.services.incident_classifier import classify_incident
from app.services.log_parser import parse_log


def classify(raw_log: str) -> str:
    signals = parse_log(raw_log)
    return classify_incident(raw_log, signals).category


def test_vpn_phase1_failure_classification() -> None:
    log = """
    04/28/2026 09:14:22 id=firewall sn=SonicWall msg="IKE Initiator: Phase 1 negotiation failed"
    peer=203.0.113.10 local=198.51.100.2 error="No proposal chosen" detail="IKE main mode failed, PSK mismatch suspected" proto=udp/500
    """

    assert classify(log) == "IPsec VPN Phase 1 failure"


def test_dns_failure_classification() -> None:
    log = """
    2026-04-28 10:01:15 dnsmasq[1204]: query[A] intranet.corp from 10.20.4.55
    2026-04-28 10:01:20 dnsmasq[1204]: reply error is SERVFAIL resolver 10.20.0.10 query timed out on port 53
    """

    assert classify(log) == "DNS resolution failure"


def test_dhcp_exhaustion_classification() -> None:
    log = """
    Apr 28 10:12:44 dhcpd: DHCPDISCOVER from 70:85:c2:11:22:33 via vlan20
    Apr 28 10:12:44 dhcpd: DHCP pool exhausted for scope 10.30.20.0/24 - no free leases available
    """

    assert classify(log) == "DHCP pool exhaustion"


def test_ospf_neighbour_down_classification() -> None:
    log = """
    2026-04-28 11:03:31 R1 OSPF-5-ADJCHG: Process 1, Nbr 10.0.0.2 on Gi0/1 from FULL to DOWN, Neighbor Down: Dead timer expired
    2026-04-28 11:03:33 R1 OSPF hello packets missed on area 0.0.0.0
    """

    assert classify(log) == "OSPF neighbour down"


def test_firewall_deny_classification() -> None:
    log = """
    date=2026-04-28 time=11:20:10 devname=FGT01 type=traffic action=deny policyid=0 srcip=10.10.40.25 dstip=172.16.5.20 srcport=53312 dstport=443 proto=6 service=HTTPS msg="Denied by forward policy check"
    """

    assert classify(log) == "Firewall policy deny/drop"
