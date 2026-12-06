import type { EnemyType } from './types';

export interface BugTicket {
  code: string;
  title: string;
  resolution: string;
}

export const LONGHORN_BOSS_BUGS: BugTicket[] = [
  {
    code: 'LH-9999',
    title: 'Volume Stuck Attaching Forever',
    resolution: 'Detached, remounted & healthy!',
  },
  {
    code: 'LH-4040',
    title: 'Replica Split-Brain Panic',
    resolution: 'Quorum restored — 3/3 replicas synced!',
  },
  {
    code: 'LH-8080',
    title: 'Disk Pressure 101% Full',
    resolution: 'Orphaned snapshots purged!',
  },
  {
    code: 'LH-1337',
    title: 'iSCSI Target Ghosted Worker Node',
    resolution: 'Storage exorcised & reattached!',
  },
  {
    code: 'LH-6660',
    title: 'Infinite Rebuilding Loop at 99%',
    resolution: 'Rebuild finally crossed 100%!',
  },
  {
    code: 'LH-5030',
    title: 'PVC Pending Since Last Quarter',
    resolution: 'Volume bound in 12ms!',
  },
];

export const PRODUCT_BUG_TICKETS: Record<Exclude<EnemyType, 'longhorn'>, BugTicket[]> = {
  k3s: [
    { code: 'K3S-101', title: 'SQLite Locked on Raspberry Pi', resolution: 'Wal-mode unlocked!' },
    { code: 'K3S-204', title: 'Edge Node Unplugged by Cat', resolution: 'Reconnected on Wi-Fi!' },
    { code: 'K3S-309', title: 'Traefik Route Playing Hide & Seek', resolution: 'Ingress found!' },
  ],
  rke2: [
    { code: 'RKE2-401', title: 'CIS Hardened Even Admins Out', resolution: 'RBAC untangled!' },
    { code: 'RKE2-512', title: 'Etcd Snapshot Sweating Bullets', resolution: 'Defrag complete!' },
    { code: 'RKE2-608', title: 'FIPS Mode Rejected Fun', resolution: 'TLS handshake blessed!' },
  ],
  rancher: [
    { code: 'RNC-418', title: 'Cluster Stuck "Updating" Forever', resolution: 'Condition Ready=True!' },
    { code: 'RNC-702', title: 'Cattle Agent Went Rogue', resolution: 'Herd corralled!' },
    { code: 'RNC-888', title: 'Webhook Timed Out on Friday 5PM', resolution: 'Admission restored!' },
  ],
  harvester: [
    { code: 'HRV-311', title: 'Live Migration Went Sideways', resolution: 'VM landed safely!' },
    { code: 'HRV-509', title: 'Guest OS Refuses to Wake Up', resolution: 'ACPI nudged awake!' },
    { code: 'HRV-740', title: 'PCIe Passthrough Ate the NIC', resolution: 'Bond0 back online!' },
  ],
  observability: [
    { code: 'OBS-999', title: '9,999 Alertmanager Pings at 3AM', resolution: 'Alert storm silenced!' },
    { code: 'OBS-429', title: 'Prometheus Ate All 128GB RAM', resolution: 'Cardinality tamed!' },
    { code: 'OBS-504', title: 'Trace Span Lost in the Void', resolution: 'Root cause spotted!' },
  ],
  neuvector: [
    { code: 'NV-403', title: 'Zero-Trust Blocked Yourself', resolution: 'Policy allow-listed!' },
    { code: 'NV-612', title: 'CVE Scanner Flagged hello-world', resolution: 'False positive cleared!' },
    { code: 'NV-777', title: 'Enforcer Quarantined Coffee Bot', resolution: 'Traffic unblocked!' },
  ],
};

export const WAVE_QUIPS: string[] = [
  'Works on my laptop — deploying straight to prod!',
  'Someone ran kubectl delete --all without -n...',
  'BOSS RAID: Longhorn wants 400% of your disk!',
  'PagerDuty just woke up three timezones.',
  'helm upgrade --force: what could possibly go wrong?',
  'BOSS RAID: Replicas are arguing over who is primary!',
  'git push --force on Friday at 16:59.',
  'YAML indentation is off by one space. Good luck.',
  'BOSS RAID: Storage cluster achieved sentience!',
];

export const COMBO_QUIPS: Record<number, string> = {
  5: '5x ON-CALL HERO!',
  10: '10x ZERO DOWNTIME!',
  15: '15x PRODUCTION LEGEND!',
  20: '20x SUSE KERNEL WIZARD!',
};

export const RESCUE_QUIPS: string[] = [
  'PAIR PROGRAMMING MODE! +1000',
  'HA DUAL GEEKO ACTIVE! +1000',
  'REPLICA RESCUED! +1000',
];

export const SUSE_SUPPORT_QUIPS: string[] = [
  'Ticket #42069 closed — Support wiped the swarm!',
  'Have you tried turning the bugs off forever? DONE!',
  'L3 engineer spotted the missing YAML space. BOOM!',
  'Support hotfix deployed — swarm vaporized!',
];

export const PREMIUM_SUPPORT_QUIPS: string[] = [
  'Dedicated TAM answered on ring 1 — FULL SCREEN WIPED!',
  'Sev-1 VIP Hotline: Even Longhorn surrendered instantly!',
  '15-min SLA? Premium Support nuked prod bugs in 0.4ms!',
  'Executive escalation engaged — 100% uptime restored!',
];

export const ROLLBACK_QUIPS: string[] = [
  'git revert + helm rollback: Bugs frozen in time!',
  'Rolled back Friday 5PM deploy — enemies stuck Pending!',
  'Snapshot restored — bugs crawling in slow-motion!',
];

export const AUTOSCALE_QUIPS: string[] = [
  'HPA scaled replicas: 1 -> 2 Dual Geeko!',
  'HorizontalPodAutoscaler deployed your wingman!',
  'High-Availability Geeko cluster online!',
];

export const BOSS_INTRO_TAUNTS: string[] = [
  'LONGHORN: Say goodbye to your PersistentVolumes!',
  'LONGHORN: Rebuilding at 99%... FOREVER!',
  'LONGHORN: Hope you backed up /var/lib/longhorn!',
];

export const BOSS_PANIC_TAUNTS: string[] = [
  'LONGHORN: WAIT! Let me attach one more PVC!',
  'LONGHORN: Who paged SUSE Premium Support?!',
  'LONGHORN: Initiating emergency Split-Brain!',
];

export const GAME_OVER_POSTMORTEMS: string[] = [
  'Postmortem: Blamed DNS. Again.',
  'Root cause: Pushed straight to main on Friday at 16:59.',
  'Incident report: Worked on localhost, exploded in prod.',
  'Postmortem: Off-by-one space in values.yaml.',
  'Root cause: Forgot to renew the TLS cert from 2019.',
  'Status page: "Minor elevated error rates" (cluster on fire).',
];

export function pickBugTicket(type: EnemyType, seed: number): BugTicket {
  if (type === 'longhorn') {
    return LONGHORN_BOSS_BUGS[Math.abs(seed) % LONGHORN_BOSS_BUGS.length];
  }
  const pool = PRODUCT_BUG_TICKETS[type];
  return pool[Math.abs(seed) % pool.length];
}

export function getWaveQuip(wave: number): string {
  return WAVE_QUIPS[(Math.max(1, wave) - 1) % WAVE_QUIPS.length];
}

export function pickQuip(list: string[], seed: number): string {
  return list[Math.abs(seed) % list.length];
}
