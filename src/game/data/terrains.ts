import { ARENA_MAX_TILE, ARENA_MIN_TILE } from './cards';
import type {
  ActiveWindState,
  ArenaBounds,
  BattlefieldTerrain,
  Direction,
  EnemyId,
  TerrainId,
  WindSchedule,
} from '../types';

export const BRAZIER_WALL_SLAM_BURN = 2;

export const TERRAIN_DEFINITIONS: Record<TerrainId, BattlefieldTerrain> = {
  standard: {
    id: 'standard',
    name: '北境石桥',
    shortTag: '标准 9 格',
    summary: '完整的 1~9 格古石桥，无特殊环境干扰。',
    minTile: ARENA_MIN_TILE,
    maxTile: ARENA_MAX_TILE,
    iceTiles: [],
    brazierTiles: [],
    windSchedule: 'none',
  },
  frozen_lake: {
    id: 'frozen_lake',
    name: '结冰古道',
    shortTag: '结冰格 4·6',
    summary: '第 4、6 格覆有厚冰：踏入或被击退/拉扯经过结冰格时会顺势多滑行 1 格（可助推撞墙！）。',
    minTile: ARENA_MIN_TILE,
    maxTile: ARENA_MAX_TILE,
    iceTiles: [4, 6],
    brazierTiles: [],
    windSchedule: 'none',
  },
  collapsed_cliff: {
    id: 'collapsed_cliff',
    name: '坍塌雪崖',
    shortTag: '雪崖 2~8 格',
    summary: '第 1、9 格已坍塌为断崖深渊，可站立战场缩窄为 2~8 格，第 2/8 格即为撞壁边界！',
    minTile: 2,
    maxTile: 8,
    iceTiles: [],
    brazierTiles: [],
    windSchedule: 'none',
  },
  brazier_citadel: {
    id: 'brazier_citadel',
    name: '火盆血垒',
    shortTag: '火盆边界 1·9',
    summary: '第 1、9 格燃起北境铁火盆：任意单位撞击火盆边界时，除撞墙伤外额外附带 2 层燃烧！',
    minTile: ARENA_MIN_TILE,
    maxTile: ARENA_MAX_TILE,
    iceTiles: [],
    brazierTiles: [1, 9],
    windSchedule: 'none',
  },
  frost_bastion: {
    id: 'frost_bastion',
    name: '冰火刑桥',
    shortTag: '结冰 2·8 · 火盆 1·9',
    summary: '第 2、8 格结冰滑行 +1 格，外侧第 1、9 格为炽焰火盆（撞壁附带 2 层燃烧）！',
    minTile: ARENA_MIN_TILE,
    maxTile: ARENA_MAX_TILE,
    iceTiles: [2, 8],
    brazierTiles: [1, 9],
    windSchedule: 'none',
  },
  gale_ridge: {
    id: 'gale_ridge',
    name: '极寒风雪脊',
    shortTag: '火盆 1·9 · 偶回风雪',
    summary: '两侧 1/9 格燃起寒夜火盆（撞壁 +2 燃烧）；每逢偶数回合刮起极寒风雪（顺风 +1 格，逆风 -1 格）。',
    minTile: ARENA_MIN_TILE,
    maxTile: ARENA_MAX_TILE,
    iceTiles: [],
    brazierTiles: [1, 9],
    windSchedule: 'even_turns_alternating',
  },
  howling_tundra: {
    id: 'howling_tundra',
    name: '寒风冰原',
    shortTag: '结冰 4·6 · 偶回风雪',
    summary: '第 4、6 格结冰滑行 +1 格；每逢偶数回合刮起交替极寒风雪（顺风 +1 格，逆风 -1 格）。',
    minTile: ARENA_MIN_TILE,
    maxTile: ARENA_MAX_TILE,
    iceTiles: [4, 6],
    brazierTiles: [],
    windSchedule: 'even_turns_alternating',
  },
  collapsed_gale_cliff: {
    id: 'collapsed_gale_cliff',
    name: '风雪断崖',
    shortTag: '雪崖 2~8 · 奇回风雪',
    summary: '1/9 格坍塌缩窄为 2~8 格，且第 1/3/5…回合刮起极寒风雪，压迫与拉扯极度凶险！',
    minTile: 2,
    maxTile: 8,
    iceTiles: [],
    brazierTiles: [],
    windSchedule: 'odd_turns_alternating',
  },
  valhalla_bridge: {
    id: 'valhalla_bridge',
    name: '神选陨落之桥',
    shortTag: '极寒暴雪 · 二阶冰封',
    summary: '一阶段每逢偶数回合刮起极寒风雪（顺风+1/逆风-1）；进入二阶段后每回合狂风交替席卷，且第 4、6 格冰封滑行！',
    minTile: ARENA_MIN_TILE,
    maxTile: ARENA_MAX_TILE,
    iceTiles: [],
    phase2IceTiles: [4, 6],
    brazierTiles: [],
    windSchedule: 'boss_storm',
  },
};

export const ENEMY_TERRAIN_MAP: Record<EnemyId, TerrainId> = {
  winter_lancer: 'standard',
  frost_archer: 'howling_tundra',
  snow_berserker: 'brazier_citadel',
  rime_necromancer: 'gale_ridge',
  northern_champion: 'valhalla_bridge',
  blizzard_hound: 'howling_tundra',
  frost_shieldbearer: 'frost_bastion',
  frostbite_alchemist: 'brazier_citadel',
  icebound_executioner: 'frost_bastion',
  valkyrie_sentinel: 'collapsed_gale_cliff',
  abyss_whisperer: 'collapsed_cliff',
  frost_mirror_self: 'frozen_lake',
  dual_berserkers: 'brazier_citadel',
  fallen_valkyrie_echo: 'collapsed_gale_cliff',
};

export function getTerrainForEnemy(enemyId: EnemyId, overrideTerrainId?: TerrainId): BattlefieldTerrain {
  const id = overrideTerrainId ?? ENEMY_TERRAIN_MAP[enemyId] ?? 'standard';
  const def = TERRAIN_DEFINITIONS[id] ?? TERRAIN_DEFINITIONS.standard;
  return {
    ...def,
    iceTiles: [...def.iceTiles],
    phase2IceTiles: def.phase2IceTiles ? [...def.phase2IceTiles] : undefined,
    brazierTiles: [...def.brazierTiles],
  };
}

export function getTerrainBounds(terrain?: BattlefieldTerrain | null): ArenaBounds {
  return {
    minTile: terrain?.minTile ?? ARENA_MIN_TILE,
    maxTile: terrain?.maxTile ?? ARENA_MAX_TILE,
  };
}

export function getActiveIceTileSet(
  terrain?: BattlefieldTerrain | null,
  bossPhase: 1 | 2 = 1
): Set<number> {
  const set = new Set<number>();
  if (!terrain) return set;
  for (const t of terrain.iceTiles) set.add(t);
  if (bossPhase === 2 && terrain.phase2IceTiles) {
    for (const t of terrain.phase2IceTiles) set.add(t);
  }
  return set;
}

export function isBrazierTile(terrain: BattlefieldTerrain | null | undefined, tile: number): boolean {
  return Boolean(terrain?.brazierTiles.includes(tile));
}

export function computeWindForTurn(
  schedule: WindSchedule | undefined,
  turn: number,
  bossPhase: 1 | 2 = 1
): ActiveWindState | null {
  if (!schedule || schedule === 'none') return null;

  let dir: Direction | null = null;
  if (schedule === 'odd_turns_alternating') {
    if (turn % 2 === 1) {
      // Turn 1 -> -1 (←), Turn 3 -> +1 (→), Turn 5 -> -1 (←)
      dir = Math.floor((turn - 1) / 2) % 2 === 0 ? -1 : 1;
    }
  } else if (schedule === 'even_turns_alternating') {
    if (turn % 2 === 0) {
      // Turn 2 -> -1 (←), Turn 4 -> +1 (→), Turn 6 -> -1 (←)
      dir = Math.floor(turn / 2 - 1) % 2 === 0 ? -1 : 1;
    }
  } else if (schedule === 'boss_storm') {
    if (bossPhase === 2) {
      // Phase 2: violent blizzard every single turn, alternating ← / →
      dir = turn % 2 === 0 ? -1 : 1;
    } else if (turn % 2 === 0) {
      // Phase 1: even turns alternate ← / →
      dir = Math.floor(turn / 2 - 1) % 2 === 0 ? -1 : 1;
    }
  }

  if (dir === null) return null;

  return {
    dir,
    label: dir === -1 ? '← 极寒西风' : '极寒东风 →',
    shortRule: dir === -1 ? '左顺风+1 · 右逆风-1' : '右顺风+1 · 左逆风-1',
  };
}

/**
 * Adjusts voluntary movement distance under active blizzard wind:
 * - Tailwind (dir === windDir): +1 tile
 * - Headwind (dir === -windDir): -1 tile (minimum 1 tile so basic 1-tile dodge never soft-locks)
 */
export function applyWindToMoveDistance(
  baseDist: number,
  moveDir: Direction,
  activeWind?: ActiveWindState | null
): number {
  if (!activeWind || baseDist <= 0) return baseDist;
  if (moveDir === activeWind.dir) {
    return baseDist + 1;
  }
  return Math.max(1, baseDist - 1);
}

/**
 * Adjusts forced displacement (knockback / pull) distance under active blizzard wind:
 * - Tailwind (dir === windDir): +1 tile
 * - Headwind (dir === -windDir): -1 tile (minimum 0 tiles — 1-tile knockback into headwind is negated!)
 */
export function applyWindToKnockbackDistance(
  baseDist: number,
  pushDir: Direction,
  activeWind?: ActiveWindState | null
): number {
  if (!activeWind || baseDist <= 0) return baseDist;
  if (pushDir === activeWind.dir) {
    return baseDist + 1;
  }
  return Math.max(0, baseDist - 1);
}
