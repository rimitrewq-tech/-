import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BOSS_ACTIONS } from './data/enemies';
import {
  createInitialBattle,
  resolveTurn,
  simulateAllGhostPreviews,
} from './engine';
import type { BattleState, PlayerSlotAction } from './types';

function makeWarlockState(intentIds: (keyof typeof BOSS_ACTIONS)[]): BattleState {
  const base = createInitialBattle(1001, {
    enemyId: 'abyss_whisperer',
  });
  return {
    ...base,
    player: {
      ...base.player,
      pos: 3,
      facing: 1,
      hp: 70,
      maxHp: 70,
      poise: 5,
      maxPoise: 5,
      shield: 0,
    },
    boss: {
      ...base.boss,
      pos: 6,
      facing: -1,
      hp: 80,
      maxHp: 80,
      poise: 5,
      maxPoise: 5,
      shield: 0,
      intent: intentIds.map((id) => BOSS_ACTIONS[id]) as BattleState['boss']['intent'],
    },
    enemyHazards: [],
    timeline: [null, null, null, null],
  };
}

function makeChampionState(intentIds: (keyof typeof BOSS_ACTIONS)[]): BattleState {
  const base = createInitialBattle(1002, {
    enemyId: 'northern_champion',
  });
  return {
    ...base,
    player: {
      ...base.player,
      pos: 4,
      facing: 1,
      hp: 70,
      maxHp: 70,
      poise: 5,
      maxPoise: 5,
      shield: 0,
    },
    boss: {
      ...base.boss,
      pos: 6,
      facing: -1,
      hp: 150,
      maxHp: 150,
      poise: 5,
      maxPoise: 5,
      shield: 0,
      intent: intentIds.map((id) => BOSS_ACTIONS[id]) as BattleState['boss']['intent'],
    },
    enemyHazards: [],
    timeline: [null, null, null, null],
  };
}

function makeCardSlot(
  defId: PlayerSlotAction['defId'],
  beatIndex: number,
  extra?: Partial<PlayerSlotAction>
): PlayerSlotAction {
  return {
    kind: 'card',
    cardInstanceId: `test-${defId}-${beatIndex}`,
    defId,
    startBeat: beatIndex,
    part: 1,
    totalBeats: 1,
    ...extra,
  };
}

describe('Void Rift Rework & Boss Valhalla Echo Mechanics', () => {
  it('abyss_position_swap places void_rift beside Warlock (never under himself) and never self-detonates', () => {
    const state = makeWarlockState([
      'abyss_position_swap',
      'abyss_chant',
      'abyss_chant',
      'abyss_chant',
    ]);
    const { turnRecord } = resolveTurn(state);
    const beat1 = turnRecord.beats[0];
    const riftsAfterSwap = (beat1.after.enemyHazards ?? []).filter((h) => h.kind === 'void_rift');
    assert.equal(riftsAfterSwap.length, 1, 'Swap should spawn 1 Void Rift');
    assert.notEqual(
      riftsAfterSwap[0].tile,
      beat1.after.boss.pos,
      'Void Rift must never be placed directly under the Warlock after swap'
    );
    assert.equal(
      turnRecord.finalBoss.hp,
      state.boss.hp,
      'Warlock must not self-detonate his own Void Rift'
    );
  });

  it('abyss_position_swap teleports player cleanly without sweeping intermediate Void Rifts', () => {
    const base = makeWarlockState([
      'void_rift_tear',
      'abyss_position_swap',
      'abyss_chant',
      'abyss_chant',
    ]);
    const state: BattleState = {
      ...base,
      player: { ...base.player, pos: 3 },
      boss: { ...base.boss, pos: 7 },
    };
    const { turnRecord } = resolveTurn(state);
    const beat2 = turnRecord.beats[1];
    assert.equal(beat2.after.player.pos, 7, 'Player should swap to Warlock tile 7');
    assert.equal(beat2.after.boss.pos, 3, 'Warlock should swap to Player tile 3');
    const sweptDetonation = beat2.events.find(
      (e) => e.kind === 'trap_detonate' && e.target === 'player'
    );
    assert.equal(
      sweptDetonation,
      undefined,
      'Teleport swap must not sweep intermediate Void Rifts between tiles 3 and 7'
    );
    assert.equal(
      beat2.after.player.hp,
      beat2.before.player.hp,
      'Player should take 0 damage from teleporting over an intermediate Void Rift'
    );
  });

  it('player stepping onto an armed void_rift triggers ONCE (6 dmg, 1 poise) and consumes the rift', () => {
    const base = makeWarlockState([
      'abyss_chant',
      'abyss_chant',
      'abyss_chant',
      'abyss_chant',
    ]);
    const state: BattleState = {
      ...base,
      enemyHazards: [
        {
          id: 'rift-1',
          kind: 'void_rift',
          tile: 4,
          countdown: 0,
          damage: 6,
          poiseDamage: 1,
          turnsRemaining: 2,
          label: '深渊裂隙',
        },
      ],
      timeline: [
        { kind: 'sidestep', direction: 1, startBeat: 0, part: 1, totalBeats: 1 },
        null,
        null,
        null,
      ],
    };
    const { turnRecord } = resolveTurn(state);
    const b1 = turnRecord.beats[0];
    assert.equal(b1.after.player.pos, 4);
    assert.equal(b1.before.player.hp - b1.after.player.hp, 6, 'Armed Void Rift deals 6 dmg once');
    assert.equal(
      (b1.after.enemyHazards ?? []).filter((h) => h.kind === 'void_rift').length,
      0,
      'Void Rift must be consumed after triggering once'
    );
    assert.equal(turnRecord.finalPlayer.hp, state.player.hp - 6);
  });

  it('rolling through/onto an armed void_rift dissolves it cleanly with 0 damage', () => {
    const base = makeWarlockState([
      'abyss_chant',
      'abyss_chant',
      'abyss_chant',
      'abyss_chant',
    ]);
    const state: BattleState = {
      ...base,
      enemyHazards: [
        {
          id: 'rift-roll',
          kind: 'void_rift',
          tile: 5,
          countdown: 0,
          damage: 6,
          poiseDamage: 1,
          turnsRemaining: 2,
          label: '深渊裂隙',
        },
      ],
      timeline: [makeCardSlot('roll', 0, { direction: 1 }), null, null, null],
    };
    const { turnRecord } = resolveTurn(state);
    const b1 = turnRecord.beats[0];
    assert.equal(b1.after.player.pos, 5);
    assert.equal(b1.after.player.hp, state.player.hp, 'Rolling onto Void Rift must take 0 damage');
    assert.equal(
      (b1.after.enemyHazards ?? []).filter((h) => h.kind === 'void_rift').length,
      0,
      'Rolling must dissolve the Void Rift'
    );
  });

  it('knocking the Warlock through a void_rift triggers 14 dmg + 2 poise backlash and consumes it', () => {
    const base = makeWarlockState([
      'abyss_chant',
      'abyss_chant',
      'abyss_chant',
      'abyss_chant',
    ]);
    // Water-enchanted Slash knocks Warlock 2 tiles (5 -> 7), passing straight through the Void Rift at tile 6!
    const state: BattleState = {
      ...base,
      player: { ...base.player, pos: 3, enchants: ['water'] },
      boss: { ...base.boss, pos: 5, shield: 0 },
      enemyHazards: [
        {
          id: 'rift-kb',
          kind: 'void_rift',
          tile: 6,
          countdown: 0,
          damage: 6,
          poiseDamage: 1,
          turnsRemaining: 2,
          label: '深渊裂隙',
        },
      ],
      timeline: [makeCardSlot('slash', 0), null, null, null],
    };
    const { turnRecord } = resolveTurn(state);
    const b1 = turnRecord.beats[0];
    const backlashEv = b1.events.find(
      (e) =>
        e.kind === 'trap_detonate' &&
        e.target === 'boss' &&
        e.label.includes('深渊裂隙反噬')
    );
    assert.ok(backlashEv, 'Knocking Warlock through Void Rift must trigger backlash event');
    assert.equal(backlashEv.amount, 14, 'Backlash damage should be 14');
    assert.equal(backlashEv.poiseAmount, 2, 'Backlash poise damage should be 2');
    assert.equal(
      (b1.after.enemyHazards ?? []).filter((h) => h.kind === 'void_rift').length,
      0,
      'Void Rift must be consumed upon backlash'
    );
  });

  it('abyss_rift_blast resonates and collapses all remaining void_rifts and caps active rifts at 3', () => {
    const base = makeWarlockState([
      'void_rift_tear',
      'void_rift_tear',
      'abyss_chant',
      'abyss_rift_blast',
    ]);
    const state: BattleState = {
      ...base,
      player: { ...base.player, pos: 1 },
      boss: { ...base.boss, pos: 8 },
      enemyHazards: [
        {
          id: 'pre-rift',
          kind: 'void_rift',
          tile: 1,
          countdown: 0,
          damage: 6,
          poiseDamage: 1,
          turnsRemaining: 2,
          label: '深渊裂隙',
        },
        {
          id: 'pre-rift-2',
          kind: 'void_rift',
          tile: 4,
          countdown: 0,
          damage: 6,
          poiseDamage: 1,
          turnsRemaining: 2,
          label: '深渊裂隙',
        },
      ],
      timeline: [
        { kind: 'sidestep', direction: 1, startBeat: 0, part: 1, totalBeats: 1 },
        null,
        null,
        null,
      ],
    };
    const { turnRecord } = resolveTurn(state);
    for (const beat of turnRecord.beats) {
      const riftCount = (beat.after.enemyHazards ?? []).filter((h) => h.kind === 'void_rift').length;
      assert.ok(riftCount <= 3, `Void Rift count (${riftCount}) must never exceed 3`);
    }
    const beat4 = turnRecord.beats[3];
    assert.equal(
      (beat4.after.enemyHazards ?? []).filter((h) => h.kind === 'void_rift').length,
      0,
      'abyss_rift_blast must collapse and clear all armed Void Rifts'
    );
    const collapseEv = beat4.events.find(
      (e) => e.kind === 'trap_detonate' && e.label.includes('裂隙共鸣坍缩')
    );
    assert.ok(collapseEv, 'abyss_rift_blast must emit a unified rift resonance collapse event');
  });

  it('valhalla_echo stores facing, detonates multi-tile echoes in ONE unified event, and previews echoDangerTiles on the next beat', () => {
    const state = makeChampionState([
      'valhalla_echo_slash',
      'winter_regather',
      'winter_regather',
      'winter_regather',
    ]);
    const previews = simulateAllGhostPreviews(state);
    assert.deepEqual(
      previews[0].echoDangerTiles,
      [],
      'Beat 1 should have no pre-existing echo danger tiles'
    );
    assert.ok(
      (previews[1].echoDangerTiles?.length ?? 0) >= 2,
      'Beat 2 preview must flag the 2-tile Valhalla Echo danger zone'
    );
    for (const et of previews[1].echoDangerTiles ?? []) {
      assert.ok(
        previews[1].bossDangerTiles.includes(et),
        `Echo tile ${et} must be merged into Beat 2 bossDangerTiles`
      );
    }

    const { turnRecord } = resolveTurn(state);
    const beat1Echoes = (turnRecord.beats[0].after.enemyHazards ?? []).filter(
      (h) => h.kind === 'valhalla_echo'
    );
    assert.equal(beat1Echoes.length, 2, 'valhalla_echo_slash should leave 2 echo tiles');
    assert.equal(beat1Echoes[0].facing, -1, 'valhalla_echo should record boss facing');

    const beat2Detonations = turnRecord.beats[1].events.filter(
      (e) => e.kind === 'trap_detonate' && e.actionId === 'valhalla_echo_slash'
    );
    assert.equal(
      beat2Detonations.length,
      1,
      'Multi-tile Valhalla Echo must emit ONE unified trap_detonate event instead of N duplicates'
    );
    assert.equal(
      beat2Detonations[0].tiles?.length,
      2,
      'Unified echo detonation event should carry all 2 echo tiles'
    );
  });
});
