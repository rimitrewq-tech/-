import React from 'react';
import { ChevronRight } from 'lucide-react';
import type { ActivePlaybackFrame } from './ArenaCanvas';
import { BOSS_PHASE2_DAMAGE_BONUS, CARD_DEFINITIONS } from '../game/data/cards';
import { summarizeBeatOutcome, type EnemyDialogueDisplay } from '../game/lore';
import type { BattleState } from '../game/types';
import type { SteppedTurnState } from '../hooks/useBattlePlayback';

interface CombatArenaOverlayProps {
  battle: BattleState;
  displayBossName: string;
  enemyDialogue: EnemyDialogueDisplay | null;
  playback: ActivePlaybackFrame | null;
  steppedTurn: SteppedTurnState | null;
  isReplaying: boolean;
  phaseBanner: string | null;
  onAdvanceSteppedBeat: () => void;
}

export const CombatArenaOverlay: React.FC<CombatArenaOverlayProps> = ({
  battle,
  displayBossName,
  enemyDialogue,
  playback,
  steppedTurn,
  isReplaying,
  phaseBanner,
  onAdvanceSteppedBeat,
}) => {
  return (
    <>
      {/* Diegetic Enemy Dialogue Banner (Top-Right of Arena, compact & non-blocking on mobile) */}
      {enemyDialogue && (
        <div
          data-testid="enemy-dialogue-box"
          className={`pointer-events-none absolute top-1.5 right-2 sm:top-3 sm:right-4 z-10 max-w-[235px] sm:max-w-[360px] [@media(max-height:520px)]:hidden ${
            playback ? 'hidden sm:block' : ''
          }`}
        >
          <div
            className={`bg-[#090e17]/88 border-r-2 border-y border-l border-y-[#243247] border-l-[#243247] px-2.5 py-1.5 sm:px-3.5 sm:py-2 shadow-lg ${
              enemyDialogue.trigger === 'phase2' || enemyDialogue.factionTone === 'cursed'
                ? 'border-r-[#e05a47]'
                : enemyDialogue.factionTone === 'undead'
                  ? 'border-r-[#a78bfa]'
                  : enemyDialogue.factionTone === 'champion'
                    ? 'border-r-[#D4AF6A]'
                    : 'border-r-[#7DD3FC]'
            }`}
          >
            <div className="text-[10px] sm:text-[11px] font-display font-bold text-[#eef4fa] tracking-wider">
              {displayBossName}
            </div>
            <p className="mt-0.5 sm:mt-1 text-[11px] sm:text-xs italic leading-snug sm:leading-relaxed text-[#cfdbe8] line-clamp-2 sm:line-clamp-none">
              “{enemyDialogue.text}”
            </p>
          </div>
        </div>
      )}

      {/* Active Beat / Replay Action Feed Ribbon */}
      {playback && (
        <div
          data-testid="playback-feed"
          className="pointer-events-none absolute inset-x-0 top-1.5 sm:top-2.5 flex justify-center z-10 px-2 sm:px-4"
        >
          <div className="px-2.5 sm:px-4 py-1 bg-[#090e17]/92 border border-[#3a4d66] text-[11px] sm:text-xs text-[#dce7f3] flex items-center gap-1.5 sm:gap-2.5 max-w-full overflow-hidden">
            <span className="font-mono-num font-bold text-[#F8D46B] shrink-0">
              T{playback.beat.turn}·P{playback.beat.beatIndex + 1}
            </span>
            <span aria-hidden="true" className="text-[#4a607a]">
              |
            </span>
            <span className="truncate">
              你：
              {playback.beat.playerCancelled
                ? '破韧打断'
                : playback.beat.playerAction?.kind === 'flask'
                  ? playback.beat.playerAction.part === 1 &&
                    !battle.activeRelics.includes('first_flame_ember')
                    ? '举起元素瓶'
                    : '饮用元素瓶 (+25)'
                  : playback.beat.playerAction?.kind === 'sidestep'
                    ? '万能垫步'
                    : playback.beat.playerAction?.defId
                      ? CARD_DEFINITIONS[playback.beat.playerAction.defId].name
                      : '空拍调息'}
            </span>
            <span aria-hidden="true" className="text-[#4a607a] shrink-0">
              ·
            </span>
            <span className="text-[#fca5a5] truncate">
              {playback.beat.before.boss.name ?? battle.boss.name}：
              {playback.beat.bossCancelled ? '破防硬直' : playback.beat.bossAction.shortName}
            </span>
          </div>
        </div>
      )}

      {/* Beat-by-Beat Stepped Settlement Summary & Continue Bar */}
      {steppedTurn?.awaitingContinue &&
        !isReplaying &&
        (() => {
          const settledBeat = steppedTurn.turnRecord.beats[steppedTurn.currentBeatIdx];
          const totalBeats = steppedTurn.turnRecord.beats.length;
          const hasNextBeat = steppedTurn.currentBeatIdx + 1 < totalBeats;
          const battleEnded = steppedTurn.nextState.status !== 'planning';
          const summaryItems = summarizeBeatOutcome(
            settledBeat,
            settledBeat.before.boss.name ?? battle.boss.name
          );
          const btnText = hasNextBeat
            ? `继续第 ${steppedTurn.currentBeatIdx + 2} 拍`
            : battleEnded
              ? '查看战果'
              : '进入下一回合';

          return (
            <div
              data-testid="beat-step-panel"
              className="absolute inset-x-0 top-9 sm:top-12 landscape-phone:top-7 flex justify-center z-20 px-2 sm:px-4"
            >
              <div className="max-w-[640px] w-full bg-[#090e17]/95 border border-[#D4AF6A]/75 px-3 sm:px-4 landscape-phone:px-2.5 py-2 landscape-phone:py-1 shadow-2xl flex flex-wrap items-center justify-between gap-2 sm:gap-3 landscape-phone:gap-2">
                <div className="flex flex-wrap items-center gap-x-2.5 sm:gap-x-3 gap-y-0.5 text-[11px] sm:text-xs landscape-phone:text-[10px] min-w-0 flex-1">
                  <span className="font-mono-num font-bold text-[#F8D46B] shrink-0">
                    第 {settledBeat.beatIndex + 1}/{totalBeats} 拍
                  </span>
                  {summaryItems.map((item, idx) => (
                    <span
                      key={idx}
                      className={
                        item.tone === 'highlight'
                          ? 'text-[#F8D46B] font-semibold'
                          : item.tone === 'damage'
                            ? 'text-[#fb923c] font-semibold'
                            : item.tone === 'danger'
                              ? 'text-[#f87171] font-semibold'
                              : item.tone === 'defense'
                                ? 'text-[#7DD3FC] font-medium'
                                : 'text-[#cbd5e1]'
                      }
                    >
                      {item.text}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  data-testid="next-beat-btn"
                  onClick={onAdvanceSteppedBeat}
                  className="px-3.5 sm:px-4 landscape-phone:px-2.5 min-h-[38px] sm:min-h-[34px] landscape-phone:min-h-[28px] bg-[#F8D46B] hover:bg-[#fde68a] active:translate-y-px text-[#090d14] font-bold text-xs landscape-phone:text-[11px] tracking-wider flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <span>{btnText}</span>
                  <span className="hidden sm:inline landscape-phone:hidden">[Space]</span>
                  <ChevronRight className="w-4 h-4 landscape-phone:w-3.5 landscape-phone:h-3.5" />
                </button>
              </div>
            </div>
          );
        })()}

      {/* Phase 2 Transition Dramatic Banner */}
      {phaseBanner && (
        <div className="pointer-events-none absolute inset-x-0 top-8 sm:top-10 landscape-phone:top-3 flex justify-center z-20 px-3">
          <div className="animate-phase-banner px-5 sm:px-8 landscape-phone:px-4 py-2.5 sm:py-3 landscape-phone:py-1.5 bg-[#140a0f]/95 border-y border-[#e05a47] text-center shadow-2xl">
            <div className="font-display text-base sm:text-xl md:text-2xl landscape-phone:text-sm font-bold tracking-[0.16em] sm:tracking-[0.2em] text-[#fca5a5]">
              {phaseBanner}
            </div>
            <div className="text-[11px] sm:text-xs landscape-phone:text-[10px] text-[#e2b4b4] mt-0.5 tracking-wider sm:tracking-widest">
              全攻击伤害 +{BOSS_PHASE2_DAMAGE_BONUS} · 韧性上限 10 · 回合末诅咒自扣 4 血
            </div>
          </div>
        </div>
      )}
    </>
  );
};
