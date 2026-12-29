import {
  CARD_DEFINITIONS,
  getEffectiveCardForInstance,
} from '../data/cards';
import { aggregateRelicEffects } from '../data/relics';
import { getTerrainBounds } from '../data/terrains';
import type {
  BattleState,
  Direction,
} from '../types';
import {
  clampTile,
  computeFacing,
  drawCards,
  getLegalCrossTiles,
  getLegalTrapTiles,
  getRangeTiles,
  isQuickcastReadyAtBeat,
} from './helpers';
import { simulateAllGhostPreviews } from './preview';

// =============================================================================
// TIMELINE SCHEDULING HELPERS
// =============================================================================
export function isCardScheduled(state: BattleState, cardInstanceId: string): boolean {
  return state.timeline.some((slot) => slot?.cardInstanceId === cardInstanceId);
}

export function getScheduledFlaskCount(state: BattleState): number {
  return state.timeline.filter(
    (slot) => slot?.kind === 'flask' && (slot.part === 1 || slot.totalBeats === 1)
  ).length;
}

function sanitizeQuickcastSlots(timeline: BattleState['timeline']): BattleState['timeline'] {
  const next = [...timeline];
  for (let i = 0; i < next.length; i++) {
    const slot = next[i];
    if (slot?.quickcastCompressed && !isQuickcastReadyAtBeat(next, i)) {
      next[i] = null;
    }
  }
  return next;
}

export function removeTimelineSlot(state: BattleState, beatIndex: number): BattleState {
  const len = state.timeline.length;
  if (beatIndex < 0 || beatIndex >= len) return state;
  const existing = state.timeline[beatIndex];
  if (!existing) return state;

  const nextTimeline = [...state.timeline];
  const start = existing.startBeat;
  for (let i = start; i < start + existing.totalBeats && i < len; i++) {
    nextTimeline[i] = null;
  }
  return { ...state, timeline: sanitizeQuickcastSlots(nextTimeline) };
}

export function clearTimeline(state: BattleState): BattleState {
  return {
    ...state,
    timeline: Array.from({ length: state.timeline.length }, () => null),
  };
}

/**
 * Relic: Reaper's Loaded Dice (`死神的出千骨骰`) — once per turn during planning,
 * discard any number of selected cards from hand and draw the same number of replacements.
 */
export function mulliganHandCards(
  state: BattleState,
  cardInstanceIds: string[]
): BattleState {
  if (state.status !== 'planning' || state.mulliganUsedThisTurn) return state;
  const relicMods = aggregateRelicEffects(state.activeRelics ?? []);
  if (!relicMods.freeMulliganOncePerTurn) return state;
  const uniqueIds = Array.from(new Set(cardInstanceIds)).filter((id) =>
    state.hand.some((c) => c.instanceId === id)
  );
  if (uniqueIds.length === 0) return state;

  let nextState = state;
  for (const cid of uniqueIds) {
    const idx = nextState.timeline.findIndex((s) => s?.cardInstanceId === cid);
    if (idx !== -1) {
      nextState = removeTimelineSlot(nextState, idx);
    }
  }

  const keptHand = nextState.hand.filter((c) => !uniqueIds.includes(c.instanceId));
  const discardedNow = nextState.hand.filter((c) => uniqueIds.includes(c.instanceId));
  const drawn = drawCards(
    nextState.drawPile,
    [...nextState.discardPile, ...discardedNow],
    keptHand,
    uniqueIds.length,
    nextState.rngState + 19
  );

  return {
    ...nextState,
    drawPile: drawn.drawPile,
    discardPile: drawn.discardPile,
    hand: drawn.hand,
    rngState: drawn.rngState,
    mulliganUsedThisTurn: true,
  };
}

export function placeCardOnTimeline(
  state: BattleState,
  cardInstanceId: string,
  beatIndex: number,
  options?: {
    direction?: Direction;
    targetTile?: number;
    backstepOnHit?: boolean;
    stepChoice?: -1 | 0 | 1;
  }
): BattleState {
  if (state.status !== 'planning') return state;
  const card = state.hand.find((c) => c.instanceId === cardInstanceId);
  if (!card) return state;
  const def = getEffectiveCardForInstance(card, state.sacredRelic);

  // Remove if already placed elsewhere first
  let nextState = state;
  const alreadyIdx = nextState.timeline.findIndex((s) => s?.cardInstanceId === cardInstanceId);
  if (alreadyIdx !== -1) {
    nextState = removeTimelineSlot(nextState, alreadyIdx);
  }

  const timelineLen = nextState.timeline.length;
  // Check if Quickcast compresses this 2-beat card into a 1-beat instant cast!
  const compressed = def.beats === 2 && isQuickcastReadyAtBeat(nextState.timeline, beatIndex);
  const effectiveBeats: 1 | 2 = compressed ? 1 : def.beats;

  if (beatIndex < 0 || beatIndex + effectiveBeats > timelineLen) return state;

  for (let i = beatIndex; i < beatIndex + effectiveBeats; i++) {
    if (nextState.timeline[i]) {
      nextState = removeTimelineSlot(nextState, i);
    }
  }

  // Smart defaults via ghost preview
  const bounds = getTerrainBounds(nextState.terrain);
  const previews = simulateAllGhostPreviews(nextState);
  const previewAtCast = previews[beatIndex];

  let defaultDir: Direction | undefined = options?.direction;
  if (def.needsDirection && !defaultDir) {
    const facingAtCast = previewAtCast?.playerFacing ?? nextState.player.facing;
    defaultDir =
      def.defId === 'dash_step' || def.defId === 'luminous_step'
        ? facingAtCast
        : facingAtCast === 1
          ? -1
          : 1;
  }

  let defaultTargetTile: number | undefined = options?.targetTile;
  if (def.remoteStrike && defaultTargetTile === undefined) {
    const strikeBeat = compressed ? beatIndex : beatIndex + 1;
    defaultTargetTile = previews[strikeBeat]?.bossPosAfter ?? nextState.boss.pos;
  } else if (def.placesCross && defaultTargetTile === undefined) {
    const resolveBeat = effectiveBeats === 2 ? Math.min(timelineLen - 1, beatIndex + 1) : beatIndex;
    const pPos = previews[resolveBeat]?.playerPosAfter ?? nextState.player.pos;
    const bPos = previews[resolveBeat]?.bossPosAfter ?? nextState.boss.pos;
    const pFacing = computeFacing(pPos, bPos, nextState.player.facing);
    if (def.crossPlaceMode === 'self_or_adjacent') {
      defaultTargetTile = clampTile(pPos, bounds);
    } else {
      const legal = getLegalCrossTiles(
        pPos,
        pFacing,
        'ahead_empty',
        def.crossMinDist ?? 1,
        def.crossMaxDist ?? 4,
        bounds,
        def.placesCross === 'giant' ? null : bPos
      );
      if (def.placesCross === 'giant' && legal.includes(bPos)) {
        defaultTargetTile = bPos;
      } else {
        defaultTargetTile = legal.reduce(
          (best, t) => (Math.abs(t - bPos) < Math.abs(best - bPos) ? t : best),
          legal[0] ?? clampTile(pPos + pFacing, bounds)
        );
      }
    }
  } else if (def.blinkToCross && defaultTargetTile === undefined) {
    const pPos = previewAtCast?.playerPosBefore ?? nextState.player.pos;
    const allCrossTiles = (nextState.crosses ?? []).map((c) => c.tile);
    // Also consider crosses scheduled earlier in the same timeline
    for (let i = 0; i < beatIndex; i++) {
      const s = nextState.timeline[i];
      if (s?.defId && CARD_DEFINITIONS[s.defId].placesCross && s.targetTile !== undefined) {
        allCrossTiles.push(s.targetTile);
      }
    }
    const diffCross = allCrossTiles.find((t) => t !== pPos);
    defaultTargetTile = diffCross ?? allCrossTiles[0] ?? pPos;
  } else if (def.divineRetribution && defaultTargetTile === undefined) {
    const pPos = previewAtCast?.playerPosAfter ?? nextState.player.pos;
    const bPos = previewAtCast?.bossPosAfter ?? nextState.boss.pos;
    const pFacing = computeFacing(pPos, bPos, nextState.player.facing);
    const rangeTiles = getRangeTiles(pPos, pFacing, 1, 5, bounds);
    const allCrossTiles = (nextState.crosses ?? []).map((c) => c.tile);
    for (let i = 0; i < beatIndex; i++) {
      const s = nextState.timeline[i];
      if (s?.defId && CARD_DEFINITIONS[s.defId].placesCross && s.targetTile !== undefined) {
        allCrossTiles.push(s.targetTile);
      }
    }
    const inRangeCrosses = allCrossTiles.filter((t) => rangeTiles.includes(t));
    const pool = inRangeCrosses.length > 0 ? inRangeCrosses : allCrossTiles;
    defaultTargetTile =
      pool.length > 0
        ? pool.reduce((best, t) => (Math.abs(t - bPos) < Math.abs(best - bPos) ? t : best), pool[0])
        : bPos;
  } else if (def.placesTrap && defaultTargetTile === undefined) {
    const pPos = previewAtCast?.playerPosAfter ?? nextState.player.pos;
    const bPos = previewAtCast?.bossPosAfter ?? nextState.boss.pos;
    const pFacing = computeFacing(pPos, bPos, nextState.player.facing);
    const legal = getLegalTrapTiles(pPos, pFacing, def.trapMinDist ?? 0, def.trapMaxDist ?? 4, bounds);
    if (
      def.placesTrap === 'frost_sigil' ||
      def.placesTrap === 'sky_thunder_sigil' ||
      def.placesTrap === 'gale_vortex_sigil'
    ) {
      const delay = def.placesTrap === 'gale_vortex_sigil' ? 1 : 2;
      const futureBeat = Math.min(timelineLen - 1, beatIndex + delay);
      const futureBoss = previews[futureBeat]?.bossPosAfter ?? bPos;
      defaultTargetTile = legal.reduce(
        (best, t) => (Math.abs(t - futureBoss) < Math.abs(best - futureBoss) ? t : best),
        legal[0] ?? clampTile(pPos + pFacing, bounds)
      );
    } else if (def.placesTrap === 'bulwark_stone_sigil') {
      // Default 1 tile in front of enemy (between player & enemy) if legal
      const between = clampTile(bPos - pFacing, bounds);
      defaultTargetTile = legal.includes(between)
        ? between
        : legal.includes(clampTile(pPos + pFacing, bounds))
          ? clampTile(pPos + pFacing, bounds)
          : (legal[0] ?? clampTile(pPos + pFacing, bounds));
    } else {
      const preferred = clampTile(pPos + pFacing, bounds);
      defaultTargetTile = legal.includes(preferred) ? preferred : (legal[0] ?? pPos);
    }
  }

  const defaultBackstep = def.optionalBackstep ? (options?.backstepOnHit ?? true) : undefined;
  const defaultStepChoice = def.optionalStepDir ? (options?.stepChoice ?? -1) : undefined;

  const instanceMeta = {
    upgraded: card.upgraded || undefined,
    selfDamageOnPlay: card.selfDamageOnPlay,
    bonusDamage: card.bonusDamage,
    frenzied: card.frenzied,
    mirrorCursed: card.mirrorCursed,
    forgedMeta: card.forgedMeta,
  };

  const nextTimeline = [...nextState.timeline];
  if (effectiveBeats === 1) {
    nextTimeline[beatIndex] = {
      kind: 'card',
      cardInstanceId,
      defId: card.defId,
      ...instanceMeta,
      part: compressed ? 2 : 1,
      totalBeats: 1,
      startBeat: beatIndex,
      direction: defaultDir,
      targetTile: defaultTargetTile,
      backstepOnHit: defaultBackstep,
      stepChoice: defaultStepChoice,
      quickcastCompressed: compressed || undefined,
    };
  } else {
    nextTimeline[beatIndex] = {
      kind: 'card',
      cardInstanceId,
      defId: card.defId,
      ...instanceMeta,
      part: 1,
      totalBeats: 2,
      startBeat: beatIndex,
      targetTile: defaultTargetTile,
    };
    nextTimeline[beatIndex + 1] = {
      kind: 'card',
      cardInstanceId,
      defId: card.defId,
      ...instanceMeta,
      part: 2,
      totalBeats: 2,
      startBeat: beatIndex,
      targetTile: defaultTargetTile,
    };
  }

  return { ...nextState, timeline: sanitizeQuickcastSlots(nextTimeline) };
}

export function placeSidestepOnTimeline(
  state: BattleState,
  cardInstanceId: string,
  beatIndex: number,
  direction: Direction
): BattleState {
  if (state.status !== 'planning') return state;
  if (beatIndex < 0 || beatIndex >= state.timeline.length) return state;
  const card = state.hand.find((c) => c.instanceId === cardInstanceId);
  if (!card) return state;

  let nextState = state;
  const alreadyIdx = nextState.timeline.findIndex((s) => s?.cardInstanceId === cardInstanceId);
  if (alreadyIdx !== -1) {
    nextState = removeTimelineSlot(nextState, alreadyIdx);
  }
  if (nextState.timeline[beatIndex]) {
    nextState = removeTimelineSlot(nextState, beatIndex);
  }

  const nextTimeline = [...nextState.timeline];
  nextTimeline[beatIndex] = {
    kind: 'sidestep',
    cardInstanceId,
    defId: card.defId,
    part: 1,
    totalBeats: 1,
    startBeat: beatIndex,
    direction,
  };

  return { ...nextState, timeline: sanitizeQuickcastSlots(nextTimeline) };
}

export function placeFlaskOnTimeline(state: BattleState, beatIndex: number): BattleState {
  if (state.status !== 'planning') return state;
  const relicMods = aggregateRelicEffects(state.activeRelics ?? []);
  const flaskBeats: 1 | 2 = relicMods.instantFlaskBeat ? 1 : 2;
  if (beatIndex < 0 || beatIndex + flaskBeats > state.timeline.length) return state;
  const remaining = state.player.flaskCharges - getScheduledFlaskCount(state);
  if (remaining <= 0) return state;

  let nextState = state;
  for (let i = beatIndex; i < beatIndex + flaskBeats; i++) {
    if (nextState.timeline[i]) {
      nextState = removeTimelineSlot(nextState, i);
    }
  }

  const nextTimeline = [...nextState.timeline];
  if (flaskBeats === 1) {
    nextTimeline[beatIndex] = {
      kind: 'flask',
      part: 2,
      totalBeats: 1,
      startBeat: beatIndex,
    };
  } else {
    nextTimeline[beatIndex] = {
      kind: 'flask',
      part: 1,
      totalBeats: 2,
      startBeat: beatIndex,
    };
    nextTimeline[beatIndex + 1] = {
      kind: 'flask',
      part: 2,
      totalBeats: 2,
      startBeat: beatIndex,
    };
  }

  return { ...nextState, timeline: sanitizeQuickcastSlots(nextTimeline) };
}

export function updateSlotOption(
  state: BattleState,
  beatIndex: number,
  patch: {
    direction?: Direction;
    targetTile?: number;
    backstepOnHit?: boolean;
    stepChoice?: -1 | 0 | 1;
  }
): BattleState {
  const slot = state.timeline[beatIndex];
  if (!slot) return state;
  const len = state.timeline.length;

  const bounds = getTerrainBounds(state.terrain);
  let nextTargetTile =
    patch.targetTile !== undefined ? clampTile(patch.targetTile, bounds) : undefined;
  if (nextTargetTile !== undefined && slot.defId) {
    const def = CARD_DEFINITIONS[slot.defId];
    if (def.placesTrap) {
      const previews = simulateAllGhostPreviews(state);
      const pPos = previews[beatIndex]?.playerPosBefore ?? state.player.pos;
      const bPos = previews[beatIndex]?.bossPosBefore ?? state.boss.pos;
      const facing = computeFacing(pPos, bPos, state.player.facing);
      const legal = getLegalTrapTiles(
        pPos,
        facing,
        def.trapMinDist ?? 0,
        def.trapMaxDist ?? 4,
        bounds
      );
      if (legal.length > 0 && !legal.includes(nextTargetTile)) {
        nextTargetTile = legal.reduce(
          (best, t) => (Math.abs(t - nextTargetTile!) < Math.abs(best - nextTargetTile!) ? t : best),
          legal[0]
        );
      }
    } else if (def.placesCross) {
      const previews = simulateAllGhostPreviews(state);
      const resolveBeat =
        slot.totalBeats === 2 ? Math.min(len - 1, slot.startBeat + 1) : slot.startBeat;
      const pPos = previews[resolveBeat]?.playerPosAfter ?? state.player.pos;
      const bPos = previews[resolveBeat]?.bossPosAfter ?? state.boss.pos;
      const facing = computeFacing(pPos, bPos, state.player.facing);
      const legal = getLegalCrossTiles(
        pPos,
        facing,
        def.crossPlaceMode ?? 'self_or_adjacent',
        def.crossMinDist ?? 1,
        def.crossMaxDist ?? 4,
        bounds,
        def.placesCross === 'giant' ? null : bPos
      );
      if (legal.length > 0 && !legal.includes(nextTargetTile)) {
        nextTargetTile = legal.reduce(
          (best, t) => (Math.abs(t - nextTargetTile!) < Math.abs(best - nextTargetTile!) ? t : best),
          legal[0]
        );
      }
    }
  }

  const nextTimeline = [...state.timeline];
  const start = slot.startBeat;
  for (let i = start; i < start + slot.totalBeats && i < len; i++) {
    const cur = nextTimeline[i];
    if (cur) {
      nextTimeline[i] = {
        ...cur,
        ...(patch.direction !== undefined ? { direction: patch.direction } : {}),
        ...(nextTargetTile !== undefined ? { targetTile: nextTargetTile } : {}),
        ...(patch.backstepOnHit !== undefined ? { backstepOnHit: patch.backstepOnHit } : {}),
        ...(patch.stepChoice !== undefined ? { stepChoice: patch.stepChoice } : {}),
      };
    }
  }
  return { ...state, timeline: nextTimeline };
}

