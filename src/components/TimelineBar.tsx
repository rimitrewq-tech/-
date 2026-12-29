import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Flame,
  FlaskConical,
  Info,
  Play,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  BOSS_PHASE2_DAMAGE_BONUS,
  ELEMENT_META,
  FLASK_HEAL_AMOUNT,
  getEffectiveCardDef,
  getEffectiveCardForInstance,
} from '../game/cards';
import { getTerrainBounds } from '../game/data/terrains';
import {
  getScheduledFlaskCount,
  isQuickcastReadyAtBeat,
  type TurnForecast,
} from '../game/engine';
import { aggregateRelicEffects } from '../game/relics';
import type {
  BattleState,
  BossBeatAction,
  Direction,
  PlayerSlotAction,
  SacredRelicState,
} from '../game/types';
import type { TutorialHighlightTarget } from '../game/tutorial';

export interface SelectionIntent {
  kind: 'card' | 'sidestep' | 'flask';
  cardInstanceId?: string;
  direction?: Direction;
}

interface TimelineBarProps {
  state: BattleState;
  turnForecast?: TurnForecast | null;
  isExecuting: boolean;
  activeBeatIndex: number | null;
  hoveredBeatIndex: number | null;
  selection: SelectionIntent | null;
  bossCancelledBeats: boolean[];
  playerCancelledBeats: boolean[];
  onHoverBeat: (beatIndex: number | null) => void;
  onClickBeat: (beatIndex: number) => void;
  onDropOnBeat: (beatIndex: number, payload: string) => void;
  onRemoveBeat: (beatIndex: number) => void;
  onUpdateSlot: (
    beatIndex: number,
    patch: { direction?: Direction; targetTile?: number; backstepOnHit?: boolean; stepChoice?: -1 | 0 | 1 }
  ) => void;
  onSelectFlask: () => void;
  onClearTimeline: () => void;
  onExecuteTurn: () => void;
  onInspectEnemy?: (beatIndex?: number) => void;
  stepPromptLabel?: string | null;
  onAdvanceStep?: () => void;
  tutorialHighlight?: TutorialHighlightTarget;
}

function getPlayerSlotMeta(
  slot: PlayerSlotAction,
  flaskHealAmount: number,
  magnetSidestep: boolean,
  sacredRelic?: SacredRelicState | null
): {
  title: string;
  subtitle: string;
  accentColor: string;
} {
  if (slot.kind === 'flask') {
    if (slot.totalBeats === 1) {
      return {
        title: '元素瓶 · 瞬饮',
        subtitle: `初火余烬 · 1拍回 ${flaskHealAmount} HP`,
        accentColor: '#F59E0B',
      };
    }
    return {
      title: slot.part === 1 ? '元素瓶 · 举瓶' : '元素瓶 · 饮用',
      subtitle: slot.part === 1 ? '蓄力中 (1/2)' : `回复 ${flaskHealAmount} HP (2/2)`,
      accentColor: '#F59E0B',
    };
  }
  if (slot.kind === 'sidestep') {
    const distText = magnetSidestep ? '2格穿身' : '1格';
    const dirLabel = slot.direction === -1 ? `向左 ← ${distText}` : `向右 → ${distText}`;
    return {
      title: magnetSidestep ? '磁石垫步' : '万能垫步',
      subtitle: dirLabel,
      accentColor: '#7DD3FC',
    };
  }
  if (slot.defId) {
    const def = getEffectiveCardForInstance(
      {
        instanceId: slot.cardInstanceId ?? slot.defId,
        defId: slot.defId,
        upgraded: slot.upgraded,
        bonusDamage: slot.bonusDamage,
        selfDamageOnPlay: slot.selfDamageOnPlay,
        frenzied: slot.frenzied,
        mirrorCursed: slot.mirrorCursed,
        forgedMeta: slot.forgedMeta,
      },
      sacredRelic
    );
    const plus = slot.upgraded ? '+' : '';
    if (def.defId === 'azure_thunder_cleave') {
      return {
        title: slot.quickcastCompressed
          ? `青雷裂空斩${plus} · 速咏`
          : slot.part === 1
            ? `青雷裂空斩${plus} · 蓄雷`
            : `青雷裂空斩${plus} · 裂空`,
        subtitle:
          slot.part === 1 && !slot.quickcastCompressed
            ? '蓄力中 (1/2)'
            : `直线1~5格 · ${def.damage ?? 16}伤 · 雷附魔破盾`,
        accentColor: ELEMENT_META.thunder.color,
      };
    }
    if (def.defId === 'thunder_strike') {
      return {
        title: slot.quickcastCompressed
          ? `雷击${plus} · 速咏瞬发`
          : slot.part === 1
            ? `雷击${plus} · 引雷`
            : `雷击${plus} · 天降`,
        subtitle:
          slot.part === 1 && !slot.quickcastCompressed
            ? '蓄力中 (1/2)'
            : `落点 ${slot.targetTile ?? 7}~${Math.min(9, (slot.targetTile ?? 7) + 1)} 格 · ${def.damage ?? 14}伤`,
        accentColor: ELEMENT_META.thunder.color,
      };
    }
    if (def.defId === 'arcane_greatslash') {
      return {
        title: slot.quickcastCompressed
          ? `魔剑重斩${plus} · 速咏`
          : slot.part === 1
            ? `魔剑重斩${plus} · 蓄力`
            : `魔剑重斩${plus} · 解放`,
        subtitle:
          slot.part === 1 && !slot.quickcastCompressed
            ? '蓄力中 (1/2)'
            : `迈进1格 · ${def.damage ?? 12}伤·2韧 · 双倍附魔`,
        accentColor: '#F59E0B',
      };
    }
    if (def.defId === 'poise_earthshatter') {
      return {
        title: slot.quickcastCompressed
          ? `裂地斩${plus} · 速咏`
          : slot.part === 1
            ? `裂地斩${plus} · 蓄力`
            : `裂地斩${plus} · 突斩`,
        subtitle:
          slot.part === 1 && !slot.quickcastCompressed
            ? '蓄力 (附魔时霸体)'
            : `突进2格 · ${def.damage ?? 10}伤·附魔+2韧`,
        accentColor: '#F59E0B',
      };
    }
    if (def.defId === 'elemental_resonance') {
      return {
        title: slot.quickcastCompressed
          ? `元素共鸣${plus} · 速咏`
          : slot.part === 1
            ? `元素共鸣${plus} · 蓄力`
            : `元素共鸣${plus} · 生效`,
        subtitle:
          slot.part === 1 && !slot.quickcastCompressed
            ? '蓄力中 (1/2)'
            : '附魔永驻共存 · 消耗',
        accentColor: '#C084FC',
      };
    }
    if (def.defId === 'storm_sword_dance') {
      return {
        title: slot.quickcastCompressed
          ? `风暴剑舞${plus} · 速咏双斩`
          : slot.part === 1
            ? `风暴剑舞${plus} · 起舞`
            : `风暴剑舞${plus} · 终斩`,
        subtitle:
          slot.quickcastCompressed
            ? `连斩 ${def.beat1Damage}+${def.beat2Damage}伤 · 皆触附魔`
            : slot.part === 1
              ? `1~2格 · ${def.beat1Damage}伤1韧 · 保留附魔`
              : `1~2格 · ${def.beat2Damage}伤${def.beat2PoiseDamage}韧 · 触附魔`,
        accentColor: ELEMENT_META.wind.color,
      };
    }
    if (def.defId === 'dual_spellblade') {
      return {
        title: slot.quickcastCompressed
          ? `魔剑双流${plus} · 速咏双发`
          : slot.part === 1
            ? `魔剑双流${plus} · 剑斩`
            : `魔剑双流${plus} · 魔导波`,
        subtitle:
          slot.quickcastCompressed
            ? `剑${def.beat1Damage}伤 + 魔${def.beat2Damage}伤 · 自动连携`
            : slot.part === 1
              ? `1~2格 · 剑术 ${def.beat1Damage}伤1韧`
              : `1~3格 · 魔法 ${def.beat2Damage}伤${def.beat2PoiseDamage}韧`,
        accentColor: '#F5C451',
      };
    }
    if (def.defId === 'frost_sigil') {
      return {
        title: `凛霜法阵${plus}`,
        subtitle: `布阵第 ${slot.targetTile ?? 5} 格 · 2拍后爆${slot.upgraded ? 16 : 12}伤`,
        accentColor: ELEMENT_META.water.color,
      };
    }
    if (def.defId === 'ember_mine') {
      return {
        title: `炽炎地雷${plus}`,
        subtitle: `埋雷第 ${slot.targetTile ?? 4} 格 · 踏入爆${slot.upgraded ? 14 : 10}伤`,
        accentColor: ELEMENT_META.fire.color,
      };
    }
    if (def.defId === 'bulwark_stone_sigil') {
      return {
        title: `磐石壁垒阵${plus}`,
        subtitle: `升石第 ${slot.targetTile ?? 5} 格 · 阻敌撞伤${slot.upgraded ? 12 : 8}`,
        accentColor: ELEMENT_META.earth.color,
      };
    }
    if (def.defId === 'sky_thunder_sigil') {
      return {
        title: `天雷引阵${plus}`,
        subtitle: `引雷第 ${slot.targetTile ?? 5} 格 · 2拍后爆${slot.upgraded ? 19 : 15}伤`,
        accentColor: ELEMENT_META.thunder.color,
      };
    }
    if (def.defId === 'gale_vortex_sigil') {
      return {
        title: `聚风漩涡${plus}`,
        subtitle: `漩涡第 ${slot.targetTile ?? 5} 格 · 1拍后聚拢${slot.upgraded ? 9 : 6}伤`,
        accentColor: ELEMENT_META.wind.color,
      };
    }
    if (def.defId === 'roll') {
      return {
        title: `翻滚${plus}`,
        subtitle: `${slot.direction === 1 ? '向右 →' : '向左 ←'} 2格 · 穿身无敌`,
        accentColor: '#7DD3FC',
      };
    }
    if (def.defId === 'dash_step') {
      return {
        title: `疾步突进${plus}`,
        subtitle: `${slot.direction === 1 ? '向右 →' : '向左 ←'} 3格 · 可穿身`,
        accentColor: '#7DD3FC',
      };
    }
    if (def.defId === 'luminous_step') {
      return {
        title: `流光踏步${plus}`,
        subtitle: `${slot.direction === 1 ? '向右 →' : '向左 ←'} 2格 · 保连携+抽牌`,
        accentColor: '#7DD3FC',
      };
    }
    if (def.defId === 'gale_blade') {
      return {
        title: `疾风刃${plus}`,
        subtitle: slot.backstepOnHit ? '2~5格 · 命中后退1格' : '2~5格 · 命中留原地',
        accentColor: ELEMENT_META.wind.color,
      };
    }
    if (def.defId === 'gale_cascade') {
      const stepTxt = slot.stepChoice === 1 ? '连携前迈1格' : slot.stepChoice === -1 ? '连携后退1格' : '连携留原地';
      return {
        title: `疾风连咏${plus}`,
        subtitle: `2~5格 · ${stepTxt}`,
        accentColor: ELEMENT_META.wind.color,
      };
    }
    if (def.defId === 'bloodforged_maul') {
      return {
        title:
          slot.part === 1 && !slot.quickcastCompressed
            ? `血铸重锤${plus} · 蓄力`
            : `血铸重锤${plus} · 重砸`,
        subtitle:
          slot.part === 1 && !slot.quickcastCompressed
            ? '自残5血 · 蓄力霸体 (1/2)'
            : `1~2格 · ${def.damage ?? 18}伤·3削韧`,
        accentColor: '#F43F5E',
      };
    }
    if (def.defId === 'blood_communion') {
      return {
        title:
          slot.part === 1 && !slot.quickcastCompressed
            ? `血之圣餐${plus} · 蓄力`
            : `血之圣餐${plus} · 圣餐`,
        subtitle:
          slot.part === 1 && !slot.quickcastCompressed
            ? '自残10血 · 蓄力霸体 (1/2)'
            : `1~3格 · ${def.damage ?? 22}伤·破防回15`,
        accentColor: '#F43F5E',
      };
    }
    if (def.defId === 'colossal_tombstone') {
      return {
        title:
          slot.part === 1 && !slot.quickcastCompressed
            ? `巨型圣墓碑${plus} · 蓄力`
            : `巨型圣墓碑${plus} · 镇压`,
        subtitle:
          slot.part === 1 && !slot.quickcastCompressed
            ? '自残10血 · 蓄力霸体 (1/2)'
            : `落第 ${slot.targetTile ?? 5} 格 · ${def.damage ?? 16}伤留巨碑`,
        accentColor: '#34D399',
      };
    }
    if (def.defId === 'carry_cross_execution') {
      return {
        title:
          slot.part === 1 && !slot.quickcastCompressed
            ? `背负十字行刑${plus} · 拔碑`
            : `背负十字行刑${plus} · 重砸`,
        subtitle:
          slot.part === 1 && !slot.quickcastCompressed
            ? '拔身旁十字化等量护盾 (1/2)'
            : `1~3格 · ${def.damage ?? 14}+十字血量重砸`,
        accentColor: '#34D399',
      };
    }
    if (def.defId === 'crimson_judgment_lance') {
      return {
        title:
          slot.part === 1 && !slot.quickcastCompressed
            ? `猩红审罪枪${plus} · 蓄力`
            : `猩红审罪枪${plus} · 贯刺`,
        subtitle:
          slot.part === 1 && !slot.quickcastCompressed
            ? '自残4血 · 蓄力霸体 (1/2)'
            : `1~5格 · ${def.damage ?? 16}伤·变身破盾`,
        accentColor: '#F43F5E',
      };
    }
    if (def.placesCross) {
      return {
        title: def.name,
        subtitle: `立碑第 ${slot.targetTile ?? 5} 格 · 光环覆左中右3格`,
        accentColor: '#34D399',
      };
    }
    if (def.blinkToCross) {
      return {
        title: def.name,
        subtitle: `瞬移第 ${slot.targetTile ?? 5} 格十字 · 无敌+1抽`,
        accentColor: '#34D399',
      };
    }
    if (def.divineRetribution) {
      return {
        title: def.name,
        subtitle: `落雷第 ${slot.targetTile ?? 5} 格及邻格 + 全十字追击`,
        accentColor: '#F59E0B',
      };
    }
    if (def.isSacredRelicCard) {
      return {
        title: def.name,
        subtitle: `${def.minRange ?? 1}~${def.maxRange ?? 2}格 · ${def.damage ?? 12}伤·${def.poiseDamage ?? 2}韧`,
        accentColor: '#F59E0B',
      };
    }
    const accent = def.dualElements
      ? ELEMENT_META[def.dualElements[0]].color
      : def.element
        ? ELEMENT_META[def.element].color
        : def.category === 'blood'
          ? '#F43F5E'
          : def.category === 'cross'
            ? '#34D399'
            : def.category === 'relic_art'
              ? '#F59E0B'
              : def.category === 'power'
                ? '#C084FC'
                : def.category === 'magic'
                  ? '#A78BFA'
                  : def.category === 'sword'
                    ? '#E2E8F0'
                    : def.category === 'stance'
                      ? '#F8D46B'
                      : '#7DD3FC';
    return {
      title: def.name,
      subtitle: def.shortTag,
      accentColor: accent,
    };
  }
  return { title: '未知动作', subtitle: '', accentColor: '#94A3B8' };
}

function getEnemyBeatTag(act: BossBeatAction): { label: string; color: string } | null {
  if (act.isAttack) {
    if (act.isWhirlwind) return { label: '360°', color: '#fb923c' };
    if (act.isMelee) return { label: '可弹反', color: '#F8D46B' };
    return { label: '远程', color: '#7DD3FC' };
  }
  if (act.airborneUntargetable) return { label: '免近战', color: '#F8D46B' };
  if (act.swapWithPlayer) return { label: '换位', color: '#c084fc' };
  if (act.isWindup) return { label: '锁向', color: '#fbbf24' };
  if (act.placesEnemyHazard || act.marksSkyVolley) return { label: '危机', color: '#d8b4fe' };
  return null;
}

export const TimelineBar: React.FC<TimelineBarProps> = ({
  state,
  turnForecast,
  isExecuting,
  activeBeatIndex,
  hoveredBeatIndex,
  selection,
  bossCancelledBeats,
  playerCancelledBeats,
  onHoverBeat,
  onClickBeat,
  onDropOnBeat,
  onRemoveBeat,
  onUpdateSlot,
  onSelectFlask,
  onClearTimeline,
  onExecuteTurn,
  onInspectEnemy,
  stepPromptLabel,
  onAdvanceStep,
  tutorialHighlight,
}) => {
  const remainingFlasks = state.player.flaskCharges - getScheduledFlaskCount(state);
  const relicMods = aggregateRelicEffects(state.activeRelics);
  const flaskHealAmount = FLASK_HEAL_AMOUNT + relicMods.flaskHealBonus;
  const bossPhaseBonus = state.boss.isBoss && state.boss.phase === 2 ? BOSS_PHASE2_DAMAGE_BONUS : 0;
  const bossRageBonus =
    (state.boss.bloodRage ? 3 : 0) + (state.boss.loneWolfEnraged ? 3 : 0);
  const terrainBounds = getTerrainBounds(state.terrain);
  const hasAnyScheduled = state.timeline.some(Boolean);

  const selectedCardInst =
    selection?.kind === 'card' && selection.cardInstanceId
      ? state.hand.find((c) => c.instanceId === selection.cardInstanceId)
      : undefined;
  const selectedCardDef = selectedCardInst
    ? getEffectiveCardForInstance(selectedCardInst, state.sacredRelic)
    : null;
  const totalBeats = state.timeline.length;
  const beatIndices = Array.from({ length: totalBeats }, (_, i) => i);
  const flaskBeats = relicMods.instantFlaskBeat ? 1 : 2;

  const selectionHint = (() => {
    if (!selection || isExecuting) return null;
    if (selection.kind === 'flask') {
      return flaskBeats === 1
        ? '已选中「元素瓶」（初火余烬 · 1 拍瞬饮）· 点击任意空拍放入'
        : `已选中「元素瓶」（占 2 拍）· 点击第 1~${totalBeats - 1} 拍放入`;
    }
    if (selection.kind === 'sidestep') {
      const d = relicMods.magnetSidestep ? '2 格穿身' : '1 格';
      return `已选中「${relicMods.magnetSidestep ? '磁石垫步' : '万能垫步'} ${selection.direction === -1 ? `← 左 ${d}` : `右 → ${d}`}」· 点击任意空拍放入`;
    }
    if (selectedCardDef) {
      return `已选中「${selectedCardDef.name}」（${selectedCardDef.beats} 拍）· 点击目标拍位放入`;
    }
    return null;
  })();

  return (
    <section
      aria-label={`${totalBeats}拍同步时间轴`}
      className="w-full bg-[#0b1019] border-t border-[#243144] px-2 sm:px-4 landscape-phone:px-2 safe-px py-1.5 sm:py-2 landscape-phone:py-1 shrink-0"
    >
      {selectionHint && (
        <div className="max-w-[1400px] mx-auto mb-1 landscape-phone:mb-0.5 text-[11px] sm:text-xs landscape-phone:text-[10px] text-[#F8D46B] flex items-center justify-between truncate">
          <span className="truncate">{selectionHint}</span>
        </div>
      )}
      <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row landscape-phone:flex-row items-stretch gap-1.5 sm:gap-2.5 landscape-phone:gap-1.5 lg:gap-3">
        {/* 4 OR 5 SYNCHRONIZED BEAT COLUMNS */}
        <div className="w-full md:flex-1 landscape-phone:flex-1 overflow-x-auto no-scrollbar">
        <div
          className={`grid ${
            totalBeats === 5
              ? 'grid-cols-5 min-w-[480px] md:min-w-0 landscape-phone:min-w-0'
              : 'grid-cols-4 min-w-[380px] md:min-w-0 landscape-phone:min-w-0'
          } gap-1 sm:gap-2 landscape-phone:gap-1`}
        >
          {beatIndices.map((beatIdx) => {
            const bossAct = state.boss.intent[beatIdx] ?? {
              id: 'winter_regather' as const,
              name: '沙漏余隙 · 敌方僵滞',
              shortName: '沙漏余隙',
              part: 1 as const,
              totalBeats: 1 as const,
              isAttack: false,
              description: '残破的英灵殿沙漏延展出的第 5 拍：敌人无动作，可自由追击或调整身位。',
            };
            const isExtraHourglassBeat = beatIdx >= 4;
            const playerSlot = state.timeline[beatIdx];
            const isActiveBeat = activeBeatIndex === beatIdx;
            const isHovered = hoveredBeatIndex === beatIdx && !isExecuting;
            const isBossCancelled = bossCancelledBeats[beatIdx];
            const isPlayerCancelled = playerCancelledBeats[beatIdx];
            const bossDmg = bossAct.damage ? bossAct.damage + bossPhaseBonus + bossRageBonus : 0;
            const beatTag = isExtraHourglassBeat ? null : getEnemyBeatTag(bossAct);
            const hasEchoDetonatingThisBeat =
              (state.enemyHazards ?? []).some(
                (h) => h.kind === 'valhalla_echo' && h.countdown === beatIdx + 1
              ) ||
              (beatIdx > 0 &&
                Boolean(state.boss.intent[beatIdx - 1]?.spawnsEchoSlash) &&
                !bossCancelledBeats[beatIdx - 1]);
            const hasPillarDetonatingThisBeat =
              (state.enemyHazards ?? []).some(
                (h) => h.kind === 'valhalla_pillar' && h.countdown === beatIdx + 1
              ) ||
              (beatIdx >= 2 &&
                state.boss.intent[beatIdx - 2]?.placesEnemyHazard === 'valhalla_pillar' &&
                !bossCancelledBeats[beatIdx - 2]);

            const slotMeta = playerSlot
              ? getPlayerSlotMeta(
                  playerSlot,
                  flaskHealAmount,
                  Boolean(relicMods.magnetSidestep),
                  state.sacredRelic
                )
              : null;
            const quickcastHere = isQuickcastReadyAtBeat(state.timeline, beatIdx);
            const isTwoBeatCard = selectedCardDef?.beats === 2;
            const requiresTwoSlots =
              (selection?.kind === 'flask' && flaskBeats === 2) ||
              (isTwoBeatCard && !quickcastHere);

            const canClickTarget =
              !isExecuting &&
              selection !== null &&
              (!requiresTwoSlots || beatIdx <= totalBeats - 2);

            const isTrapSlot =
              playerSlot?.defId === 'frost_sigil' ||
              playerSlot?.defId === 'ember_mine' ||
              playerSlot?.defId === 'bulwark_stone_sigil' ||
              playerSlot?.defId === 'sky_thunder_sigil' ||
              playerSlot?.defId === 'gale_vortex_sigil';

            const isCrossTargetSlot =
              playerSlot?.kind === 'card' &&
              Boolean(playerSlot.defId) &&
              (playerSlot.defId === 'raise_iron_cross' ||
                playerSlot.defId === 'mercy_iron_cross' ||
                playerSlot.defId === 'judgment_cross' ||
                (playerSlot.defId === 'colossal_tombstone' &&
                  (playerSlot.part === 2 || playerSlot.totalBeats === 1)) ||
                playerSlot.defId === 'sanctuary_blink' ||
                playerSlot.defId === 'divine_retribution');

            const isTutorialBeatTarget =
              !isExecuting &&
              tutorialHighlight?.kind === 'beat' &&
              tutorialHighlight.beatIndex === beatIdx;

            return (
              <div
                key={beatIdx}
                data-testid={`beat-column-${beatIdx + 1}`}
                onMouseEnter={() => onHoverBeat(beatIdx)}
                onMouseLeave={() => onHoverBeat(null)}
                onDragOver={(e) => {
                  if (isExecuting) return;
                  e.preventDefault();
                }}
                onDrop={(e) => {
                  if (isExecuting) return;
                  e.preventDefault();
                  const payload = e.dataTransfer.getData('text/plain');
                  if (payload) onDropOnBeat(beatIdx, payload);
                }}
                className={`flex flex-col border transition-colors ${
                  isActiveBeat
                    ? 'border-[#F8D46B] bg-[#161f2f]'
                    : isTutorialBeatTarget
                      ? 'border-[#F8D46B] bg-[#182436] ring-2 ring-[#F8D46B]/85'
                      : isHovered
                        ? 'border-[#6d87a8] bg-[#121a28]'
                        : 'border-[#253347] bg-[#0f1622]'
                }`}
              >
                {/* BEAT HEADER + ENEMY TELEGRAPH (2-ROW ZERO-TRUNCATION CLICKABLE INTEL) */}
                <button
                  type="button"
                  data-testid={`beat-enemy-header-${beatIdx + 1}`}
                  onClick={() => onInspectEnemy?.(beatIdx)}
                  title={`${bossAct.name}：${bossAct.description}（点击查看完整敌情与机制）`}
                  className={`w-full text-left px-1.5 sm:px-2.5 landscape-phone:px-1.5 py-1 sm:py-1.5 landscape-phone:py-0.5 border-b border-[#202d40] flex flex-col gap-0.5 transition-colors cursor-pointer group ${
                    bossAct.isAttack
                      ? 'bg-[#2a151b]/75 hover:bg-[#351b23]/85'
                      : hasEchoDetonatingThisBeat
                        ? 'bg-[#26141b]/80 hover:bg-[#321922]/90'
                        : 'bg-[#121b29]/80 hover:bg-[#192638]/90'
                  } ${isBossCancelled ? 'opacity-40 line-through' : ''}`}
                >
                  {/* Row 1: Beat Badge + FULL Unclipped Skill Name + Concise Tag & Info Icon */}
                  <div className="flex items-center justify-between gap-1 w-full">
                    <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                      <span
                        className={`font-mono-num text-[10px] sm:text-[11px] landscape-phone:text-[9px] font-bold px-1 sm:px-1.5 landscape-phone:px-0.5 py-0.5 landscape-phone:py-0 shrink-0 ${
                          isActiveBeat
                            ? 'bg-[#F8D46B] text-[#090d14]'
                            : 'bg-[#1b2638] text-[#9eb4cc]'
                        }`}
                      >
                        P{beatIdx + 1}
                      </span>
                      <span
                        data-testid={`beat-skill-name-${beatIdx + 1}`}
                        className={`text-[11px] sm:text-[13px] landscape-phone:text-[10px] font-bold whitespace-nowrap leading-tight ${
                          bossAct.isAttack ? 'text-[#fecaca]' : 'text-[#bae6fd]'
                        }`}
                      >
                        {bossAct.shortName}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {hasEchoDetonatingThisBeat && (
                        <span
                          data-testid={`beat-echo-badge-${beatIdx + 1}`}
                          className="text-[9px] sm:text-[10px] landscape-phone:text-[8px] font-bold px-1 landscape-phone:px-0.5 py-0 border border-[#F8D46B]/60 bg-[#3a1219] text-[#FDE68A] whitespace-nowrap leading-tight"
                        >
                          +残影复斩
                        </span>
                      )}
                      {hasPillarDetonatingThisBeat && (
                        <span
                          className="text-[9px] sm:text-[10px] landscape-phone:text-[8px] font-bold px-1 landscape-phone:px-0.5 py-0 border border-[#F8D46B]/45 bg-[#2a210f] text-[#F8D46B] whitespace-nowrap leading-tight"
                        >
                          +石柱落
                        </span>
                      )}
                      {beatTag && (
                        <span
                          className="text-[9px] sm:text-[10px] landscape-phone:text-[8px] font-semibold px-1 landscape-phone:px-0.5 py-0 border border-white/10 bg-[#0b1019]/75 whitespace-nowrap leading-tight"
                          style={{ color: beatTag.color }}
                        >
                          {beatTag.label}
                        </span>
                      )}
                      <Info className="w-3 h-3 landscape-phone:hidden text-[#7f94ad] group-hover:text-[#F8D46B] shrink-0" />
                    </div>
                  </div>

                  {/* Row 2: Complete Stats & Secondary Effects (Never Crushes Skill Name) */}
                  <div className="font-mono-num text-[10px] sm:text-[11px] landscape-phone:text-[9px] leading-tight whitespace-normal break-words">
                    {isExtraHourglassBeat ? (
                      <span className="text-[#F8D46B]">沙漏延展 · 敌人无动作</span>
                    ) : bossAct.isAttack ? (
                      <span className="text-[#f87171] font-semibold">
                        {bossAct.moveToward ? `进${bossAct.moveToward}·` : ''}
                        {bossAct.isWhirlwind
                          ? `360°${bossAct.maxRange ?? 1}格·`
                          : bossAct.chargeRushDistance
                            ? `冲${bossAct.chargeRushDistance}格·`
                            : bossAct.executesSkyVolley
                              ? '落点·'
                              : bossAct.detonatesHazards === 'golden_feather'
                                ? '羽线·'
                                : bossAct.detonatesHazards
                                  ? '引爆·'
                                  : bossAct.minRange !== undefined && bossAct.maxRange !== undefined
                                    ? bossAct.minRange === bossAct.maxRange
                                      ? `${bossAct.minRange}格·`
                                      : `${bossAct.minRange}~${bossAct.maxRange}格·`
                                    : ''}
                        {bossDmg}伤·{bossAct.poiseDamage ?? 0}韧
                        {bossAct.knockback ? `·击退${bossAct.knockback}` : ''}
                        {bossAct.pullPlayer ? `·拽${bossAct.pullPlayer}` : ''}
                        {bossAct.bonusDamageIfPlayerUnshielded
                          ? `·无盾+${bossAct.bonusDamageIfPlayerUnshielded}`
                          : ''}
                        {bossAct.parryShatterBonusDamage
                          ? bossAct.id === 'valhalla_judgment_cleave'
                            ? '·弹反破招'
                            : '·弹反碎链'
                          : ''}
                        {bossAct.spawnsEchoSlash ? '·留残影' : ''}
                        {bossAct.id === 'abyss_rift_blast' ? '·引爆裂隙' : ''}
                        {bossAct.companionAction === 'pincer_bite' ? '·双狼夹击' : ''}
                      </span>
                    ) : bossAct.airborneUntargetable ? (
                      <span className="text-[#F8D46B]">凌空滞空 · 免疫近战攻击</span>
                    ) : bossAct.swapWithPlayer ? (
                      <span className="text-[#C084FC]">镜渊换位 · 旁侧撕裂隙</span>
                    ) : bossAct.healSelf ? (
                      <span className="text-[#6CE0B3]">吸魂回血 +{bossAct.healSelf} HP</span>
                    ) : bossAct.marksSkyVolley ? (
                      <span className="text-[#7DD3FC]">标定3格箭雨落点</span>
                    ) : bossAct.placesEnemyHazard === 'valhalla_pillar' ? (
                      <span className="text-[#F8D46B]">
                        {bossAct.shieldGain ? `+${bossAct.shieldGain}盾·` : ''}
                        {bossAct.isWindup ? '锁向·' : ''}
                        天降石柱×{state.boss.phase === 2 ? 3 : 2}
                      </span>
                    ) : bossAct.placesEnemyHazard === 'void_rift' ? (
                      <span className="text-[#C084FC]">撕开深渊裂隙（踩6伤/推入反噬14伤）</span>
                    ) : bossAct.placesEnemyHazard === 'bone_cage' ? (
                      <span className="text-[#C084FC]">布设寒骨牢笼（1拍后10伤）</span>
                    ) : bossAct.placesEnemyHazard === 'frost_snare' ? (
                      <span className="text-[#7DD3FC]">
                        {bossAct.vaultOverWhenClose ? '绕背/后撤·' : ''}原格埋霜绊索
                      </span>
                    ) : bossAct.moveToward ? (
                      <span className="text-[#7DD3FC]">
                        {bossAct.shieldGain ? `+${bossAct.shieldGain}盾·` : ''}
                        {bossAct.poiseRecover ? `+${bossAct.poiseRecover}韧·` : ''}前逼{bossAct.moveToward}格
                        {bossAct.companionAction === 'flank_leap' ? '·影狼绕背' : ''}
                      </span>
                    ) : bossAct.vaultOverWhenClose ? (
                      <span className="text-[#7DD3FC]">近身绕背 / 后撤{bossAct.moveAway ?? 2}格</span>
                    ) : bossAct.moveAway ? (
                      <span className="text-[#93C5FD]">
                        {bossAct.shieldGain ? `+${bossAct.shieldGain}盾·` : ''}后撤{bossAct.moveAway}格
                      </span>
                    ) : bossAct.shieldGain ? (
                      <span className="text-[#93C5FD]">
                        +{bossAct.shieldGain}护盾{bossAct.poiseRecover ? `·+${bossAct.poiseRecover}韧` : ''}
                      </span>
                    ) : bossAct.isWindup ? (
                      <span className="text-[#fbbf24]">蓄力锁向 · 下拍重击</span>
                    ) : (
                      <span className="text-[#94a3b8]">蓄力调整</span>
                    )}
                  </div>
                </button>

                {/* PLAYER SCHEDULED SLOT */}
                <div
                  className={`relative p-1.5 sm:p-2 landscape-phone:p-1 min-h-[52px] sm:min-h-[66px] landscape-phone:min-h-[34px] flex flex-col justify-between transition-colors ${
                    canClickTarget ? 'bg-[#1a2538]/80 ring-1 ring-inset ring-[#D4AF6A]/65' : ''
                  } ${isPlayerCancelled ? 'opacity-45' : ''}`}
                >
                  {playerSlot && slotMeta ? (
                    <>
                      <div className="flex items-start justify-between gap-1">
                        <div className="min-w-0">
                          <div
                            className="text-xs landscape-phone:text-[11px] font-semibold truncate flex items-center gap-1"
                            style={{ color: slotMeta.accentColor }}
                          >
                            {playerSlot.kind === 'flask' ? (
                              <FlaskConical className="w-3.5 h-3.5 landscape-phone:w-3 landscape-phone:h-3 shrink-0" />
                            ) : playerSlot.defId === 'thunder_strike' ||
                              playerSlot.defId === 'arcane_quickcast' ? (
                              <Zap className="w-3.5 h-3.5 landscape-phone:w-3 landscape-phone:h-3 shrink-0" />
                            ) : playerSlot.defId === 'shield_guard' ||
                              playerSlot.defId === 'parry_stance' ||
                              playerSlot.defId === 'stonewall_counter' ? (
                              <Shield className="w-3.5 h-3.5 landscape-phone:w-3 landscape-phone:h-3 shrink-0" />
                            ) : playerSlot.defId === 'fireball' ||
                              playerSlot.defId === 'ember_mine' ||
                              playerSlot.defId === 'stormfire_weave' ? (
                              <Flame className="w-3.5 h-3.5 landscape-phone:w-3 landscape-phone:h-3 shrink-0" />
                            ) : playerSlot.kind === 'card' &&
                              playerSlot.defId &&
                              getEffectiveCardDef(playerSlot.defId, playerSlot.upgraded).category === 'magic' ? (
                              <Sparkles className="w-3.5 h-3.5 landscape-phone:w-3 landscape-phone:h-3 shrink-0" />
                            ) : (
                              <Swords className="w-3.5 h-3.5 landscape-phone:w-3 landscape-phone:h-3 shrink-0" />
                            )}
                            <span className="truncate">{slotMeta.title}</span>
                          </div>
                          <div className="text-[11px] landscape-phone:text-[10px] text-[#9eb4cc] truncate mt-0.5 landscape-phone:mt-0">
                            {slotMeta.subtitle}
                          </div>
                        </div>

                        {!isExecuting && (
                          <button
                            type="button"
                            aria-label={`移除第 ${beatIdx + 1} 拍动作`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveBeat(beatIdx);
                            }}
                            className="w-5 h-5 landscape-phone:w-4 landscape-phone:h-4 flex items-center justify-center text-[#7f94ad] hover:text-[#f87171] cursor-pointer shrink-0"
                          >
                            <X className="w-3.5 h-3.5 landscape-phone:w-3 landscape-phone:h-3" />
                          </button>
                        )}
                      </div>

                      {/* Inline Direction Controls for Sidestep, Roll, Dash Step & Luminous Step */}
                      {!isExecuting &&
                        (playerSlot.kind === 'sidestep' ||
                          playerSlot.defId === 'roll' ||
                          playerSlot.defId === 'dash_step' ||
                          playerSlot.defId === 'luminous_step') && (
                          <div className="mt-1.5 landscape-phone:mt-0.5 flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`第 ${beatIdx + 1} 拍向左移动`}
                              onClick={() => onUpdateSlot(beatIdx, { direction: -1 })}
                              className={`flex-1 py-0.5 landscape-phone:py-0 text-[11px] landscape-phone:text-[10px] flex items-center justify-center gap-0.5 border cursor-pointer ${
                                tutorialHighlight?.kind === 'beat_direction' &&
                                tutorialHighlight.beatIndex === beatIdx &&
                                tutorialHighlight.direction === -1
                                  ? 'bg-[#2a3f5c] border-[#F8D46B] text-[#fef08a] ring-2 ring-[#F8D46B]'
                                  : playerSlot.direction === -1
                                    ? 'bg-[#21354f] border-[#7DD3FC] text-[#e0f2fe]'
                                    : 'bg-[#101723] border-[#28384d] text-[#7f94ad] hover:text-[#cbd5e1]'
                              }`}
                            >
                              <ArrowLeft className="w-3 h-3" /> 左
                            </button>
                            <button
                              type="button"
                              aria-label={`第 ${beatIdx + 1} 拍向右移动`}
                              onClick={() => onUpdateSlot(beatIdx, { direction: 1 })}
                              className={`flex-1 py-0.5 landscape-phone:py-0 text-[11px] landscape-phone:text-[10px] flex items-center justify-center gap-0.5 border cursor-pointer ${
                                tutorialHighlight?.kind === 'beat_direction' &&
                                tutorialHighlight.beatIndex === beatIdx &&
                                tutorialHighlight.direction === 1
                                  ? 'bg-[#2a3f5c] border-[#F8D46B] text-[#fef08a] ring-2 ring-[#F8D46B]'
                                  : playerSlot.direction === 1
                                    ? 'bg-[#21354f] border-[#7DD3FC] text-[#e0f2fe]'
                                    : 'bg-[#101723] border-[#28384d] text-[#7f94ad] hover:text-[#cbd5e1]'
                              }`}
                            >
                              右 <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>
                        )}

                      {/* Inline Optional Backstep Toggle for Gale Blade (`疾风刃`) */}
                      {!isExecuting && playerSlot.defId === 'gale_blade' && (
                        <div className="mt-1.5 landscape-phone:mt-0.5 flex items-center gap-1">
                          <button
                            type="button"
                            data-testid={`gale-stay-${beatIdx + 1}`}
                            aria-label={`第 ${beatIdx + 1} 拍疾风刃命中原地`}
                            onClick={() => onUpdateSlot(beatIdx, { backstepOnHit: false })}
                            className={`flex-1 py-0.5 landscape-phone:py-0 text-[11px] landscape-phone:text-[10px] flex items-center justify-center border cursor-pointer ${
                              !playerSlot.backstepOnHit
                                ? 'bg-[#1a332d] border-[#6CE0B3] text-[#d1fae5]'
                                : 'bg-[#101723] border-[#28384d] text-[#7f94ad] hover:text-[#cbd5e1]'
                            }`}
                          >
                            原地
                          </button>
                          <button
                            type="button"
                            data-testid={`gale-backstep-${beatIdx + 1}`}
                            aria-label={`第 ${beatIdx + 1} 拍疾风刃命中后退一格`}
                            onClick={() => onUpdateSlot(beatIdx, { backstepOnHit: true })}
                            className={`flex-1 py-0.5 landscape-phone:py-0 text-[11px] landscape-phone:text-[10px] flex items-center justify-center border cursor-pointer ${
                              playerSlot.backstepOnHit
                                ? 'bg-[#1a332d] border-[#6CE0B3] text-[#d1fae5]'
                                : 'bg-[#101723] border-[#28384d] text-[#7f94ad] hover:text-[#cbd5e1]'
                            }`}
                          >
                            命中退1格
                          </button>
                        </div>
                      )}

                      {/* Inline Step Choice Toggle for Gale Cascade (`疾风连咏`) */}
                      {!isExecuting && playerSlot.defId === 'gale_cascade' && (
                        <div className="mt-1.5 landscape-phone:mt-0.5 flex items-center gap-1">
                          {(
                            [
                              { val: -1 as const, label: '后退1格' },
                              { val: 0 as const, label: '原地' },
                              { val: 1 as const, label: '前迈1格' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.val}
                              type="button"
                              onClick={() => onUpdateSlot(beatIdx, { stepChoice: opt.val })}
                              className={`flex-1 py-0.5 landscape-phone:py-0 text-[10px] landscape-phone:text-[9px] flex items-center justify-center border cursor-pointer ${
                                (playerSlot.stepChoice ?? 0) === opt.val
                                  ? 'bg-[#1a332d] border-[#6CE0B3] text-[#d1fae5]'
                                  : 'bg-[#101723] border-[#28384d] text-[#7f94ad] hover:text-[#cbd5e1]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Inline Target Tile Controls for Thunder Strike */}
                      {!isExecuting &&
                        playerSlot.defId === 'thunder_strike' &&
                        playerSlot.part === 2 && (
                          <div className="mt-1.5 landscape-phone:mt-0.5 flex items-center justify-between gap-1 text-[11px] landscape-phone:text-[10px]">
                            <button
                              type="button"
                              aria-label="落雷目标左移一格"
                              onClick={() =>
                                onUpdateSlot(beatIdx, {
                                  targetTile: Math.max(
                                    terrainBounds.minTile,
                                    (playerSlot.targetTile ?? 7) - 1
                                  ),
                                })
                              }
                              className="px-1.5 py-0.5 bg-[#151f2e] border border-[#3a4d66] text-[#F8D46B] hover:bg-[#1e2c42] cursor-pointer"
                            >
                              ←
                            </button>
                            <span className="font-mono-num text-[#F8D46B]">
                              落雷 {playerSlot.targetTile ?? 7}~
                              {Math.min(terrainBounds.maxTile, (playerSlot.targetTile ?? 7) + 1)} 格
                            </span>
                            <button
                              type="button"
                              aria-label="落雷目标右移一格"
                              onClick={() =>
                                onUpdateSlot(beatIdx, {
                                  targetTile: Math.min(
                                    terrainBounds.maxTile - 1,
                                    (playerSlot.targetTile ?? 7) + 1
                                  ),
                                })
                              }
                              className="px-1.5 py-0.5 bg-[#151f2e] border border-[#3a4d66] text-[#F8D46B] hover:bg-[#1e2c42] cursor-pointer"
                            >
                              →
                            </button>
                          </div>
                        )}

                      {/* Inline Target Tile Controls for Frost Sigil & Ember Mine */}
                      {!isExecuting && isTrapSlot && (
                        <div className="mt-1.5 landscape-phone:mt-0.5 flex items-center justify-between gap-1 text-[11px] landscape-phone:text-[10px]">
                          <button
                            type="button"
                            aria-label="法阵目标左移一格"
                            onClick={() =>
                              onUpdateSlot(beatIdx, {
                                targetTile: Math.max(
                                  terrainBounds.minTile,
                                  (playerSlot.targetTile ?? 5) - 1
                                ),
                              })
                            }
                            className="px-1.5 py-0.5 bg-[#151f2e] border border-[#3a4d66] text-[#7DD3FC] hover:bg-[#1e2c42] cursor-pointer"
                          >
                            ←
                          </button>
                          <span
                            className="font-mono-num"
                            style={{ color: slotMeta.accentColor }}
                          >
                            {playerSlot.defId === 'ember_mine'
                              ? '地雷'
                              : playerSlot.defId === 'bulwark_stone_sigil'
                                ? '石阵'
                                : playerSlot.defId === 'sky_thunder_sigil'
                                  ? '雷阵'
                                  : playerSlot.defId === 'gale_vortex_sigil'
                                    ? '漩涡'
                                    : '法阵'}{' '}
                            第 {playerSlot.targetTile ?? 5} 格
                          </span>
                          <button
                            type="button"
                            aria-label="法阵目标右移一格"
                            onClick={() =>
                              onUpdateSlot(beatIdx, {
                                targetTile: Math.min(
                                  terrainBounds.maxTile,
                                  (playerSlot.targetTile ?? 5) + 1
                                ),
                              })
                            }
                            className="px-1.5 py-0.5 bg-[#151f2e] border border-[#3a4d66] text-[#7DD3FC] hover:bg-[#1e2c42] cursor-pointer"
                          >
                            →
                          </button>
                        </div>
                      )}

                      {/* Inline Target Tile Controls for Blood Nun Crosses, Sanctuary Blink & Divine Retribution */}
                      {!isExecuting && isCrossTargetSlot && (
                        <div className="mt-1.5 landscape-phone:mt-0.5 flex items-center justify-between gap-1 text-[11px] landscape-phone:text-[10px]">
                          <button
                            type="button"
                            aria-label="十字架目标左移一格"
                            onClick={() =>
                              onUpdateSlot(beatIdx, {
                                targetTile: Math.max(
                                  terrainBounds.minTile,
                                  (playerSlot.targetTile ?? 5) - 1
                                ),
                              })
                            }
                            className="px-1.5 py-0.5 bg-[#151f2e] border border-[#3a4d66] text-[#6ee7b7] hover:bg-[#1e2c42] cursor-pointer"
                          >
                            ←
                          </button>
                          <span
                            className="font-mono-num"
                            style={{ color: slotMeta.accentColor }}
                          >
                            {playerSlot.defId === 'sanctuary_blink'
                              ? '瞬移'
                              : playerSlot.defId === 'divine_retribution'
                                ? '天罚'
                                : '立碑'}{' '}
                            第 {playerSlot.targetTile ?? 5} 格
                          </span>
                          <button
                            type="button"
                            aria-label="十字架目标右移一格"
                            onClick={() =>
                              onUpdateSlot(beatIdx, {
                                targetTile: Math.min(
                                  terrainBounds.maxTile,
                                  (playerSlot.targetTile ?? 5) + 1
                                ),
                              })
                            }
                            className="px-1.5 py-0.5 bg-[#151f2e] border border-[#3a4d66] text-[#6ee7b7] hover:bg-[#1e2c42] cursor-pointer"
                          >
                            →
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={isExecuting}
                      aria-label={`排入第 ${beatIdx + 1} 拍`}
                      onClick={() => onClickBeat(beatIdx)}
                      className={`w-full h-full min-h-[40px] sm:min-h-[50px] landscape-phone:min-h-[26px] flex flex-col items-center justify-center border border-dashed text-center transition-colors ${
                        canClickTarget
                          ? 'border-[#D4AF6A] text-[#F8D46B] bg-[#1b273a]/60 cursor-pointer'
                          : 'border-[#27364c] text-[#667b94] hover:border-[#496182] hover:text-[#9eb4cc] cursor-pointer'
                      } disabled:cursor-default`}
                    >
                      <span className="text-[11px] sm:text-xs landscape-phone:text-[10px] font-medium px-1">
                        {canClickTarget
                          ? isTwoBeatCard && quickcastHere
                            ? `速咏·第${beatIdx + 1}拍`
                            : `放入第${beatIdx + 1}拍`
                          : quickcastHere
                            ? '速咏就绪'
                            : '空拍·回1韧'}
                      </span>
                    </button>
                  )}
                </div>

                {/* PER-BEAT POSITION & DAMAGE FORECAST FOOTER */}
                {!isExecuting && turnForecast && (() => {
                  const bf = turnForecast.perBeat[beatIdx];
                  if (!bf) {
                    return (
                      <div
                        data-testid={`beat-forecast-${beatIdx + 1}`}
                        className="px-2 py-1 border-t border-[#1d2a3d] bg-[#0b1019] text-[10px] font-mono-num text-[#6f849d] text-center"
                      >
                        战局已于前拍终结
                      </div>
                    );
                  }
                  const pMoved = bf.playerPosBefore !== bf.playerPosAfter;
                  const bMoved = bf.bossPosBefore !== bf.bossPosAfter;
                  const outcomes: Array<{ text: string; color: string }> = [];
                  if (bf.bossDiesHere) {
                    outcomes.push({ text: '斩杀!', color: '#F8D46B' });
                  } else if (bf.dmgToBoss > 0) {
                    outcomes.push({ text: `攻-${bf.dmgToBoss}`, color: '#F8D46B' });
                  }
                  if (bf.bossStaggersHere) {
                    outcomes.push({ text: '破防!', color: '#7DD3FC' });
                  }
                  if (bf.parriedHere) {
                    outcomes.push({ text: '弹反!', color: '#F8D46B' });
                  } else if (bf.dodgedHere) {
                    outcomes.push({ text: '闪避', color: '#7DD3FC' });
                  }
                  if (bf.healPlayer > 0) {
                    outcomes.push({ text: `回+${bf.healPlayer}`, color: '#6ee7b7' });
                  }
                  if (bf.playerDiesHere) {
                    outcomes.push({ text: '致命!', color: '#f87171' });
                  } else if (bf.dmgToPlayer > 0) {
                    outcomes.push({ text: `受-${bf.dmgToPlayer}`, color: '#f87171' });
                  }
                  if (bf.playerStaggersHere) {
                    outcomes.push({ text: '破韧!', color: '#fb923c' });
                  }
                  if (bf.playerCancelled && outcomes.length === 0) {
                    outcomes.push({ text: '被打断', color: '#fb923c' });
                  } else if (bf.bossCancelled && outcomes.length === 0) {
                    outcomes.push({ text: '敌硬直', color: '#7DD3FC' });
                  }

                  return (
                    <div
                      data-testid={`beat-forecast-${beatIdx + 1}`}
                      className="px-1.5 sm:px-2 py-0.5 sm:py-1 border-t border-[#1d2a3d] bg-[#0b1019] flex items-center justify-between gap-1 text-[9px] sm:text-[10px] font-mono-num"
                    >
                      <div className="flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0">
                        <span className={pMoved ? 'text-[#F8D46B] font-semibold' : 'text-[#9eb4cc]'}>
                          我{pMoved ? `${bf.playerPosBefore}→${bf.playerPosAfter}` : bf.playerPosAfter}
                        </span>
                        <span className="text-[#465973] hidden sm:inline">·</span>
                        <span className={bMoved ? 'text-[#7DD3FC] font-semibold' : 'text-[#7f95ae]'}>
                          敌{bMoved ? `${bf.bossPosBefore}→${bf.bossPosAfter}` : bf.bossPosAfter}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 sm:gap-1.5 whitespace-nowrap truncate justify-end">
                        {outcomes.length === 0 ? (
                          <span className="text-[#5e738c]">无伤</span>
                        ) : (
                          outcomes.map((o, idx) => (
                            <span key={idx} className="font-bold" style={{ color: o.color }}>
                              {o.text}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            );
          })}
        </div>
        </div>

        {/* ACTION RAIL: HORIZONTAL BAR ON MOBILE PORTRAIT (< md), RIGHT RAIL ON LANDSCAPE & DESKTOP (>= md or landscape-phone) */}
        <div className="w-full md:w-[172px] lg:w-[218px] landscape-phone:w-[128px] shrink-0 flex flex-row md:flex-col landscape-phone:flex-col justify-between gap-1.5 sm:gap-2 landscape-phone:gap-1">
          <div className="flex items-stretch gap-1.5 sm:gap-2 landscape-phone:gap-1 shrink-0 md:w-full landscape-phone:w-full">
            {/* Independent Elemental Flask Button (Not in Deck, 2 Beats) */}
            <button
              type="button"
              data-testid="flask-btn"
              disabled={isExecuting || remainingFlasks <= 0}
              draggable={!isExecuting && remainingFlasks > 0}
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', 'flask');
              }}
              onClick={onSelectFlask}
              aria-label={`元素瓶 剩余 ${remainingFlasks} 次`}
              className={`min-h-[40px] landscape-phone:min-h-[32px] md:flex-1 landscape-phone:flex-1 px-2.5 landscape-phone:px-1.5 py-1.5 landscape-phone:py-1 border text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                selection?.kind === 'flask'
                  ? 'bg-[#332412] border-[#F59E0B] text-[#FDE68A]'
                  : !isExecuting && tutorialHighlight?.kind === 'flask'
                    ? 'bg-[#2d2111] border-[#F8D46B] text-[#FEF08A] ring-2 ring-[#F8D46B]'
                    : 'bg-[#171c26] hover:bg-[#222938] border-[#6b5328] text-[#F5C451]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs landscape-phone:text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap">
                  <FlaskConical className="w-3.5 h-3.5 landscape-phone:w-3 landscape-phone:h-3" />
                  {state.player.maxFlaskCharges <= 0 ? '已碎' : '元素瓶'}
                </span>
                <span className="font-mono-num text-xs landscape-phone:text-[11px] font-bold">
                  {state.player.maxFlaskCharges <= 0 ? '×0' : `×${remainingFlasks}`}
                </span>
              </div>
              <div className="hidden sm:block landscape-phone:hidden text-[10px] text-[#c7b084] mt-0.5 whitespace-nowrap">
                {state.player.maxFlaskCharges <= 0
                  ? '永生契约已禁用'
                  : flaskBeats === 1
                    ? `1拍瞬饮 · 回 ${flaskHealAmount} HP`
                    : `2拍 · 回 ${flaskHealAmount} HP`}
              </div>
            </button>

            <button
              type="button"
              disabled={isExecuting || !hasAnyScheduled}
              aria-label="清空时间轴"
              title="清空时间轴"
              onClick={onClearTimeline}
              className="min-w-[40px] min-h-[40px] landscape-phone:min-w-[32px] landscape-phone:min-h-[32px] px-2.5 landscape-phone:px-1.5 bg-[#121925] hover:bg-[#1c2638] border border-[#2d3d54] text-[#9eb4cc] hover:text-[#eef4fa] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center"
            >
              <Trash2 className="w-4 h-4 landscape-phone:w-3.5 landscape-phone:h-3.5" />
            </button>
          </div>

          <button
            type="button"
            data-testid={stepPromptLabel ? 'timeline-continue-btn' : 'execute-turn-btn'}
            disabled={isExecuting && !stepPromptLabel}
            onClick={stepPromptLabel && onAdvanceStep ? onAdvanceStep : onExecuteTurn}
            className={`flex-1 md:flex-none md:w-full landscape-phone:flex-1 landscape-phone:w-full min-h-[40px] landscape-phone:min-h-[34px] py-2 sm:py-2.5 landscape-phone:py-1 px-3 landscape-phone:px-2 active:translate-y-px disabled:opacity-50 disabled:cursor-not-allowed font-bold text-xs sm:text-sm landscape-phone:text-xs tracking-[0.08em] sm:tracking-[0.1em] landscape-phone:tracking-[0.05em] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              stepPromptLabel
                ? 'bg-[#F8D46B] hover:bg-[#fde68a] text-[#090d14] ring-1 ring-[#fef08a]/70'
                : !isExecuting && tutorialHighlight?.kind === 'execute'
                  ? 'bg-[#F8D46B] hover:bg-[#fde68a] text-[#090d14] ring-2 ring-[#fef08a]'
                  : 'bg-[#D4AF6A] hover:bg-[#e1be7c] text-[#090d14]'
            }`}
          >
            <Play className="w-4 h-4 landscape-phone:w-3.5 landscape-phone:h-3.5 fill-current shrink-0" />
            <span>
              {stepPromptLabel
                ? stepPromptLabel.replace(' [Space]', '')
                : isExecuting
                  ? '结算中...'
                  : '开始结算'}
            </span>
            {!isExecuting && !stepPromptLabel && (
              <span className="hidden lg:inline landscape-phone:hidden">[Space]</span>
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
