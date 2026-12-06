import { ENEMY_CATALOG, GAME_WIDTH } from './catalog';
import { pickBugTicket } from './humor';
import type { EnemyEntity, EnemyType } from './types';

interface WaveBuildResult {
  enemies: EnemyEntity[];
  nextId: number;
  isBossWave: boolean;
}

function makeEnemy(
  id: number,
  type: EnemyType,
  homeX: number,
  homeY: number,
  wave: number,
  enterDelay: number,
  enterSide: -1 | 1,
  isBossRaid = false,
): EnemyEntity {
  const def = ENEMY_CATALOG[type];
  const ticket = pickBugTicket(type, id + wave * 3);
  const waveHpBonus =
    type === 'longhorn'
      ? isBossRaid
        ? 18 + wave * 4
        : Math.floor((wave - 1) / 2) * 2
      : type === 'k3s' || type === 'rke2'
        ? 0
        : Math.floor((wave - 1) / 3);

  const hp = def.baseHp + waveHpBonus;
  const shieldHp =
    type === 'longhorn' && isBossRaid
      ? def.baseShield + 3 + Math.floor(wave / 3)
      : def.baseShield;

  const radius = isBossRaid ? 44 : def.radius;

  return {
    id,
    type,
    x: enterSide < 0 ? -48 : GAME_WIDTH + 48,
    y: 90 + (id % 4) * 28,
    homeX,
    homeY,
    vx: 0,
    vy: 0,
    hp,
    maxHp: hp,
    shieldHp,
    maxShieldHp: shieldHp,
    radius,
    state: 'ENTERING',
    enterProgress: 0,
    enterDelay,
    enterSide,
    diveTime: 0,
    diveDuration: 3.4,
    diveStartX: homeX,
    diveStartY: homeY,
    diveTargetX: homeX,
    beamTimer: 0,
    hasCapturedShip: false,
    fireCooldown: 1.4 + (id % 5) * 0.35,
    hitFlashTimer: 0,
    isBossRaid,
    animOffset: (id * 0.73) % (Math.PI * 2),
    bugCode: ticket.code,
    bugTitle: ticket.title,
    bugResolution: ticket.resolution,
  };
}

function rowPositions(count: number, marginX: number): number[] {
  if (count === 1) return [GAME_WIDTH / 2];
  const span = GAME_WIDTH - marginX * 2;
  const step = span / (count - 1);
  return Array.from({ length: count }, (_, idx) => marginX + idx * step);
}

export function buildWaveEnemies(wave: number, startId: number): WaveBuildResult {
  let id = startId;
  const enemies: EnemyEntity[] = [];
  const isBossWave = wave % 3 === 0;

  if (isBossWave) {
    // Mega Longhorn Dreadnought Boss Raid!
    enemies.push(makeEnemy(id++, 'longhorn', GAME_WIDTH / 2, 118, wave, 0.15, 1, true));

    // Elite escort wingmen: NeuVector + Observability
    const escortTypes: EnemyType[] = ['neuvector', 'observability', 'observability', 'neuvector'];
    const escortXs = [102, 184, GAME_WIDTH - 184, GAME_WIDTH - 102];
    escortXs.forEach((x, idx) => {
      enemies.push(
        makeEnemy(
          id++,
          escortTypes[idx],
          x,
          196,
          wave,
          0.35 + idx * 0.14,
          idx < 2 ? -1 : 1,
        ),
      );
    });

    // Mid-guard: Rancher & Harvester
    const midTypes: EnemyType[] = ['rancher', 'harvester', 'rancher', 'harvester', 'rancher'];
    rowPositions(5, 86).forEach((x, idx) => {
      enemies.push(
        makeEnemy(
          id++,
          midTypes[idx],
          x,
          256,
          wave,
          0.7 + idx * 0.1,
          idx % 2 === 0 ? -1 : 1,
        ),
      );
    });

    // Front swarm: K3s & RKE2 scouts
    const scoutCount = 8;
    rowPositions(scoutCount, 64).forEach((x, idx) => {
      const scoutType: EnemyType = idx % 2 === 0 ? 'k3s' : 'rke2';
      enemies.push(
        makeEnemy(
          id++,
          scoutType,
          x,
          312,
          wave,
          1.05 + idx * 0.08,
          idx < scoutCount / 2 ? -1 : 1,
        ),
      );
    });

    return { enemies, nextId: id, isBossWave: true };
  }

  // Standard Escalating Galaga Formation
  // Row 0: Longhorn commanders (2 on wave 1, 3 on wave 2, 4 on wave 4+)
  const longhornCount = wave === 1 ? 2 : wave === 2 ? 3 : 4;
  rowPositions(longhornCount, longhornCount === 2 ? 175 : 112).forEach((x, idx) => {
    enemies.push(
      makeEnemy(
        id++,
        'longhorn',
        x,
        96,
        wave,
        0.15 + idx * 0.16,
        idx % 2 === 0 ? -1 : 1,
      ),
    );
  });

  // Row 1: Heavy elite products (Rancher, Harvester, Observability, NeuVector)
  const row1Types: EnemyType[] =
    wave === 1
      ? ['rancher', 'harvester', 'rancher', 'harvester', 'rancher', 'harvester']
      : ['neuvector', 'observability', 'harvester', 'rancher', 'observability', 'neuvector'];

  rowPositions(row1Types.length, 74).forEach((x, idx) => {
    enemies.push(
      makeEnemy(
        id++,
        row1Types[idx],
        x,
        162,
        wave,
        0.45 + idx * 0.1,
        idx < row1Types.length / 2 ? -1 : 1,
      ),
    );
  });

  // Row 2: Secondary heavy line
  const row2Types: EnemyType[] =
    wave === 1
      ? ['rke2', 'rancher', 'harvester', 'observability', 'rancher', 'rke2']
      : ['rancher', 'harvester', 'neuvector', 'observability', 'harvester', 'rancher'];

  rowPositions(row2Types.length, 74).forEach((x, idx) => {
    enemies.push(
      makeEnemy(
        id++,
        row2Types[idx],
        x,
        222,
        wave,
        0.85 + idx * 0.09,
        idx % 2 === 0 ? -1 : 1,
      ),
    );
  });

  // Row 3: RKE2 scouts
  const rke2Count = 8;
  rowPositions(rke2Count, 58).forEach((x, idx) => {
    enemies.push(
      makeEnemy(
        id++,
        'rke2',
        x,
        278,
        wave,
        1.25 + idx * 0.07,
        idx < rke2Count / 2 ? -1 : 1,
      ),
    );
  });

  // Row 4: K3s lightweight micro-scouts
  const k3sCount = 9;
  rowPositions(k3sCount, 52).forEach((x, idx) => {
    enemies.push(
      makeEnemy(
        id++,
        'k3s',
        x,
        326,
        wave,
        1.55 + idx * 0.06,
        idx % 2 === 0 ? -1 : 1,
      ),
    );
  });

  return { enemies, nextId: id, isBossWave: false };
}
