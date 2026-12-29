import { computeFighterPose, type FighterPose } from '../game/fighterPose';
import type { Direction, ElementType, EnemyId, HeroId } from '../game/types';

export const ELEMENT_COLORS: Record<ElementType, string> = {
  thunder: '#F8D46B',
  fire: '#F97352',
  water: '#5BC4F5',
  wind: '#71E8BC',
  earth: '#D6A469',
};

export interface SilhouetteOverride {
  body: string;
  rim: string;
  weapon: string;
  eye: string;
}

export interface DrawFighterParams {
  ctx: CanvasRenderingContext2D;
  x: number;
  groundY: number;
  facing: Direction;
  isBoss: boolean;
  enemyId: EnemyId;
  alpha: number;
  enchants: ElementType[];
  shield: number;
  staggered: boolean;
  hitFlash: number;
  phase: 1 | 2;
  actionId: string | undefined;
  actionProg: number;
  time: number;
  silhouetteOverride?: SilhouetteOverride | null;
  isShadowCompanion?: boolean;
  airborne?: boolean;
  enraged?: boolean;
  heroId?: HeroId;
  transformed?: boolean;
}

/**
 * Draws a living multi-harmonic wind-whipped tattered cloak with dual depth layers
 * and a crisp moonlight / elemental top-edge rim stroke.
 */
function drawFlowingCloak(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  length: number,
  drop: number,
  time: number,
  windBoost: number,
  fillTop: string,
  fillBot: string,
  rimColor: string,
  tatterCount: number,
  phaseOffset = 0
): void {
  const spd = 4.2 * Math.min(1.6, 0.75 + windBoost * 0.35);
  const w1 = Math.sin(time * spd + phaseOffset) * 5.5 * windBoost;
  const w2 = Math.sin(time * spd - 1.35 + phaseOffset) * 8.5 * windBoost;
  const w3 = Math.cos(time * spd * 0.72 - 2.3 + phaseOffset) * 6.5 * windBoost;

  const stretch = length * (0.94 + Math.min(0.32, (windBoost - 1) * 0.18));
  const tipX = anchorX - stretch;
  const tipY = anchorY + drop * 0.28 + w2;

  const grad = ctx.createLinearGradient(anchorX, anchorY, tipX, anchorY + drop);
  grad.addColorStop(0, fillTop);
  grad.addColorStop(1, fillBot);

  // Subtle deeper shadow sub-fold behind main cape
  ctx.fillStyle = '#05080e';
  ctx.beginPath();
  ctx.moveTo(anchorX - 2, anchorY + 4);
  ctx.bezierCurveTo(
    anchorX - stretch * 0.42,
    anchorY + drop * 0.15 + w1 * 0.7,
    anchorX - stretch * 0.76,
    anchorY + drop * 0.55 + w3,
    tipX + 10,
    anchorY + drop * 0.84 + w2 * 0.8
  );
  ctx.lineTo(anchorX - stretch * 0.35, anchorY + drop * 0.96 + w1 * 0.4);
  ctx.lineTo(anchorX - 4, anchorY + drop * 0.54);
  ctx.closePath();
  ctx.fill();

  // Main wind-sculpted tattered cape
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(anchorX, anchorY);
  ctx.bezierCurveTo(
    anchorX - stretch * 0.36,
    anchorY - 10 + w1 * 0.65,
    anchorX - stretch * 0.72,
    anchorY + drop * 0.08 + w2 * 0.7,
    tipX,
    tipY
  );

  // Tattered jagged trailing ribbons
  for (let i = 0; i < tatterCount; i++) {
    const t = (i + 1) / tatterCount;
    const ribWave = Math.sin(time * (spd + 0.6) - (i + 2) * 1.1 + phaseOffset) * 5.5 * windBoost;
    const indentX = anchorX - stretch * (0.82 - t * 0.34) - ribWave * 0.4;
    const indentY = anchorY + drop * (0.34 + t * 0.52) + ribWave * 0.35;
    const peakX = anchorX - stretch * (0.95 - t * 0.28) - ribWave * 0.8;
    const peakY = anchorY + drop * (0.42 + t * 0.55) + ribWave * 0.6;
    ctx.lineTo(indentX, indentY);
    if (i < tatterCount - 1) {
      ctx.lineTo(peakX, peakY);
    }
  }
  ctx.lineTo(anchorX - 10, anchorY + drop * 0.58);
  ctx.closePath();
  ctx.fill();

  // Crisp moonlight / elemental top-edge rim highlight
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 1.45;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(anchorX - 1, anchorY + 0.5);
  ctx.bezierCurveTo(
    anchorX - stretch * 0.36,
    anchorY - 9.5 + w1 * 0.65,
    anchorX - stretch * 0.72,
    anchorY + drop * 0.08 + w2 * 0.7,
    tipX,
    tipY
  );
  ctx.stroke();
}

/**
 * Draws a subtle glowing eye glint + delicate trailing light wisp (Hollow Knight / Dark Souls polish).
 */
function drawEyeWisp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  time: number,
  length = 14
): void {
  const flicker = 0.78 + Math.sin(time * 14) * 0.22;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.globalAlpha *= 0.45 * flicker;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(
    x - length * 0.55,
    y - 3 + Math.sin(time * 9) * 2.2,
    x - length,
    y - 6 + Math.cos(time * 7) * 2.5
  );
  ctx.stroke();

  ctx.globalAlpha = Math.min(1, ctx.globalAlpha * 2.2);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x + 1, y, 3.2, 1.5, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x + 1, y, 4.6, 2.2, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Style 1 ("暗黑剪影轮廓风 · 灵动骨骼版"):
 * Fluid, multi-joint articulated dark-fantasy silhouettes with real-time harmonic wind cloth,
 * dynamic knee-bending lunges, independent weapon swing kinematics with live motion-blur smears,
 * sculpted moonlight-rimmed armor shading, glowing eye wisps, and live 5-element blade overlays.
 * Zero ctx.shadowBlur for locked 60fps.
 */
export function drawStyle1Fighter({
  ctx,
  x,
  groundY,
  facing,
  isBoss,
  enemyId,
  alpha,
  enchants,
  shield,
  staggered,
  hitFlash,
  phase,
  actionId,
  actionProg,
  time,
  silhouetteOverride = null,
  isShadowCompanion = false,
  airborne = false,
  enraged = false,
  heroId = 'spellblade',
  transformed = false,
}: DrawFighterParams): void {
  const isFinalBoss = isBoss && enemyId === 'northern_champion';
  const isAfterimage = alpha < 0.45 && !silhouetteOverride;
  const pose = computeFighterPose(isBoss, enemyId, staggered, phase, actionId, actionProg, time);

  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(facing, 1);
  ctx.globalAlpha = alpha;

  const isFloatingEnemy =
    isBoss &&
    (enemyId === 'rime_necromancer' ||
      enemyId === 'abyss_whisperer' ||
      enemyId === 'valkyrie_sentinel' ||
      enemyId === 'fallen_valkyrie_echo');
  const isAirborneNow = airborne || pose.squatY < -36;

  // Ground contact shadow planted neatly at y = -1 so tile top text (危 P2/P4) is never obscured
  if (!isAfterimage && !silhouetteOverride) {
    const baseShadowW = pose.isKneeling
      ? isFinalBoss
        ? 62
        : 48
      : isFinalBoss
        ? 52
        : isBoss
          ? enemyId === 'blizzard_hound'
            ? isShadowCompanion
              ? 38
              : 46
            : 40
          : 35;
    const shadowW = isAirborneNow ? baseShadowW * 0.56 : baseShadowW;
    const isFloating = isFloatingEnemy && !pose.isKneeling;
    ctx.fillStyle = isAirborneNow
      ? 'rgba(12, 16, 28, 0.36)'
      : isFloating
        ? 'rgba(18, 12, 34, 0.55)'
        : 'rgba(2, 5, 11, 0.78)';
    ctx.beginPath();
    ctx.ellipse(pose.lungeX * 0.45, -1, shadowW, isAirborneNow ? 4.4 : 7.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const scaleFactor = !isBoss
    ? 1.06
    : enemyId === 'northern_champion'
      ? 1.12
      : enemyId === 'blizzard_hound' && isShadowCompanion
        ? 0.88
        : enemyId === 'snow_berserker' ||
            enemyId === 'icebound_executioner' ||
            enemyId === 'dual_berserkers'
          ? 1.04
          : enemyId === 'frost_mirror_self'
            ? 1.06
            : 0.96;

  ctx.translate(pose.lungeX, 0);
  ctx.scale(scaleFactor, scaleFactor);

  // Acrobatic mid-air / low somersault rotation for Roll, Shadow Vault, Archer Backflip, Spin
  if (Math.abs(pose.bodyRollAngle) > 0.01) {
    const pivotY = -44 + pose.squatY;
    ctx.translate(0, pivotY);
    ctx.rotate(pose.bodyRollAngle);
    ctx.translate(0, -pivotY);
  }

  const flash = hitFlash > 0;
  const primaryEnchant = enchants[0] ?? null;

  if (isBoss && enemyId === 'frost_mirror_self') {
    // Mirror Duelist: translucent icy mirror reflection of the Spellblade!
    drawArticulatedSpellblade({
      ctx,
      alpha: alpha * 0.92,
      isAfterimage: false,
      flash,
      enchants: ['water'],
      shield,
      actionId,
      pose,
      staggered,
      time,
      silhouetteOverride: silhouetteOverride ?? {
        body: '#112a40',
        rim: '#bae6fd',
        weapon: '#7dd3fc',
        eye: '#e0f2fe',
      },
    });
  } else if (isBoss) {
    drawArticulatedEnemy({
      ctx,
      enemyId,
      isFinalBoss,
      phase,
      alpha,
      isAfterimage,
      flash,
      pose,
      staggered,
      time,
      silhouetteOverride,
      isShadowCompanion,
      airborne: isAirborneNow,
      enraged,
    });
  } else if (heroId === 'blood_nun') {
    drawArticulatedBloodNun({
      ctx,
      alpha,
      isAfterimage,
      flash,
      shield,
      actionId,
      pose,
      staggered,
      time,
      transformed,
      silhouetteOverride,
    });
  } else {
    drawArticulatedSpellblade({
      ctx,
      alpha,
      isAfterimage,
      flash,
      enchants,
      shield,
      actionId,
      pose,
      staggered,
      time,
      silhouetteOverride,
    });
  }

  // Dynamic Charge / Super-Armor Convergence Aura Overlay
  if (!isAfterimage && !silhouetteOverride && pose.isCharging) {
    const chargeCol = isBoss
      ? phase === 2
        ? '#E65C65'
        : enemyId === 'rime_necromancer'
          ? '#C4B5FD'
          : '#7DD3FC'
      : primaryEnchant
        ? ELEMENT_COLORS[primaryEnchant]
        : '#F8D46B';
    const pulse = 0.65 + Math.sin(time * 14) * 0.35;
    const cy = isFinalBoss ? -84 : -68;
    ctx.strokeStyle = chargeCol;
    ctx.globalAlpha = alpha * 0.52 * pulse;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, cy, (isFinalBoss ? 68 : 48) + Math.sin(time * 10) * 4, 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 5; k++) {
      const ang = (k / 5) * Math.PI * 2 + time * 2.5;
      const rOuter = (isFinalBoss ? 88 : 66) * (1 - ((time * 1.9 + k * 0.2) % 1) * 0.65);
      const rInner = Math.max(14, rOuter - 18);
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
      ctx.lineTo(Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
      ctx.stroke();
    }
    ctx.globalAlpha = alpha;
  }

  // Active Shield Arc Rim
  if (shield > 0 && !isAfterimage && !silhouetteOverride) {
    const cy = isFinalBoss ? -76 : -60;
    const r = isFinalBoss ? 72 : isBoss ? 58 : 48;
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.64)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, cy, r, -Math.PI * 0.68, Math.PI * 0.68);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.32)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, cy, r + 6, -Math.PI * 0.55, Math.PI * 0.55);
    ctx.stroke();
  }

  ctx.restore();
}

interface SpellbladeDrawArgs {
  ctx: CanvasRenderingContext2D;
  alpha: number;
  isAfterimage: boolean;
  flash: boolean;
  enchants: ElementType[];
  shield: number;
  actionId: string | undefined;
  pose: FighterPose;
  staggered: boolean;
  time: number;
  silhouetteOverride: SilhouetteOverride | null;
}

/**
 * Articulated Spellblade ("魔剑士"):
 * Fluid gothic hunter-duelist with sculpted moonlight-shaded coat, live harmonic flowing cloak
 * & helmet plume, true 2-joint stride/lunge OR grounded one-knee stagger kneel legs,
 * independent runic blade swing + live crescent motion blur smear, bespoke per-card hand props,
 * and simultaneous 5-element dynamic sword VFX.
 */
function drawArticulatedSpellblade({
  ctx,
  alpha,
  isAfterimage,
  flash,
  enchants,
  shield,
  actionId,
  pose,
  staggered,
  time,
  silhouetteOverride,
}: SpellbladeDrawArgs): void {
  const sil = silhouetteOverride;
  const primaryEnchant = enchants[0] ?? null;
  const secondaryEnchant = enchants[1] ?? null;
  const bladeColor = sil
    ? sil.weapon
    : primaryEnchant
      ? ELEMENT_COLORS[primaryEnchant]
      : '#8ED8FF';
  const rimCol = sil
    ? sil.rim
    : flash
      ? '#ffffff'
      : isAfterimage
        ? '#7DD3FC'
        : primaryEnchant
          ? bladeColor
          : '#b5d6f2';

  const inkDeep = sil ? sil.body : flash ? '#ffffff' : isAfterimage ? '#0e2c44' : '#070b12';
  const inkMid = sil ? sil.body : flash ? '#ffffff' : isAfterimage ? '#1d4d70' : '#131d2c';
  const inkLight = sil ? sil.body : flash ? '#ffffff' : isAfterimage ? '#3b7ba8' : '#25364d';

  const hipY = (pose.isKneeling ? -24 : -44 + pose.squatY) + pose.breath * 0.35;

  // Soft elemental moonlight aura behind Spellblade when enchanted
  if (primaryEnchant && !isAfterimage && !sil) {
    const encGrad = ctx.createRadialGradient(0, hipY - 20, 8, 0, hipY - 20, 68);
    encGrad.addColorStop(0, `${bladeColor}36`);
    encGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = encGrad;
    ctx.beginPath();
    ctx.arc(0, hipY - 20, 68, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft internal seam tint vs crisp outer moonlight rim
  const softRim = sil
    ? sil.rim
    : flash
      ? '#ffffff'
      : isAfterimage
        ? 'rgba(125, 211, 252, 0.5)'
        : primaryEnchant
          ? `${bladeColor}99`
          : 'rgba(168, 206, 238, 0.44)';

  // 1. Live Harmonic Flowing Hunter Cloak (anchored at upper back)
  const shoulderAnchorX = -6 + Math.sin(pose.torsoLean) * 34;
  const shoulderAnchorY = hipY - 38 + pose.breath * 0.6;
  drawFlowingCloak(
    ctx,
    shoulderAnchorX,
    shoulderAnchorY,
    pose.isKneeling ? 62 : 76,
    pose.isKneeling ? 44 : 68,
    time,
    pose.windBoost,
    inkMid,
    inkDeep,
    softRim,
    4,
    0.4
  );

  // 2 & 3. Lower Body: True Grounded One-Knee Stagger Kneel vs Articulated Stride/Lunge Legs
  if (pose.isKneeling) {
    // Back leg dropped flat onto stone deck (back knee planted at y = -2, boot trailing back!)
    ctx.fillStyle = inkDeep;
    ctx.beginPath();
    ctx.moveTo(-10, hipY);
    ctx.lineTo(1, hipY + 3);
    ctx.lineTo(-4, -2); // knee touches ground!
    ctx.lineTo(pose.backFootX, -1); // shin & boot flat along ground
    ctx.lineTo(pose.backFootX - 6, -7);
    ctx.lineTo(-14, -7);
    ctx.closePath();
    ctx.fill();

    // Front leg bent at crisp 90-degree kneeling brace
    const kneeX = pose.frontFootX + 2;
    const kneeY = hipY + 3;
    const greaveGrad = ctx.createLinearGradient(0, hipY, kneeX + 8, 0);
    greaveGrad.addColorStop(0, inkLight);
    greaveGrad.addColorStop(0.55, inkMid);
    greaveGrad.addColorStop(1, inkDeep);
    ctx.fillStyle = greaveGrad;
    ctx.beginPath();
    ctx.moveTo(-2, hipY - 3);
    ctx.lineTo(kneeX + 4, kneeY - 2);
    ctx.lineTo(pose.frontFootX + 3, -2);
    ctx.lineTo(pose.frontFootX + 12, -1);
    ctx.lineTo(pose.frontFootX - 6, -1);
    ctx.lineTo(kneeX - 7, kneeY + 7);
    ctx.lineTo(-4, hipY + 9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = softRim;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-1, hipY - 3);
    ctx.lineTo(kneeX + 4, kneeY - 2);
    ctx.lineTo(pose.frontFootX + 3, -2);
    ctx.stroke();
  } else {
    // Articulated Back Leg (stays planted smoothly to ground y = -2)
    const backKneeX = (pose.backFootX - 8) * 0.56;
    const backKneeY = hipY * 0.48 - 2;
    ctx.fillStyle = inkDeep;
    ctx.beginPath();
    ctx.moveTo(-10, hipY);
    ctx.lineTo(0, hipY + 2);
    ctx.quadraticCurveTo(backKneeX + 8, backKneeY, pose.backFootX + 4, -2);
    ctx.lineTo(pose.backFootX - 8, -1);
    ctx.quadraticCurveTo(backKneeX - 6, backKneeY - 2, -10, hipY);
    ctx.closePath();
    ctx.fill();

    // Articulated Front Leg (sculpted armored greave + pointed boot)
    const frontKneeX = pose.frontFootX * 0.62 + 8;
    const frontKneeY = hipY * 0.52 - 3;
    const greaveGrad = ctx.createLinearGradient(0, hipY, frontKneeX + 10, 0);
    greaveGrad.addColorStop(0, inkLight);
    greaveGrad.addColorStop(0.55, inkMid);
    greaveGrad.addColorStop(1, inkDeep);
    ctx.fillStyle = greaveGrad;
    ctx.beginPath();
    ctx.moveTo(-1, hipY - 2);
    ctx.lineTo(13, hipY + 2);
    ctx.quadraticCurveTo(frontKneeX + 8, frontKneeY, pose.frontFootX + 3, -2);
    ctx.lineTo(pose.frontFootX + 13, -1);
    ctx.lineTo(pose.frontFootX - 5, -1);
    ctx.quadraticCurveTo(frontKneeX - 5, frontKneeY + 2, -2, hipY + 8);
    ctx.closePath();
    ctx.fill();
    // Selective moonlight highlight along leading shin edge only
    ctx.strokeStyle = softRim;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(13, hipY + 3);
    ctx.quadraticCurveTo(frontKneeX + 8, frontKneeY, pose.frontFootX + 3, -2);
    ctx.stroke();
  }

  // 4. Upper Body Hierarchical Rig (pivots smoothly around hip!)
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(pose.torsoLean);

  // Split wind-whipped gothic trench-coat tails
  const tailWave = Math.sin(time * 5.2 - 0.8) * 5.5 * pose.windBoost;
  ctx.fillStyle = inkMid;
  ctx.beginPath();
  ctx.moveTo(-13, -4);
  ctx.lineTo(12, -4);
  ctx.quadraticCurveTo(18, 9, 22, 21);
  ctx.lineTo(6, 14);
  ctx.lineTo(-6 - tailWave * 0.4, 31);
  ctx.lineTo(-14 - tailWave * 0.5, 18);
  ctx.lineTo(-28 - tailWave * 0.8, 25);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(138, 178, 214, 0.36)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(12, -4);
  ctx.quadraticCurveTo(18, 9, 22, 21);
  ctx.stroke();

  // Lean sculpted torso & double-breasted belted hunter coat
  const torsoGrad = ctx.createLinearGradient(-13, -40, 14, 0);
  torsoGrad.addColorStop(0, inkDeep);
  torsoGrad.addColorStop(0.55, inkMid);
  torsoGrad.addColorStop(1, inkLight);
  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.moveTo(-13, -40 + pose.breath * 0.5);
  ctx.lineTo(13, -38 + pose.breath * 0.5);
  ctx.quadraticCurveTo(11, -18, 10, 0);
  ctx.lineTo(-12, 0);
  ctx.quadraticCurveTo(-13, -18, -13, -40 + pose.breath * 0.5);
  ctx.closePath();
  ctx.fill();
  // Subtle diagonal lapel glint + antique gold belt buckle
  ctx.strokeStyle = 'rgba(148, 186, 220, 0.38)';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(11, -37 + pose.breath * 0.5);
  ctx.lineTo(-2, -10);
  ctx.moveTo(-11, -3);
  ctx.lineTo(10, -3);
  ctx.stroke();
  if (!flash && !isAfterimage) {
    ctx.fillStyle = '#D4AF6A';
    ctx.fillRect(1, -5, 4.5, 3.6);
  }

  // Layered shoulder mantle with directional moonlight top-edge only
  ctx.fillStyle = inkLight;
  ctx.beginPath();
  ctx.moveTo(-21, -34 + pose.breath * 0.6);
  ctx.quadraticCurveTo(-2, -48 + pose.breath * 0.6, 18, -32 + pose.breath * 0.6);
  ctx.lineTo(14, -24 + pose.breath * 0.6);
  ctx.lineTo(-18, -26 + pose.breath * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rimCol;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-20, -34 + pose.breath * 0.6);
  ctx.quadraticCurveTo(-2, -48 + pose.breath * 0.6, 18, -32 + pose.breath * 0.6);
  ctx.stroke();

  // Tall upturned hunter collar (clean silhouette, only top-front rim lit)
  ctx.fillStyle = inkMid;
  ctx.beginPath();
  ctx.moveTo(-12, -40 + pose.breath * 0.7);
  ctx.lineTo(-16, -54 + pose.breath * 0.7);
  ctx.lineTo(-3, -49 + pose.breath * 0.7);
  ctx.lineTo(14, -52 + pose.breath * 0.7);
  ctx.lineTo(11, -38 + pose.breath * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = softRim;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(-16, -54 + pose.breath * 0.7);
  ctx.lineTo(-3, -49 + pose.breath * 0.7);
  ctx.lineTo(14, -52 + pose.breath * 0.7);
  ctx.stroke();

  // Flowing silken hunter helmet plume (independent wind wave lag!)
  const plumeX = -6;
  const plumeY = -67 + pose.breath * 0.8;
  const pw1 = Math.sin(time * 5.6 - 0.6) * 4.5 * pose.windBoost;
  const pw2 = Math.cos(time * 4.5 - 1.8) * 6.5 * pose.windBoost;
  ctx.fillStyle = inkDeep;
  ctx.beginPath();
  ctx.moveTo(plumeX, plumeY);
  ctx.bezierCurveTo(
    plumeX - 16,
    plumeY - 12 + pw1 * 0.5,
    plumeX - 34,
    plumeY - 8 + pw2,
    plumeX - 48 - pose.windBoost * 4,
    plumeY + 2 + pw2
  );
  ctx.bezierCurveTo(
    plumeX - 30,
    plumeY + 3 + pw1,
    plumeX - 14,
    plumeY - 2,
    plumeX - 2,
    plumeY + 4
  );
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = softRim;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(plumeX, plumeY);
  ctx.bezierCurveTo(
    plumeX - 16,
    plumeY - 12 + pw1 * 0.5,
    plumeX - 34,
    plumeY - 8 + pw2,
    plumeX - 48 - pose.windBoost * 4,
    plumeY + 2 + pw2
  );
  ctx.stroke();

  // Iconic Faceless Swept-Brim Gothic Hunter Helm
  const helmGrad = ctx.createLinearGradient(-12, -74, 14, -48);
  helmGrad.addColorStop(0, inkLight);
  helmGrad.addColorStop(0.5, inkMid);
  helmGrad.addColorStop(1, inkDeep);
  ctx.fillStyle = helmGrad;
  ctx.beginPath();
  ctx.moveTo(-9, -48 + pose.breath * 0.8);
  ctx.lineTo(-15, -62 + pose.breath * 0.8);
  ctx.lineTo(-6, -65 + pose.breath * 0.8);
  ctx.lineTo(-2, -73 + pose.breath * 0.8);
  ctx.lineTo(9, -68 + pose.breath * 0.8);
  ctx.lineTo(19, -62 + pose.breath * 0.8);
  ctx.lineTo(11, -56 + pose.breath * 0.8);
  ctx.lineTo(11, -48 + pose.breath * 0.8);
  ctx.lineTo(1, -44 + pose.breath * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rimCol;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.moveTo(-14, -62 + pose.breath * 0.8);
  ctx.lineTo(-2, -73 + pose.breath * 0.8);
  ctx.lineTo(9, -68 + pose.breath * 0.8);
  ctx.lineTo(19, -62 + pose.breath * 0.8);
  ctx.stroke();

  // Subtle luminous eye wisp (glows brightly with active enchant, parry, attack, or impact-frame silhouette)
  if (sil) {
    drawEyeWisp(ctx, 7, -58 + pose.breath * 0.8, sil.eye, time, 22);
  } else if (!flash && !isAfterimage && (primaryEnchant || pose.isParry || pose.swingIntensity > 0.1)) {
    drawEyeWisp(ctx, 7, -58 + pose.breath * 0.8, bladeColor, time, 16);
  } else if (!flash && !isAfterimage) {
    ctx.fillStyle = 'rgba(186, 230, 253, 0.78)';
    ctx.fillRect(6, -59 + pose.breath * 0.8, 4.5, 1.8);
  }

  // Off-hand Gauntlet, Shield Fortress, Stonewall Monolith, Estus Flask, or Card-Specific Arcane Prop
  if (
    !isAfterimage &&
    !sil &&
    (pose.isShieldWall ||
      shield > 0 ||
      actionId === 'shield_guard' ||
      actionId === 'stonewall_counter')
  ) {
    ctx.save();
    const isStonewall = actionId === 'stonewall_counter' || pose.handProp === 'stonewall';
    ctx.translate(isStonewall ? 26 : 22, -24 + pose.breath * 0.5);
    ctx.fillStyle = isStonewall
      ? 'rgba(214, 164, 105, 0.36)'
      : 'rgba(147, 197, 253, 0.28)';
    ctx.strokeStyle = isStonewall ? '#D6A469' : '#93C5FD';
    ctx.lineWidth = isStonewall ? 2.4 : 1.8;
    ctx.beginPath();
    if (isStonewall) {
      // Massive jagged obsidian-gold earthen monolith wall!
      ctx.moveTo(-4, -36);
      ctx.lineTo(14, -26);
      ctx.lineTo(18, 22);
      ctx.lineTo(6, 36);
      ctx.lineTo(-10, 26);
      ctx.lineTo(-12, -22);
    } else {
      ctx.moveTo(0, -26);
      ctx.lineTo(13, -11);
      ctx.lineTo(11, 15);
      ctx.lineTo(0, 28);
      ctx.lineTo(-10, 15);
      ctx.lineTo(-10, -11);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(7, -30 + pose.breath * 0.5);
    ctx.rotate(pose.offhandAngle);
    ctx.fillStyle = inkLight;
    ctx.beginPath();
    ctx.moveTo(-2, -4);
    ctx.lineTo(19, 2);
    ctx.lineTo(16, 9);
    ctx.lineTo(-3, 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = softRim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-2, -4);
    ctx.lineTo(19, 2);
    ctx.stroke();

    // Per-card signature off-hand visual props!
    if (!isAfterimage && !sil) {
      if (pose.handProp === 'flask') {
        // Glowing golden-amber Estus Flask raised to helm!
        ctx.fillStyle = '#F59E0B';
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(14, -3, 10, 13, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFBEB';
        ctx.beginPath();
        ctx.arc(19, 3, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (pose.handProp === 'flame_orb' || pose.handProp === 'stormfire_dual') {
        const orbR = 7 + Math.sin(time * 24) * 1.6;
        ctx.fillStyle = 'rgba(249, 115, 82, 0.45)';
        ctx.beginPath();
        ctx.arc(24, 5, orbR + 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F97352';
        ctx.beginPath();
        ctx.arc(24, 5, orbR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(24, 5, orbR * 0.48, 0, Math.PI * 2);
        ctx.fill();
      } else if (pose.handProp === 'water_ribbon') {
        ctx.strokeStyle = '#5BC4F5';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(18, 4);
        ctx.quadraticCurveTo(34, -10 + Math.sin(time * 16) * 5, 48, 6);
        ctx.stroke();
      } else if (pose.handProp === 'wind_rings') {
        ctx.strokeStyle = '#71E8BC';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(22, 4, 11, time * 8, time * 8 + 3.6);
        ctx.stroke();
      } else if (pose.handProp === 'quickcast_star') {
        ctx.strokeStyle = '#F8D46B';
        ctx.lineWidth = 1.6;
        ctx.save();
        ctx.translate(25, 3);
        ctx.rotate(time * 5);
        ctx.strokeRect(-7, -7, 14, 14);
        ctx.rotate(Math.PI / 4);
        ctx.strokeRect(-7, -7, 14, 14);
        ctx.restore();
      } else if (pose.handProp === 'frost_rune') {
        ctx.strokeStyle = '#7DD3FC';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(24, 8, 12, 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pose.handProp === 'ember_crystal') {
        ctx.fillStyle = '#F97352';
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(22, -2);
        ctx.lineTo(28, 5);
        ctx.lineTo(22, 12);
        ctx.lineTo(16, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (pose.handProp === 'thunder_sparks') {
        ctx.strokeStyle = '#F8D46B';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(18, 4);
        ctx.lineTo(26, -6);
        ctx.lineTo(22, -14);
        ctx.lineTo(31, -24);
        ctx.stroke();
      } else if (pose.handProp === 'gravity_tether') {
        ctx.strokeStyle = '#C4B5FD';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(24, 4, 9 + Math.sin(time * 18) * 2, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pose.offhandLift > 0.4) {
        ctx.fillStyle = bladeColor;
        ctx.beginPath();
        ctx.arc(20, 5, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // 5. Articulated Sword Arm + Runic Spellblade Longsword + Live Swing Smear & 5-Element VFX
  ctx.save();
  if (pose.isKneeling) {
    // Clip cleanly at the frozen deck surface (y <= 1 in fighter-ground coords) so planted blade embeds into ice!
    ctx.rotate(-pose.torsoLean);
    ctx.translate(0, -hipY);
    ctx.beginPath();
    ctx.rect(-240, -280, 480, 281);
    ctx.clip();
    ctx.translate(0, hipY);
    ctx.rotate(pose.torsoLean);
  }
  ctx.translate(
    10 + pose.weaponOffsetX + pose.spearThrustAmt * 16,
    -26 + pose.weaponOffsetY + pose.breath * 0.6
  );
  ctx.rotate(pose.weaponAngle);
  if (pose.weaponScale !== 1) {
    ctx.scale(pose.weaponScale, pose.weaponScale);
  }

  // Live dynamic motion-blur crescent smear trailing behind blade during active swing!
  if (pose.swingIntensity > 0.08 && !isAfterimage) {
    ctx.save();
    ctx.globalAlpha = alpha * Math.min(1, pose.swingIntensity) * (sil ? 0.85 : 0.55);
    ctx.strokeStyle = sil ? sil.weapon : bladeColor;
    ctx.lineWidth = 18 * pose.swingIntensity;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 56, pose.swingArcStart, pose.swingArcEnd);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4.5 * pose.swingIntensity;
    ctx.beginPath();
    ctx.arc(0, 0, 62, pose.swingArcStart + 0.15, pose.swingArcEnd - 0.05);
    ctx.stroke();
    ctx.restore();
  }

  // Piercing Comet Cone for Starfall Thrust & Fatal Riposte Impale
  if (
    !isAfterimage &&
    !sil &&
    (pose.handProp === 'starfall_cone' || pose.handProp === 'riposte_flash')
  ) {
    ctx.save();
    const coneCol = pose.handProp === 'riposte_flash' ? '#F8D46B' : bladeColor;
    ctx.strokeStyle = coneCol;
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = alpha * 0.72;
    ctx.beginPath();
    ctx.moveTo(70, -73);
    ctx.lineTo(28, -42);
    ctx.moveTo(70, -73);
    ctx.lineTo(42, -26);
    ctx.stroke();
    ctx.restore();
  }

  // Golden Sekiro Deflect Glint on Parry Stance
  if (!isAfterimage && !sil && pose.handProp === 'parry_glint') {
    const gl = 0.65 + Math.sin(time * 20) * 0.35;
    ctx.save();
    ctx.fillStyle = '#FEF08A';
    ctx.globalAlpha = alpha * gl;
    ctx.beginPath();
    ctx.moveTo(34 - 14 * gl, -36);
    ctx.lineTo(34, -36 - 4);
    ctx.lineTo(34 + 14 * gl, -36);
    ctx.lineTo(34, -36 + 4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(34, -36 - 14 * gl);
    ctx.lineTo(34 + 3.5, -36);
    ctx.lineTo(34, -36 + 14 * gl);
    ctx.lineTo(34 - 3.5, -36);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Gauntleted forearm gripping hilt
  ctx.fillStyle = inkMid;
  ctx.beginPath();
  ctx.moveTo(-8, -3);
  ctx.lineTo(6, -6);
  ctx.lineTo(8, 3);
  ctx.lineTo(-7, 5);
  ctx.closePath();
  ctx.fill();

  // Hilt & Ornate Gothic Crossguard
  ctx.strokeStyle = sil ? sil.rim : '#9bb2ca';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-9, 12);
  ctx.lineTo(5, -2);
  ctx.stroke();
  ctx.strokeStyle = sil ? sil.weapon : '#D4AF6A';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-5, -12);
  ctx.quadraticCurveTo(4, -1, 15, 7);
  ctx.stroke();

  // Enchantment glow bloom
  if (primaryEnchant && !isAfterimage && !sil) {
    ctx.strokeStyle = `${bladeColor}4a`;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(5, -2);
    ctx.lineTo(58, -59);
    ctx.stroke();
  }
  if (secondaryEnchant && !isAfterimage && !sil) {
    ctx.strokeStyle = `${ELEMENT_COLORS[secondaryEnchant]}5c`;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(12, -9);
    ctx.lineTo(60, -61);
    ctx.stroke();
  }

  // Sculpted Dark Steel Core + Luminous Frost-Runic Edge
  const bladeGrad = ctx.createLinearGradient(2, -5, 62, -64);
  bladeGrad.addColorStop(0, sil ? sil.weapon : flash ? '#ffffff' : '#182738');
  bladeGrad.addColorStop(1, sil ? sil.weapon : flash ? '#ffffff' : '#355270');
  ctx.fillStyle = bladeGrad;
  ctx.beginPath();
  ctx.moveTo(2, -5);
  ctx.lineTo(56, -58);
  ctx.lineTo(63, -66);
  ctx.lineTo(52, -51);
  ctx.lineTo(8, 1);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = sil ? sil.rim : flash ? '#ffffff' : primaryEnchant ? bladeColor : '#c6ebff';
  ctx.lineWidth = 1.65;
  ctx.stroke();

  // Glowing inlaid runes along blade fuller
  ctx.strokeStyle = sil ? sil.body : flash ? '#ffffff' : primaryEnchant ? '#ffffff' : '#7DD3FC';
  ctx.lineWidth = 1.35;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(11, -11);
  ctx.lineTo(51, -53);
  ctx.stroke();
  ctx.setLineDash([]);

  // Live animated 5-element effects along the moving sword blade
  if (!isAfterimage && enchants.length > 0 && !staggered) {
    for (let eIdx = 0; eIdx < enchants.length; eIdx++) {
      const el = enchants[eIdx];
      const elCol = ELEMENT_COLORS[el];
      if (el === 'thunder') {
        ctx.strokeStyle = '#FFFBEB';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(7, -5);
        for (let s = 1; s <= 5; s++) {
          const f = s / 5;
          const jitter = Math.sin(time * 38 + s * 7.3 + eIdx * 3) * 5.2;
          ctx.lineTo(7 + 52 * f + jitter, -5 - 56 * f + jitter * 0.5);
        }
        ctx.stroke();
      } else if (el === 'fire') {
        for (let fIdx = 0; fIdx < 4; fIdx++) {
          const phaseT = (time * 3.8 + fIdx * 0.27) % 1;
          const bx0 = 12 + fIdx * 12;
          const by0 = -10 - fIdx * 12.5;
          const lift = phaseT * 16;
          const r = (1 - phaseT) * 4.5 + 1.4;
          ctx.fillStyle = phaseT < 0.4 ? '#FEF08A' : elCol;
          ctx.globalAlpha = alpha * (1 - phaseT) * 0.88;
          ctx.beginPath();
          ctx.arc(bx0 - lift * 0.35, by0 - lift, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = alpha;
      } else if (el === 'water') {
        ctx.strokeStyle = '#BAE6FD';
        ctx.lineWidth = 1.85;
        ctx.beginPath();
        for (let s = 0; s <= 8; s++) {
          const f = s / 8;
          const wave = Math.sin(time * 9 + f * Math.PI * 3) * 4.5;
          const pxw = 7 + 50 * f - wave;
          const pyw = -5 - 54 * f - wave * 0.6;
          if (s === 0) ctx.moveTo(pxw, pyw);
          else ctx.lineTo(pxw, pyw);
        }
        ctx.stroke();
      } else if (el === 'wind') {
        ctx.strokeStyle = elCol;
        ctx.lineWidth = 1.6;
        const spin = (time * 6.5) % (Math.PI * 2);
        ctx.beginPath();
        ctx.arc(30, -30, 17, spin, spin + 1.45);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(38, -38, 11, spin + 2.6, spin + 4.0);
        ctx.stroke();
      } else if (el === 'earth') {
        ctx.strokeStyle = elCol;
        ctx.lineWidth = 1.6;
        for (let r = 0; r < 2; r++) {
          const ang = time * 2.8 + r * Math.PI;
          ctx.strokeRect(30 + Math.cos(ang) * 16 - 3, -30 + Math.sin(ang) * 11 - 3, 6, 6);
        }
      }
    }
  }
  ctx.restore(); // end sword arm

  // Staggered golden poise-break sparks above Spellblade head
  if (staggered && !flash && !isAfterimage && !sil) {
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 1.9;
    const pulse = Math.sin(time * 12) * 2.5;
    ctx.beginPath();
    ctx.moveTo(-14, -80 + pulse);
    ctx.lineTo(-7, -71 + pulse);
    ctx.moveTo(14, -80 - pulse);
    ctx.lineTo(7, -71 - pulse);
    ctx.stroke();
  }
  ctx.restore(); // end upper body rig
}

interface BloodNunDrawArgs {
  ctx: CanvasRenderingContext2D;
  alpha: number;
  isAfterimage: boolean;
  flash: boolean;
  shield: number;
  actionId: string | undefined;
  pose: FighterPose;
  staggered: boolean;
  time: number;
  transformed: boolean;
  silhouetteOverride: SilhouetteOverride | null;
}

/**
 * Articulated Blood Oath Nun ("血誓修女" / Transformed "炽血圣女"):
 * Tattered gothic dark-plum/charcoal nun habit & flowing veil, crimson barbed penance belt,
 * heavy iron gothic cross-warhammer; erupts into blazing scarlet-gold thorn halo, surging blood
 * aura, and molten-crimson cross-maul during Sanguine Saintess transformation.
 */
function drawArticulatedBloodNun({
  ctx,
  alpha,
  isAfterimage,
  flash,
  shield,
  actionId,
  pose,
  staggered,
  time,
  transformed,
  silhouetteOverride,
}: BloodNunDrawArgs): void {
  const sil = silhouetteOverride;
  const accentCol = sil
    ? sil.weapon
    : transformed
      ? '#FB7185'
      : '#E11D48';
  const goldCol = sil ? sil.rim : transformed ? '#FDE68A' : '#D4AF6A';
  const rimCol = sil
    ? sil.rim
    : flash
      ? '#ffffff'
      : isAfterimage
        ? '#FB7185'
        : transformed
          ? '#FDE68A'
          : '#FDA4AF';
  const softRim = sil
    ? sil.rim
    : flash
      ? '#ffffff'
      : isAfterimage
        ? 'rgba(251, 113, 133, 0.5)'
        : transformed
          ? 'rgba(253, 230, 138, 0.72)'
          : 'rgba(244, 63, 94, 0.45)';

  const inkDeep = sil
    ? sil.body
    : flash
      ? '#ffffff'
      : isAfterimage
        ? '#3b0a18'
        : transformed
          ? '#1a060d'
          : '#0c080f';
  const inkMid = sil
    ? sil.body
    : flash
      ? '#ffffff'
      : isAfterimage
        ? '#68142b'
        : transformed
          ? '#3b0b1a'
          : '#1d1221';
  const inkLight = sil
    ? sil.body
    : flash
      ? '#ffffff'
      : isAfterimage
        ? '#9f1d40'
        : transformed
          ? '#6b142c'
          : '#312036';

  const hipY = (pose.isKneeling ? -24 : -44 + pose.squatY) + pose.breath * 0.35;

  // Blazing scarlet-gold radiant aura + jagged thorn-crown halo behind Sanguine Saintess!
  if (transformed && !isAfterimage && !sil) {
    const auraPulse = 0.75 + Math.sin(time * 9) * 0.25;
    const aura = ctx.createRadialGradient(0, hipY - 26, 10, 0, hipY - 26, 78);
    aura.addColorStop(0, `rgba(244, 63, 94, ${0.42 * auraPulse})`);
    aura.addColorStop(0.55, `rgba(225, 29, 72, ${0.18 * auraPulse})`);
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, hipY - 26, 78, 0, Math.PI * 2);
    ctx.fill();

    // Radiant rotating gothic thorn-halo behind head
    ctx.save();
    ctx.translate(Math.sin(pose.torsoLean) * 44, hipY - 62 + pose.breath * 0.8);
    ctx.rotate(time * 0.65);
    ctx.strokeStyle = `rgba(253, 230, 138, ${0.82 * auraPulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(244, 63, 94, ${0.85 * auraPulse})`;
    ctx.lineWidth = 1.6;
    for (let s = 0; s < 8; s++) {
      const ang = (s / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 21, Math.sin(ang) * 21);
      ctx.lineTo(Math.cos(ang) * 32, Math.sin(ang) * 32);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 1. Long Wind-Whipped Nun Veil & Tattered Habit Mantle
  const shoulderAnchorX = -6 + Math.sin(pose.torsoLean) * 34;
  const shoulderAnchorY = hipY - 40 + pose.breath * 0.6;
  drawFlowingCloak(
    ctx,
    shoulderAnchorX,
    shoulderAnchorY,
    pose.isKneeling ? 66 : 82,
    pose.isKneeling ? 46 : 72,
    time,
    pose.windBoost + (transformed ? 0.5 : 0),
    inkMid,
    inkDeep,
    softRim,
    5,
    0.7
  );

  // 2. Lower Body: Heavy Habit Skirt & Articulated Boots (or Kneeling Stagger)
  if (pose.isKneeling) {
    ctx.fillStyle = inkDeep;
    ctx.beginPath();
    ctx.moveTo(-12, hipY);
    ctx.lineTo(2, hipY + 3);
    ctx.lineTo(-4, -2);
    ctx.lineTo(pose.backFootX, -1);
    ctx.lineTo(pose.backFootX - 6, -7);
    ctx.lineTo(-14, -7);
    ctx.closePath();
    ctx.fill();

    const kneeX = pose.frontFootX + 2;
    const kneeY = hipY + 3;
    ctx.fillStyle = inkMid;
    ctx.beginPath();
    ctx.moveTo(-2, hipY - 3);
    ctx.lineTo(kneeX + 4, kneeY - 2);
    ctx.lineTo(pose.frontFootX + 3, -2);
    ctx.lineTo(pose.frontFootX + 12, -1);
    ctx.lineTo(pose.frontFootX - 6, -1);
    ctx.lineTo(kneeX - 7, kneeY + 7);
    ctx.lineTo(-4, hipY + 9);
    ctx.closePath();
    ctx.fill();
  } else {
    const backKneeX = (pose.backFootX - 8) * 0.55;
    const backKneeY = hipY * 0.48 - 2;
    ctx.fillStyle = inkDeep;
    ctx.beginPath();
    ctx.moveTo(-11, hipY);
    ctx.lineTo(0, hipY + 2);
    ctx.quadraticCurveTo(backKneeX + 8, backKneeY, pose.backFootX + 4, -2);
    ctx.lineTo(pose.backFootX - 8, -1);
    ctx.quadraticCurveTo(backKneeX - 6, backKneeY - 2, -11, hipY);
    ctx.closePath();
    ctx.fill();

    const frontKneeX = pose.frontFootX * 0.62 + 8;
    const frontKneeY = hipY * 0.52 - 3;
    ctx.fillStyle = inkMid;
    ctx.beginPath();
    ctx.moveTo(-2, hipY - 2);
    ctx.lineTo(13, hipY + 2);
    ctx.quadraticCurveTo(frontKneeX + 8, frontKneeY, pose.frontFootX + 3, -2);
    ctx.lineTo(pose.frontFootX + 12, -1);
    ctx.lineTo(pose.frontFootX - 5, -1);
    ctx.quadraticCurveTo(frontKneeX - 5, frontKneeY + 2, -3, hipY + 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = softRim;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(13, hipY + 3);
    ctx.quadraticCurveTo(frontKneeX + 8, frontKneeY, pose.frontFootX + 3, -2);
    ctx.stroke();
  }

  // 3. Upper Body Hierarchical Rig
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(pose.torsoLean);

  // Split gothic nun habit robe panels + crimson liturgical stole
  const tailWave = Math.sin(time * 5.0 - 0.6) * 5.5 * pose.windBoost;
  ctx.fillStyle = inkMid;
  ctx.beginPath();
  ctx.moveTo(-14, -4);
  ctx.lineTo(13, -4);
  ctx.quadraticCurveTo(19, 12, 21, 28);
  ctx.lineTo(7, 22);
  ctx.lineTo(-4 - tailWave * 0.35, 36);
  ctx.lineTo(-16 - tailWave * 0.5, 25);
  ctx.lineTo(-27 - tailWave * 0.8, 30);
  ctx.closePath();
  ctx.fill();

  // Flowing crimson liturgical stole down the center
  if (!flash && !isAfterimage) {
    ctx.fillStyle = transformed ? '#F43F5E' : '#9F1239';
    ctx.beginPath();
    ctx.moveTo(-3, -32 + pose.breath * 0.5);
    ctx.lineTo(5, -32 + pose.breath * 0.5);
    ctx.lineTo(8 - tailWave * 0.2, 26);
    ctx.lineTo(-2 - tailWave * 0.2, 29);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = goldCol;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(2, -16);
    ctx.lineTo(2, 6);
    ctx.moveTo(-3, -9);
    ctx.lineTo(7, -9);
    ctx.stroke();
  }

  // Sculpted Nun Vestment Torso
  const torsoGrad = ctx.createLinearGradient(-13, -40, 14, 0);
  torsoGrad.addColorStop(0, inkDeep);
  torsoGrad.addColorStop(0.55, inkMid);
  torsoGrad.addColorStop(1, inkLight);
  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.moveTo(-13, -40 + pose.breath * 0.5);
  ctx.lineTo(13, -38 + pose.breath * 0.5);
  ctx.quadraticCurveTo(11, -18, 10, 0);
  ctx.lineTo(-12, 0);
  ctx.quadraticCurveTo(-13, -18, -13, -40 + pose.breath * 0.5);
  ctx.closePath();
  ctx.fill();

  // Barbed Crimson Penance Belt (带刺苦修带)
  if (!flash && !isAfterimage) {
    ctx.strokeStyle = transformed ? '#FDE68A' : '#F43F5E';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-12, -3);
    ctx.lineTo(11, -3);
    ctx.stroke();
    ctx.fillStyle = goldCol;
    ctx.fillRect(-1, -6, 5, 5);
  }

  // White/Silver-Trimmed Gothic Wimple & Shoulder Mantle
  ctx.fillStyle = inkLight;
  ctx.beginPath();
  ctx.moveTo(-19, -33 + pose.breath * 0.6);
  ctx.quadraticCurveTo(0, -47 + pose.breath * 0.6, 17, -32 + pose.breath * 0.6);
  ctx.lineTo(12, -23 + pose.breath * 0.6);
  ctx.lineTo(-16, -25 + pose.breath * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rimCol;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-18, -33 + pose.breath * 0.6);
  ctx.quadraticCurveTo(0, -47 + pose.breath * 0.6, 17, -32 + pose.breath * 0.6);
  ctx.stroke();

  // Flowing Nun Veil Trailing Behind Head
  const veilX = -5;
  const veilY = -66 + pose.breath * 0.8;
  const vw1 = Math.sin(time * 5.2 - 0.5) * 4.5 * pose.windBoost;
  const vw2 = Math.cos(time * 4.2 - 1.6) * 6.5 * pose.windBoost;
  ctx.fillStyle = inkDeep;
  ctx.beginPath();
  ctx.moveTo(veilX + 4, veilY - 4);
  ctx.bezierCurveTo(
    veilX - 14,
    veilY - 8 + vw1 * 0.5,
    veilX - 30,
    veilY + 4 + vw2,
    veilX - 44 - pose.windBoost * 3,
    veilY + 18 + vw2
  );
  ctx.lineTo(veilX - 24, veilY + 22 + vw1);
  ctx.lineTo(veilX - 2, veilY + 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = softRim;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Iconic Gothic Nun Hood / Wimple + Thorn Circlet
  ctx.fillStyle = inkMid;
  ctx.beginPath();
  ctx.moveTo(-10, -46 + pose.breath * 0.8);
  ctx.lineTo(-13, -64 + pose.breath * 0.8);
  ctx.quadraticCurveTo(0, -76 + pose.breath * 0.8, 12, -66 + pose.breath * 0.8);
  ctx.lineTo(14, -54 + pose.breath * 0.8);
  ctx.lineTo(9, -45 + pose.breath * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rimCol;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-13, -64 + pose.breath * 0.8);
  ctx.quadraticCurveTo(0, -76 + pose.breath * 0.8, 12, -66 + pose.breath * 0.8);
  ctx.lineTo(14, -54 + pose.breath * 0.8);
  ctx.stroke();

  // Crimson Eyes / Saintess Burning Gaze Wisp
  if (sil) {
    drawEyeWisp(ctx, 7, -57 + pose.breath * 0.8, sil.eye, time, 22);
  } else if (!flash && !isAfterimage && (transformed || pose.isParry || pose.swingIntensity > 0.1)) {
    drawEyeWisp(ctx, 7, -57 + pose.breath * 0.8, transformed ? '#FDE68A' : '#FB7185', time, transformed ? 20 : 15);
  } else if (!flash && !isAfterimage) {
    ctx.fillStyle = '#FB7185';
    ctx.fillRect(6, -58 + pose.breath * 0.8, 4.5, 1.9);
  }

  // Off-hand Shield or Ritual Arm
  if (!isAfterimage && !sil && (pose.isShieldWall || shield > 0 || actionId === 'martyr_brace')) {
    ctx.save();
    ctx.translate(22, -24 + pose.breath * 0.5);
    ctx.fillStyle = 'rgba(244, 63, 94, 0.24)';
    ctx.strokeStyle = transformed ? '#FDE68A' : '#FB7185';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(13, -10);
    ctx.lineTo(10, 16);
    ctx.lineTo(0, 28);
    ctx.lineTo(-10, 16);
    ctx.lineTo(-11, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Liturgical cross etched on shield
    ctx.strokeStyle = goldCol;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(0, 16);
    ctx.moveTo(-7, -4);
    ctx.lineTo(7, -4);
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(7, -30 + pose.breath * 0.5);
    ctx.rotate(pose.offhandAngle);
    ctx.fillStyle = inkLight;
    ctx.beginPath();
    ctx.moveTo(-2, -4);
    ctx.lineTo(18, 2);
    ctx.lineTo(15, 9);
    ctx.lineTo(-3, 5);
    ctx.closePath();
    ctx.fill();
    if (!isAfterimage && !sil && pose.handProp === 'flame_orb') {
      const r = 6 + Math.sin(time * 20) * 1.5;
      ctx.fillStyle = 'rgba(244, 63, 94, 0.5)';
      ctx.beginPath();
      ctx.arc(22, 5, r + 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.arc(22, 5, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Main Weapon Arm: Heavy Gothic Cross-Head Iron Warhammer / Bloodforged Maul
  ctx.save();
  ctx.translate(8 + pose.weaponOffsetX, -29 + pose.weaponOffsetY + pose.breath * 0.5);
  ctx.rotate(pose.weaponAngle);
  ctx.scale(pose.weaponScale, pose.weaponScale);

  // Crimson Swing Motion-Blur Crescent Smear
  if (!isAfterimage && !sil && pose.swingIntensity > 0.06) {
    ctx.save();
    ctx.globalAlpha = alpha * Math.min(0.82, pose.swingIntensity * 0.65);
    ctx.strokeStyle = transformed ? '#FDE68A' : '#F43F5E';
    ctx.lineWidth = 13 * pose.swingIntensity;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 56, -1.65, -0.45);
    ctx.stroke();
    ctx.strokeStyle = '#FFF1F2';
    ctx.lineWidth = 4 * pose.swingIntensity;
    ctx.beginPath();
    ctx.arc(0, 0, 58, -1.5, -0.5);
    ctx.stroke();
    ctx.restore();
  }

  // Forearm
  ctx.fillStyle = inkMid;
  ctx.beginPath();
  ctx.moveTo(-8, -3);
  ctx.lineTo(6, -6);
  ctx.lineTo(8, 3);
  ctx.lineTo(-7, 5);
  ctx.closePath();
  ctx.fill();

  // Long Iron-Wrapped Warhammer Shaft (along -45 deg diagonal like sword)
  ctx.strokeStyle = sil ? sil.weapon : flash ? '#ffffff' : '#64748b';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(-12, 14);
  ctx.lineTo(48, -48);
  ctx.stroke();

  // Transformed Molten Crimson Glow around Hammer Head
  if (transformed && !isAfterimage && !sil) {
    ctx.fillStyle = 'rgba(244, 63, 94, 0.45)';
    ctx.beginPath();
    ctx.arc(46, -46, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  // Heavy Gothic Cross-Head Warhammer Block
  ctx.save();
  ctx.translate(45, -45);
  ctx.rotate(-Math.PI / 4);
  ctx.fillStyle = sil ? sil.weapon : flash ? '#ffffff' : transformed ? '#7F1D1D' : '#1E293B';
  ctx.strokeStyle = sil ? sil.rim : flash ? '#ffffff' : transformed ? '#FDE68A' : '#FDA4AF';
  ctx.lineWidth = 1.6;
  // Wide anvil hammer block
  ctx.beginPath();
  ctx.moveTo(-10, -15);
  ctx.lineTo(10, -15);
  ctx.lineTo(14, -6);
  ctx.lineTo(10, 15);
  ctx.lineTo(-10, 15);
  ctx.lineTo(-14, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Spiked gothic cross finial protruding from top
  ctx.fillStyle = sil ? sil.rim : accentCol;
  ctx.beginPath();
  ctx.moveTo(0, -25);
  ctx.lineTo(4, -14);
  ctx.lineTo(-4, -14);
  ctx.closePath();
  ctx.fill();
  // Crimson core sigil inlaid in hammer face
  if (!flash && !sil) {
    ctx.fillStyle = transformed ? '#FDE68A' : '#F43F5E';
    ctx.fillRect(-2, -9, 4, 18);
    ctx.fillRect(-7, -3, 14, 4);
  }
  ctx.restore();

  ctx.restore(); // end weapon arm

  // Staggered sparks above Nun head
  if (staggered && !flash && !isAfterimage && !sil) {
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 1.9;
    const pulse = Math.sin(time * 12) * 2.5;
    ctx.beginPath();
    ctx.moveTo(-14, -80 + pulse);
    ctx.lineTo(-7, -71 + pulse);
    ctx.moveTo(14, -80 - pulse);
    ctx.lineTo(7, -71 - pulse);
    ctx.stroke();
  }
  ctx.restore(); // end upper body rig
}

interface EnemyDrawArgs {
  ctx: CanvasRenderingContext2D;
  enemyId: EnemyId;
  isFinalBoss: boolean;
  phase: 1 | 2;
  alpha: number;
  isAfterimage: boolean;
  flash: boolean;
  pose: FighterPose;
  staggered: boolean;
  time: number;
  silhouetteOverride: SilhouetteOverride | null;
  isShadowCompanion?: boolean;
  airborne?: boolean;
  enraged?: boolean;
}

/**
 * Helper: draws a smoothly tapered curved horn silhouette (thick root -> razor-sharp tip)
 * with subtle moonlight highlight along the outer curve.
 */
function drawTaperedHorn(
  ctx: CanvasRenderingContext2D,
  rootX: number,
  rootY: number,
  side: -1 | 1,
  scale: number,
  fill: string,
  rim: string
): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(rootX, rootY + 5 * scale);
  ctx.bezierCurveTo(
    rootX + side * 26 * scale,
    rootY + 2 * scale,
    rootX + side * 34 * scale,
    rootY - 20 * scale,
    rootX + side * 14 * scale,
    rootY - 44 * scale
  );
  ctx.bezierCurveTo(
    rootX + side * 23 * scale,
    rootY - 22 * scale,
    rootX + side * 16 * scale,
    rootY - 6 * scale,
    rootX,
    rootY - 4 * scale
  );
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(rootX + side * 2 * scale, rootY + 3 * scale);
  ctx.bezierCurveTo(
    rootX + side * 25 * scale,
    rootY + 1 * scale,
    rootX + side * 33 * scale,
    rootY - 20 * scale,
    rootX + side * 14 * scale,
    rootY - 44 * scale
  );
  ctx.stroke();
}

/**
 * Articulated Northern Enemies (Unified Obsidian Silhouettes + Selective Moonlight Rim-Light):
 * Zero wireframe boxes — sculpted curved armor, tapered horns, layered gothic spiked pauldrons,
 * harmonic tattered war-cloaks, glowing eye wisps, and live animated weaponry.
 */
function drawArticulatedEnemy({
  ctx,
  enemyId,
  isFinalBoss,
  phase,
  alpha,
  isAfterimage,
  flash,
  pose,
  staggered,
  time,
  silhouetteOverride,
  isShadowCompanion = false,
  airborne = false,
  enraged = false,
}: EnemyDrawArgs): void {
  const sil = silhouetteOverride;
  const isValkyrie = enemyId === 'valkyrie_sentinel' || enemyId === 'fallen_valkyrie_echo';
  const isVoidCaster = enemyId === 'rime_necromancer' || enemyId === 'abyss_whisperer';
  const isBerserkerType =
    enemyId === 'snow_berserker' ||
    enemyId === 'dual_berserkers' ||
    enemyId === 'icebound_executioner';
  const accentHex = sil
    ? sil.eye
    : isFinalBoss && phase === 2
      ? '#E65C65'
      : isVoidCaster
        ? '#C4B5FD'
        : isValkyrie
          ? '#F8D46B'
          : enemyId === 'frostbite_alchemist'
            ? '#6CE0B3'
            : isBerserkerType
              ? '#F97352'
              : '#8ED8FF';
  const rimCol = sil
    ? sil.rim
    : flash
      ? '#ffffff'
      : isAfterimage
        ? accentHex
        : isFinalBoss && phase === 2
          ? 'rgba(252, 165, 165, 0.78)'
          : isVoidCaster
            ? 'rgba(196, 181, 253, 0.72)'
            : isValkyrie
              ? 'rgba(248, 212, 107, 0.78)'
              : enemyId === 'frostbite_alchemist'
                ? 'rgba(108, 224, 179, 0.7)'
                : 'rgba(182, 218, 248, 0.62)';
  const softRim = sil
    ? sil.rim
    : flash
      ? '#ffffff'
      : isAfterimage
        ? 'rgba(125, 211, 252, 0.4)'
        : isFinalBoss && phase === 2
          ? 'rgba(252, 165, 165, 0.42)'
          : isValkyrie
            ? 'rgba(248, 212, 107, 0.4)'
            : 'rgba(148, 188, 224, 0.34)';

  const inkDeep = sil ? sil.body : flash ? '#ffffff' : isAfterimage ? '#112238' : '#060910';
  const inkMid = sil
    ? sil.body
    : flash
      ? '#ffffff'
      : isAfterimage
        ? '#1f3e60'
        : isBerserkerType
          ? '#1a1216'
          : isVoidCaster
            ? '#150f27'
            : isValkyrie
              ? '#1e1c17'
              : '#111a28';
  const inkLight = sil
    ? sil.body
    : flash
      ? '#ffffff'
      : isAfterimage
        ? '#386896'
        : isBerserkerType
          ? '#2e2027'
          : isVoidCaster
            ? '#261c44'
            : isValkyrie
              ? '#363022'
              : '#213147';

  // Atmospheric radial moonlight/curse aura behind enemy
  if (!isAfterimage && !sil) {
    const auraR = isFinalBoss ? 108 : 80;
    const auraY = isFinalBoss ? -84 : -72;
    const auraGrad = ctx.createRadialGradient(0, auraY, 12, 0, auraY, auraR);
    auraGrad.addColorStop(
      0,
      isFinalBoss && phase === 2
        ? 'rgba(230, 82, 92, 0.36)'
        : isVoidCaster
          ? 'rgba(167, 139, 250, 0.30)'
          : isValkyrie
            ? 'rgba(248, 212, 107, 0.24)'
            : isBerserkerType
              ? 'rgba(249, 115, 82, 0.22)'
              : 'rgba(125, 211, 252, 0.16)'
    );
    auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(0, auraY, auraR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Quadruped Blizzard Hound & Shadow Wolf Companion — Articulated Multi-Joint Rig
  if (enemyId === 'blizzard_hound') {
    const isShadow = isShadowCompanion;
    const isKneel = pose.isKneeling;
    const leapLift = Math.min(0, pose.squatY); // negative = jumping up in air
    const crouchDrop = isKneel ? 16 : Math.max(0, pose.squatY) * 0.55;
    const bodyY = -34 + leapLift * 0.9 + crouchDrop + pose.breath * 0.55;
    const spinePitch = isKneel ? 0.16 : pose.torsoLean * 0.72;
    const stride = (pose.frontFootX - pose.backFootX) * 0.22;
    const airPawLift = leapLift < -6 ? Math.min(18, -leapLift * 0.55) : 0;

    const wolfDeep = sil
      ? sil.body
      : flash
        ? '#ffffff'
        : isShadow
          ? '#070812'
          : '#08101c';
    const wolfMid = sil
      ? sil.body
      : flash
        ? '#ffffff'
        : isShadow
          ? '#16132b'
          : '#16253a';
    const wolfLight = sil
      ? sil.body
      : flash
        ? '#ffffff'
        : isShadow
          ? '#29224a'
          : '#2b4462';
    const wolfRim = sil
      ? sil.rim
      : flash
        ? '#ffffff'
        : enraged
          ? '#fca5a5'
          : isShadow
            ? '#c4b5fd'
            : '#93e2ff';
    const wolfEye = sil
      ? sil.eye
      : enraged
        ? '#f87171'
        : isShadow
          ? '#e879f9'
          : '#7DD3FC';

    ctx.save();
    // Enraged Lone-Wolf Crimson Mist Aura
    if (enraged && !isAfterimage && !sil) {
      const rageGrad = ctx.createRadialGradient(4, bodyY, 8, 4, bodyY, 64);
      rageGrad.addColorStop(0, 'rgba(239, 68, 68, 0.34)');
      rageGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rageGrad;
      ctx.beginPath();
      ctx.arc(4, bodyY, 64, 0, Math.PI * 2);
      ctx.fill();
    }

    // Helper for articulated 2-joint wolf limb (hip/shoulder -> knee -> paw)
    const drawWolfLimb = (
      hipX: number,
      hipYPos: number,
      pawX: number,
      pawY: number,
      kneeBendX: number,
      thickness: number,
      fillCol: string,
      drawRim: boolean
    ) => {
      const kneeX = (hipX + pawX) * 0.5 + kneeBendX;
      const kneeY = (hipYPos + pawY) * 0.52;
      ctx.strokeStyle = fillCol;
      ctx.lineWidth = thickness;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(hipX, hipYPos);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(pawX, pawY);
      ctx.stroke();

      // Claws/paw pad
      ctx.fillStyle = fillCol;
      ctx.beginPath();
      ctx.ellipse(pawX + 3, pawY, thickness * 0.65, thickness * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();

      if (drawRim) {
        ctx.strokeStyle = wolfRim;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(hipX + 1, hipYPos);
        ctx.lineTo(kneeX + 2, kneeY);
        ctx.lineTo(pawX + 2, pawY);
        ctx.stroke();
      }
    };

    const pawGroundY = isKneel ? -2 : -2 - airPawLift;
    // Far-side limbs (deep shadow layer)
    const farHindPawX = -26 - stride * 0.65 - (leapLift < -8 ? 10 : 0);
    const farForePawX = 18 + stride * 0.65 + (leapLift < -8 ? 12 : 0);
    drawWolfLimb(-18, bodyY + 5, farHindPawX, pawGroundY, -7, 6.2, wolfDeep, false);
    drawWolfLimb(15, bodyY + 4, farForePawX, pawGroundY, 6, 5.8, wolfDeep, false);

    // Articulated Spine & Torso Rig (pivots around chest center)
    ctx.save();
    ctx.translate(0, bodyY);
    ctx.rotate(spinePitch);

    // Flowing bushy frost-wolf tail
    const tailWag = Math.sin(time * (6.8 + pose.windBoost * 2.2) + (isShadow ? 1.8 : 0)) * (6 + pose.windBoost * 2.5);
    ctx.fillStyle = wolfMid;
    ctx.beginPath();
    ctx.moveTo(-25, -2);
    ctx.quadraticCurveTo(-46, -18 + tailWag, -62, -6 + tailWag);
    ctx.quadraticCurveTo(-48, 8 + tailWag * 0.4, -24, 7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = wolfRim;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-27, -2);
    ctx.quadraticCurveTo(-46, -18 + tailWag, -62, -6 + tailWag);
    ctx.stroke();

    // Sculpted predator wolf torso (deep chest, tucked waist)
    const bodyGrad = ctx.createLinearGradient(-32, -14, 34, 14);
    bodyGrad.addColorStop(0, wolfDeep);
    bodyGrad.addColorStop(0.5, wolfMid);
    bodyGrad.addColorStop(1, wolfLight);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.quadraticCurveTo(-14, -13, 6, -14);
    ctx.quadraticCurveTo(22, -16, 30, -8);
    ctx.lineTo(31, 7);
    ctx.quadraticCurveTo(14, 14, -4, 9);
    ctx.quadraticCurveTo(-18, 12, -28, 7);
    ctx.closePath();
    ctx.fill();

    // Jagged crystalline frost spines along back ridge
    ctx.fillStyle = sil ? sil.rim : isShadow ? 'rgba(196, 181, 253, 0.55)' : 'rgba(147, 226, 255, 0.6)';
    ctx.strokeStyle = wolfRim;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-24, -4);
    ctx.lineTo(-18, -21);
    ctx.lineTo(-10, -10);
    ctx.lineTo(-1, -26);
    ctx.lineTo(9, -12);
    ctx.lineTo(18, -24);
    ctx.lineTo(24, -10);
    ctx.stroke();

    // Snarling Wolf Head + Hinged Lower Jaw (opens wide during bite/howl!)
    const jawOpen = isKneel
      ? 0.08
      : Math.min(0.65, pose.swingIntensity * 0.7 + (pose.styleTag === 'enemy_wolf_howl' ? 0.5 : 0.08));
    const headPitch = pose.styleTag === 'enemy_wolf_howl' ? -0.58 : isKneel ? 0.35 : -0.06;

    ctx.save();
    ctx.translate(25, -8);
    ctx.rotate(headPitch);
    // Shaggy neck ruff
    ctx.fillStyle = wolfLight;
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.lineTo(2, -16);
    ctx.lineTo(8, 8);
    ctx.lineTo(-8, 14);
    ctx.closePath();
    ctx.fill();

    // Upper skull & swept predator ears
    ctx.fillStyle = wolfLight;
    ctx.beginPath();
    ctx.moveTo(-4, -12);
    ctx.lineTo(1, -28); // back ear
    ctx.lineTo(8, -15);
    ctx.lineTo(13, -24); // front ear
    ctx.lineTo(16, -12);
    ctx.lineTo(31, -5); // snout tip
    ctx.lineTo(26, 1);
    ctx.lineTo(6, 1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = wolfRim;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Upper frost fangs
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(23, 0);
    ctx.lineTo(25, 6);
    ctx.lineTo(27, 0);
    ctx.moveTo(17, 0);
    ctx.lineTo(19, 4.5);
    ctx.lineTo(21, 0);
    ctx.fill();

    // Articulated Lower Jaw
    ctx.save();
    ctx.translate(8, 2);
    ctx.rotate(jawOpen);
    ctx.fillStyle = wolfMid;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(19, 1);
    ctx.lineTo(14, 7);
    ctx.lineTo(-2, 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = wolfRim;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    if (!flash && !isAfterimage) {
      drawEyeWisp(ctx, 13, -8, wolfEye, time, enraged ? 20 : 14);
    }
    ctx.restore(); // end wolf head

    // Dynamic frost-claw / fang bite arc smear on active pounce or lunge
    if (pose.swingIntensity > 0.12 && !isAfterimage) {
      ctx.save();
      ctx.globalAlpha = alpha * pose.swingIntensity * 0.72;
      ctx.strokeStyle = enraged ? '#f87171' : isShadow ? '#c4b5fd' : '#7DD3FC';
      ctx.lineWidth = 10 * pose.swingIntensity;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(28, -4, 42, -1.1, 0.9);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3 * pose.swingIntensity;
      ctx.beginPath();
      ctx.arc(32, -4, 45, -0.95, 0.75);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore(); // end wolf spine

    // Near-side limbs (moonlight rim-lit foreground legs)
    const nearHindPawX = -20 + stride * 0.8 - (leapLift < -8 ? 14 : 0);
    const nearForePawX = 24 - stride * 0.8 + (leapLift < -8 ? 16 : 0);
    drawWolfLimb(-14, bodyY + 6, nearHindPawX, pawGroundY + 1, -8, 6.8, wolfMid, true);
    drawWolfLimb(19, bodyY + 5, nearForePawX, pawGroundY + 1, 7, 6.4, wolfLight, true);

    // Staggered golden sparks above wolf head
    if (staggered && !flash && !isAfterimage && !sil) {
      const pulse = Math.sin(time * 12) * 3;
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(18, bodyY - 38 + pulse);
      ctx.lineTo(26, bodyY - 28 + pulse);
      ctx.moveTo(42, bodyY - 38 - pulse);
      ctx.lineTo(34, bodyY - 28 - pulse);
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  // Floating enemies collapse onto the frozen stone when poise-broken; airborne Valkyrie hovers high!
  const floatY =
    isValkyrie && airborne && !pose.isKneeling
      ? Math.sin(time * 4.5) * 6 - 38
      : (isVoidCaster || isValkyrie) && !pose.isKneeling
        ? Math.sin(time * 3.1) * 6 - 10
        : 0;
  ctx.translate(0, floatY);

  const hipY =
    (pose.isKneeling ? (isFinalBoss ? -28 : -25) : (isFinalBoss ? -56 : -50) + pose.squatY) +
    pose.breath * 0.3;

  // Enraged Berserker crimson battle-steam aura
  if (enraged && !isAfterimage && !sil) {
    const rGrad = ctx.createRadialGradient(0, hipY - 30, 10, 0, hipY - 30, 86);
    rGrad.addColorStop(0, 'rgba(239, 68, 68, 0.38)');
    rGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rGrad;
    ctx.beginPath();
    ctx.arc(0, hipY - 30, 86, 0, Math.PI * 2);
    ctx.fill();
  }

  // Abyss Whisperer orbiting void halo behind torso
  if (enemyId === 'abyss_whisperer' && !isAfterimage && !sil) {
    ctx.save();
    ctx.translate(0, hipY - 42);
    ctx.rotate(time * 1.4);
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Valkyrie Golden Wings behind cloak (expands dramatically when airborne!)
  if (isValkyrie) {
    const wingBeat = Math.sin(time * (airborne ? 7.2 : 3.6)) * (airborne ? 14 : 8);
    const wingSpread = airborne ? 1.38 : 1;
    const wy = hipY - 46 + pose.breath * 0.6;
    ctx.save();
    ctx.fillStyle = sil ? sil.body : airborne ? 'rgba(66, 50, 22, 0.92)' : 'rgba(42, 34, 22, 0.88)';
    ctx.strokeStyle = sil ? sil.rim : '#F8D46B';
    ctx.lineWidth = airborne ? 2 : 1.5;
    // Back wing
    ctx.beginPath();
    ctx.moveTo(-10, wy);
    ctx.quadraticCurveTo(
      -52 * wingSpread,
      wy - 48 * wingSpread + wingBeat,
      -74 * wingSpread,
      wy - 10 * wingSpread + wingBeat
    );
    ctx.lineTo(-46 * wingSpread, wy + 8 + wingBeat * 0.4);
    ctx.lineTo(-58 * wingSpread, wy + 22);
    ctx.lineTo(-14, wy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Expanded secondary forward golden pinion when airborne
    if (airborne) {
      ctx.beginPath();
      ctx.moveTo(8, wy - 4);
      ctx.quadraticCurveTo(42, wy - 56 - wingBeat * 0.6, 58, wy - 16 - wingBeat * 0.5);
      ctx.lineTo(32, wy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // 1. Live Harmonic Flowing War-Cloak / Spectral Shroud
  drawFlowingCloak(
    ctx,
    -10 + Math.sin(pose.torsoLean) * 30,
    hipY - (isFinalBoss ? 58 : 48) + pose.breath * 0.6,
    pose.isKneeling ? (isFinalBoss ? 76 : 60) : isFinalBoss ? 92 : 74,
    pose.isKneeling ? (isFinalBoss ? 68 : 54) : isFinalBoss ? 104 : 84,
    time,
    pose.windBoost,
    sil ? sil.body : isVoidCaster ? '#191230' : inkMid,
    inkDeep,
    softRim,
    isFinalBoss ? 5 : 4,
    1.7
  );

  // 2. Lower Body: Spectral Robe vs True One-Knee Stagger Kneel vs Organic Armored Legs
  if (isVoidCaster) {
    const robeGrad = ctx.createLinearGradient(0, hipY - 12, 0, -4);
    robeGrad.addColorStop(0, inkMid);
    robeGrad.addColorStop(1, sil ? sil.body : '#080511');
    ctx.fillStyle = robeGrad;
    ctx.beginPath();
    ctx.moveTo(-20, hipY - 10);
    ctx.lineTo(20, hipY - 10);
    for (let t = 0; t <= 4; t++) {
      const f = t / 4;
      const rx = 26 - f * 52 + Math.sin(time * 4.2 + t * 1.4) * 4.5;
      const ry = (t % 2 === 0 ? -5 : -20) + Math.cos(time * 3.6 + t) * 3.5;
      ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = softRim;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(20, hipY - 10);
    ctx.lineTo(26 + Math.sin(time * 4.2) * 4.5, -5);
    ctx.stroke();
  } else if (pose.isKneeling) {
    // TRUE GROUNDED ONE-KNEE STAGGER KNEEL (破防跪地)
    const legScale = isFinalBoss ? 1.12 : enemyId === 'snow_berserker' ? 1.08 : 0.96;
    const bx = pose.backFootX * legScale;
    const fx = pose.frontFootX * legScale;
    const kneeX = fx + 4;
    const kneeY = hipY + 3;

    // Back leg dropped flat onto stone deck (knee touches y = -2, shin & boot trailing back!)
    ctx.fillStyle = inkDeep;
    ctx.beginPath();
    ctx.moveTo(-14 * legScale, hipY);
    ctx.lineTo(0, hipY + 4);
    ctx.lineTo(-4, -2); // knee planted on stone
    ctx.lineTo(bx, -1); // trailing boot flat on deck
    ctx.lineTo(bx - 8, -9);
    ctx.lineTo(-16, -9);
    ctx.closePath();
    ctx.fill();

    // Front leg bent at crisp 90-degree kneeling brace
    const legGrad = ctx.createLinearGradient(0, hipY, kneeX + 10, 0);
    legGrad.addColorStop(0, inkLight);
    legGrad.addColorStop(0.55, inkMid);
    legGrad.addColorStop(1, inkDeep);
    ctx.fillStyle = legGrad;
    ctx.beginPath();
    ctx.moveTo(-2, hipY - 3);
    ctx.lineTo(kneeX + 6, kneeY - 2);
    ctx.lineTo(fx + 6, -2);
    ctx.lineTo(fx + 16, -1);
    ctx.lineTo(fx - 7, -1);
    ctx.lineTo(kneeX - 8, kneeY + 8);
    ctx.lineTo(-4, hipY + 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = softRim;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-1, hipY - 3);
    ctx.lineTo(kneeX + 6, kneeY - 2);
    ctx.lineTo(fx + 6, -2);
    ctx.stroke();
  } else {
    const legScale = isFinalBoss ? 1.12 : enemyId === 'snow_berserker' ? 1.08 : 0.96;
    const bx = pose.backFootX * legScale;
    const fx = pose.frontFootX * legScale;
    const bkx = bx * 0.56 - 2;
    const fkx = fx * 0.62 + 6;
    const ky = hipY * 0.5;

    // Back leg (deep shadow silhouette — blends naturally with torso)
    ctx.fillStyle = inkDeep;
    ctx.beginPath();
    ctx.moveTo(-14 * legScale, hipY);
    ctx.lineTo(-1, hipY + 2);
    ctx.quadraticCurveTo(bkx + 7, ky, bx + 6, -2);
    ctx.lineTo(bx - 10, -1);
    ctx.quadraticCurveTo(bkx - 8, ky, -14 * legScale, hipY);
    ctx.closePath();
    ctx.fill();

    // Front leg (sculpted curved greave, directional leading-edge rim ONLY)
    const legGrad = ctx.createLinearGradient(0, hipY, fx + 12, 0);
    legGrad.addColorStop(0, inkLight);
    legGrad.addColorStop(0.55, inkMid);
    legGrad.addColorStop(1, inkDeep);
    ctx.fillStyle = legGrad;
    ctx.beginPath();
    ctx.moveTo(-1, hipY);
    ctx.lineTo(15 * legScale, hipY + 2);
    ctx.quadraticCurveTo(fkx + 8, ky, fx + 6, -2);
    ctx.lineTo(fx + 15, -1);
    ctx.lineTo(fx - 7, -1);
    ctx.quadraticCurveTo(fkx - 7, ky + 2, -2, hipY + 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = softRim;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(15 * legScale, hipY + 2);
    ctx.quadraticCurveTo(fkx + 8, ky, fx + 6, -2);
    ctx.stroke();

    // Tattered war-tabard swaying smoothly between legs
    if (isFinalBoss || enemyId === 'snow_berserker' || enemyId === 'winter_lancer') {
      const sway = Math.sin(time * 4.8) * 4.5 * pose.windBoost;
      ctx.fillStyle = inkDeep;
      ctx.beginPath();
      ctx.moveTo(-12, hipY - 2);
      ctx.lineTo(12, hipY - 2);
      ctx.lineTo(14 - sway * 0.4, hipY + 30);
      ctx.lineTo(4 - sway * 0.5, hipY + 21);
      ctx.lineTo(-1 - sway * 0.7, hipY + 37);
      ctx.lineTo(-9 - sway * 0.5, hipY + 25);
      ctx.lineTo(-15 - sway * 0.3, hipY + 31);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 3. Upper Body Hierarchical Rig (pivots from hip!)
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(pose.torsoLean);

  // Sculpted organic V-taper armored torso (no box outline!)
  const torsoW = isFinalBoss ? 27 : enemyId === 'snow_berserker' ? 26 : 20;
  const torsoH = isFinalBoss ? 58 : 50;
  const torsoGrad = ctx.createLinearGradient(-torsoW, -torsoH, torsoW, 0);
  torsoGrad.addColorStop(0, inkDeep);
  torsoGrad.addColorStop(0.55, inkMid);
  torsoGrad.addColorStop(1, inkLight);
  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.moveTo(-torsoW, -torsoH + pose.breath * 0.5);
  ctx.quadraticCurveTo(0, -torsoH - 5 + pose.breath * 0.5, torsoW - 2, -torsoH + pose.breath * 0.5);
  ctx.quadraticCurveTo(torsoW * 0.9, -torsoH * 0.4, torsoW * 0.65, 3);
  ctx.lineTo(-torsoW * 0.68, 3);
  ctx.quadraticCurveTo(-torsoW * 0.9, -torsoH * 0.4, -torsoW, -torsoH + pose.breath * 0.5);
  ctx.closePath();
  ctx.fill();

  // Subtle leading-chest rim highlight only
  ctx.strokeStyle = softRim;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(torsoW - 2, -torsoH + pose.breath * 0.5);
  ctx.quadraticCurveTo(torsoW * 0.9, -torsoH * 0.4, torsoW * 0.65, 3);
  ctx.stroke();

  // Subtle dark-bronze crossed chest straps & small glowing rune clasps on Champion & Berserker
  if (isFinalBoss || enemyId === 'snow_berserker') {
    ctx.strokeStyle = 'rgba(118, 148, 178, 0.36)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-torsoW * 0.62, -torsoH + 10 + pose.breath * 0.5);
    ctx.lineTo(torsoW * 0.5, -9);
    ctx.moveTo(torsoW * 0.6, -torsoH + 10 + pose.breath * 0.5);
    ctx.lineTo(-torsoW * 0.5, -9);
    ctx.stroke();
    ctx.fillStyle = isFinalBoss && phase === 2 ? '#F8D46B' : 'rgba(186, 224, 250, 0.72)';
    ctx.beginPath();
    ctx.arc(-torsoW * 0.52, -torsoH + 14 + pose.breath * 0.5, 3.2, 0, Math.PI * 2);
    ctx.arc(torsoW * 0.48, -torsoH + 14 + pose.breath * 0.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shaggy Wolf-Fur Mantle + Swept Gothic Spiked Shoulder Plates (NO oval wireframe eggs!)
  if (isFinalBoss || enemyId === 'snow_berserker') {
    // Organic wolf-fur collar ruff (top edge rim-lit only)
    ctx.fillStyle = sil
      ? sil.body
      : flash
        ? '#ffffff'
        : enemyId === 'snow_berserker'
          ? '#25191e'
          : '#1b2838';
    ctx.beginPath();
    ctx.moveTo(-36, -torsoH + 8 + pose.breath * 0.6);
    ctx.lineTo(-28, -torsoH - 12 + pose.breath * 0.6);
    ctx.lineTo(-17, -torsoH - 5 + pose.breath * 0.6);
    ctx.lineTo(-6, -torsoH - 16 + pose.breath * 0.6);
    ctx.lineTo(5, -torsoH - 7 + pose.breath * 0.6);
    ctx.lineTo(16, -torsoH - 14 + pose.breath * 0.6);
    ctx.lineTo(25, -torsoH - 4 + pose.breath * 0.6);
    ctx.lineTo(34, -torsoH + 10 + pose.breath * 0.6);
    ctx.lineTo(22, -torsoH + 22 + pose.breath * 0.6);
    ctx.lineTo(-24, -torsoH + 22 + pose.breath * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = softRim;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-36, -torsoH + 8 + pose.breath * 0.6);
    ctx.lineTo(-28, -torsoH - 12 + pose.breath * 0.6);
    ctx.lineTo(-17, -torsoH - 5 + pose.breath * 0.6);
    ctx.lineTo(-6, -torsoH - 16 + pose.breath * 0.6);
    ctx.lineTo(5, -torsoH - 7 + pose.breath * 0.6);
    ctx.lineTo(16, -torsoH - 14 + pose.breath * 0.6);
    ctx.lineTo(25, -torsoH - 4 + pose.breath * 0.6);
    ctx.lineTo(34, -torsoH + 10 + pose.breath * 0.6);
    ctx.stroke();

    // Swept Gothic Layered Shoulder Pauldrons (sculpted curved blades, not ellipses!)
    const py = -torsoH + 6 + pose.breath * 0.6;
    ctx.fillStyle = inkMid;
    // Back shoulder blade
    ctx.beginPath();
    ctx.moveTo(-14, py);
    ctx.quadraticCurveTo(-34, py - 4, -40, py + 14);
    ctx.lineTo(-28, py + 22);
    ctx.lineTo(-14, py + 16);
    ctx.closePath();
    ctx.fill();
    // Front shoulder blade (moonlight-lit upper arc only)
    ctx.fillStyle = inkLight;
    ctx.beginPath();
    ctx.moveTo(10, py + 1);
    ctx.quadraticCurveTo(32, py - 2, 38, py + 16);
    ctx.lineTo(24, py + 24);
    ctx.lineTo(10, py + 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(10, py + 1);
    ctx.quadraticCurveTo(32, py - 2, 38, py + 16);
    ctx.stroke();
  } else {
    // Sleek Gothic Mantle for Lancer / Archer / Necromancer
    ctx.fillStyle = inkLight;
    ctx.beginPath();
    ctx.moveTo(-26, -torsoH + 8 + pose.breath * 0.6);
    ctx.quadraticCurveTo(0, -torsoH - 10 + pose.breath * 0.6, 25, -torsoH + 10 + pose.breath * 0.6);
    ctx.lineTo(17, -torsoH + 22 + pose.breath * 0.6);
    ctx.lineTo(-19, -torsoH + 22 + pose.breath * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-26, -torsoH + 8 + pose.breath * 0.6);
    ctx.quadraticCurveTo(0, -torsoH - 10 + pose.breath * 0.6, 25, -torsoH + 10 + pose.breath * 0.6);
    ctx.stroke();
  }

  // 4. Distinct Sculpted Head / Helmet Silhouette + Tapered Curved Horns + Live Eye Wisp
  const headBaseY = -torsoH - 2 + pose.breath * 0.8;
  if (enemyId === 'frost_archer') {
    // Quiver arrows angled behind hood
    ctx.strokeStyle = 'rgba(148, 196, 232, 0.55)';
    ctx.lineWidth = 1.4;
    for (let q = 0; q < 3; q++) {
      ctx.beginPath();
      ctx.moveTo(-11 - q * 3, headBaseY + 12);
      ctx.lineTo(-23 - q * 4, headBaseY - 14 + q * 3);
      ctx.stroke();
    }
    ctx.fillStyle = inkDeep;
    ctx.beginPath();
    ctx.moveTo(-14, headBaseY + 2);
    ctx.lineTo(-23, headBaseY - 22);
    ctx.quadraticCurveTo(-6, headBaseY - 36, 4, headBaseY - 33);
    ctx.lineTo(16, headBaseY - 17);
    ctx.lineTo(10, headBaseY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-23, headBaseY - 22);
    ctx.quadraticCurveTo(-6, headBaseY - 36, 4, headBaseY - 33);
    ctx.lineTo(16, headBaseY - 17);
    ctx.stroke();
    if (!flash && !isAfterimage) {
      drawEyeWisp(ctx, 7, headBaseY - 14, accentHex, time, 14);
    }
  } else if (enemyId === 'rime_necromancer') {
    ctx.fillStyle = inkDeep;
    ctx.beginPath();
    ctx.moveTo(-12, headBaseY + 2);
    ctx.lineTo(-17, headBaseY - 28);
    ctx.lineTo(-7, headBaseY - 45);
    ctx.lineTo(0, headBaseY - 30);
    ctx.lineTo(8, headBaseY - 45);
    ctx.lineTo(16, headBaseY - 24);
    ctx.lineTo(12, headBaseY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-17, headBaseY - 28);
    ctx.lineTo(-7, headBaseY - 45);
    ctx.lineTo(0, headBaseY - 30);
    ctx.lineTo(8, headBaseY - 45);
    ctx.lineTo(16, headBaseY - 24);
    ctx.stroke();
    if (!flash && !isAfterimage) {
      drawEyeWisp(ctx, 7, headBaseY - 16, accentHex, time, 18);
    }
  } else {
    // Tapered Curved Iron Horns (behind & flanking helm — thick base to razor point!)
    if (isFinalBoss || enemyId === 'snow_berserker') {
      const hornFill = sil
        ? sil.body
        : flash
          ? '#ffffff'
          : isFinalBoss && phase === 2
            ? '#361a20'
            : '#1b2838';
      const hornRim = sil
        ? sil.rim
        : flash
          ? '#ffffff'
          : isFinalBoss && phase === 2
            ? '#fca5a5'
            : '#d8ecfc';
      const hScale = isFinalBoss ? 1.06 : 0.78;
      drawTaperedHorn(ctx, -11, headBaseY - 20, -1, hScale, hornFill, hornRim);
      drawTaperedHorn(ctx, 11, headBaseY - 20, 1, hScale, hornFill, hornRim);
    }

    // Sculpted Northern Greathelm / Sallet (top-front rim-lit only)
    const hGrad = ctx.createLinearGradient(-14, headBaseY - 36, 14, headBaseY);
    hGrad.addColorStop(0, inkLight);
    hGrad.addColorStop(1, inkDeep);
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.moveTo(-13, headBaseY);
    ctx.quadraticCurveTo(-16, headBaseY - 22, 0, headBaseY - 37);
    ctx.quadraticCurveTo(16, headBaseY - 22, 13, headBaseY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(-12, headBaseY - 18);
    ctx.quadraticCurveTo(-10, headBaseY - 30, 0, headBaseY - 37);
    ctx.quadraticCurveTo(15, headBaseY - 24, 13, headBaseY - 4);
    ctx.stroke();

    // Dark recessed T-visor slit
    ctx.fillStyle = sil ? '#05070c' : '#030508';
    ctx.fillRect(-1, headBaseY - 19, 13, 3.8);
    ctx.fillRect(5, headBaseY - 19, 3.2, 15);

    if (sil) {
      drawEyeWisp(ctx, 8, headBaseY - 17, sil.eye, time, 22);
    } else if (!flash && !isAfterimage) {
      drawEyeWisp(ctx, 8, headBaseY - 17, accentHex, time, isFinalBoss && phase === 2 ? 22 : 14);
    }
  }

  // Boss Phase 2 Burning Golden Valhalla Fracture Cracks + Rising Embers
  if (isFinalBoss && phase === 2 && !flash && !isAfterimage) {
    ctx.strokeStyle = '#F8D46B';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-14, -torsoH + 14 + pose.breath * 0.5);
    ctx.lineTo(-4, -torsoH + 26 + pose.breath * 0.5);
    ctx.lineTo(-10, -torsoH + 40 + pose.breath * 0.5);
    ctx.moveTo(12, -torsoH + 18 + pose.breath * 0.5);
    ctx.lineTo(4, -torsoH + 34 + pose.breath * 0.5);
    ctx.stroke();

    for (let k = 0; k < 4; k++) {
      const pT = (time * 1.5 + k * 0.25) % 1;
      const ex = -24 + k * 16 + Math.sin(time * 4 + k * 2) * 5;
      const ey = -torsoH + 10 - pT * 74;
      ctx.fillStyle = k % 2 === 0 ? '#F8D46B' : '#F87171';
      ctx.globalAlpha = alpha * (1 - pT) * 0.85;
      ctx.fillRect(ex, ey, 3, 3);
    }
    ctx.globalAlpha = alpha;
  }

  // 5. Articulated Signature Weaponry + Live Motion Smear
  ctx.save();
  if (pose.isKneeling) {
    // Ground-plane clip at frozen stone deck (y <= 1) so no planted spear/greatsword ever pierces into the tile strip!
    ctx.rotate(-pose.torsoLean);
    ctx.translate(0, -hipY);
    ctx.beginPath();
    ctx.rect(-260, -320, 520, 321);
    ctx.clip();
    // Position each enemy's weapon in an authentic grounded kneeling prop stance
    if (enemyId === 'winter_lancer') {
      // Halberdier leans on upright spear shaft planted firmly on frozen deck
      ctx.translate(18, -42);
      ctx.rotate(-0.14);
    } else if (enemyId === 'rime_necromancer') {
      // Necromancer leans forward on vertical staff jammed into the ice
      ctx.translate(18, -46);
      ctx.rotate(0.08);
    } else if (enemyId === 'frost_archer') {
      // Bow droops low toward the deck
      ctx.translate(18, -34);
      ctx.rotate(0.55);
    } else if (enemyId === 'snow_berserker') {
      // Heavy war-axe haft planted on the deck, head drooping forward
      ctx.translate(20, -46);
      ctx.rotate(0.18);
    } else {
      // Northern Chosen Champion: colossal frost greatsword stabbed point-down into the ice to prop himself up!
      ctx.translate(26, -64);
      ctx.rotate(2.26);
    }
  } else {
    ctx.translate(16 + pose.spearThrustAmt * 28, -torsoH + 26 + pose.breath * 0.6);
    ctx.rotate(pose.weaponAngle);
  }

  // Dynamic motion-blur crescent smear on heavy enemy swings
  if (pose.swingIntensity > 0.08 && !isAfterimage && enemyId !== 'frost_archer') {
    ctx.save();
    ctx.globalAlpha = alpha * pose.swingIntensity * 0.5;
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = (isFinalBoss ? 26 : 18) * pose.swingIntensity;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, isFinalBoss ? 102 : 76, -1.65, -0.45);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4.5 * pose.swingIntensity;
    ctx.beginPath();
    ctx.arc(0, 0, isFinalBoss ? 108 : 80, -1.45, -0.52);
    ctx.stroke();
    ctx.restore();
  }

  if (enemyId === 'winter_lancer' || enemyId === 'frost_shieldbearer') {
    // Sleek Gothic Iron Kite Shield or Massive Tower Shield
    const isTower = enemyId === 'frost_shieldbearer';
    ctx.save();
    ctx.translate(pose.isKneeling ? -14 : pose.isParry ? 12 : -2, pose.isKneeling ? 10 : pose.isParry ? -8 : 2);
    const shGrad = ctx.createLinearGradient(-22, -26, 12, 34);
    shGrad.addColorStop(0, inkLight);
    shGrad.addColorStop(1, inkDeep);
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    if (isTower) {
      ctx.moveTo(-14, -36);
      ctx.lineTo(14, -32);
      ctx.lineTo(14, 34);
      ctx.lineTo(0, 42);
      ctx.lineTo(-16, 32);
    } else {
      ctx.moveTo(-10, -23);
      ctx.quadraticCurveTo(6, -16, 4, 16);
      ctx.lineTo(-10, 30);
      ctx.lineTo(-22, 16);
      ctx.quadraticCurveTo(-24, -14, -10, -23);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = isTower ? 2.1 : 1.4;
    ctx.stroke();
    ctx.restore();

    // Long Jagged Frost Halberd Spear
    ctx.save();
    ctx.rotate(pose.isKneeling ? -0.42 : pose.isSpearThrust ? 1.15 : 0.35);
    ctx.strokeStyle = sil ? sil.weapon : '#7c96b2';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(-34, 42);
    ctx.lineTo(54, -92);
    ctx.stroke();
    ctx.fillStyle = sil ? sil.weapon : flash ? '#ffffff' : '#1b2e45';
    ctx.strokeStyle = sil ? sil.rim : '#a4e3ff';
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.moveTo(48, -86);
    ctx.lineTo(74, -118);
    ctx.lineTo(54, -74);
    ctx.lineTo(40, -90);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (enemyId === 'frost_archer') {
    const pull = pose.bowDrawAmt * 20;
    ctx.strokeStyle = sil ? sil.weapon : '#a8d5f7';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(6, -6, 44, -1.18, 1.18);
    ctx.stroke();
    ctx.strokeStyle = sil ? sil.rim : '#e0f2fe';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(23, -46);
    ctx.lineTo(23 - pull, -6);
    ctx.lineTo(23, 34);
    ctx.stroke();
    ctx.strokeStyle = sil ? sil.weapon : '#7DD3FC';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(22 - pull, -6);
    ctx.lineTo(66 - pull * 0.45, -6);
    ctx.stroke();
    ctx.fillStyle = sil ? sil.rim : '#e0f2fe';
    ctx.beginPath();
    ctx.moveTo(74 - pull * 0.45, -6);
    ctx.lineTo(62 - pull * 0.45, -11);
    ctx.lineTo(62 - pull * 0.45, -1);
    ctx.closePath();
    ctx.fill();
  } else if (enemyId === 'frostbite_alchemist') {
    // Glowing alchemical flask held aloft with rising emerald vapor bubbles
    ctx.fillStyle = sil ? sil.weapon : '#10b981';
    ctx.strokeStyle = sil ? sil.rim : '#a7f3d0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(20, -14, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ecfdf5';
    ctx.fillRect(16, -32, 8, 8);
    if (!sil && !isAfterimage) {
      for (let b = 0; b < 3; b++) {
        const bt = (time * 1.9 + b * 0.33) % 1;
        ctx.fillStyle = 'rgba(110, 231, 183, 0.72)';
        ctx.beginPath();
        ctx.arc(20 + Math.sin(time * 5 + b * 2) * 5, -34 - bt * 22, 2.5 * (1 - bt * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (enemyId === 'rime_necromancer' || enemyId === 'abyss_whisperer') {
    ctx.strokeStyle = sil ? sil.weapon : '#8574b0';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-6, 48);
    ctx.lineTo(14, -88);
    ctx.stroke();
    ctx.strokeStyle = sil ? sil.rim : '#d8b4fe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(14, -95, 17, 0.35, Math.PI * 1.72);
    ctx.stroke();
    const bob = Math.sin(time * 5.2) * 3;
    ctx.fillStyle = sil ? sil.eye : enemyId === 'abyss_whisperer' ? '#c084fc' : '#ede9fe';
    ctx.beginPath();
    ctx.moveTo(14, -110 + bob);
    ctx.lineTo(24, -95 + bob);
    ctx.lineTo(14, -79 + bob);
    ctx.lineTo(4, -95 + bob);
    ctx.closePath();
    ctx.fill();
  } else if (isValkyrie) {
    // Golden-frost Valkyrie Spear-Halberd
    ctx.strokeStyle = sil ? sil.weapon : '#D4AF6A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-28, 42);
    ctx.lineTo(64, -104);
    ctx.stroke();
    ctx.fillStyle = sil ? sil.weapon : '#2e2618';
    ctx.strokeStyle = sil ? sil.rim : '#F8D46B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(54, -92);
    ctx.lineTo(82, -126);
    ctx.lineTo(64, -76);
    ctx.lineTo(44, -94);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (enemyId === 'icebound_executioner') {
    // Massive Notched Ice Guillotine Cleaver
    ctx.strokeStyle = sil ? sil.weapon : '#64748b';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-14, 46);
    ctx.lineTo(12, -102);
    ctx.stroke();
    ctx.fillStyle = sil ? sil.weapon : flash ? '#ffffff' : '#1e293b';
    ctx.strokeStyle = sil ? sil.rim : '#F87171';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(10, -100);
    ctx.lineTo(54, -92);
    ctx.lineTo(48, -32);
    ctx.lineTo(8, -46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Dangling frost-iron chain links swinging from cleaver pommel
    if (!sil && !isAfterimage) {
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.2;
      const sway = Math.sin(time * 4.2) * 5;
      for (let lk = 0; lk < 4; lk++) {
        ctx.beginPath();
        ctx.ellipse(-14 + sway * (lk * 0.25), 50 + lk * 9, 4.2, 5.5, 0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  } else if (enemyId === 'snow_berserker' || enemyId === 'dual_berserkers') {
    ctx.strokeStyle = sil ? sil.weapon : '#68798d';
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(-14, 48);
    ctx.lineTo(16, -98);
    ctx.stroke();
    ctx.fillStyle = sil ? sil.weapon : flash ? '#ffffff' : '#2a1c22';
    ctx.strokeStyle = sil ? sil.rim : '#F97352';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(14, -94);
    ctx.quadraticCurveTo(60, -88, 50, -38);
    ctx.quadraticCurveTo(32, -48, 12, -56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (enemyId === 'dual_berserkers') {
      // Second savage war-axe crossed behind!
      ctx.save();
      ctx.rotate(-0.65);
      ctx.strokeStyle = sil ? sil.weapon : '#68798d';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-10, 32);
      ctx.lineTo(12, -78);
      ctx.stroke();
      ctx.fillStyle = sil ? sil.weapon : '#2a1c22';
      ctx.strokeStyle = sil ? sil.rim : '#FBBF24';
      ctx.beginPath();
      ctx.moveTo(10, -76);
      ctx.quadraticCurveTo(46, -70, 38, -32);
      ctx.lineTo(8, -46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // NORTHERN CHOSEN CHAMPION: Colossal Jagged Crystalline Frost Greatsword
    ctx.strokeStyle = sil ? sil.weapon : '#7a91ac';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-18, 32);
    ctx.lineTo(8, -8);
    ctx.stroke();

    ctx.fillStyle = sil ? sil.body : '#1e2c3e';
    ctx.strokeStyle = sil ? sil.rim : phase === 2 ? '#F8D46B' : '#d2ebfc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-9, -25);
    ctx.lineTo(15, -10);
    ctx.lineTo(27, 9);
    ctx.lineTo(6, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const swordEdge = sil ? sil.rim : flash ? '#ffffff' : phase === 2 ? '#fca5a5' : '#a4e3ff';
    const gsGrad = ctx.createLinearGradient(8, -12, 86, -126);
    gsGrad.addColorStop(0, sil ? sil.weapon : flash ? '#ffffff' : phase === 2 ? '#29151d' : '#18283a');
    gsGrad.addColorStop(1, sil ? sil.weapon : flash ? '#ffffff' : phase === 2 ? '#4d222c' : '#32516e');
    ctx.fillStyle = gsGrad;
    ctx.beginPath();
    ctx.moveTo(6, -12);
    ctx.lineTo(28, -44);
    ctx.lineTo(24, -48);
    ctx.lineTo(44, -68);
    ctx.lineTo(40, -74);
    ctx.lineTo(66, -100);
    ctx.lineTo(86, -128);
    ctx.lineTo(75, -95);
    ctx.lineTo(63, -78);
    ctx.lineTo(67, -72);
    ctx.lineTo(45, -46);
    ctx.lineTo(49, -40);
    ctx.lineTo(18, -4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = swordEdge;
    ctx.lineWidth = 2.1;
    ctx.stroke();

    ctx.strokeStyle = sil ? sil.body : phase === 2 ? '#F8D46B' : '#e0f2fe';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(16, -16);
    ctx.lineTo(76, -112);
    ctx.stroke();
  }
  ctx.restore(); // end weapon arm

  // Staggered golden poise-break sparks + vulnerable riposte chest cross-glint
  if (staggered && !flash && !isAfterimage && !sil) {
    const pulse = Math.sin(time * 12) * 3;
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-16, headBaseY - 46 + pulse);
    ctx.lineTo(-8, headBaseY - 36 + pulse);
    ctx.moveTo(16, headBaseY - 46 - pulse);
    ctx.lineTo(8, headBaseY - 36 - pulse);
    ctx.stroke();

    // Trembling golden Riposte vulnerability cross-glint on slumped torso
    const cx = 6;
    const cy = -torsoH * 0.48;
    const gl = 0.75 + Math.sin(time * 15) * 0.25;
    ctx.fillStyle = '#FEF08A';
    ctx.globalAlpha = alpha * 0.85 * gl;
    ctx.beginPath();
    ctx.moveTo(cx - 15 * gl, cy);
    ctx.lineTo(cx, cy - 3.5);
    ctx.lineTo(cx + 15 * gl, cy);
    ctx.lineTo(cx, cy + 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 15 * gl);
    ctx.lineTo(cx + 3.5, cy);
    ctx.lineTo(cx, cy + 15 * gl);
    ctx.lineTo(cx - 3.5, cy);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = alpha;
  }

  ctx.restore(); // end upper body rig
}
