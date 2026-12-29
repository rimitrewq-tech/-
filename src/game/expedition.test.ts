import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ADVANCED_REWARD_POOL,
  CARD_DEFINITIONS,
  ENEMY_DEFINITIONS,
  FLASK_HEAL_AMOUNT,
  PLAYER_MAX_FLASKS,
  PLAYER_MAX_HP,
  PLAYER_MAX_POISE,
  getCardUpgradeSummary,
  getEffectiveCardDef,
  getEffectiveCardForInstance,
} from './cards';
import {
  createInitialBattle,
  createInitialRun,
  mulliganHandCards,
  placeCardOnTimeline,
  placeFlaskOnTimeline,
  placeSidestepOnTimeline,
  resolveTurn,
  updateSlotOption,
} from './engine';
import { EVENT_DEFINITIONS, EVENT_POOL, isEventOptionAvailable } from './events';
import {
  BONFIRE_HEAL_RATIO,
  MIN_DECK_SIZE,
  applyBonfireRest,
  applyEventOption,
  buildForgedSpellbladeMeta,
  cashOutCorpseGamble,
  claimBossRelic,
  completeActiveMapNode,
  enterMapNode,
  generateChapterMap,
  getMapNode,
  getSelectableNodeIds,
  grantRelicToRun,
  purgeCardFromRun,
  resolveCorpseGambleRound,
  resolveSpecialBattleOutcome,
  rollUnownedRelic,
  upgradeCardInRun,
} from './expeditionMap';
import { ENEMY_DIALOGUES } from './lore';
import {
  BOSS_RELIC_POOL,
  RELIC_DEFINITIONS,
  RELIC_POOL,
  STARTER_RELIC_ID,
  aggregateRelicEffects,
} from './relics';
import type {
  BattleState,
  BossBeatAction,
  CardDefId,
  CardInstance,
  EnemyId,
  RelicId,
} from './types';

function makeIdleAction(): BossBeatAction {
  return {
    id: 'winter_regather',
    name: '凝气蓄势',
    shortName: '蓄势',
    part: 1,
    totalBeats: 1,
    isAttack: false,
    description: '原地凝神观察。',
  };
}

function makeIdleIntent(): [BossBeatAction, BossBeatAction, BossBeatAction, BossBeatAction] {
  return [makeIdleAction(), makeIdleAction(), makeIdleAction(), makeIdleAction()];
}

function makeAttackAction(
  damage = 14,
  opts: Partial<BossBeatAction> = {}
): BossBeatAction {
  return {
    id: 'spear_thrust',
    name: '冰枪直刺',
    shortName: '直刺',
    part: 1,
    totalBeats: 1,
    isAttack: true,
    isMelee: true,
    minRange: 1,
    maxRange: 2,
    damage,
    poiseDamage: 1,
    description: '向前突刺。',
    ...opts,
  };
}

function makeAttackIntent(
  damage = 14,
  opts: Partial<BossBeatAction> = {}
): [BossBeatAction, BossBeatAction, BossBeatAction, BossBeatAction] {
  return [makeAttackAction(damage, opts), makeIdleAction(), makeIdleAction(), makeIdleAction()];
}

function makeSandboxBattle(
  cards: Array<{ id: string; defId: CardDefId; upgraded?: boolean }>,
  opts: {
    relics?: RelicId[];
    playerPos?: number;
    bossPos?: number;
    playerHp?: number;
    playerMaxHp?: number;
    bossHp?: number;
    bossPoise?: number;
    seed?: number;
  } = {}
): BattleState {
  const deck: CardInstance[] = cards.map((c) => ({
    instanceId: c.id,
    defId: c.defId,
    upgraded: c.upgraded,
  }));
  const b = createInitialBattle(opts.seed ?? 9001, {
    enemyId: 'winter_lancer',
    deck,
    relics: opts.relics ?? [],
    playerHp: opts.playerHp ?? PLAYER_MAX_HP,
    playerMaxHp: opts.playerMaxHp ?? PLAYER_MAX_HP,
  });
  b.hand = deck.map((c) => ({ ...c }));
  b.drawPile = [];
  b.discardPile = [];
  b.player.pos = opts.playerPos ?? 4;
  b.boss.pos = opts.bossPos ?? 5;
  b.player.facing = b.boss.pos >= b.player.pos ? 1 : -1;
  b.boss.facing = b.player.pos >= b.boss.pos ? 1 : -1;
  if (opts.bossHp !== undefined) {
    b.boss.hp = opts.bossHp;
    b.boss.maxHp = Math.max(b.boss.maxHp, opts.bossHp);
  }
  if (opts.bossPoise !== undefined) {
    b.boss.poise = opts.bossPoise;
    b.boss.maxPoise = Math.max(b.boss.maxPoise, opts.bossPoise);
  }
  b.boss.intent = makeIdleIntent();
  return b;
}

describe('Chapter 1 Content Registry Integrity', () => {
  it('registers all 79 cards (45 Spellblade + 34 Blood Oath Nun), 34 relics, 10 events, and 14 enemies', () => {
    assert.equal(Object.keys(CARD_DEFINITIONS).length, 79);
    assert.equal(ADVANCED_REWARD_POOL.length, 30);
    assert.equal(Object.keys(RELIC_DEFINITIONS).length, 34);
    assert.equal(STARTER_RELIC_ID, 'spellblade_tassel');
    assert.equal(RELIC_POOL.length, 17);
    assert.equal(BOSS_RELIC_POOL.length, 3);
    assert.equal(EVENT_POOL.length, 10);
    assert.equal(Object.keys(ENEMY_DEFINITIONS).length, 14);

    // Every enemy must have full dialogue lines
    for (const enemyId of Object.keys(ENEMY_DEFINITIONS) as EnemyId[]) {
      assert.ok(ENEMY_DIALOGUES[enemyId]?.opening.length > 5, `Missing dialogue for ${enemyId}`);
    }

    // Mother's Scabbard description must remain spoiler-free
    assert.equal(
      RELIC_DEFINITIONS.mothers_scabbard.description,
      '一只被反复擦拭过的古旧剑鞘，里面空空如也。'
    );

    const run = createInitialRun('expedition', 12345);
    assert.deepEqual(run.relics, ['spellblade_tassel']);
  });

  it('claims a Chapter 1 Boss relic once via claimBossRelic', () => {
    const run = {
      ...createInitialRun('expedition', 12346),
      bossRelicChoices: [...BOSS_RELIC_POOL],
      chosenBossRelic: null,
    };
    const claimed = claimBossRelic(run, 'valhalla_afterglow');
    assert.equal(claimed.chosenBossRelic, 'valhalla_afterglow');
    assert.ok(claimed.relics.includes('valhalla_afterglow'));

    const secondAttempt = claimBossRelic(claimed, 'champion_blood_axe');
    assert.equal(secondAttempt.chosenBossRelic, 'valhalla_afterglow');
    assert.ok(!secondAttempt.relics.includes('champion_blood_axe'));
  });
});

describe('Chapter 1 Branching Map DAG', () => {
  it('generates a deterministic 11-layer DAG where all nodes are reachable and every path reaches the Boss', () => {
    const mapA = generateChapterMap(202607);
    const mapB = generateChapterMap(202607);
    assert.deepEqual(mapA, mapB, 'Same seed must produce identical map');
    assert.equal(mapA.totalLayers, 11);

    const layer0 = mapA.nodes.filter((n) => n.layer === 0);
    assert.equal(layer0.length, 2, 'Layer 0 should have a 2-way opening fork');

    const reachable = new Set<string>();
    const queue = layer0.map((n) => n.id);
    while (queue.length > 0) {
      const id = queue.shift()!;
      if (reachable.has(id)) continue;
      reachable.add(id);
      const node = getMapNode(mapA, id);
      assert.ok(node, `Node ${id} should exist`);
      for (const nextId of node.nextIds) {
        const nextNode = getMapNode(mapA, nextId);
        assert.ok(nextNode, `Edge target ${nextId} should exist`);
        assert.equal(nextNode.layer, node.layer + 1, 'Edges must strictly advance by 1 layer');
        queue.push(nextId);
      }
    }
    assert.equal(reachable.size, mapA.nodes.length, 'Every map node must be reachable from Layer 0');

    const bossNodes = mapA.nodes.filter((n) => n.layer === 10);
    assert.equal(bossNodes.length, 1);
    assert.equal(bossNodes[0].type, 'boss');
    assert.equal(bossNodes[0].enemyId, 'northern_champion');

    const layer9Nodes = mapA.nodes.filter((n) => n.layer === 9);
    assert.ok(layer9Nodes.length >= 2);
    for (const n of layer9Nodes) {
      assert.equal(n.type, 'bonfire', 'Layer 9 must guarantee pre-Boss Bonfires');
      assert.deepEqual(n.nextIds, [bossNodes[0].id]);
    }
  });

  it('enforces legal node selection and unlocks connected children upon completion', () => {
    const run = createInitialRun('expedition', 1001);
    const initialSelectable = getSelectableNodeIds(run.map);
    assert.deepEqual(initialSelectable.sort(), ['n0_0', 'n0_2']);

    assert.equal(enterMapNode(run, 'n1_0'), null);

    const entered = enterMapNode(run, 'n0_2');
    assert.ok(entered);
    assert.equal(entered.node.type, 'event');
    assert.ok(entered.nextRun.pendingEventId, 'Entering event node should select a pending event');

    assert.deepEqual(getSelectableNodeIds(entered.nextRun.map), []);

    const completed = completeActiveMapNode(entered.nextRun);
    assert.deepEqual(getSelectableNodeIds(completed.map).sort(), ['n1_1', 'n1_2']);
    assert.equal(enterMapNode(completed, 'n1_0'), null, 'Unconnected Layer 1 node remains locked');
  });
});

describe('Bonfire Camp Actions & Card Upgrades', () => {
  it('rests at Bonfire for +40% max HP capped at maxHp and marks node completed', () => {
    const base = createInitialRun('expedition', 2002);
    const injured = { ...base, playerHp: 30, playerMaxHp: 70, activeNodeId: 'n1_0' };
    const { nextRun, healedAmount } = applyBonfireRest(injured);
    assert.equal(healedAmount, Math.round(70 * BONFIRE_HEAL_RATIO));
    assert.equal(nextRun.playerHp, 30 + healedAmount);
    assert.equal(getMapNode(nextRun.map, 'n1_0')?.completed, true);

    const nearFull = { ...base, playerHp: 65, playerMaxHp: 70, activeNodeId: 'n1_0' };
    const capped = applyBonfireRest(nearFull);
    assert.equal(capped.healedAmount, 5);
    assert.equal(capped.nextRun.playerHp, 70);
  });

  it('upgrades cards (+ level) with higher stats and enforces minimum deck size on purge', () => {
    const run = createInitialRun('expedition', 3003);
    const slashCard = run.masterDeck.find((c) => c.defId === 'slash')!;
    const upgradedRun = upgradeCardInRun(run, slashCard.instanceId);
    const afterCard = upgradedRun.masterDeck.find((c) => c.instanceId === slashCard.instanceId)!;
    assert.equal(afterCard.upgraded, true);

    const baseDef = CARD_DEFINITIONS.slash;
    const plusDef = getEffectiveCardDef('slash', true);
    assert.equal(plusDef.name, `${baseDef.name}+`);
    assert.ok((plusDef.damage ?? 0) > (baseDef.damage ?? 0), 'Upgraded slash should deal more damage');
    assert.ok(getCardUpgradeSummary('slash').length > 0);

    let cur = upgradedRun;
    while (cur.masterDeck.length > MIN_DECK_SIZE) {
      const beforeLen = cur.masterDeck.length;
      cur = purgeCardFromRun(cur, cur.masterDeck[0].instanceId);
      assert.equal(cur.masterDeck.length, beforeLen - 1);
    }
    const blocked = purgeCardFromRun(cur, cur.masterDeck[0].instanceId);
    assert.equal(blocked.masterDeck.length, MIN_DECK_SIZE, 'Deck cannot shrink below MIN_DECK_SIZE');
  });

  it('applies upgraded card damage bonuses during actual combat resolution', () => {
    const runCase = (upgraded: boolean) => {
      let b = makeSandboxBattle([{ id: 'slash_test', defId: 'slash', upgraded }]);
      b = placeCardOnTimeline(b, 'slash_test', 0);
      return resolveTurn(b).turnRecord.beats[0].events.find(
        (e) => e.kind === 'hit' && e.target === 'boss'
      )?.amount ?? 0;
    };
    assert.ok(runCase(true) > runCase(false));
  });
});

describe('18 New Advanced Cards Mechanics', () => {
  it('earthshatter_shield deals 5 dmg, grants 7 shield + earth enchant, and blocks knockback', () => {
    let b = makeSandboxBattle([{ id: 'c1', defId: 'earthshatter_shield' }], {
      playerPos: 4,
      bossPos: 5,
    });
    b.boss.intent = makeAttackIntent(6, { knockback: 2 });
    b = placeCardOnTimeline(b, 'c1', 0);
    const res = resolveTurn(b);
    const beat0 = res.turnRecord.beats[0];
    assert.equal(beat0.after.player.pos, 4, 'earthshatter_shield must be immune to knockback');
    assert.deepEqual(beat0.after.player.enchants, ['earth']);
    assert.equal(beat0.after.player.shield, 1, '7 shield absorbs 6 dmg leaving 1 shield');
    assert.equal(beat0.after.boss.hp, b.boss.hp - 5);
  });

  it('cold_surge deals 6 dmg, knocks enemy back 2 tiles, and grants water enchant', () => {
    let b = makeSandboxBattle([{ id: 'c1', defId: 'cold_surge' }], {
      playerPos: 3,
      bossPos: 5,
    });
    b = placeCardOnTimeline(b, 'c1', 0);
    const res = resolveTurn(b);
    const beat0 = res.turnRecord.beats[0];
    assert.equal(beat0.after.boss.hp, b.boss.hp - 6);
    assert.equal(beat0.after.boss.pos, 7, 'cold_surge knocks enemy back 2 tiles');
    assert.deepEqual(beat0.after.player.enchants, ['water']);
  });

  it('ember_followup deals +6 bonus dmg and adds +2 burn against burning targets', () => {
    let normal = makeSandboxBattle([{ id: 'c1', defId: 'ember_followup' }]);
    normal = placeCardOnTimeline(normal, 'c1', 0);
    const normalRes = resolveTurn(normal);

    let burning = makeSandboxBattle([{ id: 'c1', defId: 'ember_followup' }]);
    burning.boss.burn = 2;
    burning = placeCardOnTimeline(burning, 'c1', 0);
    const burningRes = resolveTurn(burning);

    const normalHit =
      normalRes.turnRecord.beats[0].events.find((e) => e.kind === 'hit' && e.target === 'boss')
        ?.amount ?? 0;
    const burningHit =
      burningRes.turnRecord.beats[0].events.find((e) => e.kind === 'hit' && e.target === 'boss')
        ?.amount ?? 0;
    assert.equal(normalHit, 6);
    assert.equal(burningHit, 12);
    // Start 2 burn + 2 added = 4 burn; at end of beat 0, burn ticks down by 1 -> 3 burn remaining
    assert.equal(burningRes.turnRecord.beats[0].after.boss.burn, 3);
  });

  it('elemental_resonance exhausts after resolving and keeps multiple coexisting enchants across sword hits', () => {
    let b = makeSandboxBattle([
      { id: 'res', defId: 'elemental_resonance' },
      { id: 'fire', defId: 'fireball' },
      { id: 'bolt', defId: 'gale_blade' },
    ]);
    b = placeCardOnTimeline(b, 'res', 0); // beats 0 & 1
    b = placeCardOnTimeline(b, 'fire', 2); // beat 2
    b = placeCardOnTimeline(b, 'bolt', 3); // beat 3
    const t1 = resolveTurn(b);
    assert.equal(t1.nextState.elementalResonanceActive, true);
    assert.equal(t1.nextState.exhaustPile.length, 1);
    assert.equal(t1.nextState.exhaustPile[0].defId, 'elemental_resonance');
    assert.deepEqual(t1.nextState.player.enchants, ['fire', 'wind']);

    // Turn 2: strike with slash and verify BOTH enchants remain on player
    const slashCard: CardInstance = { instanceId: 'sl1', defId: 'slash' };
    let b2: BattleState = { ...t1.nextState, hand: [slashCard], drawPile: [], discardPile: [] };
    b2.player.pos = 4;
    b2.boss.pos = 5;
    b2.boss.intent = makeIdleIntent();
    b2 = placeCardOnTimeline(b2, 'sl1', 0);
    const t2 = resolveTurn(b2);
    assert.deepEqual(
      t2.nextState.player.enchants,
      ['fire', 'wind'],
      'elemental_resonance prevents enchant consumption'
    );
  });

  it('storm_sword_dance triggers enchant on BOTH beat 1 (6 dmg) and beat 2 (8 dmg)', () => {
    let b = makeSandboxBattle([{ id: 'ssd', defId: 'storm_sword_dance' }], {
      playerPos: 4,
      bossPos: 5,
      bossHp: 120,
    });
    b.player.enchants = ['thunder'];
    b = placeCardOnTimeline(b, 'ssd', 0);
    const res = resolveTurn(b);
    const hit0 =
      res.turnRecord.beats[0].events.find((e) => e.kind === 'hit' && e.target === 'boss')?.amount ??
      0;
    const hit1 =
      res.turnRecord.beats[1].events.find((e) => e.kind === 'hit' && e.target === 'boss')?.amount ??
      0;
    // Thunder enchant adds +4 dmg -> beat 1: 6 + 4 = 10, beat 2: 8 + 4 = 12
    assert.equal(hit0, 10);
    assert.equal(hit1, 12);
    assert.deepEqual(res.nextState.player.enchants, [], 'enchant is consumed after 2nd strike');
  });

  it('swallow_return retreats 1 tile and draws +1 next turn after magic', () => {
    let b = makeSandboxBattle(
      [
        { id: 'm1', defId: 'gale_blade' },
        { id: 's1', defId: 'swallow_return' },
      ],
      { playerPos: 4, bossPos: 5 }
    );
    b.drawPile = Array.from({ length: 8 }, (_, i) => ({ instanceId: `d${i}`, defId: 'slash' }));
    b = placeCardOnTimeline(b, 'm1', 0);
    b = placeCardOnTimeline(b, 's1', 1);
    const res = resolveTurn(b);
    assert.equal(res.turnRecord.beats[1].after.player.pos, 3, 'swallow_return steps back 1 tile');
    assert.equal(res.nextState.hand.length, 6, 'swallow_return grants +1 draw next turn');
  });

  it('gale_cascade doubles damage after sword and applies optional stepChoice', () => {
    let b = makeSandboxBattle(
      [
        { id: 's1', defId: 'slash' },
        { id: 'g1', defId: 'gale_cascade' },
      ],
      { playerPos: 3, bossPos: 5 }
    );
    b = placeCardOnTimeline(b, 's1', 0);
    b = placeCardOnTimeline(b, 'g1', 1);
    b = updateSlotOption(b, 1, { stepChoice: -1 });
    const res = resolveTurn(b);
    const hit1 =
      res.turnRecord.beats[1].events.find((e) => e.kind === 'hit' && e.target === 'boss')?.amount ??
      0;
    assert.equal(hit1, 10, 'gale_cascade doubles damage from 5 to 10 after sword');
    assert.equal(res.turnRecord.beats[1].after.player.pos, 2, 'stepChoice -1 retreats 1 tile');
    assert.deepEqual(res.turnRecord.beats[1].after.player.enchants, ['wind']);
  });

  it('stone_riposte grants +8 shield after magic', () => {
    let b = makeSandboxBattle([
      { id: 'm1', defId: 'gale_blade' },
      { id: 'sr', defId: 'stone_riposte' },
    ]);
    b = placeCardOnTimeline(b, 'm1', 0);
    b = placeCardOnTimeline(b, 'sr', 1);
    const res = resolveTurn(b);
    assert.equal(res.turnRecord.beats[1].after.player.shield, 8);
  });

  it('luminous_step moves 2 tiles through enemy, preserves magic->sword combo, and draws +1', () => {
    let b = makeSandboxBattle(
      [
        { id: 'm1', defId: 'gale_blade' },
        { id: 'ls', defId: 'luminous_step' },
        { id: 'sr', defId: 'stone_riposte' },
      ],
      { playerPos: 4, bossPos: 5 }
    );
    b.drawPile = Array.from({ length: 8 }, (_, i) => ({ instanceId: `d${i}`, defId: 'slash' }));
    b = placeCardOnTimeline(b, 'm1', 0);
    b = placeCardOnTimeline(b, 'ls', 1);
    b = updateSlotOption(b, 1, { direction: 1 });
    b = placeCardOnTimeline(b, 'sr', 2);
    const res = resolveTurn(b);
    assert.equal(res.turnRecord.beats[1].after.player.pos, 6, 'passes through enemy at tile 5 to 6');
    assert.equal(res.turnRecord.beats[1].after.player.facing, -1, 'turns toward enemy');
    assert.equal(
      res.turnRecord.beats[2].after.player.shield,
      8,
      'luminous_step preserves previous magic tag for stone_riposte combo'
    );
    assert.equal(res.nextState.hand.length, 6, 'luminous_step grants +1 draw next turn');
  });

  it('dual_spellblade performs sword (beat 1) + magic (beat 2) and auto-triggers twin_metronome combo', () => {
    let b = makeSandboxBattle([{ id: 'ds', defId: 'dual_spellblade' }], {
      relics: ['twin_metronome'],
      playerPos: 4,
      bossPos: 5,
      bossHp: 120,
    });
    b = placeCardOnTimeline(b, 'ds', 0);
    const res = resolveTurn(b);
    const hit0 =
      res.turnRecord.beats[0].events.find((e) => e.kind === 'hit' && e.target === 'boss')?.amount ??
      0;
    const hit1 =
      res.turnRecord.beats[1].events.find((e) => e.kind === 'hit' && e.target === 'boss')?.amount ??
      0;
    assert.equal(hit0, 8);
    assert.equal(hit1, 13, '9 base + 4 twin_metronome bonus on beat 2 magic');
  });

  it('bulwark_stone_sigil blocks enemy movement, deals 8 dmg & 2 poise, and shatters', () => {
    let b = makeSandboxBattle([{ id: 'bs', defId: 'bulwark_stone_sigil' }], {
      playerPos: 3,
      bossPos: 6,
      bossPoise: 5,
    });
    b.boss.intent = [
      makeIdleAction(),
      {
        id: 'spear_advance',
        name: '踏冰逼近',
        shortName: '逼近',
        part: 1,
        totalBeats: 1,
        isAttack: false,
        moveToward: 1,
        description: '向前迈进 1 格。',
      },
      makeIdleAction(),
      makeIdleAction(),
    ];
    b = placeCardOnTimeline(b, 'bs', 0);
    b = updateSlotOption(b, 0, { targetTile: 5 });
    const res = resolveTurn(b);
    assert.equal(res.turnRecord.beats[1].after.boss.pos, 6, 'stone sigil blocks enemy move into tile 5');
    assert.equal(res.turnRecord.beats[1].after.boss.hp, b.boss.hp - 8);
    assert.equal(res.turnRecord.beats[1].after.boss.poise, 3);
    assert.equal(res.turnRecord.beats[1].after.traps.length, 0, 'stone sigil shatters on impact');
  });

  it('sky_thunder_sigil detonates 2 beats later for 15 dmg & 3 poise', () => {
    let b = makeSandboxBattle([{ id: 'st', defId: 'sky_thunder_sigil' }], {
      playerPos: 3,
      bossPos: 5,
      bossHp: 120,
      bossPoise: 5,
    });
    b = placeCardOnTimeline(b, 'st', 0);
    b = updateSlotOption(b, 0, { targetTile: 5 });
    const res = resolveTurn(b);
    assert.equal(res.turnRecord.beats[1].after.boss.hp, 120, 'not yet detonated after 1 beat');
    assert.equal(res.turnRecord.beats[2].after.boss.hp, 105, 'detonates 2 beats later for 15 dmg');
    assert.equal(res.turnRecord.beats[2].after.boss.poise, 2, 'deals 3 poise damage');
  });

  it('gale_vortex_sigil hits center ± 1 after 1 beat for 6 dmg and pulls enemy 1 tile toward center', () => {
    let b = makeSandboxBattle([{ id: 'gv', defId: 'gale_vortex_sigil' }], {
      playerPos: 2,
      bossPos: 6,
    });
    b = placeCardOnTimeline(b, 'gv', 0);
    b = updateSlotOption(b, 0, { targetTile: 5 });
    const res = resolveTurn(b);
    assert.equal(res.turnRecord.beats[1].after.boss.hp, b.boss.hp - 6);
    assert.equal(res.turnRecord.beats[1].after.boss.pos, 5, 'pulls enemy from tile 6 to center tile 5');
  });

  it('sigil_resonance immediately detonates active traps and strikes all placed trap tiles for 10 dmg & 2 poise', () => {
    let b = makeSandboxBattle(
      [
        { id: 'st', defId: 'sky_thunder_sigil' },
        { id: 'sr', defId: 'sigil_resonance' },
      ],
      { playerPos: 3, bossPos: 5, bossHp: 120, bossPoise: 6 }
    );
    b = placeCardOnTimeline(b, 'st', 0);
    b = updateSlotOption(b, 0, { targetTile: 5 });
    b = placeCardOnTimeline(b, 'sr', 1);
    const res = resolveTurn(b);
    // Detonates sky_thunder_sigil (15 dmg, 3 poise) + resonance strike on tile 5 (10 dmg, 2 poise) = 25 dmg, 5 poise
    assert.equal(res.turnRecord.beats[1].after.boss.hp, 95);
    assert.equal(res.turnRecord.beats[1].after.boss.poise, 1);
  });

  it('armor_breaker_thrust shreds 10 shield before dealing 5 dmg and 3 poise', () => {
    let b = makeSandboxBattle([{ id: 'ab', defId: 'armor_breaker_thrust' }], {
      bossHp: 100,
      bossPoise: 5,
    });
    b.boss.shield = 10;
    b = placeCardOnTimeline(b, 'ab', 0);
    const res = resolveTurn(b);
    assert.equal(res.turnRecord.beats[0].after.boss.shield, 0);
    assert.equal(res.turnRecord.beats[0].after.boss.hp, 95, 'all 10 shield shredded before 5 dmg hits');
    assert.equal(res.turnRecord.beats[0].after.boss.poise, 2);
  });

  it('ironwall_crush grants 12 shield and slams enemy for remaining shield at beat end', () => {
    let b = makeSandboxBattle([{ id: 'iw', defId: 'ironwall_crush' }], {
      playerPos: 4,
      bossPos: 5,
      bossHp: 100,
    });
    b.boss.intent = makeAttackIntent(5);
    b = placeCardOnTimeline(b, 'iw', 0);
    const res = resolveTurn(b);
    // 12 shield absorbs 5 dmg -> 7 shield remains -> slams boss for 7 dmg
    assert.equal(res.turnRecord.beats[0].after.player.shield, 7);
    assert.equal(res.turnRecord.beats[0].after.boss.hp, 93);
  });

  it('poised_ready recovers 2 poise, draws +2 next turn, and adds +4 dmg to next attack this turn', () => {
    let b = makeSandboxBattle([
      { id: 'pr', defId: 'poised_ready' },
      { id: 'sl', defId: 'slash' },
    ]);
    b.drawPile = Array.from({ length: 8 }, (_, i) => ({ instanceId: `d${i}`, defId: 'slash' }));
    b.player.poise = 1;
    b = placeCardOnTimeline(b, 'pr', 0);
    b = placeCardOnTimeline(b, 'sl', 1);
    const res = resolveTurn(b);
    assert.equal(res.turnRecord.beats[0].after.player.poise, 3);
    const slashDmg =
      res.turnRecord.beats[1].events.find((e) => e.kind === 'hit' && e.target === 'boss')?.amount ??
      0;
    assert.equal(slashDmg, (CARD_DEFINITIONS.slash.damage ?? 6) + 4);
    assert.equal(res.nextState.hand.length, 7, 'base 5 + 2 bonus draw');
  });

  it('desperate_parry deals +2 bonus poise dmg and 12 counter dmg when HP <= 50%', () => {
    let b = makeSandboxBattle([{ id: 'dp', defId: 'desperate_parry' }], {
      playerHp: 30,
      playerMaxHp: 70,
      bossHp: 100,
      bossPoise: 5,
    });
    b.boss.intent = makeAttackIntent(16);
    b = placeCardOnTimeline(b, 'dp', 0);
    const res = resolveTurn(b);
    assert.equal(res.turnRecord.beats[0].after.player.hp, 30, 'melee attack negated');
    assert.equal(res.turnRecord.beats[0].after.boss.poise, 1, 'base 2 + desperate 2 = 4 poise dmg');
    assert.equal(res.turnRecord.beats[0].after.boss.hp, 88, 'immediate 12 counter damage');
  });
});

describe('All 21 Relics Mechanics', () => {
  it('grants relics without duplicates and rolls unowned relics cleanly', () => {
    let run = createInitialRun('expedition', 5005);
    assert.deepEqual(run.relics, ['spellblade_tassel']);

    run = grantRelicToRun(run, 'magnet_boots');
    assert.deepEqual(run.relics, ['spellblade_tassel', 'magnet_boots']);

    const dup = grantRelicToRun(run, 'magnet_boots');
    assert.equal(dup.relics.length, 2);

    const rolled = rollUnownedRelic(RELIC_POOL.slice(0, RELIC_POOL.length - 1), 123);
    assert.equal(rolled.relicId, RELIC_POOL[RELIC_POOL.length - 1]);
    const emptyRoll = rollUnownedRelic(RELIC_POOL, 123);
    assert.equal(emptyRoll.relicId, null);

    const agg = aggregateRelicEffects(['warm_ashen_flask', 'valhalla_afterglow']);
    assert.equal(agg.extraFlaskCharges, 1);
    assert.equal(agg.flaskHealBonus, 5);
    assert.equal(agg.turnStartDrawBonus, 1);
    assert.equal(agg.maxPoiseBonus, 1);
  });

  it('spellblade_tassel grants random enchant on Turn 1 and +3 dmg on first sword card of Turn 1', () => {
    let b = makeSandboxBattle([{ id: 's1', defId: 'slash' }], {
      relics: ['spellblade_tassel'],
      bossHp: 100,
    });
    assert.equal(b.player.enchants.length, 1, 'Turn 1 starts with 1 random elemental enchant');
    // Clear enchant to isolate the +3 sword dmg bonus
    b.player.enchants = [];
    b = placeCardOnTimeline(b, 's1', 0);
    const res = resolveTurn(b);
    const hit =
      res.turnRecord.beats[0].events.find((e) => e.kind === 'hit' && e.target === 'boss')?.amount ??
      0;
    assert.equal(hit, (CARD_DEFINITIONS.slash.damage ?? 6) + 3);
  });

  it('magnet_boots extends sidestep to 2 tiles (pass-through) and deals 4 dmg + 1 poise when landing adjacent', () => {
    let b = makeSandboxBattle([{ id: 'c1', defId: 'slash' }], {
      relics: ['magnet_boots'],
      playerPos: 4,
      bossPos: 5,
      bossHp: 100,
      bossPoise: 5,
    });
    b = placeSidestepOnTimeline(b, 'c1', 0, 1);
    const res = resolveTurn(b);
    assert.equal(res.turnRecord.beats[0].after.player.pos, 6, 'passes through enemy at 5 to tile 6');
    assert.equal(res.turnRecord.beats[0].after.boss.hp, 96, 'adjacent landing deals 4 dmg');
    assert.equal(res.turnRecord.beats[0].after.boss.poise, 4, 'adjacent landing deals 1 poise');
  });

  it('broken_pendulum triggers Beat 4 twice when Beat 1 and Beat 4 share the same card defId', () => {
    let b = makeSandboxBattle(
      [
        { id: 's1', defId: 'slash' },
        { id: 's2', defId: 'slash' },
      ],
      { relics: ['broken_pendulum'], bossHp: 100 }
    );
    b = placeCardOnTimeline(b, 's1', 0);
    b = placeCardOnTimeline(b, 's2', 3);
    const res = resolveTurn(b);
    const beat3Hits = res.turnRecord.beats[3].events.filter(
      (e) => e.kind === 'hit' && e.target === 'boss'
    );
    assert.equal(beat3Hits.length, 2, 'Beat 4 triggers twice');
  });

  it('duelist_chain clamps enemy retreat beyond distance 3 and deals 6 dmg', () => {
    let b = makeSandboxBattle([], {
      relics: ['duelist_chain'],
      playerPos: 3,
      bossPos: 6,
      bossHp: 100,
    });
    b.boss.intent = [
      {
        id: 'archer_retreat',
        name: '寒影后撤',
        shortName: '后撤',
        part: 1,
        totalBeats: 1,
        isAttack: false,
        moveAway: 2,
        description: '后撤 2 格。',
      },
      makeIdleAction(),
      makeIdleAction(),
      makeIdleAction(),
    ];
    const res = resolveTurn(b);
    assert.equal(res.turnRecord.beats[0].after.boss.pos, 6, 'enemy yanked back to max distance 3');
    assert.equal(res.turnRecord.beats[0].after.boss.hp, 94, 'enemy takes 6 chain yank damage');
  });

  it('recoil_gauntlets reflects 50% ceil damage & oathkeeper_buckler heals 5 HP + 1 draw on first parry only', () => {
    let b = makeSandboxBattle(
      [
        { id: 'p1', defId: 'parry_stance' },
        { id: 'p2', defId: 'parry_stance' },
      ],
      {
        relics: ['recoil_gauntlets', 'oathkeeper_buckler'],
        playerHp: 50,
        bossHp: 100,
        bossPoise: 8,
      }
    );
    b.drawPile = Array.from({ length: 8 }, (_, i) => ({ instanceId: `d${i}`, defId: 'slash' }));
    b.boss.intent = [
      makeAttackAction(15),
      makeAttackAction(15),
      makeIdleAction(),
      makeIdleAction(),
    ];
    b = placeCardOnTimeline(b, 'p1', 0);
    b = placeCardOnTimeline(b, 'p2', 1);
    const res = resolveTurn(b);
    // Recoil = ceil(15 * 0.5) = 8 per parry -> 16 total (boss poise 8 -> 5 -> 2, not staggered)
    assert.equal(res.turnRecord.beats[1].after.boss.hp, 84);
    // Oathkeeper heals 5 ONCE (not 10) and grants +1 draw ONCE -> 6 cards
    assert.equal(res.nextState.player.hp, 55);
    assert.equal(res.nextState.hand.length, 6);
  });

  it('executioner_ring adds +4 dmg to attacks vs staggered enemy this turn and +1 draw next turn', () => {
    let b = makeSandboxBattle(
      [
        { id: 's1', defId: 'slash' },
        { id: 's2', defId: 'slash' },
      ],
      { relics: ['executioner_ring'], bossHp: 100, bossPoise: 1 }
    );
    b.drawPile = Array.from({ length: 8 }, (_, i) => ({ instanceId: `d${i}`, defId: 'slash' }));
    b = placeCardOnTimeline(b, 's1', 0);
    b = placeCardOnTimeline(b, 's2', 1);
    const res = resolveTurn(b);
    const beat1Hit =
      res.turnRecord.beats[1].events.find((e) => e.kind === 'hit' && e.target === 'boss')?.amount ??
      0;
    // (slash 6 + executioner_ring 4) * 1.5 stagger multiplier = 15
    assert.equal(beat1Hit, Math.round(((CARD_DEFINITIONS.slash.damage ?? 6) + 4) * 1.5));
    assert.equal(res.nextState.hand.length, 6);
  });

  it('spiked_boundary_stele deals +10 dmg, +2 poise, and bounces enemy 2 tiles inward on wall slam', () => {
    let b = makeSandboxBattle([{ id: 'cs', defId: 'cold_surge' }], {
      relics: ['spiked_boundary_stele'],
      playerPos: 7,
      bossPos: 8,
      bossHp: 100,
      bossPoise: 6,
    });
    b = placeCardOnTimeline(b, 'cs', 0);
    const res = resolveTurn(b);
    // Base 6 + wall slam 4 + stele 10 = 20 dmg; base poise 1 + wall slam 1 + stele 2 = 4 poise; bounces from 9 -> 7 (or 6 if player occupies 7)
    assert.equal(res.turnRecord.beats[0].after.boss.hp, 80);
    assert.equal(res.turnRecord.beats[0].after.boss.poise, 2);
    assert.ok(res.turnRecord.beats[0].after.boss.pos < 9, 'enemy bounces inward off boundary');
  });

  it('cloranthy_ring grants +1 draw on first action card per turn', () => {
    let b = makeSandboxBattle([{ id: 'r1', defId: 'roll' }], {
      relics: ['cloranthy_ring'],
    });
    b.drawPile = Array.from({ length: 8 }, (_, i) => ({ instanceId: `d${i}`, defId: 'slash' }));
    b = placeCardOnTimeline(b, 'r1', 0);
    const res = resolveTurn(b);
    assert.equal(res.nextState.hand.length, 6);
  });

  it('red_tearstone grants 25% ceil lifesteal and 2-beat part-1 super armor at <=40% HP', () => {
    let b = makeSandboxBattle([{ id: 'hs', defId: 'arcane_greatslash' }], {
      relics: ['red_tearstone'],
      playerHp: 20,
      playerMaxHp: 70,
      bossHp: 100,
    });
    b.player.poise = 1;
    b.boss.intent = makeAttackIntent(6, { poiseDamage: 2 });
    b = placeCardOnTimeline(b, 'hs', 0);
    const res = resolveTurn(b);
    assert.equal(
      res.turnRecord.beats[0].after.player.staggeredThisTurn,
      false,
      'red_tearstone grants super armor during 2-beat charge'
    );
    const hit1 =
      res.turnRecord.beats[1].events.find((e) => e.kind === 'hit' && e.target === 'boss')?.amount ??
      0;
    assert.ok(hit1 >= 12, 'arcane_greatslash lands on beat 2 uninterrupted');
    const healEv = res.turnRecord.beats[1].events.find(
      (e) => e.kind === 'heal' && e.target === 'player'
    );
    assert.equal(healEv?.amount, Math.ceil(hit1 * 0.25), '25% ceil lifesteal');
  });

  it('elemental_furnace blasts enemy for 6 dmg on overwrite, luminous_talisman grants +3 shield per enchant trigger', () => {
    let b = makeSandboxBattle(
      [
        { id: 'f1', defId: 'fireball' },
        { id: 'w1', defId: 'gale_blade' },
        { id: 's1', defId: 'slash' },
      ],
      { relics: ['elemental_furnace', 'luminous_talisman'], bossHp: 100 }
    );
    b = placeCardOnTimeline(b, 'f1', 0);
    b = placeCardOnTimeline(b, 'w1', 1);
    b = placeCardOnTimeline(b, 's1', 2);
    const res = resolveTurn(b);
    // Beat 1 overwrites fire with wind -> elemental_furnace deals 6 bonus dmg
    const blastEv = res.turnRecord.beats[1].events.find(
      (e) => e.kind === 'counter_blast' && e.target === 'boss'
    );
    assert.equal(blastEv?.amount, 6);
    // Beat 2 slash triggers wind enchant -> luminous_talisman grants +3 shield
    assert.equal(res.turnRecord.beats[2].after.player.shield, 3);
  });

  it('origami_sigil hops trap forward at 50% power and collapse_sigil adds +4 dmg & ±1 tile radius', () => {
    let b = makeSandboxBattle([{ id: 'st', defId: 'sky_thunder_sigil' }], {
      relics: ['origami_sigil', 'collapse_sigil'],
      playerPos: 2,
      bossPos: 6,
      bossHp: 100,
      bossPoise: 8,
    });
    // Place sky_thunder_sigil (base radius 0) on tile 5; boss is at tile 6 -> hit ONLY because collapse_sigil expands radius to ±1!
    b = placeCardOnTimeline(b, 'st', 0);
    b = updateSlotOption(b, 0, { targetTile: 5 });
    const res = resolveTurn(b);
    // Beat 2: sky_thunder_sigil detonates at tile 5 -> hits boss at 6 for (15 + 4) = 19 dmg, AND spawns origami echo at tile 6
    assert.equal(res.turnRecord.beats[2].after.boss.hp, 81);
    assert.equal(res.turnRecord.beats[2].after.traps.length, 1);
    assert.equal(res.turnRecord.beats[2].after.traps[0].tile, 6);
    assert.equal(res.turnRecord.beats[2].after.traps[0].echo, true);
    // Beat 3: origami echo detonates at tile 6 for round(19 * 0.5) = 10 dmg
    assert.equal(res.turnRecord.beats[3].after.boss.hp, 71);
  });

  it('eternal_ember adds +2 burn tick damage', () => {
    let b = makeSandboxBattle([], { relics: ['eternal_ember'], bossHp: 100 });
    b.boss.burn = 2;
    const res = resolveTurn(b);
    // Beat 0 burn tick = 2 + 2 = 4 dmg (burn becomes 1)
    assert.equal(res.turnRecord.beats[0].after.boss.hp, 96);
  });

  it('warm_ashen_flask grants 4 uses & 30 heal; drunkard_gourd breathes fire and buffs next beat +6 dmg', () => {
    let b = makeSandboxBattle([{ id: 's1', defId: 'slash' }], {
      relics: ['warm_ashen_flask', 'drunkard_gourd'],
      playerHp: 30,
      playerPos: 4,
      bossPos: 5,
      bossHp: 100,
    });
    assert.equal(b.player.flaskCharges, PLAYER_MAX_FLASKS + 1);
    // Flask is 2 beats (beats 0 & 1 -> drinks on Beat 1), slash on Beat 2!
    b = placeFlaskOnTimeline(b, 0);
    b = placeCardOnTimeline(b, 's1', 2);
    const res = resolveTurn(b);
    assert.equal(res.turnRecord.beats[1].after.player.hp, 30 + FLASK_HEAL_AMOUNT + 5);
    // Drunkard gourd deals 10 fire dmg + 2 burn + 1 knockback (5 -> 6), then burn ticks 2 at beat 1 end
    assert.equal(res.turnRecord.beats[1].after.boss.pos, 6);
    assert.equal(res.turnRecord.beats[1].after.boss.hp, 100 - 10 - 2);
    // Beat 2 slash (range 1~2 hits tile 6 from 4) gets +6 bonus dmg
    const slashDmg =
      res.turnRecord.beats[2].events.find((e) => e.kind === 'hit' && e.target === 'boss')?.amount ??
      0;
    assert.equal(slashDmg, (CARD_DEFINITIONS.slash.damage ?? 6) + 6);
  });

  it('Boss relics: champion_blood_axe, valhalla_inverted_crown, and valhalla_afterglow enforce exact buffs & drawbacks', () => {
    // 1. champion_blood_axe: +4 sword dmg, +1 sword poise, permanently 0 shield
    let axe = makeSandboxBattle(
      [
        { id: 's1', defId: 'slash' },
        { id: 'g1', defId: 'ironwall_crush' },
      ],
      { relics: ['champion_blood_axe'], bossHp: 100, bossPoise: 5 }
    );
    axe = placeCardOnTimeline(axe, 's1', 0);
    axe = placeCardOnTimeline(axe, 'g1', 1);
    const axeRes = resolveTurn(axe);
    assert.equal(axeRes.turnRecord.beats[0].after.boss.hp, 100 - ((CARD_DEFINITIONS.slash.damage ?? 6) + 4));
    assert.equal(axeRes.turnRecord.beats[0].after.boss.poise, 3, 'base 1 + 1 axe = 2 poise dmg');
    assert.equal(axeRes.turnRecord.beats[1].after.player.shield, 0, 'cannot gain any shield');

    // 2. valhalla_inverted_crown: draw 7 cards & lose 6 HP on reshuffle
    const crownDeck: CardInstance[] = Array.from({ length: 10 }, (_, i) => ({
      instanceId: `cd${i}`,
      defId: 'slash',
    }));
    const crown = createInitialBattle(9100, {
      enemyId: 'winter_lancer',
      deck: crownDeck,
      relics: ['valhalla_inverted_crown'],
      playerHp: 70,
    });
    assert.equal(crown.hand.length, 7, 'draws 7 cards on Turn 1');
    // Force reshuffle at end of Turn 1: 1 card in drawPile, 9 in discardPile
    crown.drawPile = [crownDeck[0]];
    crown.discardPile = crownDeck.slice(1);
    crown.hand = [];
    crown.boss.intent = makeIdleIntent();
    const crownRes = resolveTurn(crown);
    assert.equal(crownRes.nextState.hand.length, 7);
    assert.equal(crownRes.nextState.player.hp, 64, 'reshuffling deals 6 self-damage');

    // 3. valhalla_afterglow: draw 6 cards & max poise = 4, no drawback
    const glow = createInitialBattle(9101, {
      enemyId: 'winter_lancer',
      deck: crownDeck,
      relics: ['valhalla_afterglow'],
    });
    assert.equal(glow.hand.length, 6);
    assert.equal(glow.player.maxPoise, PLAYER_MAX_POISE + 1);
    assert.equal(glow.player.poise, PLAYER_MAX_POISE + 1);
  });
});

describe('10 Narrative Events, 5 Event Cards & 8 Event Relics', () => {
  it('Event 1 (frozen_reflection): duplicates cursed card (-4 HP on play) & launches 3-turn Mirror Duel with timeout and mirror_afterimage', () => {
    const baseRun = enterMapNode(createInitialRun('expedition', 7001), 'n0_2')!.nextRun;
    const ev = EVENT_DEFINITIONS.frozen_reflection;

    // Option A: duplicate card with -4 HP curse
    const dupOpt = ev.options.find((o) => o.id === 'clap_reflection')!;
    const sourceCard = baseRun.masterDeck.find((c) => c.defId === 'slash')!;
    const dupRes = applyEventOption(baseRun, dupOpt, {
      pickedCardInstanceId: sourceCard.instanceId,
    });
    assert.equal(dupRes.nextRun.masterDeck.length, baseRun.masterDeck.length + 1);
    const cloned = dupRes.nextRun.masterDeck[dupRes.nextRun.masterDeck.length - 1];
    assert.equal(cloned.mirrorCursed, true);
    assert.equal(cloned.selfDamageOnPlay, 4);

    // Playing cursed clone deducts 4 HP
    let b = createInitialBattle(7010, {
      enemyId: 'winter_lancer',
      deck: [cloned],
      playerHp: 50,
    });
    b.hand = [cloned];
    b.player.pos = 4;
    b.boss.pos = 5;
    b.boss.intent = makeIdleIntent();
    b = placeCardOnTimeline(b, cloned.instanceId, 0);
    const playRes = resolveTurn(b);
    assert.equal(playRes.turnRecord.beats[0].after.player.hp, 46, 'Cursed mirror card costs 4 HP');

    // Option B: 3-turn Mirror Duel timeout vs victory -> mirror_afterimage
    const shatterOpt = ev.options.find((o) => o.id === 'shatter_reflection')!;
    const duelRes = applyEventOption(baseRun, shatterOpt);
    assert.ok(duelRes.launchSpecialBattle);
    assert.equal(duelRes.launchSpecialBattle.enemyId, 'frost_mirror_self');
    assert.equal(duelRes.launchSpecialBattle.turnLimit, 3);

    // Timeout on Turn 3
    let mb = createInitialBattle(7011, {
      enemyId: 'frost_mirror_self',
      deck: baseRun.masterDeck,
      specialBattleConfig: duelRes.launchSpecialBattle,
    });
    mb.turn = 3;
    mb.boss.hp = 30;
    mb.boss.intent = makeIdleIntent();
    const timeoutRes = resolveTurn(mb);
    assert.equal(timeoutRes.nextState.timedOut, true);
    const timeoutOutcome = resolveSpecialBattleOutcome(
      baseRun,
      duelRes.launchSpecialBattle,
      true
    );
    assert.ok(!timeoutOutcome.nextRun.relics.includes('mirror_afterimage'));

    // Victory grants mirror_afterimage; test 50% Beat 1 afterimage followup
    const winOutcome = resolveSpecialBattleOutcome(baseRun, duelRes.launchSpecialBattle, false);
    assert.ok(winOutcome.nextRun.relics.includes('mirror_afterimage'));

    let ab = makeSandboxBattle([{ id: 'sl1', defId: 'slash' }], {
      relics: ['mirror_afterimage'],
      bossHp: 100,
    });
    ab = placeCardOnTimeline(ab, 'sl1', 0);
    const afterRes = resolveTurn(ab);
    // Slash 6 dmg + 50% afterimage (3 dmg) = 9 total dmg
    assert.equal(afterRes.turnRecord.beats[0].after.boss.hp, 91);
  });

  it('Event 2 (champion_scabbard): mothers_scabbard cuts Boss P1 & P2 maxPoise by 2; shattered_heart_core doubles dmg vs full-HP enemies', () => {
    const baseRun = enterMapNode(createInitialRun('expedition', 7002), 'n0_2')!.nextRun;
    const ev = EVENT_DEFINITIONS.champion_scabbard;

    const scabbardRes = applyEventOption(
      baseRun,
      ev.options.find((o) => o.id === 'accept_scabbard')!
    );
    assert.ok(scabbardRes.nextRun.relics.includes('mothers_scabbard'));

    const bossNoScabbard = createInitialBattle(7020, { enemyId: 'northern_champion' });
    const bossWithScabbard = createInitialBattle(7020, {
      enemyId: 'northern_champion',
      relics: ['mothers_scabbard'],
    });
    assert.equal(bossWithScabbard.mothersScabbardTriggered, true);
    assert.equal(bossWithScabbard.boss.maxPoise, bossNoScabbard.boss.maxPoise - 2);

    // Trigger Phase 2 transition and verify Phase 2 maxPoise is also reduced by 2 (10 -> 8)
    let p2Battle = createInitialBattle(7021, {
      enemyId: 'northern_champion',
      relics: ['mothers_scabbard'],
      deck: [{ instanceId: 's1', defId: 'slash' }],
    });
    p2Battle.hand = [{ instanceId: 's1', defId: 'slash' }];
    p2Battle.player.pos = 4;
    p2Battle.boss.pos = 5;
    p2Battle.boss.hp = 60; // Below Phase 2 threshold after hit
    p2Battle.boss.intent = makeIdleIntent();
    p2Battle = placeCardOnTimeline(p2Battle, 's1', 0);
    const p2Res = resolveTurn(p2Battle);
    assert.equal(p2Res.nextState.boss.phase, 2);
    assert.equal(p2Res.nextState.boss.maxPoise, 10, 'Phase 2 poise 12 - 2 = 10 with mothers_scabbard');

    // Shattered Heart Core doubles damage vs full-HP enemies
    let fullHpBattle = makeSandboxBattle([{ id: 's1', defId: 'slash' }], {
      relics: ['shattered_heart_core'],
      bossHp: 100,
    });
    fullHpBattle.boss.hp = fullHpBattle.boss.maxHp;
    fullHpBattle = placeCardOnTimeline(fullHpBattle, 's1', 0);
    const coreRes = resolveTurn(fullHpBattle);
    assert.equal(
      coreRes.turnRecord.beats[0].after.boss.hp,
      fullHpBattle.boss.maxHp - (CARD_DEFINITIONS.slash.damage ?? 6) * 2
    );
  });

  it('Event 3 (mad_barbarians_snowman): snowman_helmet grants immunity and cancels attacker next beat', () => {
    const baseRun = enterMapNode(createInitialRun('expedition', 7003), 'n0_2')!.nextRun;
    const helpOpt = EVENT_DEFINITIONS.mad_barbarians_snowman.options.find(
      (o) => o.id === 'place_helmet_on_snowman'
    )!;
    const res = applyEventOption(baseRun, helpOpt);
    assert.ok(res.nextRun.masterDeck.some((c) => c.defId === 'snowman_helmet'));

    let b = makeSandboxBattle([{ id: 'sh', defId: 'snowman_helmet' }], {
      playerPos: 4,
      bossPos: 5,
      playerHp: 50,
    });
    b.boss.intent = [
      makeAttackAction(14, { knockback: 2 }),
      makeAttackAction(14),
      makeIdleAction(),
      makeIdleAction(),
    ];
    b = placeCardOnTimeline(b, 'sh', 0);
    const turn = resolveTurn(b);
    assert.equal(turn.turnRecord.beats[0].after.player.hp, 50, 'snowman_helmet blocks all damage');
    assert.equal(turn.turnRecord.beats[0].after.player.pos, 4, 'snowman_helmet blocks knockback');
    assert.equal(turn.turnRecord.beats[1].bossCancelled, true, 'attacker next beat is cancelled');
    assert.equal(turn.turnRecord.beats[1].after.player.hp, 50, 'cancelled beat deals 0 damage');
  });

  it('Event 4 (eldritch_rift): undying_cracked_heart revives at 25 HP + staggers + +4 dmg; abyssal_sever blocks shield/heal & doubles damage', () => {
    const baseRun = enterMapNode(createInitialRun('expedition', 7004), 'n0_2')!.nextRun;
    const pactOpt = EVENT_DEFINITIONS.eldritch_rift.options.find((o) => o.id === 'shatter_flasks_pact')!;
    const pactRes = applyEventOption(baseRun, pactOpt);
    assert.equal(pactRes.nextRun.flasksDisabled, true);
    assert.ok(pactRes.nextRun.relics.includes('undying_cracked_heart'));

    // Revive once per battle at 25 HP, stagger boss, +4 dmg rest of battle
    let rev = makeSandboxBattle([{ id: 's1', defId: 'slash' }], {
      relics: ['undying_cracked_heart'],
      playerHp: 5,
      bossHp: 100,
      bossPoise: 5,
    });
    rev.flasksDisabled = true;
    rev.player.flaskCharges = 0;
    rev.boss.intent = [makeAttackAction(20), makeIdleAction(), makeIdleAction(), makeIdleAction()];
    rev = placeCardOnTimeline(rev, 's1', 1);
    const revRes = resolveTurn(rev);
    assert.equal(revRes.turnRecord.beats[0].after.player.hp, 25, 'Revives at 25 HP');
    assert.equal(revRes.turnRecord.beats[0].after.boss.staggeredThisTurn, true, 'Staggers enemy');
    assert.equal(revRes.nextState.undyingReviveUsed, true);
    assert.equal(revRes.nextState.undyingDamageBonus, 4);
    // Beat 1 slash: (6 + 4 undying) * 1.5 stagger = 15 dmg
    const beat1Hit =
      revRes.turnRecord.beats[1].events.find((e) => e.kind === 'hit' && e.target === 'boss')?.amount ?? 0;
    assert.equal(beat1Hit, 15);

    // Abyssal Sever: blocks shield/heal & doubles all damage for the rest of the turn
    let ab = makeSandboxBattle(
      [
        { id: 'as', defId: 'abyssal_sever' },
        { id: 'sg', defId: 'shield_guard' },
        { id: 'sl', defId: 'slash' },
      ],
      { bossHp: 100 }
    );
    ab = placeCardOnTimeline(ab, 'as', 0);
    ab = placeCardOnTimeline(ab, 'sg', 1);
    ab = placeCardOnTimeline(ab, 'sl', 2);
    const abRes = resolveTurn(ab);
    assert.equal(abRes.turnRecord.beats[1].after.player.shield, 0, 'Cannot gain shield under abyssal_sever');
    assert.equal(abRes.turnRecord.beats[2].after.boss.hp, 88, 'Slash deals 6 * 2 = 12 dmg');
  });

  it('Event 5 (endless_corpse_gamble): supports press-your-luck rounds, cashout, and reapers_loaded_dice 1x free mulligan', () => {
    const baseRun = enterMapNode(createInitialRun('expedition', 7005), 'n0_2')!.nextRun;
    // Find a deterministic seed where Round 1 wins
    let r1 = resolveCorpseGambleRound({ ...baseRun, rngState: 101 }, 1);
    for (let s = 1; s < 50 && !r1.won; s++) {
      r1 = resolveCorpseGambleRound({ ...baseRun, rngState: s * 37 }, 1);
    }
    assert.equal(r1.won, true);
    assert.equal(r1.nextRun.playerHp, baseRun.playerHp - 8);

    const cashed = cashOutCorpseGamble(r1.nextRun, 1);
    assert.equal(cashed.nextRun.masterDeck.length, baseRun.masterDeck.length + 1);

    // Reaper's Loaded Dice mulligan works once per turn
    let mb = createInitialBattle(7055, {
      enemyId: 'winter_lancer',
      relics: ['reapers_loaded_dice'],
    });
    const firstCardId = mb.hand[0].instanceId;
    const afterMulligan = mulliganHandCards(mb, [firstCardId]);
    assert.equal(afterMulligan.mulliganUsedThisTurn, true);
    assert.equal(afterMulligan.hand.length, mb.hand.length);
    assert.ok(!afterMulligan.hand.some((c) => c.instanceId === firstCardId));
    // Second mulligan in same turn is blocked
    const secondAttempt = mulliganHandCards(afterMulligan, [afterMulligan.hand[0].instanceId]);
    assert.equal(secondAttempt, afterMulligan);
  });

  it('Event 6 (mad_ghost_forge): fuses sword+magic into forged_spellblade (dual tag) & frenzies all slashes (+3 dmg, -1 HP)', () => {
    const baseRun = enterMapNode(createInitialRun('expedition', 7006), 'n0_2')!.nextRun;
    const swordCard = baseRun.masterDeck.find((c) => c.defId === 'slash')!;
    const magicCard = baseRun.masterDeck.find((c) => c.defId === 'fireball')!;

    const preview = buildForgedSpellbladeMeta(swordCard, magicCard);
    const expectedForgedDmg = Math.ceil(
      ((CARD_DEFINITIONS.slash.damage ?? 6) + (CARD_DEFINITIONS.fireball.damage ?? 4)) * 0.8
    );
    assert.equal(preview.damage, expectedForgedDmg);
    assert.equal(preview.element, 'fire');

    const fuseOpt = EVENT_DEFINITIONS.mad_ghost_forge.options.find((o) => o.id === 'forge_spellblade_card')!;
    const fuseRes = applyEventOption(baseRun, fuseOpt, {
      forgeSwordInstanceId: swordCard.instanceId,
      forgeMagicInstanceId: magicCard.instanceId,
    });
    assert.equal(fuseRes.nextRun.masterDeck.length, baseRun.masterDeck.length - 1);
    const forged = fuseRes.nextRun.masterDeck.find((c) => c.defId === 'forged_spellblade')!;
    assert.ok(forged);
    const eff = getEffectiveCardForInstance(forged);
    assert.equal(eff.damage, expectedForgedDmg);
    assert.equal(eff.element, 'fire');

    // Frenzied slashes
    const frenzyOpt = EVENT_DEFINITIONS.mad_ghost_forge.options.find((o) => o.id === 'quench_slashes_in_ghostfire')!;
    const frenzyRes = applyEventOption(baseRun, frenzyOpt);
    const frenziedSlash = frenzyRes.nextRun.masterDeck.find((c) => c.defId === 'slash')!;
    assert.equal(frenziedSlash.bonusDamage, 3);
    assert.equal(frenziedSlash.selfDamageOnPlay, 1);
  });

  it('Event 7 (suspended_valhalla_shard): broken_valhalla_hourglass expands timeline to 5 beats & drains 1 HP on 0-dmg beats; +5 dmg on 2-beat cards', () => {
    const baseRun = enterMapNode(createInitialRun('expedition', 7007), 'n0_2')!.nextRun;
    const ev = EVENT_DEFINITIONS.suspended_valhalla_shard;

    // 5-beat timeline + 0-dmg beat -1 HP
    let b = makeSandboxBattle([{ id: 's1', defId: 'slash' }], {
      relics: ['broken_valhalla_hourglass'],
      playerHp: 50,
      bossHp: 100,
    });
    assert.equal(b.timeline.length, 5, 'Hourglass expands timeline to 5 beats');
    b = placeCardOnTimeline(b, 's1', 4); // Place slash on Beat 5 (index 4)
    const res = resolveTurn(b);
    assert.equal(res.turnRecord.beats.length, 5);
    assert.equal(res.turnRecord.beats[4].after.boss.hp, 94, 'Beat 5 slash hits boss');
    // Beats 0..3 dealt 0 dmg -> -4 HP; Beat 4 dealt 6 dmg -> 0 HP drain => 46 HP
    assert.equal(res.nextState.player.hp, 46);

    // Heavy 2-beat cards +5 dmg
    const heavyOpt = ev.options.find((o) => o.id === 'scrape_gold_dust')!;
    const heavyRes = applyEventOption(baseRun, heavyOpt);
    const twoBeatCard = heavyRes.nextRun.masterDeck.find(
      (c) => CARD_DEFINITIONS[c.defId].beats === 2
    )!;
    assert.equal(twoBeatCard.bonusDamage, 5);
  });

  it('Event 8 (three_eyed_crow): trades relic, sells max HP for crow_storm (all 9 tiles + scramble), and grants next-battle 12 shield', () => {
    const baseRun = enterMapNode(createInitialRun('expedition', 7008), 'n0_2')!.nextRun;
    const ev = EVENT_DEFINITIONS.three_eyed_crow;

    // Trade 1 relic for 2 regular relics
    const tradeOpt = ev.options.find((o) => o.id === 'trade_relic_to_crow')!;
    const tradeRes = applyEventOption(baseRun, tradeOpt);
    assert.equal(tradeRes.nextRun.relics.length, baseRun.relics.length + 1);

    // Next battle +12 shield
    const featherOpt = ev.options.find((o) => o.id === 'shoo_crow_away')!;
    const featherRes = applyEventOption(baseRun, featherOpt);
    assert.equal(featherRes.nextRun.nextBattleStartShield, 12);
    const bShield = createInitialBattle(7080, {
      enemyId: 'winter_lancer',
      extraStartShield: featherRes.nextRun.nextBattleStartShield,
    });
    assert.equal(bShield.player.shield, 12);

    // Crow Storm hits anywhere (even dist 8) for 8 dmg + 1 poise and scrambles enemy position
    let cb = makeSandboxBattle([{ id: 'cs', defId: 'crow_storm' }], {
      playerPos: 1,
      bossPos: 9,
      bossHp: 100,
      bossPoise: 5,
    });
    cb = placeCardOnTimeline(cb, 'cs', 0);
    const csRes = resolveTurn(cb);
    assert.equal(csRes.turnRecord.beats[0].after.boss.hp, 92);
    assert.equal(csRes.turnRecord.beats[0].after.boss.poise, 4);
    assert.notEqual(csRes.turnRecord.beats[0].after.boss.pos, 9, 'crow_storm scrambles enemy tile');
  });

  it('Event 9 (frozen_ancient_battlefield): azure_thunder_cleave ignores shield +2 poise with Thunder; obsidian_shadow_blade doubles next beat dmg after pass-through', () => {
    // Azure Thunder Cleave with Thunder enchant ignores shield and deals +2 extra poise
    let az = makeSandboxBattle([{ id: 'az', defId: 'azure_thunder_cleave' }], {
      playerPos: 2,
      bossPos: 6, // dist 4 (within 1~5)
      bossHp: 100,
      bossPoise: 6,
    });
    az.player.enchants = ['thunder'];
    az.boss.shield = 20;
    az = placeCardOnTimeline(az, 'az', 0);
    const azRes = resolveTurn(az);
    // 16 base + 4 thunder enchant = 20 dmg bypassing 20 shield! Poise: 2 base + 2 thunder bonus = 4 poise!
    assert.equal(azRes.turnRecord.beats[1].after.boss.hp, 80, 'Thunder-enchanted cleave ignores shield');
    assert.equal(azRes.turnRecord.beats[1].after.boss.poise, 2, 'Deals 2 + 2 = 4 poise damage');

    // Obsidian Shadow Blade: passing through enemy doubles next beat damage
    let ob = makeSandboxBattle(
      [
        { id: 'd1', defId: 'dash_step' },
        { id: 's1', defId: 'slash' },
      ],
      { relics: ['obsidian_shadow_blade'], playerPos: 4, bossPos: 5, bossHp: 100 }
    );
    ob = placeCardOnTimeline(ob, 'd1', 0);
    ob = updateSlotOption(ob, 0, { direction: 1 });
    ob = placeCardOnTimeline(ob, 's1', 1);
    const obRes = resolveTurn(ob);
    assert.equal(obRes.turnRecord.beats[0].after.player.pos, 7, 'dash_step passes through boss');
    assert.equal(obRes.turnRecord.beats[1].after.boss.hp, 88, 'Slash doubled from 6 to 12 dmg');
  });

  it('Event 10 (intact_snow_bonfire): full heals, purges up to 2 cards, and first_flame_ember turns flask into 1-beat instant drink', () => {
    const baseRun = enterMapNode(createInitialRun('expedition', 7010), 'n0_2')!.nextRun;
    const ev = EVENT_DEFINITIONS.intact_snow_bonfire;

    // 100% full heal
    const hurtRun = { ...baseRun, playerHp: 15 };
    const healRes = applyEventOption(hurtRun, ev.options.find((o) => o.id === 'sit_listen_to_snow')!);
    assert.equal(healRes.nextRun.playerHp, hurtRun.playerMaxHp);

    // Purge 2 cards
    const purgeRes = applyEventOption(
      baseRun,
      ev.options.find((o) => o.id === 'burn_distractions')!,
      { pickedCardInstanceIds: [baseRun.masterDeck[0].instanceId, baseRun.masterDeck[1].instanceId] }
    );
    assert.equal(purgeRes.nextRun.masterDeck.length, baseRun.masterDeck.length - 2);

    // First Flame Ember -> 1-beat instant flask
    let fb = makeSandboxBattle([], {
      relics: ['first_flame_ember'],
      playerHp: 30,
      playerMaxHp: 70,
    });
    fb = placeFlaskOnTimeline(fb, 0);
    assert.equal(fb.timeline[0]?.kind, 'flask');
    assert.equal(fb.timeline[0]?.totalBeats, 1, 'First Flame Ember makes flask 1 beat');
    assert.equal(fb.timeline[1], null, 'Beat 2 stays free');
    const fbRes = resolveTurn(fb);
    assert.equal(fbRes.turnRecord.beats[0].after.player.hp, 30 + FLASK_HEAL_AMOUNT);
  });
});

