import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADVANCED_REWARD_POOL,
  BOSS_ACTIONS,
  BOSS_MAX_HP,
  BOSS_PHASE1_POISE,
  BOSS_PHASE2_CURSE_SELF_DMG,
  BOSS_PHASE2_POISE,
  BOSS_PHASE2_THRESHOLD,
  CARD_DEFINITIONS,
  EXPEDITION_STAGE_ORDER,
  PLAYER_MAX_HP,
  PLAYER_MAX_POISE,
  buildStartingDeck,
} from './cards';
import { detectKeyMomentForBeat } from './cinematics';
import { computeFighterPose, resolvePlayerPoseActionId } from './fighterPose';
import { KEYWORD_GLOSSARY, getKeywordsForCard } from './keywords';
import {
  TUTORIAL_LESSONS,
  createTutorialBattle,
  evaluateTutorialLessonOutcome,
  evaluateTutorialLiveStatus,
} from './tutorial';
import {
  ENEMY_DIALOGUES,
  OPENING_MONOLOGUE_STANZAS,
  WORLD_LORE_PARAGRAPHS,
  WORLD_LORE_SUBTITLE,
  getOpeningDialogue,
  pickDialogueForBeat,
  summarizeBeatOutcome,
} from './lore';
import {
  addRewardCardToRun,
  computeTurnForecast,
  createInitialBattle,
  createInitialRun,
  isQuickcastReadyAtBeat,
  placeCardOnTimeline,
  placeFlaskOnTimeline,
  updateSlotOption,
  placeSidestepOnTimeline,
  resolveKnockback,
  resolveLinearMove,
  resolveTurn,
  rollRewardChoices,
  simulateAllGhostPreviews,
} from './engine';
import type { BattleState, CardInstance } from './types';

function makeHand(defs: Array<CardInstance['defId']>): CardInstance[] {
  return defs.map((defId, i) => ({ instanceId: `test_${defId}_${i}`, defId }));
}

const IDLE_INTENT = [
  BOSS_ACTIONS.northern_cleave_charge,
  BOSS_ACTIONS.northern_cleave_charge,
  BOSS_ACTIONS.northern_cleave_charge,
  BOSS_ACTIONS.northern_cleave_charge,
] as BattleState['boss']['intent'];

test('starting deck has exact 15 cards, advanced reward pool has 30 cards, expedition has 5 stages', () => {
  const deck = buildStartingDeck();
  assert.equal(deck.length, 15);
  assert.equal(ADVANCED_REWARD_POOL.length, 30);
  assert.equal(EXPEDITION_STAGE_ORDER.length, 5);
  assert.equal(EXPEDITION_STAGE_ORDER[4], 'northern_champion');

  const state = createInitialBattle(42);
  assert.equal(state.player.pos, 3);
  assert.equal(state.boss.pos, 7);
  assert.equal(state.player.hp, PLAYER_MAX_HP);
  assert.equal(state.player.poise, PLAYER_MAX_POISE);
  assert.equal(state.player.flaskCharges, 3);
  assert.equal(state.boss.hp, BOSS_MAX_HP);
  assert.equal(state.boss.poise, BOSS_PHASE1_POISE);
  assert.equal(state.hand.length, 5);
  assert.equal(state.drawPile.length, 10);
});

test('movement stops before opponent and boundaries, knockback wall slam deals +4 dmg and +1 poise', () => {
  assert.equal(resolveLinearMove(5, 1, 3, 7).endPos, 6);
  assert.equal(resolveLinearMove(2, -1, 3, 8).endPos, 1);

  const kbSafe = resolveKnockback(3, -1, 1, 7);
  assert.equal(kbSafe.endPos, 2);
  assert.equal(kbSafe.wallSlammed, false);

  const kbWall = resolveKnockback(1, -1, 1, 5);
  assert.equal(kbWall.endPos, 1);
  assert.equal(kbWall.wallSlammed, true);
});

test('elemental enchantments apply on swordplay and trigger wall slam', () => {
  let state = createInitialBattle(101);
  state = {
    ...state,
    player: { ...state.player, pos: 7, enchants: [] },
    boss: { ...state.boss, pos: 9, intent: IDLE_INTENT },
    hand: makeHand(['water_surge', 'slash']),
  };

  state = placeCardOnTimeline(state, state.hand[0].instanceId, 0);
  state = placeCardOnTimeline(state, state.hand[1].instanceId, 1);

  const { nextState, turnRecord } = resolveTurn(state);
  assert.equal(turnRecord.beats[0].after.boss.hp, BOSS_MAX_HP - 4);
  assert.deepEqual(turnRecord.beats[0].after.player.enchants, ['water']);
  assert.deepEqual(turnRecord.beats[1].after.player.enchants, []);
  assert.equal(turnRecord.beats[1].after.boss.hp, BOSS_MAX_HP - 4 - 6 - 4);
  assert.equal(turnRecord.beats[1].after.boss.poise, BOSS_PHASE1_POISE - 3);
  assert.equal(nextState.stats.wallSlams, 1);
});

test('Archetype 1: Stormfire Weave dual enchant + Arcane Greatslash doubles both thunder (+8) and fire (+4 burn)', () => {
  let state = createInitialBattle(201);
  state = {
    ...state,
    player: { ...state.player, pos: 5, enchants: [] },
    boss: { ...state.boss, pos: 7, intent: IDLE_INTENT },
    hand: makeHand(['stormfire_weave', 'arcane_greatslash']),
  };

  // Beat 1: Stormfire Weave (dist 2, 6 dmg + ['thunder', 'fire'])
  // Beat 2-3: Arcane Greatslash (12 base + 8 double thunder = 20 dmg, 2 poise, +4 burn!)
  state = placeCardOnTimeline(state, state.hand[0].instanceId, 0);
  state = placeCardOnTimeline(state, state.hand[1].instanceId, 1);

  const { turnRecord } = resolveTurn(state);
  assert.equal(turnRecord.beats[0].after.boss.hp, BOSS_MAX_HP - 6);
  assert.deepEqual(turnRecord.beats[0].after.player.enchants, ['thunder', 'fire']);
  // Beat 3: 12 + 8 = 20 strike dmg, then burn 4 ticks at end of beat 3 (-4 hp, burn 4->3)
  assert.equal(turnRecord.beats[2].after.boss.hp, BOSS_MAX_HP - 6 - 20 - 4);
  assert.equal(turnRecord.beats[2].after.boss.burn, 3);
  assert.equal(turnRecord.beats[2].after.boss.poise, BOSS_PHASE1_POISE - 2);
});

test('Archetype 1: Poise Earthshatter grants super armor on beat 1 and +2 bonus poise dmg when enchanted', () => {
  let state = createInitialBattle(202);
  state = {
    ...state,
    player: { ...state.player, pos: 4, poise: 1, enchants: ['earth'] },
    boss: {
      ...state.boss,
      pos: 6,
      intent: [
        BOSS_ACTIONS.frost_sweep, // Beat 1 hits player for 10 dmg, 1 poise (would stagger without super armor!)
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
      ],
    },
    hand: makeHand(['poise_earthshatter']),
  };

  state = placeCardOnTimeline(state, state.hand[0].instanceId, 0);
  const { turnRecord } = resolveTurn(state);

  // Beat 1: player took hit, super armor prevented poise drop to 0 -> NOT staggered!
  assert.equal(turnRecord.beats[0].after.player.staggeredThisTurn, false);
  assert.equal(turnRecord.beats[0].after.player.poise, 1);
  // Beat 2: dashes forward to 5, hits boss for 10 dmg, 2+2=4 poise, +5 earth shield!
  assert.equal(turnRecord.beats[1].playerCancelled, false);
  assert.equal(turnRecord.beats[1].after.player.pos, 5);
  assert.equal(turnRecord.beats[1].after.boss.poise, BOSS_PHASE1_POISE - 4);
  assert.equal(turnRecord.beats[1].after.player.shield, 5);
});

test('Archetype 2: Blink Gale Flash after sword backsteps 2 & draws +1 next turn; Starfall Thrust after magic gains +5 dmg & i-frames', () => {
  let state = createInitialBattle(203);
  state = {
    ...state,
    player: { ...state.player, pos: 5, enchants: [] },
    boss: {
      ...state.boss,
      pos: 7,
      intent: [
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.frost_sweep, // Beat 3 attacks player (who has Starfall Thrust i-frames!)
        BOSS_ACTIONS.northern_cleave_charge,
      ],
    },
    hand: makeHand(['slash', 'blink_gale_flash', 'starfall_thrust']),
  };

  state = placeCardOnTimeline(state, state.hand[0].instanceId, 0);
  state = placeCardOnTimeline(state, state.hand[1].instanceId, 1);
  state = placeCardOnTimeline(state, state.hand[2].instanceId, 2);

  const { nextState, turnRecord } = resolveTurn(state);
  // Beat 1: Slash hits (6 dmg)
  assert.equal(turnRecord.beats[0].after.boss.hp, BOSS_MAX_HP - 6);
  // Beat 2: Blink Gale Flash (5 dmg, wind enchant, backstep 5->3, bonusDrawNextTurn +1)
  assert.equal(turnRecord.beats[1].after.player.pos, 3);
  assert.equal(turnRecord.beats[1].after.player.bonusDrawNextTurn, 1);
  // Beat 3: Starfall Thrust after magic -> dashes 3->5, deals 7+5=12 dmg (wind enchant gives range 1..3 so dist 2 hits!), i-frames dodge Frost Sweep!
  assert.equal(turnRecord.beats[2].after.player.pos, 5);
  assert.equal(turnRecord.beats[2].after.player.hp, PLAYER_MAX_HP);
  assert.equal(turnRecord.beats[2].after.boss.hp, BOSS_MAX_HP - 6 - 5 - 12);
  // Next turn draws 5 + 1 = 6 cards!
  assert.equal(nextState.hand.length, 6);
});

test('Archetype 2: Arcane Quickcast after sword compresses next 2-beat card into 1-beat instant cast', () => {
  let state = createInitialBattle(204);
  state = {
    ...state,
    player: { ...state.player, pos: 4, enchants: [] },
    boss: { ...state.boss, pos: 7, intent: IDLE_INTENT },
    hand: makeHand(['slash', 'arcane_quickcast', 'thunder_strike']),
  };

  state = placeCardOnTimeline(state, state.hand[0].instanceId, 0); // Beat 1: sword
  state = placeCardOnTimeline(state, state.hand[1].instanceId, 1); // Beat 2: arcane_quickcast
  assert.equal(isQuickcastReadyAtBeat(state.timeline, 2), true);

  // Beat 3: 2-beat Thunder Strike compresses into 1 single beat (index 2 only, index 3 remains free)!
  state = placeCardOnTimeline(state, state.hand[2].instanceId, 2, { targetTile: 7 });
  assert.equal(state.timeline[2]?.quickcastCompressed, true);
  assert.equal(state.timeline[2]?.totalBeats, 1);
  assert.equal(state.timeline[3], null);

  const { turnRecord } = resolveTurn(state);
  // Beat 2 quickcast deals 6 dmg (dist 3 in 2..5); Beat 3 instant thunder strikes for 14 dmg + 3 poise!
  assert.equal(turnRecord.beats[1].after.boss.hp, BOSS_MAX_HP - 6);
  assert.equal(turnRecord.beats[2].after.boss.hp, BOSS_MAX_HP - 6 - 14);
  assert.equal(turnRecord.beats[2].after.boss.poise, BOSS_PHASE1_POISE - 3);
});

test('Archetype 3: Frost Sigil detonates 2 beats later across 3 tiles; Gravity Wave pulls enemy onto Ember Mine', () => {
  let state = createInitialBattle(205);
  state = {
    ...state,
    player: { ...state.player, pos: 3, enchants: [] },
    boss: { ...state.boss, pos: 7, intent: IDLE_INTENT },
    hand: makeHand(['frost_sigil', 'ember_mine', 'gravity_wave']),
  };

  // Beat 1: Frost Sigil at tile 6 (countdown=2, detonates end of beat 3 across tiles 5,6,7!)
  state = placeCardOnTimeline(state, state.hand[0].instanceId, 0, { targetTile: 6 });
  // Beat 2: Ember Mine at tile 5 (2 tiles in front of player at tile 3)
  state = placeCardOnTimeline(state, state.hand[1].instanceId, 1, { targetTile: 5 });
  // Beat 3: Gravity Wave (dist 4, hits for 6 dmg + 1 poise + fire enchant +2 burn, pulls boss 7->5 onto Ember Mine -> +10 dmg +3 burn!)
  // Then end of Beat 3: Frost Sigil detonates on [5,6,7] hitting boss at tile 5 for 12 dmg + 3 poise!
  state = placeCardOnTimeline(state, state.hand[2].instanceId, 2);

  const { turnRecord } = resolveTurn(state);
  assert.equal(turnRecord.beats[0].after.traps.length, 1);
  assert.equal(turnRecord.beats[1].after.traps.length, 2);
  // Beat 3 total boss damage: 6 (gravity) + 10 (ember mine) + 12 (frost sigil) + 5 (burn tick of 2+3=5) = 33!
  assert.equal(turnRecord.beats[2].after.boss.pos, 5);
  assert.equal(turnRecord.beats[2].after.boss.hp, BOSS_MAX_HP - 33);
  assert.equal(turnRecord.beats[2].after.boss.poise, BOSS_PHASE1_POISE - 5);
  assert.equal(turnRecord.beats[2].after.traps.length, 0);
});

test('Souls Trumps: Fatal Riposte executes staggered boss for 36 dmg; Shadow Vault crosses behind; Stonewall Counter blasts back 2 tiles', () => {
  // 1. Fatal Riposte on staggered boss (24 * 1.5 = 36 dmg!)
  let s1 = createInitialBattle(206);
  s1 = {
    ...s1,
    player: { ...s1.player, pos: 5 },
    boss: {
      ...s1.boss,
      pos: 6,
      poise: 3,
      intent: [
        BOSS_ACTIONS.frost_sweep,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
      ],
    },
    hand: makeHand(['parry_stance', 'fatal_riposte']),
  };
  s1 = placeCardOnTimeline(s1, s1.hand[0].instanceId, 0); // Parry breaks boss 3 poise -> staggered!
  s1 = placeCardOnTimeline(s1, s1.hand[1].instanceId, 1); // Fatal Riposte -> 24 * 1.5 = 36 dmg!
  const r1 = resolveTurn(s1);
  assert.equal(r1.turnRecord.beats[0].after.boss.staggeredThisTurn, true);
  assert.equal(r1.turnRecord.beats[1].after.boss.hp, BOSS_MAX_HP - 36);

  // 2. Shadow Vault crosses behind boss (5 -> 7 behind boss at 6) with i-frames
  let s2 = createInitialBattle(207);
  s2 = {
    ...s2,
    player: { ...s2.player, pos: 5 },
    boss: {
      ...s2.boss,
      pos: 6,
      intent: [
        BOSS_ACTIONS.northern_cleave_strike,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
      ],
    },
    hand: makeHand(['shadow_vault']),
  };
  s2 = placeCardOnTimeline(s2, s2.hand[0].instanceId, 0);
  const r2 = resolveTurn(s2);
  assert.equal(r2.turnRecord.beats[0].after.player.pos, 7);
  assert.equal(r2.turnRecord.beats[0].after.player.hp, PLAYER_MAX_HP);

  // 3. Stonewall Counter gives +10 shield, counter-blasts melee attacker back 2 tiles (+ wall slam if at 8->9!) and deals 6 counter dmg
  let s3 = createInitialBattle(208);
  s3 = {
    ...s3,
    player: { ...s3.player, pos: 7 },
    boss: {
      ...s3.boss,
      pos: 8,
      intent: [
        BOSS_ACTIONS.wild_chop, // 10 melee dmg absorbed by 10 shield!
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
      ],
    },
    hand: makeHand(['stonewall_counter']),
  };
  s3 = placeCardOnTimeline(s3, s3.hand[0].instanceId, 0);
  const r3 = resolveTurn(s3);
  assert.equal(r3.turnRecord.beats[0].after.player.hp, PLAYER_MAX_HP);
  assert.equal(r3.turnRecord.beats[0].after.boss.pos, 9);
  // Boss took 6 counter dmg + 4 wall slam = 10 dmg, and 1 wall slam poise!
  assert.equal(r3.turnRecord.beats[0].after.boss.hp, BOSS_MAX_HP - 10);
  assert.equal(r3.turnRecord.beats[0].after.boss.poise, BOSS_PHASE1_POISE - 1);
});

test('roguelike run rolls 3 distinct reward cards, adds chosen card to deck, and advances stage', () => {
  const run = createInitialRun('expedition', 777);
  assert.equal(run.stageIndex, 0);
  assert.equal(run.masterDeck.length, 15);

  const rolled = rollRewardChoices(run.rngState, 3);
  assert.equal(rolled.choices.length, 3);
  assert.equal(new Set(rolled.choices).size, 3);

  const nextRun = addRewardCardToRun(run, rolled.choices[0]);
  assert.equal(nextRun.masterDeck.length, 16);
  assert.equal(nextRun.stageIndex, 1);

  const skippedRun = addRewardCardToRun(nextRun, null);
  assert.equal(skippedRun.masterDeck.length, 16);
  assert.equal(skippedRun.stageIndex, 2);
});

test('elemental flask, empty beat poise, phase 2 transition, and ghost preview stay intact', () => {
  let state = createInitialBattle(105);
  state = {
    ...state,
    player: { ...state.player, hp: 40, poise: 1, pos: 3 },
    boss: { ...state.boss, pos: 8, hp: 82, intent: IDLE_INTENT },
    hand: makeHand(['slash']),
  };
  state = placeFlaskOnTimeline(state, 0);
  state = placeSidestepOnTimeline(state, state.hand[0].instanceId, 3, 1);
  const { nextState, turnRecord } = resolveTurn(state);
  assert.equal(turnRecord.beats[1].after.player.hp, 65);
  assert.equal(turnRecord.beats[2].after.player.poise, 2);
  assert.equal(turnRecord.beats[3].after.player.pos, 4);
  assert.equal(nextState.player.flaskCharges, 2);

  // Boss Phase 2 check
  let p2s = createInitialBattle(106);
  p2s = {
    ...p2s,
    player: { ...p2s.player, pos: 5 },
    boss: { ...p2s.boss, hp: BOSS_PHASE2_THRESHOLD + 4, pos: 6, intent: IDLE_INTENT },
    hand: makeHand(['slash']),
  };
  p2s = placeCardOnTimeline(p2s, p2s.hand[0].instanceId, 0);
  const { nextState: p2Next, turnRecord: p2Rec } = resolveTurn(p2s);
  assert.equal(p2Rec.phaseChangedTo2, true);
  assert.equal(p2Next.boss.phase, 2);
  assert.equal(p2Next.boss.maxPoise, BOSS_PHASE2_POISE);

  const p2Turn = resolveTurn({
    ...p2Next,
    boss: { ...p2Next.boss, hp: 70, pos: 6, intent: IDLE_INTENT },
  });
  assert.equal(p2Turn.nextState.boss.hp, 70 - BOSS_PHASE2_CURSE_SELF_DMG);

  const previews = simulateAllGhostPreviews(createInitialBattle(107));
  assert.equal(previews[0].bossPosAfter, 5);
});

test('Super armor takes ZERO poise damage; shield blocks poise damage unless overflowed (both player and enemy)', () => {
  // 1. Super armor (poise_earthshatter enchanted Beat 1) takes 0 poise damage from 2-poise heavy cleave
  let saState = createInitialBattle(301);
  saState = {
    ...saState,
    player: { ...saState.player, pos: 5, poise: 3, enchants: ['thunder'] },
    boss: {
      ...saState.boss,
      pos: 6,
      intent: [
        BOSS_ACTIONS.northern_cleave_strike, // 16 dmg, 2 poise
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
      ],
    },
    hand: makeHand(['poise_earthshatter']),
  };
  saState = placeCardOnTimeline(saState, saState.hand[0].instanceId, 0);
  const saRes = resolveTurn(saState);
  assert.equal(saRes.turnRecord.beats[0].after.player.poise, 3); // Unchanged! 0 poise lost!

  // 2. Player Shield absorbs full hit (10 dmg into 10 shield -> 0 overflow -> 0 poise lost!)
  let blockState = createInitialBattle(302);
  blockState = {
    ...blockState,
    player: { ...blockState.player, pos: 5, poise: 3 },
    boss: {
      ...blockState.boss,
      pos: 6,
      intent: [
        BOSS_ACTIONS.wild_chop, // 10 dmg, 1 poise
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
      ],
    },
    hand: makeHand(['stonewall_counter']), // +10 shield
  };
  blockState = placeCardOnTimeline(blockState, blockState.hand[0].instanceId, 0);
  const blockRes = resolveTurn(blockState);
  assert.equal(blockRes.turnRecord.beats[0].after.player.hp, PLAYER_MAX_HP);
  assert.equal(blockRes.turnRecord.beats[0].after.player.poise, 3); // 0 poise lost!

  // 3. Player Shield OVERFLOWED (10 dmg into 8 shield -> 2 overflow HP -> 1 poise lost!)
  let overState = createInitialBattle(303);
  overState = {
    ...overState,
    player: { ...overState.player, pos: 5, poise: 3 },
    boss: {
      ...overState.boss,
      pos: 6,
      intent: [
        BOSS_ACTIONS.wild_chop, // 10 dmg, 1 poise
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
      ],
    },
    hand: makeHand(['shield_guard']), // +8 shield
  };
  overState = placeCardOnTimeline(overState, overState.hand[0].instanceId, 0);
  const overRes = resolveTurn(overState);
  assert.equal(overRes.turnRecord.beats[0].after.player.hp, PLAYER_MAX_HP - 2);
  assert.equal(overRes.turnRecord.beats[0].after.player.poise, 2); // Overflow dealt 1 poise!

  // 4. Enemy Shield absorbs full hit (6 dmg Slash into 6 shield -> 0 enemy poise lost!)
  let enemyShieldState = createInitialBattle(304, { enemyId: 'winter_lancer' });
  enemyShieldState = {
    ...enemyShieldState,
    player: { ...enemyShieldState.player, pos: 5 },
    boss: {
      ...enemyShieldState.boss,
      pos: 6,
      intent: [
        BOSS_ACTIONS.shield_brace, // +6 shield
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
      ],
    },
    hand: makeHand(['slash']), // 6 dmg, 1 poise
  };
  enemyShieldState = placeCardOnTimeline(enemyShieldState, enemyShieldState.hand[0].instanceId, 0);
  const enemyShieldRes = resolveTurn(enemyShieldState);
  assert.equal(enemyShieldRes.turnRecord.beats[0].after.boss.poise, enemyShieldState.boss.maxPoise);
});

test('Bidirectional dash_step and pass-through movement cards cross opponent and turn around', () => {
  // 1. dash_step can move LEFT (away from opponent)
  let sLeft = createInitialBattle(310);
  sLeft = {
    ...sLeft,
    player: { ...sLeft.player, pos: 5 },
    boss: { ...sLeft.boss, pos: 7, intent: IDLE_INTENT },
    hand: makeHand(['dash_step']),
  };
  sLeft = placeCardOnTimeline(sLeft, sLeft.hand[0].instanceId, 0, { direction: -1 });
  const rLeft = resolveTurn(sLeft);
  assert.equal(rLeft.turnRecord.beats[0].after.player.pos, 2);

  // 2. dash_step RIGHT passes through opponent at tile 5 (3 -> 6) and turns player facing left (-1)
  let sPass = createInitialBattle(311);
  sPass = {
    ...sPass,
    player: { ...sPass.player, pos: 3 },
    boss: { ...sPass.boss, pos: 5, intent: IDLE_INTENT },
    hand: makeHand(['dash_step']),
  };
  sPass = placeCardOnTimeline(sPass, sPass.hand[0].instanceId, 0, { direction: 1 });
  const rPass = resolveTurn(sPass);
  assert.equal(rPass.turnRecord.beats[0].after.player.pos, 6);
  assert.equal(rPass.turnRecord.beats[0].after.player.facing, -1);

  // 3. roll RIGHT (2 tiles) from 4 passes through boss at 5 -> lands on 6 and faces left (-1)
  let sRoll = createInitialBattle(312);
  sRoll = {
    ...sRoll,
    player: { ...sRoll.player, pos: 4 },
    boss: { ...sRoll.boss, pos: 5, intent: IDLE_INTENT },
    hand: makeHand(['roll']),
  };
  sRoll = placeCardOnTimeline(sRoll, sRoll.hand[0].instanceId, 0, { direction: 1 });
  const rRoll = resolveTurn(sRoll);
  assert.equal(rRoll.turnRecord.beats[0].after.player.pos, 6);
  assert.equal(rRoll.turnRecord.beats[0].after.player.facing, -1);

  // 4. roll RIGHT (2 tiles) from 3 with boss at 5 cannot clear past 5 -> stops at 4
  let sStop = createInitialBattle(313);
  sStop = {
    ...sStop,
    player: { ...sStop.player, pos: 3 },
    boss: { ...sStop.boss, pos: 5, intent: IDLE_INTENT },
    hand: makeHand(['roll']),
  };
  sStop = placeCardOnTimeline(sStop, sStop.hand[0].instanceId, 0, { direction: 1 });
  const rStop = resolveTurn(sStop);
  assert.equal(rStop.turnRecord.beats[0].after.player.pos, 4);
  assert.equal(rStop.turnRecord.beats[0].after.player.facing, 1);
});

test('Enemy charged attacks stay locked in original direction; normal attacks turn around to hit player', () => {
  // 1. Charged attack (`northern_cleave_charge` -> `northern_cleave_strike`):
  // Player crosses behind Boss via `dash_step` on Beat 2 (no i-frames!) -> Boss still cleaves LEFT and MISSES!
  let charged = createInitialBattle(320);
  charged = {
    ...charged,
    player: { ...charged.player, pos: 4 },
    boss: {
      ...charged.boss,
      pos: 5,
      intent: [
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_strike,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
      ],
    },
    hand: makeHand(['dash_step']),
  };
  charged = placeCardOnTimeline(charged, charged.hand[0].instanceId, 1, { direction: 1 });

  // Ghost preview must also show boss danger tiles staying on [3, 4] (left side) while player lands at 7!
  const previews = simulateAllGhostPreviews(charged);
  assert.equal(previews[1].playerPosAfter, 7);
  assert.equal(previews[1].bossFacing, -1);
  assert.deepEqual(previews[1].bossDangerTiles, [4, 3]);

  const cRes = resolveTurn(charged);
  assert.equal(cRes.turnRecord.beats[1].afterMove.boss.facing, -1);
  assert.equal(cRes.turnRecord.beats[1].after.player.pos, 7);
  assert.equal(cRes.turnRecord.beats[1].after.player.hp, PLAYER_MAX_HP); // Completely dodged!
  // After charged strike completes, boss turns around to face player (+1)
  assert.equal(cRes.turnRecord.beats[1].after.boss.facing, 1);

  // 2. Charged rush (`savage_charge_windup` -> `savage_charge_rush`):
  // Player crosses behind Boss on Beat 2 -> Boss STILL rushes LEFT (5->2), NOT turning around to rush right!
  let rush = createInitialBattle(321);
  rush = {
    ...rush,
    player: { ...rush.player, pos: 4 },
    boss: {
      ...rush.boss,
      pos: 5,
      intent: [
        BOSS_ACTIONS.savage_charge_windup,
        BOSS_ACTIONS.savage_charge_rush,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
      ],
    },
    hand: makeHand(['dash_step']),
  };
  rush = placeCardOnTimeline(rush, rush.hand[0].instanceId, 1, { direction: 1 });
  const rushRes = resolveTurn(rush);
  assert.equal(rushRes.turnRecord.beats[1].after.boss.pos, 2); // Rushed left!
  assert.equal(rushRes.turnRecord.beats[1].after.player.pos, 7);
  assert.equal(rushRes.turnRecord.beats[1].after.player.hp, PLAYER_MAX_HP);

  // 3. Normal 1-beat attack (`frost_sweep`):
  // Player uses `dash_step` (+3 right, no i-frames) from 4 -> 7 behind Boss at 5 ->
  // Boss TURNS AROUND (+1) and strikes [6, 7], hitting player at 7!
  let normal = createInitialBattle(322);
  normal = {
    ...normal,
    player: { ...normal.player, pos: 4 },
    boss: {
      ...normal.boss,
      pos: 5,
      intent: [
        BOSS_ACTIONS.frost_sweep,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
      ],
    },
    hand: makeHand(['dash_step']),
  };
  normal = placeCardOnTimeline(normal, normal.hand[0].instanceId, 0, { direction: 1 });
  const nRes = resolveTurn(normal);
  assert.equal(nRes.turnRecord.beats[0].afterMove.boss.facing, 1); // Turned around!
  assert.equal(nRes.turnRecord.beats[0].after.player.pos, 7);
  assert.equal(nRes.turnRecord.beats[0].after.player.hp, PLAYER_MAX_HP - 12); // Hit!
});

test('Redesigned Rime Necromancer: tile-1 blind spot on rime_surge, parryable bone_scythe, locked blizzard_burst', () => {
  let necro = createInitialBattle(330, { enemyId: 'rime_necromancer' });
  assert.equal(necro.boss.maxHp, 72);
  assert.equal(necro.boss.maxPoise, 4);

  // Pattern 1: rime_surge (2~4 blind spot at 1), bone_scythe (melee parryable), blizzard_chant (lock), blizzard_burst (1~5 locked!)
  necro = {
    ...necro,
    player: { ...necro.player, pos: 5 },
    boss: { ...necro.boss, pos: 6 },
    hand: makeHand(['parry_stance', 'dash_step']),
  };
  // Beat 1: Player stands at 5 (dist 1 from necro at 6) -> rime_surge (range 2~4) MISSES!
  // Beat 2: Player uses parry_stance -> parries bone_scythe (-3 poise on necro!)
  // Beat 3: blizzard_chant locks left (-1)
  // Beat 4: Player uses dash_step right -> crosses behind necro to tile 8 -> blizzard_burst fires left and MISSES!
  necro = placeCardOnTimeline(necro, necro.hand[0].instanceId, 1);
  necro = placeCardOnTimeline(necro, necro.hand[1].instanceId, 3, { direction: 1 });

  const res = resolveTurn(necro);
  assert.equal(res.turnRecord.beats[0].after.player.hp, PLAYER_MAX_HP); // Blind spot dodged!
  assert.equal(res.turnRecord.beats[1].after.boss.poise, 1); // Parried 4 -> 1!
  assert.equal(res.turnRecord.beats[3].after.player.pos, 8);
  assert.equal(res.turnRecord.beats[3].after.player.hp, PLAYER_MAX_HP); // Locked beam whiffed!
});

test('Frost Archer leap-behind (踏雪翻越): vaults behind close player, triggers mines behind player, retreats away when far', () => {
  // 1. Player is close (pos 5, archer at 7 -> dist 2): archer leaps behind player to 3 (2 tiles behind)!
  let closeState = createInitialBattle(340, { enemyId: 'frost_archer' });
  closeState = {
    ...closeState,
    player: { ...closeState.player, pos: 5 },
    boss: {
      ...closeState.boss,
      pos: 7,
      intent: [
        BOSS_ACTIONS.archer_retreat,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
      ],
    },
    hand: makeHand(['slash']),
  };

  // Ghost preview accurately predicts archer leaping behind to tile 3
  const previews = simulateAllGhostPreviews(closeState);
  assert.equal(previews[0].bossPosAfter, 3);

  const closeRes = resolveTurn(closeState);
  assert.equal(closeRes.turnRecord.beats[0].after.boss.pos, 3);
  assert.equal(closeRes.turnRecord.beats[0].after.boss.facing, 1);
  assert.equal(closeRes.turnRecord.beats[0].after.player.facing, -1);

  // 2. Player near left edge (pos 2, archer at 3 -> dist 1): 2 tiles behind (0) is OOB, so archer lands 1 tile behind at 1!
  let edgeState = createInitialBattle(341, { enemyId: 'frost_archer' });
  edgeState = {
    ...edgeState,
    player: { ...edgeState.player, pos: 2 },
    boss: {
      ...edgeState.boss,
      pos: 3,
      intent: [
        BOSS_ACTIONS.archer_retreat,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
      ],
    },
    hand: makeHand(['slash']),
  };
  const edgeRes = resolveTurn(edgeState);
  assert.equal(edgeRes.turnRecord.beats[0].after.boss.pos, 1);

  // 3. Ember Mine placed behind player at tile 3: archer leaps from 6 over player at 5 -> lands on 3 -> detonates mine (10 dmg + 3 burn)!
  let mineState = createInitialBattle(342, { enemyId: 'frost_archer' });
  mineState = {
    ...mineState,
    player: { ...mineState.player, pos: 5 },
    boss: {
      ...mineState.boss,
      pos: 6,
      intent: [
        BOSS_ACTIONS.archer_retreat,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
      ],
    },
    traps: [{ id: 'mine_behind', kind: 'ember_mine', tile: 3, countdown: 0, owner: 'player' }],
    hand: makeHand(['slash']),
  };
  const mineRes = resolveTurn(mineState);
  assert.equal(mineRes.turnRecord.beats[0].after.boss.pos, 3);
  assert.equal(mineRes.turnRecord.beats[0].after.boss.hp, mineState.boss.maxHp - 10 - 3); // 10 mine + 3 end-of-beat burn tick
  assert.equal(mineRes.turnRecord.beats[0].after.boss.burn, 2);
  assert.equal(mineRes.turnRecord.beats[0].after.traps.length, 0);

  // 4. Player is far (pos 2, archer at 6 -> dist 4 > 2): archer retreats away 2 tiles to 8!
  let farState = createInitialBattle(343, { enemyId: 'frost_archer' });
  farState = {
    ...farState,
    player: { ...farState.player, pos: 2 },
    boss: {
      ...farState.boss,
      pos: 6,
      intent: [
        BOSS_ACTIONS.archer_retreat,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
        BOSS_ACTIONS.northern_cleave_charge,
      ],
    },
    hand: makeHand(['slash']),
  };
  const farRes = resolveTurn(farState);
  assert.equal(farRes.turnRecord.beats[0].after.boss.pos, 8);
});

test('Card keyword glossary provides contextual tips for every card definition', () => {
  const allIds = Object.keys(CARD_DEFINITIONS) as Array<keyof typeof CARD_DEFINITIONS>;
  for (const id of allIds) {
    const tips = getKeywordsForCard(id);
    assert.ok(tips.length >= 1, `Expected at least 1 keyword tip for card ${id}`);
  }

  const fireTips = getKeywordsForCard('fireball').map((k) => k.id);
  assert.ok(fireTips.includes('enchant_fire'));
  assert.ok(fireTips.includes('burn'));

  const shieldTips = getKeywordsForCard('shield_guard').map((k) => k.id);
  assert.ok(shieldTips.includes('shield'));
  assert.ok(shieldTips.includes('knockback_immune'));

  const earthTips = getKeywordsForCard('earth_spike').map((k) => k.id);
  assert.ok(earthTips.includes('enchant_earth'));
  assert.ok(earthTips.includes('shield'));

  const dashTips = getKeywordsForCard('dash_step').map((k) => k.id);
  assert.ok(dashTips.includes('pass_through'));

  const greatslashTips = getKeywordsForCard('arcane_greatslash').map((k) => k.id);
  assert.ok(greatslashTips.includes('enchant_thunder'));
  assert.ok(greatslashTips.includes('enchant_fire'));
  assert.ok(greatslashTips.includes('enchant_water'));
  assert.ok(greatslashTips.includes('enchant_wind'));
  assert.ok(greatslashTips.includes('enchant_earth'));

  // Every card must have zero parenthetical text in description or shortTag
  const parenRegex = /[()（）]/;
  for (const id of allIds) {
    const def = CARD_DEFINITIONS[id];
    assert.equal(parenRegex.test(def.description), false, `Card ${id} description still has parentheses: ${def.description}`);
    assert.equal(parenRegex.test(def.shortTag), false, `Card ${id} shortTag still has parentheses: ${def.shortTag}`);
  }

  // Mechanism tips must never mention specific card names
  const allCardNames = allIds.map((id) => CARD_DEFINITIONS[id].name);
  for (const tip of Object.values(KEYWORD_GLOSSARY)) {
    for (const cardName of allCardNames) {
      assert.equal(
        tip.title.includes(cardName) || tip.summary.includes(cardName),
        false,
        `Keyword tip ${tip.id} must not mention card name "${cardName}"`
      );
    }
  }
});

test('Opening monologue is hero-agnostic and all 5 enemies have full dialogue sets & beat summaries', () => {
  const fullLore = `${WORLD_LORE_SUBTITLE}\n${WORLD_LORE_PARAGRAPHS.join('\n')}`;
  assert.equal(OPENING_MONOLOGUE_STANZAS.length, 5);
  assert.ok(fullLore.includes('是的，确实如此……'));
  assert.ok(fullLore.includes('死亡早已遗忘了这片土地。'));
  assert.ok(fullLore.includes('英灵殿'));
  assert.ok(fullLore.includes('无名的行者'));
  assert.ok(fullLore.includes('去见证这场迟来的终结'));
  assert.equal(fullLore.includes('魔剑士'), false, 'Opening monologue must not mention 魔剑士');

  for (const enemyId of EXPEDITION_STAGE_ORDER) {
    const set = ENEMY_DIALOGUES[enemyId];
    assert.ok(set, `Missing dialogue set for ${enemyId}`);
    assert.ok(set.opening.length > 5);
    assert.ok(set.attackLines.length >= 2);
    assert.ok(set.staggerLines.length >= 2);
    assert.ok(set.defeatLine.length > 5);
    assert.ok(set.victoryLine.length > 5);
    const open = getOpeningDialogue(enemyId);
    assert.equal(open.trigger, 'opening');
  }

  // Verify beat summary and dialogue selection on a real resolved beat
  let s = createInitialBattle(350, { enemyId: 'winter_lancer' });
  s = {
    ...s,
    player: { ...s.player, pos: 5 },
    boss: { ...s.boss, pos: 6, poise: 1 },
    hand: makeHand(['slash']),
  };
  s = placeCardOnTimeline(s, s.hand[0].instanceId, 0);
  const { turnRecord } = resolveTurn(s);
  const beat0 = turnRecord.beats[0];
  const dlg = pickDialogueForBeat('winter_lancer', beat0, false, false, false);
  assert.equal(dlg?.trigger, 'stagger');
  const summary = summarizeBeatOutcome(beat0, '凛冬枪兵');
  assert.ok(summary.some((item) => item.text.includes('挥剑')));
  assert.ok(summary.some((item) => item.text.includes('破防')));
});

test('computeTurnForecast predicts exact damage, poise break, heal, lethal, and per-beat positions', () => {
  // 1. Damage + poise break + movement position forecast
  let s = createInitialBattle(401, { enemyId: 'winter_lancer' });
  s = {
    ...s,
    player: { ...s.player, pos: 3, hp: 50, enchants: ['thunder'] },
    boss: {
      ...s.boss,
      pos: 6,
      hp: 30,
      poise: 1,
      intent: [
        BOSS_ACTIONS.spear_advance, // moves 6 -> 4
        BOSS_ACTIONS.spear_thrust,  // cancelled if staggered on Beat 1
        BOSS_ACTIONS.shield_brace,
        BOSS_ACTIONS.spear_thrust,
      ],
    },
    hand: makeHand(['slash', 'slash']),
  };
  // Beat 1: thunder-enchanted slash (6 + 4 = 10 dmg, 1 poise -> staggers lancer at Beat 1!)
  // Beat 2: slash against staggered lancer (6 * 1.5 = 9 dmg!)
  s = placeCardOnTimeline(s, s.hand[0].instanceId, 0);
  s = placeCardOnTimeline(s, s.hand[1].instanceId, 1);

  const forecast = computeTurnForecast(s);
  const actual = resolveTurn(s);

  assert.equal(forecast.bossTotalDmgDealt, 19);
  assert.equal(forecast.bossEndHp, actual.turnRecord.finalBoss.hp);
  assert.equal(forecast.bossStaggeredAtBeat, 0);
  assert.equal(forecast.bossWillDie, false);
  assert.equal(forecast.playerTotalDmgTaken, 0);
  assert.equal(forecast.perBeat[0].bossPosBefore, 6);
  assert.equal(forecast.perBeat[0].bossPosAfter, 4);
  assert.equal(forecast.perBeat[0].dmgToBoss, 10);
  assert.equal(forecast.perBeat[0].bossStaggersHere, true);
  assert.equal(forecast.perBeat[1].dmgToBoss, 9);
  assert.equal(forecast.perBeat[1].bossCancelled, true);

  // 2. Flask heal & lethal kill check
  let healState = createInitialBattle(402, { enemyId: 'winter_lancer' });
  healState = {
    ...healState,
    player: { ...healState.player, pos: 1, hp: 40 },
    boss: { ...healState.boss, pos: 8, hp: 6, intent: IDLE_INTENT },
    hand: makeHand([]),
  };
  healState = placeFlaskOnTimeline(healState, 0); // Beat 1 raise, Beat 2 +25 HP
  const healForecast = computeTurnForecast(healState);
  assert.equal(healForecast.playerTotalHealed, 25);
  assert.equal(healForecast.playerNetHpDelta, 25);
  assert.equal(healForecast.perBeat[1].healPlayer, 25);

  let lethalState = createInitialBattle(403, { enemyId: 'winter_lancer' });
  lethalState = {
    ...lethalState,
    player: { ...lethalState.player, pos: 5 },
    boss: { ...lethalState.boss, pos: 6, hp: 6, intent: IDLE_INTENT },
    hand: makeHand(['slash']),
  };
  lethalState = placeCardOnTimeline(lethalState, lethalState.hand[0].instanceId, 0);
  const lethalForecast = computeTurnForecast(lethalState);
  assert.equal(lethalForecast.bossWillDie, true);
  assert.equal(lethalForecast.perBeat.length, 1);
  assert.equal(lethalForecast.perBeat[0].bossDiesHere, true);
});

test('Card balance updates: water_surge poise, gale_blade optional backstep, shadow_vault 1~2/+4, arcane_greatslash step+12, gravity_wave 1~4, ember_mine poise', () => {
  // 1. water_surge deals 1 poise damage
  let ws = createInitialBattle(501, { enemyId: 'winter_lancer' });
  ws = {
    ...ws,
    player: { ...ws.player, pos: 4 },
    boss: { ...ws.boss, pos: 6, poise: 4, intent: IDLE_INTENT },
    hand: makeHand(['water_surge']),
  };
  ws = placeCardOnTimeline(ws, ws.hand[0].instanceId, 0);
  const wsRes = resolveTurn(ws);
  assert.equal(wsRes.turnRecord.beats[0].after.boss.poise, 3);
  assert.equal(wsRes.turnRecord.beats[0].after.boss.hp, ws.boss.maxHp - 4);

  // 2. gale_blade optional 1-tile backstep on hit (enabled vs disabled)
  let gbBack = createInitialBattle(502, { enemyId: 'winter_lancer' });
  gbBack = {
    ...gbBack,
    player: { ...gbBack.player, pos: 3 },
    boss: { ...gbBack.boss, pos: 6, intent: IDLE_INTENT },
    hand: makeHand(['gale_blade']),
  };
  gbBack = placeCardOnTimeline(gbBack, gbBack.hand[0].instanceId, 0, { backstepOnHit: true });
  const gbBackPreview = simulateAllGhostPreviews(gbBack);
  assert.equal(gbBackPreview[0].playerPosAfter, 2);
  const gbBackRes = resolveTurn(gbBack);
  assert.equal(gbBackRes.turnRecord.beats[0].after.player.pos, 2);

  let gbStay = placeCardOnTimeline(gbBack, gbBack.hand[0].instanceId, 0, { backstepOnHit: false });
  const gbStayPreview = simulateAllGhostPreviews(gbStay);
  assert.equal(gbStayPreview[0].playerPosAfter, 3);
  const gbStayRes = resolveTurn(gbStay);
  assert.equal(gbStayRes.turnRecord.beats[0].after.player.pos, 3);

  // 3. shadow_vault from distance 2 vaults behind boss (+1 tile past boss) AND buffs next attack +4 dmg
  let sv = createInitialBattle(503, { enemyId: 'winter_lancer' });
  sv = {
    ...sv,
    player: { ...sv.player, pos: 3 },
    boss: { ...sv.boss, pos: 5, intent: IDLE_INTENT }, // distance = 2
    hand: makeHand(['shadow_vault', 'slash']),
  };
  sv = placeCardOnTimeline(sv, sv.hand[0].instanceId, 0);
  sv = placeCardOnTimeline(sv, sv.hand[1].instanceId, 1);
  const svRes = resolveTurn(sv);
  assert.equal(svRes.turnRecord.beats[0].after.player.pos, 6); // Vaulted from 3 over 5 to 6!
  assert.equal(svRes.turnRecord.beats[0].after.player.facing, -1);
  // Beat 2 slash: base 6 + 4 shadow_vault bonus = 10 dmg!
  assert.equal(svRes.turnRecord.beats[1].after.boss.hp, sv.boss.maxHp - 10);

  // 4. arcane_greatslash Beat 2 steps forward 1 tile and deals 12 dmg
  let ag = createInitialBattle(504, { enemyId: 'winter_lancer' });
  ag = {
    ...ag,
    player: { ...ag.player, pos: 3 },
    boss: { ...ag.boss, pos: 6, intent: IDLE_INTENT }, // dist 3 before step -> dist 2 after 1-tile step!
    hand: makeHand(['arcane_greatslash']),
  };
  ag = placeCardOnTimeline(ag, ag.hand[0].instanceId, 0);
  const agRes = resolveTurn(ag);
  assert.equal(agRes.turnRecord.beats[0].after.player.pos, 3); // Beat 1 windup does not step
  assert.equal(agRes.turnRecord.beats[1].after.player.pos, 4); // Beat 2 steps 3 -> 4
  assert.equal(agRes.turnRecord.beats[1].after.boss.hp, ag.boss.maxHp - 12); // Hits at dist 2 for 12!

  // 5. gravity_wave hits at range 1 (adjacent!)
  let gw = createInitialBattle(505, { enemyId: 'winter_lancer' });
  gw = {
    ...gw,
    player: { ...gw.player, pos: 5 },
    boss: { ...gw.boss, pos: 6, intent: IDLE_INTENT }, // dist 1!
    hand: makeHand(['gravity_wave']),
  };
  gw = placeCardOnTimeline(gw, gw.hand[0].instanceId, 0);
  const gwRes = resolveTurn(gw);
  assert.equal(gwRes.turnRecord.beats[0].after.boss.hp, gw.boss.maxHp - 6);

  // 6. ember_mine detonation deals 1 poise damage (and can stagger!)
  let em = createInitialBattle(506, { enemyId: 'winter_lancer' });
  em = {
    ...em,
    player: { ...em.player, pos: 3 },
    boss: {
      ...em.boss,
      pos: 6,
      poise: 1,
      intent: [
        BOSS_ACTIONS.spear_advance, // moves 6 -> 5 (steps onto mine at 5!)
        BOSS_ACTIONS.spear_thrust,
        BOSS_ACTIONS.shield_brace,
        BOSS_ACTIONS.spear_thrust,
      ],
    },
    traps: [{ id: 'mine_poise', kind: 'ember_mine', tile: 5, countdown: 0, owner: 'player' }],
    hand: makeHand([]),
  };
  const emRes = resolveTurn(em);
  assert.equal(emRes.turnRecord.beats[0].after.boss.poise, 0);
  assert.equal(emRes.turnRecord.beats[0].after.boss.staggeredThisTurn, true);
  assert.equal(emRes.turnRecord.beats[1].bossCancelled, true);
});

test('detectKeyMomentForBeat detects parry, stagger, riposte, phase2, and returns null on normal beats', () => {
  let calm = createInitialBattle(601, { enemyId: 'winter_lancer' });
  calm = {
    ...calm,
    player: { ...calm.player, pos: 3 },
    boss: { ...calm.boss, pos: 8, intent: IDLE_INTENT },
    hand: makeHand(['dash_step']),
  };
  calm = placeCardOnTimeline(calm, calm.hand[0].instanceId, 0);
  const calmRes = resolveTurn(calm);
  assert.equal(detectKeyMomentForBeat(calmRes.turnRecord.beats[0]), null);

  let p = createInitialBattle(602, { enemyId: 'winter_lancer' });
  p = {
    ...p,
    player: { ...p.player, pos: 4 },
    boss: {
      ...p.boss,
      pos: 6,
      poise: 4,
      intent: [
        BOSS_ACTIONS.spear_thrust,
        BOSS_ACTIONS.shield_brace,
        BOSS_ACTIONS.shield_brace,
        BOSS_ACTIONS.shield_brace,
      ],
    },
    hand: makeHand(['parry_stance']),
  };
  p = placeCardOnTimeline(p, p.hand[0].instanceId, 0);
  const pRes = resolveTurn(p);
  const parryCutIn = detectKeyMomentForBeat(pRes.turnRecord.beats[0]);
  assert.equal(parryCutIn?.kind, 'parry');
  assert.equal(parryCutIn?.title, '完美弹反');

  let st = createInitialBattle(603, { enemyId: 'winter_lancer' });
  st = {
    ...st,
    player: { ...st.player, pos: 4 },
    boss: {
      ...st.boss,
      pos: 6,
      poise: 2,
      intent: [
        BOSS_ACTIONS.spear_thrust,
        BOSS_ACTIONS.shield_brace,
        BOSS_ACTIONS.shield_brace,
        BOSS_ACTIONS.shield_brace,
      ],
    },
    hand: makeHand(['parry_stance']),
  };
  st = placeCardOnTimeline(st, st.hand[0].instanceId, 0);
  const stRes = resolveTurn(st);
  const staggerCutIn = detectKeyMomentForBeat(stRes.turnRecord.beats[0]);
  assert.equal(staggerCutIn?.kind, 'stagger');
  assert.equal(staggerCutIn?.title, '韧性崩溃');

  const p2CutIn = detectKeyMomentForBeat(calmRes.turnRecord.beats[0], true);
  assert.equal(p2CutIn?.kind, 'phase2');
  assert.equal(p2CutIn?.title, '英灵殿崩塌');
  assert.equal(p2CutIn?.impactStyle, 'crimson_gold');
  assert.equal(p2CutIn?.fullScreenSlash, true);
});

test('every single player card, charge beat, sidestep, and flask produces a unique articulated pose styleTag', () => {
  const allCardIds = Object.keys(CARD_DEFINITIONS) as Array<keyof typeof CARD_DEFINITIONS>;
  assert.equal(allCardIds.length, 79);

  const actionIds: string[] = [
    ...allCardIds,
    'thunder_strike_charge',
    'arcane_greatslash_charge',
    'poise_earthshatter_charge',
    'elemental_resonance_charge',
    'storm_sword_dance_charge',
    'dual_spellblade_charge',
    'azure_thunder_cleave_charge',
    'bloodforged_maul_charge',
    'blood_communion_charge',
    'colossal_tombstone_charge',
    'carry_cross_execution_charge',
    'crimson_judgment_lance_charge',
    'sidestep',
    'flask',
  ];

  const seenStyleTags = new Set<string>();
  for (const id of actionIds) {
    const pose = computeFighterPose(false, 'northern_champion', false, 1, id, 0.45, 1.2);
    assert.notEqual(pose.styleTag, 'idle', `action ${id} must not fall back to idle`);
    assert.equal(
      seenStyleTags.has(pose.styleTag),
      false,
      `duplicate pose styleTag "${pose.styleTag}" for action "${id}"`
    );
    seenStyleTags.add(pose.styleTag);
  }
  assert.equal(seenStyleTags.size, actionIds.length);

  // Verify resolvePlayerPoseActionId distinguishes 2-beat windup vs release, sidestep, and flask
  assert.equal(
    resolvePlayerPoseActionId({
      kind: 'card',
      defId: 'arcane_greatslash',
      part: 1,
      totalBeats: 2,
      startBeat: 0,
    }),
    'arcane_greatslash_charge'
  );
  assert.equal(
    resolvePlayerPoseActionId({
      kind: 'card',
      defId: 'arcane_greatslash',
      part: 2,
      totalBeats: 2,
      startBeat: 0,
    }),
    'arcane_greatslash'
  );
  assert.equal(
    resolvePlayerPoseActionId({ kind: 'flask', part: 1, totalBeats: 1, startBeat: 0 }),
    'flask'
  );
  assert.equal(
    resolvePlayerPoseActionId({ kind: 'sidestep', part: 1, totalBeats: 1, startBeat: 0, direction: 1 }),
    'sidestep'
  );
});

test('staggered state produces grounded one-knee kneel with planted weapon for both player and boss', () => {
  const bossKneel = computeFighterPose(true, 'northern_champion', true, 1, 'frost_sweep', 0.4, 1.0);
  assert.equal(bossKneel.styleTag, 'stagger_kneel');
  assert.equal(bossKneel.isKneeling, true);
  assert.ok(bossKneel.squatY >= 25);
  assert.ok(bossKneel.torsoLean > 0.25);
  assert.ok(bossKneel.weaponAngle > 2.0);

  const playerKneel = computeFighterPose(false, 'northern_champion', true, 1, 'slash', 0.4, 1.0);
  assert.equal(playerKneel.styleTag, 'stagger_kneel');
  assert.equal(playerKneel.isKneeling, true);
  assert.ok(playerKneel.squatY >= 20);
  assert.ok(playerKneel.weaponAngle > 2.0);
});

test('parry, stagger, fatal_riposte, and heavy greatslash crits all trigger B&W/crimson-gold impact frames + full-screen slash + micro-zoom', () => {
  // Fatal Riposte on staggered boss -> crimson_gold + crossSlash + zoom >= 1.2
  let exec = createInitialBattle(701, { enemyId: 'northern_champion' });
  exec = {
    ...exec,
    player: { ...exec.player, pos: 5 },
    boss: { ...exec.boss, pos: 7, staggeredThisTurn: true, intent: IDLE_INTENT },
    hand: makeHand(['fatal_riposte']),
  };
  exec = placeCardOnTimeline(exec, exec.hand[0].instanceId, 0);
  const execRes = resolveTurn(exec);
  const execCut = detectKeyMomentForBeat(execRes.turnRecord.beats[0]);
  assert.equal(execCut?.kind, 'riposte');
  assert.equal(execCut?.impactStyle, 'crimson_gold');
  assert.equal(execCut?.fullScreenSlash, true);
  assert.equal(execCut?.crossSlash, true);
  assert.ok((execCut?.zoomScale ?? 1) >= 1.2);

  // Arcane Greatslash heavy crit -> bw_invert + fullScreenSlash + zoom >= 1.18
  let gs = createInitialBattle(702, { enemyId: 'northern_champion' });
  gs = {
    ...gs,
    player: { ...gs.player, pos: 4, enchants: ['thunder'] },
    boss: { ...gs.boss, pos: 7, intent: IDLE_INTENT },
    hand: makeHand(['arcane_greatslash']),
  };
  gs = placeCardOnTimeline(gs, gs.hand[0].instanceId, 0);
  const gsRes = resolveTurn(gs);
  const gsCut = detectKeyMomentForBeat(gsRes.turnRecord.beats[1]);
  assert.equal(gsCut?.kind, 'riposte');
  assert.equal(gsCut?.title, '重斩暴击');
  assert.equal(gsCut?.impactStyle, 'bw_invert');
  assert.equal(gsCut?.fullScreenSlash, true);
  assert.ok((gsCut?.zoomScale ?? 1) >= 1.18);
});

test('Tutorial Stage: all 4 lessons guide highlights accurately and pass/fail deterministically through resolveTurn', () => {
  assert.equal(TUTORIAL_LESSONS.length, 4);

  // Lesson 1: Fireball P1 + Slash P2 -> Fire Enchant triggered
  let l1 = createTutorialBattle(0);
  const s1a = evaluateTutorialLiveStatus(0, l1, null, false, false);
  assert.deepEqual(s1a.highlight, { kind: 'card', defId: 'fireball' });
  l1 = placeCardOnTimeline(l1, l1.hand.find((c) => c.defId === 'fireball')!.instanceId, 0);
  const s1b = evaluateTutorialLiveStatus(0, l1, null, false, false);
  assert.deepEqual(s1b.highlight, { kind: 'card', defId: 'slash' });
  l1 = placeCardOnTimeline(l1, l1.hand.find((c) => c.defId === 'slash')!.instanceId, 1);
  const s1c = evaluateTutorialLiveStatus(0, l1, null, false, false);
  assert.equal(s1c.readyToExecute, true);
  assert.deepEqual(s1c.highlight, { kind: 'execute' });
  const r1 = resolveTurn(l1);
  assert.equal(evaluateTutorialLessonOutcome(0, r1.turnRecord, r1.nextState).passed, true);

  // Empty Lesson 1 turn fails with helpful retry message
  const r1Fail = resolveTurn(createTutorialBattle(0));
  assert.equal(evaluateTutorialLessonOutcome(0, r1Fail.turnRecord, r1Fail.nextState).passed, false);

  // Lesson 2: Roll Right on P2 + Slash on P3 -> 0 damage taken & backstab hit!
  let l2 = createTutorialBattle(1);
  l2 = placeCardOnTimeline(l2, l2.hand.find((c) => c.defId === 'roll')!.instanceId, 1);
  const s2dir = evaluateTutorialLiveStatus(1, l2, null, false, false);
  assert.deepEqual(s2dir.highlight, { kind: 'beat_direction', beatIndex: 1, direction: 1 });
  l2 = updateSlotOption(l2, 1, { direction: 1 });
  l2 = placeCardOnTimeline(l2, l2.hand.find((c) => c.defId === 'slash')!.instanceId, 2);
  const s2exec = evaluateTutorialLiveStatus(1, l2, null, false, false);
  assert.equal(s2exec.readyToExecute, true);
  const r2 = resolveTurn(l2);
  assert.equal(r2.nextState.stats.damageTaken, 0);
  assert.ok(r2.nextState.stats.damageDealt >= 6);
  assert.equal(evaluateTutorialLessonOutcome(1, r2.turnRecord, r2.nextState).passed, true);

  // Lesson 3: Parry P1 (poise 3 -> 0 stagger kneel!) + Fatal Riposte P2 (36 dmg lethal kill!)
  let l3 = createTutorialBattle(2);
  l3 = placeCardOnTimeline(l3, l3.hand.find((c) => c.defId === 'parry_stance')!.instanceId, 0);
  l3 = placeCardOnTimeline(l3, l3.hand.find((c) => c.defId === 'fatal_riposte')!.instanceId, 1);
  const r3 = resolveTurn(l3);
  assert.equal(r3.nextState.stats.parries, 1);
  assert.equal(r3.nextState.stats.bossStaggers, 1);
  assert.equal(r3.nextState.status, 'victory');
  assert.equal(evaluateTutorialLessonOutcome(2, r3.turnRecord, r3.nextState).passed, true);

  // Lesson 4: Independent Flask P1~P2 (+25 HP) + Remote Thunder Strike P3~P4 (14 dmg lethal kill!)
  let l4 = createTutorialBattle(3);
  const s4a = evaluateTutorialLiveStatus(3, l4, null, false, false);
  assert.deepEqual(s4a.highlight, { kind: 'flask' });
  l4 = placeFlaskOnTimeline(l4, 0);
  l4 = placeCardOnTimeline(l4, l4.hand.find((c) => c.defId === 'thunder_strike')!.instanceId, 2);
  const r4 = resolveTurn(l4);
  assert.equal(r4.nextState.stats.flasksUsed, 1);
  assert.equal(r4.nextState.player.hp, 65);
  assert.equal(r4.nextState.status, 'victory');
  assert.equal(evaluateTutorialLessonOutcome(3, r4.turnRecord, r4.nextState).passed, true);
});







