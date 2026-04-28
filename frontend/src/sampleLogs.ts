import type { SourceType } from "./api";

export interface SampleLog {
  id: string;
  name: string;
  title: string;
  sourceType: SourceType;
  content: string;
}

export const sampleLogs: SampleLog[] = [
  {
    id: "vpn_phase1",
    name: "SonicWall IPsec Phase 1",
    title: "Branch tunnel Phase 1 failure",
    sourceType: "sonicwall",
    content: `04/28/2026 09:14:22 id=firewall sn=SonicWall tz=UTC fw=NSA-4700 pri=5 msg="IKE Initiator: Start Main Mode negotiation" src=198.51.100.2 dst=203.0.113.10 proto=udp/500
04/28/2026 09:14:27 id=firewall sn=SonicWall pri=3 msg="IKE Initiator: Phase 1 negotiation failed" peer=203.0.113.10 local=198.51.100.2 error="No proposal chosen"
04/28/2026 09:14:27 id=firewall sn=SonicWall pri=3 msg="IKE main mode failed; pre-shared key or IKE proposal mismatch suspected" ike_policy="HQ-to-Branch" nat-t=enabled udp/4500
04/28/2026 09:14:32 id=firewall sn=SonicWall pri=4 msg="VPN tunnel HQ-to-Branch is down" peer=203.0.113.10`,
  },
  {
    id: "vpn_phase2",
    name: "IPsec Phase 2 Selector Mismatch",
    title: "Branch VPN Phase 2 selector mismatch",
    sourceType: "cisco",
    content: `2026-04-28 09:31:02 ASA-01 %ASA-4-713903: IPsec Phase 2 negotiation failed with peer 203.0.113.10
2026-04-28 09:31:02 ASA-01 %ASA-4-713902: Quick Mode failed: proxy ID mismatch local=10.10.0.0/16 remote=172.16.20.0/24
2026-04-28 09:31:05 ASA-01 crypto: no matching IPsec SA, traffic selector mismatch for 10.10.40.25 -> 172.16.20.10
2026-04-28 09:31:08 ASA-01 crypto: transform set accepted but policy mismatch prevented tunnel install`,
  },
  {
    id: "ssl_vpn_auth",
    name: "SSL VPN Authentication Failure",
    title: "Remote user SSL VPN authentication failure",
    sourceType: "fortinet",
    content: `date=2026-04-28 time=09:45:11 devname=FGT01 type=vpn subtype=sslvpn user=j.smith remip=198.51.100.44 action=failed msg="SSL VPN login failed"
date=2026-04-28 time=09:45:12 devname=FGT01 type=event subtype=auth user=j.smith status=failed reason="invalid credentials" authserver=RADIUS-01
date=2026-04-28 time=09:45:18 devname=FGT01 type=event subtype=auth user=j.smith status=failed reason="MFA challenge rejected"`,
  },
  {
    id: "dns_failure",
    name: "DNS SERVFAIL",
    title: "Internal DNS resolution failure",
    sourceType: "linux",
    content: `2026-04-28 10:01:15 dnsmasq[1204]: query[A] intranet.corp from 10.20.4.55
2026-04-28 10:01:20 dnsmasq[1204]: reply error is SERVFAIL from upstream resolver 10.20.0.10
2026-04-28 10:01:21 dnsmasq[1204]: query timed out forwarding intranet.corp to 10.20.0.10 port 53
2026-04-28 10:01:26 client 10.20.4.55: temporary failure in name resolution for intranet.corp`,
  },
  {
    id: "dhcp_exhaustion",
    name: "DHCP Pool Exhaustion",
    title: "VLAN 20 DHCP pool exhausted",
    sourceType: "linux",
    content: `Apr 28 10:12:44 dhcpd: DHCPDISCOVER from 70:85:c2:11:22:33 via vlan20
Apr 28 10:12:44 dhcpd: DHCP pool exhausted for scope 10.30.20.0/24 - no free leases available
Apr 28 10:12:45 dhcpd: DHCPDISCOVER from 70:85:c2:44:55:66 via vlan20
Apr 28 10:12:45 dhcpd: DHCPNAK on 10.30.20.244 to 70:85:c2:44:55:66 lease unavailable
Apr 28 10:13:02 dhcpd: scope 10.30.20.0 lease utilization 100 percent`,
  },
  {
    id: "ospf_down",
    name: "OSPF Neighbour Down",
    title: "Core OSPF adjacency down",
    sourceType: "cisco",
    content: `2026-04-28 11:03:31 R1 %OSPF-5-ADJCHG: Process 1, Nbr 10.0.0.2 on GigabitEthernet0/1 from FULL to DOWN, Neighbor Down: Dead timer expired
2026-04-28 11:03:33 R1 ospf[1221]: missed hello packets from 10.0.0.2 area 0.0.0.0
2026-04-28 11:03:36 R1 interface GigabitEthernet0/1 input errors increasing; possible MTU mismatch or packet loss
2026-04-28 11:04:01 R1 route 172.16.40.0/24 removed from OSPF routing table`,
  },
  {
    id: "wan_failover",
    name: "WAN Failover Link Down",
    title: "Primary WAN link failed over",
    sourceType: "fortinet",
    content: `date=2026-04-28 time=11:58:04 devname=FGT01 type=event subtype=system level=critical msg="Primary WAN link down" interface=wan1 gateway=198.51.100.1
date=2026-04-28 time=11:58:07 devname=FGT01 type=event subtype=sdwan level=warning msg="WAN failover triggered" old_member=wan1 new_member=wan2
date=2026-04-28 time=11:58:12 devname=FGT01 type=traffic action=accept srcip=10.10.40.25 dstip=8.8.8.8 msg="traffic routed via secondary wan"`,
  },
  {
    id: "ids_ips_alert",
    name: "IDS/IPS Exploit Alert",
    title: "IDS signature detected exploit attempt",
    sourceType: "fortinet",
    content: `date=2026-04-28 time=12:22:31 devname=FGT01 type=utm subtype=ips eventtype=signature level=critical srcip=203.0.113.77 dstip=172.16.5.20 dstport=443 action=blocked
date=2026-04-28 time=12:22:31 devname=FGT01 type=utm subtype=ips msg="IPS signature matched: CVE-2023-34362 exploit attempt" signature="Exploit.HTTP.Command.Injection"
date=2026-04-28 time=12:22:35 devname=FGT01 type=traffic action=deny srcip=203.0.113.77 dstip=172.16.5.20 service=HTTPS msg="blocked by IPS policy"`,
  },
  {
    id: "firewall_deny",
    name: "Firewall Policy Deny",
    title: "HTTPS traffic denied by policy",
    sourceType: "fortinet",
    content: `date=2026-04-28 time=11:20:10 devname=FGT01 devid=FG100FTK type=traffic subtype=forward action=deny policyid=0 srcip=10.10.40.25 dstip=172.16.5.20 srcport=53312 dstport=443 proto=6 service=HTTPS msg="Denied by forward policy check"
date=2026-04-28 time=11:20:11 devname=FGT01 type=traffic subtype=forward action=deny srcip=10.10.40.25 dstip=172.16.5.20 srcport=53314 dstport=443 proto=6 policyid=0 sentbyte=0 rcvdbyte=0
date=2026-04-28 time=11:20:15 devname=FGT01 type=utm eventtype=app-ctrl action=blocked srcip=10.10.40.25 dstip=172.16.5.20 app=HTTPS reason="no matching firewall policy"`,
  },
];
