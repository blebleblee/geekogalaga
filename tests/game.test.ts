import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ENEMY_CATALOG, GAME_WIDTH, PLAYER_MARGIN_X } from '../src/game/catalog';
import {
  consumePendingAudio,
  createInitialState,
  startNewGame,
  stepGame,
} from '../src/game/engine';
import {
  aggregateLifetimeKills,
  computeAccuracy,
  loadScoreboard,
  loadScores,
  resetScoresToDefault,
  sanitizeCallsign,
  saveScoreEntry,
  SEEDED_SCORES,
  type StorageLike,
} from '../src/game/scoring';
import type { GameInput } from '../src/game/types';
import { buildWaveEnemies } from '../src/game/waves';

const IDLE_INPUT: GameInput = {
  left: false,
  right: false,
  fire: false,
  pointerX: null,
};

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

describe('Geeko Galaga — Enemy Catalog & Wave Hierarchy', () => {
  it('orders enemy difficulty properly: k3s/rke2 smallest & 1 HP, heavies harder, longhorn worst', () => {
    assert.equal(ENEMY_CATALOG.k3s.baseHp, 1);
    assert.equal(ENEMY_CATALOG.rke2.baseHp, 1);
    assert.ok(ENEMY_CATALOG.k3s.radius < ENEMY_CATALOG.rancher.radius);
    assert.ok(ENEMY_CATALOG.rke2.radius < ENEMY_CATALOG.harvester.radius);

    assert.ok(ENEMY_CATALOG.rancher.baseHp >= 2);
    assert.ok(ENEMY_CATALOG.harvester.baseHp >= 3);
    assert.ok(ENEMY_CATALOG.observability.baseHp >= 3);
    assert.ok(ENEMY_CATALOG.neuvector.baseShield >= 2);

    // Longhorn must be the toughest and highest scoring enemy
    for (const key of ['k3s', 'rke2', 'rancher', 'harvester', 'observability', 'neuvector'] as const) {
      assert.ok(ENEMY_CATALOG.longhorn.baseHp > ENEMY_CATALOG[key].baseHp);
      assert.ok(ENEMY_CATALOG.longhorn.formationPoints > ENEMY_CATALOG[key].formationPoints);
      assert.ok(ENEMY_CATALOG.longhorn.radius > ENEMY_CATALOG[key].radius);
    }
  });

  it('spawns Longhorn Boss Raid every 3rd wave', () => {
    const wave1 = buildWaveEnemies(1, 1);
    assert.equal(wave1.isBossWave, false);
    assert.ok(wave1.enemies.some((e) => e.type === 'k3s'));
    assert.ok(wave1.enemies.some((e) => e.type === 'rke2'));
    assert.ok(wave1.enemies.some((e) => e.type === 'longhorn'));

    const wave3 = buildWaveEnemies(3, 1);
    assert.equal(wave3.isBossWave, true);
    const boss = wave3.enemies.find((e) => e.isBossRaid);
    assert.ok(boss, 'Wave 3 must include a Longhorn raid boss');
    assert.equal(boss.type, 'longhorn');
    assert.ok(boss.maxHp >= 24, 'Raid boss should have massive HP');
  });
});

describe('Geeko Galaga — Core Engine Simulation', () => {
  it('clamps player movement cleanly inside horizontal arena bounds', () => {
    const state = startNewGame(0);
    for (let i = 0; i < 120; i++) {
      stepGame(state, { ...IDLE_INPUT, left: true }, 0.04);
    }
    assert.ok(state.player.x >= PLAYER_MARGIN_X);

    for (let i = 0; i < 240; i++) {
      stepGame(state, { ...IDLE_INPUT, right: true }, 0.04);
    }
    assert.ok(state.player.x <= GAME_WIDTH - PLAYER_MARGIN_X);
  });

  it('clamps huge dt spikes to avoid physics tunneling', () => {
    const state = startNewGame(0);
    const startX = state.player.x;
    stepGame(state, { ...IDLE_INPUT, right: true }, 10.0);
    assert.ok(state.player.x - startX < 30, 'dt must be clamped to <= 0.05s');
  });

  it('fires twin plasma bolts and tracks exact shotsFired and audio events', () => {
    const state = startNewGame(0);
    consumePendingAudio(state);
    stepGame(state, { ...IDLE_INPUT, fire: true }, 0.016);
    const playerBullets = state.bullets.filter((b) => b.owner === 'player');
    assert.equal(playerBullets.length, 2);
    assert.equal(state.shotsFired, 2);
    const audio = consumePendingAudio(state);
    assert.ok(audio.includes('shoot'));
  });

  it('ignores player bullets against unspawned ENTERING enemies waiting on enterDelay', () => {
    const state = startNewGame(0);
    state.enemies = [
      {
        id: 77,
        type: 'longhorn',
        x: 20,
        y: 200,
        homeX: 270,
        homeY: 110,
        vx: 0,
        vy: 0,
        hp: 8,
        maxHp: 8,
        shieldHp: 0,
        maxShieldHp: 0,
        radius: 44,
        state: 'ENTERING',
        enterProgress: 0,
        enterDelay: 1.0,
        enterSide: -1,
        diveTime: 0,
        diveDuration: 3,
        diveStartX: 20,
        diveStartY: 200,
        diveTargetX: 270,
        beamTimer: 0,
        hasCapturedShip: false,
        fireCooldown: 9,
        hitFlashTimer: 0,
        isBossRaid: true,
        animOffset: 0,
        bugCode: 'LH-9999',
        bugTitle: 'Volume Stuck Attaching Forever',
        bugResolution: 'Detached, remounted & healthy!',
      },
    ];
    state.bullets.push({
      id: 78,
      x: 20,
      y: 205,
      vx: 0,
      vy: -700,
      owner: 'player',
      color: '#30BA78',
      radius: 4,
      damage: 1,
      kind: 'plasma',
      age: 0,
    });

    stepGame(state, IDLE_INPUT, 0.02);
    assert.equal(state.enemies[0].hp, 8);
  });

  it('absorbs opening hits on NeuVector shield before reducing HP', () => {
    const state = startNewGame(0);
    state.enemies = [
      {
        id: 99,
        type: 'neuvector',
        x: 270,
        y: 300,
        homeX: 270,
        homeY: 300,
        vx: 0,
        vy: 0,
        hp: 3,
        maxHp: 3,
        shieldHp: 2,
        maxShieldHp: 2,
        radius: 23,
        state: 'FORMATION',
        enterProgress: 1,
        enterDelay: 0,
        enterSide: 1,
        diveTime: 0,
        diveDuration: 3,
        diveStartX: 270,
        diveStartY: 300,
        diveTargetX: 270,
        beamTimer: 0,
        hasCapturedShip: false,
        fireCooldown: 9,
        hitFlashTimer: 0,
        isBossRaid: false,
        animOffset: 0,
        bugCode: 'NV-403',
        bugTitle: 'Zero-Trust Blocked Yourself',
        bugResolution: 'Policy allow-listed!',
      },
    ];
    state.bullets.push({
      id: 100,
      x: 270,
      y: 315,
      vx: 0,
      vy: -700,
      owner: 'player',
      color: '#30BA78',
      radius: 4,
      damage: 1,
      kind: 'plasma',
      age: 0,
    });

    stepGame(state, IDLE_INPUT, 0.02);
    assert.equal(state.enemies[0].shieldHp, 1);
    assert.equal(state.enemies[0].hp, 3);
    assert.ok(consumePendingAudio(state).includes('shield_hit'));
  });

  it('supports Longhorn tractor beam capture and Dual Geeko rescue even while respawning', () => {
    const state = startNewGame(0);
    state.player.invulnTimer = 0;
    state.player.x = 270;
    state.player.lives = 3;

    const longhorn = {
      id: 500,
      type: 'longhorn' as const,
      x: 270,
      y: 445,
      homeX: 270,
      homeY: 110,
      vx: 0,
      vy: 0,
      hp: 1,
      maxHp: 8,
      shieldHp: 0,
      maxShieldHp: 3,
      radius: 30,
      state: 'TRACTOR_BEAM' as const,
      enterProgress: 1,
      enterDelay: 0,
      enterSide: 1 as const,
      diveTime: 1,
      diveDuration: 4,
      diveStartX: 270,
      diveStartY: 110,
      diveTargetX: 270,
      beamTimer: 0.6,
      hasCapturedShip: false,
      fireCooldown: 9,
      hitFlashTimer: 0,
      isBossRaid: false,
      animOffset: 0,
      bugCode: 'LH-4040',
      bugTitle: 'Replica Split-Brain Panic',
      bugResolution: 'Quorum restored — 3/3 replicas synced!',
    };
    state.enemies = [longhorn];

    // Step 1: Tractor beam captures player (player enters respawn state)
    stepGame(state, IDLE_INPUT, 0.03);
    assert.equal(longhorn.hasCapturedShip, true);
    assert.equal(state.player.lives, 2);
    assert.equal(state.player.alive, false);

    // Step 2: In-flight player shot kills Longhorn while player is still respawning
    state.bullets.push({
      id: 501,
      x: longhorn.x,
      y: longhorn.y + 10,
      vx: 0,
      vy: -700,
      owner: 'player',
      color: '#30BA78',
      radius: 4,
      damage: 2,
      kind: 'plasma',
      age: 0,
    });
    stepGame(state, IDLE_INPUT, 0.02);

    assert.equal(state.player.dualFighter, true);
    assert.equal(state.rescues, 1);
    assert.equal(state.killsByType.longhorn, 1);
    assert.ok(state.score >= 2500);
  });

  it('transitions to WAVE_CLEAR, clears lingering enemy bullets, and spawns wave 2', () => {
    const state = startNewGame(0);
    state.enemies = [
      {
        id: 10,
        type: 'k3s',
        x: 270,
        y: 300,
        homeX: 270,
        homeY: 300,
        vx: 0,
        vy: 0,
        hp: 1,
        maxHp: 1,
        shieldHp: 0,
        maxShieldHp: 0,
        radius: 15,
        state: 'FORMATION',
        enterProgress: 1,
        enterDelay: 0,
        enterSide: 1,
        diveTime: 0,
        diveDuration: 3,
        diveStartX: 270,
        diveStartY: 300,
        diveTargetX: 270,
        beamTimer: 0,
        hasCapturedShip: false,
        fireCooldown: 9,
        hitFlashTimer: 0,
        isBossRaid: false,
        animOffset: 0,
        bugCode: 'K3S-101',
        bugTitle: 'SQLite Locked on Raspberry Pi',
        bugResolution: 'Wal-mode unlocked!',
      },
    ];
    state.bullets.push(
      {
        id: 11,
        x: 270,
        y: 308,
        vx: 0,
        vy: -700,
        owner: 'player',
        color: '#30BA78',
        radius: 4,
        damage: 1,
        kind: 'plasma',
        age: 0,
      },
      {
        id: 12,
        x: 100,
        y: 420,
        vx: 0,
        vy: 260,
        owner: 'enemy',
        color: '#F87171',
        radius: 4,
        damage: 1,
        kind: 'horn_bolt',
        age: 0,
      },
    );

    stepGame(state, IDLE_INPUT, 0.02);
    assert.equal(state.status, 'WAVE_CLEAR');
    assert.equal(state.bullets.filter((b) => b.owner === 'enemy').length, 0);

    for (let i = 0; i < 60; i++) {
      stepGame(state, IDLE_INPUT, 0.04);
    }
    assert.equal(state.status, 'PLAYING');
    assert.equal(state.wave, 2);
    assert.ok(state.enemies.length > 0);
  });

  it('reaches GAME_OVER cleanly when last life is lost', () => {
    const state = startNewGame(0);
    state.player.lives = 1;
    state.player.invulnTimer = 0;
    state.enemies = [];
    state.bullets.push({
      id: 200,
      x: state.player.x,
      y: state.player.y - 5,
      vx: 0,
      vy: 300,
      owner: 'enemy',
      color: '#F87171',
      radius: 6,
      damage: 1,
      kind: 'horn_bolt',
      age: 0,
    });

    stepGame(state, IDLE_INPUT, 0.02);
    assert.equal(state.status, 'GAME_OVER');
    assert.equal(state.player.lives, 0);
  });

  it('starts in TITLE_MENU, advances ambientTime for 3D deck animation, and keeps gameplay idle', () => {
    const idle = createInitialState(1000);
    assert.equal(idle.status, 'TITLE_MENU');
    stepGame(idle, { ...IDLE_INPUT, fire: true }, 0.04);
    assert.equal(idle.bullets.length, 0);
    assert.ok(idle.ambientTime > 0, 'ambientTime must advance on TITLE_MENU for pseudo-3D deck motion');
  });

  it('resolves Longhorn boss bug tickets with toast, patch log, shockwaves, and clamped power-ups', () => {
    const state = startNewGame(0);
    state.enemies = [
      {
        id: 1,
        type: 'longhorn',
        x: 270,
        y: 122,
        homeX: 270,
        homeY: 122,
        vx: 0,
        vy: 0,
        hp: 1,
        maxHp: 26,
        shieldHp: 0,
        maxShieldHp: 6,
        radius: 38,
        state: 'FORMATION',
        enterProgress: 1,
        enterDelay: 0,
        enterSide: 1,
        diveTime: 0,
        diveDuration: 4,
        diveStartX: 270,
        diveStartY: 122,
        diveTargetX: 270,
        beamTimer: 0,
        hasCapturedShip: false,
        fireCooldown: 9,
        hitFlashTimer: 0,
        isBossRaid: true,
        animOffset: 0,
        bugCode: 'LH-9999',
        bugTitle: 'Volume Stuck Attaching Forever',
        bugResolution: 'Detached, remounted & healthy!',
      },
      {
        id: 2,
        type: 'longhorn',
        x: 10, // Near left edge to verify power-up X clamp
        y: 260,
        homeX: 10,
        homeY: 260,
        vx: 0,
        vy: 0,
        hp: 1,
        maxHp: 8,
        shieldHp: 0,
        maxShieldHp: 0,
        radius: 30,
        state: 'DIVING',
        enterProgress: 1,
        enterDelay: 0,
        enterSide: 1,
        diveTime: 0,
        diveDuration: 4,
        diveStartX: 10,
        diveStartY: 260,
        diveTargetX: 10,
        beamTimer: 0,
        hasCapturedShip: false,
        fireCooldown: 9,
        hitFlashTimer: 0,
        isBossRaid: false,
        animOffset: 0,
        bugCode: 'LH-4040',
        bugTitle: 'Replica Split-Brain Panic',
        bugResolution: 'Quorum restored — 3/3 replicas synced!',
      },
    ];
    state.bullets.push(
      {
        id: 901,
        x: 270,
        y: 132,
        vx: 0,
        vy: -700,
        owner: 'player',
        color: '#30BA78',
        radius: 4,
        damage: 2,
        kind: 'plasma',
        age: 0,
      },
      {
        id: 902,
        x: 28,
        y: 270,
        vx: 0,
        vy: -700,
        owner: 'player',
        color: '#30BA78',
        radius: 8,
        damage: 2,
        kind: 'plasma',
        age: 0,
      },
    );

    stepGame(state, IDLE_INPUT, 0.02);
    assert.ok(state.activeBugToast, 'Killing Longhorn boss must display resolved bug toast');
    assert.ok(['LH-9999', 'LH-4040'].includes(state.activeBugToast.code));
    assert.ok(state.resolvedBugs.length >= 1);
    assert.ok(state.shockwaves.length >= 2, 'Boss kill should emit double shockwaves');
    for (const p of state.powerUps) {
      assert.ok(
        p.x >= 44 && p.x <= GAME_WIDTH - 44,
        'Power-up spawn X must be clamped inside safe horizontal margins',
      );
    }
  });

  it('allows sustained quad-cannon salvos in Dual Geeko + Rapid Fire mode without starving at 10 bullets', () => {
    const state = startNewGame(0);
    state.player.dualFighter = true;
    state.player.rapidFireTimer = 5;
    // Keep one target far off to the right so WAVE_CLEAR does not halt firing
    state.enemies = [
      {
        id: 999,
        type: 'k3s',
        x: 500,
        y: 120,
        homeX: 500,
        homeY: 120,
        vx: 0,
        vy: 0,
        hp: 99,
        maxHp: 99,
        shieldHp: 0,
        maxShieldHp: 0,
        radius: 14,
        state: 'FORMATION',
        enterProgress: 1,
        enterDelay: 0,
        enterSide: 1,
        diveTime: 0,
        diveDuration: 3,
        diveStartX: 500,
        diveStartY: 120,
        diveTargetX: 500,
        beamTimer: 0,
        hasCapturedShip: false,
        fireCooldown: 99,
        hitFlashTimer: 0,
        isBossRaid: false,
        animOffset: 0,
        bugCode: 'K3S-101',
        bugTitle: 'SQLite Locked on Raspberry Pi',
        bugResolution: 'Wal-mode unlocked!',
      },
    ];

    for (let i = 0; i < 20; i++) {
      stepGame(state, { ...IDLE_INPUT, fire: true }, 0.025);
    }
    const playerBullets = state.bullets.filter((b) => b.owner === 'player');
    assert.ok(playerBullets.length >= 12, `Expected >= 12 active dual rapid bullets, got ${playerBullets.length}`);
  });

  it('SUSE Support L3 wipes scouts, heavies, standard Longhorns, clears bullets, and nukes Raid Boss by 14 HP', () => {
    const state = startNewGame(0);
    consumePendingAudio(state);
    state.enemies = [
      {
        id: 1001,
        type: 'k3s',
        x: 120,
        y: 180,
        homeX: 120,
        homeY: 180,
        vx: 0,
        vy: 0,
        hp: 1,
        maxHp: 1,
        shieldHp: 0,
        maxShieldHp: 0,
        radius: 14,
        state: 'FORMATION',
        enterProgress: 1,
        enterDelay: 0,
        enterSide: 1,
        diveTime: 0,
        diveDuration: 3,
        diveStartX: 120,
        diveStartY: 180,
        diveTargetX: 120,
        beamTimer: 0,
        hasCapturedShip: false,
        fireCooldown: 9,
        hitFlashTimer: 0,
        isBossRaid: false,
        animOffset: 0,
        bugCode: 'K3S-101',
        bugTitle: 'SQLite Locked',
        bugResolution: 'Unlocked!',
      },
      {
        id: 1002,
        type: 'neuvector',
        x: 240,
        y: 180,
        homeX: 240,
        homeY: 180,
        vx: 0,
        vy: 0,
        hp: 4,
        maxHp: 4,
        shieldHp: 2,
        maxShieldHp: 2,
        radius: 22,
        state: 'FORMATION',
        enterProgress: 1,
        enterDelay: 0,
        enterSide: 1,
        diveTime: 0,
        diveDuration: 3,
        diveStartX: 240,
        diveStartY: 180,
        diveTargetX: 240,
        beamTimer: 0,
        hasCapturedShip: false,
        fireCooldown: 9,
        hitFlashTimer: 0,
        isBossRaid: false,
        animOffset: 0,
        bugCode: 'NV-403',
        bugTitle: 'Zero-Trust Blocked Yourself',
        bugResolution: 'Allow-listed!',
      },
      {
        id: 1003,
        type: 'longhorn',
        x: 270,
        y: 122,
        homeX: 270,
        homeY: 122,
        vx: 0,
        vy: 0,
        hp: 26,
        maxHp: 26,
        shieldHp: 6,
        maxShieldHp: 6,
        radius: 38,
        state: 'FORMATION',
        enterProgress: 1,
        enterDelay: 0,
        enterSide: 1,
        diveTime: 0,
        diveDuration: 4,
        diveStartX: 270,
        diveStartY: 122,
        diveTargetX: 270,
        beamTimer: 0,
        hasCapturedShip: false,
        fireCooldown: 9,
        hitFlashTimer: 0,
        isBossRaid: true,
        animOffset: 0,
        bugCode: 'LH-9999',
        bugTitle: 'Volume Stuck Attaching Forever',
        bugResolution: 'Detached & healthy!',
      },
    ];
    state.bullets.push({
      id: 1004,
      x: 150,
      y: 400,
      vx: 0,
      vy: 280,
      owner: 'enemy',
      color: '#FF4D4D',
      radius: 4,
      damage: 1,
      kind: 'horn_bolt',
      age: 0,
    });
    state.powerUps.push({
      id: 1005,
      x: state.player.x,
      y: state.player.y - 2,
      vy: 80,
      kind: 'suse_support',
      age: 0,
    });

    stepGame(state, IDLE_INPUT, 0.02);

    // Swarm wiped, only Raid Boss survives with 26 - 14 = 12 HP and 0 shield
    assert.equal(state.enemies.length, 1);
    assert.equal(state.enemies[0].isBossRaid, true);
    assert.equal(state.enemies[0].hp, 12);
    assert.equal(state.enemies[0].shieldHp, 0);
    assert.equal(state.bullets.filter((b) => b.owner === 'enemy').length, 0);
    assert.ok(state.supportBanner?.title.includes('SUSE SUPPORT'));
    assert.ok(state.screenFlashTimer > 0);
    assert.ok(state.supportSweepY > 0);
    assert.ok(consumePendingAudio(state).includes('support_wipe'));
    assert.equal(state.killsByType.k3s, 1);
    assert.equal(state.killsByType.neuvector, 1);
  });

  it('Premium Support 24/7 instantly wipes ALL enemies including a full-HP Longhorn Raid Boss', () => {
    const state = startNewGame(0);
    consumePendingAudio(state);
    state.enemies = [
      {
        id: 2001,
        type: 'longhorn',
        x: 270,
        y: 122,
        homeX: 270,
        homeY: 122,
        vx: 0,
        vy: 0,
        hp: 30,
        maxHp: 30,
        shieldHp: 8,
        maxShieldHp: 8,
        radius: 38,
        state: 'FORMATION',
        enterProgress: 1,
        enterDelay: 0,
        enterSide: 1,
        diveTime: 0,
        diveDuration: 4,
        diveStartX: 270,
        diveStartY: 122,
        diveTargetX: 270,
        beamTimer: 0,
        hasCapturedShip: false,
        fireCooldown: 9,
        hitFlashTimer: 0,
        isBossRaid: true,
        animOffset: 0,
        bugCode: 'LH-1337',
        bugTitle: 'iSCSI Target Ghosted Worker Node',
        bugResolution: 'Storage exorcised!',
      },
      {
        id: 2002,
        type: 'rancher',
        x: 150,
        y: 220,
        homeX: 150,
        homeY: 220,
        vx: 0,
        vy: 0,
        hp: 3,
        maxHp: 3,
        shieldHp: 0,
        maxShieldHp: 0,
        radius: 20,
        state: 'FORMATION',
        enterProgress: 1,
        enterDelay: 0,
        enterSide: 1,
        diveTime: 0,
        diveDuration: 3,
        diveStartX: 150,
        diveStartY: 220,
        diveTargetX: 150,
        beamTimer: 0,
        hasCapturedShip: false,
        fireCooldown: 9,
        hitFlashTimer: 0,
        isBossRaid: false,
        animOffset: 0,
        bugCode: 'RNC-418',
        bugTitle: 'Cluster Stuck Updating',
        bugResolution: 'Ready=True!',
      },
    ];
    state.powerUps.push({
      id: 2003,
      x: state.player.x,
      y: state.player.y - 2,
      vy: 80,
      kind: 'premium_support',
      age: 0,
    });

    stepGame(state, IDLE_INPUT, 0.02);

    assert.equal(state.enemies.length, 0, 'Premium Support must vaporize EVERY enemy including Raid Boss');
    assert.equal(state.status, 'WAVE_CLEAR');
    assert.equal(state.killsByType.longhorn, 1);
    assert.equal(state.killsByType.rancher, 1);
    assert.ok(state.player.invulnTimer >= 2.9);
    assert.ok(state.supportBanner?.title.includes('PREMIUM SUPPORT'));
    assert.ok(state.resolvedBugs.some((b) => b.code === 'LH-1337'));
    assert.ok(consumePendingAudio(state).includes('premium_wipe'));
  });

  it('Helm Rollback freezes enemies in slow motion, and HPA Autoscale deploys Dual Geeko + boss panic taunts', () => {
    const state = startNewGame(0);
    state.enemies = [
      {
        id: 3001,
        type: 'longhorn',
        x: 270,
        y: 122,
        homeX: 270,
        homeY: 122,
        vx: 0,
        vy: 0,
        hp: 10,
        maxHp: 26, // Below 55% HP -> should trigger bossPanicTriggered!
        shieldHp: 0,
        maxShieldHp: 6,
        radius: 38,
        state: 'FORMATION',
        enterProgress: 1,
        enterDelay: 0,
        enterSide: 1,
        diveTime: 0,
        diveDuration: 4,
        diveStartX: 270,
        diveStartY: 122,
        diveTargetX: 270,
        beamTimer: 0,
        hasCapturedShip: false,
        fireCooldown: 9,
        hitFlashTimer: 0,
        isBossRaid: true,
        animOffset: 0,
        bugCode: 'LH-4040',
        bugTitle: 'Replica Split-Brain Panic',
        bugResolution: 'Quorum restored!',
      },
    ];
    state.powerUps.push(
      {
        id: 3002,
        x: state.player.x,
        y: state.player.y - 2,
        vy: 80,
        kind: 'helm_rollback',
        age: 0,
      },
      {
        id: 3003,
        x: state.player.x,
        y: state.player.y - 1,
        vy: 80,
        kind: 'kubectl_scale',
        age: 0,
      },
    );

    consumePendingAudio(state);
    stepGame(state, IDLE_INPUT, 0.02);

    assert.ok(state.freezeTimer > 5.5, 'Helm Rollback must activate ~6s freezeTimer');
    assert.equal(state.player.dualFighter, true, 'HPA Autoscale must deploy Dual Geeko');
    assert.equal(state.bossPanicTriggered, true, 'Low-HP Raid Boss must trigger panic taunt');
    assert.ok(state.bossTaunt && state.bossTaunt.text.includes('LONGHORN'));
    const audio = consumePendingAudio(state);
    assert.ok(audio.includes('freeze'));
    assert.ok(audio.includes('rescue'));

    // Grabbing a second HPA Autoscale while already Dual Geeko grants Rapid Fire + Shield!
    state.powerUps.push({
      id: 3004,
      x: state.player.x,
      y: state.player.y - 2,
      vy: 80,
      kind: 'kubectl_scale',
      age: 0,
    });
    const formationBefore = state.formationTime;
    stepGame(state, IDLE_INPUT, 0.04);
    assert.ok(state.formationTime - formationBefore < 0.01, 'Frozen enemy formationTime must advance at 12% speed');
    assert.ok(state.player.rapidFireTimer >= 8);
    assert.equal(state.player.shieldHits, 1);
  });
});

describe('Geeko Galaga — Score Dashboard Persistence & Sanitization', () => {
  it('sanitizes callsigns and calculates accuracy safely', () => {
    assert.equal(sanitizeCallsign('  suse-01!@# '), 'SUSE-01');
    assert.equal(sanitizeCallsign('a'), 'GEEKO');
    assert.equal(sanitizeCallsign('<script>'), 'SCRIPT');
    assert.equal(computeAccuracy(0, 0), 0);
    assert.equal(computeAccuracy(10, 12), 100);
    assert.equal(computeAccuracy(20, 15), 75);
  });

  it('falls back gracefully on corrupted localStorage JSON', () => {
    const storage = createMemoryStorage();
    storage.setItem('geeko_galaga_scores_v1', '{broken-json');
    const loaded = loadScores(storage);
    assert.equal(loaded.length, SEEDED_SCORES.length);
  });

  it('saves, ranks, persists, aggregates kills, handles >15 overflow rank as null, and resets cleanly', () => {
    const storage = createMemoryStorage();
    const res = saveScoreEntry(
      {
        callsign: 'ace_pilot',
        score: 99999,
        wave: 9,
        accuracy: 84,
        maxCombo: 25,
        longhornsDefeated: 14,
        killsByType: {
          k3s: 50,
          rke2: 40,
          rancher: 20,
          harvester: 15,
          observability: 12,
          neuvector: 10,
          longhorn: 14,
        },
        durationSeconds: 400,
      },
      storage,
    );

    assert.equal(res.persisted, true);
    assert.equal(res.rank, 1);
    assert.equal(res.entry.callsign, 'ACE_PILOT');

    // Fill board beyond 15 entries with higher scores, then submit a 0-point score
    for (let i = 0; i < 16; i++) {
      saveScoreEntry(
        {
          callsign: `P${i}`,
          score: 5000 + i * 100,
          wave: 2,
          accuracy: 50,
          maxCombo: 4,
          longhornsDefeated: 1,
          killsByType: {
            k3s: 1,
            rke2: 1,
            rancher: 0,
            harvester: 0,
            observability: 0,
            neuvector: 0,
            longhorn: 1,
          },
          durationSeconds: 60,
        },
        storage,
      );
    }

    const low = saveScoreEntry(
      {
        callsign: 'ROOKIE',
        score: 100,
        wave: 1,
        accuracy: 10,
        maxCombo: 1,
        longhornsDefeated: 0,
        killsByType: {
          k3s: 1,
          rke2: 0,
          rancher: 0,
          harvester: 0,
          observability: 0,
          neuvector: 0,
          longhorn: 0,
        },
        durationSeconds: 15,
      },
      storage,
    );
    assert.equal(low.persisted, true);
    assert.equal(low.rank, null);
    assert.equal(loadScoreboard(storage).lifetimeKills.k3s, 67);
    assert.equal(loadScoreboard(storage).lifetimeKills.longhorn, 30);

    const reloaded = loadScores(storage);
    assert.equal(reloaded[0].callsign, 'ACE_PILOT');
    assert.equal(reloaded.length, 15);
    assert.ok(aggregateLifetimeKills(reloaded).longhorn >= 14);

    const reset = resetScoresToDefault(storage);
    assert.equal(reset.length, SEEDED_SCORES.length);
    assert.equal(loadScoreboard(storage).lifetimeKills.longhorn, 0);
  });

  it('migrates legacy scores and keeps failed writes out of lifetime totals', () => {
    const storage = createMemoryStorage();
    const legacy = { ...SEEDED_SCORES[0], id: 'legacy', isSeeded: false };
    storage.setItem('geeko_galaga_scores_v1', JSON.stringify([legacy, SEEDED_SCORES[1]]));
    const { id, isSeeded, dateIso, ...run } = legacy;
    const before = loadScoreboard(storage);
    assert.deepEqual(before.lifetimeKills, legacy.killsByType);

    const blockedStorage = {
      ...storage,
      setItem() { throw new Error('Storage write blocked'); },
    };
    const failed = saveScoreEntry(run, blockedStorage);
    assert.equal(failed.persisted, false);
    assert.equal(failed.rank, null);
    assert.deepEqual(loadScoreboard(storage), before);

    const retry = saveScoreEntry(run, storage);
    assert.equal(retry.persisted, true);
    assert.equal(loadScoreboard(storage).lifetimeKills.k3s, legacy.killsByType.k3s * 2);
  });
});

describe('Geeko Galaga — PWA & Mobile Icon Asset Integrity', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  it('verifies all iOS/Android PNG icons have valid PNG signatures and exact IHDR dimensions', () => {
    const expected: Array<{ file: string; size: number }> = [
      { file: 'public/apple-touch-icon.png', size: 180 },
      { file: 'public/pwa-192x192.png', size: 192 },
      { file: 'public/pwa-512x512.png', size: 512 },
      { file: 'public/pwa-maskable-512x512.png', size: 512 },
    ];

    for (const item of expected) {
      const fullPath = path.resolve(process.cwd(), item.file);
      assert.ok(fs.existsSync(fullPath), `${item.file} must exist`);
      const buf = fs.readFileSync(fullPath);
      // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
      assert.deepEqual(
        Array.from(buf.subarray(0, 8)),
        [137, 80, 78, 71, 13, 10, 26, 10],
        `${item.file} must have valid PNG signature`,
      );
      const width = buf.readUInt32BE(16);
      const height = buf.readUInt32BE(20);
      assert.equal(width, item.size, `${item.file} width mismatch`);
      assert.equal(height, item.size, `${item.file} height mismatch`);
    }
  });
});
