import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Dices, Info } from 'lucide-react';
import {
  ARCHETYPE_META,
  ELEMENT_META,
  getEffectiveCardForInstance,
} from '../game/cards';
import { isCardScheduled, isQuickcastReadyAtBeat } from '../game/engine';
import { aggregateRelicEffects } from '../game/relics';
import type { BattleState, CardDefId, CardInstance, Direction, SacredRelicState } from '../game/types';
import type { SelectionIntent } from './TimelineBar';

interface HandDockProps {
  state: BattleState;
  isExecuting: boolean;
  selection: SelectionIntent | null;
  tutorialHighlightDefId?: CardDefId | null;
  onSelectCard: (card: CardInstance) => void;
  onQuickSlotCard: (card: CardInstance) => void;
  onSelectSidestep: (card: CardInstance, dir: Direction) => void;
  onInspectCard: (defId: CardDefId) => void;
  onMulligan?: (cardInstanceIds: string[]) => void;
}

function getCategoryTopColor(card: CardInstance, sacredRelic?: SacredRelicState | null): string {
  const def = getEffectiveCardForInstance(card, sacredRelic);
  if (def.dualElements && def.dualElements.length > 0) {
    return ELEMENT_META[def.dualElements[0]].color;
  }
  if (def.element) return ELEMENT_META[def.element].color;
  if (def.category === 'blood') return '#F43F5E';
  if (def.category === 'cross') return '#34D399';
  if (def.category === 'relic_art') return '#F59E0B';
  if (def.category === 'power') return '#C084FC';
  if (def.category === 'magic') return '#A78BFA';
  if (def.category === 'sword') return '#CBD5E1';
  if (def.category === 'action') return '#7DD3FC';
  return '#F8D46B';
}

function getCategoryLabel(card: CardInstance, sacredRelic?: SacredRelicState | null): string {
  const def = getEffectiveCardForInstance(card, sacredRelic);
  if (def.categoryLabel) return def.categoryLabel;
  if (def.forgedSpellblade || def.dualBeatSwordMagic) return '剑术/魔法';
  if (def.dualElements && def.dualElements.length === 2) {
    return `魔法·${ELEMENT_META[def.dualElements[0]].name}/${ELEMENT_META[def.dualElements[1]].name}`;
  }
  if (def.element) return `魔法·${ELEMENT_META[def.element].name}`;
  if (def.category === 'blood') return '血祭';
  if (def.category === 'cross') return '十字架';
  if (def.category === 'relic_art') return '圣器';
  if (def.category === 'power') return '能力·消耗';
  if (def.category === 'magic') return '魔法·无';
  if (def.category === 'sword') return '剑术';
  if (def.category === 'action') return '动作';
  return '姿态';
}

export const HandDock: React.FC<HandDockProps> = ({
  state,
  isExecuting,
  selection,
  tutorialHighlightDefId,
  onSelectCard,
  onQuickSlotCard,
  onSelectSidestep,
  onInspectCard,
  onMulligan,
}) => {
  const [mulliganMode, setMulliganMode] = useState(false);
  const [mulliganSelected, setMulliganSelected] = useState<string[]>([]);

  const anyQuickcastOpen = state.timeline.some(
    (slot, b) => slot === null && isQuickcastReadyAtBeat(state.timeline, b)
  );
  const relicMods = aggregateRelicEffects(state.activeRelics);
  const magnetBootsActive = relicMods.magnetSidestep;
  const canMulligan =
    Boolean(relicMods.freeMulliganOncePerTurn) &&
    !state.mulliganUsedThisTurn &&
    !isExecuting &&
    Boolean(onMulligan);

  return (
    <section
      aria-label="手牌区"
      className="w-full bg-[#080c13] border-t border-[#1e2a3b] px-2 sm:px-4 landscape-phone:px-2 safe-px pt-1.5 sm:py-2.5 landscape-phone:py-1 safe-pb shrink-0"
    >
      <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row landscape-phone:flex-row items-stretch gap-1.5 md:gap-3 landscape-phone:gap-1.5">
        {/* COMPACT MOBILE PORTRAIT HEADER (< md and not landscape-phone) */}
        <div className="flex md:hidden landscape-phone:hidden items-center justify-between gap-2 text-[11px] px-0.5">
          <div className="flex items-center gap-2 font-mono-num text-[#7f94ad]">
            <span className="font-sans font-semibold text-[#cbd5e1]">手牌 {state.hand.length}</span>
            <span>牌库 {state.drawPile.length}</span>
            <span>弃牌 {state.discardPile.length}</span>
            {(state.exhaustPile?.length ?? 0) > 0 && (
              <span className="text-[#c084fc]">耗 {state.exhaustPile.length}</span>
            )}
          </div>
          {canMulligan ? (
            mulliganMode ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  data-testid="confirm-mulligan-btn-mobile"
                  disabled={mulliganSelected.length === 0}
                  onClick={() => {
                    if (mulliganSelected.length > 0) onMulligan?.(mulliganSelected);
                    setMulliganMode(false);
                    setMulliganSelected([]);
                  }}
                  className="px-2 py-0.5 bg-[#D4AF6A] disabled:opacity-40 text-[#090d14] font-bold text-[10px]"
                >
                  重抽({mulliganSelected.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMulliganMode(false);
                    setMulliganSelected([]);
                  }}
                  className="px-1.5 py-0.5 bg-[#121a28] border border-[#2d3e57] text-[10px] text-[#9eb4cc]"
                >
                  取消
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-testid="open-mulligan-btn-mobile"
                onClick={() => {
                  setMulliganMode(true);
                  setMulliganSelected([]);
                }}
                className="px-2 py-0.5 bg-[#162133] border border-[#D4AF6A]/70 text-[#F8D46B] text-[10px] font-semibold flex items-center gap-1"
              >
                <Dices className="w-3 h-3" />
                骨骰重抽
              </button>
            )
          ) : (
            <span className="text-[10px] text-[#647a94]">左右滑动选牌 · 双击快排</span>
          )}
        </div>

        {/* DESKTOP & LANDSCAPE-PHONE LEFT PILE COUNTERS & MULLIGAN CONTROL */}
        <div className="hidden md:flex landscape-phone:flex w-[136px] landscape-phone:w-[66px] shrink-0 flex-col justify-between py-1 landscape-phone:py-0.5 pr-2 landscape-phone:pr-1.5 border-r border-[#1e2a3b]">
          <div>
            <div className="text-xs landscape-phone:text-[10px] font-semibold text-[#cbd5e1]">
              <span className="landscape-phone:hidden">
                {state.player.heroId === 'blood_nun' ? '血誓修女手牌' : '魔剑士手牌'}
              </span>
              <span className="hidden landscape-phone:inline">手牌 {state.hand.length}</span>
            </div>
            <div className="mt-1 landscape-phone:mt-0.5 font-mono-num text-xs landscape-phone:text-[10px] text-[#7f94ad] space-y-0.5 landscape-phone:space-y-0">
              <div>牌库 {state.drawPile.length}</div>
              <div>弃牌 {state.discardPile.length}</div>
              {(state.exhaustPile?.length ?? 0) > 0 && (
                <div className="text-[#c084fc]">耗 {state.exhaustPile.length}</div>
              )}
            </div>
          </div>

          {canMulligan ? (
            <div className="mt-1.5 landscape-phone:mt-1 space-y-1">
              {mulliganMode ? (
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    data-testid="confirm-mulligan-btn"
                    disabled={mulliganSelected.length === 0}
                    onClick={() => {
                      if (mulliganSelected.length > 0) {
                        onMulligan?.(mulliganSelected);
                      }
                      setMulliganMode(false);
                      setMulliganSelected([]);
                    }}
                    className="w-full py-1 px-1.5 bg-[#D4AF6A] hover:bg-[#e5c27f] disabled:opacity-40 text-[#090d14] font-bold text-[11px] landscape-phone:text-[10px] cursor-pointer"
                  >
                    重抽({mulliganSelected.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMulliganMode(false);
                      setMulliganSelected([]);
                    }}
                    className="w-full py-0.5 bg-[#121a28] border border-[#2d3e57] text-[10px] text-[#9eb4cc] cursor-pointer"
                  >
                    取消
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="open-mulligan-btn"
                  onClick={() => {
                    setMulliganMode(true);
                    setMulliganSelected([]);
                  }}
                  className="w-full py-1 px-2 landscape-phone:px-1 bg-[#162133] hover:bg-[#1e2d45] border border-[#D4AF6A]/70 text-[#F8D46B] text-[11px] landscape-phone:text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Dices className="w-3 h-3 shrink-0" />
                  <span className="landscape-phone:hidden">骨骰重抽</span>
                  <span className="hidden landscape-phone:inline">重抽</span>
                </button>
              )}
            </div>
          ) : (
            <div className="text-[11px] leading-snug text-[#6c819b] landscape-phone:hidden">
              单击选中 · 双击快排 · 点 ⓘ 或右键看详情
            </div>
          )}
        </div>

        {/* HAND CARDS ROW (Horizontal touch-snap strip on mobile, flex fill on desktop) */}
        <div className="flex-1 flex items-stretch gap-2 md:gap-2.5 landscape-phone:gap-1.5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-0.5 landscape-phone:pb-0">
          {state.hand.map((card) => {
            const def = getEffectiveCardForInstance(card, state.sacredRelic);
            const arch = ARCHETYPE_META[def.archetype];
            const scheduled = isCardScheduled(state, card.instanceId);
            const isSelected =
              selection?.cardInstanceId === card.instanceId && selection.kind === 'card';
            const isSidestepSelected =
              selection?.cardInstanceId === card.instanceId && selection.kind === 'sidestep';
            const isMulliganMarked = mulliganMode && mulliganSelected.includes(card.instanceId);
            const topColor = getCategoryTopColor(card, state.sacredRelic);
            const canQuickcast = !scheduled && def.beats === 2 && anyQuickcastOpen;

            const isTutorialGuided =
              !isExecuting && !scheduled && tutorialHighlightDefId === card.defId;

            return (
              <div
                key={card.instanceId}
                data-testid={`hand-card-${card.defId}`}
                draggable={!isExecuting && !scheduled && !mulliganMode}
                onContextMenu={(e) => {
                  e.preventDefault();
                  onInspectCard(card.defId);
                }}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', `card:${card.instanceId}`);
                }}
                className={`relative w-[148px] sm:w-[164px] md:w-auto md:flex-1 md:min-w-[156px] md:max-w-[218px] landscape-phone:w-[144px] landscape-phone:min-w-[144px] landscape-phone:max-w-[172px] shrink-0 snap-start flex flex-col justify-between border transition-transform duration-150 ${
                  scheduled
                    ? 'bg-[#0b1019] border-[#1d2838] opacity-42'
                    : isMulliganMarked
                      ? 'bg-[#211b2c] border-[#F8D46B] ring-1 ring-[#F8D46B] -translate-y-1'
                      : isSelected || isSidestepSelected
                        ? 'bg-[#172233] border-[#D4AF6A] -translate-y-1'
                        : isTutorialGuided
                          ? 'bg-[#1a263a] border-[#F8D46B] ring-2 ring-[#F8D46B]/85 -translate-y-1 shadow-lg'
                          : 'bg-[#101723] hover:bg-[#151f2f] border-[#28374d] hover:border-[#4b6282]'
                }`}
              >
                {/* Top Category Color Hairline (gradient for dual-element cards) */}
                {def.dualElements && def.dualElements.length === 2 ? (
                  <div
                    className="h-[3px] w-full shrink-0"
                    style={{
                      background: `linear-gradient(90deg, ${ELEMENT_META[def.dualElements[0]].color} 0%, ${ELEMENT_META[def.dualElements[1]].color} 100%)`,
                    }}
                  />
                ) : (
                  <div className="h-[3px] w-full shrink-0" style={{ backgroundColor: topColor }} />
                )}

                {/* Card Detail Inspect Trigger (top-right, larger touch hitbox on mobile) */}
                <button
                  type="button"
                  aria-label={`查看${def.name}详情`}
                  title="查看卡牌详情与词条提示（也可右键）"
                  data-testid={`inspect-card-${card.defId}`}
                  onClick={() => onInspectCard(card.defId)}
                  className="absolute top-1 right-1 sm:top-2 sm:right-1.5 z-10 w-6 h-6 sm:w-5 sm:h-5 flex items-center justify-center text-[#7c92ad] hover:text-[#F8D46B] cursor-pointer"
                >
                  <Info className="w-3.5 h-3.5" />
                </button>

                {/* Main Card Clickable Surface */}
                <button
                  type="button"
                  disabled={isExecuting || scheduled}
                  onClick={() => {
                    if (mulliganMode) {
                      setMulliganSelected((prev) =>
                        prev.includes(card.instanceId)
                          ? prev.filter((id) => id !== card.instanceId)
                          : [...prev, card.instanceId]
                      );
                      return;
                    }
                    onSelectCard(card);
                  }}
                  onDoubleClick={() => {
                    if (!mulliganMode) onQuickSlotCard(card);
                  }}
                  className="flex-1 p-2 sm:p-2.5 landscape-phone:p-1.5 text-left flex flex-col justify-between cursor-pointer disabled:cursor-default focus-visible:outline-1 focus-visible:outline-[#7DD3FC]"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-1 pr-5">
                      <span
                        className={`font-display text-sm landscape-phone:text-xs font-bold truncate ${
                          card.mirrorCursed
                            ? 'text-[#7DD3FC]'
                            : card.frenzied
                              ? 'text-[#fca5a5]'
                              : card.upgraded
                                ? 'text-[#6ee7b7]'
                                : 'text-[#eef4fa]'
                        }`}
                      >
                        {def.name}
                      </span>
                      <span
                        className={`font-mono-num text-[11px] landscape-phone:text-[10px] font-semibold whitespace-nowrap shrink-0 ${
                          canQuickcast ? 'text-[#F5C451]' : 'text-[#D4AF6A]'
                        }`}
                      >
                        {canQuickcast ? '1拍·速咏' : `${def.beats}拍`}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] landscape-phone:text-[10px] text-[#8ba0b8] flex items-center gap-1.5 whitespace-nowrap overflow-hidden">
                      <span style={{ color: topColor }}>
                        {getCategoryLabel(card, state.sacredRelic)}
                      </span>
                      {def.rarity === 'event' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#c084fc] font-semibold">
                            {def.isSacredRelicCard ? '圣器' : '奇遇'}
                          </span>
                        </>
                      )}
                      {def.rarity === 'rare' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#F8D46B] font-semibold">稀有</span>
                        </>
                      )}
                      {card.selfDamageOnPlay && card.selfDamageOnPlay > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#f87171] font-mono-num">
                            -{card.selfDamageOnPlay}血
                          </span>
                        </>
                      )}
                      {def.chargeStopOnEnemy ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">冲锋 {def.moveDistance ?? 3} 格</span>
                        </>
                      ) : def.minRange !== undefined && def.maxRange !== undefined && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">
                            {def.minRange}~{def.maxRange}格
                          </span>
                        </>
                      )}
                      {def.remoteStrike && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>远程落雷</span>
                        </>
                      )}
                      {def.placesTrap && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">
                            布阵 {def.trapMinDist ?? 0}~{def.trapMaxDist ?? 4}格
                          </span>
                        </>
                      )}
                      {def.placesCross && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num text-[#6ee7b7]">
                            {def.crossPlaceMode === 'self_or_adjacent'
                              ? '自身/邻1格'
                              : `前${def.crossMinDist ?? 1}~${def.crossMaxDist ?? 4}格`}
                          </span>
                        </>
                      )}
                      {def.blinkToCross && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#6ee7b7]">任意十字架</span>
                        </>
                      )}
                      {def.archetype !== 'starter' &&
                        def.rarity !== 'rare' &&
                        def.rarity !== 'event' &&
                        !def.placesTrap &&
                        !def.placesCross &&
                        !def.blinkToCross &&
                        !def.remoteStrike && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate" style={{ color: arch.color }}>
                              {arch.name}
                            </span>
                          </>
                        )}
                    </div>
                  </div>

                  <p className="mt-1.5 landscape-phone:mt-0.5 text-[11px] landscape-phone:text-[10px] leading-snug text-[#b4c4d6] line-clamp-2 landscape-phone:line-clamp-1">
                    {def.description}
                  </p>
                </button>

                {/* Universal Sidestep Conversion Footer */}
                <div className="px-2 pb-1.5 pt-1 landscape-phone:px-1.5 landscape-phone:py-0.5 border-t border-[#1b2636] flex items-center justify-between gap-1">
                  {mulliganMode ? (
                    <span
                      className={`w-full text-center text-[11px] landscape-phone:text-[10px] font-semibold ${
                        isMulliganMarked ? 'text-[#F8D46B]' : 'text-[#7f94ad]'
                      }`}
                    >
                      {isMulliganMarked ? '已选重抽 ✓' : '点击标记重抽'}
                    </span>
                  ) : scheduled ? (
                    <span className="w-full text-center text-[11px] landscape-phone:text-[10px] text-[#7f94ad]">
                      已排入时间轴
                    </span>
                  ) : (
                    <>
                      <span className="text-[10px] text-[#6d829c] whitespace-nowrap">
                        {magnetBootsActive ? '磁石2格' : '垫步'}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isExecuting}
                          aria-label={`将${def.name}转为向左垫步`}
                          onClick={() => onSelectSidestep(card, -1)}
                          className={`px-2 py-1 sm:px-1.5 sm:py-0.5 landscape-phone:px-1.5 landscape-phone:py-0 text-[10px] border flex items-center gap-0.5 cursor-pointer ${
                            isSidestepSelected && selection?.direction === -1
                              ? 'bg-[#21354f] border-[#7DD3FC] text-[#e0f2fe]'
                              : 'bg-[#0c121c] border-[#29394f] text-[#9eb4cc] hover:text-white hover:border-[#567091]'
                          }`}
                        >
                          <ArrowLeft className="w-2.5 h-2.5" />左
                        </button>
                        <button
                          type="button"
                          disabled={isExecuting}
                          aria-label={`将${def.name}转为向右垫步`}
                          onClick={() => onSelectSidestep(card, 1)}
                          className={`px-2 py-1 sm:px-1.5 sm:py-0.5 landscape-phone:px-1.5 landscape-phone:py-0 text-[10px] border flex items-center gap-0.5 cursor-pointer ${
                            isSidestepSelected && selection?.direction === 1
                              ? 'bg-[#21354f] border-[#7DD3FC] text-[#e0f2fe]'
                              : 'bg-[#0c121c] border-[#29394f] text-[#9eb4cc] hover:text-white hover:border-[#567091]'
                          }`}
                        >
                          右<ArrowRight className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
