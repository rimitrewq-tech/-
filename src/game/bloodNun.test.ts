import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOOD_NUN_MAX_HP,
  BLOOD_NUN_REWARD_POOL,
  BOSS_ACTIONS,
  CARD_DEFINITIONS,
  EXPEDITION_STAGE_ORDER,
  PLAYER_MAX_POISE,
  buildStartingDeck,
} from './cards';
import {
  BLOOD_NUN_STARTER_RELIC_ID,
  RELIC_DEFINITIONS,
} from './data/relics';
import { getExpeditionEvent } from './data/events';
import {
  buildForgedSpellbladeMeta,
  rollUnownedRelic,
} from './expeditionMap';
import {
  createInitialBattle,
  createInitialRun,
  placeCardOnTimeline,
  resolveTurn,
  rollRewardChoices,
  updateSlotOption,
} from './engine';
import type { BattleState, CardInstance, RelicId } from './types';

function makeHand(defs: Array<CardInstance['defId']>): CardInstance[] {
  return defs.map((defId, i) => ({ instanceId: `bn_${defId}_${i}`, defId }));
}

const IDLE_INTENT = [
  BOSS_ACTIONS.northern_cleave_charge,
  BOSS_ACTIONS.northern_cleave_charge,
  BOSS_ACTIONS.northern_cleave_charge,
  BOSS_ACTIONS.northern_cleave_charge,
] as BattleState['boss']['intent'];

function makeNunBattle(
  seed = 101,
  relics: RelicId[] = [BLOOD_NUN_STARTER_RELIC_ID]
): BattleState {
  const state = createInitialBattle(seed, {
    enemyId: EXPEDITION_STAGE_ORDER[0],
    relics,
    heroId: 'blood_nun',
    terrainId: 'standard',
  });
  state.boss.maxHp = 200;
  state.boss.hp = 200;
  state.boss.intent = [...IDLE_INTENT] as BattleState['boss']['intent'];
  state.activeWind = null;
  return state;
}

test('Blood Oath Nun starting deck, base stats, reward pool, and starter relic Turn 1 effect', () => {
  const deck = buildStartingDeck('blood_nun');
  assert.equal(deck.length, 15);
  const counts = deck.reduce<Record<string, number>>((acc, c) => {
    acc[c.defId] = (acc[c.defId] ?? 0) + 1;
    return acc;
  }, {});
  assert.equal(Object.keys(counts).length, 9);
  assert.equal(counts.iron_hammer_smite, 5);
  assert.equal(counts.blood_scourge, 2);
  assert.equal(counts.bloodforged_maul, 1);
  assert.equal(counts.chant_of_agony, 1);
  assert.equal(counts.raise_iron_cross, 1);
  assert.equal(counts.roll, 2);
  assert.equal(counts.zealot_charge, 1);
  assert.equal(counts.martyr_brace, 1);
  assert.equal(counts.bloodblade_parry, 1);

  assert.equal(BLOOD_NUN_REWARD_POOL.length, 24);
  const commonCount = BLOOD_NUN_REWARD_POOL.filter(
    (id) => CARD_DEFINITIONS[id].rarity === 'common'
  ).length;
  const rareCount = BLOOD_NUN_REWARD_POOL.filter(
    (id) => CARD_DEFINITIONS[id].rarity === 'rare'
  ).length;
  assert.equal(commonCount, 18);
  assert.equal(rareCount, 6);

  const run = createInitialRun('expedition', 77, 'blood_nun');
  assert.equal(run.heroId, 'blood_nun');
  assert.equal(run.playerMaxHp, BLOOD_NUN_MAX_HP);
  assert.equal(run.playerHp, 80);
  assert.deepEqual(run.relics, ['barbed_penance_belt']);

  const state = makeNunBattle(77);
  assert.equal(state.heroId, 'blood_nun');
  assert.equal(state.player.maxHp, 80);
  assert.equal(state.player.maxPoise, PLAYER_MAX_POISE);
  // Barbed Penance Belt deals 3 self-damage on Turn 1 -> 77 HP, 6 Pain, 1 Sacred Relic damageTakenCount
  assert.equal(state.player.hp, 77);
  assert.equal(state.player.pain, 6);
  assert.equal(state.player.maxPain, 25);
  assert.equal(state.sacredRelic?.damageTakenCount, 1);
});

test('Pain gauge (2x self-dmg, 1x enemy dmg), Sanguine Saintess transformation, buffs, and reset', () => {
  const state = makeNunBattle(102);
  state.player.pos = 4;
  state.boss.pos = 6; // distance 2 -> in 1~3 shockwave range
  state.player.hp = 60;
  state.player.pain = 20; // need 5 Pain -> 3 self-dmg = 6 Pain triggers transform
  state.boss.hp = 120;
  state.boss.poise = 4;
  state.hand = makeHand(['chant_of_agony', 'iron_hammer_smite']);

  // Beat 1: chant_of_agony (self-dmg 3 -> +6 Pain => triggers transform!)
  // Transform deals 8 dmg, 2 poise to boss at dist 2, heals 10 + 8 (barbed_penance_belt first transform) = +18,
  // then chant_of_agony heals +8.
  // Beat 2: iron_hammer_smite while transformed -> range 1~2+1=3, dmg 6+5=11, poise 1+1=2, 10% lifesteal
  let s = placeCardOnTimeline(state, state.hand[0].instanceId, 0);
  s = placeCardOnTimeline(s, s.hand[1].instanceId, 1);
  const res = resolveTurn(s);

  assert.equal(res.nextState.player.transformedTurnsRemaining, 1); // lasts next full turn too
  assert.equal(res.nextState.player.firstTransformUsed, true);
  // Boss took 8 (shockwave) + 11 (transformed smite) = 19 dmg
  assert.equal(res.nextState.boss.hp, 120 - 19);
  // Beat 2 broke boss poise (4 - 2 - 2 = 0 -> staggered on beat 2)
  assert.ok(
    res.turnRecord.beats.some((b) =>
      b.events.some((e) => e.kind === 'stagger' && e.target === 'boss')
    )
  );
  assert.ok(
    res.turnRecord.beats[0].events.some((e) => e.kind === 'transform')
  );

  // Next turn while transformed: lasts entire next turn, then ends and resets Pain to 0
  const turn2: BattleState = {
    ...res.nextState,
    boss: {
      ...res.nextState.boss,
      hp: 100,
      poise: 4,
      staggeredThisTurn: false,
      intent: [...IDLE_INTENT] as BattleState['boss']['intent'],
    },
    hand: makeHand(['iron_hammer_smite']),
  };
  const turn2Res = resolveTurn(turn2);
  assert.equal(turn2Res.nextState.player.transformedTurnsRemaining, 0);
  assert.equal(turn2Res.nextState.player.pain, 0);

  // Fallen Saintess Crown lowers maxPain to 18
  const crownState = makeNunBattle(103, [
    BLOOD_NUN_STARTER_RELIC_ID,
    'fallen_saintess_crown',
  ]);
  assert.equal(crownState.player.maxPain, 18);
});

test('Bloodstained Scourge reduces self-damage by 1 (min 1) while granting full Pain', () => {
  const state = makeNunBattle(104, ['bloodstained_scourge']);
  state.player.hp = 80;
  state.player.pain = 0;
  state.player.pos = 4;
  state.boss.pos = 6;
  state.hand = makeHand(['blood_scourge', 'blood_honing']);

  // blood_scourge raw self-dmg = 4 -> actual HP lost = 3, Pain gained = 4 * 2 = 8
  // blood_honing raw self-dmg = 1 x 4 -> min 1 each = 4 HP lost, Pain gained = 8
  let s = placeCardOnTimeline(state, state.hand[0].instanceId, 0);
  s = placeCardOnTimeline(s, s.hand[1].instanceId, 1);
  const res = resolveTurn(s);

  assert.equal(res.nextState.player.hp, 80 - 3 - 4);
  assert.equal(res.nextState.player.pain, 8 + 8);
});

test('Starter & Route 1 Blood Sacrifice cards work accurately', () => {
  // 1. bloodforged_maul (2-beat: Beat 1 self-dmg 5 + Super Armor, Beat 2 18 dmg 3 poise)
  const s1 = makeNunBattle(110, []);
  s1.player.pos = 4;
  s1.boss.pos = 5;
  s1.player.hp = 70;
  s1.boss.hp = 100;
  s1.boss.poise = 4;
  s1.hand = makeHand(['bloodforged_maul']);
  const r1 = resolveTurn(placeCardOnTimeline(s1, s1.hand[0].instanceId, 0));
  assert.equal(r1.nextState.player.hp, 65);
  assert.equal(r1.nextState.player.pain, 10);
  assert.equal(r1.nextState.boss.hp, 82);
  assert.equal(r1.turnRecord.beats[1].after.boss.poise, 1);

  // 2. bloodblade_parry: melee parry -> immune, -3 poise, +5 heal
  const s2 = makeNunBattle(111, []);
  s2.player.pos = 4;
  s2.boss.pos = 5;
  s2.player.hp = 50;
  s2.boss.poise = 4;
  s2.boss.intent = [
    BOSS_ACTIONS.frost_sweep,
    BOSS_ACTIONS.northern_cleave_charge,
    BOSS_ACTIONS.northern_cleave_charge,
    BOSS_ACTIONS.northern_cleave_charge,
  ];
  s2.hand = makeHand(['bloodblade_parry']);
  const r2 = resolveTurn(placeCardOnTimeline(s2, s2.hand[0].instanceId, 0));
  assert.equal(r2.nextState.player.hp, 55);
  assert.equal(r2.turnRecord.beats[0].after.boss.poise, 1);

  // 3. bloodletting_penance: +12 heal on stagger
  const s3 = makeNunBattle(112, []);
  s3.player.pos = 4;
  s3.boss.pos = 5;
  s3.player.hp = 50;
  s3.boss.hp = 100;
  s3.boss.poise = 2; // 2 poise damage -> stagger -> heal 12
  s3.hand = makeHand(['bloodletting_penance']);
  const r3 = resolveTurn(placeCardOnTimeline(s3, s3.hand[0].instanceId, 0));
  assert.ok(
    r3.turnRecord.beats[0].events.some(
      (e) => e.kind === 'stagger' && e.target === 'boss'
    )
  );
  assert.equal(r3.nextState.player.hp, 50 - 5 + 12);

  // 4. pain_transmutation: shield = turn HP lost, heals remaining shield at turn end
  const s4 = makeNunBattle(113, []);
  s4.player.pos = 3;
  s4.boss.pos = 8;
  s4.player.hp = 60;
  s4.hand = makeHand(['blood_scourge', 'pain_transmutation']);
  let p4 = placeCardOnTimeline(s4, s4.hand[0].instanceId, 0); // -4 HP
  p4 = placeCardOnTimeline(p4, p4.hand[1].instanceId, 1); // shield = 4 -> heals +4 at turn end
  const r4 = resolveTurn(p4);
  assert.equal(r4.nextState.player.hp, 60);

  // 5. ecstatic_flagellation (2 hits, each self-dmg 2 & 7 dmg 1 poise) + sacred_blood_reflux (6 + 4*2 = 14 heal)
  const s5 = makeNunBattle(114, []);
  s5.player.pos = 4;
  s5.boss.pos = 5;
  s5.player.hp = 50;
  s5.boss.hp = 100;
  s5.boss.poise = 4;
  s5.hand = makeHand(['ecstatic_flagellation', 'sacred_blood_reflux']);
  let p5 = placeCardOnTimeline(s5, s5.hand[0].instanceId, 0);
  p5 = placeCardOnTimeline(p5, p5.hand[1].instanceId, 1);
  const r5 = resolveTurn(p5);
  assert.equal(r5.nextState.boss.hp, 100 - 14);
  assert.equal(r5.turnRecord.beats[0].after.boss.poise, 2);
  // Lost 4 HP (2 damage instances), then healed 6 + 4*2 = 14 -> 50 - 4 + 14 = 60
  assert.equal(r5.nextState.player.hp, 60);

  // 6. eternal_penance: self-dmg X = remaining Pain to transform, gains X shield, triggers transform!
  const s6 = makeNunBattle(115, []);
  s6.player.pos = 4;
  s6.boss.pos = 6;
  s6.player.hp = 60;
  s6.player.pain = 15; // remaining = 10 -> deals 10 self-dmg (+20 Pain -> transform!), gains 10 shield
  s6.hand = makeHand(['eternal_penance']);
  const r6 = resolveTurn(placeCardOnTimeline(s6, s6.hand[0].instanceId, 0));
  assert.equal(r6.nextState.player.transformedTurnsRemaining, 1);
  // 60 - 10 (self-dmg) + 10 (transform heal) = 60
  assert.equal(r6.nextState.player.hp, 60);
});

test('Route 2 Sacred Relic Forge: crafting, hit-count scaling, component effects, living_reliquary, codex & liberation', () => {
  const s = makeNunBattle(120, []);
  s.player.pos = 4;
  s.boss.pos = 6;
  s.player.hp = 60;
  s.boss.hp = 150;
  s.boss.poise = 5;
  s.hand = makeHand([
    'blood_honing', // 4 self-dmg ticks -> damageTakenCount = 4 (+8 dmg, +1 poise)
    'holy_nail_mold', // +6 base dmg
    'chalice_mold', // self-dmg 3 (damageTakenCount = 5 -> +10 dmg, +1 poise), +6 heal, chalice (+10 heal on relic cast)
    'thorn_crown_mold', // ignore shield, +2 poise, kb 2 -> crafts Sacred Relic!
  ]);
  let p = placeCardOnTimeline(s, s.hand[0].instanceId, 0);
  p = placeCardOnTimeline(p, p.hand[1].instanceId, 1);
  p = placeCardOnTimeline(p, p.hand[2].instanceId, 2);
  p = placeCardOnTimeline(p, p.hand[3].instanceId, 3);
  const r = resolveTurn(p);

  assert.equal(r.nextState.sacredRelic?.crafted, true);
  assert.equal(r.nextState.sacredRelic?.components.length, 3);
  assert.equal(r.nextState.sacredRelic?.damageTakenCount, 5);
  // Bloodforged Sacred Relic should be retained in hand next turn!
  const relicCard = r.nextState.hand.find(
    (c) => c.defId === 'bloodforged_sacred_relic'
  );
  assert.ok(relicCard, 'bloodforged_sacred_relic should be retained in hand');

  // Test living_reliquary starts with 1 component and crafts at 2
  const lr = makeNunBattle(121, ['living_reliquary']);
  assert.equal(lr.sacredRelic?.components.length, 1);
  assert.equal(lr.sacredRelic?.requiredComponents, 2);
  assert.equal(lr.sacredRelic?.crafted, false);
  lr.player.pos = 4;
  lr.boss.pos = 6;
  lr.hand = makeHand(['reliquary_bell_mold']);
  const lrRes = resolveTurn(placeCardOnTimeline(lr, lr.hand[0].instanceId, 0));
  assert.equal(lrRes.nextState.sacredRelic?.crafted, true);
  assert.ok(
    lrRes.nextState.hand.some((c) => c.defId === 'bloodforged_sacred_relic')
  );

  // Test premature_liberation (double damage after craft) + bloodforged_codex (double cast)
  const s2 = makeNunBattle(122, []);
  s2.player.pos = 4;
  s2.boss.pos = 6;
  s2.boss.hp = 150;
  s2.boss.poise = 6;
  s2.sacredRelic = {
    components: ['blade', 'chalice', 'bell'],
    requiredComponents: 3,
    crafted: true,
    damageTakenCount: 0,
    damageMultiplier: 1,
    doubleNextCastThisTurn: false,
  };
  // Base 12 + blade 6 = 18; premature_liberation doubles -> 36; codex triggers twice -> 72 dmg!
  s2.hand = makeHand([
    'premature_liberation',
    'bloodforged_codex',
    'bloodforged_sacred_relic',
  ]);
  let p2 = placeCardOnTimeline(s2, s2.hand[0].instanceId, 0);
  p2 = placeCardOnTimeline(p2, p2.hand[1].instanceId, 1);
  p2 = placeCardOnTimeline(p2, p2.hand[2].instanceId, 2);
  const r2 = resolveTurn(p2);
  assert.equal(r2.nextState.sacredRelic?.damageMultiplier, 2);
  assert.equal(r2.nextState.boss.hp, 150 - 72);
});

test('Route 3 Sanctuary Crosses: 3-tile aura, knockback crash + cancel, blink, martyrdom proxy, retribution, colossal & carry execution, nailing_hammer', () => {
  // 1. Mercy Iron Cross 3-tile aura (cross tile & ±1) doubles self-dmg heal
  const s1 = makeNunBattle(130, []);
  s1.player.pos = 4;
  s1.boss.pos = 8;
  s1.player.hp = 50;
  s1.hand = makeHand(['mercy_iron_cross', 'blood_scourge']);
  let p1 = placeCardOnTimeline(s1, s1.hand[0].instanceId, 0); // places Mercy Cross at player's tile (4)
  p1 = placeCardOnTimeline(p1, p1.hand[1].instanceId, 1); // self-dmg 4 -> Mercy Cross heals +8 immediately!
  const r1 = resolveTurn(p1);
  assert.equal(r1.nextState.crosses?.length, 1);
  assert.equal(r1.nextState.crosses?.[0].kind, 'mercy');
  assert.equal(r1.nextState.player.hp, 50 - 4 + 8);

  // 2. Cross Crucifixion: knockback into friendly cross deals +12 bonus dmg & cancels enemy's next beat
  const s2 = makeNunBattle(131, []);
  s2.player.pos = 3;
  s2.boss.pos = 5;
  s2.boss.hp = 100;
  s2.boss.poise = 5;
  s2.crosses = [
    {
      id: 'cross_test_1',
      kind: 'iron',
      tile: 6,
      hp: 15,
      maxHp: 15,
      turnsRemaining: 3,
      beatCounter: 0,
      label: '铁十字',
    },
  ];
  s2.boss.intent = [
    BOSS_ACTIONS.northern_cleave_charge,
    BOSS_ACTIONS.frost_sweep, // beat 2 should be cancelled by cross crash!
    BOSS_ACTIONS.northern_cleave_charge,
    BOSS_ACTIONS.northern_cleave_charge,
  ];
  s2.hand = makeHand(['cross_crucifixion']);
  const r2 = resolveTurn(placeCardOnTimeline(s2, s2.hand[0].instanceId, 0));
  // 8 (base) + 12 (cross crash) = 20 dmg
  assert.equal(r2.nextState.boss.hp, 80);
  // Beat 2 enemy attack should have been cancelled -> player took 0 dmg
  assert.equal(r2.nextState.player.hp, 80);

  // 3. Martyrdom Proxy: cross absorbs self-damage while player still gains full Pain
  const s3 = makeNunBattle(132, []);
  s3.player.pos = 4;
  s3.boss.pos = 8;
  s3.player.hp = 60;
  s3.player.pain = 0;
  s3.crosses = [
    {
      id: 'cross_proxy',
      kind: 'judgment',
      tile: 7, // outside 1-tile self-dmg heal aura, pure proxy test
      hp: 15,
      maxHp: 15,
      turnsRemaining: 3,
      beatCounter: 0,
      label: '审判十字',
    },
  ];
  s3.hand = makeHand(['martyrdom_proxy', 'blood_scourge']);
  let p3 = placeCardOnTimeline(s3, s3.hand[0].instanceId, 0);
  p3 = placeCardOnTimeline(p3, p3.hand[1].instanceId, 1);
  const r3 = resolveTurn(p3);
  assert.equal(r3.nextState.player.hp, 60); // absorbed by cross!
  assert.equal(r3.nextState.player.pain, 8); // still gained 4 * 2 = 8 Pain!
  assert.equal(r3.nextState.crosses?.[0].hp, 11); // cross absorbed 4 dmg

  // 4. Sanctuary Blink: teleports onto cross tile, invulnerable, +1 next turn draw
  const s4 = makeNunBattle(133, []);
  s4.player.pos = 2;
  s4.boss.pos = 8;
  s4.crosses = [
    {
      id: 'cross_blink',
      kind: 'iron',
      tile: 6,
      hp: 15,
      maxHp: 15,
      turnsRemaining: 3,
      beatCounter: 0,
      label: '铁十字',
    },
  ];
  s4.hand = makeHand(['sanctuary_blink']);
  let p4 = placeCardOnTimeline(s4, s4.hand[0].instanceId, 0);
  p4 = updateSlotOption(p4, 0, { targetTile: 6 });
  const r4 = resolveTurn(p4);
  assert.equal(r4.nextState.player.pos, 6);
  assert.equal(r4.nextState.hand.length, 6); // 5 base + 1 bonus draw

  // 5. Carry Cross Execution + Nailing Hammer (+10 HP cross -> 25 HP -> Beat 1 25 shield, Beat 2 14 + 25 = 39 dmg + 12 death explosion!)
  const s5 = makeNunBattle(134, ['nailing_hammer']);
  s5.player.pos = 4;
  s5.boss.pos = 6;
  s5.boss.hp = 120;
  s5.boss.poise = 6;
  s5.hand = makeHand(['raise_iron_cross', 'carry_cross_execution']);
  let p5 = placeCardOnTimeline(s5, s5.hand[0].instanceId, 0); // places HP 25 iron cross at tile 4
  p5 = placeCardOnTimeline(p5, p5.hand[1].instanceId, 1); // Beat 2 uproot (25 shield), Beat 3 slam (14 + 25 = 39 dmg) & shatter
  const r5 = resolveTurn(p5);
  assert.equal(r5.nextState.crosses?.length, 0);
  assert.ok(r5.nextState.boss.hp <= 120 - 39);
});

test('Hero-aware reward pools, relic pools, and adapted expedition events', () => {
  const nunRewards = rollRewardChoices(42, 3, 'blood_nun').choices;
  assert.equal(nunRewards.length, 3);
  for (const id of nunRewards) {
    assert.ok(BLOOD_NUN_REWARD_POOL.includes(id));
  }

  // Spellblade never rolls Blood Nun relics; Blood Nun never rolls Spellblade-only relics
  for (let seed = 1; seed <= 40; seed++) {
    const sbRelic = rollUnownedRelic([], seed, 'spellblade').relicId;
    if (sbRelic) {
      assert.notEqual(RELIC_DEFINITIONS[sbRelic].heroId, 'blood_nun');
    }
    const bnRelic = rollUnownedRelic([], seed, 'blood_nun').relicId;
    if (bnRelic) {
      assert.notEqual(RELIC_DEFINITIONS[bnRelic].heroId, 'spellblade');
    }
  }

  // Event 6 Ghost Forge & Event 9 Frozen Battlefield adapt for Blood Oath Nun
  const ghostForge = getExpeditionEvent('mad_ghost_forge', 'blood_nun');
  assert.ok(ghostForge);
  assert.ok(ghostForge.options[0].label.includes('近战'));
  assert.ok(ghostForge.options[1].hint.includes('铁锤惩戒'));

  const bloodMeta = buildForgedSpellbladeMeta(
    { instanceId: 'f1', defId: 'iron_hammer_smite' },
    { instanceId: 'f2', defId: 'blood_scourge' },
    'blood_nun'
  );
  assert.equal(bloodMeta.isBloodForge, true);
  assert.equal(bloodMeta.damage, Math.ceil((6 + 11) * 0.8));

  const frozenEvent = getExpeditionEvent('frozen_ancient_battlefield', 'blood_nun');
  assert.ok(frozenEvent);
  assert.equal(
    frozenEvent.options[0].effects.chanceCardOrDamage?.cardDefId,
    'crimson_judgment_lance'
  );
});

test('Additional Blood Nun cards: judgment_cross, divine_retribution, colossal_tombstone, blood_communion, crimson_siphon, zealot_charge, martyr_brace', () => {
  // 1. Judgment Cross fires every 2 beats for 5 dmg, 1 poise within 1 tile
  const sj = makeNunBattle(140, []);
  sj.player.pos = 4;
  sj.boss.pos = 6;
  sj.boss.hp = 100;
  sj.boss.poise = 5;
  sj.hand = makeHand(['judgment_cross']);
  let pj = placeCardOnTimeline(sj, sj.hand[0].instanceId, 0);
  pj = updateSlotOption(pj, 0, { targetTile: 5 }); // adjacent to boss at 6
  const rj = resolveTurn(pj);
  // Placed beat 1 -> ticks on beat 2 & beat 4 -> 10 dmg total!
  assert.equal(rj.nextState.crosses?.length, 1);
  assert.equal(rj.nextState.boss.hp, 100 - 10);

  // 2. Divine Retribution: 8 dmg around target cross + 6 dmg per friendly cross
  const sd = makeNunBattle(141, []);
  sd.player.pos = 3;
  sd.boss.pos = 6;
  sd.boss.hp = 100;
  sd.boss.poise = 6;
  sd.crosses = [
    {
      id: 'c1',
      kind: 'iron',
      tile: 5, // adjacent to boss (6)
      hp: 15,
      maxHp: 15,
      turnsRemaining: 3,
      beatCounter: 0,
      label: '铁十字',
    },
    {
      id: 'c2',
      kind: 'iron',
      tile: 2,
      hp: 15,
      maxHp: 15,
      turnsRemaining: 3,
      beatCounter: 0,
      label: '铁十字',
    },
  ];
  sd.hand = makeHand(['divine_retribution']);
  let pd = placeCardOnTimeline(sd, sd.hand[0].instanceId, 0);
  pd = updateSlotOption(pd, 0, { targetTile: 5 });
  const rd = resolveTurn(pd);
  // 8 (target cross AoE) + 6 * 2 (two friendly crosses) = 20 dmg!
  assert.equal(rd.nextState.boss.hp, 100 - 20);

  // 3. Colossal Tombstone: Beat 1 self-dmg 10, Beat 2 slam 16 dmg 3 poise + leaves permanent HP 35 giant cross
  const sc = makeNunBattle(142, []);
  sc.player.pos = 4;
  sc.boss.pos = 6;
  sc.player.hp = 60;
  sc.boss.hp = 100;
  sc.boss.poise = 5;
  sc.hand = makeHand(['colossal_tombstone']);
  let pc = placeCardOnTimeline(sc, sc.hand[0].instanceId, 0);
  pc = updateSlotOption(pc, 0, { targetTile: 6 });
  const rc = resolveTurn(pc);
  assert.equal(rc.nextState.crosses?.length, 1);
  assert.equal(rc.nextState.crosses?.[0].kind, 'giant');
  assert.equal(rc.nextState.crosses?.[0].hp, 35);
  assert.equal(rc.nextState.crosses?.[0].turnsRemaining, null);
  // Boss slammed for 16 (pushed to 7, adjacent to giant cross at 6) + beat 2, 3, 4 giant cross aura (6 dmg each)
  assert.ok(rc.nextState.boss.hp <= 100 - 16);

  // 4. Crimson Siphon: 8 dmg, 1 poise, heal equal to damage dealt
  const ss = makeNunBattle(143, []);
  ss.player.pos = 4;
  ss.boss.pos = 6;
  ss.player.hp = 50;
  ss.boss.hp = 100;
  ss.hand = makeHand(['crimson_siphon']);
  const rs = resolveTurn(placeCardOnTimeline(ss, ss.hand[0].instanceId, 0));
  assert.equal(rs.nextState.boss.hp, 92);
  assert.equal(rs.nextState.player.hp, 58);

  // 5. Zealot Charge: self-dmg 2, moves up to 3 toward enemy, hits for 6 dmg 1 poise
  const sz = makeNunBattle(144, []);
  sz.player.pos = 2;
  sz.boss.pos = 6;
  sz.player.hp = 60;
  sz.boss.hp = 100;
  sz.hand = makeHand(['zealot_charge']);
  const rz = resolveTurn(placeCardOnTimeline(sz, sz.hand[0].instanceId, 0));
  assert.equal(rz.nextState.player.pos, 5);
  assert.equal(rz.nextState.player.hp, 58);
  assert.equal(rz.nextState.boss.hp, 94);

  // 6. Martyr Brace: +8 shield, +6 Pain when hit this beat
  const sm = makeNunBattle(145, []);
  sm.player.pos = 4;
  sm.boss.pos = 5;
  sm.player.hp = 60;
  sm.player.pain = 0;
  sm.boss.intent = [
    BOSS_ACTIONS.frost_sweep, // 12 dmg -> 8 blocked by shield, 4 HP lost (+4 Pain) + +6 Pain from martyr_brace = 10 Pain!
    BOSS_ACTIONS.northern_cleave_charge,
    BOSS_ACTIONS.northern_cleave_charge,
    BOSS_ACTIONS.northern_cleave_charge,
  ];
  sm.hand = makeHand(['martyr_brace']);
  const rm = resolveTurn(placeCardOnTimeline(sm, sm.hand[0].instanceId, 0));
  assert.equal(rm.nextState.player.pain, 10);
});
