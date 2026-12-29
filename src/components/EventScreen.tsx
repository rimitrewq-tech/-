import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Compass, Dices, Flame, Hammer, Landmark, Sparkles } from 'lucide-react';
import {
  CARD_DEFINITIONS,
  ELEMENT_META,
  getCardUpgradeSummary,
  getEffectiveCardForInstance,
} from '../game/cards';
import {
  isBloodForgePrimary,
  isBloodForgeSecondary,
  isEventOptionAvailable,
} from '../game/events';
import {
  CORPSE_GAMBLE_HP_COST,
  CORPSE_GAMBLE_WIN_RATES,
  MIN_DECK_SIZE,
  buildForgedSpellbladeMeta,
  cashOutCorpseGamble,
  resolveCorpseGambleRound,
  type EventOptionPayload,
} from '../game/expeditionMap';
import type {
  CardDefId,
  CardInstance,
  EventOptionDefinition,
  ExpeditionEventDefinition,
  RunState,
} from '../game/types';
import { ExpeditionTopBar } from './RelicBadge';

interface EventScreenProps {
  run: RunState;
  event: ExpeditionEventDefinition;
  muted: boolean;
  resolvedOutcome: {
    outcomeText: string;
    summaryTags: string[];
  } | null;
  onChooseOption: (option: EventOptionDefinition, payload?: EventOptionPayload) => void;
  onUpdateRunState: (nextRun: RunState) => void;
  onResolveCustomOutcome: (
    nextRun: RunState,
    outcomeText: string,
    summaryTags: string[]
  ) => void;
  onContinueToMap: () => void;
  onOpenDeck: () => void;
  onOpenRules: () => void;
  onToggleMute: () => void;
  onBackToTitle: () => void;
}

function getCardTopColor(card: CardInstance): string {
  const def = getEffectiveCardForInstance(card);
  if (def.dualElements && def.dualElements.length > 0) {
    return ELEMENT_META[def.dualElements[0]].color;
  }
  if (def.element) return ELEMENT_META[def.element].color;
  if (def.category === 'blood') return '#F43F5E';
  if (def.category === 'cross') return '#34D399';
  if (def.category === 'relic_art') return '#F59E0B';
  if (def.category === 'sword') return '#CBD5E1';
  if (def.category === 'action') return '#7DD3FC';
  if (def.category === 'power') return '#C084FC';
  return '#F8D46B';
}

export const EventScreen: React.FC<EventScreenProps> = ({
  run,
  event,
  muted,
  resolvedOutcome,
  onChooseOption,
  onUpdateRunState,
  onResolveCustomOutcome,
  onContinueToMap,
  onOpenDeck,
  onOpenRules,
  onToggleMute,
  onBackToTitle,
}) => {
  const [pendingPickerOption, setPendingPickerOption] = useState<EventOptionDefinition | null>(
    null
  );
  // Multi-purge selection state (Event 10: up to 2 cards)
  const [multiPurgeIds, setMultiPurgeIds] = useState<string[]>([]);
  // Ghost Forge 2-card selection state (Event 6)
  const [forgeSwordId, setForgeSwordId] = useState<string | null>(null);
  const [forgeMagicId, setForgeMagicId] = useState<string | null>(null);
  // Corpse Gamble interactive state (Event 5)
  const [gambleActive, setGambleActive] = useState(false);
  const [gambleTier, setGambleTier] = useState<0 | 1 | 2>(0);
  const [gambleMessage, setGambleMessage] = useState<string>(
    '枯骨在桌前摊开三枚泛黄骨牌，空洞的眼眶盯着你：“每轮押 8 点血翻牌。赢则奖池翻倍，随时可收手；输了筹码全清，但绝不塞诅咒牌。”'
  );
  const [gambleRareChoices, setGambleRareChoices] = useState<CardDefId[]>([]);
  const [gambleCashoutStep, setGambleCashoutStep] = useState<'pick_rare' | 'pick_starter' | null>(
    null
  );
  const [gamblePickedRare, setGamblePickedRare] = useState<CardDefId | null>(null);

  type PickerMode =
    | 'upgrade'
    | 'purge'
    | 'duplicate_cursed'
    | 'multi_purge'
    | 'forge'
    | null;

  const pickerMode: PickerMode = pendingPickerOption?.effects.openCardUpgradePicker
    ? 'upgrade'
    : pendingPickerOption?.effects.openCardPurgePicker
      ? 'purge'
      : pendingPickerOption?.effects.openDuplicateCursedPicker
        ? 'duplicate_cursed'
        : pendingPickerOption?.effects.openMultiPurgeMax
          ? 'multi_purge'
          : pendingPickerOption?.effects.openForgePicker
            ? 'forge'
            : null;

  const pickerCards = useMemo(() => {
    if (pickerMode === 'upgrade') return run.masterDeck.filter((c) => !c.upgraded);
    return run.masterDeck;
  }, [pickerMode, run.masterDeck]);

  const isBloodNun = run.heroId === 'blood_nun';

  const swordCards = useMemo(
    () =>
      run.masterDeck.filter((c) => {
        if (isBloodNun) return isBloodForgePrimary(c.defId);
        const def = CARD_DEFINITIONS[c.defId];
        return def.category === 'sword' || def.forgedSpellblade;
      }),
    [isBloodNun, run.masterDeck]
  );

  const magicCards = useMemo(
    () =>
      run.masterDeck.filter((c) => {
        if (isBloodNun) return isBloodForgeSecondary(c.defId);
        const def = CARD_DEFINITIONS[c.defId];
        return def.category === 'magic' || def.forgedSpellblade;
      }),
    [isBloodNun, run.masterDeck]
  );

  const forgedPreview = useMemo(() => {
    if (!forgeSwordId || !forgeMagicId || forgeSwordId === forgeMagicId) return null;
    const s = run.masterDeck.find((c) => c.instanceId === forgeSwordId);
    const m = run.masterDeck.find((c) => c.instanceId === forgeMagicId);
    if (!s || !m) return null;
    return buildForgedSpellbladeMeta(s, m, run.heroId);
  }, [forgeMagicId, forgeSwordId, run.heroId, run.masterDeck]);

  const starterCardsForCashout = useMemo(
    () => run.masterDeck.filter((c) => CARD_DEFINITIONS[c.defId].rarity === 'starter'),
    [run.masterDeck]
  );

  const maxMultiPurge = Math.min(
    pendingPickerOption?.effects.openMultiPurgeMax ?? 2,
    Math.max(0, run.masterDeck.length - MIN_DECK_SIZE)
  );

  const toneGradient =
    event.artTone === 'ember'
      ? 'bg-[radial-gradient(ellipse_at_top,_rgba(180,83,9,0.22),_rgba(7,10,15,0.97)_62%)]'
      : event.artTone === 'shrine'
        ? 'bg-[radial-gradient(ellipse_at_top,_rgba(56,189,248,0.18),_rgba(7,10,15,0.97)_62%)]'
        : 'bg-[radial-gradient(ellipse_at_top,_rgba(100,116,139,0.22),_rgba(7,10,15,0.97)_62%)]';

  const handleFlipGamble = () => {
    if (run.playerHp <= CORPSE_GAMBLE_HP_COST) return;
    const res = resolveCorpseGambleRound(run, gambleTier);
    if (!res.won) {
      setGambleActive(false);
      onResolveCustomOutcome(res.nextRun, res.message, ['翻牌失利 · 筹码作废（无诅咒牌）']);
      return;
    }
    if (res.newTier === 3) {
      setGambleActive(false);
      onResolveCustomOutcome(res.nextRun, res.message, [
        '连胜三轮通杀',
        '获得专属遗物「死神的出千骨骰」',
      ]);
      return;
    }
    onUpdateRunState(res.nextRun);
    setGambleTier(res.newTier);
    setGambleMessage(res.message);
    if (res.rareChoices) setGambleRareChoices(res.rareChoices);
  };

  const handleCashOutGamble = () => {
    if (gambleTier === 1) {
      const out = cashOutCorpseGamble(run, 1);
      setGambleActive(false);
      onResolveCustomOutcome(out.nextRun, out.outcomeText, out.summaryTags);
    } else if (gambleTier === 2) {
      setGambleCashoutStep('pick_rare');
    }
  };

  const resetPickers = () => {
    setPendingPickerOption(null);
    setMultiPurgeIds([]);
    setForgeSwordId(null);
    setForgeMagicId(null);
  };

  return (
    <div
      data-testid="event-screen"
      className="h-[100dvh] w-full flex flex-col bg-[#070a0f] text-[#dde6f0] overflow-hidden"
    >
      <ExpeditionTopBar
        run={run}
        locationLabel={`北境奇遇 · ${event.title}`}
        muted={muted}
        onOpenDeck={onOpenDeck}
        onOpenRules={onOpenRules}
        onToggleMute={onToggleMute}
        onBackToTitle={onBackToTitle}
      />

      <main className={`flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 landscape-phone:px-3 safe-px py-4 sm:py-7 landscape-phone:py-2 ${toneGradient}`}>
        {/* 1. CORPSE GAMBLE INTERACTIVE TABLE (Event 5) */}
        {gambleActive && !resolvedOutcome ? (
          <div
            data-testid="corpse-gamble-panel"
            className="max-w-[820px] mx-auto bg-[#0b111b]/95 border border-[#3a4d66] p-4 sm:p-7 landscape-phone:p-3 shadow-2xl"
          >
            <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-4 pb-3 sm:pb-4 landscape-phone:pb-2 border-b border-[#1e2b3e]">
              <div>
                <div className="text-xs landscape-phone:text-[10px] tracking-[0.18em] text-[#D4AF6A] font-semibold">
                  废墟酒馆 · 连续押注牌局
                </div>
                <h2 className="mt-1 landscape-phone:mt-0 font-display text-xl sm:text-2xl landscape-phone:text-base font-bold text-[#eef4fa]">
                  永不落幕的冰尸牌局
                </h2>
              </div>
              <div className="flex items-center gap-2 text-xs landscape-phone:text-[11px] font-mono-num">
                <span className="text-[#fca5a5]">当前生命 {run.playerHp}/{run.playerMaxHp}</span>
              </div>
            </div>

            {/* 3-Round Ladder */}
            <div className="mt-4 sm:mt-5 landscape-phone:mt-2.5 grid grid-cols-1 sm:grid-cols-3 landscape-phone:grid-cols-3 gap-2.5 sm:gap-3 landscape-phone:gap-2">
              {[
                { round: 1, rate: '75%', prize: '随机 1 张进阶卡' },
                { round: 2, rate: '50%', prize: '自选稀有卡 + 删 1 张初始牌' },
                { round: 3, rate: '35%', prize: '专属遗物「死神的出千骨骰」' },
              ].map((step) => {
                const cleared = gambleTier >= step.round;
                const current = gambleTier + 1 === step.round;
                return (
                  <div
                    key={step.round}
                    className={`p-3 border ${
                      cleared
                        ? 'bg-[#172822] border-[#34d399] text-[#d1fae5]'
                        : current
                          ? 'bg-[#1a2233] border-[#F8D46B] text-[#eef4fa]'
                          : 'bg-[#0e141f] border-[#223044] text-[#7f94ad]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-mono-num">
                      <span className="font-bold">第 {step.round} 轮</span>
                      <span className={cleared ? 'text-[#6ee7b7]' : 'text-[#F8D46B]'}>
                        {cleared ? '已赢下 ✓' : `胜率 ${step.rate}`}
                      </span>
                    </div>
                    <div className="mt-1.5 text-xs leading-snug">{step.prize}</div>
                  </div>
                );
              })}
            </div>

            <p className="mt-5 landscape-phone:mt-2.5 p-3.5 landscape-phone:p-2 bg-[#0a0f18] border-l-2 border-[#D4AF6A] text-sm landscape-phone:text-xs leading-relaxed text-[#cfdbe8]">
              {gambleMessage}
            </p>

            {gambleCashoutStep === 'pick_rare' ? (
              <div className="mt-5 landscape-phone:mt-2.5 space-y-4 landscape-phone:space-y-2">
                <div className="text-sm landscape-phone:text-xs font-semibold text-[#F8D46B]">
                  第 2 轮奖池领奖（1/2）：自选 1 张稀有卡牌
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 landscape-phone:grid-cols-3 gap-3 landscape-phone:gap-2">
                  {gambleRareChoices.map((defId) => {
                    const def = CARD_DEFINITIONS[defId];
                    return (
                      <button
                        key={defId}
                        type="button"
                        data-testid={`gamble-rare-${defId}`}
                        onClick={() => {
                          setGamblePickedRare(defId);
                          if (
                            starterCardsForCashout.length > 0 &&
                            run.masterDeck.length > MIN_DECK_SIZE
                          ) {
                            setGambleCashoutStep('pick_starter');
                          } else {
                            const out = cashOutCorpseGamble(run, 2, defId);
                            setGambleActive(false);
                            setGambleCashoutStep(null);
                            onResolveCustomOutcome(out.nextRun, out.outcomeText, out.summaryTags);
                          }
                        }}
                        className="p-4 text-left bg-[#101826] hover:bg-[#19253a] border border-[#2d405a] hover:border-[#F8D46B] cursor-pointer"
                      >
                        <div className="flex items-baseline justify-between">
                          <span className="font-display text-base font-bold text-[#eef4fa]">
                            {def.name}
                          </span>
                          <span className="font-mono-num text-xs text-[#F8D46B]">
                            {def.beats} 拍
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#a8bacf]">
                          {def.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : gambleCashoutStep === 'pick_starter' && gamblePickedRare ? (
              <div className="mt-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-[#F8D46B]">
                    第 2 轮奖池领奖（2/2）：选择 1 张初始牌永久移除
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const out = cashOutCorpseGamble(run, 2, gamblePickedRare);
                      setGambleActive(false);
                      setGambleCashoutStep(null);
                      onResolveCustomOutcome(out.nextRun, out.outcomeText, out.summaryTags);
                    }}
                    className="text-xs text-[#8ba0b8] hover:text-white cursor-pointer"
                  >
                    不移除，直接领奖 →
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {starterCardsForCashout.map((card) => {
                    const eff = getEffectiveCardForInstance(card);
                    return (
                      <button
                        key={card.instanceId}
                        type="button"
                        onClick={() => {
                          const out = cashOutCorpseGamble(
                            run,
                            2,
                            gamblePickedRare,
                            card.instanceId
                          );
                          setGambleActive(false);
                          setGambleCashoutStep(null);
                          onResolveCustomOutcome(out.nextRun, out.outcomeText, out.summaryTags);
                        }}
                        className="p-3 text-left bg-[#101826] hover:bg-[#1f1822] border border-[#2d405a] hover:border-[#f87171] cursor-pointer"
                      >
                        <div className="font-display text-sm font-bold text-[#eef4fa]">
                          {eff.name}
                        </div>
                        <div className="mt-1 text-[11px] text-[#fca5a5]">点击移除此初始牌</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    data-testid="gamble-flip-btn"
                    disabled={run.playerHp <= CORPSE_GAMBLE_HP_COST}
                    onClick={handleFlipGamble}
                    className="px-5 py-2.5 bg-[#D4AF6A] hover:bg-[#e5c27f] disabled:opacity-45 text-[#090d14] font-bold text-sm flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Dices className="w-4 h-4" />
                    押注 -{CORPSE_GAMBLE_HP_COST} HP 翻第 {gambleTier + 1} 轮（
                    {Math.round(CORPSE_GAMBLE_WIN_RATES[gambleTier] * 100)}% 胜率）
                  </button>

                  {gambleTier >= 1 && (
                    <button
                      type="button"
                      data-testid="gamble-cashout-btn"
                      onClick={handleCashOutGamble}
                      className="px-5 py-2.5 bg-[#16302a] hover:bg-[#1e4239] border border-[#34d399] text-[#d1fae5] font-semibold text-sm cursor-pointer"
                    >
                      见好就收 · 带走第 {gambleTier} 轮奖池
                    </button>
                  )}
                </div>

                {gambleTier === 0 && (
                  <button
                    type="button"
                    onClick={() => setGambleActive(false)}
                    className="px-4 py-2 bg-[#121a28] hover:bg-[#1a2538] border border-[#334660] text-xs text-[#cbd5e1] cursor-pointer"
                  >
                    离开牌桌
                  </button>
                )}
              </div>
            )}
          </div>
        ) : pendingPickerOption && pickerMode === 'forge' && !resolvedOutcome ? (
          /* 2. GHOST FORGE 2-CARD FUSION PICKER (Event 6) */
          <div data-testid="ghost-forge-picker" className="max-w-[1060px] mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#223045]">
              <div>
                <div className="text-xs tracking-[0.18em] text-[#7DD3FC] font-semibold">
                  {event.title} · 幽蓝鬼火锻合
                </div>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#eef4fa]">
                  {isBloodNun
                    ? '择 1 张 [近战/十字架] + 1 张 [血祭/圣器] 焊成专属「血锻秘器」'
                    : '择 1 张 [剑术] + 1 张 [魔法] 焊成专属「锻合魔刃」'}
                </h2>
              </div>
              <button
                type="button"
                onClick={resetPickers}
                className="px-4 py-2 bg-[#121a28] hover:bg-[#1a2538] border border-[#334660] text-xs text-[#cbd5e1] flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                返回奇遇选项
              </button>
            </div>

            {/* Live Forged Card Preview Bar */}
            <div className="mt-4 p-4 bg-[#0d1422] border border-[#3a4d66] flex flex-wrap items-center justify-between gap-4">
              {forgedPreview ? (
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Hammer className="w-4 h-4 text-[#F8D46B]" />
                    <span className="font-display text-base font-bold text-[#F8D46B]">
                      {forgedPreview.name}
                    </span>
                    <span className="text-xs font-mono-num text-[#7DD3FC]">
                      1 拍 · {forgedPreview.isBloodForge ? '血祭秘器' : '剑术/魔法双标签'} ·{' '}
                      {forgedPreview.minRange}~{forgedPreview.maxRange}格 ·{' '}
                      {forgedPreview.damage} 伤 · {forgedPreview.poiseDamage} 削韧
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#b7c7d9]">
                    {forgedPreview.isBloodForge
                      ? '融合重器与血祭秘术，兼具高额斩击与苦痛积累！'
                      : '同时触发已有元素附魔并付与魔法附魔，无缝衔接剑魔连携！'}
                  </p>
                </div>
              ) : (
                <div className="text-xs text-[#8ba0b8]">
                  {isBloodNun
                    ? '请分别从左侧选 1 张 [近战/十字架] 与右侧选 1 张 [血祭/圣器] 以预览血锻秘器属性。'
                    : '请分别从左侧选 1 张 [剑术] 与右侧选 1 张 [魔法] 以预览锻合魔刃属性。'}
                </div>
              )}

              <button
                type="button"
                data-testid="confirm-forge-btn"
                disabled={!forgedPreview}
                onClick={() => {
                  if (!forgeSwordId || !forgeMagicId || !pendingPickerOption) return;
                  const opt = pendingPickerOption;
                  resetPickers();
                  onChooseOption(opt, {
                    forgeSwordInstanceId: forgeSwordId,
                    forgeMagicInstanceId: forgeMagicId,
                  });
                }}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#D4AF6A] hover:bg-[#e5c27f] disabled:opacity-40 text-[#090d14] font-bold text-xs tracking-wider cursor-pointer disabled:cursor-not-allowed shrink-0"
              >
                投入鬼火炉强行锻合 →
              </button>
            </div>

            <div className="mt-5 landscape-phone:mt-2.5 grid grid-cols-1 md:grid-cols-2 landscape-phone:grid-cols-2 gap-5 landscape-phone:gap-3">
              {/* Left Column: Sword Cards */}
              <div>
                <div className="text-xs font-semibold text-[#cbd5e1] mb-2.5">
                  {isBloodNun
                    ? '① 选择 1 张 [近战/十字架] 牌（永久消耗）'
                    : '① 选择 1 张 [剑术] 牌（永久消耗）'}
                </div>
                <div className="space-y-2">
                  {swordCards.map((card) => {
                    const eff = getEffectiveCardForInstance(card);
                    const selected = forgeSwordId === card.instanceId;
                    return (
                      <button
                        key={card.instanceId}
                        type="button"
                        data-testid={`forge-sword-${card.instanceId}`}
                        disabled={card.instanceId === forgeMagicId}
                        onClick={() => setForgeSwordId(card.instanceId)}
                        className={`w-full text-left p-3 border transition-colors cursor-pointer disabled:opacity-35 ${
                          selected
                            ? 'bg-[#1a263b] border-[#F8D46B] ring-1 ring-[#F8D46B]'
                            : 'bg-[#0e1522] hover:bg-[#152033] border-[#293a52]'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-display text-sm font-bold text-[#eef4fa]">
                            {eff.name}
                          </span>
                          <span className="font-mono-num text-xs text-[#D4AF6A]">
                            {eff.damage ?? 6} 伤 · {eff.beats} 拍
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#9eb4cc] line-clamp-2">
                          {eff.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Magic Cards */}
              <div>
                <div className="text-xs font-semibold text-[#7DD3FC] mb-2.5">
                  {isBloodNun
                    ? '② 选择 1 张 [血祭/圣器] 牌（永久消耗）'
                    : '② 选择 1 张 [魔法] 牌（永久消耗）'}
                </div>
                <div className="space-y-2">
                  {magicCards.map((card) => {
                    const eff = getEffectiveCardForInstance(card);
                    const selected = forgeMagicId === card.instanceId;
                    return (
                      <button
                        key={card.instanceId}
                        type="button"
                        data-testid={`forge-magic-${card.instanceId}`}
                        disabled={card.instanceId === forgeSwordId}
                        onClick={() => setForgeMagicId(card.instanceId)}
                        className={`w-full text-left p-3 border transition-colors cursor-pointer disabled:opacity-35 ${
                          selected
                            ? 'bg-[#1a263b] border-[#7DD3FC] ring-1 ring-[#7DD3FC]'
                            : 'bg-[#0e1522] hover:bg-[#152033] border-[#293a52]'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-display text-sm font-bold text-[#eef4fa]">
                            {eff.name}
                          </span>
                          <span className="font-mono-num text-xs text-[#7DD3FC]">
                            {eff.damage ?? (eff.placesTrap ? 10 : 5)} 伤 ·{' '}
                            {eff.element ? ELEMENT_META[eff.element].label : '魔法'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#9eb4cc] line-clamp-2">
                          {eff.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ) : pendingPickerOption && pickerMode && !resolvedOutcome ? (
          /* 3. SINGLE / MULTI CARD PICKER (UPGRADE / PURGE / DUPLICATE CURSED / MULTI-PURGE) */
          <div className="max-w-[960px] mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#223045]">
              <div>
                <div className="text-xs tracking-[0.18em] text-[#7DD3FC] font-semibold">
                  {event.title} · 抉择执行
                </div>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#eef4fa]">
                  {pickerMode === 'upgrade'
                    ? '选择 1 张卡牌永久强化（+）'
                    : pickerMode === 'duplicate_cursed'
                      ? '选择任意 1 张卡牌复制为镜像牌（打出自扣 4 血）'
                      : pickerMode === 'multi_purge'
                        ? `选择最多 ${maxMultiPurge} 张卡牌永久移出牌库`
                        : pendingPickerOption.effects.purgeThenGrantCardDefId
                          ? '选择 1 张卡牌投入深渊，换取禁忌卡「深渊断界」'
                          : '选择 1 张卡牌永久移出牌库'}
                </h2>
              </div>
              <div className="flex items-center gap-2.5">
                {pickerMode === 'multi_purge' && (
                  <button
                    type="button"
                    data-testid="confirm-multi-purge-btn"
                    disabled={multiPurgeIds.length === 0}
                    onClick={() => {
                      const opt = pendingPickerOption;
                      const ids = [...multiPurgeIds];
                      resetPickers();
                      onChooseOption(opt, { pickedCardInstanceIds: ids });
                    }}
                    className="px-4 py-2 bg-[#D4AF6A] hover:bg-[#e5c27f] disabled:opacity-40 text-[#090d14] font-bold text-xs cursor-pointer disabled:cursor-not-allowed"
                  >
                    确认移除 ({multiPurgeIds.length}/{maxMultiPurge})
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetPickers}
                  className="px-4 py-2 bg-[#121a28] hover:bg-[#1a2538] border border-[#334660] text-xs text-[#cbd5e1] flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  返回奇遇选项
                </button>
              </div>
            </div>

            <div className="mt-5 landscape-phone:mt-2.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 landscape-phone:grid-cols-3 gap-3 landscape-phone:gap-2">
              {pickerCards.map((card) => {
                const eff = getEffectiveCardForInstance(card);
                const accent = getCardTopColor(card);
                const isMultiSelected = multiPurgeIds.includes(card.instanceId);
                return (
                  <button
                    key={card.instanceId}
                    type="button"
                    data-testid={`event-pick-${card.instanceId}`}
                    onClick={() => {
                      if (pickerMode === 'multi_purge') {
                        setMultiPurgeIds((prev) =>
                          prev.includes(card.instanceId)
                            ? prev.filter((id) => id !== card.instanceId)
                            : prev.length < maxMultiPurge
                              ? [...prev, card.instanceId]
                              : prev
                        );
                        return;
                      }
                      const opt = pendingPickerOption;
                      resetPickers();
                      onChooseOption(opt, { pickedCardInstanceId: card.instanceId });
                    }}
                    className={`text-left border transition-all flex flex-col justify-between cursor-pointer ${
                      isMultiSelected
                        ? 'bg-[#211924] border-[#f87171] ring-1 ring-[#f87171]'
                        : 'bg-[#0e1522] hover:bg-[#162235] border-[#2c3c52] hover:border-[#D4AF6A]'
                    }`}
                  >
                    <div className="h-[3px] w-full" style={{ backgroundColor: accent }} />
                    <div className="p-4 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-base font-bold text-[#eef4fa] flex items-center gap-1.5">
                          {isMultiSelected && <Check className="w-4 h-4 text-[#f87171]" />}
                          {eff.name}
                        </span>
                        <span className="font-mono-num text-xs text-[#D4AF6A]">
                          {eff.beats} 拍
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#a8bacf]">
                        {eff.description}
                      </p>
                    </div>
                    <div className="px-4 py-2.5 bg-[#0a1019] border-t border-[#1e2a3c] flex items-center justify-between text-xs gap-2">
                      {pickerMode === 'upgrade' ? (
                        <>
                          <span className="text-[#6ee7b7] font-mono-num truncate">
                            {getCardUpgradeSummary(card.defId)}
                          </span>
                          <span className="text-[#F8D46B] font-semibold shrink-0">强化 +</span>
                        </>
                      ) : pickerMode === 'duplicate_cursed' ? (
                        <>
                          <span className="text-[#7DD3FC]">生成镜像复制体 (-4 血/次)</span>
                          <span className="text-[#F8D46B] font-semibold shrink-0">击掌复制 →</span>
                        </>
                      ) : pickerMode === 'multi_purge' ? (
                        <>
                          <span className="text-[#8ba0b8]">
                            {isMultiSelected ? '已选中焚毁' : '点击勾选移除'}
                          </span>
                          <span className="text-[#fca5a5] font-semibold shrink-0">
                            {isMultiSelected ? '已选 ✓' : '选择'}
                          </span>
                        </>
                      ) : pendingPickerOption.effects.purgeThenGrantCardDefId ? (
                        <>
                          <span className="text-[#c084fc]">献祭换取「深渊断界」</span>
                          <span className="text-[#fca5a5] font-semibold shrink-0">投入裂缝 →</span>
                        </>
                      ) : (
                        <>
                          <span className="text-[#8ba0b8]">永久移出牌库</span>
                          <span className="text-[#fca5a5] font-semibold shrink-0">移除 →</span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* 4. MAIN STORY & OPTIONS PANEL */
          <div className="max-w-[780px] landscape-phone:max-w-[960px] mx-auto bg-[#0b111b]/95 border border-[#2b3c54] p-4 sm:p-7 md:p-8 landscape-phone:p-3.5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 landscape-phone:pb-2 border-b border-[#1e2b3e]">
              <div>
                <div className="text-[11px] sm:text-xs landscape-phone:text-[10px] tracking-[0.14em] sm:tracking-[0.18em] text-[#7DD3FC] font-semibold">
                  {event.locationTag} · {event.subtitle}
                </div>
                <h1 className="mt-1 sm:mt-1.5 landscape-phone:mt-0.5 font-display text-xl sm:text-2xl md:text-3xl landscape-phone:text-lg font-bold tracking-[0.06em] sm:tracking-[0.08em] text-[#eef4fa]">
                  {event.title}
                </h1>
              </div>
              <div className="w-10 h-10 sm:w-11 sm:h-11 landscape-phone:w-8 landscape-phone:h-8 bg-[#111a28] border border-[#2c3f5a] text-[#D4AF6A] flex items-center justify-center shrink-0">
                {event.artTone === 'ember' ? (
                  <Flame className="w-5 h-5 landscape-phone:w-4 landscape-phone:h-4 text-[#fb923c]" />
                ) : event.artTone === 'shrine' ? (
                  <Sparkles className="w-5 h-5 landscape-phone:w-4 landscape-phone:h-4 text-[#7DD3FC]" />
                ) : event.artTone === 'ruin' ? (
                  <Landmark className="w-5 h-5 landscape-phone:w-4 landscape-phone:h-4 text-[#D4AF6A]" />
                ) : (
                  <Compass className="w-5 h-5 landscape-phone:w-4 landscape-phone:h-4 text-[#7DD3FC]" />
                )}
              </div>
            </div>

            {/* Body: Stacked on desktop/portrait, Side-by-Side 2 Columns on landscape-phone */}
            <div className="landscape-phone:grid landscape-phone:grid-cols-12 landscape-phone:gap-4 landscape-phone:items-start landscape-phone:mt-2.5">
              {/* Narrative Prose */}
              <div className="mt-4 sm:mt-5 landscape-phone:mt-0 landscape-phone:col-span-5 space-y-3 landscape-phone:space-y-1.5 text-xs sm:text-sm landscape-phone:text-[11px] leading-6 sm:leading-7 landscape-phone:leading-5 text-[#c6d4e5] landscape-phone:border-r landscape-phone:border-[#1e2b3e] landscape-phone:pr-3">
                {event.narrative.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>

              <div className="landscape-phone:col-span-7">
                {resolvedOutcome ? (
                  /* OUTCOME EPILOGUE */
                  <div
                    data-testid="event-outcome-box"
                    className="mt-7 landscape-phone:mt-0 pt-5 landscape-phone:pt-0 border-t landscape-phone:border-t-0 border-[#1f2c40] space-y-4 landscape-phone:space-y-2.5"
                  >
                    <p className="text-sm landscape-phone:text-xs leading-relaxed text-[#eef4fa] italic">
                      “{resolvedOutcome.outcomeText}”
                    </p>

                    {resolvedOutcome.summaryTags.length > 0 && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs landscape-phone:text-[11px] font-semibold text-[#F8D46B]">
                        {resolvedOutcome.summaryTags.map((tag, i) => (
                          <React.Fragment key={i}>
                            {i > 0 && (
                              <span aria-hidden="true" className="text-[#4a607a]">
                                ·
                              </span>
                            )}
                            <span>{tag}</span>
                          </React.Fragment>
                        ))}
                      </div>
                    )}

                    <div className="pt-2 landscape-phone:pt-1 flex justify-end">
                      <button
                        type="button"
                        data-testid="event-continue-btn"
                        onClick={onContinueToMap}
                        className="px-6 landscape-phone:px-4 py-2.5 landscape-phone:py-2 bg-[#D4AF6A] hover:bg-[#e5c27f] text-[#090d14] font-semibold text-sm landscape-phone:text-xs tracking-wider cursor-pointer"
                      >
                        继续北境行军 →
                      </button>
                    </div>
                  </div>
                ) : (
                  /* CHOICE LIST */
                  <div className="mt-7 landscape-phone:mt-0 pt-5 landscape-phone:pt-0 border-t landscape-phone:border-t-0 border-[#1f2c40] space-y-3 landscape-phone:space-y-2">
                    {event.options.map((opt) => {
                      const status = isEventOptionAvailable(opt, run);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`event-option-${opt.id}`}
                          disabled={!status.available}
                          onClick={() => {
                            if (opt.effects.openCorpseGamble) {
                              setGambleActive(true);
                              setGambleTier(0);
                              setGambleCashoutStep(null);
                              setGamblePickedRare(null);
                              return;
                            }
                            if (
                              opt.effects.openCardUpgradePicker ||
                              opt.effects.openCardPurgePicker ||
                              opt.effects.openDuplicateCursedPicker ||
                              opt.effects.openMultiPurgeMax ||
                              opt.effects.openForgePicker
                            ) {
                              setPendingPickerOption(opt);
                              setMultiPurgeIds([]);
                              setForgeSwordId(null);
                              setForgeMagicId(null);
                            } else {
                              onChooseOption(opt);
                            }
                          }}
                          className="w-full text-left px-4 landscape-phone:px-3 py-3.5 landscape-phone:py-2 bg-[#101826] hover:bg-[#172338] disabled:opacity-45 border border-[#293a52] hover:border-[#D4AF6A] transition-colors flex flex-wrap items-center justify-between gap-2 sm:gap-3 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <span className="font-medium text-sm landscape-phone:text-xs text-[#eef4fa]">
                            {opt.label}
                          </span>
                          <span className="text-xs landscape-phone:text-[10px] font-mono-num text-[#9eb4cc]">
                            {status.available ? opt.hint : `不可选 · ${status.reason}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
