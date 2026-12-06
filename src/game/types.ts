export type GameStatus =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'WAVE_CLEAR'
  | 'GAME_OVER';

export type EnemyType =
  | 'k3s'
  | 'rke2'
  | 'rancher'
  | 'harvester'
  | 'observability'
  | 'neuvector'
  | 'longhorn';

export type EnemyTier = 'Scout' | 'Heavy' | 'Apex Boss';

export interface EnemyDefinition {
  type: EnemyType;
  name: string;
  shortLabel: string;
  tier: EnemyTier;
  threatRating: number; // 1 to 5
  baseHp: number;
  baseShield: number;
  radius: number;
  formationPoints: number;
  divingPoints: number;
  primaryColor: string;
  accentColor: string;
  glowColor: string;
  description: string;
  attackPattern: string;
}

export type EnemyBehaviorState =
  | 'ENTERING'
  | 'FORMATION'
  | 'DIVING'
  | 'TRACTOR_BEAM'
  | 'RETURNING';

export interface EnemyEntity {
  id: number;
  type: EnemyType;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  shieldHp: number;
  maxShieldHp: number;
  radius: number;
  state: EnemyBehaviorState;
  enterProgress: number;
  enterDelay: number;
  enterSide: -1 | 1;
  diveTime: number;
  diveDuration: number;
  diveStartX: number;
  diveStartY: number;
  diveTargetX: number;
  beamTimer: number;
  hasCapturedShip: boolean;
  fireCooldown: number;
  hitFlashTimer: number;
  isBossRaid: boolean;
  animOffset: number;
  bugCode: string;
  bugTitle: string;
  bugResolution: string;
}

export type BulletKind =
  | 'plasma'
  | 'glitch'
  | 'twin'
  | 'spread'
  | 'aimed'
  | 'firewall'
  | 'horn_bolt'
  | 'volume_mine';

export interface Bullet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  owner: 'player' | 'enemy';
  color: string;
  radius: number;
  damage: number;
  kind: BulletKind;
  age: number;
}

export type PowerUpKind =
  | 'rapid_fire'
  | 'shield'
  | 'extra_life'
  | 'suse_support'
  | 'premium_support'
  | 'helm_rollback'
  | 'kubectl_scale';

export interface SupportBanner {
  title: string;
  subtitle: string;
  accentColor: string;
  timer: number;
  maxTimer: number;
}

export interface BossTaunt {
  text: string;
  timer: number;
}

export interface PowerUp {
  id: number;
  x: number;
  y: number;
  vy: number;
  kind: PowerUpKind;
  age: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface FloatingScore {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface ResolvedBugNotice {
  id: number;
  product: EnemyType;
  code: string;
  title: string;
  resolution: string;
  isBoss: boolean;
  timer: number;
}

export interface Star {
  x: number;
  y: number;
  speed: number;
  size: number;
  alpha: number;
  tint: string;
}

export interface PlayerState {
  x: number;
  y: number;
  radius: number;
  speed: number;
  lives: number;
  maxLives: number;
  invulnTimer: number;
  fireCooldown: number;
  dualFighter: boolean;
  rapidFireTimer: number;
  shieldHits: number;
  respawnTimer: number;
  alive: boolean;
  capturedByEnemyId: number | null;
  bank: number; // -1 (bank left) to +1 (bank right) for pseudo-3D roll
}

export type AudioEvent =
  | 'shoot'
  | 'dual_shoot'
  | 'hit'
  | 'shield_hit'
  | 'enemy_destroy'
  | 'boss_destroy'
  | 'player_hit'
  | 'tractor_beam'
  | 'capture'
  | 'rescue'
  | 'powerup'
  | 'support_wipe'
  | 'premium_wipe'
  | 'freeze'
  | 'wave_clear'
  | 'boss_warning'
  | 'game_over';

export type KillsByType = Record<EnemyType, number>;

export interface GameInput {
  left: boolean;
  right: boolean;
  fire: boolean;
  pointerX: number | null;
}

export interface GameState {
  status: GameStatus;
  score: number;
  highScore: number;
  nextExtraLifeScore: number;
  wave: number;
  waveBannerTimer: number;
  waveClearTimer: number;
  isBossWave: boolean;
  player: PlayerState;
  enemies: EnemyEntity[];
  bullets: Bullet[];
  powerUps: PowerUp[];
  particles: Particle[];
  shockwaves: Shockwave[];
  floatingScores: FloatingScore[];
  stars: Star[];
  formationTime: number;
  ambientTime: number;
  muzzleFlashTimer: number;
  diveTimer: number;
  shotsFired: number;
  shotsHit: number;
  currentCombo: number;
  maxCombo: number;
  comboTimer: number;
  killsByType: KillsByType;
  rescues: number;
  elapsedSeconds: number;
  screenShake: number;
  nextEntityId: number;
  pendingAudio: AudioEvent[];
  waveQuip: string;
  activeBugToast: ResolvedBugNotice | null;
  resolvedBugs: ResolvedBugNotice[];
  freezeTimer: number;
  screenFlashTimer: number;
  screenFlashColor: string;
  supportSweepY: number;
  supportSweepColor: string;
  supportBanner: SupportBanner | null;
  bossTaunt: BossTaunt | null;
  bossPanicTriggered: boolean;
  gameOverQuip: string;
}

export interface ScoreEntry {
  id: string;
  callsign: string;
  score: number;
  wave: number;
  accuracy: number;
  maxCombo: number;
  longhornsDefeated: number;
  killsByType: KillsByType;
  durationSeconds: number;
  dateIso: string;
  isSeeded?: boolean;
}
