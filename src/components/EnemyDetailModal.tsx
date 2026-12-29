import React from 'react';
import {
  AlertTriangle,
  Compass,
  Info,
  Shield,
  Sparkles,
  Swords,
  Wind,
  X,
} from 'lucide-react';
import { BOSS_PHASE2_DAMAGE_BONUS, BOSS_PHASE2_THRESHOLD } from '../game/cards';
import { ENEMY_DEFINITIONS, type EnemyMechanicItem } from '../game/data/enemies';
import { computeWindForTurn } from '../game/data/terrains';
import type { BattleState, BossBeatAction } from '../game/types';

interface EnemyDetailModalProps {
  battle: BattleState;
  focusBeatIndex?: number | null;
  onClose: () => void;
}

function getMechanicToneClasses(tone?: EnemyMechanicItem['tone']): {
  border: string;
  title: string;
  badge: string;
  badgeText: string;
} {
  switch (tone) {
    case 'danger':
      return {
        border: 'border-l-[#e05a47]',
        title: 'text-[#fca5a5]',
        badge: 'bg-[#2a151b] text-[#fca5a5] border-[#59262f]',
        badgeText: '高危',
      };
    case 'counter':
      return {
        border: 'border-l-[#6CE0B3]',
        title: 'text-[#6CE0B3]',
        badge: 'bg-[#102923] text-[#6CE0B3] border-[#235447]',
        badgeText: '破局',
      };
    case 'hazard':
      return {
        border: 'border-l-[#c084fc]',
        title: 'text-[#d8b4fe]',
        badge: 'bg-[#211630] text-[#d8b4fe] border-[#483066]',
        badgeText: '场地',
      };
    case 'phase':
      return {
        border: 'border-l-[#F8D46B]',
        title: 'text-[#F8D46B]',
        badge: 'bg-[#2b2210] text-[#F8D46B] border-[#5c4820]',
        badgeText: '阶段',
      };
    default:
      return {
        border: 'border-l-[#7DD3FC]',
        title: 'text-[#bae6fd]',
        badge: 'bg-[#122233] text-[#7DD3FC] border-[#284766]',
        badgeText: '机制',
      };
  }
}

function getBeatTags(
  act: BossBeatAction,
  phase: 1 | 2,
  isBoss: boolean
): Array<{ label: string; color: string; bg: string }> {
  const tags: Array<{ label: string; color: string; bg: string }> = [];

  if (act.isAttack) {
    if (act.isMelee) {
      tags.push({ label: '近战·可弹反', color: '#F8D46B', bg: '#2b2210' });
    } else {
      tags.push({ label: '远程·不可弹反', color: '#7DD3FC', bg: '#112438' });
    }
    if (act.isWhirlwind) {
      tags.push({ label: '360°防绕背', color: '#fb923c', bg: '#2c1910' });
    }
    if (act.chargeRushDistance) {
      tags.push({ label: `冲锋${act.chargeRushDistance}格`, color: '#fca5a5', bg: '#2b151a' });
    }
    if (act.parryShatterBonusDamage) {
      tags.push({
        label: act.id === 'valhalla_judgment_cleave' ? '弹反破招' : '弹反碎链',
        color: '#6CE0B3',
        bg: '#102923',
      });
    }
    if (act.spawnsEchoSlash) {
      tags.push({ label: '留延迟残影', color: '#7DD3FC', bg: '#112438' });
    }
    if (act.pullPlayer) {
      tags.push({ label: `拉拽${act.pullPlayer}格`, color: '#c084fc', bg: '#221633' });
    }
    if (act.knockback) {
      tags.push({ label: `击退${act.knockback}格`, color: '#fca5a5', bg: '#2b151a' });
    }
    if (act.bonusDamageIfPlayerUnshielded) {
      tags.push({
        label: `无盾+${act.bonusDamageIfPlayerUnshielded}伤`,
        color: '#F97352',
        bg: '#2c1712',
      });
    }
    if (act.companionAction === 'pincer_bite') {
      tags.push({ label: '双狼夹击', color: '#d8b4fe', bg: '#221633' });
    }
    if (isBoss && phase === 2) {
      tags.push({ label: `二阶+${BOSS_PHASE2_DAMAGE_BONUS}伤`, color: '#fca5a5', bg: '#2b151a' });
    }
  } else {
    if (act.isWindup) {
      tags.push({ label: '蓄力·锁定朝向', color: '#F8D46B', bg: '#2b2210' });
    }
    if (act.airborneUntargetable) {
      tags.push({ label: '凌空免近战', color: '#F8D46B', bg: '#2b2210' });
    }
    if (act.swapWithPlayer) {
      tags.push({ label: '镜渊换位', color: '#c084fc', bg: '#221633' });
    }
    if (act.placesEnemyHazard) {
      tags.push({ label: '布设场地危机', color: '#d8b4fe', bg: '#221633' });
    }
    if (act.marksSkyVolley) {
      tags.push({ label: '标定3格落点', color: '#7DD3FC', bg: '#112438' });
    }
    if (act.vaultOverWhenClose) {
      tags.push({ label: '近身绕背', color: '#7DD3FC', bg: '#112438' });
    }
    if (act.shieldGain) {
      tags.push({ label: `护盾+${act.shieldGain}`, color: '#93C5FD', bg: '#122238' });
    }
    if (act.poiseRecover) {
      tags.push({ label: `回韧+${act.poiseRecover}`, color: '#D4AF6A', bg: '#241e12' });
    }
    if (act.healSelf) {
      tags.push({ label: `回血+${act.healSelf}`, color: '#6CE0B3', bg: '#102923' });
    }
  }

  return tags;
}

function getBeatNumericSummary(
  act: BossBeatAction,
  damageBonus: number
): string {
  const parts: string[] = [];
  if (act.moveToward) parts.push(`前逼 ${act.moveToward} 格`);
  if (act.moveAway && !act.vaultOverWhenClose) parts.push(`后撤 ${act.moveAway} 格`);
  if (act.isAttack) {
    if (act.isWhirlwind) {
      parts.push(`身前身后各 ${act.maxRange ?? 1} 格`);
    } else if (act.chargeRushDistance) {
      parts.push(`直线冲锋 ${act.chargeRushDistance} 格`);
    } else if (act.executesSkyVolley) {
      parts.push('命中已标定箭雨格');
    } else if (act.detonatesHazards === 'golden_feather') {
      parts.push('回收羽翎贯穿直线');
    } else if (act.detonatesHazards) {
      parts.push('引爆场上危机格');
    } else if (act.minRange !== undefined && act.maxRange !== undefined) {
      parts.push(
        act.minRange === act.maxRange
          ? `距离 ${act.minRange} 格`
          : `距离 ${act.minRange}~${act.maxRange} 格`
      );
    }
    const effDmg = (act.damage ?? 0) + damageBonus;
    parts.push(`${effDmg} 伤害`);
    if (act.poiseDamage) parts.push(`${act.poiseDamage} 削韧`);
  }
  if (act.shieldGain) parts.push(`+${act.shieldGain} 护盾`);
  if (act.poiseRecover) parts.push(`+${act.poiseRecover} 韧性`);
  if (act.healSelf) parts.push(`+${act.healSelf} 生命`);
  return parts.join(' · ') || '蓄力 / 调整架势';
}

const HAZARD_LABELS: Record<string, string> = {
  frost_snare: '冰霜绊索（踏入 5 伤 1 韧）',
  acid_puddle: '寒酸池（留驻 4 伤 / 催化引爆 11 伤）',
  bone_cage: '寒骨牢笼（1拍后 10 伤 2 韧）',
  golden_feather: '金羽翎（待召回贯穿 12 伤）',
  void_rift: '深渊裂隙（单次触发 6 伤 1 韧 / 推入术士反噬 14 伤 2 韧 / 翻滚可消散）',
  valhalla_pillar: '英灵石柱（2拍后坠落 16 伤 3 韧 / 可反砸冠军）',
  valhalla_echo: '英灵残影（下拍复斩 12~14 伤 1 韧）',
  arrow_mark: '箭雨落点（下拍 13 伤 2 韧）',
};

export const EnemyDetailModal: React.FC<EnemyDetailModalProps> = ({
  battle,
  focusBeatIndex = null,
  onClose,
}) => {
  const def = ENEMY_DEFINITIONS[battle.boss.enemyId];
  const isBoss = battle.boss.isBoss;
  const phase = isBoss ? battle.boss.phase : 1;
  const phaseBonus = isBoss && phase === 2 ? BOSS_PHASE2_DAMAGE_BONUS : 0;
  const rageBonus =
    (battle.boss.bloodRage ? 3 : 0) + (battle.boss.loneWolfEnraged ? 3 : 0);
  const totalDmgBonus = phaseBonus + rageBonus;
  const terrain = battle.terrain;
  const enemyHazards = battle.enemyHazards ?? [];
  const nextTurnWind =
    !battle.activeWind &&
    terrain?.windSchedule &&
    terrain.windSchedule !== 'none'
      ? computeWindForTurn(terrain.windSchedule, battle.turn + 1, phase)
      : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${battle.boss.name} 敌情与技能详解`}
      data-testid="enemy-detail-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#05080e]/85 flex items-center justify-center p-2 sm:p-4 landscape-phone:p-2"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[940px] bg-[#0d131d] border border-[#3a4d66] text-[#dde6f0] shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden"
      >
        {/* TOP HEADER */}
        <div className="px-4 py-3 landscape-phone:px-3 landscape-phone:py-2 border-b border-[#243144] bg-[#0a0f18] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h2 className="font-display text-lg sm:text-xl landscape-phone:text-base font-bold tracking-wider text-[#eef4fa]">
                {battle.boss.name}
              </h2>
              <span className="text-xs text-[#8ba0b8]">{def.title}</span>
              <span className="font-mono-num text-xs font-semibold text-[#fca5a5]">
                HP {Math.round(battle.boss.hp)}/{battle.boss.maxHp}
              </span>
              <span className="font-mono-num text-xs font-semibold text-[#7DD3FC]">
                韧性 {battle.boss.poise}/{battle.boss.maxPoise}
              </span>
              <span className="font-mono-num text-xs text-[#9eb4cc]">
                第 {battle.boss.pos} 格
              </span>
            </div>
            {/* Live Enemy Status Flags */}
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
              {isBoss && (
                <span
                  className={`px-1.5 py-0.5 border font-semibold ${
                    phase === 2
                      ? 'bg-[#2a141a] border-[#e05a47]/70 text-[#fca5a5]'
                      : 'bg-[#122033] border-[#334d6e] text-[#bae6fd]'
                  }`}
                >
                  {phase === 2
                    ? `二阶段激活 · 全攻+${BOSS_PHASE2_DAMAGE_BONUS} / 回合末自扣4血`
                    : `一阶段（≤${BOSS_PHASE2_THRESHOLD} HP 转入二阶段）`}
                </span>
              )}
              {battle.boss.staggeredThisTurn && (
                <span className="px-1.5 py-0.5 bg-[#2b2210] border border-[#F8D46B]/70 text-[#F8D46B] font-semibold">
                  破防硬直 · 受伤害 ×1.5
                </span>
              )}
              {battle.boss.shield > 0 && (
                <span className="px-1.5 py-0.5 bg-[#122238] border border-[#3b82f6]/50 text-[#93C5FD] font-mono-num">
                  护盾 {battle.boss.shield}
                </span>
              )}
              {battle.boss.burn > 0 && (
                <span className="px-1.5 py-0.5 bg-[#2c1712] border border-[#F97352]/50 text-[#F97352] font-mono-num">
                  燃烧 {battle.boss.burn}
                </span>
              )}
              {battle.boss.bloodRage && (
                <span className="px-1.5 py-0.5 bg-[#2a141a] border border-[#e05a47]/60 text-[#fca5a5] font-semibold">
                  血怒 · 全攻 +3
                </span>
              )}
              {battle.boss.loneWolfEnraged && (
                <span className="px-1.5 py-0.5 bg-[#2a141a] border border-[#e05a47]/60 text-[#fca5a5] font-semibold">
                  孤狼狂化 · 全攻 +3
                </span>
              )}
              {battle.boss.airborne && (
                <span className="px-1.5 py-0.5 bg-[#2b2210] border border-[#F8D46B]/60 text-[#F8D46B] font-semibold">
                  凌空滞空 · 免疫近战
                </span>
              )}
              {battle.companion?.alive && (
                <span className="px-1.5 py-0.5 bg-[#221633] border border-[#c084fc]/60 text-[#d8b4fe] font-mono-num">
                  {battle.companion.name} HP {battle.companion.hp}/{battle.companion.maxHp} · 第{battle.companion.pos}格
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            aria-label="关闭敌情详情"
            data-testid="close-enemy-detail-btn"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center bg-[#141d2b] hover:bg-[#1e2c40] border border-[#2f4159] text-[#9eb4cc] hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* BODY: TWO COLUMNS ON DESKTOP & LANDSCAPE PHONE */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 landscape-phone:p-3 grid grid-cols-1 md:grid-cols-12 landscape-phone:grid-cols-12 gap-4 landscape-phone:gap-3">
          {/* LEFT COLUMN: PASSIVE MECHANICS, COUNTERPLAY & TERRAIN */}
          <div className="md:col-span-5 landscape-phone:col-span-5 space-y-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#D4AF6A] mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>特殊机制与战斗细节</span>
              </div>

              <div className="space-y-2">
                {def.mechanics && def.mechanics.length > 0 ? (
                  def.mechanics.map((m, idx) => {
                    const tone = getMechanicToneClasses(m.tone);
                    return (
                      <div
                        key={idx}
                        className={`bg-[#101724] border border-[#223045] border-l-2 ${tone.border} px-3 py-2`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-xs font-bold ${tone.title}`}>
                            {m.name}
                          </span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 border shrink-0 ${tone.badge}`}
                          >
                            {tone.badgeText}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#c3d2e3]">
                          {m.detail}
                        </p>
                      </div>
                    );
                  })
                ) : (
                  <div className="bg-[#101724] border border-[#223045] border-l-2 border-l-[#7DD3FC] px-3 py-2">
                    <div className="text-xs font-bold text-[#bae6fd]">
                      {def.traitTitle}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#c3d2e3]">
                      {def.traitSummary}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Counterplay Tip */}
            {def.counterplayTip && (
              <div className="bg-[#181611] border border-[#5c4820] px-3 py-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#F8D46B]">
                  <Shield className="w-3.5 h-3.5" />
                  <span>魔剑士反制要诀</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#e6d7b3]">
                  {def.counterplayTip}
                </p>
              </div>
            )}

            {/* Active Battlefield Terrain & Hazards */}
            {((terrain && terrain.id !== 'standard') ||
              battle.activeWind ||
              nextTurnWind ||
              enemyHazards.length > 0) && (
              <div className="bg-[#0f1826] border border-[#283a54] px-3 py-2.5 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#7DD3FC]">
                  <Compass className="w-3.5 h-3.5" />
                  <span>当前战场环境：{terrain?.name ?? '极北平地'}</span>
                </div>
                {terrain && terrain.id !== 'standard' && (
                  <p className="text-xs leading-relaxed text-[#b7c7d9]">
                    {terrain.summary}
                  </p>
                )}
                {battle.activeWind ? (
                  <div className="flex items-start gap-1.5 text-xs text-[#7DD3FC] bg-[#0c1d2e] border border-[#38bdf8]/40 px-2.5 py-1.5">
                    <Wind className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      本回合<strong>{battle.activeWind.dir === -1 ? '← 极寒西风' : '极寒东风 →'}</strong>：
                      顺风位移/击退 +1 格，逆风 -1 格（基础 1 格移动保底 1 格）。
                    </span>
                  </div>
                ) : nextTurnWind ? (
                  <div className="flex items-center gap-1.5 text-xs text-[#9eb4cc]">
                    <Wind className="w-3.5 h-3.5 shrink-0 text-[#7DD3FC]" />
                    <span>
                      下回合风雪预警：{nextTurnWind.dir === -1 ? '← 极寒西风' : '极寒东风 →'}
                    </span>
                  </div>
                ) : null}
                {enemyHazards.length > 0 && (
                  <div className="pt-1 border-t border-[#1e2d42] space-y-1">
                    <div className="text-[11px] font-semibold text-[#d8b4fe]">
                      场上敌方危机格：
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {enemyHazards.map((h) => (
                        <span
                          key={h.id}
                          className="text-[11px] px-1.5 py-0.5 bg-[#1b1529] border border-[#483066] text-[#d8b4fe] font-mono-num"
                        >
                          第{h.tile}格 · {HAZARD_LABELS[h.kind] ?? h.kind}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: CURRENT TURN FULL BEAT-BY-BEAT SKILL BREAKDOWN */}
          <div className="md:col-span-7 landscape-phone:col-span-7 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#fca5a5]">
                <Swords className="w-3.5 h-3.5" />
                <span>本回合敌阵套路：{battle.boss.patternName}</span>
              </div>
              {totalDmgBonus > 0 && (
                <span className="text-[11px] font-mono-num font-semibold text-[#fca5a5] flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  当前伤害加成 +{totalDmgBonus}
                </span>
              )}
            </div>

            <div className="space-y-2">
              {battle.boss.intent.map((act, idx) => {
                const isFocused = focusBeatIndex === idx;
                const tags = getBeatTags(act, phase, isBoss);
                const numericSummary = getBeatNumericSummary(act, totalDmgBonus);

                return (
                  <div
                    key={`${act.id}-${idx}`}
                    data-testid={`enemy-detail-beat-${idx + 1}`}
                    className={`border px-3 py-2.5 transition-colors ${
                      isFocused
                        ? 'bg-[#1a2233] border-[#F8D46B] ring-1 ring-[#F8D46B]/60'
                        : act.isAttack
                          ? 'bg-[#171119] border-[#3d232b]'
                          : 'bg-[#101826] border-[#24344c]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`font-mono-num text-xs font-bold px-1.5 py-0.5 shrink-0 ${
                            isFocused
                              ? 'bg-[#F8D46B] text-[#090d14]'
                              : act.isAttack
                                ? 'bg-[#3b1a22] text-[#fca5a5]'
                                : 'bg-[#1a293d] text-[#bae6fd]'
                          }`}
                        >
                          P{idx + 1}
                        </span>
                        <span
                          className={`font-display text-sm font-bold ${
                            act.isAttack ? 'text-[#fecaca]' : 'text-[#e0f2fe]'
                          }`}
                        >
                          {act.name}
                        </span>
                      </div>

                      <span className="font-mono-num text-xs font-semibold text-[#e2e8f0]">
                        {numericSummary}
                      </span>
                    </div>

                    {tags.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        {tags.map((t, tIdx) => (
                          <span
                            key={tIdx}
                            className="text-[10px] font-semibold px-1.5 py-0.5 border border-white/10"
                            style={{ color: t.color, backgroundColor: t.bg }}
                          >
                            {t.label}
                          </span>
                        ))}
                      </div>
                    )}

                    <p className="mt-1.5 text-xs leading-relaxed text-[#cbd5e1]">
                      {act.description}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 pt-2.5 border-t border-[#1f2c3f] flex items-center justify-between gap-2 text-[11px] text-[#7f94ad]">
              <span className="flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-[#7DD3FC] shrink-0" />
                <span>点击时间轴任意拍位的敌方招式栏，可随时呼出此敌情详解。</span>
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 bg-[#D4AF6A] hover:bg-[#e5c27f] text-[#090d14] font-bold text-xs cursor-pointer shrink-0"
              >
                返回布阵
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
