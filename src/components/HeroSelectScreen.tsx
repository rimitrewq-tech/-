import React, { useState } from 'react';
import { ArrowLeft, Flame, Info, Lock, Sparkles, Swords } from 'lucide-react';
import {
  CARD_DEFINITIONS,
  ELEMENT_META,
  PLAYER_MAX_FLASKS,
  PLAYER_MAX_HP,
  PLAYER_MAX_POISE,
  STARTING_DECK_RECIPE,
} from '../game/cards';
import {
  BLOOD_NUN_MAX_HP,
  BLOOD_NUN_PAIN_MAX,
  BLOOD_NUN_STARTING_DECK_RECIPE,
} from '../game/data/bloodNunCards';
import { RELIC_DEFINITIONS } from '../game/relics';
import type { CardDefId, ElementType, HeroId } from '../game/types';

const TITLE_BG_URL = '/src/assets/images/title_bg_1798268443483.jpg';

const ELEMENT_ORDER: ElementType[] = ['thunder', 'fire', 'water', 'wind', 'earth'];

const BLOOD_NUN_ROUTES = [
  {
    name: '血祭苦痛流',
    color: '#F43F5E',
    effect: '高频自残双倍积攒苦痛，触发炽血圣女变身，配合吸血与护盾逆转伤势',
  },
  {
    name: '合成圣器流',
    color: '#F59E0B',
    effect: '集齐 3 枚组件即刻锻出「血铸圣器」，本场每次受伤/自残永久叠加伤与削韧',
  },
  {
    name: '圣域十字架',
    color: '#34D399',
    effect: '插下阻敌阵地十字架，所在格及左右 1 格构筑回血/圣罚光环与撞击处刑',
  },
];

function getCardTopColor(defId: CardDefId): string {
  const def = CARD_DEFINITIONS[defId];
  if (def.dualElements && def.dualElements.length > 0) {
    return ELEMENT_META[def.dualElements[0]].color;
  }
  if (def.element) return ELEMENT_META[def.element].color;
  if (def.category === 'blood') return '#F43F5E';
  if (def.category === 'cross') return '#34D399';
  if (def.category === 'relic_art') return '#F59E0B';
  if (def.category === 'sword') return '#CBD5E1';
  if (def.category === 'action') return '#7DD3FC';
  return '#F8D46B';
}

function getCardCategoryLabel(defId: CardDefId): string {
  const def = CARD_DEFINITIONS[defId];
  if (def.categoryLabel) return def.categoryLabel;
  if (def.dualElements && def.dualElements.length === 2) {
    return `魔法·${ELEMENT_META[def.dualElements[0]].name}/${ELEMENT_META[def.dualElements[1]].name}`;
  }
  if (def.element) return `魔法·${ELEMENT_META[def.element].name}`;
  if (def.category === 'blood') return '血祭';
  if (def.category === 'cross') return '十字架';
  if (def.category === 'relic_art') return '圣器';
  if (def.category === 'sword') return '剑术';
  if (def.category === 'action') return '动作';
  return '姿态';
}

function getCardRangeLabel(defId: CardDefId): string {
  const def = CARD_DEFINITIONS[defId];
  if (def.remoteStrike) return '指定 2 格';
  if (def.placesCross) {
    return def.crossPlaceMode === 'self_or_adjacent' ? '自身或相邻 1 格' : `前方 ${def.crossMinDist ?? 1}~${def.crossMaxDist ?? 4} 格`;
  }
  if (def.blinkToCross) return '场上任意十字架';
  if (def.divineRetribution) return '前方 1~5 格';
  if (def.chargeStopOnEnemy) return `朝目标最多 ${def.moveDistance ?? 3} 格`;
  if (def.minRange !== undefined && def.maxRange !== undefined) {
    return `${def.minRange}~${def.maxRange} 格`;
  }
  if (def.moveDistance) return `移动 ${def.moveDistance} 格`;
  return '自身';
}

interface HeroSelectScreenProps {
  initialMode: 'expedition' | 'boss_rush';
  onBack: () => void;
  onStartGame: (mode: 'expedition' | 'boss_rush', heroId: HeroId) => void;
  onInspectCard: (defId: CardDefId) => void;
}

export const HeroSelectScreen: React.FC<HeroSelectScreenProps> = ({
  initialMode,
  onBack,
  onStartGame,
  onInspectCard,
}) => {
  const [selectedHero, setSelectedHero] = useState<HeroId | null>(null);
  const [mode, setMode] = useState<'expedition' | 'boss_rush'>(initialMode);
  const totalSpellbladeCards = STARTING_DECK_RECIPE.reduce((acc, item) => acc + item.count, 0);
  const totalBloodNunCards = BLOOD_NUN_STARTING_DECK_RECIPE.reduce((acc, item) => acc + item.count, 0);
  const barbedBelt = RELIC_DEFINITIONS.barbed_penance_belt;
  const spellbladeTassel = RELIC_DEFINITIONS.spellblade_tassel;

  return (
    <div
      data-testid="hero-select-screen"
      className="relative h-[100dvh] w-full overflow-hidden bg-[#070a0f] text-[#e2e8f0] select-none flex flex-col"
    >
      {/* Atmospheric Backdrop */}
      <img
        src={TITLE_BG_URL}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-30"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(6,9,15,0.92) 0%, rgba(7,10,16,0.88) 45%, rgba(5,8,14,0.97) 100%)',
        }}
      />

      {/* Top Navigation & Mode Bar */}
      <header className="relative z-10 w-full border-b border-[#223045] bg-[#080d16]/85 px-3 sm:px-6 landscape-phone:px-3 safe-px py-2.5 sm:py-3.5 landscape-phone:py-1.5 shrink-0">
        <div className="max-w-[1280px] mx-auto flex flex-wrap landscape-phone:flex-nowrap items-center justify-between gap-2.5 sm:gap-4 landscape-phone:gap-2">
          <div className="flex items-center gap-2.5 sm:gap-4 landscape-phone:gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="px-2.5 sm:px-3 landscape-phone:px-2 py-1.5 landscape-phone:py-1 bg-[#101826] hover:bg-[#1a2538] border border-[#2d3e56] text-xs landscape-phone:text-[11px] text-[#b8c8db] hover:text-[#eef4fa] flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline landscape-phone:hidden">返回标题</span>
              <span className="sm:hidden landscape-phone:inline">返回</span>
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-xl md:text-2xl landscape-phone:text-sm font-bold tracking-[0.1em] sm:tracking-[0.14em] text-[#eef4fa] truncate">
                行者择契 · 出征角色
              </h1>
            </div>
          </div>

          {/* Mode Toggle */}
          <div className="flex items-center gap-1 bg-[#0c121d] border border-[#243247] p-1 landscape-phone:p-0.5 w-full sm:w-auto landscape-phone:w-auto shrink-0">
            <button
              type="button"
              onClick={() => setMode('expedition')}
              className={`flex-1 sm:flex-initial px-3 sm:px-3.5 landscape-phone:px-2.5 py-1.5 landscape-phone:py-1 text-xs landscape-phone:text-[11px] font-medium tracking-wider cursor-pointer transition-colors whitespace-nowrap ${
                mode === 'expedition'
                  ? 'bg-[#D4AF6A] text-[#090d14] font-bold'
                  : 'text-[#9eb4cc] hover:text-[#eef4fa]'
              }`}
            >
              北境远征
            </button>
            <button
              type="button"
              onClick={() => setMode('boss_rush')}
              className={`flex-1 sm:flex-initial px-3 sm:px-3.5 landscape-phone:px-2.5 py-1.5 landscape-phone:py-1 text-xs landscape-phone:text-[11px] font-medium tracking-wider cursor-pointer transition-colors whitespace-nowrap ${
                mode === 'boss_rush'
                  ? 'bg-[#D4AF6A] text-[#090d14] font-bold'
                  : 'text-[#9eb4cc] hover:text-[#eef4fa]'
              }`}
            >
              直面神选 Boss
            </button>
          </div>
        </div>
      </header>

      {/* Main Roster & Detail Split */}
      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto landscape-phone:overflow-hidden px-3 sm:px-6 landscape-phone:px-3 safe-px py-4 sm:py-5 landscape-phone:py-2">
        <div className="max-w-[1280px] mx-auto landscape-phone:h-full flex flex-col lg:flex-row landscape-phone:flex-row gap-4 sm:gap-6 landscape-phone:gap-3 items-stretch">
          {/* LEFT: HERO ROSTER */}
          <aside className="w-full lg:w-[320px] landscape-phone:w-[224px] landscape-phone:overflow-y-auto shrink-0 flex flex-col gap-3 landscape-phone:gap-1.5">
            <div className="text-xs landscape-phone:text-[10px] tracking-[0.18em] text-[#8ba0b8] font-semibold">
              可选角色 · 2 / 3
            </div>

            {/* Hero 1: Spellblade */}
            <button
              type="button"
              data-testid="hero-card-spellblade"
              onClick={() => setSelectedHero('spellblade')}
              className={`text-left border border-l-[3px] transition-all duration-150 px-3.5 py-3 landscape-phone:px-2.5 landscape-phone:py-2 cursor-pointer ${
                selectedHero === 'spellblade'
                  ? 'bg-[#131d2d] border-[#D4AF6A] border-l-[#D4AF6A] shadow-[0_0_24px_rgba(212,175,106,0.16)]'
                  : 'bg-[#0c121d]/92 border-[#2d3e56] border-l-[#4f6d91] hover:border-[#7DD3FC] hover:border-l-[#7DD3FC] hover:bg-[#111a29]'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-display text-lg landscape-phone:text-sm font-bold text-[#eef4fa] tracking-wider">
                    魔剑士
                  </span>
                  <span
                    className={`text-[11px] landscape-phone:text-[9px] font-semibold px-1.5 landscape-phone:px-1 py-0.5 landscape-phone:py-0 border shrink-0 ${
                      selectedHero === 'spellblade'
                        ? 'bg-[#D4AF6A]/18 border-[#D4AF6A] text-[#F8D46B]'
                        : 'bg-[#162235] border-[#334863] text-[#7DD3FC]'
                    }`}
                  >
                    {selectedHero === 'spellblade' ? '已选定' : '点击查看'}
                  </span>
                </div>
                <div className="mt-1 landscape-phone:mt-0.5 text-xs landscape-phone:text-[10px] text-[#9eb4cc] truncate">
                  符文残刃 · 五元素附魔
                </div>
                <div className="mt-1.5 landscape-phone:mt-0.5 font-mono-num text-[11px] landscape-phone:text-[10px] text-[#7f95ae] flex items-center gap-1.5">
                  <span>{PLAYER_MAX_HP} HP</span>
                  <span>·</span>
                  <span>{PLAYER_MAX_POISE} 韧</span>
                  <span className="landscape-phone:hidden">· {totalSpellbladeCards} 张牌</span>
                </div>
              </div>
            </button>

            {/* Hero 2: Blood Oath Nun */}
            <button
              type="button"
              data-testid="hero-card-blood_nun"
              onClick={() => setSelectedHero('blood_nun')}
              className={`text-left border border-l-[3px] transition-all duration-150 px-3.5 py-3 landscape-phone:px-2.5 landscape-phone:py-2 cursor-pointer ${
                selectedHero === 'blood_nun'
                  ? 'bg-[#21121b] border-[#F43F5E] border-l-[#F43F5E] shadow-[0_0_24px_rgba(244,63,94,0.18)]'
                  : 'bg-[#0c121d]/92 border-[#2d3e56] border-l-[#8f2d45] hover:border-[#F43F5E]/80 hover:border-l-[#F43F5E] hover:bg-[#18121c]'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-display text-lg landscape-phone:text-sm font-bold text-[#eef4fa] tracking-wider">
                    血誓修女
                  </span>
                  <span
                    className={`text-[11px] landscape-phone:text-[9px] font-semibold px-1.5 landscape-phone:px-1 py-0.5 landscape-phone:py-0 border shrink-0 ${
                      selectedHero === 'blood_nun'
                        ? 'bg-[#F43F5E]/20 border-[#F43F5E] text-[#FDA4AF]'
                        : 'bg-[#24131c] border-[#592638] text-[#FB7185]'
                    }`}
                  >
                    {selectedHero === 'blood_nun' ? '已选定' : '新角色'}
                  </span>
                </div>
                <div className="mt-1 landscape-phone:mt-0.5 text-xs landscape-phone:text-[10px] text-[#c7a7b3] truncate">
                  邪道修女 · 苦痛变身 / 圣器 / 十字架
                </div>
                <div className="mt-1.5 landscape-phone:mt-0.5 font-mono-num text-[11px] landscape-phone:text-[10px] text-[#8d7985] flex items-center gap-1.5">
                  <span>{BLOOD_NUN_MAX_HP} HP</span>
                  <span>·</span>
                  <span>{PLAYER_MAX_POISE} 韧</span>
                  <span className="landscape-phone:hidden">· {totalBloodNunCards} 张牌</span>
                </div>
              </div>
            </button>

            {/* Locked Future Hero Slot */}
            <div
              aria-disabled="true"
              className="border border-l-[3px] border-[#1d2736] border-l-[#2c3a4f] bg-[#0a0f17]/75 px-3.5 py-3 landscape-phone:px-2.5 landscape-phone:py-2 opacity-55"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-display text-base landscape-phone:text-xs font-semibold text-[#7f94ad] tracking-wider">
                    灰烬猎手
                  </span>
                  <Lock className="w-3.5 h-3.5 landscape-phone:w-3 landscape-phone:h-3 text-[#556982] shrink-0" />
                </div>
                <div className="mt-1 landscape-phone:mt-0.5 text-xs landscape-phone:text-[10px] text-[#5e728a]">
                  未觉醒 · 敬请期待
                </div>
              </div>
            </div>
          </aside>

          {/* RIGHT: HERO DETAIL */}
          <section className="flex-1 min-w-0 landscape-phone:overflow-y-auto bg-[#0b111b]/92 border border-[#2c3d54] p-4 sm:p-5 md:p-6 landscape-phone:p-3 flex flex-col">
            {selectedHero === null ? (
              <div
                data-testid="hero-select-placeholder"
                className="flex-1 min-h-[220px] sm:min-h-[420px] landscape-phone:min-h-0 flex flex-col items-center justify-center text-center px-4 sm:px-6 landscape-phone:px-3"
              >
                <div className="w-12 h-12 sm:w-14 sm:h-14 landscape-phone:w-10 landscape-phone:h-10 border border-[#3a4f6b] bg-[#101826] flex items-center justify-center text-[#D4AF6A] mb-3 sm:mb-4 landscape-phone:mb-2">
                  <Swords className="w-6 h-6 landscape-phone:w-5 landscape-phone:h-5" />
                </div>
                <h2 className="font-display text-lg sm:text-2xl landscape-phone:text-base font-bold tracking-[0.1em] sm:tracking-[0.12em] text-[#eef4fa]">
                  <span className="hidden lg:inline landscape-phone:inline">点击左侧角色以检视契约</span>
                  <span className="lg:hidden landscape-phone:hidden">点击上方角色以检视契约</span>
                </h2>
                <p className="mt-2 landscape-phone:mt-1 text-xs sm:text-sm landscape-phone:text-[11px] text-[#9eb4cc] max-w-[460px] leading-relaxed">
                  点选「魔剑士」或「血誓修女」查看其专属初始遗物、职业被动与全部初始牌组详情，确认后再踏入极北战场。
                </p>
              </div>
            ) : selectedHero === 'spellblade' ? (
              <div data-testid="hero-detail-spellblade" className="flex flex-col gap-4 sm:gap-5 landscape-phone:gap-2.5">
                {/* Hero Header + Confirm CTA */}
                <div className="flex flex-wrap sm:flex-nowrap landscape-phone:flex-nowrap items-center justify-between gap-3 sm:gap-4 landscape-phone:gap-2 pb-4 landscape-phone:pb-2.5 border-b border-[#223045]">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                      <h2 className="font-display text-xl sm:text-2xl landscape-phone:text-base font-bold tracking-[0.1em] text-[#eef4fa]">
                        魔剑士
                      </h2>
                      <span className="font-mono-num text-xs landscape-phone:text-[10px] text-[#D4AF6A]">
                        HP {PLAYER_MAX_HP} · 韧性 {PLAYER_MAX_POISE} · 元素瓶 ×{PLAYER_MAX_FLASKS}
                      </span>
                    </div>
                    <p className="mt-1 landscape-phone:mt-0.5 text-xs landscape-phone:text-[10px] text-[#a8bacf] leading-relaxed landscape-phone:line-clamp-1">
                      以五系元素法术牵制与蓄势，借剑术爆发元素附魔；初始遗物【{spellbladeTassel.name}】首回合额外 +1 抽。
                    </p>
                  </div>

                  <button
                    type="button"
                    data-testid="hero-confirm-start"
                    onClick={() => onStartGame(mode, 'spellblade')}
                    className="w-full sm:w-auto landscape-phone:w-auto min-h-[44px] landscape-phone:min-h-[34px] px-7 landscape-phone:px-4 py-3 landscape-phone:py-1.5 bg-[#D4AF6A] hover:bg-[#e1be7c] active:translate-y-px text-[#090d14] font-bold text-sm landscape-phone:text-xs tracking-[0.12em] landscape-phone:tracking-wider transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {mode === 'expedition' ? '以魔剑士出征 · 开始远征' : '以魔剑士出征 · 直面神选'}
                  </button>
                </div>

                {/* Passive Ability Panel */}
                <div className="bg-[#0e1624] border border-[#2d4059] p-4 landscape-phone:p-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 landscape-phone:w-3.5 landscape-phone:h-3.5 text-[#D4AF6A]" />
                      <h3 className="font-display text-base landscape-phone:text-xs font-bold text-[#F8D46B] tracking-wider">
                        专属被动 · 元素附魔
                      </h3>
                    </div>
                    <span className="text-xs landscape-phone:text-[10px] text-[#9eb4cc]">
                      打出魔法获得对应附魔，下一次剑术触发并消耗，可跨回合保留
                    </span>
                  </div>

                  <div className="mt-3 landscape-phone:mt-2 grid grid-cols-2 sm:grid-cols-5 landscape-phone:grid-cols-5 gap-2 landscape-phone:gap-1.5">
                    {ELEMENT_ORDER.map((el) => {
                      const meta = ELEMENT_META[el];
                      return (
                        <div
                          key={el}
                          className="border border-[#24344a] bg-[#0a101a] px-2.5 py-2 landscape-phone:px-1.5 landscape-phone:py-1"
                          style={{ borderTopColor: meta.color, borderTopWidth: '2px' }}
                        >
                          <div className="text-xs landscape-phone:text-[10px] font-bold" style={{ color: meta.color }}>
                            {meta.label}
                          </div>
                          <div className="mt-1 landscape-phone:mt-0.5 text-[11px] landscape-phone:text-[9px] leading-snug text-[#c6d4e5]">
                            {meta.effect}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Starting Deck Grid */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3 landscape-phone:mb-1.5">
                    <h3 className="font-display text-base landscape-phone:text-xs font-bold text-[#eef4fa] tracking-wider">
                      初始牌组 · 共 {totalSpellbladeCards} 张
                    </h3>
                    <span className="text-xs landscape-phone:text-[10px] text-[#8ba0b8]">
                      点击任意卡牌查看完整机制与词条
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 landscape-phone:grid-cols-2 gap-2.5 landscape-phone:gap-1.5">
                    {STARTING_DECK_RECIPE.map(({ defId, count }) => {
                      const def = CARD_DEFINITIONS[defId];
                      const topColor = getCardTopColor(defId);
                      return (
                        <button
                          key={defId}
                          type="button"
                          data-testid={`hero-starter-card-${defId}`}
                          onClick={() => onInspectCard(defId)}
                          className="text-left bg-[#101826] hover:bg-[#172336] border border-[#26364c] hover:border-[#D4AF6A] transition-colors flex flex-col justify-between cursor-pointer"
                        >
                          <div className="h-[3px] w-full" style={{ backgroundColor: topColor }} />
                          <div className="p-3 landscape-phone:p-2 w-full">
                            <div className="flex items-baseline justify-between gap-2">
                              <div className="flex items-baseline gap-2 min-w-0">
                                <span className="font-display text-sm landscape-phone:text-xs font-bold text-[#eef4fa] truncate">
                                  {def.name}
                                </span>
                                <span className="font-mono-num text-xs landscape-phone:text-[10px] font-bold text-[#D4AF6A] shrink-0">
                                  ×{count}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="font-mono-num text-[11px] landscape-phone:text-[10px] text-[#D4AF6A]">
                                  {def.beats} 拍
                                </span>
                                <Info className="w-3.5 h-3.5 landscape-phone:w-3 landscape-phone:h-3 text-[#7f95ae]" />
                              </div>
                            </div>

                            <div className="mt-0.5 text-[11px] landscape-phone:text-[10px] flex items-center gap-1.5 text-[#8ba0b8]">
                              <span style={{ color: topColor }}>{getCardCategoryLabel(defId)}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-num">{getCardRangeLabel(defId)}</span>
                            </div>

                            <p className="mt-1.5 landscape-phone:mt-1 text-[11px] landscape-phone:text-[10px] leading-snug text-[#b8c8db] landscape-phone:line-clamp-2">
                              {def.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div data-testid="hero-detail-blood_nun" className="flex flex-col gap-4 sm:gap-5 landscape-phone:gap-2.5">
                {/* Blood Nun Header + Confirm CTA */}
                <div className="flex flex-wrap sm:flex-nowrap landscape-phone:flex-nowrap items-center justify-between gap-3 sm:gap-4 landscape-phone:gap-2 pb-4 landscape-phone:pb-2.5 border-b border-[#3b202d]">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                      <h2 className="font-display text-xl sm:text-2xl landscape-phone:text-base font-bold tracking-[0.1em] text-[#eef4fa]">
                        血誓修女
                      </h2>
                      <span className="font-mono-num text-xs landscape-phone:text-[10px] text-[#FDA4AF]">
                        HP {BLOOD_NUN_MAX_HP} · 韧性 {PLAYER_MAX_POISE} · 元素瓶 ×{PLAYER_MAX_FLASKS}
                      </span>
                    </div>
                    <p className="mt-1 landscape-phone:mt-0.5 text-xs landscape-phone:text-[10px] text-[#c7b0ba] leading-relaxed landscape-phone:line-clamp-1">
                      离经叛道的混乱正义邪道修女——专属初始遗物【{barbedBelt.name}】：{barbedBelt.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    data-testid="hero-confirm-start"
                    onClick={() => onStartGame(mode, 'blood_nun')}
                    className="w-full sm:w-auto landscape-phone:w-auto min-h-[44px] landscape-phone:min-h-[34px] px-7 landscape-phone:px-4 py-3 landscape-phone:py-1.5 bg-[#E11D48] hover:bg-[#F43F5E] active:translate-y-px text-[#fff1f2] font-bold text-sm landscape-phone:text-xs tracking-[0.12em] landscape-phone:tracking-wider transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {mode === 'expedition' ? '以血誓修女出征 · 开始远征' : '以血誓修女出征 · 直面神选'}
                  </button>
                </div>

                {/* Passive Ability Panel: Pain Stigmata & Sanguine Saintess */}
                <div className="bg-[#180f18] border border-[#522436] p-4 landscape-phone:p-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Flame className="w-4 h-4 landscape-phone:w-3.5 landscape-phone:h-3.5 text-[#F43F5E]" />
                      <h3 className="font-display text-base landscape-phone:text-xs font-bold text-[#FDA4AF] tracking-wider">
                        专属被动 · 苦痛圣痕 · 炽血变身（0 / {BLOOD_NUN_PAIN_MAX}）
                      </h3>
                    </div>
                    <span className="text-xs landscape-phone:text-[10px] text-[#d6b4c0]">
                      受敌伤 1:1 / 自残 1:2 获苦痛 · 满 {BLOOD_NUN_PAIN_MAX} 点变身【炽血圣女】
                    </span>
                  </div>

                  <p className="mt-2 landscape-phone:mt-1 text-xs landscape-phone:text-[10px] leading-relaxed text-[#e6cbd4]">
                    变身瞬间对前方 1~3 格降下圣血冲击（8 伤、2 削韧）并立刻回复 10 血（首变 +8 血）；持续本回合剩余拍数 + 下一整回合，期间所有攻击 +5 伤、+1 削韧、攻击距离 +1 且自带霸体与 10% 吸血。
                  </p>

                  <div className="mt-3 landscape-phone:mt-2 grid grid-cols-1 sm:grid-cols-3 landscape-phone:grid-cols-3 gap-2 landscape-phone:gap-1.5">
                    {BLOOD_NUN_ROUTES.map((rt) => (
                      <div
                        key={rt.name}
                        className="border border-[#3a202e] bg-[#100a11] px-2.5 py-2 landscape-phone:px-1.5 landscape-phone:py-1"
                        style={{ borderTopColor: rt.color, borderTopWidth: '2px' }}
                      >
                        <div className="text-xs landscape-phone:text-[10px] font-bold" style={{ color: rt.color }}>
                          {rt.name}
                        </div>
                        <div className="mt-1 landscape-phone:mt-0.5 text-[11px] landscape-phone:text-[9px] leading-snug text-[#d4c4cc]">
                          {rt.effect}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Blood Nun Starting Deck Grid (15 cards / 9 types) */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3 landscape-phone:mb-1.5">
                    <h3 className="font-display text-base landscape-phone:text-xs font-bold text-[#eef4fa] tracking-wider">
                      初始牌组 · 共 {totalBloodNunCards} 张（{BLOOD_NUN_STARTING_DECK_RECIPE.length} 种）
                    </h3>
                    <span className="text-xs landscape-phone:text-[10px] text-[#8ba0b8]">
                      点击任意卡牌查看完整机制与词条
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 landscape-phone:grid-cols-2 gap-2.5 landscape-phone:gap-1.5">
                    {BLOOD_NUN_STARTING_DECK_RECIPE.map(({ defId, count }) => {
                      const def = CARD_DEFINITIONS[defId];
                      const topColor = getCardTopColor(defId);
                      return (
                        <button
                          key={defId}
                          type="button"
                          data-testid={`hero-starter-card-${defId}`}
                          onClick={() => onInspectCard(defId)}
                          className="text-left bg-[#13111c] hover:bg-[#1d1727] border border-[#362538] hover:border-[#F43F5E] transition-colors flex flex-col justify-between cursor-pointer"
                        >
                          <div className="h-[3px] w-full" style={{ backgroundColor: topColor }} />
                          <div className="p-3 landscape-phone:p-2 w-full">
                            <div className="flex items-baseline justify-between gap-2">
                              <div className="flex items-baseline gap-2 min-w-0">
                                <span className="font-display text-sm landscape-phone:text-xs font-bold text-[#eef4fa] truncate">
                                  {def.name}
                                </span>
                                <span className="font-mono-num text-xs landscape-phone:text-[10px] font-bold text-[#FDA4AF] shrink-0">
                                  ×{count}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="font-mono-num text-[11px] landscape-phone:text-[10px] text-[#D4AF6A]">
                                  {def.beats} 拍
                                </span>
                                <Info className="w-3.5 h-3.5 landscape-phone:w-3 landscape-phone:h-3 text-[#7f95ae]" />
                              </div>
                            </div>

                            <div className="mt-0.5 text-[11px] landscape-phone:text-[10px] flex items-center gap-1.5 text-[#8ba0b8]">
                              <span style={{ color: topColor }}>{getCardCategoryLabel(defId)}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-num">{getCardRangeLabel(defId)}</span>
                            </div>

                            <p className="mt-1.5 landscape-phone:mt-1 text-[11px] landscape-phone:text-[10px] leading-snug text-[#c6b9c4] landscape-phone:line-clamp-2">
                              {def.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};
