import assert from 'node:assert/strict';
import test from 'node:test';
import { BOSS_ACTIONS } from './data/enemies';
import {
  BRAZIER_WALL_SLAM_BURN,
  TERRAIN_DEFINITIONS,
  applyWindToKnockbackDistance,
  applyWindToMoveDistance,
  computeWindForTurn,
  getActiveIceTileSet,
  getTerrainBounds,
} from './data/terrains';
import {
  computeTurnForecast,
  createInitialBattle,
  getLegalTrapTiles,
  placeCardOnTimeline,
  placeSidestepOnTimeline,
  resolveKnockback,
  resolveLinearMove,
  resolveTurn,
  simulateAllGhostPreviews,
} from './engine';
import { generateChapterMap } from './expeditionMap';
import type { BattleState, CardDefId, CardInstance } from './types';

function makeHand(defIds: CardDefId[]): CardInstance[] {
  return defIds.map((defId, idx) => ({
    instanceId: `t_${defId}_${idx}`,
    defId,
  }));
}

function makeIdleIntent(state: BattleState): void {
  state.boss.intent = [
    BOSS_ACTIONS.northern_cleave_charge,
    BOSS_ACTIONS.northern_cleave_charge,
    BOSS_ACTIONS.northern_cleave_charge,
    BOSS_ACTIONS.northern_cleave_charge,
  ];
}

test('Icy tiles add +1 extra slide on voluntary movement and knockback, capped at 1 extra tile', () => {
  const iceSet = new Set([4, 5]);
  // Stepping from 3 -> 4 (icy) slides to 5, and does NOT chain-slide onto 6
  const move = resolveLinearMove(3, 1, 1, 8, { minTile: 1, maxTile: 9 }, iceSet);
  assert.equal(move.endPos, 5);
  assert.equal(move.slidOnIce, true);

  // Knockback from 7 -> 9 across icy tile 8 adds +1 slide -> pushes past 9 and triggers wall slam at 9
  const kb = resolveKnockback(
    7,
    1,
    2,
    2,
    undefined,
    undefined,
    { minTile: 1, maxTile: 9 },
    new Set([8])
  );
  assert.equal(kb.endPos, 9);
  assert.equal(kb.wallSlammed, true);
  assert.equal(kb.slidOnIce, true);
});

test('Icy tile voluntary sidestep in resolveTurn slides +1 and matches ghost preview & forecast', () => {
  const base = createInitialBattle(101, {
    enemyId: 'winter_lancer',
    terrainId: 'howling_tundra', // iceTiles: [4, 6], Turn 1 calm
  });
  makeIdleIntent(base);
  base.player.pos = 3;
  base.player.facing = 1;
  base.boss.pos = 8;
  base.hand = makeHand(['slash']);

  // Sidestep right from 3 -> lands on icy tile 4 -> slides to 5
  const planned = placeSidestepOnTimeline(base, base.hand[0].instanceId, 0, 1);
  const previews = simulateAllGhostPreviews(planned);
  const forecast = computeTurnForecast(planned);
  const { turnRecord, nextState } = resolveTurn(planned);

  assert.equal(previews[0].playerPosAfter, 5);
  assert.equal(forecast.playerEndPos, 5);
  assert.equal(turnRecord.beats[0].afterMove.player.pos, 5);
  assert.equal(nextState.player.pos, 5);
  assert.ok(
    turnRecord.beats[0].events.some((ev) => ev.kind === 'move' && ev.label.includes('冰面滑行')),
    'Should emit ice slide event'
  );
});

test('Fire brazier wall slam inflicts +2 Burn on enemy and on player', () => {
  const base = createInitialBattle(202, {
    enemyId: 'snow_berserker',
    terrainId: 'brazier_citadel', // brazierTiles: [1, 9]
  });
  makeIdleIntent(base);
  base.player.pos = 6;
  base.player.facing = 1;
  base.boss.pos = 8;
  base.boss.facing = -1;
  base.boss.burn = 0;
  base.hand = makeHand(['cold_surge']); // knocks enemy back 2 tiles: 8 -> 9 wall slam!

  const planned = placeCardOnTimeline(base, base.hand[0].instanceId, 0);
  const { turnRecord, nextState } = resolveTurn(planned);

  const wallEv = turnRecord.beats[0].events.find(
    (ev) => ev.kind === 'wall_slam' && ev.target === 'boss'
  );
  assert.ok(wallEv, 'Boss should wall-slam into tile 9 brazier');
  assert.equal(wallEv.element, 'fire');
  assert.ok(wallEv.label.includes('火盆'), 'Wall slam event should mention brazier');
  // Burn is applied (+2), then beat-end tick consumes 1 layer -> remaining 1 after beat 0
  assert.equal(turnRecord.beats[0].after.boss.burn, BRAZIER_WALL_SLAM_BURN - 1);
  assert.ok(
    turnRecord.beats[0].events.some((ev) => ev.kind === 'burn_tick' && ev.target === 'boss'),
    'Brazier burn should tick on the boss'
  );
  assert.equal(nextState.boss.pos, 9);
});

test('Collapsed Snow Cliff narrows playable arena to tiles 2..8 and shifts wall slams inward', () => {
  const base = createInitialBattle(303, {
    enemyId: 'abyss_whisperer',
    terrainId: 'collapsed_cliff', // minTile: 2, maxTile: 8
  });
  const bounds = getTerrainBounds(base.terrain);
  assert.deepEqual(bounds, { minTile: 2, maxTile: 8 });
  assert.ok(base.player.pos >= 2 && base.player.pos <= 8);
  assert.ok(base.boss.pos >= 2 && base.boss.pos <= 8);

  // Legal trap tiles never include collapsed tiles 1 or 9
  const legal = getLegalTrapTiles(3, -1, 1, 3, bounds);
  assert.deepEqual(legal, [2]);

  // Knocking enemy at tile 7 rightward by 2 slams into collapsed cliff edge at tile 8
  makeIdleIntent(base);
  base.player.pos = 5;
  base.player.facing = 1;
  base.boss.pos = 7;
  base.boss.facing = -1;
  base.hand = makeHand(['cold_surge']);

  const planned = placeCardOnTimeline(base, base.hand[0].instanceId, 0);
  const { turnRecord, nextState } = resolveTurn(planned);
  assert.equal(nextState.boss.pos, 8);
  const wallEv = turnRecord.beats[0].events.find(
    (ev) => ev.kind === 'wall_slam' && ev.target === 'boss'
  );
  assert.ok(wallEv, 'Boss should wall-slam at tile 8 collapsed cliff edge');
  assert.equal(wallEv.toTile, 8);
  assert.ok(wallEv.label.includes('雪崖'));
});

test('Blizzard wind modifies movement and knockback distances (tailwind +1, headwind -1 min 1 move)', () => {
  const westWind = computeWindForTurn('odd_turns_alternating', 1, 1);
  assert.ok(westWind && westWind.dir === -1);
  // Tailwind left (-1): +1
  assert.equal(applyWindToMoveDistance(1, -1, westWind), 2);
  assert.equal(applyWindToMoveDistance(2, -1, westWind), 3);
  assert.equal(applyWindToKnockbackDistance(2, -1, westWind), 3);
  // Headwind right (+1): -1 (move min 1, knockback min 0)
  assert.equal(applyWindToMoveDistance(1, 1, westWind), 1);
  assert.equal(applyWindToMoveDistance(2, 1, westWind), 1);
  assert.equal(applyWindToKnockbackDistance(1, 1, westWind), 0);
  assert.equal(applyWindToKnockbackDistance(2, 1, westWind), 1);

  // Live combat execution under Turn 1 West Wind + Collapsed Cliff (valkyrie_sentinel -> collapsed_gale_cliff)
  const base = createInitialBattle(404, {
    enemyId: 'valkyrie_sentinel',
    terrainId: 'collapsed_gale_cliff', // minTile 2..8, odd_turns_alternating (Turn 1 = West -1)
  });
  assert.equal(base.activeWind?.dir, -1);
  makeIdleIntent(base);
  base.player.pos = 5;
  base.player.facing = 1;
  base.boss.pos = 8;
  base.hand = makeHand(['slash', 'roll']);

  // Sidestep left (-1) with West Wind tailwind: 1+1 = 2 tiles (5 -> 3)
  let planned = placeSidestepOnTimeline(base, base.hand[0].instanceId, 0, -1);
  // Roll right (+1) into West Wind headwind: 2-1 = 1 tile (3 -> 4)
  planned = placeCardOnTimeline(planned, base.hand[1].instanceId, 1, { direction: 1 });
  const previews = simulateAllGhostPreviews(planned);
  const forecast = computeTurnForecast(planned);
  const { nextState } = resolveTurn(planned);

  assert.equal(previews[0].playerPosAfter, 3);
  assert.equal(previews[1].playerPosAfter, 4);
  assert.equal(forecast.playerEndPos, 4);
  assert.equal(nextState.player.pos, 4);
  // Turn 2 on odd_turns_alternating is calm (null wind)
  assert.equal(nextState.activeWind, null);
});

test('Northern Champion boss_storm schedule alternates wind in P1 even turns and every turn + ice tiles in P2', () => {
  const terrain = TERRAIN_DEFINITIONS.valhalla_bridge;
  // Phase 1: Turn 1 calm, Turn 2 West, Turn 3 calm, Turn 4 East
  assert.equal(computeWindForTurn(terrain.windSchedule, 1, 1), null);
  assert.equal(computeWindForTurn(terrain.windSchedule, 2, 1)?.dir, -1);
  assert.equal(computeWindForTurn(terrain.windSchedule, 3, 1), null);
  assert.equal(computeWindForTurn(terrain.windSchedule, 4, 1)?.dir, 1);
  assert.equal(getActiveIceTileSet(terrain, 1).size, 0);

  // Phase 2: Every turn alternates wind (odd -> East +1, even -> West -1) + tiles 4 & 6 freeze over!
  assert.equal(computeWindForTurn(terrain.windSchedule, 3, 2)?.dir, 1);
  assert.equal(computeWindForTurn(terrain.windSchedule, 4, 2)?.dir, -1);
  const p2Ice = getActiveIceTileSet(terrain, 2);
  assert.ok(p2Ice.has(4) && p2Ice.has(6));
});

test('Chapter 1 expedition map assigns terrainId and terrain shortTag to combat nodes', () => {
  const map = generateChapterMap(20261225);
  const combatNodes = map.nodes.filter(
    (n) => n.type === 'battle' || n.type === 'elite' || n.type === 'boss'
  );
  assert.ok(combatNodes.length > 0);
  for (const node of combatNodes) {
    assert.ok(node.terrainId, `Node ${node.id} should have terrainId`);
    const def = TERRAIN_DEFINITIONS[node.terrainId];
    assert.ok(def, `Terrain ${node.terrainId} should exist`);
    assert.ok(
      node.subtitle.includes(def.shortTag),
      `Node ${node.id} subtitle should include terrain tag ${def.shortTag}`
    );
  }
});
