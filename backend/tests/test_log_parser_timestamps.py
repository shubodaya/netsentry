from datetime import datetime

from app.services.log_parser import parse_log


def test_fortinet_key_value_timestamp_is_extracted() -> None:
    log = 'date=2026-04-28 time=11:20:10 devname=FGT01 type=traffic action=deny srcip=10.10.40.25 dstip=172.16.5.20'

    signals = parse_log(log)

    assert signals.timestamps == ["2026-04-28 11:20:10"]
    assert signals.timeline[0]["timestamp"] == "2026-04-28 11:20:10"
    assert "action=deny" in signals.timeline[0]["message"]


def test_multiple_timestamp_formats_are_sorted_chronologically() -> None:
    log = """
    2026-04-28T11:20:30Z firewall action=deny srcip=10.10.40.25
    04/28/2026 09:14:22 SonicWall IKE Phase 1 negotiation failed
    2026-04-28 10:01:20 dnsmasq reply error is SERVFAIL
    """

    signals = parse_log(log)

    assert [event["timestamp"] for event in signals.timeline] == [
        "2026-04-28 09:14:22",
        "2026-04-28 10:01:20",
        "2026-04-28 11:20:30 UTC",
    ]


def test_syslog_timestamp_assumes_current_year() -> None:
    current_year = datetime.now().year
    log = "Apr 28 11:20:10 dhcpd: DHCP pool exhausted for scope 10.30.20.0/24"

    signals = parse_log(log)

    assert signals.timestamps == [f"{current_year}-04-28 11:20:10"]
    assert signals.timeline[0]["message"].startswith("Apr 28 11:20:10 dhcpd")
