/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArenaCanvas, type AimOverlay } from './components/ArenaCanvas';
import { BonfireScreen } from './components/BonfireScreen';
import { CardDetailModal } from './components/CardDetailModal';
import { CombatArenaOverlay } from './components/CombatArenaOverlay';
import { EnemyDetailModal } from './components/EnemyDetailModal';
import { EventScreen } from './components/EventScreen';
import { ExpeditionMapScreen } from './components/ExpeditionMapScreen';
import { HandDock } from './components/HandDock';
import { HeroSelectScreen } from './components/HeroSelectScreen';
import { OrientationPrompt } from './components/OrientationPrompt';
import { DeckModal, RewardDraftModal } from './components/RewardDraftModal';
import {
  CombatHudBar,
  OutcomeModal,
  PauseModal,
  RulesModal,
} from './components/StatusOverlays';
import { TimelineBar, type SelectionIntent } from './components/TimelineBar';
import { TitleScreen } from './components/TitleScreen';
import { TutorialGuidePanel, TutorialResultModal } from './components/TutorialGuidePanel';
import { soundEngine } from './game/audio';
import {
  TUTORIAL_LESSONS,
  createTutorialBattle,
  evaluateTutorialLessonOutcome,
  evaluateTutorialLiveStatus,
  type TutorialLessonResult,
} from './game/tutorial';
import { BETWEEN_STAGE_HEAL, CARD_DEFINITIONS } from './game/data/cards';
import { ENEMY_DEFINITIONS, EXPEDITION_STAGE_ORDER } from './game/data/enemies';
import {
  addRewardCardToRun,
  clearTimeline,
  computeTurnForecast,
  createInitialBattle,
  createInitialRun,
  getLegalCrossTiles,
  getLegalTrapTiles,
  getScheduledFlaskCount,
  isQuickcastReadyAtBeat,
  mulliganHandCards,
  placeCardOnTimeline,
  placeFlaskOnTimeline,
  placeSidestepOnTimeline,
  removeTimelineSlot,
  resolveTurn,
  rollRewardChoices,
  simulateAllGhostPreviews,
  snapshotBoss,
  snapshotPlayer,
  updateSlotOption,
} from './game/engine';
import {
  applyBonfireRest,
  applyEventOption,
  claimBossRelic,
  completeActiveMapNode,
  enterMapNode,
  getMapNode,
  grantRelicToRun,
  purgeCardFromRun,
  resolveSpecialBattleOutcome,
  rollUnownedRelic,
  upgradeCardInRun,
  type EventOptionPayload,
} from './game/expeditionMap';
import { EVENT_POOL, getEventDefinition, getExpeditionEvent } from './game/data/events';
import { BOSS_RELIC_POOL, aggregateRelicEffects } from './game/data/relics';
import { TERRAIN_DEFINITIONS, getTerrainBounds } from './game/data/terrains';
import {
  ENEMY_DIALOGUES,
  getOpeningDialogue,
  type EnemyDialogueDisplay,
} from './game/lore';
import { useBattlePlayback, type PlaybackQueueItem } from './hooks/useBattlePlayback';
import type {
  ActorSnapshot,
  BattleState,
  CardDefId,
  CardInstance,
  CompanionState,
  CrossSummon,
  Direction,
  EnemyHazard,
  EnemyId,
  EventOptionDefinition,
  GroundTrap,
  HeroId,
  RunState,
  SacredRelicState,
  TerrainId,
  TurnRecord,
} from './game/types';

type ScreenState =
  | 'title'
  | 'hero_select'
  | 'map'
  | 'bonfire'
  | 'event'
  | 'playing'
  | 'paused'
  | 'reward'
  | 'gameover';

function makeSeed(): number {
  return (Date.now() & 0x7fffffff) || 20261225;
}

export default function App() {
  const urlParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const autostart = urlParams?.get('autostart') === '1';
  const autoTutorial = urlParams?.get('tutorial') === '1';
  const autoMap = urlParams?.get('map') === '1';
  const autoBonfire = urlParams?.get('bonfire') === '1';
  const autoBossRelic = urlParams?.get('bossrelic') === '1';
  const autoEventParam = urlParams?.get('event');
  const autoEvent =
    autoEventParam && getEventDefinition(autoEventParam) ? autoEventParam : null;
  const autoEnemyParam = urlParams?.get('enemy');
  const autoEnemyId: EnemyId | null =
    autoEnemyParam && autoEnemyParam in ENEMY_DEFINITIONS
      ? (autoEnemyParam as EnemyId)
      : null;
  const autoHeroParam = urlParams?.get('hero');
  const autoHeroId: HeroId = autoHeroParam === 'blood_nun' ? 'blood_nun' : 'spellblade';
  const autoTerrainParam = urlParams?.get('terrain');
  const autoTerrainId: TerrainId | undefined =
    autoTerrainParam && autoTerrainParam in TERRAIN_DEFINITIONS
      ? (autoTerrainParam as TerrainId)
      : undefined;

  const [screen, setScreen] = useState<ScreenState>(
    autoTutorial
      ? 'playing'
      : autoBossRelic
        ? 'gameover'
        : autoEvent
          ? 'event'
          : autoBonfire
            ? 'bonfire'
            : autoMap
              ? 'map'
              : autostart
                ? 'playing'
                : 'title'
  );
  const [pendingMode, setPendingMode] = useState<'expedition' | 'boss_rush'>('expedition');
  const [isTutorial, setIsTutorial] = useState<boolean>(autoTutorial);
  const [tutorialLessonIndex, setTutorialLessonIndex] = useState<number>(0);
  const [tutorialResult, setTutorialResult] = useState<TutorialLessonResult | null>(null);
  const [eventOutcome, setEventOutcome] = useState<{
    eventId: string;
    outcomeText: string;
    summaryTags: string[];
  } | null>(null);
  const [run, setRun] = useState<RunState>(() => {
    const base = createInitialRun('expedition', 20261225, autoHeroId);
    if (autoBossRelic) {
      return {
        ...base,
        stageIndex: EXPEDITION_STAGE_ORDER.length - 1,
        stagesCleared: EXPEDITION_STAGE_ORDER.length,
        activeNodeId: `n${base.map.totalLayers - 1}_0`,
        bossRelicChoices: [...BOSS_RELIC_POOL],
        chosenBossRelic: null,
      };
    }
    if (autoEvent) {
      return {
        ...base,
        playerHp: Math.max(1, base.playerMaxHp - 18),
        activeNodeId: 'n1_0',
        pendingEventId: autoEvent,
        relics:
          autoHeroId === 'blood_nun'
            ? ['barbed_penance_belt', 'bloodstained_scourge']
            : ['spellblade_tassel', 'luminous_talisman'],
        map: {
          ...base.map,
          currentNodeId: 'n1_0',
          visitedNodeIds: ['n0_0', 'n1_0'],
          nodes: base.map.nodes.map((n) => (n.id === 'n0_0' ? { ...n, completed: true } : n)),
        },
      };
    }
    if (!autoBonfire) return base;
    return {
      ...base,
      playerHp: Math.max(1, base.playerMaxHp - 28),
      activeNodeId: 'n1_0',
      relics:
        autoHeroId === 'blood_nun'
          ? ['barbed_penance_belt', 'bloodstained_scourge', 'drunkard_gourd']
          : ['spellblade_tassel', 'luminous_talisman', 'drunkard_gourd'],
      map: {
        ...base.map,
        currentNodeId: 'n1_0',
        visitedNodeIds: ['n0_0', 'n1_0'],
        nodes: base.map.nodes.map((n) => (n.id === 'n0_0' ? { ...n, completed: true } : n)),
      },
    };
  });
  const [battle, setBattle] = useState<BattleState>(() => {
    if (autoTutorial) return createTutorialBattle(0);
    const initRun = createInitialRun('expedition', 20261225, autoHeroId);
    if (autoBossRelic) {
      const b = createInitialBattle(20261225, {
        enemyId: 'northern_champion',
        deck: initRun.masterDeck,
        relics: initRun.relics,
        heroId: initRun.heroId,
      });
      b.status = 'victory';
      b.boss.hp = 0;
      b.stats.damageDealt = 186;
      b.stats.parries = 3;
      b.stats.bossStaggers = 2;
      b.stats.turns = 6;
      return b;
    }
    return createInitialBattle(20261225, {
      enemyId: autoEnemyId ?? EXPEDITION_STAGE_ORDER[initRun.stageIndex],
      deck: initRun.masterDeck,
      relics: initRun.relics,
      heroId: initRun.heroId,
      terrainId: autoTerrainId,
    });
  });

  const [selection, setSelection] = useState<SelectionIntent | null>(null);
  const [hoveredBeat, setHoveredBeat] = useState<number | null>(null);
  const [showRules, setShowRules] = useState(false);
  const [showDeck, setShowDeck] = useState(false);
  const [inspectedCardId, setInspectedCardId] = useState<CardDefId | null>(null);
  const [enemyIntelState, setEnemyIntelState] = useState<{
    open: boolean;
    focusBeat: number | null;
  }>({ open: false, focusBeat: null });
  const [muted, setMuted] = useState(false);
  const [enemyDialogue, setEnemyDialogue] = useState<EnemyDialogueDisplay>(() =>
    autoTutorial
      ? {
          trigger: 'opening',
          text: TUTORIAL_LESSONS[0].coachOpeningLine,
          factionTag: '剑契试炼',
          factionTone: 'honorable',
        }
      : getOpeningDialogue(autoEnemyId ?? EXPEDITION_STAGE_ORDER[0])
  );
  const [replayReturnScreen, setReplayReturnScreen] = useState<'reward' | 'gameover'>('gameover');

  const {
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
  } = useBattlePlayback({ onEnemyDialogue: setEnemyDialogue });

  // Synchronous re-entrancy lock to block double-clicks / double-Space taps before React commits state
  const uiActionLockRef = useRef<string | null>(null);
  useEffect(() => {
    uiActionLockRef.current = null;
  }, [screen, steppedTurn, eventOutcome, battle.turn, run.activeNodeId]);

  // Mirror screen state to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state =
      screen === 'reward' || screen === 'map' || screen === 'bonfire' || screen === 'event'
        ? 'playing'
        : screen;
  }, [screen]);

  // Unlock procedural BGM on first user pointer/keyboard gesture (browser autoplay compliant)
  useEffect(() => {
    const unlock = () => {
      soundEngine.unlockAudio();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Sync BGM mode: sorrowful elegy normally, shifting to heroic-tragic variation during Boss Phase 2
  const activeBossPhase = hudOverride?.boss.phase ?? battle.boss.phase;
  const activeIsBoss = hudOverride?.boss.isBoss ?? battle.boss.isBoss;
  useEffect(() => {
    const isBossPhase2 = screen === 'playing' && activeIsBoss && activeBossPhase === 2;
    soundEngine.setBgmMode(isBossPhase2 ? 'boss_phase2' : 'elegy');
  }, [activeBossPhase, activeIsBoss, screen]);

  // Clean up BGM scheduler on unmount
  useEffect(() => () => soundEngine.setBgmMode('off'), []);

  // Start a specific interactive tutorial lesson (0..3)
  const startTutorialLesson = useCallback(
    (lessonIdx: number) => {
      stopPlaybackLoop();
      resetVisualEffects();
      const clamped = Math.max(0, Math.min(TUTORIAL_LESSONS.length - 1, lessonIdx));
      const spec = TUTORIAL_LESSONS[clamped];
      setIsTutorial(true);
      setTutorialLessonIndex(clamped);
      setTutorialResult(null);
      setBattle(createTutorialBattle(clamped));
      setEnemyDialogue({
        trigger: 'opening',
        text: spec.coachOpeningLine,
        factionTag: '剑契试炼',
        factionTone: 'honorable',
      });
      setSelection(null);
      setHoveredBeat(null);
      setShowDeck(false);
      setScreen('playing');
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [resetVisualEffects, stopPlaybackLoop]
  );

  // Start a new Run (Branching Chapter 1 Expedition Map or direct Boss Rush)
  const startNewRun = useCallback(
    (mode: 'expedition' | 'boss_rush', heroId: HeroId = 'spellblade') => {
      stopPlaybackLoop();
      resetVisualEffects();
      const seed = makeSeed();
      const freshRun = createInitialRun(mode, seed, heroId);
      setIsTutorial(false);
      setTutorialResult(null);
      setEventOutcome(null);
      setRun(freshRun);
      setSelection(null);
      setHoveredBeat(null);
      setShowDeck(false);

      if (mode === 'expedition') {
        setScreen('map');
      } else {
        const bossEnemy = EXPEDITION_STAGE_ORDER[EXPEDITION_STAGE_ORDER.length - 1];
        const freshBattle = createInitialBattle(seed + 17, {
          enemyId: bossEnemy,
          deck: freshRun.masterDeck,
          playerHp: freshRun.playerHp,
          playerMaxHp: freshRun.playerMaxHp,
          relics: freshRun.relics,
          heroId: freshRun.heroId,
        });
        setBattle(freshBattle);
        setEnemyDialogue(getOpeningDialogue(bossEnemy));
        setScreen('playing');
      }

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [resetVisualEffects, stopPlaybackLoop]
  );

  // Enter a chosen node on the Chapter 1 branching expedition map
  const handleSelectMapNode = useCallback(
    (nodeId: string) => {
      if (screen !== 'map' || uiActionLockRef.current === 'map_node') return;
      const entered = enterMapNode(run, nodeId);
      if (!entered) return;
      uiActionLockRef.current = 'map_node';
      soundEngine.cardSnap();
      const { nextRun, node } = entered;
      setRun(nextRun);
      setEventOutcome(null);

      if (node.type === 'bonfire') {
        setScreen('bonfire');
        return;
      }
      if (node.type === 'event') {
        setScreen('event');
        return;
      }

      const enemyId = node.enemyId ?? 'winter_lancer';
      const extraShield = nextRun.nextBattleStartShield ?? 0;
      const consumedRun: RunState =
        extraShield > 0 ? { ...nextRun, nextBattleStartShield: 0 } : nextRun;
      setRun(consumedRun);
      const nextBattle = createInitialBattle(consumedRun.rngState + 37, {
        enemyId,
        deck: consumedRun.masterDeck,
        playerHp: consumedRun.playerHp,
        playerMaxHp: consumedRun.playerMaxHp,
        relics: consumedRun.relics,
        heroId: consumedRun.heroId,
        isElite: node.type === 'elite',
        flasksDisabled: consumedRun.flasksDisabled,
        extraStartShield: extraShield,
        terrainId: node.terrainId,
      });
      setBattle(nextBattle);
      setEnemyDialogue(getOpeningDialogue(enemyId));
      setSelection(null);
      setHoveredBeat(null);
      resetVisualEffects();
      setShowDeck(false);
      setScreen('playing');
    },
    [resetVisualEffects, run, screen]
  );

  const handleBonfireRest = useCallback(() => {
    if (screen !== 'bonfire' || uiActionLockRef.current === 'bonfire') return;
    uiActionLockRef.current = 'bonfire';
    soundEngine.flaskHeal();
    const { nextRun } = applyBonfireRest(run);
    setRun(nextRun);
    setScreen('map');
  }, [run, screen]);

  const handleBonfireUpgrade = useCallback(
    (cardInstanceId: string) => {
      if (screen !== 'bonfire' || uiActionLockRef.current === 'bonfire') return;
      uiActionLockRef.current = 'bonfire';
      soundEngine.cardSnap();
      const upgraded = completeActiveMapNode(upgradeCardInRun(run, cardInstanceId));
      setRun(upgraded);
      setScreen('map');
    },
    [run, screen]
  );

  const handleBonfirePurge = useCallback(
    (cardInstanceId: string) => {
      if (screen !== 'bonfire' || uiActionLockRef.current === 'bonfire') return;
      uiActionLockRef.current = 'bonfire';
      soundEngine.cardSnap();
      const purged = completeActiveMapNode(purgeCardFromRun(run, cardInstanceId));
      setRun(purged);
      setScreen('map');
    },
    [run, screen]
  );

  const handleEventOption = useCallback(
    (option: EventOptionDefinition, payload?: EventOptionPayload) => {
      if (screen !== 'event' || eventOutcome !== null || uiActionLockRef.current === 'event_option') {
        return;
      }
      uiActionLockRef.current = 'event_option';
      soundEngine.cardSnap();
      const resolvedEventId = run.pendingEventId ?? EVENT_POOL[0];
      const res = applyEventOption(run, option, payload);

      if (res.launchSpecialBattle) {
        const cfg = res.launchSpecialBattle;
        const extraShield = res.nextRun.nextBattleStartShield ?? 0;
        const consumedRun: RunState = {
          ...res.nextRun,
          nextBattleStartShield: 0,
          pendingSpecialBattle: cfg,
        };
        const specialBattle = createInitialBattle(consumedRun.rngState + 41, {
          enemyId: cfg.enemyId,
          deck: consumedRun.masterDeck,
          playerHp: consumedRun.playerHp,
          playerMaxHp: consumedRun.playerMaxHp,
          relics: consumedRun.relics,
          heroId: consumedRun.heroId,
          flasksDisabled: consumedRun.flasksDisabled,
          extraStartShield: extraShield,
          specialBattleConfig: cfg,
        });
        setRun(consumedRun);
        setBattle(specialBattle);
        setEnemyDialogue(getOpeningDialogue(cfg.enemyId));
        setSelection(null);
        setHoveredBeat(null);
        resetVisualEffects();
        setShowDeck(false);
        setScreen('playing');
        return;
      }

      setRun(res.nextRun);
      setEventOutcome({
        eventId: resolvedEventId,
        outcomeText: res.outcomeText,
        summaryTags: res.summaryTags,
      });
    },
    [eventOutcome, resetVisualEffects, run, screen]
  );

  const restartCurrentMode = useCallback(() => {
    if (isTutorial) {
      startTutorialLesson(tutorialLessonIndex);
      return;
    }
    startNewRun(run.mode, run.heroId ?? 'spellblade');
  }, [isTutorial, run.heroId, run.mode, startNewRun, startTutorialLesson, tutorialLessonIndex]);

  // Complete post-battle card draft and return to the branching expedition map
  const handleCompleteRewardDraft = useCallback(
    (pickedDefId: CardDefId | null) => {
      if (screen !== 'reward' || uiActionLockRef.current === 'reward') return;
      uiActionLockRef.current = 'reward';
      soundEngine.cardSnap();
      const updatedRun = addRewardCardToRun(run, pickedDefId);
      const relicMods = aggregateRelicEffects(updatedRun.relics);
      const healAmt = BETWEEN_STAGE_HEAL + relicMods.betweenBattleHealBonus;
      const healedHp = Math.min(updatedRun.playerMaxHp, battle.player.hp + healAmt);

      const finalizedRun: RunState = {
        ...completeActiveMapNode(updatedRun),
        playerHp: healedHp,
        pendingRewardRelic: null,
      };
      setRun(finalizedRun);
      setSelection(null);
      setHoveredBeat(null);
      resetVisualEffects();
      setShowDeck(false);
      setScreen('map');
    },
    [battle.player.hp, resetVisualEffects, run, screen]
  );

  const finalizeSteppedTurn = useCallback(
    (nextState: BattleState, turnRecord?: TurnRecord) => {
      setSteppedTurn(null);
      setPlayback(null);
      setHudOverride(null);
      setBattle(nextState);

      if (isTutorial && turnRecord) {
        const outcome = evaluateTutorialLessonOutcome(
          tutorialLessonIndex,
          turnRecord,
          nextState
        );
        setTutorialResult(outcome);
        return;
      }

      if (nextState.specialBattleConfig && (nextState.status === 'victory' || nextState.timedOut)) {
        const res = resolveSpecialBattleOutcome(
          run,
          nextState.specialBattleConfig,
          Boolean(nextState.timedOut)
        );
        const relicMods = aggregateRelicEffects(res.nextRun.relics);
        const healAmt = nextState.timedOut
          ? 0
          : BETWEEN_STAGE_HEAL + relicMods.betweenBattleHealBonus;
        const postBattleHp = Math.min(res.nextRun.playerMaxHp, nextState.player.hp + healAmt);
        const actualHeal = Math.max(0, postBattleHp - nextState.player.hp);
        const tags = [...res.summaryTags];
        if (actualHeal > 0) tags.push(`战后休整 +${actualHeal} HP`);

        setRun({
          ...res.nextRun,
          playerHp: postBattleHp,
          pendingSpecialBattle: null,
        });
        setEventOutcome({
          eventId: run.pendingEventId ?? EVENT_POOL[0],
          outcomeText: res.message,
          summaryTags: tags,
        });
        setScreen('event');
        return;
      }

      if (nextState.status === 'victory') {
        const activeNode = getMapNode(run.map, run.activeNodeId);
        const isFinalBoss =
          run.mode === 'boss_rush' || activeNode?.type === 'boss' || nextState.boss.isBoss;

        if (!isFinalBoss && run.mode === 'expedition') {
          const rolled = rollRewardChoices(
            run.rngState + nextState.turn * 97,
            3,
            run.heroId ?? 'spellblade'
          );
          setRun((prev) => {
            let next: RunState = {
              ...prev,
              playerHp: nextState.player.hp,
              rewardChoices: rolled.choices,
              rngState: rolled.nextSeed,
              stagesCleared: prev.stagesCleared + 1,
              pendingRewardRelic: null,
            };
            if (activeNode?.type === 'elite' || nextState.isElite) {
              const relicRoll = rollUnownedRelic(
                next.relics,
                next.rngState + 59,
                next.heroId ?? 'spellblade'
              );
              next.rngState = relicRoll.nextSeed;
              if (relicRoll.relicId) {
                next = grantRelicToRun(next, relicRoll.relicId);
                next.pendingRewardRelic = relicRoll.relicId;
              }
            }
            return next;
          });
          setScreen('reward');
        } else {
          setRun((prev) =>
            completeActiveMapNode({
              ...prev,
              playerHp: nextState.player.hp,
              bossRelicChoices: [...BOSS_RELIC_POOL],
              chosenBossRelic: null,
            })
          );
          setScreen('gameover');
        }
      } else if (nextState.status === 'defeat') {
        setRun((prev) => ({ ...prev, playerHp: 0, pendingSpecialBattle: null }));
        setScreen('gameover');
      }
    },
    [isTutorial, run, tutorialLessonIndex]
  );

  // Execute Turn: Beat-by-beat stepped presentation (plays Beat 1 and pauses for player Continue)
  const handleExecuteTurn = useCallback(() => {
    if (
      screen !== 'playing' ||
      playback !== null ||
      steppedTurn !== null ||
      tutorialResult !== null ||
      battle.status !== 'planning' ||
      uiActionLockRef.current === 'execute_turn'
    ) {
      return;
    }
    uiActionLockRef.current = 'execute_turn';
    setSelection(null);
    setHoveredBeat(null);

    const { nextState, turnRecord } = resolveTurn(battle);
    if (turnRecord.beats.length === 0) {
      finalizeSteppedTurn(nextState, turnRecord);
      return;
    }
    playSingleBeat(turnRecord, nextState, 0);
  }, [battle, finalizeSteppedTurn, playSingleBeat, playback, screen, steppedTurn, tutorialResult]);

  // Advance to the next beat (or conclude the turn / open outcome after the final beat)
  const handleAdvanceSteppedBeat = useCallback(() => {
    if (!steppedTurn || !steppedTurn.awaitingContinue || uiActionLockRef.current === 'advance_beat') {
      return;
    }
    uiActionLockRef.current = 'advance_beat';
    soundEngine.cardSnap();
    const nextIdx = steppedTurn.currentBeatIdx + 1;
    if (nextIdx < steppedTurn.turnRecord.beats.length) {
      playSingleBeat(steppedTurn.turnRecord, steppedTurn.nextState, nextIdx);
    } else {
      finalizeSteppedTurn(steppedTurn.nextState, steppedTurn.turnRecord);
    }
  }, [finalizeSteppedTurn, playSingleBeat, steppedTurn]);

  // One-Click Non-Stop Full Battle Replay (usable from both Reward Draft & Final Outcome!)
  const handleStartFullReplay = useCallback(
    (returnTo: 'reward' | 'gameover' = 'gameover') => {
      if (battle.battleLog.length === 0) return;
      setReplayReturnScreen(returnTo);
      setEnemyDialogue(getOpeningDialogue(battle.boss.enemyId));
      setScreen('playing');
      const queue: PlaybackQueueItem[] = [];
      for (const tr of battle.battleLog) {
        tr.beats.forEach((b, idx) => {
          queue.push({
            beat: b,
            turnRecord: tr,
            isLastBeatOfTurn: idx === tr.beats.length - 1,
          });
        });
      }
      runBeatQueue(queue, true, () => {
        setScreen(returnTo);
      });
    },
    [battle.battleLog, runBeatQueue]
  );

  const handleStopReplay = useCallback(() => {
    stopPlaybackLoop();
    setIsReplaying(false);
    setScreen(replayReturnScreen);
  }, [replayReturnScreen, stopPlaybackLoop]);

  // Keyboard bindings (Title Enter/Space, Playing Space execute, Esc/P pause, M mute, R restart)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (inspectedCardId) {
        if (e.key === 'Escape') setInspectedCardId(null);
        return;
      }
      if (enemyIntelState.open) {
        if (e.key === 'Escape') setEnemyIntelState({ open: false, focusBeat: null });
        return;
      }
      if (showRules) {
        if (e.key === 'Escape') setShowRules(false);
        return;
      }
      if (showDeck) {
        if (e.key === 'Escape') setShowDeck(false);
        return;
      }
      if (screen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setPendingMode('expedition');
          setScreen('hero_select');
        }
        return;
      }
      if (screen === 'hero_select') {
        if (e.key === 'Escape') {
          setScreen('title');
        }
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        setMuted((prev) => {
          soundEngine.setMuted(!prev);
          return !prev;
        });
        return;
      }
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (screen === 'playing' && !isReplaying) {
          setScreen('paused');
        } else if (screen === 'paused') {
          setScreen('playing');
        }
        return;
      }
      if ((e.key === 'r' || e.key === 'R') && (screen === 'playing' || screen === 'paused')) {
        restartCurrentMode();
        return;
      }
      if ((e.key === ' ' || e.key === 'Enter') && screen === 'playing' && !isReplaying) {
        if (tutorialResult) return;
        if (steppedTurn?.awaitingContinue) {
          e.preventDefault();
          handleAdvanceSteppedBeat();
          return;
        }
        if (e.key === ' ' && !playback && !steppedTurn) {
          e.preventDefault();
          handleExecuteTurn();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    enemyIntelState.open,
    handleAdvanceSteppedBeat,
    handleExecuteTurn,
    inspectedCardId,
    isReplaying,
    playback,
    restartCurrentMode,
    screen,
    showDeck,
    showRules,
    startNewRun,
    steppedTurn,
    tutorialResult,
  ]);

  useEffect(() => () => stopPlaybackLoop(), [stopPlaybackLoop]);

  // Ghost previews & deterministic damage/position forecast for all 4 beats during planning
  const allBeatPreviews = useMemo(() => simulateAllGhostPreviews(battle), [battle]);
  const activeGhostPreview =
    hoveredBeat !== null && !playback ? allBeatPreviews[hoveredBeat] ?? null : null;
  const turnForecast = useMemo(
    () => (battle.status === 'planning' ? computeTurnForecast(battle) : null),
    [battle]
  );
  const activeTurnForecast =
    playback !== null || steppedTurn !== null || isReplaying ? null : turnForecast;

  // Find active aimable slot (Thunder Strike part 2, traps, Crosses, Sanctuary Blink, Divine Retribution)
  const activeAimTarget = useMemo<{
    slotIndex: number;
    overlay: AimOverlay;
  } | null>(() => {
    if (playback) return null;

    const isAimable = (idx: number) => {
      const s = battle.timeline[idx];
      if (!s || s.kind !== 'card' || !s.defId) return false;
      const d = CARD_DEFINITIONS[s.defId];
      if (s.defId === 'thunder_strike' && s.part === 2) return true;
      if (d.placesTrap) return true;
      if (d.placesCross && (d.beats === 1 || s.part === 2 || s.totalBeats === 1)) return true;
      if (d.blinkToCross || d.divineRetribution) return true;
      return false;
    };

    let slotIdx = -1;
    if (hoveredBeat !== null && isAimable(hoveredBeat)) {
      slotIdx = hoveredBeat;
    } else {
      for (let i = battle.timeline.length - 1; i >= 0; i--) {
        if (isAimable(i)) {
          slotIdx = i;
          break;
        }
      }
    }
    if (slotIdx === -1) return null;

    const slot = battle.timeline[slotIdx]!;
    if (!slot.defId) return null;
    const preview = allBeatPreviews[slotIdx];
    const origin = preview?.playerPosAfter ?? battle.player.pos;
    const facing = preview?.playerFacing ?? battle.player.facing;
    const bossPosAtSlot = preview?.bossPosAfter ?? battle.boss.pos;

    const bounds = getTerrainBounds(battle.terrain);
    if (slot.defId === 'thunder_strike') {
      const legalThunderTiles: number[] = [];
      for (let t = bounds.minTile; t <= bounds.maxTile; t++) legalThunderTiles.push(t);
      return {
        slotIndex: slotIdx,
        overlay: {
          kind: 'thunder',
          targetTile: slot.targetTile ?? battle.boss.pos,
          legalTiles: legalThunderTiles,
        },
      };
    }
    const def = CARD_DEFINITIONS[slot.defId];
    if (def.placesCross) {
      const legalTiles = getLegalCrossTiles(
        origin,
        facing,
        def.crossPlaceMode ?? 'self_or_adjacent',
        def.crossMinDist ?? 1,
        def.crossMaxDist ?? 4,
        bounds,
        def.placesCross === 'giant' ? null : bossPosAtSlot
      );
      return {
        slotIndex: slotIdx,
        overlay: {
          kind: 'cross_place',
          targetTile: slot.targetTile ?? legalTiles[0] ?? origin,
          legalTiles,
        },
      };
    }
    if (def.blinkToCross || def.divineRetribution) {
      const crossTiles = Array.from(
        new Set([
          ...(battle.crosses ?? []).map((c) => c.tile),
          ...battle.timeline
            .slice(0, slotIdx)
            .filter((s) => s?.defId && CARD_DEFINITIONS[s.defId].placesCross && s.targetTile !== undefined)
            .map((s) => s!.targetTile!),
        ])
      );
      return {
        slotIndex: slotIdx,
        overlay: {
          kind: def.blinkToCross ? 'cross_blink' : 'divine_retribution',
          targetTile: slot.targetTile ?? crossTiles[0] ?? origin,
          legalTiles: crossTiles.length > 0 ? crossTiles : undefined,
        },
      };
    }
    if (def.placesTrap) {
      const legalTiles = getLegalTrapTiles(
        origin,
        facing,
        def.trapMinDist ?? 1,
        def.trapMaxDist ?? 4,
        bounds
      );
      const defaultTile =
        def.placesTrap === 'ember_mine'
          ? origin
          : legalTiles.includes(battle.boss.pos)
            ? battle.boss.pos
            : legalTiles[0] ?? origin;
      return {
        slotIndex: slotIdx,
        overlay: {
          kind: def.placesTrap,
          targetTile: slot.targetTile ?? defaultTile,
          legalTiles,
        },
      };
    }
    return null;
  }, [allBeatPreviews, battle.boss.pos, battle.crosses, battle.player.facing, battle.player.pos, battle.terrain, battle.timeline, hoveredBeat, playback]);

  // Slot interaction handlers
  const handleClickBeat = (beatIdx: number) => {
    if (playback || !selection) return;
    let updated = battle;
    if (selection.kind === 'flask') {
      updated = placeFlaskOnTimeline(battle, beatIdx);
    } else if (selection.kind === 'sidestep' && selection.cardInstanceId) {
      updated = placeSidestepOnTimeline(
        battle,
        selection.cardInstanceId,
        beatIdx,
        selection.direction ?? 1
      );
    } else if (selection.kind === 'card' && selection.cardInstanceId) {
      updated = placeCardOnTimeline(battle, selection.cardInstanceId, beatIdx);
    }
    if (updated !== battle) {
      soundEngine.cardSnap();
      setBattle(updated);
      setSelection(null);
    }
  };

  const handleDropOnBeat = (beatIdx: number, payload: string) => {
    if (playback) return;
    let updated = battle;
    if (payload === 'flask') {
      updated = placeFlaskOnTimeline(battle, beatIdx);
    } else if (payload.startsWith('card:')) {
      const cardId = payload.slice(5);
      updated = placeCardOnTimeline(battle, cardId, beatIdx);
    }
    if (updated !== battle) {
      soundEngine.cardSnap();
      setBattle(updated);
      setSelection(null);
    }
  };

  const handleQuickSlotCard = (card: CardInstance) => {
    if (playback) return;
    const def = CARD_DEFINITIONS[card.defId];
    const totalBeats = battle.timeline.length;
    for (let i = 0; i < totalBeats; i++) {
      const compressed = def.beats === 2 && isQuickcastReadyAtBeat(battle.timeline, i);
      const needed = compressed ? 1 : def.beats;
      if (i + needed > totalBeats) continue;
      const fits =
        needed === 1
          ? battle.timeline[i] === null
          : battle.timeline[i] === null && battle.timeline[i + 1] === null;
      if (fits) {
        const updated = placeCardOnTimeline(battle, card.instanceId, i);
        if (updated !== battle) {
          soundEngine.cardSnap();
          setBattle(updated);
          setSelection(null);
        }
        return;
      }
    }
  };

  const handleSelectFlask = () => {
    if (playback || battle.flasksDisabled) return;
    const rem = battle.player.flaskCharges - getScheduledFlaskCount(battle);
    if (rem <= 0) return;
    setSelection((prev) => (prev?.kind === 'flask' ? null : { kind: 'flask' }));
  };

  // Displayed HUD snapshots
  const displayPlayer: ActorSnapshot = hudOverride
    ? hudOverride.player
    : snapshotPlayer(battle.player);
  const displayBoss: ActorSnapshot = hudOverride
    ? hudOverride.boss
    : snapshotBoss(battle.boss);
  const displayTraps: GroundTrap[] = hudOverride ? hudOverride.traps : battle.traps;
  const displayCrosses: CrossSummon[] = hudOverride
    ? hudOverride.crosses
    : battle.crosses ?? [];
  const displaySacredRelic: SacredRelicState | undefined = hudOverride
    ? hudOverride.sacredRelic ?? battle.sacredRelic
    : battle.sacredRelic;
  const displayEnemyHazards: EnemyHazard[] = hudOverride
    ? hudOverride.enemyHazards
    : battle.enemyHazards ?? [];
  const displayCompanion: CompanionState | null = hudOverride
    ? hudOverride.companion
    : battle.companion ?? null;
  const displayTurn = hudOverride ? hudOverride.turn : battle.turn;
  const displayPattern = hudOverride ? hudOverride.bossPatternName : battle.boss.patternName;

  const tutorialLiveStatus = useMemo(() => {
    if (!isTutorial) return null;
    const selectedCard =
      selection?.kind === 'card' && selection.cardInstanceId
        ? battle.hand.find((c) => c.instanceId === selection.cardInstanceId)
        : undefined;
    return evaluateTutorialLiveStatus(
      tutorialLessonIndex,
      battle,
      selection
        ? {
            kind: selection.kind,
            cardDefId: selectedCard?.defId,
            direction: selection.direction,
          }
        : null,
      playback !== null || steppedTurn !== null,
      Boolean(steppedTurn?.awaitingContinue)
    );
  }, [battle, isTutorial, playback, selection, steppedTurn, tutorialLessonIndex]);

  const activeMapNode = run.activeNodeId ? getMapNode(run.map, run.activeNodeId) : undefined;
  const stageLabel = isTutorial
    ? `新手试炼 ${tutorialLessonIndex + 1}/${TUTORIAL_LESSONS.length} · ${TUTORIAL_LESSONS[tutorialLessonIndex]?.title ?? ''}`
    : battle.specialBattleConfig
      ? `北境奇遇 · ${battle.specialBattleConfig.title}`
      : run.mode === 'expedition'
        ? activeMapNode
          ? `第 ${activeMapNode.layer + 1}/${run.map.totalLayers} 层 · ${activeMapNode.label}`
          : `远征 ${run.stageIndex + 1}/${run.totalStages} · ${battle.boss.title.split('·')[1]?.trim() ?? battle.boss.name}`
        : '直面神选';

  const bossCancelledBeats = battle.timeline.map(
    (_, idx) =>
      playback !== null &&
      idx >= playback.beat.beatIndex &&
      (idx === playback.beat.beatIndex
        ? playback.beat.bossCancelled
        : playback.beat.after.boss.staggeredThisTurn)
  );
  const playerCancelledBeats = battle.timeline.map(
    (_, idx) =>
      playback !== null &&
      idx >= playback.beat.beatIndex &&
      (idx === playback.beat.beatIndex
        ? playback.beat.playerCancelled
        : playback.beat.after.player.staggeredThisTurn)
  );

  if (screen === 'title') {
    return (
      <>
        <TitleScreen
          onStartExpedition={() => {
            setPendingMode('expedition');
            setScreen('hero_select');
          }}
          onStartTutorial={() => startTutorialLesson(0)}
          onStartBossRush={() => {
            setPendingMode('boss_rush');
            setScreen('hero_select');
          }}
          onOpenRules={() => setShowRules(true)}
        />
        {showRules && <RulesModal onClose={() => setShowRules(false)} />}
        <OrientationPrompt />
      </>
    );
  }

  if (screen === 'hero_select') {
    return (
      <>
        <HeroSelectScreen
          initialMode={pendingMode}
          onBack={() => setScreen('title')}
          onStartGame={(chosenMode, chosenHero) => startNewRun(chosenMode, chosenHero)}
          onInspectCard={(defId) => setInspectedCardId(defId)}
        />
        {inspectedCardId && (
          <CardDetailModal
            defId={inspectedCardId}
            onClose={() => setInspectedCardId(null)}
          />
        )}
        <OrientationPrompt />
      </>
    );
  }

  if (screen === 'map') {
    return (
      <>
        <ExpeditionMapScreen
          run={run}
          muted={muted}
          onSelectNode={handleSelectMapNode}
          onOpenDeck={() => setShowDeck(true)}
          onOpenRules={() => setShowRules(true)}
          onToggleMute={() => {
            setMuted((prev) => {
              soundEngine.setMuted(!prev);
              return !prev;
            });
          }}
          onBackToTitle={() => {
            stopPlaybackLoop();
            setScreen('title');
          }}
        />
        {showRules && <RulesModal onClose={() => setShowRules(false)} />}
        {showDeck && (
          <DeckModal
            deck={run.masterDeck}
            heroId={run.heroId}
            onInspectCard={(defId) => setInspectedCardId(defId)}
            onClose={() => setShowDeck(false)}
          />
        )}
        {inspectedCardId && (
          <CardDetailModal
            defId={inspectedCardId}
            onClose={() => setInspectedCardId(null)}
          />
        )}
        <OrientationPrompt />
      </>
    );
  }

  if (screen === 'bonfire') {
    return (
      <>
        <BonfireScreen
          run={run}
          muted={muted}
          onRest={handleBonfireRest}
          onUpgradeCard={handleBonfireUpgrade}
          onPurgeCard={handleBonfirePurge}
          onOpenDeck={() => setShowDeck(true)}
          onOpenRules={() => setShowRules(true)}
          onToggleMute={() => {
            setMuted((prev) => {
              soundEngine.setMuted(!prev);
              return !prev;
            });
          }}
          onBackToTitle={() => {
            stopPlaybackLoop();
            setScreen('title');
          }}
        />
        {showRules && <RulesModal onClose={() => setShowRules(false)} />}
        {showDeck && (
          <DeckModal
            deck={run.masterDeck}
            heroId={run.heroId}
            onInspectCard={(defId) => setInspectedCardId(defId)}
            onClose={() => setShowDeck(false)}
          />
        )}
        {inspectedCardId && (
          <CardDetailModal
            defId={inspectedCardId}
            onClose={() => setInspectedCardId(null)}
          />
        )}
        <OrientationPrompt />
      </>
    );
  }

  if (screen === 'event') {
    const resolvedId = eventOutcome?.eventId ?? run.pendingEventId ?? EVENT_POOL[0];
    const activeEvent =
      getExpeditionEvent(resolvedId, run.heroId ?? 'spellblade') ??
      getExpeditionEvent(EVENT_POOL[0], run.heroId ?? 'spellblade')!;
    return (
      <>
        <EventScreen
          run={run}
          event={activeEvent}
          muted={muted}
          resolvedOutcome={eventOutcome}
          onChooseOption={handleEventOption}
          onUpdateRunState={(nextRun) => setRun(nextRun)}
          onResolveCustomOutcome={(nextRun, outcomeText, summaryTags) => {
            setRun(nextRun);
            setEventOutcome({
              eventId: activeEvent.id,
              outcomeText,
              summaryTags,
            });
          }}
          onContinueToMap={() => {
            setEventOutcome(null);
            setScreen('map');
          }}
          onOpenDeck={() => setShowDeck(true)}
          onOpenRules={() => setShowRules(true)}
          onToggleMute={() => {
            setMuted((prev) => {
              soundEngine.setMuted(!prev);
              return !prev;
            });
          }}
          onBackToTitle={() => {
            stopPlaybackLoop();
            setScreen('title');
          }}
        />
        {showRules && <RulesModal onClose={() => setShowRules(false)} />}
        {showDeck && (
          <DeckModal
            deck={run.masterDeck}
            heroId={run.heroId}
            onInspectCard={(defId) => setInspectedCardId(defId)}
            onClose={() => setShowDeck(false)}
          />
        )}
        {inspectedCardId && (
          <CardDetailModal
            defId={inspectedCardId}
            onClose={() => setInspectedCardId(null)}
          />
        )}
        <OrientationPrompt />
      </>
    );
  }

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#070a0f] text-[#dde6f0] overflow-hidden">
      {/* TOP WORLD-MATCHED COMBAT HUD */}
      <CombatHudBar
        turn={displayTurn}
        stageLabel={stageLabel}
        deckSize={run.masterDeck.length}
        relics={battle.activeRelics}
        bossPatternName={displayPattern}
        player={displayPlayer}
        boss={displayBoss}
        companion={displayCompanion}
        sacredRelic={displaySacredRelic}
        terrain={battle.terrain}
        activeWind={battle.activeWind}
        turnForecast={activeTurnForecast}
        turnLimit={battle.turnLimit}
        mothersScabbardTriggered={battle.mothersScabbardTriggered}
        undyingHeartState={
          battle.activeRelics.includes('undying_cracked_heart')
            ? battle.undyingReviveUsed
              ? 'revived'
              : 'ready'
            : null
        }
        abyssalSeverActive={battle.abyssalSeverActiveThisTurn}
        muted={muted}
        isReplaying={isReplaying}
        replayLabel={replayLabel}
        onToggleMute={() => {
          setMuted((prev) => {
            soundEngine.setMuted(!prev);
            return !prev;
          });
        }}
        onOpenDeck={() => setShowDeck(true)}
        onOpenRules={() => setShowRules(true)}
        onOpenEnemyIntel={() => setEnemyIntelState({ open: true, focusBeat: null })}
        onPause={() => setScreen('paused')}
        onRestart={restartCurrentMode}
        onStopReplay={handleStopReplay}
      />

      {/* CENTER: 1D 9-TILE BATTLEFIELD CANVAS */}
      <main className="relative flex-1 min-h-0 w-full">
        <ArenaCanvas
          player={displayPlayer}
          boss={displayBoss}
          traps={displayTraps}
          crosses={displayCrosses}
          enemyHazards={displayEnemyHazards}
          companion={displayCompanion}
          terrain={battle.terrain}
          activeWind={battle.activeWind}
          ghostPreview={activeGhostPreview}
          allBeatPreviews={allBeatPreviews}
          turnForecast={activeTurnForecast}
          playback={playback}
          aimOverlay={activeAimTarget?.overlay ?? null}
          onTileClick={(tile) => {
            if (!activeAimTarget || playback) return;
            const { slotIndex, overlay } = activeAimTarget;
            const bounds = getTerrainBounds(battle.terrain);
            if (overlay.kind === 'thunder') {
              soundEngine.cardSnap();
              const clamped = Math.max(bounds.minTile, Math.min(bounds.maxTile - 1, tile));
              setBattle((prev) => updateSlotOption(prev, slotIndex, { targetTile: clamped }));
            } else {
              soundEngine.cardSnap();
              setBattle((prev) => updateSlotOption(prev, slotIndex, { targetTile: tile }));
            }
          }}
          vfxTriggerKey={vfxTriggerKey}
          vfxEvents={vfxEvents}
          bossPhase={displayBoss.phase ?? battle.boss.phase}
          hitstopSignal={hitstopSignal}
          heavyShakeSignal={heavyShakeSignal}
          whiteFlashSignal={whiteFlashSignal}
          activeCutIn={activeCutIn}
          cutInSignal={cutInSignal}
        />

        {/* Interactive Tutorial Guide Panel (Top-Left of Arena Sky, Non-Blocking) */}
        {isTutorial && tutorialLiveStatus && !isReplaying && (
          <TutorialGuidePanel
            lessonIndex={tutorialLessonIndex}
            liveStatus={tutorialLiveStatus}
            isExecuting={playback !== null || steppedTurn !== null}
            onSelectLesson={(idx) => startTutorialLesson(idx)}
            onRetryLesson={() => startTutorialLesson(tutorialLessonIndex)}
            onExitTutorial={() => {
              setIsTutorial(false);
              setTutorialResult(null);
              startNewRun('expedition');
            }}
          />
        )}

        <CombatArenaOverlay
          battle={battle}
          displayBossName={displayBoss.name ?? battle.boss.name}
          enemyDialogue={enemyDialogue}
          playback={playback}
          steppedTurn={steppedTurn}
          isReplaying={isReplaying}
          phaseBanner={phaseBanner}
          onAdvanceSteppedBeat={handleAdvanceSteppedBeat}
        />
      </main>

      {/* BOTTOM DOCK: 4-BEAT TIMELINE + HAND CARDS */}
      {!isReplaying && (
        <>
          <TimelineBar
            state={battle}
            turnForecast={activeTurnForecast}
            isExecuting={playback !== null}
            activeBeatIndex={playback ? playback.beat.beatIndex : null}
            hoveredBeatIndex={hoveredBeat}
            selection={selection}
            bossCancelledBeats={bossCancelledBeats}
            playerCancelledBeats={playerCancelledBeats}
            onHoverBeat={setHoveredBeat}
            onClickBeat={handleClickBeat}
            onDropOnBeat={handleDropOnBeat}
            onRemoveBeat={(idx) => {
              soundEngine.cardSnap();
              setBattle((prev) => removeTimelineSlot(prev, idx));
            }}
            onUpdateSlot={(idx, patch) => {
              soundEngine.cardSnap();
              setBattle((prev) => updateSlotOption(prev, idx, patch));
            }}
            onSelectFlask={handleSelectFlask}
            onClearTimeline={() => {
              soundEngine.cardSnap();
              setBattle((prev) => clearTimeline(prev));
              setSelection(null);
            }}
            onExecuteTurn={handleExecuteTurn}
            onInspectEnemy={(beatIdx) =>
              setEnemyIntelState({ open: true, focusBeat: beatIdx ?? null })
            }
            stepPromptLabel={
              steppedTurn?.awaitingContinue
                ? steppedTurn.currentBeatIdx + 1 < steppedTurn.turnRecord.beats.length
                  ? `继续第 ${steppedTurn.currentBeatIdx + 2} 拍 [Space]`
                  : isTutorial
                    ? '查看试炼评定 [Space]'
                    : steppedTurn.nextState.status !== 'planning'
                      ? '查看战果 [Space]'
                      : '进入下一回合 [Space]'
                : null
            }
            onAdvanceStep={handleAdvanceSteppedBeat}
            tutorialHighlight={isTutorial && tutorialLiveStatus ? tutorialLiveStatus.highlight : null}
          />

          <HandDock
            state={battle}
            isExecuting={playback !== null || steppedTurn !== null}
            selection={selection}
            tutorialHighlightDefId={
              isTutorial && tutorialLiveStatus?.highlight?.kind === 'card'
                ? tutorialLiveStatus.highlight.defId
                : null
            }
            onSelectCard={(card) => {
              soundEngine.cardSnap();
              setSelection((prev) =>
                prev?.kind === 'card' && prev.cardInstanceId === card.instanceId
                  ? null
                  : { kind: 'card', cardInstanceId: card.instanceId }
              );
            }}
            onQuickSlotCard={handleQuickSlotCard}
            onSelectSidestep={(card, dir: Direction) => {
              soundEngine.cardSnap();
              setSelection((prev) =>
                prev?.kind === 'sidestep' &&
                prev.cardInstanceId === card.instanceId &&
                prev.direction === dir
                  ? null
                  : { kind: 'sidestep', cardInstanceId: card.instanceId, direction: dir }
              );
            }}
            onInspectCard={(defId) => setInspectedCardId(defId)}
            onMulligan={(cardInstanceIds) => {
              soundEngine.cardSnap();
              setSelection(null);
              setBattle((prev) => mulliganHandCards(prev, cardInstanceIds));
            }}
          />
        </>
      )}

      {/* MODALS */}
      {showRules && <RulesModal onClose={() => setShowRules(false)} />}

      {showDeck && (
        <DeckModal
          deck={run.masterDeck}
          heroId={run.heroId}
          onInspectCard={(defId) => setInspectedCardId(defId)}
          onClose={() => setShowDeck(false)}
        />
      )}

      {screen === 'paused' && (
        <PauseModal
          onResume={() => setScreen('playing')}
          onRestart={restartCurrentMode}
          onBackToTitle={() => {
            stopPlaybackLoop();
            setIsTutorial(false);
            setTutorialResult(null);
            setScreen('title');
          }}
        />
      )}

      {isTutorial && tutorialResult && (
        <TutorialResultModal
          lessonIndex={tutorialLessonIndex}
          result={tutorialResult}
          onNextLesson={() => startTutorialLesson(tutorialLessonIndex + 1)}
          onRetryLesson={() => startTutorialLesson(tutorialLessonIndex)}
          onStartExpedition={() => startNewRun('expedition')}
          onRestartTutorial={() => startTutorialLesson(0)}
          onBackToTitle={() => {
            stopPlaybackLoop();
            setIsTutorial(false);
            setTutorialResult(null);
            setScreen('title');
          }}
        />
      )}

      {!isTutorial && screen === 'reward' && run.rewardChoices && (
        <RewardDraftModal
          run={run}
          clearedEnemyName={battle.boss.name}
          clearedEnemyQuote={ENEMY_DIALOGUES[battle.boss.enemyId].defeatLine}
          currentPlayerHp={battle.player.hp}
          stats={battle.stats}
          hasReplayLog={battle.battleLog.length > 0}
          onPickCard={(defId) => handleCompleteRewardDraft(defId)}
          onSkip={() => handleCompleteRewardDraft(null)}
          onOpenDeck={() => setShowDeck(true)}
          onReplayBattle={() => handleStartFullReplay('reward')}
          onInspectCard={(defId) => setInspectedCardId(defId)}
        />
      )}

      {!isTutorial && screen === 'gameover' && (battle.status === 'victory' || battle.status === 'defeat') && (
        <OutcomeModal
          status={battle.status}
          mode={run.mode}
          heroId={run.heroId}
          stageNumber={run.stageIndex + 1}
          totalStages={run.totalStages}
          enemyName={battle.boss.name}
          enemyQuote={
            battle.status === 'victory'
              ? ENEMY_DIALOGUES[battle.boss.enemyId].defeatLine
              : ENEMY_DIALOGUES[battle.boss.enemyId].victoryLine
          }
          deckSize={run.masterDeck.length}
          stats={battle.stats}
          bossHpRemaining={battle.boss.hp}
          hasReplayLog={battle.battleLog.length > 0}
          bossRelicChoices={run.bossRelicChoices}
          chosenBossRelic={run.chosenBossRelic}
          onClaimBossRelic={(relicId) => {
            soundEngine.cardSnap();
            setRun((prev) => claimBossRelic(prev, relicId));
          }}
          onStartReplay={() => handleStartFullReplay('gameover')}
          onRestart={restartCurrentMode}
          onBackToTitle={() => {
            stopPlaybackLoop();
            setScreen('title');
          }}
        />
      )}

      {enemyIntelState.open && (
        <EnemyDetailModal
          battle={battle}
          focusBeatIndex={enemyIntelState.focusBeat}
          onClose={() => setEnemyIntelState({ open: false, focusBeat: null })}
        />
      )}

      {inspectedCardId && (
        <CardDetailModal
          defId={inspectedCardId}
          sacredRelic={displaySacredRelic}
          onClose={() => setInspectedCardId(null)}
        />
      )}
      <OrientationPrompt />
    </div>
  );
}
