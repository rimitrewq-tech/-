import React from 'react';
import { Info, Layers, Play, Sparkles, X } from 'lucide-react';
import {
  ARCHETYPE_META,
  BETWEEN_STAGE_HEAL,
  CARD_DEFINITIONS,
  ELEMENT_META,
  getEffectiveCardDef,
} from '../game/cards';
import {
  getRelicDisplayForHero,
  RELIC_DEFINITIONS,
  RELIC_RARITY_META,
  aggregateRelicEffects,
} from '../game/relics';
import type { BattleStats, CardDefId, CardInstance, HeroId, RunState } from '../game/types';
import { RelicIconSvg } from './RelicBadge';

function getCardTopColor(defId: CardDefId): string {
  const def = CARD_DEFINITIONS[defId];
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

function getCardCategoryLabel(defId: CardDefId): string {
  const def = CARD_DEFINITIONS[defId];
  if (def.categoryLabel) return def.categoryLabel;
  if (def.dualBeatSwordMagic) return '剑术/魔法';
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

interface RewardDraftModalProps {
  run: RunState;
  clearedEnemyName: string;
  clearedEnemyQuote?: string;
  currentPlayerHp: number;
  stats: BattleStats;
  hasReplayLog: boolean;
  onPickCard: (defId: CardDefId) => void;
  onSkip: () => void;
  onOpenDeck: () => void;
  onReplayBattle: () => void;
  onInspectCard: (defId: CardDefId) => void;
}

export const RewardDraftModal: React.FC<RewardDraftModalProps> = ({
  run,
  clearedEnemyName,
  clearedEnemyQuote,
  currentPlayerHp,
  stats,
  hasReplayLog,
  onPickCard,
  onSkip,
  onOpenDeck,
  onReplayBattle,
  onInspectCard,
}) => {
  const choices = run.rewardChoices ?? [];
  const relicMods = aggregateRelicEffects(run.relics);
  const healAmt = BETWEEN_STAGE_HEAL + relicMods.betweenBattleHealBonus;
  const healedHp = Math.min(run.playerMaxHp, currentPlayerHp + healAmt);
  const droppedRelic = run.pendingRewardRelic
    ? getRelicDisplayForHero(run.pendingRewardRelic, run.heroId ?? 'spellblade') ??
      RELIC_DEFINITIONS[run.pendingRewardRelic]
    : undefined;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="战后三选一进阶卡"
      data-testid="reward-draft-modal"
      className="fixed inset-0 z-50 bg-[#05080e]/90 flex items-center justify-center p-3 sm:p-4 landscape-phone:p-2 safe-px"
    >
      <div className="w-full max-w-[960px] bg-[#0b111b] border border-[#3f536e] p-4 sm:p-6 md:p-7 landscape-phone:p-3 text-[#dde6f0] shadow-2xl max-h-[92dvh] landscape-phone:max-h-[96dvh] overflow-y-auto">
        {/* Top Banner */}
        <div className="flex flex-wrap items-baseline justify-between gap-3 landscape-phone:gap-2 pb-4 landscape-phone:pb-2 border-b border-[#223045]">
          <div>
            <div className="text-xs landscape-phone:text-[10px] tracking-[0.18em] text-[#D4AF6A] font-semibold">
              {droppedRelic ? '精英强敌已讨伐 · 护符与战利品抉择' : '北境遭遇战已讨伐 · 战利品抉择'}
            </div>
            <h2 className="mt-1 landscape-phone:mt-0 font-display text-2xl md:text-3xl landscape-phone:text-lg font-bold tracking-[0.08em] text-[#eef4fa]">
              已斩落「{clearedEnemyName}」
            </h2>
            {clearedEnemyQuote && (
              <p className="mt-1.5 landscape-phone:hidden text-xs italic text-[#9eb4cc] max-w-[520px]">
                “{clearedEnemyQuote}”
              </p>
            )}
          </div>
          <div className="text-right text-xs landscape-phone:text-[10px] text-[#9eb4cc] space-y-1 landscape-phone:space-y-0 font-mono-num">
            <div>
              本战 {stats.turns} 回合 · 造成 {stats.damageDealt} 伤 · 破防 {stats.bossStaggers} 次
            </div>
            <div className="text-[#7DD3FC]">
              战后整备：HP {currentPlayerHp} → {healedHp}/{run.playerMaxHp} · 元素瓶补满
            </div>
          </div>
        </div>

        {/* Elite Relic Drop Banner */}
        {droppedRelic && (
          <div
            data-testid="elite-relic-drop-banner"
            className="mt-4 landscape-phone:mt-2 bg-[#131b29] border border-[#D4AF6A]/80 px-4 landscape-phone:px-2.5 py-3 landscape-phone:py-1.5 flex items-center gap-3.5 landscape-phone:gap-2"
          >
            <div className="w-10 h-10 landscape-phone:w-7 landscape-phone:h-7 bg-[#0c121d] border border-[#D4AF6A] flex items-center justify-center shrink-0">
              <RelicIconSvg iconKey={droppedRelic.iconKey} className="w-5 h-5 landscape-phone:w-4 landscape-phone:h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2 text-xs landscape-phone:text-[11px]">
                <span className="font-semibold text-[#F8D46B]">已获得精英护符</span>
                <span aria-hidden="true" className="text-[#4a607a]">
                  ·
                </span>
                <span className="font-display text-sm landscape-phone:text-xs font-bold text-[#eef4fa]">
                  {droppedRelic.name}
                </span>
                <span
                  className="text-[11px] landscape-phone:text-[10px]"
                  style={{ color: RELIC_RARITY_META[droppedRelic.rarity].color }}
                >
                  {RELIC_RARITY_META[droppedRelic.rarity].label}
                </span>
              </div>
              <p className="mt-0.5 text-xs landscape-phone:text-[10px] text-[#cbd5e1] landscape-phone:line-clamp-1">
                {droppedRelic.description}
              </p>
            </div>
          </div>
        )}

        {/* Instruction */}
        <div className="mt-4 landscape-phone:mt-2 flex flex-wrap items-center justify-between gap-2 text-xs landscape-phone:text-[10px] text-[#a8bacf]">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 landscape-phone:w-3 landscape-phone:h-3 text-[#D4AF6A]" />
            <span>从 3 张北境进阶秘传中择 1 张加入牌库（或跳过以维持精简牌组）</span>
          </div>
          <div className="text-[#9eb4cc] landscape-phone:hidden">完成后返回北境远征路线图择路前行</div>
        </div>

        {/* 3-Pick-1 Cards Grid */}
        <div className="mt-5 landscape-phone:mt-2 grid grid-cols-1 md:grid-cols-3 landscape-phone:grid-cols-3 gap-4 landscape-phone:gap-2">
          {choices.map((defId) => {
            const def = CARD_DEFINITIONS[defId];
            const topColor = getCardTopColor(defId);
            const rangeText =
              def.minRange !== undefined && def.maxRange !== undefined
                ? `${def.minRange}~${def.maxRange}格`
                : def.placesCross
                  ? def.crossPlaceMode === 'self_or_adjacent'
                    ? '自身/邻1格'
                    : `前${def.crossMinDist ?? 1}~${def.crossMaxDist ?? 4}格`
                  : def.blinkToCross
                    ? '任意十字架'
                    : def.divineRetribution
                      ? '前方1~5格'
                      : def.detonatesAllSigilsAndResonates
                        ? '全场'
                        : def.placesTrap
                          ? `布阵 ${def.trapMinDist ?? 0}~${def.trapMaxDist ?? 4}格`
                          : def.vaultBehind
                            ? '1~2 格'
                            : def.moveDistance
                              ? `左/右 ${def.moveDistance} 格`
                              : '自身';

            return (
              <div
                key={defId}
                className="group bg-[#101723] hover:bg-[#162133] border border-[#2d3e56] hover:border-[#D4AF6A] transition-all duration-150 hover:-translate-y-1 flex flex-col justify-between"
              >
                <button
                  type="button"
                  data-testid={`reward-card-${defId}`}
                  onClick={() => onPickCard(defId)}
                  className="text-left flex-1 flex flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7DD3FC]"
                >
                  {/* Dual or single top color hairline */}
                  {def.dualElements && def.dualElements.length === 2 ? (
                    <div
                      className="h-1 w-full"
                      style={{
                        background: `linear-gradient(90deg, ${ELEMENT_META[def.dualElements[0]].color} 0%, ${ELEMENT_META[def.dualElements[1]].color} 100%)`,
                      }}
                    />
                  ) : (
                    <div className="h-1 w-full" style={{ backgroundColor: topColor }} />
                  )}

                  <div className="p-4 landscape-phone:p-2.5 flex-1">
                    {/* Category, Range & Beat Cost */}
                    <div className="flex items-center justify-between gap-1.5 text-xs landscape-phone:text-[10px]">
                      <div className="flex items-center gap-1 text-[#8ba0b8] min-w-0 truncate">
                        <span className="font-semibold shrink-0" style={{ color: topColor }}>
                          {getCardCategoryLabel(defId)}
                        </span>
                        {def.rarity === 'rare' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#F8D46B] font-semibold shrink-0">稀有</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num truncate">{rangeText}</span>
                      </div>
                      <span className="font-mono-num font-bold text-[#D4AF6A] shrink-0">
                        {def.beats} 拍
                      </span>
                    </div>

                    {/* Card Name */}
                    <h3 className="mt-2 landscape-phone:mt-1 font-display text-xl landscape-phone:text-sm font-bold text-[#eef4fa] group-hover:text-[#F8D46B] transition-colors">
                      {def.name}
                    </h3>

                    <div className="my-3 landscape-phone:my-1.5 h-px bg-[#1f2c40]" />

                    {/* Full Mechanics Description */}
                    <p className="text-xs landscape-phone:text-[10px] leading-relaxed text-[#c6d4e5] min-h-[64px] landscape-phone:min-h-[38px]">
                      {def.description}
                    </p>
                  </div>
                </button>

                <div className="px-4 landscape-phone:px-2.5 py-2.5 landscape-phone:py-1.5 bg-[#0c121c] border-t border-[#202d40] flex items-center justify-between text-xs landscape-phone:text-[10px] gap-2">
                  <button
                    type="button"
                    aria-label={`查看${def.name}详情与词条提示`}
                    onClick={() => onInspectCard(defId)}
                    className="flex items-center gap-1 text-[#8ba0b8] hover:text-[#7DD3FC] cursor-pointer"
                  >
                    <Info className="w-3.5 h-3.5 landscape-phone:w-3 landscape-phone:h-3" />
                    <span>词条详情</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onPickCard(defId)}
                    className="font-semibold text-[#D4AF6A] hover:text-[#fde68a] cursor-pointer"
                  >
                    收入牌库 →
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Utility Actions */}
        <div className="mt-6 landscape-phone:mt-2.5 pt-4 landscape-phone:pt-2 border-t border-[#223045] flex flex-wrap items-center justify-between gap-3 landscape-phone:gap-2">
          <div className="flex items-center gap-2.5 landscape-phone:gap-1.5">
            <button
              type="button"
              onClick={onOpenDeck}
              className="px-4 landscape-phone:px-2.5 py-2 landscape-phone:py-1 bg-[#131c2b] hover:bg-[#1b273b] border border-[#334660] text-xs landscape-phone:text-[10px] text-[#cbd5e1] flex items-center gap-1.5 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-[#7DD3FC]" />
              查看牌库（{run.masterDeck.length} 张）
            </button>

            {hasReplayLog && (
              <button
                type="button"
                data-testid="reward-replay-btn"
                onClick={onReplayBattle}
                className="px-4 landscape-phone:px-2.5 py-2 landscape-phone:py-1 bg-[#16273c] hover:bg-[#1e3552] border border-[#7DD3FC]/70 text-xs landscape-phone:text-[10px] font-semibold text-[#e0f2fe] flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current text-[#7DD3FC]" />
                一键精彩回放
              </button>
            )}
          </div>

          <button
            type="button"
            data-testid="skip-reward-btn"
            onClick={onSkip}
            className="px-5 landscape-phone:px-3 py-2 landscape-phone:py-1 bg-transparent hover:bg-[#162030] border border-[#3a4d66] text-xs landscape-phone:text-[10px] font-medium text-[#b7c7d9] hover:text-[#eef4fa] cursor-pointer"
          >
            跳过选牌，返回远征路线图
          </button>
        </div>
      </div>
    </div>
  );
};

interface DeckModalProps {
  deck: CardInstance[];
  heroId?: HeroId;
  onInspectCard: (defId: CardDefId) => void;
  onClose: () => void;
}

export const DeckModal: React.FC<DeckModalProps> = ({
  deck,
  heroId = 'spellblade',
  onInspectCard,
  onClose,
}) => {
  // Group identical CardDefId + upgraded pairs preserving order (upgraded & advanced cards highlighted first)
  const grouped = React.useMemo(() => {
    const map = new Map<string, { defId: CardDefId; upgraded: boolean; count: number }>();
    for (const c of deck) {
      const upgraded = Boolean(c.upgraded);
      const key = `${c.defId}|${upgraded ? '1' : '0'}`;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { defId: c.defId, upgraded, count: 1 });
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      if (a.upgraded !== b.upgraded) return a.upgraded ? -1 : 1;
      const aAdv = CARD_DEFINITIONS[a.defId].archetype !== 'starter' ? 0 : 1;
      const bAdv = CARD_DEFINITIONS[b.defId].archetype !== 'starter' ? 0 : 1;
      return aAdv - bAdv;
    });
  }, [deck]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="当前牌库"
      data-testid="deck-modal"
      className="fixed inset-0 z-50 bg-[#05080e]/86 flex items-center justify-center p-3 sm:p-4 landscape-phone:p-2 safe-px"
    >
      <div className="w-full max-w-[780px] bg-[#0c121c] border border-[#3a4d66] p-4 sm:p-6 landscape-phone:p-3 text-[#dde6f0] shadow-2xl max-h-[90dvh] landscape-phone:max-h-[96dvh] flex flex-col">
        <div className="flex items-center justify-between pb-3 landscape-phone:pb-2 border-b border-[#243144] shrink-0">
          <div>
            <h2 className="font-display text-xl landscape-phone:text-base font-bold tracking-wider text-[#eef4fa]">
              {heroId === 'blood_nun' ? '血誓修女牌库' : '魔剑士牌库'}
            </h2>
            <p className="text-xs landscape-phone:text-[10px] text-[#8ba0b8] mt-0.5 font-mono-num">
              共 {deck.length} 张牌 · {grouped.length} 种技法 · 点击任意卡牌查看详情与词条提示
            </p>
          </div>
          <button
            type="button"
            aria-label="关闭牌库"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-[#9eb4cc] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 landscape-phone:mt-2 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 landscape-phone:grid-cols-3 gap-2.5 landscape-phone:gap-2 overflow-y-auto pr-1">
          {grouped.map(({ defId, upgraded, count }) => {
            const def = getEffectiveCardDef(defId, upgraded);
            const arch = ARCHETYPE_META[def.archetype];
            const topColor = getCardTopColor(defId);
            const key = `${defId}${upgraded ? '_plus' : ''}`;
            return (
              <button
                key={key}
                type="button"
                data-testid={`deck-card-${key}`}
                onClick={() => onInspectCard(defId)}
                className={`text-left bg-[#111927] hover:bg-[#172235] border transition-colors flex flex-col justify-between cursor-pointer ${
                  upgraded
                    ? 'border-[#34d399]/55 hover:border-[#6ee7b7]'
                    : 'border-[#26354a] hover:border-[#D4AF6A]'
                }`}
              >
                <div className="h-[3px] w-full" style={{ backgroundColor: topColor }} />
                <div className="p-3 w-full">
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={`font-display text-sm font-bold ${
                        upgraded ? 'text-[#6ee7b7]' : 'text-[#eef4fa]'
                      }`}
                    >
                      {def.name}
                    </span>
                    <span className="font-mono-num text-xs font-bold text-[#D4AF6A]">
                      ×{count}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] flex items-center gap-1.5 text-[#8ba0b8]">
                    <span style={{ color: topColor }}>{getCardCategoryLabel(defId)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{def.beats}拍</span>
                    {def.archetype !== 'starter' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span style={{ color: arch.color }}>{arch.name}</span>
                      </>
                    )}
                  </div>
                  <p className="mt-1.5 text-[11px] leading-snug text-[#b3c3d6]">
                    {def.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
