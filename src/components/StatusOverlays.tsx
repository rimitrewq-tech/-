import React, { useEffect, useState } from 'react';
import {
  HelpCircle,
  Info,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BOSS_PHASE2_DAMAGE_BONUS, BOSS_PHASE2_THRESHOLD, ELEMENT_META } from '../game/cards';
import { computeSacredRelicStats } from '../game/data/bloodNunCards';
import { computeWindForTurn } from '../game/data/terrains';
import type { TurnForecast } from '../game/engine';
import { getRelicDisplayForHero, RELIC_DEFINITIONS } from '../game/relics';
import type {
  ActiveWindState,
  ActorSnapshot,
  BattlefieldTerrain,
  BattleStats,
  BattleStatus,
  CompanionState,
  HeroId,
  RelicId,
  SacredRelicState,
} from '../game/types';
import { FullscreenToggleButton } from './OrientationPrompt';
import { RelicIconSvg, RelicStrip } from './RelicBadge';

interface CombatHudBarProps {
  turn: number;
  turnLimit?: number;
  mothersScabbardTriggered?: boolean;
  undyingHeartState?: 'ready' | 'revived' | null;
  abyssalSeverActive?: boolean;
  stageLabel: string;
  deckSize: number;
  relics?: RelicId[];
  bossPatternName: string;
  player: ActorSnapshot;
  boss: ActorSnapshot;
  sacredRelic?: SacredRelicState | null;
  companion?: CompanionState | null;
  terrain?: BattlefieldTerrain;
  activeWind?: ActiveWindState | null;
  turnForecast?: TurnForecast | null;
  muted: boolean;
  isReplaying: boolean;
  replayLabel: string;
  onToggleMute: () => void;
  onOpenDeck: () => void;
  onOpenRules: () => void;
  onOpenEnemyIntel?: () => void;
  onPause: () => void;
  onRestart: () => void;
  onStopReplay: () => void;
}

export const CombatHudBar: React.FC<CombatHudBarProps> = ({
  turn,
  turnLimit,
  mothersScabbardTriggered,
  undyingHeartState,
  abyssalSeverActive,
  stageLabel,
  deckSize,
  relics = [],
  bossPatternName,
  player,
  boss,
  sacredRelic = null,
  companion = null,
  terrain,
  activeWind = null,
  turnForecast,
  muted,
  isReplaying,
  replayLabel,
  onToggleMute,
  onOpenDeck,
  onOpenRules,
  onOpenEnemyIntel,
  onPause,
  onRestart,
  onStopReplay,
}) => {
  const [playerTrailHp, setPlayerTrailHp] = useState(player.hp);
  const [bossTrailHp, setBossTrailHp] = useState(boss.hp);

  useEffect(() => {
    const id = window.setTimeout(() => setPlayerTrailHp(player.hp), 340);
    return () => window.clearTimeout(id);
  }, [player.hp]);

  useEffect(() => {
    const id = window.setTimeout(() => setBossTrailHp(boss.hp), 340);
    return () => window.clearTimeout(id);
  }, [boss.hp]);

  const pHpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
  const pTrailPct = Math.max(pHpPct, Math.min(100, (playerTrailHp / player.maxHp) * 100));
  const bHpPct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
  const bTrailPct = Math.max(bHpPct, Math.min(100, (bossTrailHp / boss.maxHp) * 100));
  const phaseThresholdPct = (BOSS_PHASE2_THRESHOLD / boss.maxHp) * 100;
  const isBossEnemy = boss.isBoss ?? true;
  const bossPhase = isBossEnemy ? (boss.phase ?? 1) : 1;
  const enemyName = boss.name ?? '北境神选冠军';
  const enchants = player.enchants ?? [];
  const isBloodNun = player.heroId === 'blood_nun';
  const isSaintess = isBloodNun && (player.transformedTurnsRemaining ?? 0) > 0;
  const heroDisplayName = isBloodNun ? (isSaintess ? '炽血圣女' : '血誓修女') : '魔剑士';
  const pain = player.pain ?? 0;
  const maxPain = player.maxPain ?? 25;
  const painPct = Math.max(0, Math.min(100, (pain / Math.max(1, maxPain)) * 100));
  const relicThreshold = relics.includes('living_reliquary') ? 2 : 3;
  const sacredStats = sacredRelic ? computeSacredRelicStats(sacredRelic) : null;
  const showSacredRelicBadge =
    isBloodNun &&
    Boolean(sacredRelic && (sacredRelic.crafted || sacredRelic.components.length > 0));

  const pEndPct = turnForecast
    ? Math.max(0, Math.min(100, (turnForecast.playerEndHp / player.maxHp) * 100))
    : pHpPct;
  const bEndPct = turnForecast
    ? Math.max(0, Math.min(100, (turnForecast.bossEndHp / boss.maxHp) * 100))
    : bHpPct;
  const nextTurnWind =
    !activeWind && terrain?.windSchedule && terrain.windSchedule !== 'none'
      ? computeWindForTurn(terrain.windSchedule, turn + 1, bossPhase)
      : null;
  const hasSpecialTerrain = Boolean(terrain && terrain.id !== 'standard');

  return (
    <div className="w-full bg-[#090d15] border-b border-[#243144] shrink-0">
      {/* SINGLE-ROW LANDSCAPE PHONE HUD (max-height: 520px & min-width: 560px) */}
      <div
        data-testid="landscape-hud-bar"
        className="hidden landscape-phone:flex items-center justify-between gap-2 h-[38px] px-2 safe-px"
      >
        {isReplaying ? (
          <div className="flex items-center justify-between w-full gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-display text-xs font-bold text-[#F8D46B] shrink-0">全程回放</span>
              <span className="font-mono-num text-[11px] text-[#a8bacf] truncate">{replayLabel}</span>
            </div>
            <button
              type="button"
              onClick={onStopReplay}
              className="px-2.5 py-1 text-[11px] font-medium bg-[#1a2434] border border-[#4b607d] text-[#eef4fa] shrink-0"
            >
              结束回放
            </button>
          </div>
        ) : (
          <>
            {/* Player Compact Strip */}
            <div className="flex items-center gap-1.5 min-w-[128px] flex-1 max-w-[235px]">
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-1 text-[10px] leading-none">
                  <span
                    className={`font-display font-bold shrink-0 ${
                      isSaintess ? 'text-[#FDA4AF]' : 'text-[#eef4fa]'
                    }`}
                  >
                    {heroDisplayName}
                  </span>
                  <span className="font-mono-num text-[#D4AF6A] shrink-0">
                    韧{player.poise}/{player.maxPoise}
                    {player.shield > 0 && <span className="text-[#93C5FD] ml-1">盾{player.shield}</span>}
                    {isBloodNun ? (
                      isSaintess ? (
                        <span className="ml-1 font-sans font-bold text-[#F43F5E]">
                          炽血·{player.transformedTurnsRemaining}回
                        </span>
                      ) : (
                        <span className="ml-1 font-mono-num text-[#FB7185]">
                          苦痛{pain}/{maxPain}
                        </span>
                      )
                    ) : (
                      enchants.length > 0 && (
                        <span
                          className="ml-1 font-sans font-semibold"
                          style={{ color: ELEMENT_META[enchants[0]].color }}
                        >
                          {enchants.map((el) => ELEMENT_META[el].name).join('/')}
                        </span>
                      )
                    )}
                    {showSacredRelicBadge && sacredRelic && sacredStats && (
                      <span className="ml-1 text-[#F59E0B]">
                        {sacredRelic.crafted
                          ? `圣${sacredStats.damage}`
                          : `圣${sacredRelic.components.length}/${relicThreshold}`}
                      </span>
                    )}
                  </span>
                  <span className="font-mono-num font-semibold text-[#eef4fa] shrink-0">
                    {Math.round(player.hp)}/{player.maxHp}
                  </span>
                </div>
                <div className="relative mt-1 h-1.5 w-full bg-[#131b27] border border-[#2c3c52] overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-[#D4AF6A]/65 transition-all duration-300"
                    style={{ width: `${pTrailPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 bg-[#c93f3b] transition-all duration-150"
                    style={{ width: `${pHpPct}%` }}
                  />
                  {turnForecast && pEndPct < pHpPct && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-0 bg-[#fca5a5]/85"
                      style={{ left: `${pEndPct}%`, width: `${pHpPct - pEndPct}%` }}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Landscape Mobile Equipped Relics */}
            {relics.length > 0 && (
              <div
                data-testid="landscape-relic-tray"
                className="flex items-center gap-1 pl-1.5 border-l border-[#1f2c3f] shrink-0 max-w-[104px] min-[740px]:max-w-[148px] overflow-x-auto no-scrollbar"
              >
                <RelicStrip
                  relics={relics}
                  heroId={player.heroId}
                  size="xs"
                  testId="landscape-relic-strip"
                />
              </div>
            )}

            {/* Center Turn / Pattern / Terrain / Wind */}
            <div className="flex items-center gap-1.5 shrink-0 text-[10px] px-1">
              <span className="font-mono-num font-bold text-[#D4AF6A]">
                {turnLimit ? `限${turn}/${turnLimit}` : `T${turn}`}
              </span>
              <span className="font-display font-semibold text-[#dce7f3] max-w-[92px] truncate">
                {bossPatternName}
              </span>
              {bossPhase === 2 && (
                <span className="font-bold text-[#f27c7c]">二阶</span>
              )}
              {activeWind ? (
                <span className="font-bold text-[#7DD3FC] px-1 bg-[#0e2236] border border-[#38bdf8]/45">
                  {activeWind.dir === -1 ? '←西风' : '东风→'}
                </span>
              ) : hasSpecialTerrain && terrain ? (
                <span className="hidden min-[740px]:inline text-[#7DD3FC]/90 max-w-[64px] truncate">
                  {terrain.name}
                </span>
              ) : null}
            </div>

            {/* Enemy Compact Strip + Intel & Utility Controls */}
            <div className="flex items-center gap-1.5 min-w-0 flex-1 max-w-[310px] justify-end">
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-1 text-[10px] leading-none">
                  <span className="font-mono-num font-semibold text-[#eef4fa] shrink-0">
                    {Math.round(boss.hp)}/{boss.maxHp}
                  </span>
                  <span
                    className={`font-mono-num shrink-0 ${
                      boss.staggeredThisTurn ? 'text-[#FBBF24] font-bold' : 'text-[#7DD3FC]'
                    }`}
                  >
                    {boss.staggeredThisTurn ? '破防' : `韧${boss.poise}/${boss.maxPoise}`}
                    {boss.shield > 0 && <span className="text-[#93C5FD] ml-1">盾{boss.shield}</span>}
                  </span>
                  <span className="font-display font-bold text-[#eef4fa] truncate">
                    {enemyName}
                  </span>
                </div>
                <div className="relative mt-1 h-1.5 w-full bg-[#131b27] border border-[#2c3c52] overflow-hidden">
                  <div
                    className="absolute inset-y-0 right-0 bg-[#D4AF6A]/65 transition-all duration-300"
                    style={{ width: `${bTrailPct}%` }}
                  />
                  <div
                    className={`absolute inset-y-0 right-0 transition-all duration-150 ${
                      bossPhase === 2 ? 'bg-[#d94646]' : isBossEnemy ? 'bg-[#4682b4]' : 'bg-[#5c7ea3]'
                    }`}
                    style={{ width: `${bHpPct}%` }}
                  />
                  {turnForecast && bEndPct < bHpPct && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-0 bg-[#F59E0B]/90"
                      style={{ right: `${bEndPct}%`, width: `${bHpPct - bEndPct}%` }}
                    />
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {onOpenEnemyIntel && (
                  <button
                    type="button"
                    data-testid="hud-enemy-intel-btn-landscape"
                    aria-label="查看敌人机制与技能详情"
                    onClick={onOpenEnemyIntel}
                    className="h-6 px-1.5 flex items-center gap-0.5 bg-[#1a2233] border border-[#4a6285] text-[#F8D46B] text-[10px] font-semibold cursor-pointer"
                  >
                    <Info className="w-3 h-3" />
                    <span>敌情</span>
                  </button>
                )}
                <button
                  type="button"
                  aria-label={`查看牌库 (${deckSize}张)`}
                  onClick={onOpenDeck}
                  className="h-6 px-1.5 flex items-center justify-center gap-0.5 bg-[#121925] border border-[#2c3c52] text-[#a8bacf]"
                >
                  <Layers className="w-3 h-3" />
                  <span className="font-mono-num text-[10px]">{deckSize}</span>
                </button>
                <FullscreenToggleButton compact />
                <button
                  type="button"
                  aria-label={muted ? '取消静音' : '静音'}
                  onClick={onToggleMute}
                  className="w-6 h-6 flex items-center justify-center bg-[#121925] border border-[#2c3c52] text-[#a8bacf]"
                >
                  {muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  aria-label="暂停"
                  onClick={onPause}
                  className="w-6 h-6 flex items-center justify-center bg-[#121925] border border-[#2c3c52] text-[#a8bacf]"
                >
                  <Pause className="w-3 h-3" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* COMPACT MOBILE PORTRAIT HUD (< lg and not landscape-phone) */}
      <div className="flex lg:hidden landscape-phone:hidden flex-col px-2.5 py-1.5 gap-1">
        {/* Row 1: Turn/Stage/Pattern + Utility Icons */}
        <div className="flex items-center justify-between gap-2">
          {isReplaying ? (
            <div className="flex items-center justify-between w-full gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-display text-xs font-bold text-[#F8D46B] shrink-0">全程回放</span>
                <span className="font-mono-num text-[11px] text-[#a8bacf] truncate">{replayLabel}</span>
              </div>
              <button
                type="button"
                onClick={onStopReplay}
                className="px-2.5 py-1 text-[11px] font-medium bg-[#1a2434] border border-[#4b607d] text-[#eef4fa] shrink-0"
              >
                结束回放
              </button>
            </div>
          ) : (
            <>
              <div className="min-w-0 flex-1 flex items-center gap-1.5 text-[11px]">
                <span className="font-mono-num font-bold text-[#D4AF6A] shrink-0">
                  {turnLimit ? `限${turn}/${turnLimit}` : `T${turn}`}
                </span>
                <span className="text-[#4a607a]">·</span>
                <span className="font-display font-semibold text-[#dce7f3] truncate">
                  {bossPatternName}
                </span>
                {bossPhase === 2 && (
                  <span className="text-[10px] font-bold text-[#f27c7c] shrink-0">二阶</span>
                )}
                {abyssalSeverActive && (
                  <span className="text-[10px] font-bold text-[#c084fc] shrink-0">伤×2</span>
                )}
                {activeWind ? (
                  <span className="text-[10px] font-bold text-[#7DD3FC] shrink-0">
                    {activeWind.dir === -1 ? '←西风' : '东风→'}
                  </span>
                ) : hasSpecialTerrain && terrain ? (
                  <span className="text-[10px] text-[#7DD3FC]/85 shrink-0 truncate max-w-[72px]">
                    {terrain.name}
                  </span>
                ) : null}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  aria-label={`查看牌库 (${deckSize}张)`}
                  onClick={onOpenDeck}
                  className="h-7 px-1.5 flex items-center justify-center gap-0.5 bg-[#121925] border border-[#2c3c52] text-[#a8bacf]"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span className="font-mono-num text-[10px]">{deckSize}</span>
                </button>
                <button
                  type="button"
                  aria-label={muted ? '取消静音' : '静音'}
                  onClick={onToggleMute}
                  className="w-7 h-7 flex items-center justify-center bg-[#121925] border border-[#2c3c52] text-[#a8bacf]"
                >
                  {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  aria-label="查看战斗法则"
                  onClick={onOpenRules}
                  className="w-7 h-7 flex items-center justify-center bg-[#121925] border border-[#2c3c52] text-[#a8bacf]"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="暂停"
                  onClick={onPause}
                  className="w-7 h-7 flex items-center justify-center bg-[#121925] border border-[#2c3c52] text-[#a8bacf]"
                >
                  <Pause className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          )}
        </div>

        {/* Row 2: Player vs Enemy compact HP & Poise */}
        <div className="grid grid-cols-2 gap-2.5">
          {/* Mobile Player */}
          <div className="min-w-0">
            <div className="flex items-baseline justify-between gap-1 text-[11px]">
              <span
                className={`font-display font-bold truncate ${
                  isSaintess ? 'text-[#FDA4AF]' : 'text-[#eef4fa]'
                }`}
              >
                {heroDisplayName}
              </span>
              <span className="font-mono-num font-semibold text-[#eef4fa] shrink-0">
                {turnForecast && turnForecast.playerNetHpDelta < 0 && (
                  <span className="text-[#fca5a5] text-[10px] mr-1">
                    {turnForecast.playerWillDie ? '致命' : turnForecast.playerNetHpDelta}
                  </span>
                )}
                {Math.round(player.hp)}
                <span className="text-[#6f849d] text-[10px]">/{player.maxHp}</span>
              </span>
            </div>
            <div className="relative mt-0.5 h-2 w-full bg-[#131b27] border border-[#2c3c52] overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-[#D4AF6A]/65 transition-all duration-300"
                style={{ width: `${pTrailPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 bg-[#c93f3b] transition-all duration-150"
                style={{ width: `${pHpPct}%` }}
              />
              {turnForecast && pEndPct < pHpPct && (
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 bg-[#fca5a5]/80"
                  style={{ left: `${pEndPct}%`, width: `${pHpPct - pEndPct}%` }}
                />
              )}
            </div>
            <div className="mt-0.5 flex items-center justify-between gap-1 text-[10px] font-mono-num">
              <span className="text-[#D4AF6A]">
                韧{player.poise}/{player.maxPoise}
                {player.shield > 0 && <span className="text-[#93C5FD] ml-1">盾{player.shield}</span>}
                {player.burn > 0 && <span className="text-[#F97352] ml-1">燃{player.burn}</span>}
              </span>
              {isBloodNun ? (
                <span className={isSaintess ? 'text-[#F43F5E] font-bold truncate' : 'text-[#FB7185] truncate'}>
                  {isSaintess ? `炽血圣女·${player.transformedTurnsRemaining}回` : `苦痛 ${pain}/${maxPain}`}
                </span>
              ) : (
                <span className="truncate" style={{ color: enchants[0] ? ELEMENT_META[enchants[0]].color : '#7f94ad' }}>
                  {enchants.length > 0
                    ? enchants.map((el) => ELEMENT_META[el].name).join('/') + '附'
                    : `格${player.pos}`}
                </span>
              )}
            </div>
          </div>

          {/* Mobile Enemy */}
          <div className="min-w-0">
            <div className="flex items-baseline justify-between gap-1 text-[11px]">
              <span className="font-mono-num font-semibold text-[#eef4fa] shrink-0">
                {Math.round(boss.hp)}
                <span className="text-[#6f849d] text-[10px]">/{boss.maxHp}</span>
                {turnForecast && turnForecast.bossTotalDmgDealt > 0 && (
                  <span className="text-[#F8D46B] text-[10px] ml-1">
                    {turnForecast.bossWillDie ? '斩杀' : `-${turnForecast.bossTotalDmgDealt}`}
                  </span>
                )}
              </span>
              <div className="flex items-center gap-1 min-w-0">
                <span className="font-display font-bold text-[#eef4fa] truncate">{enemyName}</span>
                {onOpenEnemyIntel && (
                  <button
                    type="button"
                    aria-label="查看敌情与机制"
                    onClick={onOpenEnemyIntel}
                    className="px-1 py-0 bg-[#182233] border border-[#3e5473] text-[#F8D46B] text-[9px] font-semibold flex items-center gap-0.5 shrink-0 cursor-pointer"
                  >
                    <Info className="w-2.5 h-2.5" />
                    敌情
                  </button>
                )}
              </div>
            </div>
            <div className="relative mt-0.5 h-2 w-full bg-[#131b27] border border-[#2c3c52] overflow-hidden">
              <div
                className="absolute inset-y-0 right-0 bg-[#D4AF6A]/65 transition-all duration-300"
                style={{ width: `${bTrailPct}%` }}
              />
              <div
                className={`absolute inset-y-0 right-0 transition-all duration-150 ${
                  bossPhase === 2 ? 'bg-[#d94646]' : isBossEnemy ? 'bg-[#4682b4]' : 'bg-[#5c7ea3]'
                }`}
                style={{ width: `${bHpPct}%` }}
              />
              {turnForecast && bEndPct < bHpPct && (
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 bg-[#F59E0B]/90"
                  style={{ right: `${bEndPct}%`, width: `${bHpPct - bEndPct}%` }}
                />
              )}
            </div>
            <div className="mt-0.5 flex items-center justify-between gap-1 text-[10px] font-mono-num">
              <span className="text-[#8ba0b8] truncate">
                格{boss.pos}
                {companion?.alive && (
                  <span className="text-[#d8b4fe] ml-1">
                    影狼{companion.hp}·格{companion.pos}
                  </span>
                )}
                {boss.airborne && <span className="text-[#F8D46B] ml-1">凌空</span>}
                {boss.shield > 0 && <span className="text-[#93C5FD] ml-1">盾{boss.shield}</span>}
                {boss.burn > 0 && <span className="text-[#F97352] ml-1">燃{boss.burn}</span>}
              </span>
              <span className={boss.staggeredThisTurn ? 'text-[#FBBF24] font-bold' : 'text-[#7DD3FC]'}>
                {boss.staggeredThisTurn ? '破防×1.5' : `韧${boss.poise}/${boss.maxPoise}`}
              </span>
            </div>
          </div>
        </div>

        {/* Row 3: Dedicated Mobile Portrait Equipped Relics Row */}
        {relics.length > 0 && (
          <div
            data-testid="portrait-relic-tray"
            className="flex items-center gap-1.5 pt-1 border-t border-[#182233]"
          >
            <span className="text-[10px] font-semibold text-[#8ba0b8] shrink-0">遗物</span>
            <div className="flex-1 min-w-0 overflow-x-auto no-scrollbar">
              <RelicStrip
                relics={relics}
                heroId={player.heroId}
                size="xs"
                testId="portrait-relic-strip"
              />
            </div>
          </div>
        )}
      </div>

      {/* DESKTOP COMBAT HUD (>= lg and not landscape-phone) */}
      <div className="hidden lg:flex landscape-phone:hidden w-full px-4 py-2.5 items-center justify-between gap-4">
      {/* LEFT: PLAYER HUD */}
      <div className="flex items-center gap-3 min-w-0 flex-1 max-w-[468px]">
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 truncate">
              <span
                data-testid="hud-hero-name"
                className={`font-display text-sm font-bold tracking-wide whitespace-nowrap ${
                  isSaintess ? 'text-[#FDA4AF]' : 'text-[#eef4fa]'
                }`}
              >
                {heroDisplayName}
              </span>
              {isBloodNun ? (
                <div className="flex items-center gap-1.5 min-w-0">
                  {isSaintess ? (
                    <span
                      data-testid="hud-pain-status"
                      className="text-xs font-bold text-[#F43F5E] whitespace-nowrap"
                    >
                      炽血变身 · 剩{player.transformedTurnsRemaining}回（+5伤+1韧+1格·霸体吸血）
                    </span>
                  ) : (
                    <div
                      data-testid="hud-pain-status"
                      className="flex items-center gap-1.5"
                      title={`苦痛圣痕：受敌 1:1 / 自残 1:2，满 ${maxPain} 自动变身炽血圣女`}
                    >
                      <span className="text-[11px] font-semibold text-[#FB7185] whitespace-nowrap">
                        苦痛
                      </span>
                      <div className="w-16 h-1.5 bg-[#1b0f17] border border-[#5c2235] overflow-hidden">
                        <div
                          className="h-full bg-[#F43F5E] transition-all duration-200"
                          style={{ width: `${painPct}%` }}
                        />
                      </div>
                      <span className="font-mono-num text-[11px] font-bold text-[#FDA4AF] whitespace-nowrap">
                        {pain}/{maxPain}
                      </span>
                    </div>
                  )}
                  {showSacredRelicBadge && sacredRelic && sacredStats && (
                    <span
                      data-testid="hud-sacred-relic-status"
                      className="text-[11px] font-mono-num font-semibold text-[#F59E0B] whitespace-nowrap"
                      title={`血铸圣器：已注入 ${sacredRelic.components.length}/${relicThreshold} 组件，受伤强化 ${sacredRelic.damageTakenCount} 次`}
                    >
                      {sacredRelic.crafted
                        ? `· 圣器${sacredStats.damage}伤`
                        : `· 圣器${sacredRelic.components.length}/${relicThreshold}`}
                    </span>
                  )}
                </div>
              ) : enchants.length >= 2 ? (
                <span
                  className="text-xs font-semibold whitespace-nowrap"
                  style={{ color: ELEMENT_META[enchants[0]].color }}
                >
                  {enchants.map((el) => ELEMENT_META[el].name).join('/')}
                  {enchants.length === 2 ? '双重附魔' : '共鸣附魔'}
                </span>
              ) : enchants.length === 1 ? (
                <span
                  className="text-xs font-medium whitespace-nowrap"
                  style={{ color: ELEMENT_META[enchants[0]].color }}
                >
                  {ELEMENT_META[enchants[0]].label} · {ELEMENT_META[enchants[0]].effect}
                </span>
              ) : (
                <span className="text-xs text-[#6f849d] whitespace-nowrap">无元素附魔</span>
              )}
            </div>
            <div className="flex items-baseline gap-1.5 font-mono-num whitespace-nowrap shrink-0">
              {turnForecast && (
                <span data-testid="hud-player-forecast" className="text-xs font-bold flex items-center gap-1">
                  {turnForecast.playerWillDie ? (
                    <span className="text-[#f87171]">预计阵亡!</span>
                  ) : turnForecast.playerNetHpDelta < 0 ? (
                    <span className="text-[#fca5a5]">预计 {turnForecast.playerNetHpDelta}</span>
                  ) : turnForecast.playerNetHpDelta > 0 ? (
                    <span className="text-[#6ee7b7]">预计 +{turnForecast.playerNetHpDelta}</span>
                  ) : null}
                  {turnForecast.playerStaggeredAtBeat !== null && (
                    <span className="text-[#fbbf24]">
                      P{turnForecast.playerStaggeredAtBeat + 1}破韧
                    </span>
                  )}
                </span>
              )}
              <span className="text-sm font-semibold text-[#eef4fa]">
                {Math.round(player.hp)}
                <span className="text-[#6f849d] text-xs">/{player.maxHp}</span>
              </span>
            </div>
          </div>

          {/* HP Bar with trailing drain + projected damage/heal preview */}
          <div className="relative mt-1 h-2.5 w-full bg-[#131b27] border border-[#2c3c52] overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-[#D4AF6A]/65 transition-all duration-300"
              style={{ width: `${pTrailPct}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 bg-[#c93f3b] transition-all duration-150"
              style={{ width: `${pHpPct}%` }}
            />
            {turnForecast && pEndPct < pHpPct && (
              <div
                aria-hidden="true"
                className="absolute inset-y-0 bg-[#fca5a5]/80 border-l border-[#fef2f2]"
                style={{ left: `${pEndPct}%`, width: `${pHpPct - pEndPct}%` }}
              />
            )}
            {turnForecast && pEndPct > pHpPct && (
              <div
                aria-hidden="true"
                className="absolute inset-y-0 bg-[#34d399]/75 border-r border-[#d1fae5]"
                style={{ left: `${pHpPct}%`, width: `${pEndPct - pHpPct}%` }}
              />
            )}
          </div>

          {/* Poise Sockets + Shield / Burn / Position Forecast */}
          <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5" aria-label={`玩家韧性 ${player.poise}/${player.maxPoise}`}>
              <span className="text-[#8ba0b8]">韧性</span>
              <div className="flex items-center gap-1">
                {Array.from({ length: player.maxPoise }, (_, idx) => {
                  const filled = idx < player.poise;
                  return (
                    <span
                      key={idx}
                      className={`inline-block w-3.5 h-2 border transition-colors ${
                        filled
                          ? 'bg-[#D4AF6A] border-[#f2d699]'
                          : 'bg-[#0e141f] border-[#334358]'
                      }`}
                    />
                  );
                })}
              </div>
              <span className="font-mono-num text-[#cbd5e1]">{player.poise}/{player.maxPoise}</span>
            </div>

            <div className="flex items-center gap-2 text-[#9eb4cc] font-mono-num whitespace-nowrap">
              {player.shield > 0 && <span className="text-[#93C5FD]">护盾 {player.shield}</span>}
              {player.burn > 0 && <span className="text-[#F97352]">燃烧 {player.burn}</span>}
              {(player.nextAttackDamageBonus ?? 0) > 0 && (
                <span className="text-[#F8D46B]">下击+{player.nextAttackDamageBonus}</span>
              )}
              {(player.bonusDrawNextTurn ?? 0) > 0 && (
                <span className="text-[#6CE0B3]">下回+{player.bonusDrawNextTurn}抽</span>
              )}
              <span className="text-[#8ba0b8]">
                第 {player.pos} 格
                {turnForecast && turnForecast.playerEndPos !== player.pos && (
                  <span className="text-[#F8D46B] font-semibold"> →{turnForecast.playerEndPos}</span>
                )}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* CENTER: STAGE / TURN & ENEMY PATTERN OR REPLAY STATUS */}
      <div className="flex flex-col items-center justify-center px-3 shrink-0 text-center">
        {isReplaying ? (
          <div className="flex items-center gap-3">
            <div>
              <div className="font-display text-sm font-bold text-[#F8D46B] tracking-widest whitespace-nowrap">
                全程回放
              </div>
              <div className="font-mono-num text-xs text-[#a8bacf] whitespace-nowrap">
                {replayLabel}
              </div>
            </div>
            <button
              type="button"
              onClick={onStopReplay}
              className="px-3 py-1.5 text-xs font-medium bg-[#1a2434] hover:bg-[#253348] border border-[#4b607d] text-[#eef4fa] cursor-pointer whitespace-nowrap shrink-0"
            >
              结束回放
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 text-xs text-[#8ba0b8] whitespace-nowrap">
              <span className="font-mono-num font-semibold text-[#D4AF6A]">
                {turnLimit ? `限时 ${turn}/${turnLimit} 回合` : `第 ${turn} 回合`}
              </span>
              <span aria-hidden="true">·</span>
              <span className={bossPhase === 2 ? 'text-[#f27c7c] font-medium' : 'text-[#9eb4cc]'}>
                {isBossEnemy
                  ? bossPhase === 2
                    ? '二阶段 · 英灵殿的悲鸣'
                    : `${stageLabel} · 一阶段`
                  : stageLabel}
              </span>
            </div>
            <div className="mt-0.5 font-display text-sm font-semibold text-[#dce7f3] tracking-wider whitespace-nowrap flex items-center justify-center gap-2">
              <span>敌阵套路：{bossPatternName}</span>
              {mothersScabbardTriggered && (
                <span className="text-[11px] font-sans font-semibold text-[#7DD3FC]">
                  旧剑鞘·韧-2
                </span>
              )}
              {undyingHeartState === 'revived' && (
                <span className="text-[11px] font-sans font-semibold text-[#fca5a5]">
                  裂心复苏·攻+4
                </span>
              )}
              {abyssalSeverActive && (
                <span className="text-[11px] font-sans font-semibold text-[#c084fc]">
                  深渊断界·伤×2
                </span>
              )}
            </div>
            {(hasSpecialTerrain || activeWind || nextTurnWind) && (
              <div
                data-testid="hud-terrain-strip"
                className="mt-0.5 flex items-center justify-center gap-2 text-[11px] whitespace-nowrap"
              >
                {hasSpecialTerrain && terrain && (
                  <span
                    className="text-[#9eb4cc] cursor-help"
                    title={`${terrain.name}：${terrain.summary}`}
                  >
                    {terrain.shortTag}
                  </span>
                )}
                {activeWind ? (
                  <span
                    data-testid="hud-active-wind"
                    className="font-semibold text-[#7DD3FC] px-1.5 py-0.5 bg-[#0e2236] border border-[#38bdf8]/45"
                    title={
                      activeWind.dir === -1
                        ? '本回合极寒西风：向左位移/击退 +1 格，向右位移/击退 -1 格（基础移动最少 1 格）'
                        : '本回合极寒东风：向右位移/击退 +1 格，向左位移/击退 -1 格（基础移动最少 1 格）'
                    }
                  >
                    {activeWind.dir === -1
                      ? '← 极寒西风 · 左顺+1 / 右逆-1'
                      : '极寒东风 → · 右顺+1 / 左逆-1'}
                  </span>
                ) : nextTurnWind ? (
                  <span className="text-[#7f94ad]">
                    下回合：{nextTurnWind.dir === -1 ? '← 极寒西风' : '极寒东风 →'}
                  </span>
                ) : null}
              </div>
            )}
            {relics.length > 0 && (
              <div className="mt-1 flex justify-center">
                <RelicStrip relics={relics} heroId={player.heroId} compact />
              </div>
            )}
          </>
        )}
      </div>

      {/* RIGHT: ENEMY HUD + COMPACT UTILITY BUTTONS */}
      <div className="flex items-center gap-3 min-w-0 flex-1 max-w-[580px] justify-end">
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5 font-mono-num whitespace-nowrap shrink-0">
              <span className="text-sm font-semibold text-[#eef4fa]">
                {Math.round(boss.hp)}
                <span className="text-[#6f849d] text-xs">/{boss.maxHp}</span>
              </span>
              {turnForecast && (
                <span data-testid="hud-enemy-forecast" className="text-xs font-bold flex items-center gap-1">
                  {turnForecast.bossWillDie ? (
                    <span className="text-[#F8D46B]">预计斩杀!</span>
                  ) : turnForecast.bossTotalDmgDealt > 0 ? (
                    <span className="text-[#F8D46B]">预计 -{turnForecast.bossTotalDmgDealt}</span>
                  ) : null}
                  {turnForecast.bossStaggeredAtBeat !== null && (
                    <span className="text-[#7DD3FC]">
                      P{turnForecast.bossStaggeredAtBeat + 1}破防
                    </span>
                  )}
                  {turnForecast.bossWillEnterPhase2 && (
                    <span className="text-[#fca5a5]">进二阶段</span>
                  )}
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-2 truncate">
              {boss.staggeredThisTurn && (
                <span className="text-xs font-semibold text-[#FBBF24] whitespace-nowrap">
                  破防 · 伤×1.5
                </span>
              )}
              {isBossEnemy && bossPhase === 2 && (
                <span className="text-xs text-[#f27c7c] whitespace-nowrap">
                  攻+{BOSS_PHASE2_DAMAGE_BONUS} · 自扣4
                </span>
              )}
              <span className="font-display text-sm font-bold text-[#eef4fa] tracking-wide whitespace-nowrap">
                {enemyName}
              </span>
              {onOpenEnemyIntel && (
                <button
                  type="button"
                  data-testid="hud-enemy-intel-btn"
                  aria-label="查看敌人机制与招式详情"
                  title="查看敌人特殊机制、反制建议与本回合全招式详解"
                  onClick={onOpenEnemyIntel}
                  className="px-1.5 py-0.5 bg-[#172133] hover:bg-[#22314a] border border-[#445c7d] text-[#F8D46B] text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                >
                  <Info className="w-3 h-3" />
                  <span>敌情</span>
                </button>
              )}
            </div>
          </div>

          {/* Enemy HP Bar with projected damage slice + Phase 2 Notch */}
          <div className="relative mt-1 h-2.5 w-full bg-[#131b27] border border-[#2c3c52] overflow-hidden">
            <div
              className="absolute inset-y-0 right-0 bg-[#D4AF6A]/65 transition-all duration-300"
              style={{ width: `${bTrailPct}%` }}
            />
            <div
              className={`absolute inset-y-0 right-0 transition-all duration-150 ${
                bossPhase === 2 ? 'bg-[#d94646]' : isBossEnemy ? 'bg-[#4682b4]' : 'bg-[#5c7ea3]'
              }`}
              style={{ width: `${bHpPct}%` }}
            />
            {turnForecast && bEndPct < bHpPct && (
              <div
                aria-hidden="true"
                className="absolute inset-y-0 bg-[#F59E0B]/90 border-r border-[#fef08a]"
                style={{ right: `${bEndPct}%`, width: `${bHpPct - bEndPct}%` }}
              />
            )}
            {isBossEnemy && (
              <div
                className="absolute inset-y-0 w-0.5 bg-[#eef4fa]/70"
                style={{ right: `${phaseThresholdPct}%` }}
                title={`二阶段阈值 (${BOSS_PHASE2_THRESHOLD} HP)`}
              />
            )}
          </div>

          {/* Enemy Poise Sockets + Shield / Burn / Position Forecast */}
          <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 text-[#9eb4cc] font-mono-num whitespace-nowrap flex-1 min-w-0 overflow-hidden">
              <span className="text-[#8ba0b8] shrink-0">
                第 {boss.pos} 格
                {turnForecast && turnForecast.bossEndPos !== boss.pos && (
                  <span className="text-[#7DD3FC] font-semibold"> →{turnForecast.bossEndPos}</span>
                )}
              </span>
              {companion?.alive && (
                <span className="text-[#d8b4fe] font-sans font-medium shrink-0" title="侧翼影狼存活，绕后夹击使首狼+3伤">
                  影狼 {companion.hp}/{companion.maxHp} · 格{companion.pos}
                </span>
              )}
              {boss.airborne && (
                <span className="text-[#F8D46B] font-sans font-semibold shrink-0">凌空免近战</span>
              )}
              {(boss.bloodRage || boss.loneWolfEnraged) && (
                <span className="text-[#f87171] font-sans font-semibold shrink-0">
                  {boss.bloodRage ? '血怒+3' : '孤狼+3'}
                </span>
              )}
              {boss.shield > 0 && <span className="text-[#93C5FD] shrink-0">护盾 {boss.shield}</span>}
              {boss.burn > 0 && <span className="text-[#F97352] shrink-0">燃烧 {boss.burn}</span>}
              {boss.traitTitle && !companion?.alive && (
                <span
                  className="text-[#94a3b8] font-sans truncate min-w-0 cursor-help"
                  title={`${boss.traitTitle}：${boss.traitSummary ?? ''}`}
                >
                  · {boss.traitTitle}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap" aria-label={`敌人韧性 ${boss.poise}/${boss.maxPoise}`}>
              <span className="font-mono-num text-[#cbd5e1]">{boss.poise}/{boss.maxPoise}</span>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: boss.maxPoise }, (_, idx) => {
                  const filled = idx < boss.poise;
                  return (
                    <span
                      key={idx}
                      className={`inline-block ${
                        boss.maxPoise >= 10 ? 'w-1.5' : 'w-2.5'
                      } h-2 border transition-colors ${
                        filled
                          ? bossPhase === 2
                            ? 'bg-[#e05a47] border-[#fca5a5]'
                            : 'bg-[#7DD3FC] border-[#bae6fd]'
                          : 'bg-[#0e141f] border-[#334358]'
                      }`}
                    />
                  );
                })}
              </div>
              <span className="text-[#8ba0b8] whitespace-nowrap">韧性</span>
            </div>
          </div>
        </div>

        {/* Compact Square Utility Controls */}
        <div className="flex items-center gap-1 pl-2 border-l border-[#243144] shrink-0">
          <button
            type="button"
            tabIndex={-1}
            aria-label={`查看牌库 (${deckSize}张)`}
            title={`查看牌库 (${deckSize}张)`}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenDeck();
            }}
            className="h-8 px-2 flex items-center justify-center gap-1 bg-[#121925] hover:bg-[#1c2638] border border-[#2c3c52] text-[#a8bacf] hover:text-[#eef4fa] cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="font-mono-num text-[11px]">{deckSize}</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? '取消静音 (M)' : '静音 (M)'}
            title={muted ? '取消静音 (M)' : '静音 (M)'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-8 h-8 flex items-center justify-center bg-[#121925] hover:bg-[#1c2638] border border-[#2c3c52] text-[#a8bacf] hover:text-[#eef4fa] cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="查看战斗法则"
            title="查看战斗法则"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenRules();
            }}
            className="w-8 h-8 flex items-center justify-center bg-[#121925] hover:bg-[#1c2638] border border-[#2c3c52] text-[#a8bacf] hover:text-[#eef4fa] cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="暂停 (P)"
            title="暂停 (P / Esc)"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-8 h-8 flex items-center justify-center bg-[#121925] hover:bg-[#1c2638] border border-[#2c3c52] text-[#a8bacf] hover:text-[#eef4fa] cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="重新开始 (R)"
            title="重新开始 (R)"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="w-8 h-8 flex items-center justify-center bg-[#121925] hover:bg-[#1c2638] border border-[#2c3c52] text-[#a8bacf] hover:text-[#eef4fa] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
      </div>
    </div>
  );
};

interface RulesModalProps {
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ onClose }) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-label="战斗法则"
    className="fixed inset-0 z-50 bg-[#05080e]/85 flex items-center justify-center p-3 sm:p-4 landscape-phone:p-2"
  >
    <div className="w-full max-w-[700px] landscape-phone:max-w-[780px] bg-[#0d131d] border border-[#3a4d66] p-4 sm:p-6 landscape-phone:p-3.5 text-[#dde6f0] shadow-2xl max-h-[90dvh] landscape-phone:max-h-[95dvh] overflow-y-auto">
      <div className="flex items-center justify-between pb-3 landscape-phone:pb-2 border-b border-[#243144]">
        <h2 className="font-display text-xl landscape-phone:text-base font-bold tracking-wider text-[#eef4fa]">
          霜陨剑契 · 核心战斗法则
        </h2>
        <button
          type="button"
          aria-label="关闭战斗法则"
          onClick={onClose}
          className="w-8 h-8 landscape-phone:w-7 landscape-phone:h-7 flex items-center justify-center text-[#9eb4cc] hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="mt-4 landscape-phone:mt-2.5 space-y-4 landscape-phone:space-y-0 landscape-phone:grid landscape-phone:grid-cols-2 landscape-phone:gap-3 text-sm landscape-phone:text-xs leading-relaxed text-[#b7c7d9]">
        <div>
          <h3 className="font-semibold text-[#D4AF6A] mb-1">1. 同拍结算优先级（严格按序）</h3>
          <p>
            ① 激活架势与状态（护盾、弹反、无敌帧、岩壁反震、元素瓶第 2 拍回血） → ② 执行位移与绕背（不可重叠，敌人踏入炽炎地雷立刻引爆并截停移动） → ③ 判定攻击、法阵布设与反制（弹反免伤并反扣 3 韧性，仅韧性归零时破防打断） → ④ 拍末效果（凛霜法阵 2 拍倒计时引爆、燃烧扣血、空拍回 1 韧）。
          </p>
        </div>

        <div>
          <h3 className="font-semibold text-[#D4AF6A] mb-1">2. 破防、护盾免削韧与穿身绕背</h3>
          <p>
            霸体期间完全不受削韧伤害；拥有护盾时，若攻击未能击穿护盾（无过量伤害）也不会受到削韧。专门的移动牌（翻滚、疾步突进、暗影翻越）在空间足够时可穿过对手并自动转身：敌人的两拍蓄力攻击会锁定蓄力时的朝向停留在原地挥出，而普通攻击则会转身朝向主角出招。被击退撞到 1 格或 9 格边界壁时，额外承受 4 点撞墙伤害与 1 点削韧。
          </p>
        </div>

        <div>
          <h3 className="font-semibold text-[#D4AF6A] mb-1">3. 魔剑士被动 · 元素附魔</h3>
          <p>
            打出任意「魔法」牌获得对应附魔，下一次「剑术」牌触发并消耗：雷（+4 伤）、火（+2 层燃烧）、水（击退 1 格）、风（攻击范围 +1 格）、地（+5 点护盾）。配合「雷火交织」可挂双附魔，「魔剑重斩」可令附魔效果翻倍。
          </p>
        </div>

        <div>
          <h3 className="font-semibold text-[#D4AF6A] mb-1">4. 北境分叉远征、篝火与护符遗物</h3>
          <p>
            第一章为 11 层分叉路线图：途中可自由择路挑战 10 种北境遭遇战与精英强敌（必落护符遗物与进阶卡）、在霜火篝火休整回血/锻魂强化（+）/断契删牌，或深入 10 场专属北境奇遇获取定制魔刃、限时镜像战与禁忌遗物，最终汇聚于神选陨落之桥迎战「北境神选冠军」。
          </p>
        </div>

        <div>
          <h3 className="font-semibold text-[#FDA4AF] mb-1">5. 血誓修女 · 苦痛变身 / 圣器 / 十字架</h3>
          <p>
            受敌伤害每掉 1 血获 1 苦痛，自残每掉 1 血获 2 苦痛；满 25 点自动变身「炽血圣女」（降下 1~3 格 8 伤 2 削韧圣血冲击并回 10 血，持续至下回合末，期间攻击 +5 伤/+1 削韧/+1 射程并带霸体与 10% 吸血）。组件凑齐 3 枚即刻合成「血铸圣器」，本场每次受伤/自残永久令圣器 +2 伤、每 3 次 +1 削韧；十字架阻敌不阻己，其光环覆盖自身及左右各 1 格。
          </p>
        </div>

        <div className="landscape-phone:col-span-2">
          <h3 className="font-semibold text-[#D4AF6A] mb-1">6. 战场地形与极寒风雪</h3>
          <p>
            不同战段拥有专属 9 格地形机制：踏入或被击退至「结冰格」会沿方向额外滑行 1 格（可直接滑撞边界或陷阱）；撞上 1/9 格「炽焰火盆」壁额外施加 2 层燃烧；「坍塌雪崖」将可站立桥梁缩窄为 2~8 格，边界壁内收；「极寒风雪回合」刮起西风（←）或东风（→），顺风位移/击退 +1 格，逆风 -1 格（基础 1 格移动保底 1 格）。
          </p>
        </div>
      </div>

      <div className="mt-6 landscape-phone:mt-3 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="px-6 py-2 landscape-phone:py-1.5 bg-[#D4AF6A] hover:bg-[#e1be7c] text-[#090d14] font-semibold text-sm cursor-pointer whitespace-nowrap"
        >
          明白
        </button>
      </div>
    </div>
  </div>
);

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onBackToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onBackToTitle,
}) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-label="战斗暂停"
    className="fixed inset-0 z-50 bg-[#05080e]/82 flex items-center justify-center p-4 landscape-phone:p-2"
  >
    <div className="w-full max-w-[380px] bg-[#0d131d] border border-[#3a4d66] p-6 landscape-phone:p-4 text-center shadow-2xl">
      <h2 className="font-display text-2xl landscape-phone:text-xl font-bold tracking-widest text-[#eef4fa]">
        战斗已暂停
      </h2>
      <p className="mt-2 landscape-phone:mt-1 text-xs text-[#8ba0b8]">极寒风雪凝滞于时间轴之间</p>
      <div className="mt-6 landscape-phone:mt-3.5 flex flex-col gap-2.5 landscape-phone:gap-2">
        <button
          type="button"
          onClick={onResume}
          className="w-full py-2.5 landscape-phone:py-2 bg-[#D4AF6A] hover:bg-[#e1be7c] text-[#090d14] font-semibold text-sm tracking-wider cursor-pointer"
        >
          继续战斗
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="w-full py-2.5 landscape-phone:py-2 bg-[#162030] hover:bg-[#1f2c42] border border-[#334761] text-[#dde6f0] font-medium text-sm cursor-pointer"
        >
          重新开始本局
        </button>
        <button
          type="button"
          onClick={onBackToTitle}
          className="w-full py-2.5 landscape-phone:py-2 bg-transparent hover:bg-[#131b29] border border-[#243144] text-[#9eb4cc] font-medium text-sm cursor-pointer"
        >
          返回标题
        </button>
      </div>
    </div>
  </div>
);

interface OutcomeModalProps {
  status: Exclude<BattleStatus, 'planning'>;
  mode: 'expedition' | 'boss_rush';
  stageNumber: number;
  totalStages: number;
  enemyName: string;
  enemyQuote?: string;
  deckSize: number;
  stats: BattleStats;
  bossHpRemaining: number;
  hasReplayLog: boolean;
  bossRelicChoices?: RelicId[] | null;
  chosenBossRelic?: RelicId | null;
  heroId?: HeroId;
  onClaimBossRelic?: (relicId: RelicId) => void;
  onStartReplay: () => void;
  onRestart: () => void;
  onBackToTitle: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  status,
  mode,
  stageNumber,
  totalStages,
  enemyName,
  enemyQuote,
  deckSize,
  stats,
  bossHpRemaining,
  hasReplayLog,
  bossRelicChoices,
  chosenBossRelic,
  heroId = 'spellblade',
  onClaimBossRelic,
  onStartReplay,
  onRestart,
  onBackToTitle,
}) => {
  const isVictory = status === 'victory';
  const showBossRelicSection =
    isVictory && Boolean(bossRelicChoices && bossRelicChoices.length > 0 && onClaimBossRelic);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isVictory ? '挽歌终章' : '身陨寒原'}
      className="fixed inset-0 z-50 bg-[#05080e]/88 flex items-center justify-center p-3 sm:p-4 landscape-phone:p-2"
    >
      <div
        className={`w-full ${
          showBossRelicSection ? 'max-w-[780px]' : 'max-w-[490px] landscape-phone:max-w-[560px]'
        } bg-[#0d131d] border border-[#445975] p-4 sm:p-6 md:p-7 landscape-phone:p-3.5 text-center shadow-2xl max-h-[92dvh] landscape-phone:max-h-[96dvh] overflow-y-auto`}
      >
        <div className="text-xs landscape-phone:text-[11px] tracking-[0.18em] text-[#8ba0b8] mb-1 landscape-phone:mb-0.5">
          {mode === 'expedition'
            ? `北境远征 · 第 ${stageNumber}/${totalStages} 战 · 牌库 ${deckSize} 张`
            : '神选直面挑战'}
        </div>
        <h2
          className={`font-display text-3xl landscape-phone:text-xl font-bold tracking-[0.16em] ${
            isVictory ? 'text-[#D4AF6A]' : 'text-[#e05a47]'
          }`}
        >
          {isVictory
            ? mode === 'expedition'
              ? '未竟之途 · 远征终章'
              : '未竟之途'
            : '剑折霜原'}
        </h2>
        <p className="mt-2.5 landscape-phone:mt-1 text-sm landscape-phone:text-[11px] leading-relaxed landscape-phone:leading-snug text-[#a8bacf] whitespace-pre-line">
          {isVictory
            ? '神选冠军终究没能走到帝都的废墟前。\n他怀着重铸生死的执念踏出极北，却在彻底沦为亡灵前倒在了你的残刃之下。\n如今，风雪散去，诅咒依旧'
            : `「${enemyName}」尚余 ${bossHpRemaining} 点生命，重整牌组与剑势再战。`}
        </p>
        {enemyQuote && (
          <blockquote className="mt-3 landscape-phone:mt-1.5 px-3.5 landscape-phone:px-2.5 py-2.5 landscape-phone:py-1 bg-[#0a0f18] border-l-2 border-[#D4AF6A]/65 text-left text-xs landscape-phone:text-[10px] italic leading-relaxed landscape-phone:leading-snug text-[#c3d2e3]">
            <span className="not-italic font-semibold text-[#D4AF6A] mr-1.5">{enemyName}：</span>
            “{enemyQuote}”
          </blockquote>
        )}

        {/* Chapter 1 Boss Relic 3-Pick-1 Selection */}
        {showBossRelicSection && bossRelicChoices && (
          <div
            data-testid="boss-relic-selector"
            className="mt-5 landscape-phone:mt-2 pt-4 landscape-phone:pt-2 border-t border-[#243144] text-left"
          >
            <div className="flex items-baseline justify-between gap-2 mb-3 landscape-phone:mb-2">
              <div className="font-display text-sm landscape-phone:text-xs font-bold tracking-[0.12em] text-[#F8D46B]">
                第一章首领遗物 · 三选一
              </div>
              <div className="text-xs landscape-phone:text-[11px] text-[#8ba0b8]">
                {chosenBossRelic
                  ? `已缔结「${RELIC_DEFINITIONS[chosenBossRelic].name}」`
                  : '择一件神选遗物铭刻于剑契'}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 landscape-phone:grid-cols-3 gap-3 landscape-phone:gap-2">
              {bossRelicChoices.map((relicId) => {
                const def = getRelicDisplayForHero(relicId, heroId) ?? RELIC_DEFINITIONS[relicId];
                const isPicked = chosenBossRelic === relicId;
                const locked = Boolean(chosenBossRelic && !isPicked);
                return (
                  <button
                    key={relicId}
                    type="button"
                    data-testid={`boss-relic-option-${relicId}`}
                    disabled={Boolean(chosenBossRelic)}
                    onClick={() => onClaimBossRelic?.(relicId)}
                    className={`p-3.5 landscape-phone:p-2.5 text-left border flex flex-col justify-between transition-colors ${
                      isPicked
                        ? 'bg-[#1c2333] border-[#F8D46B] ring-1 ring-[#F8D46B]'
                        : locked
                          ? 'bg-[#0a0f17] border-[#1d2838] opacity-45 cursor-default'
                          : 'bg-[#101724] hover:bg-[#172235] border-[#31435c] hover:border-[#D4AF6A] cursor-pointer'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 landscape-phone:w-7 landscape-phone:h-7 bg-[#0b1019] border border-[#3a4d66] flex items-center justify-center shrink-0">
                          <RelicIconSvg iconKey={def.iconKey} className="w-4 h-4 landscape-phone:w-3.5 landscape-phone:h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display text-sm landscape-phone:text-xs font-bold text-[#eef4fa] leading-tight">
                            {def.name}
                          </div>
                          <div className="text-[10px] text-[#E05A47]">首领遗物</div>
                        </div>
                      </div>
                      <p className="mt-2.5 landscape-phone:mt-1.5 text-xs landscape-phone:text-[11px] leading-relaxed landscape-phone:leading-snug text-[#cfdbe8]">
                        {def.description}
                      </p>
                      {def.drawback ? (
                        <p className="mt-1.5 landscape-phone:mt-1 text-[11px] landscape-phone:text-[10px] leading-snug text-[#fca5a5]">
                          代价：{def.drawback}
                        </p>
                      ) : (
                        <p className="mt-1.5 landscape-phone:mt-1 text-[11px] landscape-phone:text-[10px] leading-snug text-[#6ee7b7]">
                          无负面代价
                        </p>
                      )}
                    </div>
                    <div className="mt-3 landscape-phone:mt-2 pt-2 landscape-phone:pt-1.5 border-t border-[#1e2a3c] text-[11px] font-semibold text-right text-[#D4AF6A]">
                      {isPicked ? '已佩戴 ✓' : chosenBossRelic ? '未选择' : '择此遗物 →'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* End-of-Run Summary Stats */}
        <div className="mt-5 landscape-phone:mt-3 grid grid-cols-3 gap-3 border-y border-[#243144] py-3.5 landscape-phone:py-2">
          <div>
            <div className="text-xs landscape-phone:text-[11px] text-[#7f94ad]">本战回合</div>
            <div className="mt-1 landscape-phone:mt-0.5 font-mono-num text-xl landscape-phone:text-base font-bold text-[#eef4fa]">{stats.turns}</div>
          </div>
          <div>
            <div className="text-xs landscape-phone:text-[11px] text-[#7f94ad]">总造成伤害</div>
            <div className="mt-1 landscape-phone:mt-0.5 font-mono-num text-xl landscape-phone:text-base font-bold text-[#F8D46B]">
              {stats.damageDealt}
            </div>
          </div>
          <div>
            <div className="text-xs landscape-phone:text-[11px] text-[#7f94ad]">弹反 / 破防</div>
            <div className="mt-1 landscape-phone:mt-0.5 font-mono-num text-xl landscape-phone:text-base font-bold text-[#7DD3FC]">
              {stats.parries} / {stats.bossStaggers}
            </div>
          </div>
        </div>

        <div className="mt-5 landscape-phone:mt-3 flex flex-col landscape-phone:flex-row gap-2.5 landscape-phone:gap-2">
          {hasReplayLog && (
            <button
              type="button"
              onClick={onStartReplay}
              className="w-full landscape-phone:flex-1 py-2.5 landscape-phone:py-2 bg-[#1c2b40] hover:bg-[#253954] border border-[#7DD3FC]/60 text-[#e0f2fe] font-semibold text-sm landscape-phone:text-xs tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 landscape-phone:w-3.5 landscape-phone:h-3.5" />
              一键无停顿全程回放
            </button>
          )}
          <button
            type="button"
            data-start="true"
            onClick={onRestart}
            className="w-full landscape-phone:flex-1 py-2.5 landscape-phone:py-2 bg-[#D4AF6A] hover:bg-[#e1be7c] text-[#090d14] font-semibold text-sm landscape-phone:text-xs tracking-wider cursor-pointer"
          >
            {mode === 'expedition' ? '开启新一轮远征' : '再战神选'}
          </button>
          <button
            type="button"
            onClick={onBackToTitle}
            className="w-full landscape-phone:w-auto landscape-phone:px-4 py-2 landscape-phone:border landscape-phone:border-[#243144] text-xs text-[#8ba0b8] hover:text-[#eef4fa] cursor-pointer whitespace-nowrap"
          >
            返回标题
          </button>
        </div>
      </div>
    </div>
  );
};
