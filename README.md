# Geeko Galaga

A retro arcade Galaga clone starring a SUSE-inspired **Geeko Starfighter** defending the cluster against invading Kubernetes and cloud-native product bugs.

## Enemy Hierarchy

| Tier | Product Bug | Base HP / Shield | Formation / Diving Pts | Behavior |
| :--- | :--- | :--- | :--- | :--- |
| **Scout (Easiest & Smallest)** | **K3s** | 1 HP | 100 / 200 | Compact edge-cluster micro-bug; agile curved dives |
| **Scout (Small)** | **RKE2** | 1 HP | 150 / 300 | Hardened scout dropping glitch darts |
| **Heavy (Dangerous)** | **Rancher** | 2 HP | 350 / 600 | Multi-cluster steer-head firing twin parallel bolts |
| **Heavy (Dangerous)** | **Harvester** | 3 HP | 450 / 750 | Armored HCI bug firing 3-way fan spreads |
| **Heavy (Dangerous)** | **Observability** | 3 HP | 500 / 850 | All-seeing telemetry bug firing player-aimed beams |
| **Heavy (Dangerous)** | **NeuVector** | 3 HP + 2 Shield | 600 / 1,000 | Zero-trust shielded bug firing 3-way diamond bursts |
| **Apex Boss (The Worst)** | **Longhorn** | 8+ HP + 3+ Shield (26+ HP on Boss Raid waves) | 1,500 / 3,000+ | Tractor beam capture, 5-way horn volleys, and shootable volume mines |

### Dual Geeko Rescue Mechanic
Just like classic Galaga, a **Longhorn** commander can descend and project a **Tractor Beam**. If your Geeko is captured, launch your next ship and destroy that specific Longhorn—your captured Geeko is rescued and docks beside you, unlocking **Dual Geeko Twin-Fighter Mode** (+1,000 bonus points and quad-cannon fire).

## Controls

- **Desktop**: `Arrow Left / Right` or `A / D` to steer · `Space / Z / Arrow Up` to fire · `P / Esc` to pause · `M` to mute.
- **iPhone & Android**: Touch-drag directly on the arena (auto-fires while steering) or use the bottom arcade controls (`Left`, `Right`, `Auto`, `Fire`).

## Score Dashboard

Scores are persisted locally in browser storage (`geeko_galaga_scores_v1`) so they work offline on desktop, iPhone, and Android. The **Scores** tab includes:
- Personal best and arcade record KPIs
- Sortable leaderboard (Score, Wave, Accuracy, Longhorns Defeated)
- Lifetime personal kill count broken down by all 7 product logos
- JSON export and safe inline board reset

## Local Development & Testing

```bash
npm install
npm run dev       # Start local dev server on http://localhost:3000
npm test          # Run automated engine & scoring test suite
npm run lint      # TypeScript static typecheck
npm run build     # Production web + PWA service worker build
```

## Mobile Local Installation (iPhone & Android)

See [`docs/MOBILE_BUILDS.md`](docs/MOBILE_BUILDS.md) for:
1. **Instant Offline Install (PWA)** on iPhone (Safari → Add to Home Screen) and Android (Chrome → Install App).
2. **Native Local Builds** using Capacitor (`npm run mobile:android` for `.apk`, `npm run mobile:ios` for Xcode local deployment).

## Audit & Adversarial Review

See [`docs/AUDIT_REPORT.md`](docs/AUDIT_REPORT.md) for the complete 4-reviewer + 4-attacker audit log and verified fixes.
