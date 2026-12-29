import React, { useEffect } from 'react';
import { BookOpen, X } from 'lucide-react';
import { ARCHETYPE_META, CARD_DEFINITIONS, ELEMENT_META, getEffectiveCardForInstance } from '../game/cards';
import { getKeywordsForCard } from '../game/keywords';
import type { CardDefId, SacredRelicState } from '../game/types';

interface CardDetailModalProps {
  defId: CardDefId;
  sacredRelic?: SacredRelicState | null;
  onClose: () => void;
}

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

export const CardDetailModal: React.FC<CardDetailModalProps> = ({ defId, sacredRelic, onClose }) => {
  const def =
    defId === 'bloodforged_sacred_relic' && sacredRelic
      ? getEffectiveCardForInstance({ instanceId: 'preview', defId }, sacredRelic)
      : CARD_DEFINITIONS[defId];
  const arch = ARCHETYPE_META[def.archetype];
  const topColor = getCardTopColor(defId);
  const keywords = getKeywordsForCard(defId);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const rangeLabel =
    def.chargeStopOnEnemy
      ? `朝目标最多 ${def.moveDistance ?? 3} 格`
      : def.minRange !== undefined && def.maxRange !== undefined
        ? `${def.minRange}~${def.maxRange} 格`
        : def.placesCross
          ? def.crossPlaceMode === 'self_or_adjacent'
            ? '自身或相邻 1 格'
            : `前方 ${def.crossMinDist ?? 1}~${def.crossMaxDist ?? 4} 格空位`
          : def.blinkToCross
            ? '场上任意十字架'
            : def.divineRetribution
              ? '前方 1~5 格目标十字架'
              : def.detonatesAllSigilsAndResonates
                ? '全场法阵与地雷'
                : def.remoteStrike
                  ? '任意相邻 2 格（无视阻挡）'
                  : def.placesTrap
                    ? `距离 ${def.trapMinDist ?? 0}~${def.trapMaxDist ?? 4} 格`
                    : def.vaultBehind
                      ? '贴身 1 格'
                      : def.moveDistance
                        ? `移动 ${def.moveDistance} 格`
                        : '自身';

  const statItems: Array<{ label: string; value: string; color: string }> = [
    { label: '耗时', value: `${def.beats} 拍`, color: '#D4AF6A' },
    { label: '作用距离', value: rangeLabel, color: '#CBD5E1' },
  ];
  if (def.damage !== undefined) {
    statItems.push({ label: '基础伤害', value: `${def.damage}`, color: '#F87171' });
  }
  if (def.poiseDamage !== undefined && def.poiseDamage > 0) {
    statItems.push({ label: '削韧', value: `${def.poiseDamage}`, color: '#FBBF24' });
  }
  if (def.shield !== undefined && def.shield > 0) {
    statItems.push({ label: '护盾', value: `+${def.shield}`, color: '#93C5FD' });
  }
  if (def.burn !== undefined && def.burn > 0) {
    statItems.push({ label: '燃烧', value: `+${def.burn} 层`, color: '#F26B4E' });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`卡牌详情：${def.name}`}
      data-testid="card-detail-modal"
      onClick={onClose}
      className="fixed inset-0 z-[60] bg-[#04070d]/86 flex items-center justify-center p-3 sm:p-4 landscape-phone:p-2"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[820px] bg-[#0b111b] border border-[#415673] shadow-2xl text-[#dde6f0] max-h-[90dvh] landscape-phone:max-h-[96dvh] flex flex-col overflow-hidden"
      >
        {/* Top Modal Header */}
        <div className="px-4 sm:px-6 landscape-phone:px-4 py-3 sm:py-3.5 landscape-phone:py-2 bg-[#090e17] border-b border-[#223045] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-xs text-[#9eb4cc]">
            <BookOpen className="w-4 h-4 text-[#D4AF6A]" />
            <span className="tracking-widest font-semibold text-[#D4AF6A]">卡牌详情与词条提示</span>
            <span aria-hidden="true">·</span>
            <span style={{ color: arch.color }}>{arch.name}</span>
          </div>
          <button
            type="button"
            aria-label="关闭卡牌详情"
            onClick={onClose}
            className="w-8 h-8 landscape-phone:w-7 landscape-phone:h-7 flex items-center justify-center text-[#9eb4cc] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Two-Column Body: Left Card Showcase + Right Contextual Keyword Glossary */}
        <div className="grid grid-cols-1 md:grid-cols-12 landscape-phone:grid-cols-12 overflow-y-auto">
          {/* LEFT: Main Card Inspection Frame */}
          <div className="md:col-span-6 landscape-phone:col-span-6 p-4 sm:p-6 landscape-phone:p-3 border-b md:border-b-0 landscape-phone:border-b-0 md:border-r landscape-phone:border-r border-[#223045] flex flex-col justify-between bg-[#0e1522]">
            <div>
              <div className="bg-[#121b2b] border border-[#344863]">
                {def.dualElements && def.dualElements.length === 2 ? (
                  <div
                    className="h-1.5 w-full"
                    style={{
                      background: `linear-gradient(90deg, ${ELEMENT_META[def.dualElements[0]].color} 0%, ${ELEMENT_META[def.dualElements[1]].color} 100%)`,
                    }}
                  />
                ) : (
                  <div className="h-1.5 w-full" style={{ backgroundColor: topColor }} />
                )}

                <div className="p-5 landscape-phone:p-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold tracking-wider" style={{ color: topColor }}>
                      {getCardCategoryLabel(defId)}
                    </span>
                    <span className="font-mono-num text-sm landscape-phone:text-xs font-bold text-[#D4AF6A]">
                      {def.beats} 拍
                    </span>
                  </div>

                  <h2 className="mt-2 landscape-phone:mt-1 font-display text-3xl landscape-phone:text-xl font-bold tracking-wider text-[#eef4fa]">
                    {def.name}
                  </h2>

                  <div className="mt-1 landscape-phone:mt-0.5 text-xs landscape-phone:text-[11px] text-[#8ba0b8]">
                    {arch.name} · {arch.subtitle}
                  </div>

                  <div className="my-4 landscape-phone:my-2 h-px bg-[#24344c]" />

                  {/* Core Numeric Stat Grid */}
                  <div className="grid grid-cols-2 gap-2.5 landscape-phone:gap-1.5 text-xs landscape-phone:text-[11px]">
                    {statItems.map((st) => (
                      <div
                        key={st.label}
                        className="bg-[#0b111c] border border-[#223045] px-3 landscape-phone:px-2 py-2 landscape-phone:py-1 flex items-baseline justify-between gap-2"
                      >
                        <span className="text-[#7f94ad]">{st.label}</span>
                        <span className="font-mono-num font-semibold" style={{ color: st.color }}>
                          {st.value}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Complete Effect Text */}
                  <p className="mt-4 landscape-phone:mt-2 text-sm landscape-phone:text-xs leading-relaxed text-[#dce6f2]">
                    {def.description}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 landscape-phone:mt-2 pt-3 landscape-phone:pt-2 border-t border-[#1e2c40] text-xs landscape-phone:text-[11px] leading-relaxed text-[#8ba0b8]">
              万能垫步：战斗中任意手牌皆可放弃原效果，转为 1 拍「向左 / 向右垫步 1 格」灵活调位。
            </div>
          </div>

          {/* RIGHT: Contextual Base Mechanics & Keyword Glossary */}
          <div
            data-testid="card-detail-keywords"
            className="md:col-span-6 landscape-phone:col-span-6 p-6 landscape-phone:p-3 bg-[#0a1019] flex flex-col gap-3 landscape-phone:gap-2"
          >
            <div className="text-xs landscape-phone:text-[11px] font-semibold tracking-[0.14em] text-[#8ba0b8] uppercase">
              基础机制提示（{keywords.length} 项）
            </div>

            <div className="space-y-3 landscape-phone:space-y-2">
              {keywords.map((kw) => (
                <div
                  key={kw.id}
                  data-testid={`keyword-tip-${kw.id}`}
                  className="bg-[#101826] border border-[#24334a] p-3.5 landscape-phone:p-2.5"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-1.5 h-3.5 shrink-0"
                      style={{ backgroundColor: kw.color }}
                      aria-hidden="true"
                    />
                    <h3 className="text-sm landscape-phone:text-xs font-bold tracking-wide" style={{ color: kw.color }}>
                      {kw.title}
                    </h3>
                  </div>
                  <p className="mt-1.5 landscape-phone:mt-1 text-xs landscape-phone:text-[11px] leading-relaxed text-[#bdccde]">
                    {kw.summary}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
