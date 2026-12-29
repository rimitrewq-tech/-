import type { BeatResolution } from './types';

export type KeyMomentKind =
  | 'phase2'
  | 'riposte'
  | 'stagger'
  | 'parry'
  | 'wall_slam'
  | 'mine_burst'
  | 'heavy_clash';

export type ImpactFrameStyle = 'bw_invert' | 'crimson_gold';

export interface CinematicCutIn {
  kind: KeyMomentKind;
  title: string;
  subtitle: string;
  accentColor: string;
  secondaryColor: string;
  focusActor: 'player' | 'boss' | 'center';
  impactFramesSec: number;
  zoomScale: number;
  durationMs: number;
  impactStyle: ImpactFrameStyle;
  fullScreenSlash: boolean;
  slashAngle: number; // radians for the edge-to-edge screen cut
  crossSlash?: boolean; // second intersecting cut (e.g., parry clash or fatal execution)
}

/**
 * Pure detector for Souls-like key-moment cinematic closeups on a resolved beat.
 * Triggers crisp B&W-invert or Crimson-Gold silhouette impact frames + micro-zoom + full-screen slash
 * on Parry, Poise-Break Stagger, Fatal Riposte / Kill, and Heavy Greatslash Crits.
 */
export function detectKeyMomentForBeat(
  beat: BeatResolution,
  isPhase2Transition = false
): CinematicCutIn | null {
  const events = beat.events;

  if (isPhase2Transition || events.some((e) => e.kind === 'phase_change')) {
    return {
      kind: 'phase2',
      title: '英灵殿崩塌',
      subtitle: '神选冠军诅咒失控 · 二阶段觉醒',
      accentColor: '#E65C65',
      secondaryColor: '#F8D46B',
      focusActor: 'boss',
      impactFramesSec: 0.12,
      zoomScale: 1.2,
      durationMs: 920,
      impactStyle: 'crimson_gold',
      fullScreenSlash: true,
      slashAngle: -0.22,
      crossSlash: true,
    };
  }

  // Fatal Riposte execution, lethal finishing blow, or Heavy Greatslash / Crit burst
  const bossHitEvents = events.filter((e) => e.kind === 'hit' && e.target === 'boss');
  const totalBossDmg = bossHitEvents.reduce((sum, e) => sum + (e.amount ?? 0), 0);
  const playerDefId = beat.playerAction?.kind === 'card' ? beat.playerAction.defId : undefined;
  const isKill = beat.after.boss.hp <= 0 && beat.before.boss.hp > 0;
  const isFatalRiposte = !beat.playerCancelled && playerDefId === 'fatal_riposte' && bossHitEvents.length > 0;
  const isHeavyGreatslashCrit =
    !beat.playerCancelled &&
    bossHitEvents.length > 0 &&
    ((playerDefId === 'arcane_greatslash' && totalBossDmg >= 12) ||
      (playerDefId === 'poise_earthshatter' && totalBossDmg >= 10) ||
      (playerDefId === 'starfall_thrust' && totalBossDmg >= 12) ||
      totalBossDmg >= 16);

  if (isKill || isFatalRiposte || isHeavyGreatslashCrit) {
    const isExec = isKill || isFatalRiposte;
    return {
      kind: 'riposte',
      title: isKill ? '终结一击' : isFatalRiposte ? '绝命处决' : '重斩暴击',
      subtitle: isKill
        ? `斩落强敌 · 造成 ${totalBossDmg} 伤`
        : isFatalRiposte
          ? `贯穿破防要害 · 造成 ${totalBossDmg} 伤`
          : `魔剑暴击重创 · 造成 ${totalBossDmg} 伤`,
      accentColor: isExec ? '#EF4444' : '#F8D46B',
      secondaryColor: '#F8D46B',
      focusActor: 'boss',
      impactFramesSec: isExec ? 0.115 : 0.1,
      zoomScale: isExec ? 1.22 : 1.18,
      durationMs: 820,
      impactStyle: isExec ? 'crimson_gold' : 'bw_invert',
      fullScreenSlash: true,
      slashAngle: isExec ? -0.26 : -0.18,
      crossSlash: isExec,
    };
  }

  // Boss poise broken! (破防跪地瞬间)
  const bossStagger = events.find((e) => e.kind === 'stagger' && e.target === 'boss');
  if (bossStagger) {
    return {
      kind: 'stagger',
      title: '韧性崩溃',
      subtitle: '破防跪地 · 本回合受创 ×1.5',
      accentColor: '#F8D46B',
      secondaryColor: '#EF4444',
      focusActor: 'boss',
      impactFramesSec: 0.11,
      zoomScale: 1.18,
      durationMs: 780,
      impactStyle: 'crimson_gold',
      fullScreenSlash: true,
      slashAngle: -0.32,
      crossSlash: false,
    };
  }

  // Perfect Parry (弹反成功瞬间 — 黑底白影 + 横贯全屏交叉锋芒)
  const parryEv = events.find((e) => e.kind === 'parry');
  if (parryEv) {
    return {
      kind: 'parry',
      title: '完美弹反',
      subtitle: '锋刃交鸣 · 反震削韧 3 点',
      accentColor: '#F8D46B',
      secondaryColor: '#FFFFFF',
      focusActor: 'center',
      impactFramesSec: 0.105,
      zoomScale: 1.17,
      durationMs: 740,
      impactStyle: 'bw_invert',
      fullScreenSlash: true,
      slashAngle: 0.16,
      crossSlash: true,
    };
  }

  // Boundary Wall Slam
  const wallSlam = events.find((e) => e.kind === 'wall_slam');
  if (wallSlam) {
    return {
      kind: 'wall_slam',
      title: '撞墙重创',
      subtitle: '逼入绝境 · 额外 4 伤 + 1 削韧',
      accentColor: '#F97352',
      secondaryColor: '#F8D46B',
      focusActor: wallSlam.target === 'boss' ? 'boss' : 'player',
      impactFramesSec: 0.085,
      zoomScale: 1.14,
      durationMs: 680,
      impactStyle: 'crimson_gold',
      fullScreenSlash: true,
      slashAngle: -0.1,
      crossSlash: false,
    };
  }

  // Trap / Sigil detonation
  const trapDet = events.find((e) => e.kind === 'trap_detonate');
  if (trapDet) {
    const isFrost = trapDet.actionId === 'frost_sigil';
    const isThunder = trapDet.actionId === 'sky_thunder_sigil';
    const isBulwark = trapDet.actionId === 'bulwark_stone_sigil';
    const isVortex = trapDet.actionId === 'gale_vortex_sigil';
    return {
      kind: 'mine_burst',
      title: isFrost
        ? '凛霜法阵爆裂'
        : isThunder
          ? '天雷引阵落雷'
          : isBulwark
            ? '磐石壁垒震碎'
            : isVortex
              ? '聚风漩涡聚拢'
              : '炽炎地雷引爆',
      subtitle: isFrost
        ? '三格冰爆 · 重创削韧'
        : isThunder
          ? '天雷贯地 · 高额削韧'
          : isBulwark
            ? '撞阵阻停 · 震伤削韧'
            : isVortex
              ? '风涡牵引 · 聚拢控场'
              : '烈焰爆破 · 灼烧削韧',
      accentColor: isFrost
        ? '#7DD3FC'
        : isThunder
          ? '#F5C451'
          : isBulwark
            ? '#D6A469'
            : isVortex
              ? '#6CE0B3'
              : '#F97352',
      secondaryColor: isFrost || isVortex ? '#FFFFFF' : '#F8D46B',
      focusActor: 'boss',
      impactFramesSec: 0.08,
      zoomScale: 1.13,
      durationMs: 660,
      impactStyle: isFrost || isVortex ? 'bw_invert' : 'crimson_gold',
      fullScreenSlash: true,
      slashAngle: -0.24,
      crossSlash: false,
    };
  }

  // Stonewall Counter Blast
  const counterBlast = events.find((e) => e.kind === 'counter_blast');
  if (counterBlast) {
    return {
      kind: 'heavy_clash',
      title: '磐石震反',
      subtitle: '不动如山 · 震退 2 格',
      accentColor: '#D6A469',
      secondaryColor: '#F8D46B',
      focusActor: 'center',
      impactFramesSec: 0.085,
      zoomScale: 1.14,
      durationMs: 660,
      impactStyle: 'bw_invert',
      fullScreenSlash: true,
      slashAngle: 0.08,
      crossSlash: false,
    };
  }

  // Heavy Hit / Boss Heavy Cleave / Thunder Strike Crit
  const heavyHit = events.find((e) => e.kind === 'hit' && e.heavy);
  if (heavyHit) {
    const isPlayerHit = heavyHit.target === 'player';
    return {
      kind: 'heavy_clash',
      title: isPlayerHit ? '重击压制' : '重刃暴击',
      subtitle: isPlayerHit
        ? `承受重创 -${heavyHit.amount ?? 0}`
        : `凌厉重创 -${heavyHit.amount ?? 0}`,
      accentColor: isPlayerHit ? '#E65C65' : '#F8D46B',
      secondaryColor: isPlayerHit ? '#FCA5A5' : '#FFFFFF',
      focusActor: isPlayerHit ? 'player' : 'boss',
      impactFramesSec: 0.09,
      zoomScale: 1.15,
      durationMs: 640,
      impactStyle: isPlayerHit ? 'crimson_gold' : 'bw_invert',
      fullScreenSlash: true,
      slashAngle: isPlayerHit ? 0.24 : -0.22,
      crossSlash: false,
    };
  }

  return null;
}
