import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOOD_NUN_REWARD_POOL,
  CARD_DEFINITIONS,
  buildStartingDeck,
} from './cards';
import { ENEMY_DEFINITIONS } from './data/enemies';
import { EVENT_POOL, getExpeditionEvent } from './data/events';
import {
  BLOOD_NUN_STARTER_RELIC_ID,
  RELIC_DEFINITIONS,
  STARTER_RELIC_ID,
} from './data/relics';
import { TERRAIN_DEFINITIONS } from './data/terrains';
import {
  clearTimeline,
  computeTurnForecast,
  createInitialBattle,
  createInitialRun,
  mulliganHandCards,
  placeCardOnTimeline,
  placeFlaskOnTimeline,
  placeSidestepOnTimeline,
  removeTimelineSlot,
  resolveTurn,
  updateSlotOption,
} from './engine';
import {
  applyBonfireRest,
  applyEventOption,
  enterMapNode,
  getSelectableNodeIds,
  rollUnownedRelic,
} from './expeditionMap';
import type {
  BattleState,
  CardDefId,
  EnemyId,
  HeroId,
  RelicId,
  TerrainId,
} from './types';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ALL_RELICS = Object.keys(RELIC_DEFINITIONS) as RelicId[];
const ALL_TERRAINS = Object.keys(TERRAIN_DEFINITIONS) as TerrainId[];
const ALL_ENEMIES = Object.keys(ENEMY_DEFINITIONS) as EnemyId[];
const SPELLBLADE_POOL = (Object.keys(CARD_DEFINITIONS) as CardDefId[]).filter(
  (id) =>
    !BLOOD_NUN_REWARD_POOL.includes(id) &&
    CARD_DEFINITIONS[id].heroId !== 'blood_nun' &&
    id !== 'forged_spellblade' &&
    id !== 'bloodforged_sacred_relic'
);

function assertBattleInvariants(s: BattleState, ctx: string): void {
  const finiteFields: Array<[string, number]> = [
    ['player.hp', s.player.hp],
    ['player.maxHp', s.player.maxHp],
    ['player.poise', s.player.poise],
    ['player.maxPoise', s.player.maxPoise],
    ['player.shield', s.player.shield],
    ['player.burn', s.player.burn],
    ['player.pos', s.player.pos],
    ['player.flaskCharges', s.player.flaskCharges],
    ['boss.hp', s.boss.hp],
    ['boss.maxHp', s.boss.maxHp],
    ['boss.poise', s.boss.poise],
    ['boss.maxPoise', s.boss.maxPoise],
    ['boss.shield', s.boss.shield],
    ['boss.burn', s.boss.burn],
    ['boss.pos', s.boss.pos],
  ];
  if (s.player.pain !== undefined) finiteFields.push(['player.pain', s.player.pain]);
  if (s.player.maxPain !== undefined) finiteFields.push(['player.maxPain', s.player.maxPain]);

  for (const [label, value] of finiteFields) {
    assert.ok(Number.isFinite(value), `${ctx}: non-finite ${label}=${value}`);
  }

  const minTile = s.terrain?.minTile ?? 1;
  const maxTile = s.terrain?.maxTile ?? 9;

  assert.ok(
    s.player.hp >= 0 && s.player.hp <= s.player.maxHp,
    `${ctx}: player.hp out of bounds ${s.player.hp}/${s.player.maxHp}`
  );
  assert.ok(
    s.boss.hp >= 0 && s.boss.hp <= s.boss.maxHp,
    `${ctx}: boss.hp out of bounds ${s.boss.hp}/${s.boss.maxHp}`
  );
  assert.ok(
    s.player.poise >= 0 && s.player.poise <= s.player.maxPoise,
    `${ctx}: player.poise out of bounds ${s.player.poise}/${s.player.maxPoise}`
  );
  assert.ok(
    s.boss.poise >= 0 && s.boss.poise <= s.boss.maxPoise,
    `${ctx}: boss.poise out of bounds ${s.boss.poise}/${s.boss.maxPoise}`
  );
  assert.ok(s.player.shield >= 0 && s.boss.shield >= 0, `${ctx}: negative shield`);
  assert.ok(s.player.burn >= 0 && s.boss.burn >= 0, `${ctx}: negative burn`);
  assert.ok(s.player.flaskCharges >= 0, `${ctx}: negative flaskCharges`);
  assert.ok(
    s.player.pos >= minTile && s.player.pos <= maxTile,
    `${ctx}: player.pos ${s.player.pos} outside [${minTile}, ${maxTile}]`
  );
  assert.ok(
    s.boss.pos >= minTile && s.boss.pos <= maxTile,
    `${ctx}: boss.pos ${s.boss.pos} outside [${minTile}, ${maxTile}]`
  );
  if (s.status === 'planning') {
    assert.notEqual(s.player.pos, s.boss.pos, `${ctx}: player and boss overlap at tile ${s.player.pos}`);
  }
  if (s.player.pain !== undefined) {
    assert.ok(s.player.pain >= 0, `${ctx}: negative pain ${s.player.pain}`);
  }

  const seenIds = new Set<string>();
  for (const card of [...s.hand, ...s.drawPile, ...s.discardPile]) {
    assert.ok(!seenIds.has(card.instanceId), `${ctx}: duplicate card instanceId ${card.instanceId}`);
    seenIds.add(card.instanceId);
  }

  for (const cross of s.crosses ?? []) {
    assert.ok(
      cross.hp > 0 && cross.hp <= cross.maxHp,
      `${ctx}: invalid cross HP ${cross.hp}/${cross.maxHp}`
    );
    assert.ok(
      cross.tile >= minTile && cross.tile <= maxTile,
      `${ctx}: cross tile ${cross.tile} outside [${minTile}, ${maxTile}]`
    );
  }

  for (let i = 0; i < s.timeline.length; i++) {
    const slot = s.timeline[i];
    if (!slot) continue;
    assert.ok(
      slot.startBeat >= 0 && slot.startBeat + slot.totalBeats <= s.timeline.length,
      `${ctx}: invalid timeline slot bounds at beat ${i}`
    );
  }
}

test('Fuzz Stress Suite: 300 randomized battles (~1,500+ turns) uphold all combat invariants with zero crashes', () => {
  let turnsSimulated = 0;
  for (let i = 0; i < 300; i++) {
    const rng = mulberry32(202600 + i);
    const heroId: HeroId = i % 2 === 0 ? 'spellblade' : 'blood_nun';
    const enemyId = ALL_ENEMIES[Math.floor(rng() * ALL_ENEMIES.length)];
    const terrainId = ALL_TERRAINS[Math.floor(rng() * ALL_TERRAINS.length)];
    const relicCount = Math.floor(rng() * 5);
    const relics: RelicId[] = [];
    for (let r = 0; r < relicCount; r++) {
      const candidate = ALL_RELICS[Math.floor(rng() * ALL_RELICS.length)];
      if (!relics.includes(candidate)) relics.push(candidate);
    }

    const deck = buildStartingDeck(heroId);
    const pool = heroId === 'blood_nun' ? BLOOD_NUN_REWARD_POOL : SPELLBLADE_POOL;
    for (let k = 0; k < 5; k++) {
      deck.push({
        instanceId: `stress_${i}_${k}`,
        defId: pool[Math.floor(rng() * pool.length)],
        upgraded: rng() < 0.35,
      });
    }

    let state = createInitialBattle(202600 + i, {
      enemyId,
      heroId,
      relics,
      terrainId,
      deck,
    });
    assertBattleInvariants(state, `init#${i}`);

    for (let turn = 0; turn < 10 && state.status === 'planning'; turn++) {
      if (rng() < 0.25 && state.hand.length > 0) {
        state = mulliganHandCards(state, [state.hand[0].instanceId]);
      }
      for (let op = 0; op < 6; op++) {
        const beat = Math.floor(rng() * state.timeline.length);
        const roll = rng();
        if (roll < 0.5 && state.hand.length > 0) {
          const card = state.hand[Math.floor(rng() * state.hand.length)];
          state = placeCardOnTimeline(state, card.instanceId, beat, {
            direction: rng() < 0.5 ? -1 : 1,
            targetTile: 1 + Math.floor(rng() * 9),
            backstepOnHit: rng() < 0.5,
            stepChoice: ([-1, 0, 1] as const)[Math.floor(rng() * 3)],
          });
        } else if (roll < 0.68 && state.hand.length > 0) {
          const card = state.hand[Math.floor(rng() * state.hand.length)];
          state = placeSidestepOnTimeline(state, card.instanceId, beat, rng() < 0.5 ? -1 : 1);
        } else if (roll < 0.78) {
          state = placeFlaskOnTimeline(state, beat);
        } else if (roll < 0.88) {
          state = updateSlotOption(state, beat, {
            direction: rng() < 0.5 ? -1 : 1,
            targetTile: 1 + Math.floor(rng() * 9),
          });
        } else if (roll < 0.95) {
          state = removeTimelineSlot(state, beat);
        } else {
          state = clearTimeline(state);
        }
      }

      const forecast = computeTurnForecast(state);
      assert.ok(Number.isFinite(forecast.playerEndHp) && Number.isFinite(forecast.bossEndHp));

      const resolved = resolveTurn(state);
      turnsSimulated++;
      state = resolved.nextState;
      assertBattleInvariants(state, `battle#${i}T${turn}`);
    }
  }
  assert.ok(turnsSimulated >= 1000, `Expected >= 1000 fuzzed turns, got ${turnsSimulated}`);
});

test('Forecast Parity Regression: computeTurnForecast matches resolveTurn exactly across 120 random turns', () => {
  for (let i = 0; i < 120; i++) {
    const rng = mulberry32(88000 + i);
    const heroId: HeroId = i % 2 === 0 ? 'spellblade' : 'blood_nun';
    const enemyId = ALL_ENEMIES[i % ALL_ENEMIES.length];
    const starter: RelicId =
      heroId === 'blood_nun' ? BLOOD_NUN_STARTER_RELIC_ID : STARTER_RELIC_ID;
    let state = createInitialBattle(88000 + i, {
      enemyId,
      heroId,
      relics: [starter],
    });
    for (let b = 0; b < state.timeline.length; b++) {
      if (state.timeline[b]) continue;
      if (state.hand.length > 0 && rng() < 0.72) {
        const card = state.hand[Math.floor(rng() * state.hand.length)];
        state = placeCardOnTimeline(state, card.instanceId, b);
      }
    }
    const forecast = computeTurnForecast(state);
    const resolved = resolveTurn(state);
    assert.equal(forecast.playerEndHp, Math.round(resolved.nextState.player.hp));
    assert.equal(forecast.bossEndHp, Math.round(resolved.nextState.boss.hp));
    assert.equal(forecast.playerEndPos, resolved.nextState.player.pos);
    assert.equal(forecast.bossEndPos, resolved.nextState.boss.pos);
  }
});

test('Boundary & Adversarial Edge Cases: 0-cross fizzles, lethal self-damage, 1-card deck, and all relics stacked', () => {
  // 1. Divine Retribution with 0 crosses on board must fizzle (0 damage to enemy)
  const sDiv = createInitialBattle(501, {
    enemyId: 'winter_lancer',
    heroId: 'blood_nun',
    relics: [],
    terrainId: 'standard',
  });
  sDiv.boss.hp = 56;
  sDiv.crosses = [];
  sDiv.hand = [{ instanceId: 'dr_zero', defId: 'divine_retribution' }];
  const rDiv = resolveTurn(placeCardOnTimeline(sDiv, 'dr_zero', 0));
  assert.equal(rDiv.nextState.boss.hp, 56, 'divine_retribution must not deal damage when 0 crosses exist');

  // 2. Lethal self-damage at 1 HP ends in defeat cleanly (no negative HP, no zombie transform)
  const sLethal = createInitialBattle(502, {
    enemyId: 'winter_lancer',
    heroId: 'blood_nun',
    relics: [],
  });
  sLethal.player.hp = 20;
  sLethal.player.pain = 0;
  sLethal.hand = [{ instanceId: 'ep_die', defId: 'eternal_penance' }];
  const rLethal = resolveTurn(placeCardOnTimeline(sLethal, 'ep_die', 0));
  assert.equal(rLethal.nextState.status, 'defeat');
  assert.equal(rLethal.nextState.player.hp, 0);
  assert.equal(rLethal.nextState.player.transformedTurnsRemaining ?? 0, 0);

  // 3. 1-card deck + all Blood Nun relics + mulligan never crashes or duplicates cards
  let sTiny = createInitialBattle(503, {
    enemyId: 'winter_lancer',
    heroId: 'blood_nun',
    relics: [
      'barbed_penance_belt',
      'bloodstained_scourge',
      'living_reliquary',
      'nailing_hammer',
      'fallen_saintess_crown',
    ],
    deck: [{ instanceId: 'single_1', defId: 'iron_hammer_smite' }],
  });
  for (let t = 0; t < 8 && sTiny.status === 'planning'; t++) {
    if (sTiny.hand[0]) sTiny = placeCardOnTimeline(sTiny, sTiny.hand[0].instanceId, 0);
    sTiny = resolveTurn(sTiny).nextState;
    assertBattleInvariants(sTiny, `tinyT${t}`);
  }

  // 4. All relics stacked simultaneously never throws or violates invariants
  let sAllRelics = createInitialBattle(504, {
    enemyId: 'northern_champion',
    heroId: 'blood_nun',
    relics: ALL_RELICS,
  });
  for (let t = 0; t < 5 && sAllRelics.status === 'planning'; t++) {
    if (sAllRelics.hand[0]) sAllRelics = placeCardOnTimeline(sAllRelics, sAllRelics.hand[0].instanceId, 0);
    if (sAllRelics.hand[1]) sAllRelics = placeCardOnTimeline(sAllRelics, sAllRelics.hand[1].instanceId, 1);
    sAllRelics = resolveTurn(sAllRelics).nextState;
    assertBattleInvariants(sAllRelics, `allRelicsT${t}`);
  }
});

test('Expedition Meta Fuzz: 100 seeded runs across both heroes validate maps, bonfires, relics, and all events', () => {
  for (let i = 0; i < 100; i++) {
    const heroId: HeroId = i % 2 === 0 ? 'spellblade' : 'blood_nun';
    const run = createInitialRun('expedition', 7000 + i, heroId);
    const selectable = getSelectableNodeIds(run.map);
    assert.ok(selectable.length >= 1, `Run #${i} has no selectable start node`);
    const entered = enterMapNode(run, selectable[0]);
    assert.ok(entered, `Run #${i} failed to enter first node`);

    // Bonfire rest never exceeds maxHp
    const damaged = { ...run, playerHp: Math.max(1, run.playerHp - 30) };
    const rested = applyBonfireRest(damaged);
    assert.ok(rested.nextRun.playerHp > damaged.playerHp && rested.nextRun.playerHp <= damaged.playerMaxHp);

    // Relic roll respects hero exclusivity
    const rolled = rollUnownedRelic(run.relics, 7000 + i, heroId);
    if (rolled.relicId) {
      const def = RELIC_DEFINITIONS[rolled.relicId];
      assert.ok(!def.heroId || def.heroId === heroId, `Cross-hero relic leak: ${rolled.relicId} for ${heroId}`);
    }
  }

  // Every event & option resolves cleanly for both heroes without throwing
  for (const heroId of ['spellblade', 'blood_nun'] as HeroId[]) {
    for (const eventId of EVENT_POOL) {
      const ev = getExpeditionEvent(eventId, heroId);
      assert.ok(ev, `Missing event ${eventId} for ${heroId}`);
      for (const opt of ev.options) {
        if (
          opt.requiresForgeablePair ||
          opt.requiresUpgradeableCard ||
          opt.requiresSlashCard ||
          opt.requiresTwoBeatCard
        ) {
          continue;
        }
        const baseRun = createInitialRun('expedition', 991, heroId);
        const res = applyEventOption(baseRun, opt);
        assert.ok(Number.isFinite(res.nextRun.playerHp));
        assert.ok(res.nextRun.playerHp >= 1 && res.nextRun.playerHp <= res.nextRun.playerMaxHp);
      }
    }
  }
});
