import {
  ARENA_MAX_TILE,
  ARENA_MIN_TILE,
  CARD_DEFINITIONS,
} from '../data/cards';
import { aggregateRelicEffects } from '../data/relics';
import {
  applyWindToKnockbackDistance,
  applyWindToMoveDistance,
  computeWindForTurn,
  getActiveIceTileSet,
  getTerrainBounds,
} from '../data/terrains';
import type {
  BattleState,
  Direction,
  ElementType,
  GhostBeatPreview,
} from '../types';
import { resolveTurn } from './combat';
import {
  clampTile,
  computeFacing,
  getBossActionAtBeat,
  getEffectiveDefForSlot,
  getFrostSigilBlastTiles,
  getLegalTrapTiles,
  getRangeTiles,
  getThunderTiles,
  getWhirlwindTiles,
  resolveKnockback,
  resolveLinearMove,
  slotHasMagicTag,
  slotHasSwordTag,
  slotPreservesCombo,
} from './helpers';
import {
  executeSimultaneousMovement,
  getMovementForBossAction,
  getMovementForPlayerSlot,
} from './movement';

/**
 * Predict ghost preview for all 4 beats during Planning phase.
 */
export function simulateAllGhostPreviews(state: BattleState): GhostBeatPreview[] {
  const previews: GhostBeatPreview[] = [];
  const relicMods = aggregateRelicEffects(state.activeRelics ?? []);
  const bounds = getTerrainBounds(state.terrain);
  const iceTiles = getActiveIceTileSet(state.terrain, state.boss.phase);
  const activeWind =
    state.activeWind !== undefined
      ? state.activeWind
      : computeWindForTurn(state.terrain?.windSchedule, state.turn, state.boss.phase);
  let pPos = state.player.pos;
  let bPos = state.boss.pos;
  let cPos: number | null = state.companion?.alive ? state.companion.pos : null;
  let pFacing = state.player.facing;
  let bFacing = state.boss.facing;
  let bossLockedFacing: Direction | null = null;
  let enchants: ElementType[] = [...state.player.enchants];
  let resonanceActive = Boolean(state.elementalResonanceActive);
  let prevWasSword = false;
  let prevWasMagic = false;
  const previewCrossTiles = new Set<number>((state.crosses ?? []).map((c) => c.tile));
  const isSaintessNow = (state.player.transformedTurnsRemaining ?? 0) > 0;

  // Track previewed enemy hazard tiles across beats for accurate telegraphs
  let arrowMarks: number[] = (state.enemyHazards ?? [])
    .filter((h) => h.kind === 'arrow_mark')
    .map((h) => h.tile);
  let featherTiles: number[] = (state.enemyHazards ?? [])
    .filter((h) => h.kind === 'golden_feather')
    .map((h) => h.tile);
  let boneCageTiles: number[] = (state.enemyHazards ?? [])
    .filter((h) => h.kind === 'bone_cage')
    .map((h) => h.tile);
  let acidTiles: number[] = (state.enemyHazards ?? [])
    .filter((h) => h.kind === 'acid_puddle')
    .map((h) => h.tile);
  let voidRiftTiles: number[] = [];
  const pushVoidRift = (tile: number) => {
    voidRiftTiles = voidRiftTiles.filter((t) => t !== tile);
    voidRiftTiles.push(tile);
    while (voidRiftTiles.length > 3) {
      voidRiftTiles.shift();
    }
  };
  for (const h of state.enemyHazards ?? []) {
    if (h.kind === 'void_rift') pushVoidRift(h.tile);
  }
  let pendingEchoes: Array<{ tile: number; countdown: number }> = (state.enemyHazards ?? [])
    .filter((h) => h.kind === 'valhalla_echo' && h.countdown > 0)
    .map((h) => ({ tile: h.tile, countdown: h.countdown }));
  let pendingPillars: Array<{ tile: number; countdown: number }> = (state.enemyHazards ?? [])
    .filter((h) => h.kind === 'valhalla_pillar' && h.countdown > 0)
    .map((h) => ({ tile: h.tile, countdown: h.countdown }));

  const grantPreviewEnchant = (els: ElementType[]) => {
    if (resonanceActive) {
      for (const el of els) {
        if (!enchants.includes(el)) enchants.push(el);
      }
    } else {
      enchants = [...els];
    }
  };

  for (let beat = 0; beat < state.timeline.length; beat++) {
    const pSlot = state.timeline[beat];
    const bAct = getBossActionAtBeat(state.boss, beat);

    // Tick pre-existing countdown hazards (Valhalla Echo & Valhalla Pillar) scheduled to detonate this beat
    const echoDangerSet = new Set<number>();
    const nextPendingEchoes: Array<{ tile: number; countdown: number }> = [];
    for (const ec of pendingEchoes) {
      const nextCd = ec.countdown - 1;
      if (nextCd <= 0) {
        echoDangerSet.add(ec.tile);
      } else {
        nextPendingEchoes.push({ tile: ec.tile, countdown: nextCd });
      }
    }
    pendingEchoes = nextPendingEchoes;

    const pillarDangerSet = new Set<number>();
    const nextPendingPillars: Array<{ tile: number; countdown: number }> = [];
    for (const pl of pendingPillars) {
      const nextCd = pl.countdown - 1;
      if (nextCd <= 0) {
        pillarDangerSet.add(pl.tile);
      } else {
        nextPendingPillars.push({ tile: pl.tile, countdown: nextCd });
      }
    }
    pendingPillars = nextPendingPillars;

    const echoDangerTiles = Array.from(echoDangerSet).sort((a, b) => a - b);
    const pillarDangerTiles = Array.from(pillarDangerSet).sort((a, b) => a - b);

    const playerPosBefore = pPos;
    const bossPosBefore = bPos;

    if (bAct.isWindup) {
      bossLockedFacing = computeFacing(bPos, pPos, bFacing);
      bFacing = bossLockedFacing;
    }
    const isLockedChargedStrike =
      bossLockedFacing !== null && bAct.part === 2 && bAct.totalBeats === 2;

    const pMove = getMovementForPlayerSlot(pSlot, pPos, bPos, relicMods.magnetSidestep, activeWind);
    const bMove = getMovementForBossAction(
      bAct,
      bPos,
      pPos,
      isLockedChargedStrike ? bossLockedFacing : null,
      activeWind
    );

    const moved = executeSimultaneousMovement(
      pPos,
      bPos,
      pMove,
      bMove,
      undefined,
      previewCrossTiles.size > 0 ? previewCrossTiles : undefined,
      bounds,
      iceTiles
    );
    pPos = moved.nextPlayerPos;
    bPos = moved.nextBossPos;

    // If player moved onto an armed void_rift, consume it in preview as well
    if (pPos !== playerPosBefore && voidRiftTiles.includes(pPos)) {
      voidRiftTiles = voidRiftTiles.filter((t) => t !== pPos);
    }

    if (bAct.swapWithPlayer) {
      const tmp = pPos;
      pPos = bPos;
      bPos = tmp;
      const towardPlayer: Direction = bPos < pPos ? 1 : -1;
      let riftTile =
        Math.abs(pPos - bPos) >= 2
          ? clampTile(bPos + towardPlayer, bounds)
          : clampTile(bPos - towardPlayer, bounds);
      if (riftTile === bPos) {
        riftTile = clampTile(pPos + towardPlayer, bounds);
      }
      if (riftTile === bPos) {
        riftTile = pPos;
      }
      pushVoidRift(riftTile);
    }

    if (bAct.placesEnemyHazard === 'golden_feather' && bAct.hazardMode === 'self_origin') {
      featherTiles.push(bossPosBefore);
    }

    // Companion wolf preview movement
    let companionDangerTiles: number[] = [];
    if (cPos !== null) {
      if (bAct.companionAction === 'flank_leap') {
        const alphaSide = bPos >= pPos ? 1 : -1;
        let nextC = clampTile(pPos - alphaSide, bounds);
        if (nextC === pPos || nextC === bPos) nextC = clampTile(pPos - alphaSide * 2, bounds);
        if (nextC !== pPos && nextC !== bPos) cPos = nextC;
      } else if (bAct.companionAction === 'pincer_bite') {
        const stepDir = computeFacing(cPos, pPos, 1);
        if (Math.abs(cPos - pPos) > 1) {
          const cand = clampTile(cPos + stepDir, bounds);
          if (cand !== pPos && cand !== bPos) cPos = cand;
        }
        const cFace = computeFacing(cPos, pPos, 1);
        companionDangerTiles = getRangeTiles(cPos, cFace, 1, 1, bounds);
      }
    }

    if (
      relicMods.duelistChainMaxDistance !== null &&
      Math.abs(bPos - pPos) > relicMods.duelistChainMaxDistance
    ) {
      const sign = bPos > pPos ? 1 : -1;
      bPos = clampTile(pPos + sign * relicMods.duelistChainMaxDistance, bounds);
    }

    pFacing = computeFacing(pPos, bPos, pFacing);
    if (bAct.isWindup || isLockedChargedStrike) {
      bFacing = bossLockedFacing!;
    } else {
      bFacing = computeFacing(bPos, pPos, bFacing);
    }

    // Track non-attack hazard markers
    if (bAct.marksSkyVolley) {
      arrowMarks = [pPos - 1, pPos, pPos + 1].filter(
        (t) => t >= bounds.minTile && t <= bounds.maxTile
      );
    }
    if (bAct.placesEnemyHazard === 'bone_cage') {
      boneCageTiles.push(pPos);
    }
    if (bAct.placesEnemyHazard === 'golden_feather' && bAct.hazardMode === 'player_tile') {
      const featherTarget =
        Math.abs(pPos - bPos) > 3
          ? clampTile(bPos + computeFacing(bPos, pPos, bFacing) * 3, bounds)
          : pPos;
      featherTiles.push(featherTarget);
    }
    if (bAct.placesEnemyHazard === 'valhalla_pillar' && bAct.hazardMode === 'valhalla_pair') {
      const tileA = clampTile(pPos, bounds);
      const midRaw = Math.round((pPos + bPos) / 2);
      const midCandidate = clampTile(
        midRaw === tileA ? bPos + (bPos > pPos ? -1 : 1) : midRaw,
        bounds
      );
      const candidates = [tileA, midCandidate];
      if (state.boss.phase === 2) {
        const awayDir = pPos < bPos ? -1 : 1;
        const flankA = clampTile(pPos + awayDir, bounds);
        const flankB = clampTile(pPos - awayDir, bounds);
        const thirdTile = !candidates.includes(flankA)
          ? flankA
          : !candidates.includes(flankB)
            ? flankB
            : clampTile(bPos + awayDir, bounds);
        candidates.push(thirdTile);
      }
      for (const pt of Array.from(new Set(candidates))) {
        pendingPillars.push({ tile: pt, countdown: 2 });
      }
    }

    let directBossTiles: number[] = [];
    if (bAct.executesSkyVolley) {
      directBossTiles =
        arrowMarks.length > 0
          ? Array.from(new Set(arrowMarks)).sort((a, b) => a - b)
          : [pPos - 1, pPos, pPos + 1].filter((t) => t >= bounds.minTile && t <= bounds.maxTile);
      arrowMarks = [];
    } else if (bAct.detonatesHazards === 'golden_feather') {
      const set = new Set<number>();
      for (const ft of featherTiles) {
        const step = ft < bPos ? 1 : -1;
        for (let t = ft; t !== bPos; t += step) set.add(t);
      }
      directBossTiles =
        set.size > 0
          ? Array.from(set).sort((a, b) => a - b)
          : getRangeTiles(bPos, bFacing, 1, 3, bounds);
      featherTiles = [];
    } else if (bAct.detonatesHazards === 'bone_cage') {
      const set = new Set<number>();
      for (const bt of boneCageTiles) {
        for (const t of getFrostSigilBlastTiles(bt, bounds)) set.add(t);
      }
      directBossTiles =
        set.size > 0
          ? Array.from(set).sort((a, b) => a - b)
          : getRangeTiles(bPos, bFacing, 1, 2, bounds);
      boneCageTiles = [];
    } else if (bAct.detonatesHazards === 'acid_puddle') {
      const set = new Set<number>();
      for (const at of acidTiles) {
        for (const t of getFrostSigilBlastTiles(at, bounds)) set.add(t);
      }
      directBossTiles =
        set.size > 0
          ? Array.from(set).sort((a, b) => a - b)
          : getRangeTiles(bPos, bFacing, 1, 2, bounds);
      acidTiles = [];
    } else if (bAct.isWhirlwind) {
      directBossTiles = getWhirlwindTiles(bPos, bAct.minRange ?? 1, bAct.maxRange ?? 2, bounds);
    } else if (bAct.chargeRushDistance) {
      directBossTiles = moved.bossChargeCrushedTiles;
    } else if (bAct.isAttack && bAct.minRange !== undefined && bAct.maxRange !== undefined) {
      directBossTiles = getRangeTiles(bPos, bFacing, bAct.minRange, bAct.maxRange, bounds);
    }

    if (bAct.placesEnemyHazard === 'acid_puddle') {
      if (bAct.hazardMode === 'player_flanks') {
        if (pPos - 1 >= bounds.minTile) acidTiles.push(pPos - 1);
        if (pPos + 1 <= bounds.maxTile) acidTiles.push(pPos + 1);
      } else {
        acidTiles.push(pPos);
      }
    }
    if (bAct.placesEnemyHazard === 'golden_feather' && bAct.hazardMode === 'self_tile') {
      featherTiles.push(bPos);
    }
    if (bAct.placesEnemyHazard === 'void_rift' && bAct.hazardMode === 'void_pair') {
      const towardPlayer: Direction = bPos < pPos ? 1 : -1;
      const t1 = clampTile(pPos, bounds);
      let t2 = clampTile(bPos + towardPlayer, bounds);
      if (t2 === t1 || t2 === bPos) {
        t2 = clampTile(bPos - towardPlayer, bounds);
      }
      for (const rt of Array.from(new Set([t1, t2])).filter((t) => t !== bPos)) {
        pushVoidRift(rt);
      }
    }

    // Abyss Rift Blast resonates & collapses all armed void rifts
    let detonatedRiftTiles: number[] = [];
    if (bAct.id === 'abyss_rift_blast' && voidRiftTiles.length > 0) {
      detonatedRiftTiles = [...voidRiftTiles];
      voidRiftTiles = [];
    }

    // Schedule next-beat Valhalla Echo slashes from direct boss strike tiles
    if (bAct.spawnsEchoSlash && directBossTiles.length > 0) {
      for (const et of directBossTiles) {
        pendingEchoes.push({ tile: et, countdown: 1 });
      }
    }

    const extraHazardDanger = [
      ...echoDangerTiles,
      ...pillarDangerTiles,
      ...detonatedRiftTiles,
    ];
    const bossDangerTiles =
      extraHazardDanger.length === 0
        ? directBossTiles
        : Array.from(new Set([...directBossTiles, ...extraHazardDanger])).sort((a, b) => a - b);

    let playerAttackTiles: number[] = [];
    let playerInvulnerable = false;
    let playerParrying = false;
    let playerGuarding = false;
    let trapTargetTile: number | null = null;

    if (pSlot?.kind === 'card' && pSlot.defId) {
      const def = getEffectiveDefForSlot(pSlot, state.sacredRelic);
      if (def.iFrames || def.allDamageImmune) playerInvulnerable = true;
      if (def.parry) playerParrying = true;
      if (def.knockbackImmune || def.stonewallCounter || def.ironwallShieldCrush) playerGuarding = true;
      if (def.comboFromMagicBonusAndIFrames && prevWasMagic) {
        playerInvulnerable = true;
      }
      if (def.activatesElementalResonance && (pSlot.part === 2 || pSlot.quickcastCompressed)) {
        resonanceActive = true;
      }

      const isActiveAttackBeat =
        (def.remoteStrike && pSlot.part === 2) ||
        def.allBoardAttack ||
        (def.twoBeatDualStrike && (pSlot.part === 1 || pSlot.part === 2)) ||
        (!def.remoteStrike &&
          !def.twoBeatDualStrike &&
          !def.placesCross &&
          !def.divineRetribution &&
          def.damage !== undefined &&
          (def.beats === 1 || pSlot.part === 2));

      if (def.placesCross) {
        const isResolvingBeat = def.beats === 1 || pSlot.part === 2;
        if (isResolvingBeat) {
          const targetT = clampTile(pSlot.targetTile ?? pPos, bounds);
          trapTargetTile = targetT;
          previewCrossTiles.add(targetT);
          if (def.placesCross === 'giant') {
            playerAttackTiles = [targetT];
          }
        }
      } else if (def.divineRetribution) {
        const targetT = clampTile(pSlot.targetTile ?? bPos, bounds);
        trapTargetTile = targetT;
        playerAttackTiles = [targetT - 1, targetT, targetT + 1].filter(
          (t) => t >= bounds.minTile && t <= bounds.maxTile
        );
      } else if (def.carryCrossExecution && pSlot.part === 2) {
        const extraSaintess = isSaintessNow ? 1 : 0;
        playerAttackTiles = getRangeTiles(pPos, pFacing, 1, 3 + extraSaintess, bounds);
      } else if (def.placesTrap) {
        trapTargetTile = clampTile(pSlot.targetTile ?? clampTile(pPos + pFacing, bounds), bounds);
        if (def.element) grantPreviewEnchant([def.element]);
      } else if (def.allBoardAttack) {
        playerAttackTiles = [];
        for (let t = bounds.minTile; t <= bounds.maxTile; t++) playerAttackTiles.push(t);
        if (def.element) grantPreviewEnchant([def.element]);
      } else if (def.remoteStrike && pSlot.part === 2) {
        playerAttackTiles = getThunderTiles(pSlot.targetTile ?? bPos, bounds);
        if (def.element) grantPreviewEnchant([def.element]);
      } else if (isActiveAttackBeat) {
        const isSword = slotHasSwordTag(pSlot);
        const isMagic = slotHasMagicTag(pSlot);
        const minR = def.twoBeatDualStrike
          ? pSlot.part === 1
            ? (def.beat1MinRange ?? 1)
            : (def.beat2MinRange ?? 1)
          : (def.minRange ?? 1);
        const maxR = def.twoBeatDualStrike
          ? pSlot.part === 1
            ? (def.beat1MaxRange ?? 2)
            : (def.beat2MaxRange ?? 2)
          : (def.maxRange ?? 2);
        const mult = def.doubleEnchantEffect ? 2 : 1;
        const extraRange =
          (isSword && enchants.includes('wind') ? 1 * mult : 0) + (isSaintessNow ? 1 : 0);
        playerAttackTiles = getRangeTiles(pPos, pFacing, minR, maxR + extraRange, bounds);

        const consumeEnchants =
          isSword &&
          enchants.length > 0 &&
          !resonanceActive &&
          !(def.twoBeatDualStrike && !def.dualBeatSwordMagic && pSlot.part === 1);
        if (consumeEnchants) {
          enchants = [];
        }
        if (isMagic) {
          if (def.dualElements) grantPreviewEnchant(def.dualElements);
          else if (def.element) grantPreviewEnchant([def.element]);
        }

        if (def.optionalBackstep && pSlot.backstepOnHit && playerAttackTiles.includes(bPos)) {
          const awayDir = (pFacing === 1 ? -1 : 1) as Direction;
          pPos = resolveLinearMove(
            pPos,
            awayDir,
            applyWindToMoveDistance(1, awayDir, activeWind),
            bPos,
            bounds,
            iceTiles
          ).endPos;
        }
        if (def.comboFromSwordBackstepDraw && prevWasSword) {
          const awayDir = (pFacing === 1 ? -1 : 1) as Direction;
          pPos = resolveLinearMove(
            pPos,
            awayDir,
            applyWindToMoveDistance(2, awayDir, activeWind),
            bPos,
            bounds,
            iceTiles
          ).endPos;
        }
        if (def.comboFromMagicBackstepDraw && prevWasMagic) {
          const awayDir = (pFacing === 1 ? -1 : 1) as Direction;
          pPos = resolveLinearMove(
            pPos,
            awayDir,
            applyWindToMoveDistance(1, awayDir, activeWind),
            bPos,
            bounds,
            iceTiles
          ).endPos;
        }
        if (def.comboFromSwordDoubleDamageAndStep && prevWasSword && pSlot.stepChoice) {
          const moveDir = (pSlot.stepChoice === 1 ? pFacing : pFacing === 1 ? -1 : 1) as Direction;
          pPos = resolveLinearMove(
            pPos,
            moveDir,
            applyWindToMoveDistance(1, moveDir, activeWind),
            bPos,
            bounds,
            iceTiles
          ).endPos;
        }
      }
    }

    // Simulate enemy pull / knockback displacement on player if hit without immunity/parry/guard
    const playerHitByBossPreview =
      bAct.isAttack &&
      directBossTiles.includes(pPos) &&
      !playerInvulnerable &&
      !(playerParrying && bAct.isMelee);
    if (playerHitByBossPreview && !playerGuarding) {
      if (bAct.pullPlayer && bAct.pullPlayer > 0) {
        const pullDir = computeFacing(pPos, bPos, bFacing === 1 ? -1 : 1);
        const pullDist = applyWindToKnockbackDistance(bAct.pullPlayer, pullDir, activeWind);
        if (pullDist > 0) {
          pPos = resolveKnockback(pPos, pullDir, pullDist, bPos, undefined, undefined, bounds, iceTiles).endPos;
        }
      }
      if (bAct.knockback && bAct.knockback > 0) {
        const kbDir = computeFacing(bPos, pPos, bFacing);
        const kbDist = applyWindToKnockbackDistance(bAct.knockback, kbDir, activeWind);
        if (kbDist > 0) {
          pPos = resolveKnockback(pPos, kbDir, kbDist, bPos, undefined, undefined, bounds, iceTiles).endPos;
        }
      }
    }

    previews.push({
      beatIndex: beat,
      playerPosBefore,
      playerPosAfter: pPos,
      playerFacing: pFacing,
      bossPosBefore,
      bossPosAfter: bPos,
      bossFacing: bFacing,
      bossDangerTiles,
      echoDangerTiles,
      pillarDangerTiles,
      voidRiftTiles: [...voidRiftTiles],
      playerAttackTiles,
      playerEnchantsAfter: [...enchants],
      playerInvulnerable,
      playerParrying,
      playerGuarding,
      bossAction: bAct,
      playerAction: pSlot,
      trapTargetTile,
      bossAirborne: Boolean(bAct.airborneUntargetable),
      companionPosAfter: cPos,
      companionDangerTiles,
    });

    if (!bAct.isWindup) {
      bossLockedFacing = null;
      bFacing = computeFacing(bPos, pPos, bFacing);
    }

    if (!slotPreservesCombo(pSlot)) {
      prevWasSword = slotHasSwordTag(pSlot);
      prevWasMagic = slotHasMagicTag(pSlot);
    }
  }

  return previews;
}


export interface BeatForecast {
  beatIndex: number;
  playerPosBefore: number;
  playerPosAfter: number;
  bossPosBefore: number;
  bossPosAfter: number;
  dmgToBoss: number;
  poiseToBoss: number;
  dmgToPlayer: number;
  poiseToPlayer: number;
  healPlayer: number;
  bossStaggersHere: boolean;
  playerStaggersHere: boolean;
  parriedHere: boolean;
  dodgedHere: boolean;
  bossCancelled: boolean;
  playerCancelled: boolean;
  bossDiesHere: boolean;
  playerDiesHere: boolean;
}

export interface TurnForecast {
  playerStartHp: number;
  playerEndHp: number;
  playerNetHpDelta: number; // positive = net heal, negative = net damage
  playerTotalDmgTaken: number;
  playerTotalHealed: number;
  playerEndPoise: number;
  playerStaggeredAtBeat: number | null; // 0..3
  playerEndPos: number;
  playerWillDie: boolean;

  bossStartHp: number;
  bossEndHp: number;
  bossTotalDmgDealt: number; // total HP carved off boss this turn (including burn/traps/wall/curse)
  bossEndPoise: number;
  bossStaggeredAtBeat: number | null; // 0..3
  bossEndPos: number;
  bossWillDie: boolean;
  bossWillEnterPhase2: boolean;

  perBeat: BeatForecast[];
}

export function computeTurnForecast(state: BattleState): TurnForecast {
  const { turnRecord } = resolveTurn(state);
  const perBeat: BeatForecast[] = [];

  let playerTotalDmgTaken = 0;
  let playerTotalHealed = 0;
  let bossStaggeredAtBeat: number | null = null;
  let playerStaggeredAtBeat: number | null = null;

  for (const beat of turnRecord.beats) {
    const dmgToBoss = Math.max(0, beat.before.boss.hp - beat.after.boss.hp);
    const rawHpDiffPlayer = beat.after.player.hp - beat.before.player.hp;
    const healPlayer = beat.events
      .filter((e) => e.kind === 'heal' && e.actor === 'player')
      .reduce((acc, e) => acc + (e.amount ?? 0), 0);
    const dmgToPlayer = Math.max(0, healPlayer - rawHpDiffPlayer);
    const poiseToBoss = Math.max(0, beat.before.boss.poise - beat.after.boss.poise);
    const poiseToPlayer = Math.max(0, beat.before.player.poise - beat.after.player.poise);

    const bossStaggersHere = beat.events.some(
      (e) => e.kind === 'stagger' && e.target === 'boss'
    );
    const playerStaggersHere = beat.events.some(
      (e) => e.kind === 'stagger' && e.target === 'player'
    );
    const parriedHere = beat.events.some((e) => e.kind === 'parry');
    const dodgedHere = beat.events.some((e) => e.kind === 'dodge');

    if (bossStaggersHere && bossStaggeredAtBeat === null) {
      bossStaggeredAtBeat = beat.beatIndex;
    }
    if (playerStaggersHere && playerStaggeredAtBeat === null) {
      playerStaggeredAtBeat = beat.beatIndex;
    }

    playerTotalDmgTaken += dmgToPlayer;
    playerTotalHealed += healPlayer;

    perBeat.push({
      beatIndex: beat.beatIndex,
      playerPosBefore: beat.before.player.pos,
      playerPosAfter: beat.after.player.pos,
      bossPosBefore: beat.before.boss.pos,
      bossPosAfter: beat.after.boss.pos,
      dmgToBoss,
      poiseToBoss,
      dmgToPlayer,
      poiseToPlayer,
      healPlayer,
      bossStaggersHere,
      playerStaggersHere,
      parriedHere,
      dodgedHere,
      bossCancelled: beat.bossCancelled,
      playerCancelled: beat.playerCancelled,
      bossDiesHere: beat.after.boss.hp <= 0,
      playerDiesHere: beat.after.player.hp <= 0,
    });
  }

  const playerEndHp = turnRecord.finalPlayer.hp;
  const bossEndHp = turnRecord.finalBoss.hp;

  return {
    playerStartHp: state.player.hp,
    playerEndHp,
    playerNetHpDelta: playerEndHp - state.player.hp,
    playerTotalDmgTaken,
    playerTotalHealed,
    playerEndPoise: turnRecord.finalPlayer.poise,
    playerStaggeredAtBeat,
    playerEndPos: turnRecord.finalPlayer.pos,
    playerWillDie: playerEndHp <= 0,

    bossStartHp: state.boss.hp,
    bossEndHp,
    bossTotalDmgDealt: Math.max(0, state.boss.hp - bossEndHp),
    bossEndPoise: turnRecord.finalBoss.poise,
    bossStaggeredAtBeat,
    bossEndPos: turnRecord.finalBoss.pos,
    bossWillDie: bossEndHp <= 0,
    bossWillEnterPhase2: turnRecord.phaseChangedTo2,

    perBeat,
  };
}

