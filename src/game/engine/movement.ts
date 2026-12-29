import {
  ARENA_MAX_TILE,
  ARENA_MIN_TILE,
  CARD_DEFINITIONS,
} from '../data/cards';
import { applyWindToMoveDistance } from '../data/terrains';
import type {
  ActiveWindState,
  ArenaBounds,
  BossBeatAction,
  Direction,
  PlayerSlotAction,
} from '../types';
import { clampTile, computeFacing, resolveLinearMove } from './helpers';

export function getMovementForPlayerSlot(
  slot: PlayerSlotAction | null,
  playerPos: number,
  bossPos: number,
  magnetSidestep?: { distance: number } | null,
  activeWind?: ActiveWindState | null
): {
  dir: Direction;
  dist: number;
  vaultBehind?: boolean;
  vaultMaxRange?: number;
  canPassThrough?: boolean;
  blinkToTile?: number;
} | null {
  if (!slot) return null;
  if (slot.kind === 'sidestep') {
    const dir = slot.direction ?? 1;
    if (magnetSidestep) {
      return {
        dir,
        dist: applyWindToMoveDistance(magnetSidestep.distance, dir, activeWind),
        canPassThrough: true,
      };
    }
    return { dir, dist: applyWindToMoveDistance(1, dir, activeWind) };
  }
  if (slot.kind === 'card' && slot.defId) {
    const def = CARD_DEFINITIONS[slot.defId];
    if (def.blinkToCross && slot.targetTile !== undefined) {
      return {
        dir: computeFacing(playerPos, slot.targetTile, 1),
        dist: 0,
        blinkToTile: slot.targetTile,
      };
    }
    if (def.vaultBehind) {
      return {
        dir: computeFacing(playerPos, bossPos, 1),
        dist: 0,
        vaultBehind: true,
        vaultMaxRange: def.vaultBehindMaxRange ?? 2,
      };
    }
    if (def.moveDistance) {
      // 2-beat charge-dash cards (e.g. poise_earthshatter, arcane_greatslash) only step/dash on part 2!
      if (def.beats === 2 && slot.part === 1) return null;
      if (def.towardTarget) {
        const dir = computeFacing(playerPos, bossPos, 1);
        return {
          dir,
          dist: applyWindToMoveDistance(def.moveDistance, dir, activeWind),
          canPassThrough: def.canPassThrough,
        };
      }
      const dir = slot.direction ?? -1;
      return {
        dir,
        dist: applyWindToMoveDistance(def.moveDistance, dir, activeWind),
        canPassThrough: def.canPassThrough,
      };
    }
  }
  return null;
}

export function getMovementForBossAction(
  action: BossBeatAction,
  bossPos: number,
  playerPos: number,
  lockedFacing?: Direction | null,
  activeWind?: ActiveWindState | null
): { dir: Direction; dist: number; isCharge: boolean; vaultOverWhenClose?: number } | null {
  if (action.chargeRushDistance) {
    const dir = lockedFacing ?? computeFacing(bossPos, playerPos, -1);
    return {
      dir,
      dist: applyWindToMoveDistance(action.chargeRushDistance, dir, activeWind),
      isCharge: true,
    };
  }
  if (action.vaultOverWhenClose) {
    const toward = computeFacing(bossPos, playerPos, -1);
    const awayDir = (toward === 1 ? -1 : 1) as Direction;
    return {
      dir: awayDir,
      dist: applyWindToMoveDistance(action.moveAway ?? 2, awayDir, activeWind),
      isCharge: false,
      vaultOverWhenClose: action.vaultOverWhenClose,
    };
  }
  if (action.moveToward) {
    const dir = computeFacing(bossPos, playerPos, -1);
    return {
      dir,
      dist: applyWindToMoveDistance(action.moveToward, dir, activeWind),
      isCharge: false,
    };
  }
  if (action.moveAway) {
    const toward = computeFacing(bossPos, playerPos, -1);
    const awayDir = (toward === 1 ? -1 : 1) as Direction;
    return {
      dir: awayDir,
      dist: applyWindToMoveDistance(action.moveAway, awayDir, activeWind),
      isCharge: false,
    };
  }
  return null;
}

/**
 * Simultaneous movement with collision, dedicated movement pass-through, player/enemy vault-behind,
 * ember mine trigger detection, bulwark stone sigil blocking, dynamic cliff bounds, and icy tile +1 slide.
 */
export function executeSimultaneousMovement(
  pPos: number,
  bPos: number,
  pMove: {
    dir: Direction;
    dist: number;
    vaultBehind?: boolean;
    vaultMaxRange?: number;
    canPassThrough?: boolean;
    blinkToTile?: number;
  } | null,
  bMove: { dir: Direction; dist: number; isCharge: boolean; vaultOverWhenClose?: number } | null,
  emberMineTiles?: Set<number>,
  bulwarkTiles?: Set<number>,
  bounds?: ArenaBounds,
  iceTiles?: Set<number>
): {
  nextPlayerPos: number;
  nextBossPos: number;
  bossChargeCrushedTiles: number[];
  vaulted: boolean;
  bossVaulted: boolean;
  bossTriggeredMineTile: number | null;
  bossHitBulwarkTile: number | null;
  playerSlidOnIce: boolean;
  bossSlidOnIce: boolean;
} {
  const minT = bounds?.minTile ?? ARENA_MIN_TILE;
  const maxT = bounds?.maxTile ?? ARENA_MAX_TILE;
  let curP = pPos;
  let curB = bPos;
  const bossChargeCrushedTiles: number[] = [];
  let vaulted = false;
  let bossVaulted = false;
  let bossTriggeredMineTile: number | null = null;
  let bossHitBulwarkTile: number | null = null;
  let playerSlidOnIce = false;
  let bossSlidOnIce = false;

  const tryApplyIceSlides = () => {
    if (!iceTiles || iceTiles.size === 0) return;

    // Player ice slide (+1 in move direction if player moved onto an icy tile)
    if (pMove && !pMove.vaultBehind && curP !== pPos && iceTiles.has(curP)) {
      const slideP = curP + pMove.dir;
      if (slideP >= minT && slideP <= maxT && slideP !== curB) {
        curP = slideP;
        playerSlidOnIce = true;
      }
    }

    // Boss ice slide (+1 in move direction if boss moved onto an icy tile without already hitting a mine/bulwark)
    if (
      bMove &&
      !bossVaulted &&
      bossTriggeredMineTile === null &&
      bossHitBulwarkTile === null &&
      curB !== bPos &&
      iceTiles.has(curB)
    ) {
      const slideB = curB + bMove.dir;
      if (slideB >= minT && slideB <= maxT && slideB !== curP) {
        if (bulwarkTiles?.has(slideB)) {
          bossHitBulwarkTile = slideB;
        } else {
          curB = slideB;
          bossSlidOnIce = true;
          if (bMove.isCharge && !bossChargeCrushedTiles.includes(curB)) {
            bossChargeCrushedTiles.push(curB);
          }
          if (emberMineTiles?.has(curB)) {
            bossTriggeredMineTile = curB;
          }
        }
      }
    }
  };

  if (bMove?.isCharge) {
    for (let s = 1; s <= bMove.dist; s++) {
      const tile = bPos + bMove.dir * s;
      if (tile >= minT && tile <= maxT) {
        bossChargeCrushedTiles.push(tile);
      }
    }
  }

  // Handle Sanctuary Blink (`圣域瞬步`) — instant teleport onto target Cross tile
  if (pMove?.blinkToTile !== undefined) {
    const targetP = clampTile(pMove.blinkToTile, bounds);
    if (bMove) {
      for (let step = 0; step < bMove.dist; step++) {
        const nextB = curB + bMove.dir;
        if (nextB < minT || nextB > maxT) break;
        if (bulwarkTiles?.has(nextB)) {
          bossHitBulwarkTile = nextB;
          if (bMove.isCharge) {
            const stopIdx = bossChargeCrushedTiles.indexOf(nextB);
            if (stopIdx !== -1) bossChargeCrushedTiles.length = stopIdx;
          }
          break;
        }
        curB = nextB;
        if (emberMineTiles?.has(curB)) {
          bossTriggeredMineTile = curB;
          if (bMove.isCharge) {
            const stopIdx = bossChargeCrushedTiles.indexOf(curB);
            if (stopIdx !== -1) bossChargeCrushedTiles.length = stopIdx + 1;
          }
          break;
        }
      }
    }
    if (targetP !== curB) {
      curP = targetP;
    } else {
      const altLeft = targetP - 1 >= minT ? targetP - 1 : targetP + 1;
      curP = clampTile(altLeft, bounds);
    }
    tryApplyIceSlides();
    return {
      nextPlayerPos: curP,
      nextBossPos: curB,
      bossChargeCrushedTiles,
      vaulted: false,
      bossVaulted,
      bossTriggeredMineTile,
      bossHitBulwarkTile,
      playerSlidOnIce,
      bossSlidOnIce,
    };
  }

  // Handle Shadow Vault (`暗影翻越`) within 1..vaultMaxRange (1..2 tiles)
  if (pMove?.vaultBehind && Math.abs(curP - curB) <= (pMove.vaultMaxRange ?? 2)) {
    const facing = computeFacing(curP, curB, 1);
    const behindTile = curB + facing;
    if (behindTile >= minT && behindTile <= maxT) {
      curP = behindTile;
      vaulted = true;
    }
  }

  // Handle Enemy Acrobatic Vault (`踏雪翻越`: if player starts or steps within threshold, jump behind player!)
  if (bMove?.vaultOverWhenClose) {
    if (pMove && !pMove.vaultBehind) {
      if (pMove.canPassThrough && pMove.dir === computeFacing(curP, curB, pMove.dir)) {
        const rawP = clampTile(curP + pMove.dir * pMove.dist, bounds);
        curP = rawP !== curB ? rawP : clampTile(curB - pMove.dir, bounds);
      } else {
        const resP = resolveLinearMove(curP, pMove.dir, pMove.dist, curB, bounds);
        curP = resP.endPos;
      }
    }

    const wasClose = Math.abs(bPos - pPos) <= bMove.vaultOverWhenClose;
    const isNowClose = Math.abs(curB - curP) <= bMove.vaultOverWhenClose;

    if (wasClose || isNowClose) {
      const towardPlayer = computeFacing(curB, curP, -1);
      const candidate2 = curP + towardPlayer * 2;
      const candidate1 = curP + towardPlayer * 1;
      let landingTile: number | null = null;
      if (candidate2 >= minT && candidate2 <= maxT && candidate2 !== curP) {
        landingTile = candidate2;
      } else if (candidate1 >= minT && candidate1 <= maxT && candidate1 !== curP) {
        landingTile = candidate1;
      }

      if (landingTile !== null) {
        if (bulwarkTiles?.has(landingTile)) {
          bossHitBulwarkTile = landingTile;
        } else {
          curB = landingTile;
          bossVaulted = true;
          if (emberMineTiles?.has(curB)) {
            bossTriggeredMineTile = curB;
          }
        }
        tryApplyIceSlides();
        return {
          nextPlayerPos: curP,
          nextBossPos: curB,
          bossChargeCrushedTiles,
          vaulted,
          bossVaulted,
          bossTriggeredMineTile,
          bossHitBulwarkTile,
          playerSlidOnIce,
          bossSlidOnIce,
        };
      }
    }

    // Fallback: retreat away
    const awayDir = (computeFacing(curB, curP, -1) === 1 ? -1 : 1) as Direction;
    for (let step = 0; step < bMove.dist; step++) {
      const nextB = curB + awayDir;
      if (nextB < minT || nextB > maxT || nextB === curP) break;
      if (bulwarkTiles?.has(nextB)) {
        bossHitBulwarkTile = nextB;
        break;
      }
      curB = nextB;
      if (emberMineTiles?.has(curB)) {
        bossTriggeredMineTile = curB;
        break;
      }
    }
    tryApplyIceSlides();
    return {
      nextPlayerPos: curP,
      nextBossPos: curB,
      bossChargeCrushedTiles,
      vaulted,
      bossVaulted,
      bossTriggeredMineTile,
      bossHitBulwarkTile,
      playerSlidOnIce,
      bossSlidOnIce,
    };
  }

  // Dedicated movement cards (`翻滚` / `疾步突进` / `流光踏步` / 磁石战靴垫步) can pass through opponent
  const movingTowardBoss =
    Boolean(pMove?.canPassThrough) &&
    !pMove?.vaultBehind &&
    pMove!.dir === computeFacing(curP, curB, pMove!.dir);

  if (movingTowardBoss && pMove) {
    const rawPEnd = clampTile(curP + pMove.dir * pMove.dist, bounds);
    if (rawPEnd !== curP) {
      if (bMove) {
        for (let step = 0; step < bMove.dist; step++) {
          const nextB = curB + bMove.dir;
          if (nextB < minT || nextB > maxT) break;
          if (bulwarkTiles?.has(nextB)) {
            bossHitBulwarkTile = nextB;
            if (bMove.isCharge) {
              const stopIdx = bossChargeCrushedTiles.indexOf(nextB);
              if (stopIdx !== -1) bossChargeCrushedTiles.length = stopIdx;
            }
            break;
          }
          curB = nextB;
          if (emberMineTiles?.has(curB)) {
            bossTriggeredMineTile = curB;
            if (bMove.isCharge) {
              const stopIdx = bossChargeCrushedTiles.indexOf(curB);
              if (stopIdx !== -1) {
                bossChargeCrushedTiles.length = stopIdx + 1;
              }
            }
            break;
          }
        }
      }

      if (rawPEnd !== curB) {
        curP = rawPEnd;
      } else {
        const backTile = curB - pMove.dir;
        if (backTile >= minT && backTile <= maxT && backTile !== curB) {
          curP = backTile;
        }
      }

      tryApplyIceSlides();
      return {
        nextPlayerPos: curP,
        nextBossPos: curB,
        bossChargeCrushedTiles,
        vaulted,
        bossVaulted,
        bossTriggeredMineTile,
        bossHitBulwarkTile,
        playerSlidOnIce,
        bossSlidOnIce,
      };
    }
  }

  const pSteps = pMove && !pMove.vaultBehind ? pMove.dist : 0;
  const bSteps = bMove ? bMove.dist : 0;
  const maxSteps = Math.max(pSteps, bSteps);

  let bossStopped = false;
  for (let step = 0; step < maxSteps; step++) {
    const wantP = step < pSteps && pMove ? curP + pMove.dir : curP;
    const wantB = !bossStopped && step < bSteps && bMove ? curB + bMove.dir : curB;

    const validP = wantP >= minT && wantP <= maxT ? wantP : curP;
    let validB = wantB >= minT && wantB <= maxT ? wantB : curB;

    if (validB !== curB && bulwarkTiles?.has(validB)) {
      bossHitBulwarkTile = validB;
      bossStopped = true;
      validB = curB;
      if (bMove?.isCharge) {
        const stopIdx = bossChargeCrushedTiles.indexOf(bossHitBulwarkTile);
        if (stopIdx !== -1) bossChargeCrushedTiles.length = stopIdx;
      }
    }

    if (validP === validB || (validP === curB && validB === curP)) {
      break;
    }

    const bossMovedThisStep = validB !== curB;
    curP = validP;
    curB = validB;

    if (bossMovedThisStep && emberMineTiles?.has(curB)) {
      bossTriggeredMineTile = curB;
      bossStopped = true;
      if (bMove?.isCharge) {
        const stopIdx = bossChargeCrushedTiles.indexOf(curB);
        if (stopIdx !== -1) {
          bossChargeCrushedTiles.length = stopIdx + 1;
        }
      }
    }
  }

  tryApplyIceSlides();
  return {
    nextPlayerPos: curP,
    nextBossPos: curB,
    bossChargeCrushedTiles,
    vaulted,
    bossVaulted,
    bossTriggeredMineTile,
    bossHitBulwarkTile,
    playerSlidOnIce,
    bossSlidOnIce,
  };
}


