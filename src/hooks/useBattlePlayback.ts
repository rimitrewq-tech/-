import { useCallback, useEffect, useRef, useState } from 'react';
import type { ActivePlaybackFrame } from '../components/ArenaCanvas';
import { soundEngine } from '../game/audio';
import { detectKeyMomentForBeat, type CinematicCutIn } from '../game/cinematics';
import { pickDialogueForBeat, type EnemyDialogueDisplay } from '../game/lore';
import type {
  ActorSnapshot,
  BattleState,
  BeatResolution,
  CombatEvent,
  CompanionState,
  CrossSummon,
  EnemyHazard,
  GroundTrap,
  SacredRelicState,
  TurnRecord,
} from '../game/types';

const BEAT_DURATION_MS = 480;
const HITSTOP_EXTRA_MS = 120;

export interface SteppedTurnState {
  turnRecord: TurnRecord;
  nextState: BattleState;
  currentBeatIdx: number;
  awaitingContinue: boolean;
}

export interface PlaybackQueueItem {
  beat: BeatResolution;
  turnRecord: TurnRecord;
  isLastBeatOfTurn: boolean;
}

export interface HudOverrideState {
  player: ActorSnapshot;
  boss: ActorSnapshot;
  traps: GroundTrap[];
  crosses: CrossSummon[];
  sacredRelic?: SacredRelicState;
  enemyHazards: EnemyHazard[];
  companion: CompanionState | null;
  turn: number;
  bossPatternName: string;
}

interface UseBattlePlaybackOptions {
  onEnemyDialogue: (line: EnemyDialogueDisplay) => void;
}

export function useBattlePlayback({ onEnemyDialogue }: UseBattlePlaybackOptions) {
  const [phaseBanner, setPhaseBanner] = useState<string | null>(null);
  const [activeCutIn, setActiveCutIn] = useState<CinematicCutIn | null>(null);
  const [cutInSignal, setCutInSignal] = useState(0);
  const [playback, setPlayback] = useState<ActivePlaybackFrame | null>(null);
  const [steppedTurn, setSteppedTurn] = useState<SteppedTurnState | null>(null);
  const [isReplaying, setIsReplaying] = useState(false);
  const [replayLabel, setReplayLabel] = useState('');
  const [vfxTriggerKey, setVfxTriggerKey] = useState(0);
  const [vfxEvents, setVfxEvents] = useState<CombatEvent[]>([]);
  const [hitstopSignal, setHitstopSignal] = useState(0);
  const [heavyShakeSignal, setHeavyShakeSignal] = useState(0);
  const [whiteFlashSignal, setWhiteFlashSignal] = useState(0);
  const [hudOverride, setHudOverride] = useState<HudOverrideState | null>(null);

  const playbackRafRef = useRef<number | null>(null);
  const playbackAbortRef = useRef(false);
  const cutInTimerRef = useRef<number | null>(null);
  const phaseBannerTimerRef = useRef<number | null>(null);

  const schedulePhaseBanner = useCallback((text: string) => {
    if (phaseBannerTimerRef.current !== null) {
      window.clearTimeout(phaseBannerTimerRef.current);
      phaseBannerTimerRef.current = null;
    }
    setPhaseBanner(text);
    phaseBannerTimerRef.current = window.setTimeout(() => {
      setPhaseBanner(null);
      phaseBannerTimerRef.current = null;
    }, 2200);
  }, []);

  const triggerKeyMoment = useCallback((cutIn: CinematicCutIn | null) => {
    if (!cutIn) return;
    if (cutInTimerRef.current !== null) {
      window.clearTimeout(cutInTimerRef.current);
      cutInTimerRef.current = null;
    }
    setActiveCutIn(cutIn);
    setCutInSignal((s) => s + 1);
    cutInTimerRef.current = window.setTimeout(() => {
      setActiveCutIn(null);
      cutInTimerRef.current = null;
    }, cutIn.durationMs);
  }, []);

  const stopPlaybackLoop = useCallback(() => {
    playbackAbortRef.current = true;
    if (playbackRafRef.current !== null) {
      cancelAnimationFrame(playbackRafRef.current);
      playbackRafRef.current = null;
    }
    if (cutInTimerRef.current !== null) {
      window.clearTimeout(cutInTimerRef.current);
      cutInTimerRef.current = null;
    }
    if (phaseBannerTimerRef.current !== null) {
      window.clearTimeout(phaseBannerTimerRef.current);
      phaseBannerTimerRef.current = null;
    }
    setActiveCutIn(null);
    setPlayback(null);
    setSteppedTurn(null);
    setHudOverride(null);
  }, []);

  const resetVisualEffects = useCallback(() => {
    if (phaseBannerTimerRef.current !== null) {
      window.clearTimeout(phaseBannerTimerRef.current);
      phaseBannerTimerRef.current = null;
    }
    setPhaseBanner(null);
    setVfxEvents([]);
    setVfxTriggerKey(0);
    setIsReplaying(false);
  }, []);

  const triggerSoundForEvents = useCallback((events: CombatEvent[]) => {
    for (const ev of events) {
      if (ev.kind === 'parry') soundEngine.parryClang();
      else if (ev.kind === 'stagger') soundEngine.staggerBreak();
      else if (ev.kind === 'wall_slam' || ev.kind === 'counter_blast') soundEngine.heavyHit();
      else if (ev.kind === 'trap_detonate') {
        if (ev.element === 'fire') soundEngine.heavyHit();
        else soundEngine.magicCast('water');
      } else if (ev.kind === 'trap_place' || ev.kind === 'quickcast') {
        soundEngine.magicCast(ev.element ?? 'water');
      } else if (ev.kind === 'heal') soundEngine.flaskHeal();
      else if (ev.kind === 'move' || ev.kind === 'vault' || ev.kind === 'pull') {
        soundEngine.moveDash();
      } else if (ev.kind === 'stance' && ev.amount) soundEngine.shieldGuard();
      else if (ev.kind === 'attack') {
        if (ev.actionId === 'thunder_strike') soundEngine.thunderBolt();
        else if (ev.element) soundEngine.magicCast(ev.element);
        else soundEngine.swordSlash();
      } else if (ev.kind === 'hit' && ev.heavy) {
        soundEngine.heavyHit();
      } else if (ev.kind === 'phase_change' || ev.kind === 'transform') {
        soundEngine.phaseHorn();
      } else if (ev.kind === 'cross_place' || ev.kind === 'relic_forge') {
        soundEngine.heavyHit();
      } else if (ev.kind === 'cross_effect') {
        soundEngine.thunderBolt();
      } else if (ev.kind === 'cross_break') {
        soundEngine.staggerBreak();
      } else if (ev.kind === 'self_damage') {
        soundEngine.swordSlash();
      }
    }
  }, []);

  // Continuous non-stop beat-queue runner (powers One-Click Full Replay)
  const runBeatQueue = useCallback(
    (queue: PlaybackQueueItem[], replayMode: boolean, onComplete: () => void) => {
      stopPlaybackLoop();
      if (queue.length === 0) {
        onComplete();
        return;
      }

      playbackAbortRef.current = false;
      setIsReplaying(replayMode);

      let index = 0;
      let beatStartTime = performance.now();
      let triggeredHitForBeat = false;
      let beatHasHitstop = false;

      const enterBeat = (idx: number, now: number) => {
        const item = queue[idx];
        beatStartTime = now;
        triggeredHitForBeat = false;
        beatHasHitstop = item.beat.events.some((e) => e.hitstop);

        if (replayMode) {
          setReplayLabel(`第 ${item.beat.turn} 回合 · 第 ${item.beat.beatIndex + 1} 拍`);
        }
        setHudOverride({
          player: item.beat.before.player,
          boss: item.beat.before.boss,
          traps: item.beat.before.traps,
          crosses: item.beat.before.crosses ?? [],
          sacredRelic: item.beat.before.sacredRelic,
          enemyHazards: item.beat.before.enemyHazards ?? [],
          companion: item.beat.before.companion ?? null,
          turn: item.beat.turn,
          bossPatternName: item.turnRecord.bossPatternName,
        });

        const startEvents = item.beat.events.filter(
          (e) => e.kind === 'move' || e.kind === 'stance' || e.kind === 'vault'
        );
        if (startEvents.length > 0) {
          triggerSoundForEvents(startEvents);
        }
      };

      enterBeat(0, performance.now());

      const step = (now: number) => {
        if (playbackAbortRef.current) return;
        const item = queue[index];
        const totalMs = BEAT_DURATION_MS + (beatHasHitstop ? HITSTOP_EXTRA_MS : 0);
        const elapsed = now - beatStartTime;
        const progress = Math.min(1, elapsed / totalMs);

        if (!triggeredHitForBeat && progress >= 0.36) {
          triggeredHitForBeat = true;
          setVfxEvents(item.beat.events);
          setVfxTriggerKey((k) => k + 1);
          triggerSoundForEvents(
            item.beat.events.filter(
              (e) => e.kind !== 'move' && e.kind !== 'stance' && e.kind !== 'vault'
            )
          );

          if (beatHasHitstop) {
            setHitstopSignal((s) => s + 1);
            setHeavyShakeSignal((s) => s + 1);
            setWhiteFlashSignal((s) => s + 1);
          }
          triggerKeyMoment(
            detectKeyMomentForBeat(
              item.beat,
              item.isLastBeatOfTurn && item.turnRecord.phaseChangedTo2
            )
          );

          setHudOverride({
            player: item.beat.after.player,
            boss: item.beat.after.boss,
            traps: item.beat.after.traps,
            crosses: item.beat.after.crosses ?? [],
            sacredRelic: item.beat.after.sacredRelic,
            enemyHazards: item.beat.after.enemyHazards ?? [],
            companion: item.beat.after.companion ?? null,
            turn: item.beat.turn,
            bossPatternName: item.turnRecord.bossPatternName,
          });

          const enemyId = item.beat.before.boss.enemyId ?? 'northern_champion';
          const line = pickDialogueForBeat(
            enemyId,
            item.beat,
            item.isLastBeatOfTurn && item.turnRecord.phaseChangedTo2,
            item.beat.after.boss.hp <= 0,
            item.beat.after.player.hp <= 0
          );
          if (line) onEnemyDialogue(line);
        }

        setPlayback({
          beat: item.beat,
          progress,
          beatDuration: totalMs / 1000,
          isReplay: replayMode,
        });

        if (elapsed >= totalMs) {
          if (item.isLastBeatOfTurn && item.turnRecord.endOfTurnEvents.length > 0) {
            setVfxEvents(item.turnRecord.endOfTurnEvents);
            setVfxTriggerKey((k) => k + 1);
            triggerSoundForEvents(item.turnRecord.endOfTurnEvents);
            setHudOverride({
              player: item.turnRecord.finalPlayer,
              boss: item.turnRecord.finalBoss,
              traps: item.turnRecord.finalTraps,
              crosses: item.turnRecord.finalCrosses ?? [],
              sacredRelic: item.turnRecord.finalSacredRelic,
              enemyHazards: item.turnRecord.finalEnemyHazards ?? [],
              companion: item.turnRecord.finalCompanion ?? null,
              turn: item.beat.turn,
              bossPatternName: item.turnRecord.bossPatternName,
            });
            if (item.turnRecord.phaseChangedTo2) {
              schedulePhaseBanner('二阶段 · 英灵殿的悲鸣 · 诅咒失控');
              setHeavyShakeSignal((s) => s + 1);
            }
          }

          index += 1;
          if (index >= queue.length) {
            playbackRafRef.current = null;
            setPlayback(null);
            setHudOverride(null);
            setIsReplaying(false);
            onComplete();
            return;
          }
          enterBeat(index, now);
        }

        playbackRafRef.current = requestAnimationFrame(step);
      };

      playbackRafRef.current = requestAnimationFrame(step);
    },
    [onEnemyDialogue, schedulePhaseBanner, stopPlaybackLoop, triggerKeyMoment, triggerSoundForEvents]
  );

  // Beat-by-beat single-step runner
  const playSingleBeat = useCallback(
    (turnRecord: TurnRecord, nextState: BattleState, beatIdx: number) => {
      playbackAbortRef.current = true;
      if (playbackRafRef.current !== null) {
        cancelAnimationFrame(playbackRafRef.current);
        playbackRafRef.current = null;
      }

      const beat = turnRecord.beats[beatIdx];
      if (!beat) return;

      const isLastBeatOfTurn = beatIdx === turnRecord.beats.length - 1;
      const beatHasHitstop = beat.events.some((e) => e.hitstop);
      const totalMs = BEAT_DURATION_MS + (beatHasHitstop ? HITSTOP_EXTRA_MS : 0);

      playbackAbortRef.current = false;
      setIsReplaying(false);
      setSteppedTurn({
        turnRecord,
        nextState,
        currentBeatIdx: beatIdx,
        awaitingContinue: false,
      });
      setHudOverride({
        player: beat.before.player,
        boss: beat.before.boss,
        traps: beat.before.traps,
        crosses: beat.before.crosses ?? [],
        sacredRelic: beat.before.sacredRelic,
        enemyHazards: beat.before.enemyHazards ?? [],
        companion: beat.before.companion ?? null,
        turn: beat.turn,
        bossPatternName: turnRecord.bossPatternName,
      });

      const startEvents = beat.events.filter(
        (e) => e.kind === 'move' || e.kind === 'stance' || e.kind === 'vault'
      );
      if (startEvents.length > 0) {
        triggerSoundForEvents(startEvents);
      }

      const beatStartTime = performance.now();
      let triggeredHit = false;

      const step = (now: number) => {
        if (playbackAbortRef.current) return;
        const elapsed = now - beatStartTime;
        const progress = Math.min(1, elapsed / totalMs);

        if (!triggeredHit && progress >= 0.36) {
          triggeredHit = true;
          setVfxEvents(beat.events);
          setVfxTriggerKey((k) => k + 1);
          triggerSoundForEvents(
            beat.events.filter(
              (e) => e.kind !== 'move' && e.kind !== 'stance' && e.kind !== 'vault'
            )
          );

          if (beatHasHitstop) {
            setHitstopSignal((s) => s + 1);
            setHeavyShakeSignal((s) => s + 1);
            setWhiteFlashSignal((s) => s + 1);
          }
          triggerKeyMoment(
            detectKeyMomentForBeat(beat, isLastBeatOfTurn && turnRecord.phaseChangedTo2)
          );

          setHudOverride({
            player: beat.after.player,
            boss: beat.after.boss,
            traps: beat.after.traps,
            crosses: beat.after.crosses ?? [],
            sacredRelic: beat.after.sacredRelic,
            enemyHazards: beat.after.enemyHazards ?? [],
            companion: beat.after.companion ?? null,
            turn: beat.turn,
            bossPatternName: turnRecord.bossPatternName,
          });

          const enemyId = beat.before.boss.enemyId ?? nextState.boss.enemyId;
          const line = pickDialogueForBeat(
            enemyId,
            beat,
            isLastBeatOfTurn && turnRecord.phaseChangedTo2,
            beat.after.boss.hp <= 0,
            beat.after.player.hp <= 0
          );
          if (line) onEnemyDialogue(line);
        }

        setPlayback({
          beat,
          progress,
          beatDuration: totalMs / 1000,
          isReplay: false,
        });

        if (elapsed >= totalMs) {
          if (isLastBeatOfTurn && turnRecord.endOfTurnEvents.length > 0) {
            setVfxEvents(turnRecord.endOfTurnEvents);
            setVfxTriggerKey((k) => k + 1);
            triggerSoundForEvents(turnRecord.endOfTurnEvents);
            setHudOverride({
              player: turnRecord.finalPlayer,
              boss: turnRecord.finalBoss,
              traps: turnRecord.finalTraps,
              crosses: turnRecord.finalCrosses ?? [],
              sacredRelic: turnRecord.finalSacredRelic,
              enemyHazards: turnRecord.finalEnemyHazards ?? [],
              companion: turnRecord.finalCompanion ?? null,
              turn: beat.turn,
              bossPatternName: turnRecord.bossPatternName,
            });
            if (turnRecord.phaseChangedTo2) {
              schedulePhaseBanner('二阶段 · 英灵殿的悲鸣 · 诅咒失控');
              setHeavyShakeSignal((s) => s + 1);
              const p2Line = pickDialogueForBeat(
                nextState.boss.enemyId,
                beat,
                true,
                false,
                false
              );
              if (p2Line) onEnemyDialogue(p2Line);
            }
          }

          playbackRafRef.current = null;
          setSteppedTurn({
            turnRecord,
            nextState,
            currentBeatIdx: beatIdx,
            awaitingContinue: true,
          });
          return;
        }

        playbackRafRef.current = requestAnimationFrame(step);
      };

      playbackRafRef.current = requestAnimationFrame(step);
    },
    [onEnemyDialogue, schedulePhaseBanner, triggerKeyMoment, triggerSoundForEvents]
  );

  useEffect(() => () => stopPlaybackLoop(), [stopPlaybackLoop]);

  return {
    phaseBanner,
    activeCutIn,
    cutInSignal,
    playback,
    steppedTurn,
    setSteppedTurn,
    setPlayback,
    setHudOverride,
    isReplaying,
    setIsReplaying,
    replayLabel,
    vfxTriggerKey,
    vfxEvents,
    hitstopSignal,
    heavyShakeSignal,
    whiteFlashSignal,
    hudOverride,
    stopPlaybackLoop,
    resetVisualEffects,
    runBeatQueue,
    playSingleBeat,
  };
}
