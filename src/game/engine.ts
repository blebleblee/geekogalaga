import {
  createEmptyKills,
  ENEMY_CATALOG,
  GAME_HEIGHT,
  GAME_WIDTH,
  PLAYER_MARGIN_X,
  PLAYER_Y,
} from './catalog';
import {
  AUTOSCALE_QUIPS,
  BOSS_INTRO_TAUNTS,
  BOSS_PANIC_TAUNTS,
  COMBO_QUIPS,
  GAME_OVER_POSTMORTEMS,
  getWaveQuip,
  pickQuip,
  PREMIUM_SUPPORT_QUIPS,
  RESCUE_QUIPS,
  ROLLBACK_QUIPS,
  SUSE_SUPPORT_QUIPS,
} from './humor';
import type {
  AudioEvent,
  Bullet,
  EnemyEntity,
  GameInput,
  GameState,
  PowerUpKind,
  ResolvedBugNotice,
  Star,
} from './types';
import { buildWaveEnemies } from './waves';

const MAX_DT = 0.05;
const EXTRA_LIFE_FIRST = 15000;
const EXTRA_LIFE_STEP = 25000;

function createStars(): Star[] {
  const tints = ['#E9F3EE', '#90EBCD', '#BAE6FD', '#FDE68A'];
  const stars: Star[] = [];
  for (let i = 0; i < 88; i++) {
    const layer = i % 3;
    stars.push({
      x: ((i * 73.13) % GAME_WIDTH),
      y: ((i * 137.71) % GAME_HEIGHT),
      speed: layer === 0 ? 22 : layer === 1 ? 48 : 88,
      size: layer === 0 ? 1.1 : layer === 1 ? 1.7 : 2.3,
      alpha: layer === 0 ? 0.35 : layer === 1 ? 0.6 : 0.9,
      tint: tints[i % tints.length],
    });
  }
  return stars;
}

export function createInitialState(highScore = 0): GameState {
  return {
    status: 'TITLE_MENU',
    score: 0,
    highScore,
    nextExtraLifeScore: EXTRA_LIFE_FIRST,
    wave: 1,
    waveBannerTimer: 0,
    waveClearTimer: 0,
    isBossWave: false,
    player: {
      x: GAME_WIDTH / 2,
      y: PLAYER_Y,
      radius: 17,
      speed: 330,
      lives: 3,
      maxLives: 5,
      invulnTimer: 0,
      fireCooldown: 0,
      dualFighter: false,
      rapidFireTimer: 0,
      shieldHits: 0,
      respawnTimer: 0,
      alive: true,
      capturedByEnemyId: null,
      bank: 0,
    },
    enemies: [],
    bullets: [],
    powerUps: [],
    particles: [],
    shockwaves: [],
    floatingScores: [],
    stars: createStars(),
    formationTime: 0,
    ambientTime: 0,
    muzzleFlashTimer: 0,
    diveTimer: 1.8,
    shotsFired: 0,
    shotsHit: 0,
    currentCombo: 0,
    maxCombo: 0,
    comboTimer: 0,
    killsByType: createEmptyKills(),
    rescues: 0,
    elapsedSeconds: 0,
    screenShake: 0,
    nextEntityId: 1,
    pendingAudio: [],
    waveQuip: getWaveQuip(1),
    activeBugToast: null,
    resolvedBugs: [],
    freezeTimer: 0,
    screenFlashTimer: 0,
    screenFlashColor: '#30BA78',
    supportSweepY: -100,
    supportSweepColor: '#30BA78',
    supportBanner: null,
    bossTaunt: null,
    bossPanicTriggered: false,
    gameOverQuip: GAME_OVER_POSTMORTEMS[0],
  };
}

export function startNewGame(highScore = 0): GameState {
  const state = createInitialState(highScore);
  state.status = 'PLAYING';
  state.player.invulnTimer = 1.6;
  spawnWave(state, 1);
  return state;
}

export function spawnWave(state: GameState, waveNumber: number): void {
  const built = buildWaveEnemies(waveNumber, state.nextEntityId);
  state.wave = waveNumber;
  state.enemies = built.enemies;
  state.nextEntityId = built.nextId;
  state.isBossWave = built.isBossWave;
  state.waveBannerTimer = built.isBossWave ? 2.8 : 2.1;
  state.waveQuip = getWaveQuip(waveNumber);
  state.diveTimer = Math.max(0.85, 2.2 - waveNumber * 0.12);
  state.bullets = state.bullets.filter((b) => b.owner === 'player');
  state.bossPanicTriggered = false;
  if (built.isBossWave) {
    state.pendingAudio.push('boss_warning');
    state.bossTaunt = {
      text: pickQuip(BOSS_INTRO_TAUNTS, waveNumber),
      timer: 4.4,
    };
  } else {
    state.bossTaunt = null;
  }
}

export function consumePendingAudio(state: GameState): AudioEvent[] {
  if (state.pendingAudio.length === 0) return [];
  const events = state.pendingAudio.slice();
  state.pendingAudio.length = 0;
  return events;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function distSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function addParticles(
  state: GameState,
  x: number,
  y: number,
  color: string,
  count: number,
  speedScale = 1,
): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + ((state.nextEntityId + i) % 7) * 0.13;
    const speed = (60 + ((i * 37) % 150)) * speedScale;
    const maxLife = 0.28 + ((i * 19) % 10) * 0.035;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 3 + (i % 3),
      color,
      alpha: 1,
      life: maxLife,
      maxLife,
    });
  }
}

function addFloatingScore(state: GameState, x: number, y: number, text: string, color: string): void {
  state.floatingScores.push({
    x,
    y,
    text,
    color,
    life: 0.95,
    maxLife: 0.95,
  });
}

function awardScore(state: GameState, points: number): void {
  state.score += points;
  if (state.score > state.highScore) {
    state.highScore = state.score;
  }
  while (state.score >= state.nextExtraLifeScore) {
    state.nextExtraLifeScore += EXTRA_LIFE_STEP;
    if (state.player.lives < state.player.maxLives) {
      state.player.lives += 1;
      state.pendingAudio.push('powerup');
      addFloatingScore(state, state.player.x, state.player.y - 34, '1UP GEEKO!', '#30BA78');
    }
  }
}

function addShockwave(
  state: GameState,
  x: number,
  y: number,
  maxRadius: number,
  color: string,
  duration = 0.42,
): void {
  state.shockwaves.push({
    x,
    y,
    radius: 6,
    maxRadius,
    color,
    life: duration,
    maxLife: duration,
  });
}

function maybeSpawnPowerUp(state: GameState, enemy: EnemyEntity): void {
  // Deterministic pseudo-random based on entity id + hits + wave so tests stay predictable
  const roll = (enemy.id * 31 + state.shotsHit * 17 + state.wave * 13) % 100;
  const isScout = enemy.type === 'k3s' || enemy.type === 'rke2';
  const threshold = enemy.type === 'longhorn' ? 85 : isScout ? 14 : 38;
  if (roll >= threshold) return;

  // Avoid crowding screen with too many simultaneous pods
  if (state.powerUps.length >= 3) return;

  let kind: PowerUpKind = 'rapid_fire';
  if (enemy.type === 'longhorn') {
    if (roll < 22) {
      kind = 'premium_support';
    } else if (roll < 42) {
      kind = 'suse_support';
    } else if (roll < 56 && state.player.lives < state.player.maxLives) {
      kind = 'extra_life';
    } else if (roll < 70) {
      kind = 'kubectl_scale';
    } else {
      kind = 'helm_rollback';
    }
  } else if (isScout) {
    if (roll < 4) {
      kind = 'suse_support';
    } else if (roll < 8) {
      kind = 'helm_rollback';
    } else if (roll < 11) {
      kind = 'rapid_fire';
    } else {
      kind = 'shield';
    }
  } else {
    // Heavies (Rancher, Harvester, Observability, NeuVector)
    if (roll < 6) {
      kind = 'premium_support';
    } else if (roll < 15) {
      kind = 'suse_support';
    } else if (roll < 22) {
      kind = 'helm_rollback';
    } else if (roll < 28) {
      kind = 'kubectl_scale';
    } else if (roll < 33) {
      kind = 'rapid_fire';
    } else {
      kind = 'shield';
    }
  }

  state.powerUps.push({
    id: state.nextEntityId++,
    x: clamp(enemy.x, 44, GAME_WIDTH - 44),
    y: enemy.y,
    vy: 70,
    kind,
    age: 0,
  });
}

function firePlayerWeapon(state: GameState): void {
  const { player } = state;
  const isRapid = player.rapidFireTimer > 0;
  const maxPlayerBullets = player.dualFighter ? 16 : isRapid ? 12 : 8;
  const activePlayerBullets = state.bullets.filter((b) => b.owner === 'player').length;
  if (activePlayerBullets >= maxPlayerBullets) return;

  player.fireCooldown = isRapid ? 0.115 : 0.195;
  state.muzzleFlashTimer = 0.085;

  if (player.dualFighter) {
    const offsets = [-21, -7, 7, 21];
    offsets.forEach((dx) => {
      state.bullets.push({
        id: state.nextEntityId++,
        x: player.x + dx,
        y: player.y - 18,
        vx: 0,
        vy: -740,
        owner: 'player',
        color: isRapid ? '#FFD700' : '#4ADE80',
        radius: 3.5,
        damage: 1,
        kind: 'plasma',
        age: 0,
      });
    });
    state.shotsFired += offsets.length;
    state.pendingAudio.push('dual_shoot');
  } else {
    const offsets = isRapid ? [-9, 0, 9] : [-7, 7];
    offsets.forEach((dx) => {
      state.bullets.push({
        id: state.nextEntityId++,
        x: player.x + dx,
        y: player.y - 18,
        vx: 0,
        vy: -720,
        owner: 'player',
        color: isRapid ? '#FFD700' : '#30BA78',
        radius: 3.5,
        damage: 1,
        kind: 'plasma',
        age: 0,
      });
    });
    state.shotsFired += offsets.length;
    state.pendingAudio.push('shoot');
  }
}

function fireEnemyWeapon(state: GameState, enemy: EnemyEntity): void {
  const { player } = state;
  const speedScale = 1 + Math.min(0.45, (state.wave - 1) * 0.06);

  const pushBullet = (
    vx: number,
    vy: number,
    color: string,
    kind: Bullet['kind'],
    radius = 4,
    offsetX = 0,
    offsetY = 12,
  ) => {
    state.bullets.push({
      id: state.nextEntityId++,
      x: enemy.x + offsetX,
      y: enemy.y + offsetY,
      vx,
      vy,
      owner: 'enemy',
      color,
      radius,
      damage: 1,
      kind,
      age: 0,
    });
  };

  switch (enemy.type) {
    case 'k3s':
      pushBullet(0, 260 * speedScale, '#FF5252', 'glitch', 3.5);
      break;
    case 'rke2':
      pushBullet(0, 295 * speedScale, '#FF6D00', 'glitch', 4);
      break;
    case 'rancher':
      pushBullet(-22, 310 * speedScale, '#FF3D71', 'twin', 4, -10, 14);
      pushBullet(22, 310 * speedScale, '#FF3D71', 'twin', 4, 10, 14);
      break;
    case 'harvester':
      [-105, 0, 105].forEach((vx) => {
        pushBullet(vx, 290 * speedScale, '#FF5722', 'spread', 4.2);
      });
      break;
    case 'observability': {
      const dx = player.x - enemy.x;
      const dy = Math.max(80, player.y - enemy.y);
      const len = Math.hypot(dx, dy) || 1;
      const spd = 350 * speedScale;
      pushBullet((dx / len) * spd, (dy / len) * spd, '#FF2A85', 'aimed', 4.5);
      break;
    }
    case 'neuvector':
      [-85, 0, 85].forEach((vx, idx) => {
        pushBullet(vx, (idx === 1 ? 345 : 300) * speedScale, '#FF7A00', 'firewall', 4.5);
      });
      break;
    case 'longhorn': {
      if (enemy.isBossRaid) {
        // 5-way crimson horn spread + occasional shootable volume mine
        [-170, -85, 0, 85, 170].forEach((vx) => {
          pushBullet(vx, 305 * speedScale, '#FF1E2D', 'horn_bolt', 5, vx * 0.08, 22);
        });
        if (Math.floor(state.formationTime * 2) % 2 === 0) {
          pushBullet(0, 145, '#FF4D00', 'volume_mine', 8.5, 0, 26);
        }
      } else {
        [-115, 0, 115].forEach((vx) => {
          pushBullet(vx, 315 * speedScale, '#FF1E2D', 'horn_bolt', 4.8, vx * 0.07, 18);
        });
      }
      break;
    }
  }
}

function hitPlayer(state: GameState, capturedBy?: EnemyEntity): void {
  const { player } = state;
  if (!player.alive || player.invulnTimer > 0) return;

  if (!capturedBy && player.shieldHits > 0) {
    player.shieldHits -= 1;
    player.invulnTimer = 1.25;
    state.screenShake = 0.25;
    state.pendingAudio.push('shield_hit');
    addParticles(state, player.x, player.y, '#90EBCD', 16, 1.1);
    addFloatingScore(state, player.x, player.y - 24, 'SHIELD ABSORB', '#90EBCD');
    return;
  }

  if (!capturedBy && player.dualFighter) {
    // Losing one Geeko wingman downgrades to single fighter without losing a life!
    player.dualFighter = false;
    player.invulnTimer = 1.8;
    state.screenShake = 0.35;
    state.pendingAudio.push('player_hit');
    addParticles(state, player.x + 18, player.y, '#30BA78', 22, 1.2);
    addFloatingScore(state, player.x, player.y - 26, 'WINGMAN LOST', '#FFD700');
    return;
  }

  player.lives -= 1;
  player.dualFighter = false;
  player.rapidFireTimer = 0;
  state.currentCombo = 0;
  state.comboTimer = 0;
  state.screenShake = 0.45;

  if (capturedBy) {
    capturedBy.hasCapturedShip = true;
    player.capturedByEnemyId = capturedBy.id;
    state.pendingAudio.push('capture');
    addFloatingScore(state, player.x, player.y - 28, 'GEEKO CAPTURED!', '#FF5555');
  } else {
    state.pendingAudio.push('player_hit');
    addParticles(state, player.x, player.y, '#30BA78', 28, 1.3);
    addParticles(state, player.x, player.y, '#FFD700', 14, 0.9);
  }

  if (player.lives <= 0) {
    player.alive = false;
    state.status = 'GAME_OVER';
    state.gameOverQuip = pickQuip(
      GAME_OVER_POSTMORTEMS,
      state.wave + state.score + state.shotsFired,
    );
    state.pendingAudio.push('game_over');
  } else {
    player.alive = false;
    player.respawnTimer = 1.35;
  }
}

function destroyEnemy(state: GameState, enemy: EnemyEntity, suppressDrop = false): void {
  const def = ENEMY_CATALOG[enemy.type];
  const wasDiving = enemy.state === 'DIVING' || enemy.state === 'TRACTOR_BEAM';

  state.currentCombo += 1;
  state.comboTimer = 2.5;
  if (state.currentCombo > state.maxCombo) {
    state.maxCombo = state.currentCombo;
  }

  const comboMult = Math.min(3, 1 + Math.floor((state.currentCombo - 1) / 4) * 0.25);
  const basePts = enemy.isBossRaid
    ? def.divingPoints + state.wave * 500
    : wasDiving
      ? def.divingPoints
      : def.formationPoints;
  const totalPts = Math.round(basePts * comboMult);

  state.killsByType[enemy.type] += 1;
  awardScore(state, totalPts);

  addParticles(
    state,
    enemy.x,
    enemy.y,
    def.primaryColor,
    enemy.type === 'longhorn' ? 34 : 14,
    enemy.type === 'longhorn' ? 1.45 : 1,
  );
  addParticles(state, enemy.x, enemy.y, '#FFD700', 8, 0.9);
  addShockwave(
    state,
    enemy.x,
    enemy.y,
    enemy.isBossRaid ? 115 : enemy.type === 'longhorn' ? 74 : def.tier === 'Heavy' ? 46 : 28,
    enemy.type === 'longhorn' ? '#FFD700' : def.accentColor,
    enemy.isBossRaid ? 0.65 : 0.36,
  );
  if (enemy.isBossRaid) {
    addShockwave(state, enemy.x, enemy.y, 155, '#FF4D4D', 0.8);
  }

  addFloatingScore(
    state,
    enemy.x,
    enemy.y - 8,
    comboMult > 1 ? `+${totalPts} x${comboMult.toFixed(2).replace(/\.00$/, '')}` : `+${totalPts}`,
    enemy.type === 'longhorn' ? '#FFD700' : def.accentColor,
  );

  // Celebratory DevOps combo callout on streak milestones
  const comboQuip = COMBO_QUIPS[state.currentCombo];
  if (comboQuip) {
    addFloatingScore(
      state,
      clamp(enemy.x, 110, GAME_WIDTH - 110),
      Math.max(70, enemy.y - 28),
      comboQuip,
      '#90EBCD',
    );
  }

  // Record & announce resolved bug ticket on Longhorn or Heavy kills!
  if (enemy.type === 'longhorn' || def.tier === 'Heavy') {
    const isBoss = enemy.type === 'longhorn';
    const notice: ResolvedBugNotice = {
      id: state.nextEntityId++,
      product: enemy.type,
      code: enemy.bugCode,
      title: enemy.bugTitle,
      resolution: enemy.bugResolution,
      isBoss,
      timer: isBoss ? 3.6 : 2.4,
    };
    state.resolvedBugs = [notice, ...state.resolvedBugs].slice(0, 6);
    if (isBoss || !state.activeBugToast || !state.activeBugToast.isBoss) {
      state.activeBugToast = notice;
    }
  }

  if (enemy.type === 'longhorn') {
    state.screenShake = enemy.isBossRaid ? 0.58 : 0.32;
    state.pendingAudio.push('boss_destroy');
  } else {
    state.pendingAudio.push('enemy_destroy');
  }

  // Rescue captured Geeko ship -> Dual Fighter (even if player is currently respawning)
  if (enemy.hasCapturedShip) {
    enemy.hasCapturedShip = false;
    state.player.capturedByEnemyId = null;
    state.rescues += 1;
    if (state.player.lives > 0) {
      state.player.dualFighter = true;
      state.player.invulnTimer = Math.max(state.player.invulnTimer, 1.5);
    }
    awardScore(state, 1000);
    state.pendingAudio.push('rescue');
    const rescueQuip = RESCUE_QUIPS[(state.rescues - 1) % RESCUE_QUIPS.length];
    addFloatingScore(state, clamp(enemy.x, 110, GAME_WIDTH - 110), enemy.y - 34, rescueQuip, '#30BA78');
  }

  if (!suppressDrop) {
    maybeSpawnPowerUp(state, enemy);
  }
}

/**
 * Triggers SUSE Support L3 or Premium Support 24/7 instant screen wipe!
 */
function activateSupportWipe(state: GameState, premium: boolean): void {
  const color = premium ? '#FFD700' : '#30BA78';
  state.screenFlashColor = color;
  state.screenFlashTimer = premium ? 0.65 : 0.45;
  state.supportSweepY = GAME_HEIGHT;
  state.supportSweepColor = color;
  state.screenShake = premium ? 0.65 : 0.42;

  // Vaporize all enemy bullets into glowing sparks
  for (const b of state.bullets) {
    if (b.owner === 'enemy') {
      addParticles(state, b.x, b.y, color, 5, 0.8);
    }
  }
  state.bullets = state.bullets.filter((b) => b.owner === 'player');

  if (premium) {
    // PREMIUM SUPPORT 24/7: Instant Sev-1 nuke — wipes EVERY enemy including Longhorn Raid Bosses!
    state.player.invulnTimer = Math.max(state.player.invulnTimer, 3.0);
    state.pendingAudio.push('premium_wipe');
    state.supportBanner = {
      title: 'PREMIUM SUPPORT 24/7 · SEV-1',
      subtitle: pickQuip(PREMIUM_SUPPORT_QUIPS, state.wave + state.score),
      accentColor: '#FFD700',
      timer: 3.1,
      maxTimer: 3.1,
    };

    const toWipe = state.enemies.slice();
    state.enemies = [];
    for (const enemy of toWipe) {
      enemy.shieldHp = 0;
      enemy.hp = 0;
      destroyEnemy(state, enemy, true);
    }
    awardScore(state, 1000);
  } else {
    // SUSE SUPPORT L3: Instantly wipes all Scouts, Heavies & standard Longhorns; deals 14 nuke dmg to Raid Bosses!
    state.player.invulnTimer = Math.max(state.player.invulnTimer, 1.5);
    state.pendingAudio.push('support_wipe');
    state.supportBanner = {
      title: 'SUSE SUPPORT L3 · TICKET CLOSED',
      subtitle: pickQuip(SUSE_SUPPORT_QUIPS, state.wave + state.score),
      accentColor: '#4ADE80',
      timer: 2.8,
      maxTimer: 2.8,
    };

    const survivors: EnemyEntity[] = [];
    for (const enemy of state.enemies) {
      if (enemy.isBossRaid) {
        enemy.shieldHp = 0;
        enemy.hp -= 14;
        enemy.hitFlashTimer = 0.4;
        addShockwave(state, enemy.x, enemy.y, 90, '#4ADE80', 0.48);
        addFloatingScore(state, enemy.x, enemy.y - 20, 'L3 HOTFIX -14 HP!', '#4ADE80');
        if (enemy.hp <= 0) {
          destroyEnemy(state, enemy, true);
        } else {
          survivors.push(enemy);
        }
      } else {
        enemy.shieldHp = 0;
        enemy.hp = 0;
        destroyEnemy(state, enemy, true);
      }
    }
    state.enemies = survivors;
    awardScore(state, 500);
  }
}

function launchDiver(state: GameState): void {
  const candidates = state.enemies.filter((e) => e.state === 'FORMATION');
  if (candidates.length === 0) return;

  // Prefer heavier enemies occasionally, or raid boss
  const raidBoss = candidates.find((e) => e.isBossRaid);
  const activeDivers = state.enemies.filter(
    (e) => e.state === 'DIVING' || e.state === 'TRACTOR_BEAM',
  ).length;
  const maxDivers = Math.min(5, 2 + Math.floor(state.wave / 2));
  if (activeDivers >= maxDivers) return;

  const pickIndex = Math.floor((state.formationTime * 13 + state.shotsFired * 7) % candidates.length);
  const chosen = raidBoss && activeDivers === 0 && Math.floor(state.formationTime) % 4 === 0
    ? raidBoss
    : candidates[pickIndex];

  // Longhorn tractor beam opportunity when player is single fighter and no ship is captured yet
  const anyCaptured = state.enemies.some((e) => e.hasCapturedShip);
  const canTractor =
    chosen.type === 'longhorn' &&
    !anyCaptured &&
    !state.player.dualFighter &&
    state.player.alive &&
    state.player.lives > 1 &&
    (Math.floor(state.formationTime * 3) % 3 === 0);

  chosen.state = canTractor ? 'TRACTOR_BEAM' : 'DIVING';
  chosen.diveTime = 0;
  chosen.diveDuration = chosen.type === 'k3s' ? 2.8 : chosen.type === 'longhorn' ? 4.2 : 3.4;
  chosen.diveStartX = chosen.x;
  chosen.diveStartY = chosen.y;
  chosen.diveTargetX = clamp(state.player.x, 70, GAME_WIDTH - 70);
  chosen.beamTimer = 0;

  if (canTractor) {
    state.pendingAudio.push('tractor_beam');
  }
}

export function stepGame(state: GameState, input: GameInput, rawDt: number): GameState {
  const dt = clamp(Number.isFinite(rawDt) ? rawDt : 0, 0, MAX_DT);

  // Always advance ambientTime & drift starfield so pseudo-3D deck glides smoothly on TITLE_MENU
  state.ambientTime += dt;
  const starFreezeScale = state.freezeTimer > 0 ? 0.25 : 1;
  for (const star of state.stars) {
    const speedFactor = state.status === 'PLAYING' ? starFreezeScale : 0.45;
    star.y += star.speed * speedFactor * dt;
    if (star.y > GAME_HEIGHT + 4) {
      star.y = -4;
      star.x = (star.x + 97) % GAME_WIDTH;
    }
  }

  if (state.status !== 'PLAYING' && state.status !== 'WAVE_CLEAR') {
    return state;
  }

  state.elapsedSeconds += dt;
  const enemyDt = state.freezeTimer > 0 ? dt * 0.12 : dt;
  state.formationTime += enemyDt;

  if (state.waveBannerTimer > 0) state.waveBannerTimer = Math.max(0, state.waveBannerTimer - dt);
  if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt);
  if (state.muzzleFlashTimer > 0) {
    state.muzzleFlashTimer = Math.max(0, state.muzzleFlashTimer - dt);
  }
  if (state.freezeTimer > 0) {
    state.freezeTimer = Math.max(0, state.freezeTimer - dt);
  }
  if (state.screenFlashTimer > 0) {
    state.screenFlashTimer = Math.max(0, state.screenFlashTimer - dt);
  }
  if (state.supportSweepY > -80) {
    state.supportSweepY -= 1650 * dt;
  }
  if (state.supportBanner) {
    state.supportBanner.timer -= dt;
    if (state.supportBanner.timer <= 0) {
      state.supportBanner = null;
    }
  }
  if (state.bossTaunt) {
    state.bossTaunt.timer -= dt;
    if (state.bossTaunt.timer <= 0) {
      state.bossTaunt = null;
    }
  }
  if (state.activeBugToast) {
    state.activeBugToast.timer -= dt;
    if (state.activeBugToast.timer <= 0) {
      state.activeBugToast = null;
    }
  }

  if (state.comboTimer > 0) {
    state.comboTimer = Math.max(0, state.comboTimer - dt);
    if (state.comboTimer === 0) state.currentCombo = 0;
  }

  const { player } = state;

  // Player respawn & timers
  if (!player.alive && player.lives > 0) {
    player.respawnTimer -= dt;
    if (player.respawnTimer <= 0) {
      player.alive = true;
      player.x = GAME_WIDTH / 2;
      player.invulnTimer = 2.4;
    }
  }

  if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  if (player.fireCooldown > 0) player.fireCooldown = Math.max(0, player.fireCooldown - dt);
  if (player.rapidFireTimer > 0) player.rapidFireTimer = Math.max(0, player.rapidFireTimer - dt);

  // Player movement (exact 2D motion + smooth visual bank angle for pseudo-3D roll)
  if (player.alive) {
    const prevX = player.x;
    const minX = player.dualFighter ? PLAYER_MARGIN_X + 16 : PLAYER_MARGIN_X;
    const maxX = GAME_WIDTH - minX;

    if (input.pointerX !== null && Number.isFinite(input.pointerX)) {
      const targetX = clamp(input.pointerX, minX, maxX);
      const diff = targetX - player.x;
      const maxMove = player.speed * 1.9 * dt;
      player.x += clamp(diff, -maxMove, maxMove);
    } else {
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      player.x = clamp(player.x + dir * player.speed * dt, minX, maxX);
    }

    const velX = dt > 0 ? (player.x - prevX) / dt : 0;
    const targetBank = clamp(velX / player.speed, -1, 1);
    player.bank += (targetBank - player.bank) * Math.min(1, dt * 14);

    if (input.fire && player.fireCooldown <= 0 && state.status === 'PLAYING') {
      firePlayerWeapon(state);
    }
  } else {
    player.bank *= Math.max(0, 1 - dt * 10);
  }

  // Handle wave clear celebration delay
  if (state.status === 'WAVE_CLEAR') {
    state.waveClearTimer -= dt;
    updateParticlesAndScores(state, dt);
    if (state.waveClearTimer <= 0) {
      state.status = 'PLAYING';
      spawnWave(state, state.wave + 1);
    }
    return state;
  }

  // Trigger diving sorties (paused during Helm Rollback freeze!)
  state.diveTimer -= enemyDt;
  if (state.diveTimer <= 0) {
    launchDiver(state);
    state.diveTimer = Math.max(0.65, 2.0 - state.wave * 0.11);
  }

  const swayX = Math.sin(state.formationTime * 1.4) * 28;
  const swayY = Math.cos(state.formationTime * 0.9) * 6;

  // Update enemies (slowed to 12% during Helm Rollback!)
  for (const enemy of state.enemies) {
    const prevEx = enemy.x;
    if (enemy.hitFlashTimer > 0) {
      enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
    }

    // Trigger hilarious Boss Panic Taunt when Raid Boss drops below 55% HP
    if (
      enemy.isBossRaid &&
      !state.bossPanicTriggered &&
      enemy.hp > 0 &&
      enemy.hp <= enemy.maxHp * 0.55
    ) {
      state.bossPanicTriggered = true;
      state.bossTaunt = {
        text: pickQuip(BOSS_PANIC_TAUNTS, state.wave + state.shotsHit),
        timer: 4.0,
      };
    }

    const formationX = enemy.homeX + swayX;
    const formationY = enemy.homeY + swayY;

    if (enemy.state === 'ENTERING') {
      if (enemy.enterDelay > 0) {
        enemy.enterDelay -= enemyDt;
        continue;
      }
      enemy.enterProgress = Math.min(1, enemy.enterProgress + enemyDt * 0.85);
      const t = enemy.enterProgress;
      const startX = enemy.enterSide < 0 ? -42 : GAME_WIDTH + 42;
      const startY = 140;
      const ctrlX = GAME_WIDTH / 2 + enemy.enterSide * 160;
      const ctrlY = 390;
      const inv = 1 - t;
      enemy.x = inv * inv * startX + 2 * inv * t * ctrlX + t * t * formationX;
      enemy.y = inv * inv * startY + 2 * inv * t * ctrlY + t * t * formationY;

      if (enemy.enterProgress >= 1) {
        enemy.state = 'FORMATION';
      }
    } else if (enemy.state === 'FORMATION') {
      enemy.x += (formationX - enemy.x) * Math.min(1, enemyDt * 8);
      enemy.y += (formationY - enemy.y) * Math.min(1, enemyDt * 8);

      // Raid boss sweeps continuously and fires even from command lane
      if (enemy.isBossRaid) {
        enemy.x = GAME_WIDTH / 2 + Math.sin(state.formationTime * 1.15) * 165;
        enemy.y = 122 + Math.sin(state.formationTime * 2.1) * 18;
      }

      enemy.fireCooldown -= enemyDt;
      if (enemy.fireCooldown <= 0) {
        const shouldShoot =
          enemy.isBossRaid ||
          enemy.type === 'observability' ||
          enemy.type === 'neuvector' ||
          enemy.type === 'longhorn' ||
          (enemy.type === 'harvester' && state.wave >= 2);
        if (shouldShoot) {
          fireEnemyWeapon(state, enemy);
        }
        const baseCd = enemy.isBossRaid ? 1.15 : Math.max(1.7, 3.6 - state.wave * 0.16);
        enemy.fireCooldown = baseCd + (enemy.id % 4) * 0.35;
      }
    } else if (enemy.state === 'DIVING') {
      enemy.diveTime += enemyDt;
      const p = enemy.diveTime / enemy.diveDuration;

      if (p < 0.72) {
        const t = p / 0.72;
        const arcSwing = Math.sin(t * Math.PI * 2) * (enemy.type === 'k3s' ? 78 : 54);
        enemy.x = clamp(
          enemy.diveStartX + (enemy.diveTargetX - enemy.diveStartX) * t + arcSwing,
          28,
          GAME_WIDTH - 28,
        );
        enemy.y = enemy.diveStartY + t * (GAME_HEIGHT - enemy.diveStartY + 55);
      } else {
        // Loop back from top of screen smoothly into formation
        const t = (p - 0.72) / 0.28;
        enemy.x = enemy.diveTargetX + (formationX - enemy.diveTargetX) * t;
        enemy.y = -32 + (formationY + 32) * t;
      }

      enemy.fireCooldown -= enemyDt;
      if (enemy.fireCooldown <= 0 && enemy.y > 120 && enemy.y < GAME_HEIGHT - 190) {
        fireEnemyWeapon(state, enemy);
        enemy.fireCooldown = enemy.type === 'longhorn' ? 0.75 : 1.15;
      }

      if (p >= 1) {
        enemy.state = 'FORMATION';
        enemy.fireCooldown = 1.6;
      }
    } else if (enemy.state === 'TRACTOR_BEAM') {
      enemy.diveTime += enemyDt;
      const hoverY = 445;
      if (enemy.beamTimer === 0 && enemy.y < hoverY - 6) {
        enemy.x += (enemy.diveTargetX - enemy.x) * Math.min(1, enemyDt * 3.5);
        enemy.y += 195 * enemyDt;
      } else {
        enemy.beamTimer += enemyDt;
        // Check tractor beam capture cone
        if (
          enemy.beamTimer > 0.35 &&
          enemy.beamTimer < 2.35 &&
          !enemy.hasCapturedShip &&
          player.alive &&
          player.invulnTimer <= 0 &&
          Math.abs(player.x - enemy.x) < 42 &&
          player.y > enemy.y
        ) {
          hitPlayer(state, enemy);
        }

        if (enemy.beamTimer >= 2.65) {
          enemy.state = 'RETURNING';
        }
      }
    } else if (enemy.state === 'RETURNING') {
      const dx = formationX - enemy.x;
      const dy = formationY - enemy.y;
      const d = Math.hypot(dx, dy);
      if (d < 10) {
        enemy.state = 'FORMATION';
        enemy.beamTimer = 0;
      } else {
        const spd = 230;
        enemy.x += (dx / d) * spd * enemyDt;
        enemy.y += (dy / d) * spd * enemyDt;
      }
    }

    if (dt > 0) {
      const instantVx = (enemy.x - prevEx) / dt;
      enemy.vx += (instantVx - enemy.vx) * Math.min(1, dt * 10);
    }

    // Ship-to-ship collision
    if (player.alive && player.invulnTimer <= 0) {
      const hitRadius = enemy.radius + player.radius - 4;
      if (distSq(enemy.x, enemy.y, player.x, player.y) < hitRadius * hitRadius) {
        hitPlayer(state);
        if (!enemy.isBossRaid) {
          enemy.hp -= 2;
        }
      }
    }
  }

  // Update bullets (enemy bullets slow down during Helm Rollback freeze!)
  const survivingBullets: Bullet[] = [];
  for (const bullet of state.bullets) {
    const bDt = bullet.owner === 'enemy' ? enemyDt : dt;
    bullet.x += bullet.vx * bDt;
    bullet.y += bullet.vy * bDt;
    bullet.age += dt;

    if (
      bullet.y < -24 ||
      bullet.y > GAME_HEIGHT + 24 ||
      bullet.x < -24 ||
      bullet.x > GAME_WIDTH + 24
    ) {
      continue;
    }

    let consumed = false;

    if (bullet.owner === 'player') {
      // Player bullets can also shoot down Longhorn Volume Mines!
      for (const other of state.bullets) {
        if (other.owner === 'enemy' && other.kind === 'volume_mine' && other.damage > 0) {
          const r = bullet.radius + other.radius + 3;
          if (distSq(bullet.x, bullet.y, other.x, other.y) <= r * r) {
            other.damage = 0;
            consumed = true;
            state.shotsHit += 1;
            awardScore(state, 50);
            addParticles(state, other.x, other.y, '#F59E0B', 10, 0.9);
            addFloatingScore(state, other.x, other.y - 6, '+50 MINE', '#FFD700');
            state.pendingAudio.push('hit');
            break;
          }
        }
      }

      if (!consumed) {
        for (const enemy of state.enemies) {
          if (enemy.hp <= 0) continue;
          if (enemy.state === 'ENTERING' && enemy.enterDelay > 0) continue;
          const r = enemy.radius + bullet.radius;
          if (distSq(bullet.x, bullet.y, enemy.x, enemy.y) <= r * r) {
            consumed = true;
            state.shotsHit += 1;
            enemy.hitFlashTimer = 0.12;

            if (enemy.shieldHp > 0) {
              enemy.shieldHp -= bullet.damage;
              state.pendingAudio.push('shield_hit');
              addParticles(state, bullet.x, bullet.y, '#FFD700', 7, 0.75);
            } else {
              enemy.hp -= bullet.damage;
              if (enemy.hp > 0) {
                state.pendingAudio.push('hit');
                addParticles(state, bullet.x, bullet.y, '#FFFFFF', 5, 0.6);
              }
            }
            break;
          }
        }
      }
    } else if (bullet.damage > 0 && player.alive && player.invulnTimer <= 0) {
      const playerHitRadius = player.dualFighter ? player.radius + 10 : player.radius - 2;
      const r = playerHitRadius + bullet.radius;
      if (distSq(bullet.x, bullet.y, player.x, player.y) <= r * r) {
        consumed = true;
        hitPlayer(state);
      }
    }

    if (!consumed && bullet.damage > 0) {
      survivingBullets.push(bullet);
    }
  }
  state.bullets = survivingBullets;

  // Remove destroyed enemies
  const remainingEnemies: EnemyEntity[] = [];
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0) {
      destroyEnemy(state, enemy);
    } else {
      remainingEnemies.push(enemy);
    }
  }
  state.enemies = remainingEnemies;

  // Update power-ups & trigger boosters (including SUSE Support / Premium Support instant wipes!)
  state.powerUps = state.powerUps.filter((p) => {
    p.y += p.vy * dt;
    p.age += dt;
    if (p.y > GAME_HEIGHT + 24) return false;

    if (player.alive) {
      const r = player.radius + 18;
      if (distSq(p.x, p.y, player.x, player.y) <= r * r) {
        if (p.kind === 'suse_support') {
          activateSupportWipe(state, false);
        } else if (p.kind === 'premium_support') {
          activateSupportWipe(state, true);
        } else if (p.kind === 'helm_rollback') {
          state.freezeTimer = 6.0;
          state.screenFlashColor = '#38BDF8';
          state.screenFlashTimer = 0.35;
          state.pendingAudio.push('freeze');
          for (const b of state.bullets) {
            if (b.owner === 'enemy') {
              addParticles(state, b.x, b.y, '#38BDF8', 4, 0.6);
            }
          }
          state.bullets = state.bullets.filter((b) => b.owner === 'player');
          state.supportBanner = {
            title: 'HELM ROLLBACK --REVISION 1',
            subtitle: pickQuip(ROLLBACK_QUIPS, state.wave + state.score),
            accentColor: '#38BDF8',
            timer: 2.6,
            maxTimer: 2.6,
          };
          awardScore(state, 350);
        } else if (p.kind === 'kubectl_scale') {
          state.pendingAudio.push('rescue');
          if (!player.dualFighter) {
            player.dualFighter = true;
            player.invulnTimer = Math.max(player.invulnTimer, 1.4);
            state.supportBanner = {
              title: 'HPA AUTOSCALE · REPLICAS: 2',
              subtitle: pickQuip(AUTOSCALE_QUIPS, state.wave + state.score),
              accentColor: '#C084FC',
              timer: 2.5,
              maxTimer: 2.5,
            };
          } else {
            player.rapidFireTimer = Math.max(player.rapidFireTimer, 8.5);
            player.shieldHits = Math.min(2, player.shieldHits + 1);
            state.supportBanner = {
              title: 'HPA MAX REPLICAS · OVERCLOCK',
              subtitle: 'Already Dual HA! Added Rapid Fire + Shield!',
              accentColor: '#C084FC',
              timer: 2.5,
              maxTimer: 2.5,
            };
          }
          awardScore(state, 400);
        } else if (p.kind === 'rapid_fire') {
          state.pendingAudio.push('powerup');
          player.rapidFireTimer = 8.5;
          addFloatingScore(state, p.x, p.y - 16, '3AM ESPRESSO RAPID!', '#FFD700');
          awardScore(state, 250);
        } else if (p.kind === 'shield') {
          state.pendingAudio.push('powerup');
          player.shieldHits = Math.min(2, player.shieldHits + 1);
          addFloatingScore(state, p.x, p.y - 16, 'ZERO-TRUST SHIELD +1', '#38BDF8');
          awardScore(state, 250);
        } else if (p.kind === 'extra_life') {
          state.pendingAudio.push('powerup');
          player.lives = Math.min(player.maxLives, player.lives + 1);
          addFloatingScore(state, p.x, p.y - 16, 'POD RESTART: +1 LIFE!', '#4ADE80');
          awardScore(state, 250);
        }
        return false;
      }
    }
    return true;
  });

  updateParticlesAndScores(state, dt);

  // Check wave completion
  if (state.enemies.length === 0 && state.status === 'PLAYING') {
    const waveBonus = state.isBossWave ? 2000 : 750;
    awardScore(state, waveBonus);
    // Clear lingering enemy projectiles into sparkle bursts on wave clear
    for (const b of state.bullets) {
      if (b.owner === 'enemy') {
        addParticles(state, b.x, b.y, b.color, 4, 0.5);
      }
    }
    state.bullets = state.bullets.filter((b) => b.owner === 'player');
    addFloatingScore(
      state,
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 - 20,
      `STAGE ${state.wave} CLEAR +${waveBonus}`,
      '#4ADE80',
    );
    state.status = 'WAVE_CLEAR';
    state.waveClearTimer = 2.0;
    state.pendingAudio.push('wave_clear');
  }

  return state;
}

function updateParticlesAndScores(state: GameState, dt: number): void {
  state.particles = state.particles.filter((p) => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= dt;
    p.alpha = Math.max(0, p.life / p.maxLife);
    return p.life > 0;
  });

  state.shockwaves = state.shockwaves.filter((sw) => {
    sw.life -= dt;
    const progress = 1 - Math.max(0, sw.life / sw.maxLife);
    sw.radius = 6 + (sw.maxRadius - 6) * (1 - Math.pow(1 - progress, 2.2));
    return sw.life > 0;
  });

  state.floatingScores = state.floatingScores.filter((fs) => {
    fs.y -= 36 * dt;
    fs.life -= dt;
    return fs.life > 0;
  });
}
