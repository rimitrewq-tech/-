import React, { useState } from 'react';
import { ArrowLeft, Flame, Hammer, Heart, Trash2 } from 'lucide-react';
import {
  CARD_DEFINITIONS,
  ELEMENT_META,
  getCardUpgradeSummary,
  getEffectiveCardDef,
} from '../game/cards';
import { BONFIRE_HEAL_RATIO, MIN_DECK_SIZE } from '../game/expeditionMap';
import type { CardInstance, RunState } from '../game/types';
import { ExpeditionTopBar } from './RelicBadge';

interface BonfireScreenProps {
  run: RunState;
  muted: boolean;
  onRest: () => void;
  onUpgradeCard: (cardInstanceId: string) => void;
  onPurgeCard: (cardInstanceId: string) => void;
  onOpenDeck: () => void;
  onOpenRules: () => void;
  onToggleMute: () => void;
  onBackToTitle: () => void;
}

type BonfireMode = 'choose' | 'upgrade' | 'purge';

function getAccentColor(card: CardInstance): string {
  const def = CARD_DEFINITIONS[card.defId];
  if (def.dualElements && def.dualElements.length > 0) {
    return ELEMENT_META[def.dualElements[0]].color;
  }
  if (def.element) return ELEMENT_META[def.element].color;
  if (def.category === 'sword') return '#CBD5E1';
  if (def.category === 'action') return '#7DD3FC';
  return '#F8D46B';
}

export const BonfireScreen: React.FC<BonfireScreenProps> = ({
  run,
  muted,
  onRest,
  onUpgradeCard,
  onPurgeCard,
  onOpenDeck,
  onOpenRules,
  onToggleMute,
  onBackToTitle,
}) => {
  const [mode, setMode] = useState<BonfireMode>('choose');

  const healAmt = Math.round(run.playerMaxHp * BONFIRE_HEAL_RATIO);
  const projectedHp = Math.min(run.playerMaxHp, run.playerHp + healAmt);
  const upgradeableCards = run.masterDeck.filter((c) => !c.upgraded);
  const canUpgrade = upgradeableCards.length > 0;
  const canPurge = run.masterDeck.length > MIN_DECK_SIZE;

  return (
    <div
      data-testid="bonfire-screen"
      className="h-[100dvh] w-full flex flex-col bg-[#070a0f] text-[#dde6f0] overflow-hidden"
    >
      <ExpeditionTopBar
        run={run}
        locationLabel="霜火篝火 · 营地抉择"
        muted={muted}
        onOpenDeck={onOpenDeck}
        onOpenRules={onOpenRules}
        onToggleMute={onToggleMute}
        onBackToTitle={onBackToTitle}
      />

      <main className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 landscape-phone:px-3 safe-px py-5 sm:py-8 landscape-phone:py-2.5 bg-[radial-gradient(ellipse_at_top,_rgba(180,83,9,0.2),_rgba(7,10,15,0.97)_62%)]">
        <div className="max-w-[980px] mx-auto">
          {mode === 'choose' ? (
            <>
              {/* Atmospheric Camp Header */}
              <div className="text-center landscape-phone:text-left max-w-[600px] landscape-phone:max-w-full mx-auto landscape-phone:flex landscape-phone:items-center landscape-phone:justify-between landscape-phone:gap-3">
                <div className="landscape-phone:flex landscape-phone:items-center landscape-phone:gap-2.5">
                  <div className="inline-flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 landscape-phone:w-8 landscape-phone:h-8 bg-[#1a1310] border border-[#c25e28]/70 text-[#fb923c] mb-2.5 sm:mb-3 landscape-phone:mb-0 shrink-0">
                    <Flame className="w-5 h-5 sm:w-6 sm:h-6 landscape-phone:w-4 landscape-phone:h-4" />
                  </div>
                  <div>
                    <div className="text-xs landscape-phone:text-[10px] tracking-[0.22em] text-[#fb923c] font-semibold">
                      霜火篝火 · 暂歇之所
                    </div>
                    <h1 className="mt-1 landscape-phone:mt-0 font-display text-2xl sm:text-3xl landscape-phone:text-lg font-bold tracking-[0.12em] text-[#eef4fa]">
                      暴雪间隙的余烬
                    </h1>
                  </div>
                </div>
                <p className="mt-2 landscape-phone:mt-0 text-xs sm:text-sm landscape-phone:text-[11px] leading-relaxed text-[#9eb4cc]">
                  寒夜短暂退却。在重新踏入极北风雪之前，择定一项营地整备。
                </p>
              </div>

              {/* 3 Bonfire Actions */}
              <div className="mt-5 sm:mt-8 landscape-phone:mt-3 grid grid-cols-1 md:grid-cols-3 landscape-phone:grid-cols-3 gap-3.5 sm:gap-5 landscape-phone:gap-2.5">
                {/* 1. REST */}
                <button
                  type="button"
                  data-testid="bonfire-rest-btn"
                  onClick={onRest}
                  className="group text-left bg-[#0d131e] hover:bg-[#141d2d] border border-[#2c3c52] hover:border-[#6ee7b7] p-4 sm:p-6 landscape-phone:p-3 transition-all duration-150 hover:-translate-y-0.5 flex flex-col justify-between cursor-pointer"
                >
                  <div>
                    <div className="flex items-center gap-2.5 md:block landscape-phone:flex landscape-phone:items-center landscape-phone:gap-2">
                      <div className="w-10 h-10 landscape-phone:w-7 landscape-phone:h-7 bg-[#10201c] border border-[#2d5a4c] text-[#6ee7b7] flex items-center justify-center shrink-0">
                        <Heart className="w-5 h-5 landscape-phone:w-3.5 landscape-phone:h-3.5" />
                      </div>
                      <h2 className="md:mt-4 landscape-phone:mt-0 font-display text-xl landscape-phone:text-sm font-bold text-[#eef4fa] group-hover:text-[#6ee7b7] transition-colors">
                        营火休整
                      </h2>
                    </div>
                    <p className="mt-2 landscape-phone:mt-1.5 text-xs landscape-phone:text-[11px] leading-relaxed text-[#a8bacf]">
                      围炉疗伤并重新灌满元素瓶。回复 40% 最大生命（+{healAmt} HP）。
                    </p>
                  </div>
                  <div className="mt-6 landscape-phone:mt-3 pt-3 landscape-phone:pt-2 border-t border-[#1e2a3c] flex items-center justify-between text-xs landscape-phone:text-[10px] font-mono-num">
                    <span className="text-[#6ee7b7]">
                      HP {run.playerHp} → {projectedHp}/{run.playerMaxHp}
                    </span>
                    <span className="text-[#cbd5e1] group-hover:text-white shrink-0">执行 →</span>
                  </div>
                </button>

                {/* 2. UPGRADE */}
                <button
                  type="button"
                  data-testid="bonfire-upgrade-btn"
                  disabled={!canUpgrade}
                  onClick={() => setMode('upgrade')}
                  className="group text-left bg-[#0d131e] hover:bg-[#141d2d] disabled:opacity-45 border border-[#2c3c52] hover:border-[#F8D46B] p-4 sm:p-6 landscape-phone:p-3 transition-all duration-150 hover:-translate-y-0.5 flex flex-col justify-between cursor-pointer disabled:cursor-not-allowed"
                >
                  <div>
                    <div className="flex items-center gap-2.5 md:block landscape-phone:flex landscape-phone:items-center landscape-phone:gap-2">
                      <div className="w-10 h-10 landscape-phone:w-7 landscape-phone:h-7 bg-[#211b10] border border-[#6e5525] text-[#F8D46B] flex items-center justify-center shrink-0">
                        <Hammer className="w-5 h-5 landscape-phone:w-3.5 landscape-phone:h-3.5" />
                      </div>
                      <h2 className="md:mt-4 landscape-phone:mt-0 font-display text-xl landscape-phone:text-sm font-bold text-[#eef4fa] group-hover:text-[#F8D46B] transition-colors">
                        剑契锻魂（强化）
                      </h2>
                    </div>
                    <p className="mt-2 landscape-phone:mt-1.5 text-xs landscape-phone:text-[11px] leading-relaxed text-[#a8bacf]">
                      以霜火淬炼 1 张未强化卡牌，使其永久升至「+」级，大幅提升伤害、护盾或特效。
                    </p>
                  </div>
                  <div className="mt-6 landscape-phone:mt-3 pt-3 landscape-phone:pt-2 border-t border-[#1e2a3c] flex items-center justify-between text-xs landscape-phone:text-[10px] font-mono-num">
                    <span className="text-[#F8D46B]">
                      {canUpgrade ? `可强化 ${upgradeableCards.length} 张` : '全部已强化'}
                    </span>
                    <span className="text-[#cbd5e1] group-hover:text-white shrink-0">选牌 →</span>
                  </div>
                </button>

                {/* 3. PURGE */}
                <button
                  type="button"
                  data-testid="bonfire-purge-btn"
                  disabled={!canPurge}
                  onClick={() => setMode('purge')}
                  className="group text-left bg-[#0d131e] hover:bg-[#141d2d] disabled:opacity-45 border border-[#2c3c52] hover:border-[#f87171] p-4 sm:p-6 landscape-phone:p-3 transition-all duration-150 hover:-translate-y-0.5 flex flex-col justify-between cursor-pointer disabled:cursor-not-allowed"
                >
                  <div>
                    <div className="flex items-center gap-2.5 md:block landscape-phone:flex landscape-phone:items-center landscape-phone:gap-2">
                      <div className="w-10 h-10 landscape-phone:w-7 landscape-phone:h-7 bg-[#211216] border border-[#6b2a34] text-[#f87171] flex items-center justify-center shrink-0">
                        <Trash2 className="w-5 h-5 landscape-phone:w-3.5 landscape-phone:h-3.5" />
                      </div>
                      <h2 className="md:mt-4 landscape-phone:mt-0 font-display text-xl landscape-phone:text-sm font-bold text-[#eef4fa] group-hover:text-[#fca5a5] transition-colors">
                        断契精简（删牌）
                      </h2>
                    </div>
                    <p className="mt-2 landscape-phone:mt-1.5 text-xs landscape-phone:text-[11px] leading-relaxed text-[#a8bacf]">
                      从牌库中永久移除 1 张冗余卡牌，加快核心连携与关键王牌的上手频率。
                    </p>
                  </div>
                  <div className="mt-6 landscape-phone:mt-3 pt-3 landscape-phone:pt-2 border-t border-[#1e2a3c] flex items-center justify-between text-xs landscape-phone:text-[10px] font-mono-num">
                    <span className="text-[#fca5a5]">
                      {canPurge
                        ? `当前 ${run.masterDeck.length} 张（下限 ${MIN_DECK_SIZE}）`
                        : `已达下限 ${MIN_DECK_SIZE} 张`}
                    </span>
                    <span className="text-[#cbd5e1] group-hover:text-white shrink-0">选牌 →</span>
                  </div>
                </button>
              </div>
            </>
          ) : (
            /* CARD PICKER FOR UPGRADE OR PURGE */
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 landscape-phone:gap-2 pb-4 landscape-phone:pb-2 border-b border-[#223045]">
                <div>
                  <div className="text-xs landscape-phone:text-[10px] tracking-[0.18em] text-[#D4AF6A] font-semibold">
                    {mode === 'upgrade' ? '霜火篝火 · 剑契锻魂' : '霜火篝火 · 断契精简'}
                  </div>
                  <h2 className="mt-1 landscape-phone:mt-0 font-display text-2xl landscape-phone:text-base font-bold text-[#eef4fa]">
                    {mode === 'upgrade'
                      ? '选择 1 张卡牌进行永久强化（+）'
                      : '选择 1 张卡牌永久移出牌库'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setMode('choose')}
                  className="px-4 landscape-phone:px-2.5 py-2 landscape-phone:py-1 bg-[#121a28] hover:bg-[#1a2538] border border-[#334660] text-xs landscape-phone:text-[11px] text-[#cbd5e1] flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  返回篝火选项
                </button>
              </div>

              <div className="mt-5 landscape-phone:mt-2.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 landscape-phone:grid-cols-3 gap-3 landscape-phone:gap-2">
                {(mode === 'upgrade' ? upgradeableCards : run.masterDeck).map((card) => {
                  const eff = getEffectiveCardDef(card.defId, card.upgraded);
                  const accent = getAccentColor(card);
                  const upgradeSummary = mode === 'upgrade' ? getCardUpgradeSummary(card.defId) : null;

                  return (
                    <button
                      key={card.instanceId}
                      type="button"
                      data-testid={`bonfire-pick-${card.instanceId}`}
                      onClick={() => {
                        if (mode === 'upgrade') onUpgradeCard(card.instanceId);
                        else onPurgeCard(card.instanceId);
                      }}
                      className={`text-left bg-[#0e1522] border transition-all duration-150 hover:-translate-y-0.5 flex flex-col justify-between cursor-pointer ${
                        mode === 'upgrade'
                          ? 'border-[#2c3c52] hover:border-[#F8D46B] hover:bg-[#152033]'
                          : 'border-[#2c3c52] hover:border-[#f87171] hover:bg-[#1b141a]'
                      }`}
                    >
                      <div className="h-[3px] w-full" style={{ backgroundColor: accent }} />
                      <div className="p-4 landscape-phone:p-2.5 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className={`font-display text-base landscape-phone:text-xs font-bold ${
                              card.upgraded ? 'text-[#6ee7b7]' : 'text-[#eef4fa]'
                            }`}
                          >
                            {eff.name}
                          </span>
                          <span className="font-mono-num text-xs landscape-phone:text-[10px] text-[#D4AF6A]">
                            {eff.beats} 拍
                          </span>
                        </div>
                        <p className="mt-1.5 landscape-phone:mt-1 text-xs landscape-phone:text-[10px] leading-relaxed text-[#a8bacf] landscape-phone:line-clamp-2">
                          {eff.description}
                        </p>
                      </div>
                      <div className="px-4 landscape-phone:px-2.5 py-2.5 landscape-phone:py-1.5 bg-[#0a1019] border-t border-[#1e2a3c] flex items-center justify-between text-xs landscape-phone:text-[10px] gap-2">
                        {mode === 'upgrade' ? (
                          <>
                            <span className="text-[#6ee7b7] font-mono-num truncate">
                              {upgradeSummary}
                            </span>
                            <span className="text-[#F8D46B] font-semibold shrink-0">锻魂 +</span>
                          </>
                        ) : (
                          <>
                            <span className="text-[#8ba0b8]">永久移出牌库</span>
                            <span className="text-[#fca5a5] font-semibold shrink-0">删除 →</span>
                          </>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
