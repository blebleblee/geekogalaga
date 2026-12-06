# Adversarial Review & Audit Report (4 Reviewers × 4 Attackers)

This report logs the structured 8-role audit conducted on **Geeko Galaga** across code architecture, playability, mobile/PWA packaging, and documentation/scoreboard integrity, followed by verified fixes.

---

## Track 1 — Code Architecture & Engine

### Reviewer 1 (Engine & TypeScript Architecture)
- Verified strict decoupling of `src/game/engine.ts`, `src/game/waves.ts`, `src/game/scoring.ts`, and `src/game/renderer.ts` with zero DOM/browser dependencies inside simulation logic.
- Verified `dt` clamping (`MAX_DT = 0.05`) prevents tunneling after tab switches.
- Verified enemy hierarchy matches specification: K3s & RKE2 (smallest, 1 HP), Rancher/Harvester/Observability/NeuVector (heavy multi-HP + shields), Longhorn (apex commander + every-3rd-wave raid boss).

### Attacker 1 (Edge-Case & State Machine Breaker) — Challenges Raised
1. **Broken Accuracy Denominator (`src/game/engine.ts`)**: Single-ship twin plasma fired 2 bullets while incrementing `shotsFired += 1`, inflating accuracy whenever both bolts connected.
2. **Lost Dual Geeko Rescue During Respawn (`src/game/engine.ts`)**: Destroying a capturing Longhorn with an in-flight shot while `player.alive === false` (during `respawnTimer`) cleared `hasCapturedShip` without granting `dualFighter = true`.
3. **Unspawned Entering Enemy Hitbox (`src/game/engine.ts`)**: Enemies waiting on `enterDelay > 0` were skipped in rendering yet still checked in bullet collision loops.
4. **Frozen Enemy Bullets on Wave Clear (`src/game/engine.ts`)**: Entering `WAVE_CLEAR` left active enemy projectiles hovering statically during the celebration banner.

### Fixes Applied & Verified
- Updated `firePlayerWeapon` to increment `shotsFired += offsets.length`.
- Updated `destroyEnemy` rescue logic to grant `dualFighter = true` whenever `state.player.lives > 0`.
- Added `if (enemy.state === 'ENTERING' && enemy.enterDelay > 0) continue;` in player-bullet collision detection.
- Cleared remaining enemy bullets into sparkle particles upon `WAVE_CLEAR`.
- Added regression tests for all 4 cases in `tests/game.test.ts`.

---

## Track 2 — Playability & Game Feel

### Reviewer 2 (Arcade Feel & Controls)
- Verified 60 FPS Canvas loop runs outside React re-render cycle with throttled HUD snapshots.
- Verified Web Audio API synthesized retro SFX safely unlocks on user gesture and supports mute (`M`).
- Verified keyboard (`Arrow`/`A-D`, `Space`/`Z`/`Up`, `P`/`Esc`) and mobile direct touch-drag + arcade buttons.

### Attacker 2 (Input & Mobile Ergonomics Breaker) — Challenges Raised
5. **Active Run Wiped When Checking Scoreboard (`src/App.tsx`, `src/components/GalagaArena.tsx`)**: Conditionally unmounting `<GalagaArena />` on tab switch destroyed in-progress waves.
6. **Mobile Viewport Overflow on Compact Phones (`src/components/GalagaArena.tsx`)**: Unconstrained `aspect-[540/760]` canvas pushed touch controls below the fold on smaller iPhone viewports (e.g., 375×667).
7. **iOS Safari Long-Press Context Menu (`src/components/GalagaArena.tsx`)**: Holding down mobile Left/Right/Fire buttons on iOS Safari could trigger text selection or context callouts.

### Fixes Applied & Verified
- Kept `<GalagaArena />` mounted across tab transitions with `isActive` prop that automatically pauses an active game and resets held keys when viewing Scores, Dossier, or Docs.
- Constrained mobile canvas height to `max-w-[min(540px,calc(62dvh*540/760))]` so HUD, arena, and touch controls fit cleanly inside one screen without scrolling.
- Added `onContextMenu={(e) => e.preventDefault()}`, `select-none`, and `touch-none` across the mobile touch control dock.

---

## Track 3 — Mobile / PWA & Local Build Packaging

### Reviewer 3 (iPhone & Android Packaging)
- Verified `vite-plugin-pwa` manifest completeness (`id`, `short_name <= 12 chars`, `standalone`, `192x192`, `512x512`, separate `maskable` icon with 15% safe zone, PNG `apple-touch-icon.png`).
- Verified Workbox offline asset caching and `OfflineIndicator` banner.
- Verified Capacitor `capacitor.config.ts` and `scripts/build-mobile.sh` for native local `.apk` and Xcode iOS builds.

### Attacker 3 (Device & Installability Breaker) — Challenges Raised
8. **Install Button Hidden on Phones (`src/App.tsx`)**: Top bar wrapped `<PWAInstallButton />` in `hidden sm:flex`, hiding the primary `Install App` / `Install on iOS` CTA on `< 640px` phone screens—the exact devices needing local installation!
9. **Unverified Icon Binaries & Script Permissions**: Needed automated binary verification of PNG headers/dimensions (`180x180`, `192x192`, `512x512`) and executable permissions on `scripts/build-mobile.sh`.

### Fixes Applied & Verified
- Made `<PWAInstallButton />` visible on all viewports including mobile phones (`flex items-center shrink-0`) while maintaining a compact single-row header well within the 15% mobile sticky cap.
- Set executable permission on `scripts/build-mobile.sh` and added binary PNG signature + IHDR dimension tests in `tests/game.test.ts`.

---

## Track 4 — Documentation & Score Dashboard Integrity

### Reviewer 4 (Docs & Leaderboard)
- Verified `README.md`, `docs/MOBILE_BUILDS.md`, and in-app `DocsAndMobileView` accurately document controls, enemy tiers, PWA installs, and native Capacitor builds.
- Verified `ScoreDashboard` displays KPIs, sortable columns, per-product kill totals, and safe inline reset confirmation.

### Attacker 4 (Data Integrity & Edge-Case Breaker) — Challenges Raised
10. **Synchronous Blob Revocation on iOS Safari (`src/components/ScoreDashboard.tsx`)**: Calling `URL.revokeObjectURL(url)` synchronously after `anchor.click()` can abort JSON export downloads on iOS Safari.
11. **`Ranked #0` Display Bug (`src/game/scoring.ts`, `src/components/GalagaArena.tsx`)**: Saving a score below the top-15 cutoff caused `findIndex(...) + 1` to evaluate to `0`, displaying `"Ranked #0"`.
12. **Input Sanitization & Corrupted Storage**: Attacked callsign input with HTML/script payloads and malformed JSON in `localStorage`.

### Fixes Applied & Verified
- Deferred `URL.revokeObjectURL(url)` by `1000ms` so mobile and desktop browsers reliably complete the JSON download.
- Updated `saveScoreEntry` to return `rank: number | null` and updated `GalagaArena` to display a clear message when outside top 15.
- Confirmed `sanitizeCallsign` strips non-alphanumeric characters and `loadScores` safely recovers from corrupted storage, backed by automated unit tests.

---

# Round 2 Adversarial Audit (Post Pseudo-3D & UI Overhaul — 4 Reviewers × 4 Attackers)

Following the machined arcade cabinet restyle and pseudo-3D rendering upgrade, a second full 8-agent audit (4 Reviewers × 4 Attackers) hunted down layout regressions, visual depth gaps, and gameplay pacing weak spots.

## Round 2 — Track 1: Header & Layout Geometry
- **Reviewer 1**: Audited sticky top bar, Bug Dossier spotlight card, and responsive mobile header alignment down to 360px width.
- **Attacker 1 Findings**:
  13. **Mini Vertical Scrollbar Next to Top Menu (`src/App.tsx`)**: Setting `overflow-x-auto` on `<nav>` caused browsers to coerce `overflow-y: auto`. The active tab indicator used `-bottom-[11px]`, protruding 11px vertically outside `<nav>` and rendering a tiny scrollbar right next to the menu.
  14. **Negative Margin Transform Hack on Dossier Logo (`src/components/BugDossierView.tsx`)**: `<GameLogo variant="hero" className="shrink-0 scale-90 -m-2" />` clipped glow bounds and could misalign flex siblings.
  15. **Tight Mobile Header Spacing (`src/App.tsx`)**: Full labels (`Bug Dossier`, `Mobile & Docs`) squeezed compact phone headers.
- **Fixes Verified**:
  - Removed `overflow-x-auto` from `<nav>` (switched to `overflow-visible`) and anchored the active indicator cleanly at `bottom-0` inside each button, eliminating the mini scrollbar completely.
  - Added an explicit `variant="spotlight"` (`112×112px`) to `GameLogo` and removed negative margins/scales.
  - Added crisp responsive mobile nav labels (`Play`, `Scores`, `Dossier`, `Docs` on `< 640px`, full labels on `sm:` and up).

## Round 2 — Track 2: Pseudo-3D Motion & Visual Juice
- **Reviewer 2**: Audited 3D perspective deck, entity banking, and canvas combat feedback.
- **Attacker 2 Findings**:
  16. **Frozen 3D Floor Grid on Title Screen (`src/game/engine.ts`, `src/game/renderer.ts`)**: `drawPerspectiveSpaceDeck` drove horizontal cross-beam motion from `state.elapsedSeconds`, which does not increment in `TITLE_MENU`—leaving the 3D trench frozen while stars drifted.
  17. **Flat Explosion & Firing Feedback (`src/game/renderer.ts`)**: Kills only emitted square particles without 3D shockwave depth cues or Geeko cannon muzzle flashes.
- **Fixes Verified**:
  - Added `state.ambientTime` advancing unconditionally in `stepGame` and connected `drawPerspectiveSpaceDeck` to it so the 3D trench smoothly glides on the title screen.
  - Added foreshortened 3D perspective explosion `shockwaves` (double-ring blast on Longhorn Raid Bosses) and glowing cannon muzzle flashes on fire.

## Round 2 — Track 3: Enjoyment, Personality & Humor Loop
- **Reviewer 3**: Evaluated emotional delight, replayability, and thematic SUSE/Kubernetes personality.
- **Attacker 3 Findings**:
  18. **Missing In-Game Personality & Boss Bug Payoff**: Product bugs looked distinct visually, yet killing a dreaded Longhorn boss didn't celebrate squashing an actual infamous Kubernetes/storage bug ticket or serve witty DevOps jokes along the run.
- **Fixes Verified**:
  - Created `src/game/humor.ts` with funny production bug tickets for every product (`LH-9999: Volume Stuck Attaching Forever`, `OBS-999: 9,999 Alertmanager Pings at 3AM`, `NV-403: Zero-Trust Blocked Yourself`, etc.), wave-start DevOps quips, combo milestone callouts, and witty Dual Geeko rescue lines.
  - Displayed the live Boss Bug Ticket nameplate above Longhorn Raid Bosses, a celebratory **"BOSS BUG RESOLVED"** canvas toast upon killing them, and a live **"Squashed Bug Tickets"** patch log in the tactical companion sidebar.

## Round 2 — Track 4: Combat Balance & Power-Up Ergonomics
- **Reviewer 4**: Audited Dual Geeko weapon caps, power-up catchability, and automated test coverage.
- **Attacker 4 Findings**:
  19. **Dual Geeko + Rapid Fire Bullet Starvation (`src/game/engine.ts`)**: `maxPlayerBullets = 10` caused firing hiccups when combining Dual Geeko (4 bolts/shot) with Rapid Fire.
  20. **Edge-Clipped Parachute Drops (`src/game/engine.ts`)**: Power-ups spawned at `enemy.x` near screen edges swayed partially off-screen while descending.
- **Fixes Verified**:
  - Raised `maxPlayerBullets` to `16` (Dual Geeko) / `12` (Rapid Fire) / `8` (Normal).
  - Clamped power-up spawn X to `[44, GAME_WIDTH - 44]` and tuned drop rates (`75%` Longhorn, `28%` Heavies).
  - Added automated regression tests in `tests/game.test.ts` verifying all Round 2 fixes.

