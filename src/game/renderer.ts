import { ENEMY_CATALOG, GAME_HEIGHT, GAME_WIDTH } from './catalog';
import type { EnemyEntity, GameState, PowerUpKind } from './types';

// Pseudo-3D Perspective Constants (2D gameplay coordinates remain exact!)
const VANISH_X = GAME_WIDTH / 2;

/**
 * Perspective depth scale (0.80 near top horizon -> 1.14 near player cockpit).
 * Keeps logical 2D hitboxes exact while giving classic Space Harrier / Galaga '88 pseudo-3D depth.
 */
function depthScaleAtY(y: number): number {
  const t = Math.max(0, Math.min(1.15, y / GAME_HEIGHT));
  return 0.8 + t * 0.34;
}

function shadowOffsetAt(x: number, y: number, altitude = 1): { dx: number; dy: number } {
  const horiz = ((x - VANISH_X) / (GAME_WIDTH / 2)) * 18 * altitude;
  const vert = (18 + (y / GAME_HEIGHT) * 18) * altitude;
  return { dx: Math.round(horiz), dy: Math.round(vert) };
}

/**
 * Draws a crisp pixel-art block centered or offset in sprite pixel coordinates (unit = px).
 */
function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  unit = 2,
): void {
  ctx.fillRect(Math.round(x * unit), Math.round(y * unit), Math.round(w * unit), Math.round(h * unit));
}

/**
 * Draws the Retro 16-Bit Pixel-Art Geeko Chameleon Starfighter with pseudo-3D bank roll,
 * 3D extruded pixel underside, blocky 3-frame pixel thrusters, and cast pixel deck shadow.
 */
export function drawGeekoShip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  time = 0,
  rapidActive = false,
  bank = 0,
  drawShadow = true,
): void {
  const clampedBank = Math.max(-1, Math.min(1, bank));
  const rollX = 1 - Math.abs(clampedBank) * 0.24;
  const rollShift = Math.round(clampedBank * 3);
  const yawAngle = clampedBank * 0.14;
  const flameFrame = Math.floor(time * 24) % 3;

  // 1. Detached pixel-stepped 3D cast shadow on the perspective trench floor
  if (drawShadow) {
    const sh = shadowOffsetAt(x, y, 0.95);
    ctx.save();
    ctx.translate(Math.round(x + sh.dx), Math.round(y + sh.dy));
    ctx.rotate(yawAngle);
    ctx.scale(scale * rollX * 0.92, scale * 0.52);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    px(ctx, -3, -9, 6, 4);
    px(ctx, -6, -5, 12, 5);
    px(ctx, -9, 0, 18, 6);
    px(ctx, -6, 6, 12, 3);
    // Retro pixel ground glow under fighter
    ctx.fillStyle = rapidActive ? 'rgba(255, 215, 0, 0.25)' : 'rgba(48, 186, 120, 0.26)';
    px(ctx, -5, 3, 10, 4);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(yawAngle);
  ctx.scale(scale, scale);

  // 2. Blocky 8-bit 3-frame twin thruster flames
  const flameH = flameFrame === 0 ? 5 : flameFrame === 1 ? 7 : 4;
  for (const jx of [-4, 2]) {
    const fx = Math.round(jx * rollX);
    ctx.fillStyle = rapidActive ? '#FF5500' : '#15803D';
    px(ctx, fx, 8, 2, flameH + 2);
    ctx.fillStyle = rapidActive ? '#FFD700' : '#4ADE80';
    px(ctx, fx, 8, 2, flameH);
    ctx.fillStyle = '#FFFFFF';
    px(ctx, fx, 8, 2, 2);
  }

  // 3. 3D Extruded dark pixel underside thickness
  ctx.save();
  ctx.translate(Math.round(-clampedBank * 3), 4);
  ctx.scale(rollX, 1);
  ctx.fillStyle = '#04140E';
  px(ctx, -2, -10, 4, 4);
  px(ctx, -5, -6, 10, 5);
  px(ctx, -10, -1, 20, 7);
  px(ctx, -8, 6, 16, 3);
  ctx.restore();

  // 4. Outer Pixel Delta Wings (foreshortened by rollX)
  ctx.save();
  ctx.scale(rollX, 1);
  // Dark outer pixel outline
  ctx.fillStyle = '#06281B';
  px(ctx, -10, 0, 20, 7);
  px(ctx, -8, -4, 16, 5);

  // Mid emerald pixel wings
  ctx.fillStyle = clampedBank < 0 ? '#16A34A' : '#15803D';
  px(ctx, -9, 1, 9, 5);
  ctx.fillStyle = clampedBank > 0 ? '#16A34A' : '#15803D';
  px(ctx, 0, 1, 9, 5);

  // Bright mint pixel leading edge highlights
  ctx.fillStyle = '#4ADE80';
  px(ctx, -9, 1, 3, 2);
  px(ctx, 6, 1, 3, 2);
  px(ctx, -6, -2, 12, 2);

  // Wingtip blaster cannons
  ctx.fillStyle = rapidActive ? '#FFD700' : '#90EBCD';
  px(ctx, -8, -4, 2, 6);
  px(ctx, 6, -4, 2, 6);
  ctx.fillStyle = '#FFFFFF';
  px(ctx, -8, -5, 1, 2);
  px(ctx, 7, -5, 1, 2);
  ctx.restore();

  // 5. Elevated 3D Pixel Chameleon Fuselage & Eyes (parallax-shifted by rollShift!)
  ctx.save();
  ctx.translate(rollShift * 0.8, 0);
  // Crisp dark border around fuselage
  ctx.fillStyle = '#051E14';
  px(ctx, -2, -11, 4, 2);
  px(ctx, -4, -9, 8, 16);
  px(ctx, -5, -5, 10, 9);

  // Bright emerald chameleon body
  ctx.fillStyle = '#30BA78';
  px(ctx, -1, -10, 2, 2);
  px(ctx, -3, -8, 6, 14);
  px(ctx, -4, -4, 8, 7);

  // Dorsal highlight ridge
  ctx.fillStyle = '#86EFAC';
  px(ctx, -1, -9, 2, 10);
  ctx.fillStyle = '#DCFCE7';
  px(ctx, -1, -8, 1, 6);

  // Iconic pixel chameleon turret eyes
  ctx.fillStyle = '#04060D';
  px(ctx, -4, -5, 3, 3);
  px(ctx, 1, -5, 3, 3);
  ctx.fillStyle = rapidActive ? '#FF5555' : '#FFD700';
  px(ctx, -3, -5, 2, 2);
  px(ctx, 1, -5, 2, 2);
  ctx.fillStyle = '#FFFFFF';
  px(ctx, -3, -5, 1, 1);
  px(ctx, 2, -5, 1, 1);

  // Curled Geeko pixel tail emblem on aft deck
  ctx.fillStyle = '#06281B';
  px(ctx, -2, 3, 4, 1);
  px(ctx, 1, 4, 1, 2);
  px(ctx, -2, 5, 3, 1);
  ctx.restore();

  ctx.restore();
}

/**
 * Draws chunky 16-bit retro pixel-art CNCF/SUSE product-logo bugs with
 * 2-frame classic Galaga wing animation, 3D extruded pixel depth, cast deck shadow,
 * and frost tint when Helm Rollback is active!
 */
function drawEnemySprite(
  ctx: CanvasRenderingContext2D,
  enemy: EnemyEntity,
  time: number,
  frozen: boolean,
): void {
  const def = ENEMY_CATALOG[enemy.type];
  // Classic crisp 2-frame arcade sprite animation toggle!
  const animFrame = Math.floor(time * (frozen ? 1.5 : 6.5) + enemy.animOffset) % 2;

  let zScale = depthScaleAtY(enemy.y);
  if (enemy.state === 'ENTERING') {
    const enterT = Math.min(1, enemy.enterProgress);
    zScale *= 0.62 + enterT * 0.38;
  } else if (enemy.state === 'DIVING') {
    zScale *= 1.07;
  }

  const baseScale = (enemy.isBossRaid ? 1.46 : 1) * zScale;
  const bank =
    enemy.state === 'DIVING' || enemy.state === 'ENTERING'
      ? Math.max(-1, Math.min(1, enemy.vx / 220))
      : Math.sin(time * 1.4 + enemy.animOffset) * 0.1;
  const tiltAngle = bank * 0.22;
  const rollX = 1 - Math.abs(bank) * 0.18;

  // 1. Cast pixel shadow on lower perspective space floor
  const sh = shadowOffsetAt(enemy.x, enemy.y, enemy.state === 'DIVING' ? 1.2 : 0.88);
  ctx.save();
  ctx.translate(Math.round(enemy.x + sh.dx), Math.round(enemy.y + sh.dy));
  ctx.rotate(tiltAngle);
  ctx.scale(baseScale * rollX, baseScale * 0.48);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
  const sw = enemy.type === 'longhorn' ? 22 : 14;
  px(ctx, -sw / 2, -6, sw, 12);
  ctx.restore();

  ctx.save();
  ctx.translate(Math.round(enemy.x), Math.round(enemy.y));
  ctx.rotate(tiltAngle);
  ctx.scale(baseScale * rollX, baseScale);

  // Dive thruster pixel wake
  if (enemy.state === 'DIVING' || enemy.state === 'ENTERING') {
    ctx.fillStyle = frozen ? '#38BDF8' : def.primaryColor;
    px(ctx, -2, -14, 4, 4);
    ctx.fillStyle = '#FFFFFF';
    px(ctx, -1, -12, 2, 3);
  }

  const flash = enemy.hitFlashTimer > 0;
  const wingColor = flash ? '#FFFFFF' : frozen ? '#7DD3FC' : def.primaryColor;
  const wingY = animFrame === 0 ? -5 : -1;
  const wingSpan = enemy.type === 'k3s' || enemy.type === 'rke2' ? 9 : 13;

  // Classic 2-frame blocky Galaga insect wings behind product hull
  ctx.fillStyle = wingColor;
  px(ctx, -wingSpan, wingY, 5, 2);
  px(ctx, -wingSpan + 2, wingY + 2, 4, 2);
  px(ctx, wingSpan - 5, wingY, 5, 2);
  px(ctx, wingSpan - 6, wingY + 2, 4, 2);
  // Lower pixel bug legs
  px(ctx, -wingSpan + 2, animFrame === 0 ? 4 : 6, 3, 2);
  px(ctx, wingSpan - 5, animFrame === 0 ? 4 : 6, 3, 2);

  const exOff = Math.round(-bank * 1.5);

  switch (enemy.type) {
    case 'k3s': {
      // 3D Extruded pixel shadow
      ctx.fillStyle = '#031524';
      px(ctx, -6 + exOff, -4 + 2, 12, 10);

      // K3s: Crisp 8-bit cyan pixel Kubernetes wheel scout
      ctx.fillStyle = flash ? '#FFFFFF' : frozen ? '#38BDF8' : '#0284C7';
      px(ctx, -4, -7, 8, 14);
      px(ctx, -7, -4, 14, 8);
      ctx.fillStyle = flash ? '#FFFFFF' : '#0C4A6E';
      px(ctx, -5, -5, 10, 10);
      // Pixel wheel spokes
      ctx.fillStyle = flash ? '#0C4A6E' : '#7DD3FC';
      px(ctx, -1, -8, 2, 3);
      px(ctx, -1, 5, 2, 3);
      px(ctx, -8, -1, 3, 2);
      px(ctx, 5, -1, 3, 2);

      ctx.fillStyle = flash ? '#082F49' : '#FFFFFF';
      ctx.font = '700 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('K3s', 0, 1);
      break;
    }

    case 'rke2': {
      // 3D Extruded pixel underside
      ctx.fillStyle = '#041C19';
      px(ctx, -7 + exOff, -5 + 2, 14, 11);

      // RKE2: Hardened pixel octagon shield-helm
      ctx.fillStyle = flash ? '#FFFFFF' : frozen ? '#7DD3FC' : '#2DD4BF';
      px(ctx, -5, -7, 10, 14);
      px(ctx, -7, -5, 14, 10);
      ctx.fillStyle = flash ? '#FFFFFF' : '#0F3D38';
      px(ctx, -5, -5, 10, 10);
      ctx.fillStyle = '#99F6E4';
      px(ctx, -4, -6, 8, 1);

      ctx.fillStyle = flash ? '#0F2E2B' : '#CCFBF1';
      ctx.font = '700 7.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('RKE2', 0, 1);
      break;
    }

    case 'rancher': {
      // 3D Extruded underside
      ctx.fillStyle = '#042238';
      px(ctx, -7 + exOff, -4 + 2, 14, 11);

      // Rancher: Stepped pixel steer horns (classic 16-bit sprite!)
      ctx.fillStyle = flash ? '#FFFFFF' : '#BAE6FD';
      px(ctx, -10, -10 + animFrame, 3, 4);
      px(ctx, -8, -7, 3, 3);
      px(ctx, 7, -10 + animFrame, 3, 4);
      px(ctx, 5, -7, 3, 3);

      // Azure pixel bull head
      ctx.fillStyle = flash ? '#FFFFFF' : frozen ? '#38BDF8' : '#0284C7';
      px(ctx, -7, -6, 14, 11);
      px(ctx, -5, 5, 10, 3);
      ctx.fillStyle = flash ? '#FFFFFF' : '#38BDF8';
      px(ctx, -6, -5, 12, 3);

      // Pixel eyes & white snout bar
      ctx.fillStyle = '#050814';
      px(ctx, -4, -2, 2, 2);
      px(ctx, 2, -2, 2, 2);
      ctx.fillStyle = '#FFD700';
      px(ctx, -4, -2, 1, 1);
      px(ctx, 2, -2, 1, 1);
      ctx.fillStyle = '#E0F2FE';
      px(ctx, -3, 3, 6, 2);
      break;
    }

    case 'harvester': {
      // 3D Extruded underside
      ctx.fillStyle = '#022016';
      px(ctx, -9 + exOff, -6 + 2, 18, 13);

      // Harvester: Armored emerald pixel HCI hexagon chassis
      ctx.fillStyle = flash ? '#FFFFFF' : frozen ? '#38BDF8' : '#10B981';
      px(ctx, -6, -9, 12, 18);
      px(ctx, -9, -6, 18, 12);
      ctx.fillStyle = flash ? '#FFFFFF' : '#064E3B';
      px(ctx, -7, -6, 14, 12);

      // Stacked server blade pixel LEDs
      ctx.fillStyle = flash ? '#064E3B' : '#4ADE80';
      px(ctx, -5, -4, 10, 2);
      px(ctx, -6, -1, 12, 2);
      px(ctx, -5, 2, 10, 2);
      // Blinking status pixel LEDs
      ctx.fillStyle = animFrame === 0 ? '#FFD700' : '#FFFFFF';
      px(ctx, -5, -4, 2, 2);
      px(ctx, 3, 2, 2, 2);

      // Lower pixel harvester mandibles
      ctx.fillStyle = '#A7F3D0';
      px(ctx, -6, 7, 2, 4);
      px(ctx, 4, 7, 2, 4);
      break;
    }

    case 'observability': {
      // 3D Extruded underside
      ctx.fillStyle = '#18073A';
      px(ctx, -10 + exOff, -5 + 2, 20, 11);

      // Observability: Chunky 16-bit violet telemetry eye
      ctx.fillStyle = flash ? '#FFFFFF' : frozen ? '#38BDF8' : '#A78BFA';
      px(ctx, -7, -7, 14, 14);
      px(ctx, -10, -4, 20, 8);
      ctx.fillStyle = flash ? '#FFFFFF' : '#2E1065';
      px(ctx, -8, -4, 16, 8);
      px(ctx, -5, -6, 10, 12);

      // Pixel iris + tracking neon-mint pupil
      ctx.fillStyle = '#7C3AED';
      px(ctx, -4, -4, 8, 8);
      const lookX = animFrame === 0 ? -1 : 1;
      ctx.fillStyle = '#4ADE80';
      px(ctx, -2 + lookX, -2, 4, 4);
      ctx.fillStyle = '#FFFFFF';
      px(ctx, -1 + lookX, -2, 2, 1);

      // Pixel telemetry EKG bar
      ctx.fillStyle = '#F0FDFA';
      px(ctx, -7, 0, 3, 1);
      px(ctx, -3, -2, 2, 1);
      px(ctx, 1, 2, 2, 1);
      px(ctx, 4, 0, 3, 1);
      break;
    }

    case 'neuvector': {
      // 3D Extruded underside
      ctx.fillStyle = '#022219';
      px(ctx, -8 + exOff, -7 + 2, 16, 16);

      // NeuVector: Crisp pixel zero-trust shield
      ctx.fillStyle = flash ? '#FFFFFF' : frozen ? '#38BDF8' : '#10B981';
      px(ctx, -8, -8, 16, 11);
      px(ctx, -6, 3, 12, 4);
      px(ctx, -3, 7, 6, 3);
      ctx.fillStyle = flash ? '#FFFFFF' : '#063D2D';
      px(ctx, -6, -6, 12, 9);
      px(ctx, -4, 3, 8, 3);

      // Bold golden pixel V chevron
      ctx.fillStyle = flash ? '#064E3B' : '#FFD700';
      px(ctx, -5, -4, 2, 4);
      px(ctx, -3, 0, 2, 3);
      px(ctx, -1, 2, 2, 3);
      px(ctx, 1, 0, 2, 3);
      px(ctx, 3, -4, 2, 4);

      // Active zero-trust pixel barrier ring
      if (enemy.shieldHp > 0) {
        ctx.strokeStyle = animFrame === 0 ? '#FFD700' : '#FEF08A';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(-22, -22, 44, 44);
        ctx.setLineDash([]);
      }
      break;
    }

    case 'longhorn': {
      // Heavy 3D extruded Dreadnought pixel under-chassis
      ctx.fillStyle = '#3B0707';
      px(ctx, -10 + exOff, -7 + 3, 20, 18);

      // Iconic Massive 16-bit Stepped Gold Pixel Bull Horns!
      const hLift = animFrame === 0 ? -1 : 0;
      ctx.fillStyle = '#7F1D1D';
      px(ctx, -20, -10 + hLift, 11, 6);
      px(ctx, 9, -10 + hLift, 11, 6);

      ctx.fillStyle = flash ? '#FFFFFF' : '#F59E0B';
      px(ctx, -19, -9 + hLift, 10, 4);
      px(ctx, -14, -6, 7, 4);
      px(ctx, 9, -9 + hLift, 10, 4);
      px(ctx, 7, -6, 7, 4);

      // Bright pixel gold horn tips
      ctx.fillStyle = flash ? '#FFFFFF' : '#FEF08A';
      px(ctx, -21, -12 + hLift, 4, 4);
      px(ctx, 17, -12 + hLift, 4, 4);
      px(ctx, -18, -9 + hLift, 6, 2);
      px(ctx, 12, -9 + hLift, 6, 2);

      // Armored Crimson Bull-Skull Dreadnought Carapace
      ctx.fillStyle = flash ? '#FFFFFF' : frozen ? '#38BDF8' : '#FCA5A5';
      px(ctx, -9, -9, 18, 17);
      px(ctx, -6, 8, 12, 4);
      ctx.fillStyle = flash ? '#FFFFFF' : '#B91C1C';
      px(ctx, -8, -8, 16, 15);
      px(ctx, -5, 7, 10, 4);
      ctx.fillStyle = flash ? '#FFFFFF' : '#EF4444';
      px(ctx, -7, -7, 14, 5);

      // Replicated storage block pixel LEDs on forehead
      ctx.fillStyle = '#450A0A';
      px(ctx, -6, -6, 12, 4);
      ctx.fillStyle = animFrame === 0 ? '#FFD700' : '#F97316';
      px(ctx, -5, -5, 3, 2);
      ctx.fillStyle = animFrame === 1 ? '#FFD700' : '#F97316';
      px(ctx, -1, -5, 2, 2);
      ctx.fillStyle = animFrame === 0 ? '#FFD700' : '#F97316';
      px(ctx, 2, -5, 3, 2);

      // Furious glowing pixel predator eyes
      ctx.fillStyle = '#050814';
      px(ctx, -6, 0, 5, 4);
      px(ctx, 1, 0, 5, 4);
      ctx.fillStyle = '#FEF08A';
      px(ctx, -5, 1, 3, 2);
      px(ctx, 2, 1, 3, 2);
      ctx.fillStyle = '#FFFFFF';
      px(ctx, -4, 1, 1, 1);
      px(ctx, 3, 1, 1, 1);

      // Pixel golden nose ring emitter
      ctx.fillStyle = '#FFD700';
      px(ctx, -3, 8, 6, 2);
      px(ctx, -3, 6, 2, 2);
      px(ctx, 1, 6, 2, 2);

      if (enemy.shieldHp > 0) {
        ctx.strokeStyle = animFrame === 0 ? '#F97316' : '#FFD700';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(-28, -24, 56, 50);
        ctx.setLineDash([]);
      }
      break;
    }
  }

  // Tiny captured Geeko ship towed underneath a Longhorn!
  if (enemy.hasCapturedShip) {
    ctx.save();
    ctx.translate(0, 34);
    ctx.rotate(Math.PI);
    drawGeekoShip(ctx, 0, 0, 0.62, time, false, 0, false);
    ctx.restore();
  }

  // Retro Segmented Pixel Health Bar
  if (
    enemy.isBossRaid ||
    (enemy.maxHp > 1 && (enemy.hp < enemy.maxHp || enemy.shieldHp < enemy.maxShieldHp))
  ) {
    const barW = enemy.isBossRaid ? 64 : 30;
    const barY = enemy.isBossRaid ? -30 : -23;
    ctx.fillStyle = '#04060D';
    ctx.fillRect(-barW / 2 - 1, barY - 1, barW + 2, 6);
    const pct = Math.max(0, enemy.hp / enemy.maxHp);
    ctx.fillStyle = enemy.type === 'longhorn' ? '#FF3B30' : '#4ADE80';
    ctx.fillRect(-barW / 2, barY, Math.round(barW * pct), 4);
    if (enemy.shieldHp > 0 && enemy.maxShieldHp > 0) {
      const spct = enemy.shieldHp / enemy.maxShieldHp;
      ctx.fillStyle = '#FFD700';
      ctx.fillRect(-barW / 2, barY - 4, Math.round(barW * spct), 2);
    }
  }

  ctx.restore();

  // Un-rotated, crisp retro arcade Boss Bug Ticket tag floating above the Longhorn Raid Boss
  if (enemy.isBossRaid) {
    ctx.save();
    const labelY = Math.max(24, enemy.y - 54 * zScale);
    const tag = `${enemy.bugCode}: ${enemy.bugTitle}`;
    ctx.font = '700 10px "JetBrains Mono", monospace';
    const textW = ctx.measureText(tag).width;
    const boxW = Math.min(GAME_WIDTH - 24, textW + 18);
    const boxX = Math.round(Math.max(12, Math.min(GAME_WIDTH - 12 - boxW, enemy.x - boxW / 2)));
    const boxY = Math.round(labelY - 10);

    ctx.fillStyle = '#020306';
    ctx.fillRect(boxX + 3, boxY + 3, boxW, 20);
    ctx.fillStyle = '#20070B';
    ctx.fillRect(boxX, boxY, boxW, 20);
    ctx.strokeStyle = '#FF4D4D';
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX, boxY, boxW, 20);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFE4E6';
    ctx.fillText(tag, boxX + boxW / 2, labelY + 0.5);
    ctx.restore();
  }
}

/**
 * Draws the Retro 16-Bit Pseudo-3D Perspective Space Trench Deck:
 * - Quantized 8-band 1980s CRT sky backdrop (no blurry modern gradients!)
 * - Retro pixel star-horizon ridge
 * - Converging Battlezone / Space Harrier neon wireframe rails
 * - Accelerating horizontal depth grid beams
 */
function drawPerspectiveSpaceDeck(ctx: CanvasRenderingContext2D, state: GameState): void {
  const frozen = state.freezeTimer > 0;

  // Quantized 1980s CRT banded space sky
  const bands = frozen
    ? ['#020612', '#040B1D', '#06122B', '#081A38', '#0A2244', '#0D2B50']
    : ['#020308', '#040610', '#060A18', '#070F1C', '#08161E', '#0A1E1E'];
  const bandH = Math.ceil((GAME_HEIGHT + 32) / bands.length);
  for (let i = 0; i < bands.length; i++) {
    ctx.fillStyle = bands[i];
    ctx.fillRect(-16, -16 + i * bandH, GAME_WIDTH + 32, bandH + 2);
  }

  // Pixelated OutRun/Galaga distant horizon scan bar
  const horizonY = 178;
  ctx.fillStyle = frozen ? 'rgba(56, 189, 248, 0.14)' : 'rgba(48, 186, 120, 0.12)';
  ctx.fillRect(0, horizonY - 2, GAME_WIDTH, 4);
  ctx.fillStyle = frozen ? 'rgba(125, 211, 252, 0.25)' : 'rgba(255, 215, 0, 0.16)';
  for (let x = 0; x < GAME_WIDTH; x += 12) {
    ctx.fillRect(x, horizonY, 6, 2);
  }

  // Perspective Battlezone/Space Harrier longitudinal wireframe rails
  const cameraPan = (state.player.x - GAME_WIDTH / 2) * 0.14;
  ctx.save();
  ctx.lineWidth = 1.5;
  for (let lane = -5; lane <= 5; lane++) {
    const bottomX = Math.round(VANISH_X + lane * 112 - cameraPan * 1.4);
    const topX = Math.round(VANISH_X + lane * 26 - cameraPan * 0.35);
    const isCenterRail = lane === 0;
    ctx.strokeStyle = frozen
      ? isCenterRail
        ? 'rgba(125, 211, 252, 0.36)'
        : 'rgba(56, 189, 248, 0.2)'
      : isCenterRail
        ? 'rgba(255, 215, 0, 0.24)'
        : 'rgba(48, 186, 120, 0.17)';
    ctx.beginPath();
    ctx.moveTo(topX, 0);
    ctx.lineTo(bottomX, GAME_HEIGHT);
    ctx.stroke();
  }

  // Scrolling 3D perspective horizontal cross-beams
  const speed = state.status === 'PLAYING' ? (frozen ? 0.15 : 0.85) : 0.32;
  const scrollPhase = (state.ambientTime * speed) % 1;
  const lineCount = 13;
  for (let i = 0; i < lineCount; i++) {
    const zNorm = (i + scrollPhase) / lineCount;
    const y = Math.round(Math.pow(zNorm, 2.15) * (GAME_HEIGHT + 30));
    const alpha = 0.05 + Math.pow(zNorm, 1.8) * 0.22;
    ctx.strokeStyle = frozen
      ? `rgba(56, 189, 248, ${alpha.toFixed(3)})`
      : `rgba(48, 186, 120, ${alpha.toFixed(3)})`;
    ctx.lineWidth = zNorm > 0.6 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(GAME_WIDTH, y);
    ctx.stroke();
  }
  ctx.restore();
}

function getPowerUpStyle(kind: PowerUpKind): {
  badgeBg: string;
  accent: string;
  ink: string;
  caption: string;
  glyph: string;
  isEpic: boolean;
} {
  switch (kind) {
    case 'suse_support':
      return {
        badgeBg: '#065F46',
        accent: '#4ADE80',
        ink: '#FFFFFF',
        caption: 'SUSE SUP',
        glyph: '+',
        isEpic: true,
      };
    case 'premium_support':
      return {
        badgeBg: '#92400E',
        accent: '#FFD700',
        ink: '#FEF08A',
        caption: 'VIP 24/7',
        glyph: '★',
        isEpic: true,
      };
    case 'helm_rollback':
      return {
        badgeBg: '#075985',
        accent: '#38BDF8',
        ink: '#FFFFFF',
        caption: 'ROLLBACK',
        glyph: '«',
        isEpic: false,
      };
    case 'kubectl_scale':
      return {
        badgeBg: '#581C87',
        accent: '#E879F9',
        ink: '#FFFFFF',
        caption: '2x SHIP',
        glyph: '2x',
        isEpic: false,
      };
    case 'rapid_fire':
      return {
        badgeBg: '#854D0E',
        accent: '#FDE047',
        ink: '#FFFFFF',
        caption: 'RAPID',
        glyph: '⚡',
        isEpic: false,
      };
    case 'shield':
      return {
        badgeBg: '#0C4A6E',
        accent: '#7DD3FC',
        ink: '#FFFFFF',
        caption: 'SHIELD',
        glyph: '◆',
        isEpic: false,
      };
    case 'extra_life':
      return {
        badgeBg: '#14532D',
        accent: '#4ADE80',
        ink: '#FFFFFF',
        caption: '+1 LIFE',
        glyph: '1U',
        isEpic: false,
      };
  }
}

/**
 * Draws friendly parachute boosters ON TOP OF all enemies, bullets, and explosions,
 * complete with a vertical emerald catch-lane beacon and bright white/green arcade badge
 * so players can tell FRIEND from FOE in <100ms during heavy boss barrages!
 */
function drawFriendlyBoosters(ctx: CanvasRenderingContext2D, state: GameState): void {
  for (const p of state.powerUps) {
    const zScale = depthScaleAtY(p.y);
    const swayX = Math.round(Math.sin(p.age * 3.6) * 4);
    const pxCenter = Math.round(p.x + swayX);
    const pyCenter = Math.round(p.y);
    const blink = Math.floor(p.age * 8) % 2 === 0;
    const bobArrow = Math.round(Math.sin(p.age * 10) * 3);
    const style = getPowerUpStyle(p.kind);
    const beaconColor = p.kind === 'premium_support' ? '#FFD700' : '#4ADE80';

    ctx.save();
    ctx.translate(pxCenter, pyCenter);
    ctx.scale(zScale, zScale);

    // 2. Bouncing green/gold "▼" friendly catch chevron high above the canopy
    ctx.fillStyle = '#020306';
    ctx.fillRect(-5, -35 + bobArrow, 10, 4);
    ctx.fillRect(-3, -31 + bobArrow, 6, 3);
    ctx.fillStyle = beaconColor;
    ctx.fillRect(-4, -34 + bobArrow, 8, 2);
    ctx.fillRect(-2, -32 + bobArrow, 4, 2);
    ctx.fillRect(-1, -30 + bobArrow, 2, 2);

    // 3. Bright Unified WHITE + EMERALD Friendly Parachute Canopy (always friendly!)
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-11, -17, 2, 8);
    ctx.fillRect(9, -17, 2, 8);
    ctx.fillRect(-1, -18, 2, 9);

    ctx.fillStyle = '#020306';
    ctx.fillRect(-16, -26, 32, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-14, -24, 28, 7);
    ctx.fillStyle = beaconColor;
    ctx.fillRect(-14, -24, 7, 7);
    ctx.fillRect(7, -24, 7, 7);
    ctx.fillRect(-4, -24, 8, 7);

    // 4. Wide, Crisp White-Outlined Friendly Arcade Supply Plaque (zero resemblance to enemies!)
    const boxW = 54;
    const boxH = 26;
    const bx = -boxW / 2;
    const by = -9;

    // Hard dark backdrop shadow so it pops cleanly over dense red boss bullets!
    ctx.fillStyle = '#020306';
    ctx.fillRect(bx - 2, by - 2, boxW + 6, boxH + 6);

    // Outer pulsing bright friendly border (WHITE / EMERALD or GOLD for VIP!)
    ctx.fillStyle = blink ? '#FFFFFF' : beaconColor;
    ctx.fillRect(bx - 1, by - 1, boxW + 2, boxH + 2);

    // Inner dark high-contrast badge body
    ctx.fillStyle = style.badgeBg;
    ctx.fillRect(bx + 1, by + 1, boxW - 2, boxH - 2);

    // Left icon square in bright accent
    ctx.fillStyle = style.accent;
    ctx.fillRect(bx + 3, by + 3, 14, boxH - 6);
    ctx.fillStyle = '#04080D';
    ctx.font = '900 10px "Press Start 2P", "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(style.glyph, bx + 10, by + boxH / 2 + 1);

    // Clear readable friendly label right inside the plaque!
    ctx.font = '800 8.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#020306';
    ctx.fillText(style.caption, bx + 20, by + 9.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(style.caption, bx + 19, by + 8.5);

    // Tiny green "GET" / "BOOST" friendly subtag inside plaque
    ctx.font = '700 7px "JetBrains Mono", monospace';
    ctx.fillStyle = beaconColor;
    ctx.fillText(style.isEpic ? 'NUKE!' : 'BOOST', bx + 19, by + 18.5);

    ctx.restore();
  }
}

export function renderGameCanvas(ctx: CanvasRenderingContext2D, state: GameState): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Screen shake transform
  if (state.screenShake > 0) {
    const mag = state.screenShake * 11;
    const sx = Math.round(Math.sin(state.elapsedSeconds * 75) * mag);
    const sy = Math.round(Math.cos(state.elapsedSeconds * 63) * mag);
    ctx.translate(sx, sy);
  }

  // 1. Pseudo-3D Retro 16-Bit Space Trench & Banded Sky
  drawPerspectiveSpaceDeck(ctx, state);

  // 2. Classic Galaga Crisp Pixel-Twinkle 3D Starfield
  const cameraPan = (state.player.x - GAME_WIDTH / 2) * 0.08;
  const retroStarPalette = ['#FFFFFF', '#FFD700', '#38BDF8', '#4ADE80', '#FF5555'];
  for (let i = 0; i < state.stars.length; i++) {
    const star = state.stars[i];
    const depth = star.y / GAME_HEIGHT;
    const pxX = star.x - cameraPan * (0.25 + depth * 0.85);
    const wrappedX = Math.round(((pxX % GAME_WIDTH) + GAME_WIDTH) % GAME_WIDTH);
    const twinkle = Math.sin(state.ambientTime * 7 + i * 2.1) > -0.35 ? 1 : 0.25;
    const sz = Math.max(2, Math.round(star.size * (0.85 + depth * 0.6)));

    ctx.globalAlpha = star.alpha * twinkle * (0.5 + depth * 0.5);
    ctx.fillStyle = retroStarPalette[i % retroStarPalette.length];
    ctx.fillRect(wrappedX, Math.round(star.y), sz, sz);
    if (star.speed > 60) {
      ctx.globalAlpha *= 0.45;
      ctx.fillRect(wrappedX, Math.round(star.y - sz * 2), Math.max(2, sz - 1), sz * 2);
    }
  }
  ctx.globalAlpha = 1;

  // 3. Active Longhorn Retro Stepped Tractor Beams behind enemies
  for (const enemy of state.enemies) {
    if (enemy.state === 'TRACTOR_BEAM' && enemy.beamTimer > 0.15) {
      const pulse = Math.floor(state.elapsedSeconds * 12) % 2 === 0;
      const beamTop = enemy.y + 20;
      const beamBottom = GAME_HEIGHT - 28;
      const steps = 14;
      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        const y0 = Math.round(beamTop + t * (beamBottom - beamTop));
        const h = Math.ceil((beamBottom - beamTop) / steps) + 1;
        const halfW = Math.round(12 + t * 44);
        ctx.fillStyle =
          (i + (pulse ? 0 : 1)) % 2 === 0
            ? 'rgba(255, 77, 77, 0.32)'
            : 'rgba(255, 215, 0, 0.28)';
        ctx.fillRect(Math.round(enemy.x - halfW), y0, halfW * 2, h);
      }
      // Stepped tractor wave bars descending
      ctx.fillStyle = '#FFD700';
      for (let i = 0; i < 6; i++) {
        const ringT = (state.elapsedSeconds * 1.45 + i / 6) % 1;
        const ry = Math.round(beamTop + ringT * (beamBottom - beamTop));
        const rw = Math.round(12 + ringT * 42);
        ctx.fillRect(Math.round(enemy.x - rw), ry, rw * 2, 3);
      }
    }
  }

  // 4. Enemies sorted back-to-front by Y (true pseudo-3D painter's algorithm!)
  const frozen = state.freezeTimer > 0;
  const sortedEnemies = state.enemies
    .filter((e) => !(e.state === 'ENTERING' && e.enterDelay > 0))
    .sort((a, b) => a.y - b.y);
  for (const enemy of sortedEnemies) {
    drawEnemySprite(ctx, enemy, state.elapsedSeconds, frozen);
  }

  // 6. Player Pixel Geeko Starfighter (single or Dual Fighter with live 3D bank roll)
  const { player } = state;
  if (player.alive) {
    const blinkHide = player.invulnTimer > 0 && Math.floor(player.invulnTimer * 16) % 2 === 0;
    if (!blinkHide) {
      const rapid = player.rapidFireTimer > 0;
      const pScale = depthScaleAtY(player.y);
      if (player.dualFighter) {
        drawGeekoShip(ctx, player.x - 17, player.y, 0.9 * pScale, state.elapsedSeconds, rapid, player.bank);
        drawGeekoShip(ctx, player.x + 17, player.y, 0.9 * pScale, state.elapsedSeconds, rapid, player.bank);
        // Pixel energy tether between Dual Geeko ships
        ctx.fillStyle = '#4ADE80';
        ctx.fillRect(Math.round(player.x - 6), Math.round(player.y + 3), 12, 3);
      } else {
        drawGeekoShip(ctx, player.x, player.y, 1.02 * pScale, state.elapsedSeconds, rapid, player.bank);
      }

      // Crisp 8-bit Pixel Cross Muzzle Flash
      if (state.muzzleFlashTimer > 0) {
        const offsets = player.dualFighter ? [-21, -7, 7, 21] : rapid ? [-9, 0, 9] : [-7, 7];
        for (const ox of offsets) {
          const mx = Math.round(player.x + ox);
          const my = Math.round(player.y - 20 * pScale);
          ctx.fillStyle = rapid ? '#FFD700' : '#4ADE80';
          ctx.fillRect(mx - 6, my - 2, 12, 4);
          ctx.fillRect(mx - 2, my - 6, 4, 12);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(mx - 2, my - 2, 4, 4);
        }
      }

      // Sleek Forward-Facing Cyan-Emerald Energy Deflector Arc (distinct from square enemy armor!)
      if (player.shieldHits > 0) {
        const sr = Math.round((player.dualFighter ? 37 : 28) * pScale);
        const cx = Math.round(player.x);
        const cy = Math.round(player.y + 2);
        const pulse = Math.floor(state.elapsedSeconds * 10) % 2 === 0;
        ctx.save();
        ctx.fillStyle = player.shieldHits > 1
          ? 'rgba(74, 222, 128, 0.14)'
          : 'rgba(56, 189, 248, 0.14)';
        ctx.beginPath();
        ctx.arc(cx, cy, sr, Math.PI * 1.05, Math.PI * 1.95);
        ctx.lineTo(cx, cy + 4);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = player.shieldHits > 1 ? '#4ADE80' : pulse ? '#38BDF8' : '#E0F2FE';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, sr, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, sr - 3, Math.PI * 1.25, Math.PI * 1.75);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // 6. Chunky Retro Pixel Lasers & Unmistakable Hot-Red/Orange Hostile Dart Projectiles
  for (const b of state.bullets) {
    const zScale = depthScaleAtY(b.y);
    const frame = Math.floor(b.age * 16) % 2;
    ctx.save();
    ctx.translate(Math.round(b.x), Math.round(b.y));
    ctx.scale(zScale, zScale);
    if (b.owner === 'player') {
      // Crisp 8-bit stepped emerald/gold friendly laser bolt
      ctx.fillStyle = b.color;
      ctx.fillRect(-3, -10, 6, 20);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-1, -10, 2, 16);
      ctx.fillStyle = b.color;
      ctx.fillRect(-2, 10, 4, 4);
    } else if (b.kind === 'volume_mine') {
      // Chunky 16-bit crimson spiked naval sea-mine
      ctx.fillStyle = '#FF1E2D';
      ctx.fillRect(-11, -2, 22, 4);
      ctx.fillRect(-2, -11, 4, 22);
      ctx.fillRect(-8, -8, 4, 4);
      ctx.fillRect(4, -8, 4, 4);
      ctx.fillRect(-8, 4, 4, 4);
      ctx.fillRect(4, 4, 4, 4);
      ctx.fillStyle = '#450A0A';
      ctx.fillRect(-6, -6, 12, 12);
      ctx.fillStyle = frame === 0 ? '#FF8A00' : '#FF1E2D';
      ctx.fillRect(-3, -3, 6, 6);
    } else {
      // Sharp downward-pointing HOT DANGER DART (always red/orange/pink = ALWAYS DODGE!)
      const s = Math.max(4, Math.round(b.radius));
      ctx.fillStyle = '#450A0A';
      ctx.fillRect(-s - 1, -s - 1, s * 2 + 2, s * 2 + 2);
      ctx.fillStyle = b.color;
      ctx.fillRect(-s, -s, s * 2, s + 2);
      ctx.fillRect(-s + 2, 2, (s - 2) * 2, 4);
      ctx.fillRect(-1, 6, 2, 3);
      ctx.fillStyle = frame === 0 ? '#FFE4E6' : '#FFAE00';
      ctx.fillRect(-2, -s + 1, 4, 4);
    }
    ctx.restore();
  }

  // 7. Retro Pixel-Dashed 3D Shockwave Rings & Blocky 8-Bit Starburst Particles
  for (const sw of state.shockwaves) {
    const zScale = depthScaleAtY(sw.y);
    const alpha = Math.max(0, sw.life / sw.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha * 0.9;
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = alpha > 0.5 ? 3 : 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(
      Math.round(sw.x),
      Math.round(sw.y),
      Math.round(sw.radius * zScale),
      Math.round(sw.radius * zScale * 0.58),
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  for (const p of state.particles) {
    const zScale = depthScaleAtY(p.y);
    const sz = Math.max(3, Math.round(p.size * zScale));
    const hotFlash = p.life > p.maxLife * 0.78;
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = hotFlash ? '#FFFFFF' : p.color;
    ctx.fillRect(Math.round(p.x - sz / 2), Math.round(p.y - sz / 2), sz, sz);
  }
  ctx.globalAlpha = 1;

  // 8. Friendly Parachute Boosters rendered ON TOP OF all bullets & explosions for instant readability!
  drawFriendlyBoosters(ctx, state);

  // 9. Blazing SUSE Support / Premium Support Horizontal Pixel Laser Sweep!
  if (state.supportSweepY > -60 && state.supportSweepY <= GAME_HEIGHT + 20) {
    const sy = Math.round(state.supportSweepY);
    ctx.save();
    ctx.fillStyle = state.supportSweepColor;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(0, sy, GAME_WIDTH, 38);
    ctx.globalAlpha = 0.85;
    ctx.fillRect(0, sy - 6, GAME_WIDTH, 14);
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = 1;
    ctx.fillRect(0, sy - 2, GAME_WIDTH, 5);
    ctx.restore();
  }

  // 10. Retro CRT Screen Flash on Support Wipe / Rollback
  if (state.screenFlashTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.45, state.screenFlashTimer * 0.75);
    ctx.fillStyle = state.screenFlashColor;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    ctx.restore();
  }

  // 11. Active Helm Rollback Time-Freeze Indicator Bar
  if (state.freezeTimer > 0 && state.status === 'PLAYING') {
    ctx.save();
    const label = `ROLLBACK FREEZE ${state.freezeTimer.toFixed(1)}s`;
    ctx.fillStyle = '#020306';
    ctx.fillRect(GAME_WIDTH / 2 - 108, GAME_HEIGHT - 28, 216, 20);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.strokeRect(GAME_WIDTH / 2 - 108, GAME_HEIGHT - 28, 216, 20);
    ctx.font = '700 9px "Press Start 2P", "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7DD3FC';
    ctx.fillText(label, GAME_WIDTH / 2, GAME_HEIGHT - 17.5);
    ctx.restore();
  }

  // 12. Retro Arcade Floating Score & DevOps Quip Popups
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const fs of state.floatingScores) {
    ctx.globalAlpha = Math.min(1, fs.life / (fs.maxLife * 0.65));
    ctx.font = '700 11px "Press Start 2P", "JetBrains Mono", monospace';
    ctx.fillStyle = '#020306';
    ctx.fillText(fs.text, Math.round(fs.x) + 2, Math.round(fs.y) + 2);
    ctx.fillStyle = fs.color;
    ctx.fillText(fs.text, Math.round(fs.x), Math.round(fs.y));
  }
  ctx.globalAlpha = 1;

  // 13. Longhorn Boss Retro Pixel Speech Taunt Bubble
  if (state.bossTaunt && state.status === 'PLAYING' && !state.supportBanner) {
    const boss = state.enemies.find((e) => e.isBossRaid);
    if (boss) {
      ctx.save();
      const text = state.bossTaunt.text;
      ctx.font = '700 10.5px "JetBrains Mono", monospace';
      const tw = ctx.measureText(text).width;
      const bw = Math.min(GAME_WIDTH - 28, tw + 20);
      const bx = Math.round(Math.max(14, Math.min(GAME_WIDTH - 14 - bw, boss.x - bw / 2)));
      const by = Math.round(Math.min(GAME_HEIGHT - 140, boss.y + 56));

      ctx.fillStyle = '#020306';
      ctx.fillRect(bx + 3, by + 3, bw, 24);
      ctx.fillStyle = '#1E080A';
      ctx.fillRect(bx, by, bw, 24);
      ctx.strokeStyle = '#FFD700';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, bw, 24);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FEF08A';
      ctx.fillText(text, bx + bw / 2, by + 12.5);
      ctx.restore();
    }
  }

  // 14. Celebratory SUSE Support / Premium Support / Rollback / Autoscale Escalation Banner!
  if (state.supportBanner && (state.status === 'PLAYING' || state.status === 'WAVE_CLEAR')) {
    const sb = state.supportBanner;
    const alpha = Math.min(1, sb.timer * 2.2);
    const boxW = GAME_WIDTH - 32;
    const boxH = 62;
    const boxX = 16;
    const boxY = Math.round(GAME_HEIGHT * 0.25);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#020306';
    ctx.fillRect(boxX + 4, boxY + 4, boxW, boxH);
    ctx.fillStyle = '#060A14';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = sb.accentColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1;
    ctx.strokeRect(boxX + 4, boxY + 4, boxW - 8, boxH - 8);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 10px "Press Start 2P", "JetBrains Mono", monospace';
    ctx.fillStyle = sb.accentColor;
    ctx.fillText(sb.title, GAME_WIDTH / 2, boxY + 21);

    ctx.font = '700 11.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(sb.subtitle, GAME_WIDTH / 2, boxY + 43);
    ctx.restore();
  }

  // 15. Celebratory Retro "BUG RESOLVED" Arcade Box when Boss / Heavy Product Bug is Squashed!
  if (state.activeBugToast && (state.status === 'PLAYING' || state.status === 'WAVE_CLEAR')) {
    const toast = state.activeBugToast;
    const alpha = Math.min(1, toast.timer * 2.2);
    const boxW = GAME_WIDTH - 40;
    const boxH = 58;
    const boxX = 20;
    const boxY = 14;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#020306';
    ctx.fillRect(boxX + 4, boxY + 4, boxW, boxH);
    ctx.fillStyle = toast.isBoss ? '#0C1F18' : '#08101A';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = toast.isBoss ? '#FFD700' : '#30BA78';
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 9px "Press Start 2P", "JetBrains Mono", monospace';
    ctx.fillStyle = toast.isBoss ? '#FFD700' : '#90EBCD';
    ctx.fillText(
      toast.isBoss ? `BOSS BUG RESOLVED · ${toast.code}` : `PATCHED · ${toast.code}`,
      boxX + 12,
      boxY + 15,
    );

    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(toast.title, boxX + 12, boxY + 32);

    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#4ADE80';
    ctx.fillText(`OK: ${toast.resolution}`, boxX + 12, boxY + 47);
    ctx.restore();
  }

  // 16. Classic Arcade STAGE / LONGHORN BOSS RAID Banner with Witty DevOps Quip
  if (state.waveBannerTimer > 0 && state.status === 'PLAYING') {
    const alpha = Math.min(1, state.waveBannerTimer * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(5, 7, 13, 0.94)';
    ctx.fillRect(0, GAME_HEIGHT * 0.42 - 46, GAME_WIDTH, 92);
    ctx.fillStyle = state.isBossWave ? '#FF3B30' : '#30BA78';
    ctx.fillRect(0, GAME_HEIGHT * 0.42 - 46, GAME_WIDTH, 3);
    ctx.fillRect(0, GAME_HEIGHT * 0.42 + 43, GAME_WIDTH, 3);

    ctx.textAlign = 'center';
    ctx.fillStyle = state.isBossWave ? '#FF6B6B' : '#FFD700';
    ctx.font = '700 10px "Press Start 2P", "JetBrains Mono", monospace';
    ctx.fillText(
      state.isBossWave ? 'CRITICAL STORAGE ALERT' : 'READY PLAYER GEEKO',
      GAME_WIDTH / 2,
      GAME_HEIGHT * 0.42 - 24,
    );
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 16px "Press Start 2P", "JetBrains Mono", monospace';
    ctx.fillText(
      state.isBossWave ? `STAGE ${state.wave} BOSS RAID` : `STAGE ${state.wave}`,
      GAME_WIDTH / 2,
      GAME_HEIGHT * 0.42 + 3,
    );
    ctx.fillStyle = state.isBossWave ? '#FDE68A' : '#90EBCD';
    ctx.font = '600 11.5px "JetBrains Mono", monospace';
    ctx.fillText(state.waveQuip, GAME_WIDTH / 2, GAME_HEIGHT * 0.42 + 28);
    ctx.restore();
  }

  ctx.restore();
}
