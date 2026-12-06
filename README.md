# Geeko Galaga

Pilot a Geeko starfighter through waves of Kubernetes and cloud-native bugs in a retro browser arcade shooter. Dodge diving enemies, collect power-ups, and take on a Longhorn raid boss every third stage.

![Geeko Galaga arcade artwork](src/assets/images/geeko_galaga_emblem_1796556965168.jpg)

## Play locally

Use Node.js 22.12 or later and Bun.

```bash
bun install --frozen-lockfile
bun run dev
```

Open [localhost:3000](http://localhost:3000) and select **Start Game**.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Steer | ← / → or A / D | Drag across the arena or use the on-screen arrows |
| Fire | Space, Z, or ↑ | Drag to fire while steering, or use Fire or Auto |
| Pause or resume | P or Esc | Tap the pause or resume button |
| Toggle sound | M | Tap the sound button |

Use the gamepad button to show the touch controls. If a Longhorn captures your ship, destroy that commander with your next ship to rescue it. The two ships dock together for quad-cannon fire and a 1,000-point bonus.

### Enemies

| Enemy | Base HP / shield | Formation / diving points | Attack |
| --- | --- | --- | --- |
| K3s | 1 | 100 / 200 | Curved dives |
| RKE2 | 1 | 150 / 300 | Glitch darts |
| Rancher | 2 | 350 / 600 | Parallel bolts |
| Harvester | 3 | 450 / 750 | Three-way spread |
| Observability | 3 | 500 / 850 | Aimed beams |
| NeuVector | 3 / 2 | 600 / 1,000 | Diamond bursts |
| Longhorn | 8+ / 3+ (26+ HP on raid stages) | 1,500 / 3,000+ | Tractor beam, volleys, and shootable mines |

## Scores and offline play

Save a run with your callsign to record your eliminations and compete for a spot in the local Top 15. The Scores tab shows your personal best, cumulative kills by enemy, and a sortable leaderboard. You can export the leaderboard and kill totals as JSON or reset them from the dashboard. Each browser profile keeps its own scores.

To install the web app, open the deployed game online first. On iPhone or iPad, use Safari’s **Share → Add to Home Screen**. On Android, use **Install App** in Chrome when available. See the [mobile build guide](docs/MOBILE_BUILDS.md) for offline installation and native Android and iOS builds.

## Develop and verify

```bash
bun test                  # Engine, scoring, and PWA icon tests
bun run lint              # TypeScript checks
bun run build             # Production bundle and service worker in dist/
bun run preview           # Serve the production build locally
```

The game simulation, enemy catalog, rendering, and scoring live in [src/game](src/game/). The React arena, dashboard, and install controls live in [src/components](src/components/). See the [audit report](docs/AUDIT_REPORT.md) for earlier findings and fixes.
