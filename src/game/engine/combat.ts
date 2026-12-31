import {
  ARENA_MAX_TILE,
  ARENA_MIN_TILE,
  BOSS_PHASE2_AWAKEN_SHIELD,
  BOSS_PHASE2_CURSE_SELF_DMG,
  BOSS_PHASE2_DAMAGE_BONUS,
  BOSS_PHASE2_POISE,
  BOSS_PHASE2_THRESHOLD,
  CARD_DEFINITIONS,
  ELEMENT_META,
  FLASK_HEAL_AMOUNT,
  HAND_DRAW_COUNT,
  HAND_MAX_SIZE,
  PARRY_POISE_DAMAGE,
  WALL_SLAM_DAMAGE,
  WALL_SLAM_POISE,
} from '../data/cards';
import {
  ALL_SACRED_COMPONENTS,
  BLOOD_NUN_PAIN_MAX,
  BLOOD_NUN_TRANSFORM_DAMAGE_BONUS as SAINTESS_TRANSFORM_DAMAGE_BONUS,
  BLOOD_NUN_TRANSFORM_HEAL as SAINTESS_TRANSFORM_HEAL,
  BLOOD_NUN_TRANSFORM_LIFESTEAL_RATIO as SAINTESS_LIFESTEAL_RATIO,
  BLOOD_NUN_TRANSFORM_POISE_BONUS as SAINTESS_TRANSFORM_POISE_BONUS,
  BLOOD_NUN_TRANSFORM_RANGE_BONUS as SAINTESS_TRANSFORM_RANGE_BONUS,
  BLOOD_NUN_TRANSFORM_WAVE_DAMAGE as SAINTESS_TRANSFORM_WAVE_DAMAGE,
  BLOOD_NUN_TRANSFORM_WAVE_POISE as SAINTESS_TRANSFORM_WAVE_POISE,
  CROSS_KIND_META,
  SACRED_COMPONENT_META,
  computeSacredRelicStats,
} from '../data/bloodNunCards';
import { getEnemyPatternForTurn } from '../data/enemies';
import { aggregateRelicEffects } from '../data/relics';
import {
  BRAZIER_WALL_SLAM_BURN,
  applyWindToKnockbackDistance,
  applyWindToMoveDistance,
  computeWindForTurn,
  getActiveIceTileSet,
  getTerrainBounds,
  isBrazierTile,
} from '../data/terrains';
import type {
  BattleState,
  BeatResolution,
  CardDefId,
  CardDefinition,
  CardInstance,
  CombatEvent,
  CompanionState,
  CrossKind,
  CrossSummon,
  Direction,
  ElementType,
  EnemyHazard,
  EnemyHazardKind,
  GroundTrap,
  PlayerSlotAction,
  SacredComponentId,
  TrapKind,
  TurnRecord,
} from '../types';
import {
  clampTile,
  cloneCompanion,
  cloneCrosses,
  cloneEnemyHazards,
  cloneSacredRelic,
  cloneTraps,
  computeFacing,
  drawCards,
  getBossActionAtBeat,
  getEffectiveDefForSlot,
  getFrostSigilBlastTiles,
  getLegalCrossTiles,
  getLegalTrapTiles,
  getRangeTiles,
  getThunderTiles,
  getWhirlwindTiles,
  nextRand,
  resolveKnockback,
  resolveLinearMove,
  slotHasMagicTag,
  slotHasSwordTag,
  slotPreservesCombo,
  snapshotBoss,
  snapshotPlayer,
} from './helpers';
import {
  executeSimultaneousMovement,
  getMovementForBossAction,
  getMovementForPlayerSlot,
} from './movement';

/**
 * Resolve an entire 4-beat turn following strict same-beat priority:
 * 1. Stances & States (shields, parry, i-frames, super armor, boss shield/regather, flask beat 2 heal)
 * 2. Movement (clamped 1..9, no overlap, vault-behind, ember mine trigger, auto-facing)
 * 3. Attacks & Counters (dual/double enchants, combos, traps, pull, execute, parry, stonewall counter, knockback + wall slam)
 * 4. End-of-Beat (frost sigil countdown & detonation, burn tick & decrement, empty beat +1 player poise)
 */
export function resolveTurn(state: BattleState): { nextState: BattleState; turnRecord: TurnRecord } {
  const player = {
    ...state.player,
    enchants: [...state.player.enchants],
    staggeredThisTurn: false,
  };
  const boss = { ...state.boss, staggeredThisTurn: false, airborne: false };
  let traps = cloneTraps(state.traps);
  let enemyHazards = cloneEnemyHazards(state.enemyHazards);
  let companion: CompanionState | null = cloneCompanion(state.companion);
  let crosses: CrossSummon[] = cloneCrosses(state.crosses);
  const sacredRelic = cloneSacredRelic(state.sacredRelic);
  const stats = { ...state.stats, turns: state.stats.turns + 1 };

  const heroId = state.heroId ?? player.heroId ?? 'spellblade';
  const isBloodNun = heroId === 'blood_nun';
  const isSaintessActive = () => (player.transformedTurnsRemaining ?? 0) > 0;

  const beats: BeatResolution[] = [];
  let battleOver = false;
  let prevWasSword = false;
  let prevWasMagic = false;
  let bossLockedFacing: Direction | null = null;
  let trapSeq = state.turn * 100 + traps.length + 1;
  let hazardSeq = state.turn * 100 + enemyHazards.length + 1;
  let crossSeq = state.turn * 100 + crosses.length + 1;
  let curRng = state.rngState;
  const relicMods = aggregateRelicEffects(state.activeRelics ?? []);
  const terrain = state.terrain;
  const bounds = getTerrainBounds(terrain);
  const iceTiles = getActiveIceTileSet(terrain, boss.phase);
  const activeWind =
    state.activeWind !== undefined
      ? state.activeWind
      : computeWindForTurn(terrain?.windSchedule, state.turn, boss.phase);

  let elementalResonanceActive = state.elementalResonanceActive ?? false;
  let firstParryTriggeredThisBattle = state.firstParryTriggeredThisBattle ?? false;
  let firstSwordUsedTurn1 = state.firstSwordUsedTurn1 ?? false;
  let undyingReviveUsed = state.undyingReviveUsed ?? false;
  let undyingDamageBonus = state.undyingDamageBonus ?? 0;
  let abyssalSeverActiveThisTurn = false;
  let obsidianDoubleNextBeat = false;
  let passedThroughEnemyNextBeat = false;
  let bossNextBeatCancelled = false;
  const trapTilesPlacedThisTurn: number[] = [...(state.trapTilesPlacedThisTurn ?? [])];
  const exhaustedInstanceIds = new Set<string>();

  // Blood Oath Nun per-turn trackers
  let turnTotalHpLost = state.turn === 1 ? (state.turnTotalHpLost ?? 0) : 0;
  let turnDamageInstances = state.turn === 1 ? (state.turnDamageInstances ?? 0) : 0;
  let martyrdomProxyActiveThisTurn = false;
  let painTransmutationActiveThisTurn = false;
  let carriedCrossHp = state.carriedCrossHp ?? 0;
  let carriedCrossKind: CrossKind | null = state.carriedCrossKind ?? null;
  let craftedSacredRelicThisTurn = false;
  let retrieveSacredRelicThisTurn = false;
  let sacredRelicCastAfterCodexThisTurn = false;
  let pendingIronCrossBeatEndHeal = 0;
  let activeBeatEvents: CombatEvent[] = [];
  let activeBeatBossStaggeredRef = { value: false };

  let firstActionDrawUsed = false;
  let executionerStaggerBonusActive = false;
  let beat0CardDefId: CardDefId | null = null;
  let playerDealtDamageThisBeat = false;
  let phase2GateTriggeredThisTurn = false;
  let phase2GatePendingNotice = false;

  const isRedTearstoneActive = () =>
    relicMods.lowHpThreshold > 0 &&
    player.hp > 0 &&
    player.hp <= player.maxHp * relicMods.lowHpThreshold;

  const getBulwarkTiles = () =>
    new Set(traps.filter((t) => t.kind === 'bulwark_stone_sigil').map((t) => t.tile));

  const getCrossTiles = () => new Set(crosses.map((c) => c.tile));

  const getEnemyBlockerTiles = () => {
    const combined = getBulwarkTiles();
    for (const c of crosses) combined.add(c.tile);
    return combined;
  };

  const getMineTiles = () =>
    new Set(traps.filter((t) => t.kind === 'ember_mine').map((t) => t.tile));

  const addEnemyHazard = (
    kind: EnemyHazardKind,
    tile: number,
    countdown: number,
    damage: number,
    poiseDamage = 1,
    turnsRemaining?: number,
    label?: string,
    facing?: Direction
  ) => {
    const clamped = clampTile(tile, bounds);
    // Avoid stacking duplicate persistent hazards of the exact same kind on the exact same tile
    if (countdown === 0) {
      enemyHazards = enemyHazards.filter((h) => !(h.kind === kind && h.tile === clamped));
    }
    // Cap Void Rifts at 3 simultaneously so the bridge stays readable and tactical
    if (kind === 'void_rift') {
      const existingRifts = enemyHazards.filter((h) => h.kind === 'void_rift');
      if (existingRifts.length >= 3) {
        const oldestId = existingRifts[0].id;
        enemyHazards = enemyHazards.filter((h) => h.id !== oldestId);
      }
    }
    enemyHazards.push({
      id: `eh_${hazardSeq++}`,
      kind,
      tile: clamped,
      countdown,
      turnsRemaining,
      damage,
      poiseDamage,
      label,
      facing,
    });
  };

  const promoteCompanionIfAlphaDied = (events: CombatEvent[]): boolean => {
    if (boss.hp > 0 || !companion || !companion.alive) return false;
    boss.hp = companion.hp;
    boss.maxHp = companion.maxHp;
    boss.pos = companion.pos;
    boss.facing = computeFacing(boss.pos, player.pos, companion.facing);
    boss.name = '血月孤狼 · 寒尾';
    boss.poise = Math.max(2, boss.maxPoise);
    boss.staggeredThisTurn = false;
    boss.shield = 0;
    boss.burn = 0;
    boss.loneWolfEnraged = true;
    companion.hp = 0;
    companion.alive = false;
    battleOver = false;
    events.push({
      kind: 'phase_change',
      actor: 'boss',
      label: '头狼倒下 · 影狼进入血月孤狼狂噬 (+3伤)!',
      heavy: true,
      hitstop: true,
    });
    return true;
  };

  const damageCompanion = (rawDmg: number, events: CombatEvent[], actionId?: string) => {
    if (!companion || !companion.alive || rawDmg <= 0) return;
    const finalDmg = abyssalSeverActiveThisTurn ? rawDmg * 2 : rawDmg;
    const lost = Math.min(companion.hp, finalDmg);
    companion.hp -= lost;
    stats.damageDealt += lost;
    playerDealtDamageThisBeat = true;
    events.push({
      kind: 'hit',
      actor: 'player',
      target: 'boss',
      label: `影狼受创 -${finalDmg}`,
      amount: finalDmg,
      toTile: companion.pos,
      actionId,
      heavy: finalDmg >= 12,
    });
    if (companion.hp <= 0) {
      companion.alive = false;
      boss.loneWolfEnraged = true;
      events.push({
        kind: 'stance',
        actor: 'boss',
        label: '影狼阵亡 · 头狼触发血月孤狼 (+3伤)!',
        heavy: true,
        hitstop: true,
      });
    }
  };

  const checkPlayerUndyingRevive = (events: CombatEvent[]): boolean => {
    if (player.hp > 0 || undyingReviveUsed || !relicMods.undyingRevive) return false;
    undyingReviveUsed = true;
    player.hp = Math.min(player.maxHp, relicMods.undyingRevive.reviveHp);
    undyingDamageBonus += relicMods.undyingRevive.battleDamageBonus;
    if (boss.hp > 0 && !boss.staggeredThisTurn) {
      boss.poise = 0;
      boss.staggeredThisTurn = true;
      stats.bossStaggers += 1;
    }
    events.push({
      kind: 'relic_trigger',
      actor: 'player',
      target: 'boss',
      label: `不死者裂心复活！${player.hp}血 · 破敌韧 · 全攻+${relicMods.undyingRevive.battleDamageBonus}`,
      amount: player.hp,
      heavy: true,
      hitstop: true,
    });
    return true;
  };

  const grantPlayerShield = (
    amount: number,
    label: string,
    events: CombatEvent[],
    element?: ElementType,
    actionId?: string
  ): number => {
    if (amount <= 0) return 0;
    if (abyssalSeverActiveThisTurn) {
      events.push({
        kind: 'stance',
        actor: 'player',
        label: '深渊断界禁盾',
        actionId,
      });
      return 0;
    }
    if (relicMods.disablePlayerShield) {
      events.push({
        kind: 'stance',
        actor: 'player',
        label: '断斧禁盾',
        actionId,
      });
      return 0;
    }
    player.shield += amount;
    events.push({
      kind: 'stance',
      actor: 'player',
      label,
      amount,
      element,
      actionId,
    });
    return amount;
  };

  const healPlayer = (
    rawAmount: number,
    label: string,
    events: CombatEvent[],
    actionId?: string
  ): number => {
    if (rawAmount <= 0 || player.hp <= 0) return 0;
    if (abyssalSeverActiveThisTurn) {
      events.push({
        kind: 'stance',
        actor: 'player',
        label: '深渊断界禁疗',
        actionId,
      });
      return 0;
    }
    const healed = Math.min(rawAmount, player.maxHp - player.hp);
    if (healed > 0) {
      player.hp += healed;
      events.push({
        kind: 'heal',
        actor: 'player',
        target: 'player',
        label: `${label} +${healed}`,
        amount: healed,
        actionId,
      });
    }
    return healed;
  };

  let triggerCrossBreakExplosionFn: ((cross: CrossSummon, events: CombatEvent[]) => void) | null =
    null;
  let gainPainFn: ((amount: number, events: CombatEvent[]) => void) | null = null;

  const damageCross = (
    cross: CrossSummon,
    amount: number,
    byEnemy: boolean,
    events: CombatEvent[]
  ): number => {
    if (amount <= 0) return 0;
    const absorbed = Math.min(cross.hp, amount);
    cross.hp -= absorbed;
    if (cross.hp <= 0) {
      crosses = crosses.filter((c) => c.id !== cross.id);
      events.push({
        kind: 'cross_break',
        actor: byEnemy ? 'boss' : 'player',
        target: 'player',
        label: `${CROSS_KIND_META[cross.kind].name}碎裂 (${cross.tile}格)`,
        toTile: cross.tile,
        tiles: [cross.tile],
        heavy: true,
      });
      if (byEnemy && triggerCrossBreakExplosionFn) {
        triggerCrossBreakExplosionFn(cross, events);
      }
    }
    return absorbed;
  };

  const absorbDamageWithCrosses = (
    amount: number,
    byEnemy: boolean,
    events: CombatEvent[]
  ): number => {
    let remaining = amount;
    let totalAbsorbed = 0;
    while (remaining > 0 && crosses.length > 0) {
      const targetCross = crosses[0];
      const absorbed = damageCross(targetCross, remaining, byEnemy, events);
      totalAbsorbed += absorbed;
      remaining -= absorbed;
      if (absorbed <= 0) break;
    }
    return totalAbsorbed;
  };

  const applyDamageToActor = (
    target: 'player' | 'boss',
    rawDamage: number,
    ignoreShield = false
  ): { hpLost: number; blocked: number; finalDamage: number } => {
    const actor = target === 'player' ? player : boss;
    let dmg = rawDamage;
    if (target === 'boss' && boss.staggeredThisTurn) {
      dmg = Math.round(dmg * 1.5);
    }
    if (abyssalSeverActiveThisTurn) {
      dmg *= 2;
    }
    let blocked = 0;
    let hpLost = dmg;
    if (!ignoreShield && actor.shield > 0) {
      blocked = Math.min(actor.shield, dmg);
      actor.shield -= blocked;
      hpLost = dmg - blocked;
    }

    // Blood Nun: Martyrdom Proxy (`殉道代受`) redirects enemy damage to friendly Crosses while still granting Pain!
    if (target === 'player' && martyrdomProxyActiveThisTurn && crosses.length > 0 && hpLost > 0) {
      const absorbedByCross = absorbDamageWithCrosses(hpLost, true, activeBeatEvents);
      if (absorbedByCross > 0) {
        activeBeatEvents.push({
          kind: 'cross_effect',
          actor: 'player',
          target: 'player',
          label: `殉道代受 · 十字架代承 -${absorbedByCross}`,
          amount: absorbedByCross,
        });
      }
      const overflow = Math.max(0, hpLost - absorbedByCross);
      const prevHp = player.hp;
      player.hp = Math.max(0, player.hp - overflow);
      const actualOverflowLost = Math.max(0, prevHp - player.hp);
      stats.damageTaken += actualOverflowLost;
      if (isBloodNun) {
        turnTotalHpLost += hpLost;
        turnDamageInstances += 1;
        sacredRelic.damageTakenCount += 1;
        if (player.hp > 0 && gainPainFn) {
          gainPainFn(hpLost, activeBeatEvents);
        }
      }
      return { hpLost: actualOverflowLost, blocked, finalDamage: dmg };
    }

    const prevHp = actor.hp;
    let nextHp = Math.max(0, actor.hp - hpLost);
    // Final Boss Phase-1 Gate: HP cannot be bypassed below BOSS_PHASE2_THRESHOLD in Phase 1!
    if (
      target === 'boss' &&
      boss.isBoss &&
      boss.phase === 1 &&
      prevHp >= BOSS_PHASE2_THRESHOLD &&
      nextHp < BOSS_PHASE2_THRESHOLD
    ) {
      nextHp = BOSS_PHASE2_THRESHOLD;
      if (!phase2GateTriggeredThisTurn) {
        phase2GateTriggeredThisTurn = true;
        phase2GatePendingNotice = true;
      }
    }
    const actualHpLost = Math.max(0, prevHp - nextHp);
    actor.hp = nextHp;
    if (target === 'boss') {
      stats.damageDealt += actualHpLost;
      if (dmg > 0) playerDealtDamageThisBeat = true;
    } else {
      stats.damageTaken += actualHpLost;
      if (actualHpLost > 0 && isBloodNun) {
        turnTotalHpLost += actualHpLost;
        turnDamageInstances += 1;
        sacredRelic.damageTakenCount += 1;
        if (player.hp > 0 && gainPainFn) {
          gainPainFn(actualHpLost, activeBeatEvents);
        }
      }
    }
    return { hpLost: actualHpLost, blocked, finalDamage: dmg };
  };

  const applyLifestealIfActive = (hpDealtToBoss: number, events: CombatEvent[]) => {
    if (abyssalSeverActiveThisTurn) return;
    if (hpDealtToBoss <= 0 || !isRedTearstoneActive() || relicMods.lowHpLifestealRatio <= 0) return;
    const rawHeal = Math.ceil(hpDealtToBoss * relicMods.lowHpLifestealRatio);
    const healed = Math.min(rawHeal, player.maxHp - player.hp);
    if (healed > 0) {
      player.hp += healed;
      events.push({
        kind: 'heal',
        actor: 'player',
        target: 'player',
        label: `红泪吸血 +${healed}`,
        amount: healed,
      });
    }
  };

  const applyPoiseDamage = (
    target: 'player' | 'boss',
    poiseDmg: number,
    events: CombatEvent[],
    superArmorActive = false
  ): boolean => {
    if (poiseDmg <= 0) return false;
    const actor = target === 'player' ? player : boss;
    if (actor.staggeredThisTurn) return false;
    if (target === 'player' && superArmorActive) {
      events.push({
        kind: 'stance',
        actor: 'player',
        label: '霸体免削韧',
      });
      return false;
    }
    actor.poise = Math.max(0, actor.poise - poiseDmg);
    if (actor.poise === 0) {
      actor.staggeredThisTurn = true;
      if (target === 'boss') {
        stats.bossStaggers += 1;
      } else {
        stats.playerStaggers += 1;
      }
      events.push({
        kind: 'stagger',
        actor: target === 'boss' ? 'player' : 'boss',
        target,
        label: target === 'boss' ? '破韧！伤×1.5' : '韧性击破！',
        heavy: true,
        hitstop: true,
      });
      if (target === 'boss') {
        if (relicMods.staggerDamageBonusThisTurn > 0) {
          executionerStaggerBonusActive = true;
          events.push({
            kind: 'stance',
            actor: 'player',
            label: `处决增伤 +${relicMods.staggerDamageBonusThisTurn}`,
            amount: relicMods.staggerDamageBonusThisTurn,
          });
        }
        if (relicMods.staggerBonusDraw > 0) {
          player.bonusDrawNextTurn += relicMods.staggerBonusDraw;
          events.push({
            kind: 'bonus_draw',
            actor: 'player',
            label: `处决抽牌 +${relicMods.staggerBonusDraw}`,
          });
        }
      }
      return true;
    }
    return false;
  };

  // Wire Blood Oath Nun callbacks that depend on applyPoiseDamage & applyDamageToActor
  triggerCrossBreakExplosionFn = (cross: CrossSummon, events: CombatEvent[]) => {
    const boom = relicMods.crossBreakExplosion;
    if (!boom || boss.hp <= 0) return;
    if (Math.abs(boss.pos - cross.tile) <= boom.radius) {
      const bRes = applyDamageToActor('boss', boom.damage, false);
      const blockedAll = bRes.blocked > 0 && bRes.hpLost === 0;
      events.push({
        kind: 'counter_blast',
        actor: 'player',
        target: 'boss',
        label: `钉刑铁锤爆破 -${bRes.finalDamage} · ${boom.poiseDamage}韧!`,
        amount: bRes.finalDamage,
        poiseAmount: blockedAll ? 0 : boom.poiseDamage,
        toTile: cross.tile,
        tiles: [cross.tile - 1, cross.tile, cross.tile + 1].filter(
          (t) => t >= bounds.minTile && t <= bounds.maxTile
        ),
        heavy: true,
        hitstop: true,
      });
      if (!blockedAll && boss.hp > 0) {
        if (applyPoiseDamage('boss', boom.poiseDamage, events)) {
          activeBeatBossStaggeredRef.value = true;
        }
      }
      if (boss.hp <= 0 && !promoteCompanionIfAlphaDied(events)) {
        battleOver = true;
      }
    }
  };

  const gainPain = (amount: number, events: CombatEvent[]) => {
    if (!isBloodNun || amount <= 0 || player.hp <= 0 || isSaintessActive()) return;
    const maxPain = player.maxPain ?? relicMods.painMaxOverride ?? BLOOD_NUN_PAIN_MAX;
    player.maxPain = maxPain;
    player.pain = Math.min(maxPain, (player.pain ?? 0) + amount);
    events.push({
      kind: 'pain_gain',
      actor: 'player',
      label: `苦痛 +${amount} (${player.pain}/${maxPain})`,
      amount,
    });

    if (player.pain >= maxPain) {
      player.transformedTurnsRemaining = 2; // remainder of this turn + next full turn
      const bonusFirstHeal = !player.firstTransformUsed ? relicMods.firstTransformBonusHeal : 0;
      player.firstTransformUsed = true;
      const totalHeal = SAINTESS_TRANSFORM_HEAL + bonusFirstHeal;
      const waveTiles = getRangeTiles(player.pos, player.facing, 1, 3, bounds);

      events.push({
        kind: 'transform',
        actor: 'player',
        target: 'boss',
        label:
          bonusFirstHeal > 0
            ? `炽血圣女降临！圣血冲击1~3格 · 苦修带回${totalHeal}血`
            : `炽血圣女降临！圣血冲击1~3格 · 回${totalHeal}血`,
        amount: totalHeal,
        tiles: waveTiles,
        actionId: 'saintess_transform',
        heavy: true,
        hitstop: true,
      });

      healPlayer(totalHeal, '炽血变身圣愈', events, 'saintess_transform');

      if (boss.hp > 0 && waveTiles.includes(boss.pos)) {
        const wRes = applyDamageToActor('boss', SAINTESS_TRANSFORM_WAVE_DAMAGE, false);
        const wBlockedAll = wRes.blocked > 0 && wRes.hpLost === 0;
        events.push({
          kind: 'hit',
          actor: 'player',
          target: 'boss',
          label: `圣血冲击 -${wRes.finalDamage} · ${SAINTESS_TRANSFORM_WAVE_POISE}韧`,
          amount: wRes.finalDamage,
          poiseAmount: wBlockedAll ? 0 : SAINTESS_TRANSFORM_WAVE_POISE,
          tiles: waveTiles,
          actionId: 'saintess_transform',
          heavy: true,
          hitstop: true,
        });
        if (!wBlockedAll && boss.hp > 0) {
          if (applyPoiseDamage('boss', SAINTESS_TRANSFORM_WAVE_POISE, events)) {
            activeBeatBossStaggeredRef.value = true;
          }
        }
        if (boss.hp <= 0 && !promoteCompanionIfAlphaDied(events)) {
          battleOver = true;
        }
      }
      if (companion && companion.alive && waveTiles.includes(companion.pos)) {
        damageCompanion(SAINTESS_TRANSFORM_WAVE_DAMAGE, events, 'saintess_transform');
      }
    }
  };
  gainPainFn = gainPain;

  const applyPlayerSelfDamage = (
    rawAmount: number,
    label: string,
    events: CombatEvent[],
    actionId?: string
  ): number => {
    if (rawAmount <= 0 || player.hp <= 0) return 0;
    const actualLoss =
      relicMods.selfDamageReduction > 0
        ? Math.max(1, rawAmount - relicMods.selfDamageReduction)
        : rawAmount;
    const painAmount = rawAmount * 2;

    if (martyrdomProxyActiveThisTurn && crosses.length > 0) {
      const absorbed = absorbDamageWithCrosses(actualLoss, false, events);
      const overflow = Math.max(0, actualLoss - absorbed);
      if (overflow > 0) {
        player.hp = Math.max(0, player.hp - overflow);
        stats.damageTaken += overflow;
      }
      events.push({
        kind: 'self_damage',
        actor: 'player',
        target: 'player',
        label: `${label} · 十字架代承 -${absorbed}${overflow > 0 ? ` / 溢出-${overflow}` : ''}`,
        amount: actualLoss,
        actionId,
      });
    } else {
      player.hp = Math.max(0, player.hp - actualLoss);
      stats.damageTaken += actualLoss;
      events.push({
        kind: 'self_damage',
        actor: 'player',
        target: 'player',
        label: `${label} 自残 -${actualLoss}`,
        amount: actualLoss,
        actionId,
      });
    }

    turnTotalHpLost += actualLoss;
    turnDamageInstances += 1;
    sacredRelic.damageTakenCount += 1;

    if (player.hp > 0) {
      // Cross auras covering player's tile (cross tile and left/right 1 tile!)
      for (const cross of crosses) {
        if (Math.abs(player.pos - cross.tile) <= 1) {
          if (cross.kind === 'iron') {
            pendingIronCrossBeatEndHeal += 4;
          } else if (cross.kind === 'mercy' || cross.kind === 'giant') {
            healPlayer(
              actualLoss * 2,
              cross.kind === 'giant' ? '巨型圣墓碑圣愈' : '慈悲十字圣愈',
              events,
              'mercy_iron_cross'
            );
          }
        }
      }
      gainPain(painAmount, events);
    }

    if (player.hp <= 0 && !checkPlayerUndyingRevive(events)) {
      battleOver = true;
    }
    return actualLoss;
  };

  const craftSacredRelicNow = (events: CombatEvent[]) => {
    if (sacredRelic.crafted) return;
    sacredRelic.crafted = true;
    craftedSacredRelicThisTurn = true;
    const statsNow = computeSacredRelicStats(sacredRelic);
    events.push({
      kind: 'relic_forge',
      actor: 'player',
      label: `血铸圣器合成完成！(${statsNow.damage}伤/${statsNow.poiseDamage}韧 · 置入手牌)`,
      heavy: true,
      hitstop: true,
      actionId: 'bloodforged_sacred_relic',
    });
  };

  const injectSacredComponent = (comp: SacredComponentId, events: CombatEvent[]) => {
    sacredRelic.components.push(comp);
    const meta = SACRED_COMPONENT_META[comp];
    events.push({
      kind: 'relic_forge',
      actor: 'player',
      label: `注入圣器组件「${meta.name}」(${sacredRelic.components.length}/${sacredRelic.requiredComponents})`,
      actionId: 'bloodforged_sacred_relic',
    });
    if (!sacredRelic.crafted && sacredRelic.components.length >= sacredRelic.requiredComponents) {
      craftSacredRelicNow(events);
    }
  };

  const injectRandomSacredComponents = (count: number, events: CombatEvent[]) => {
    for (let i = 0; i < count; i++) {
      const r = nextRand(curRng);
      curRng = r.nextSeed;
      const comp = ALL_SACRED_COMPONENTS[Math.floor(r.value * ALL_SACRED_COMPONENTS.length)];
      injectSacredComponent(comp, events);
    }
  };

  const placeCrossOnBoard = (kind: CrossKind, tile: number, events: CombatEvent[]): CrossSummon => {
    const clamped = clampTile(tile, bounds);
    // Replace any existing cross on the exact same tile cleanly
    crosses = crosses.filter((c) => c.tile !== clamped);
    const meta = CROSS_KIND_META[kind];
    const maxHp = meta.baseHp + relicMods.crossMaxHpBonus;
    const cross: CrossSummon = {
      id: `cross_${crossSeq++}`,
      kind,
      tile: clamped,
      hp: maxHp,
      maxHp,
      turnsRemaining: meta.turns,
      beatCounter: 0,
      label: meta.name,
    };
    crosses.push(cross);
    events.push({
      kind: 'cross_place',
      actor: 'player',
      label: `立起${meta.name} (第${clamped}格 · HP ${maxHp})`,
      toTile: clamped,
      tiles: [clamped],
      heavy: kind === 'giant',
    });
    return cross;
  };

  const grantPlayerEnchant = (els: ElementType[], events: CombatEvent[]) => {
    if (els.length === 0) return;
    if (elementalResonanceActive) {
      const added: ElementType[] = [];
      for (const el of els) {
        if (!player.enchants.includes(el)) {
          player.enchants.push(el);
          added.push(el);
        }
      }
      if (added.length > 0) {
        events.push({
          kind: 'enchant_gain',
          actor: 'player',
          label: `共振获得${added.map((e) => ELEMENT_META[e].label).join('/')}`,
          element: added[0],
        });
      }
      return;
    }

    // Relic: Elemental Furnace — overwriting an unconsumed enchant of a different element triggers 6-dmg shockwave!
    if (relicMods.enchantOverwriteShockwaveDamage > 0 && player.enchants.length > 0 && boss.hp > 0) {
      const overwritten = player.enchants.filter((oldEl) => !els.includes(oldEl));
      if (overwritten.length > 0) {
        const res = applyDamageToActor('boss', relicMods.enchantOverwriteShockwaveDamage, false);
        events.push({
          kind: 'counter_blast',
          actor: 'player',
          target: 'boss',
          label: `元素熔炉轰击 -${res.finalDamage}`,
          amount: res.finalDamage,
          element: overwritten[0],
        });
        applyLifestealIfActive(res.hpLost, events);
        if (boss.hp <= 0) battleOver = true;
      }
    }

    player.enchants = [...els];
    events.push({
      kind: 'enchant_gain',
      actor: 'player',
      label:
        els.length > 1
          ? `获得${els.map((e) => ELEMENT_META[e].name).join('/')}双重附魔`
          : `获得${ELEMENT_META[els[0]].label}`,
      element: els[0],
    });
  };

  const shatterBulwarkAt = (tile: number, events: CombatEvent[]): boolean => {
    const idx = traps.findIndex((t) => t.kind === 'bulwark_stone_sigil' && t.tile === tile);
    if (idx === -1) return false;
    const trap = traps[idx];
    traps.splice(idx, 1);
    const dmg = trap.upgraded ? 12 : 8;
    const poise = trap.upgraded ? 3 : 2;
    const res = applyDamageToActor('boss', dmg, false);
    const blockedAll = res.blocked > 0 && res.hpLost === 0;
    events.push({
      kind: 'trap_detonate',
      actor: 'player',
      target: 'boss',
      label: blockedAll
        ? `撞碎磐石阵 -${res.finalDamage}`
        : `撞碎磐石阵 -${res.finalDamage} · ${poise}韧`,
      amount: res.finalDamage,
      poiseAmount: blockedAll ? 0 : poise,
      toTile: tile,
      tiles: [tile],
      element: 'earth',
      actionId: 'bulwark_stone_sigil',
      heavy: true,
      hitstop: true,
    });
    if (!blockedAll && boss.hp > 0) {
      applyPoiseDamage('boss', poise, events);
    }
    if (boss.hp <= 0) battleOver = true;
    return true;
  };

  const getTilesInRadius = (center: number, radius: number): number[] => {
    const res: number[] = [];
    for (
      let t = Math.max(bounds.minTile, center - radius);
      t <= Math.min(bounds.maxTile, center + radius);
      t++
    ) {
      res.push(t);
    }
    return res;
  };

  const detonateTrap = (
    trap: GroundTrap,
    events: CombatEvent[],
    spawnedEchoes: GroundTrap[]
  ): boolean => {
    if (trap.kind === 'bulwark_stone_sigil') return false;
    const scale = trap.powerScale ?? 1;
    const bonusDmg = relicMods.trapBonusDamage;
    const bonusRadius = relicMods.trapBonusRadius;
    const echoPrefix = trap.echo ? '折纸余震·' : '';

    let blastTiles: number[] = [trap.tile];
    let rawDmg = 0;
    let poiseDmg = 0;
    let burnAdd = 0;
    let element: ElementType = 'water';
    let title = '';
    let pullTowardCenter = false;

    if (trap.kind === 'frost_sigil') {
      blastTiles = getTilesInRadius(trap.tile, 1 + bonusRadius);
      rawDmg = Math.round(((trap.upgraded ? 16 : 12) + bonusDmg) * scale);
      poiseDmg = Math.max(1, Math.round((trap.upgraded ? 4 : 3) * scale));
      element = 'water';
      title = `${echoPrefix}凛霜法阵`;
    } else if (trap.kind === 'sky_thunder_sigil') {
      blastTiles = getTilesInRadius(trap.tile, 0 + bonusRadius);
      rawDmg = Math.round(((trap.upgraded ? 19 : 15) + bonusDmg) * scale);
      poiseDmg = Math.max(1, Math.round((trap.upgraded ? 4 : 3) * scale));
      element = 'thunder';
      title = `${echoPrefix}天雷引阵`;
    } else if (trap.kind === 'gale_vortex_sigil') {
      blastTiles = getTilesInRadius(trap.tile, 1 + bonusRadius);
      rawDmg = Math.round(((trap.upgraded ? 9 : 6) + bonusDmg) * scale);
      poiseDmg = 0;
      element = 'wind';
      title = `${echoPrefix}聚风漩涡`;
      pullTowardCenter = true;
    } else if (trap.kind === 'ember_mine') {
      blastTiles = getTilesInRadius(trap.tile, 0 + bonusRadius);
      rawDmg = Math.round(((trap.upgraded ? 14 : 10) + bonusDmg) * scale);
      poiseDmg = Math.max(1, Math.round((trap.upgraded ? 2 : 1) * scale));
      burnAdd = Math.max(1, Math.round((trap.upgraded ? 4 : 3) * scale));
      element = 'fire';
      title = `${echoPrefix}炽炎地雷`;
    }

    const hitBoss = blastTiles.includes(boss.pos) && boss.hp > 0;
    let finalDmg = 0;
    let blockedAll = false;
    if (hitBoss) {
      const res = applyDamageToActor('boss', rawDmg, false);
      finalDmg = res.finalDamage;
      blockedAll = res.blocked > 0 && res.hpLost === 0;
      if (burnAdd > 0) {
        boss.burn += burnAdd;
      }
    }

    const label = hitBoss
      ? burnAdd > 0
        ? blockedAll
          ? `${title} -${finalDmg} · 燃+${burnAdd}`
          : `${title} -${finalDmg} · ${poiseDmg}韧 · 燃+${burnAdd}`
        : `${title} -${finalDmg}`
      : `${title}引爆`;

    events.push({
      kind: 'trap_detonate',
      actor: 'player',
      target: hitBoss ? 'boss' : undefined,
      label,
      amount: finalDmg || undefined,
      poiseAmount: hitBoss && !blockedAll ? poiseDmg : 0,
      toTile: trap.tile,
      tiles: blastTiles,
      element,
      actionId: trap.kind,
      heavy: hitBoss,
      hitstop: hitBoss && (trap.kind !== 'gale_vortex_sigil' || finalDmg >= 10),
    });

    let staggeredNow = false;
    if (hitBoss && poiseDmg > 0 && !blockedAll && boss.hp > 0) {
      staggeredNow = applyPoiseDamage('boss', poiseDmg, events);
    }

    if (hitBoss && pullTowardCenter && boss.hp > 0 && boss.pos !== trap.tile) {
      const pullDir: Direction = boss.pos < trap.tile ? 1 : -1;
      const pullDist = applyWindToKnockbackDistance(1, pullDir, activeWind);
      if (pullDist > 0) {
        const pulled = resolveKnockback(
          boss.pos,
          pullDir,
          pullDist,
          player.pos,
          getMineTiles(),
          getBulwarkTiles(),
          bounds,
          iceTiles
        );
        const oldPos = boss.pos;
        boss.pos = pulled.endPos;
        if (boss.pos !== oldPos) {
          events.push({
            kind: 'pull',
            actor: 'player',
            target: 'boss',
            label: pulled.slidOnIce ? '漩涡聚拢 · 冰面滑行' : '漩涡聚拢',
            fromTile: oldPos,
            toTile: boss.pos,
            element: 'wind',
            actionId: 'gale_vortex_sigil',
          });
        }
        if (pulled.hitBulwarkTile !== null) {
          shatterBulwarkAt(pulled.hitBulwarkTile, events);
        }
        if (pulled.triggeredStopTile !== null) {
          detonateEmberMineAt(pulled.triggeredStopTile, events, spawnedEchoes);
        }
        if (pulled.wallSlammed && boss.hp > 0) {
          applyBossWallSlam(events, spawnedEchoes);
        }
      }
    }

    // Relic: Origami Sigil — jumps 1 tile forward along player's facing & detonates 1 beat later at 50% power!
    if (relicMods.origamiSigilEcho && !trap.echo) {
      const nextTile = clampTile(trap.tile + player.facing, bounds);
      spawnedEchoes.push({
        id: `trap_echo_${trapSeq++}`,
        kind: trap.kind,
        tile: nextTile,
        countdown: 1,
        owner: 'player',
        upgraded: trap.upgraded,
        echo: true,
        powerScale: 0.5,
      });
    }

    if (boss.hp <= 0) battleOver = true;
    return staggeredNow;
  };

  const detonateEmberMineAt = (
    tile: number,
    events: CombatEvent[],
    spawnedEchoes: GroundTrap[]
  ): boolean => {
    const mineIdx = traps.findIndex((t) => t.kind === 'ember_mine' && t.tile === tile && !t.echo);
    if (mineIdx === -1) return false;
    const mine = traps[mineIdx];
    traps.splice(mineIdx, 1);
    detonateTrap(mine, events, spawnedEchoes);
    return true;
  };

  const applyBossWallSlam = (
    events: CombatEvent[],
    spawnedEchoes: GroundTrap[]
  ): boolean => {
    stats.wallSlams += 1;
    const totalDmg = WALL_SLAM_DAMAGE + relicMods.wallSlamBonusDamage;
    const totalPoise = WALL_SLAM_POISE + relicMods.wallSlamBonusPoise;
    const wallRes = applyDamageToActor('boss', totalDmg, false);
    const blockedAll = wallRes.blocked > 0 && wallRes.hpLost === 0;
    const hitBrazier = isBrazierTile(terrain, boss.pos);
    const isCollapsedEdge = bounds.minTile > ARENA_MIN_TILE || bounds.maxTile < ARENA_MAX_TILE;
    if (hitBrazier && boss.hp > 0) {
      boss.burn += BRAZIER_WALL_SLAM_BURN;
    }
    const baseLabel = hitBrazier
      ? relicMods.wallSlamBonusDamage > 0
        ? `尖刺火盆撞壁 -${wallRes.finalDamage} · 燃烧+${BRAZIER_WALL_SLAM_BURN}`
        : `火盆撞壁 -${wallRes.finalDamage} · 燃烧+${BRAZIER_WALL_SLAM_BURN}`
      : isCollapsedEdge
        ? relicMods.wallSlamBonusDamage > 0
          ? `尖刺雪崖撞壁 -${wallRes.finalDamage}`
          : `雪崖撞壁 -${wallRes.finalDamage}`
        : relicMods.wallSlamBonusDamage > 0
          ? `尖刺界碑撞墙 -${wallRes.finalDamage}`
          : `撞墙 -${wallRes.finalDamage}`;
    events.push({
      kind: 'wall_slam',
      actor: 'player',
      target: 'boss',
      label: baseLabel,
      amount: wallRes.finalDamage,
      poiseAmount: blockedAll ? 0 : totalPoise,
      toTile: boss.pos,
      element: hitBrazier ? 'fire' : undefined,
      heavy: true,
      hitstop: true,
    });
    let staggered = false;
    if (!blockedAll && boss.hp > 0) {
      staggered = applyPoiseDamage('boss', totalPoise, events);
    }

    // Relic: Spiked Boundary Stele — bounces boss 2 tiles inward!
    if (
      relicMods.wallSlamBounceInward > 0 &&
      boss.hp > 0 &&
      (boss.pos === bounds.minTile || boss.pos === bounds.maxTile)
    ) {
      const inwardDir: Direction = boss.pos === bounds.minTile ? 1 : -1;
      const bounce = resolveKnockback(
        boss.pos,
        inwardDir,
        relicMods.wallSlamBounceInward,
        player.pos,
        getMineTiles(),
        getBulwarkTiles(),
        bounds,
        iceTiles
      );
      const oldB = boss.pos;
      boss.pos = bounce.endPos;
      if (boss.pos !== oldB) {
        events.push({
          kind: 'move',
          actor: 'boss',
          label: '界碑弹回',
          fromTile: oldB,
          toTile: boss.pos,
          actionId: 'knockback',
        });
      }
      if (bounce.hitBulwarkTile !== null) {
        shatterBulwarkAt(bounce.hitBulwarkTile, events);
      }
      if (bounce.triggeredStopTile !== null) {
        detonateEmberMineAt(bounce.triggeredStopTile, events, spawnedEchoes);
      }
    }
    if (boss.hp <= 0) battleOver = true;
    return staggered;
  };

  const enforceDuelistChain = (
    events: CombatEvent[],
    bossAttemptedRetreat: boolean,
    spawnedEchoes: GroundTrap[]
  ) => {
    const maxDist = relicMods.duelistChainMaxDistance;
    if (maxDist === null || boss.hp <= 0 || player.hp <= 0) return;
    if (Math.abs(boss.pos - player.pos) <= maxDist) return;

    const dirFromPlayer: Direction = boss.pos >= player.pos ? 1 : -1;
    const clampedPos = clampTile(player.pos + dirFromPlayer * maxDist, bounds);
    const oldB = boss.pos;
    boss.pos = clampedPos === player.pos ? clampTile(player.pos + dirFromPlayer, bounds) : clampedPos;

    if (bossAttemptedRetreat && relicMods.duelistChainPullDamage > 0) {
      const res = applyDamageToActor('boss', relicMods.duelistChainPullDamage, false);
      events.push({
        kind: 'pull',
        actor: 'player',
        target: 'boss',
        label: `死斗铁链拽停 -${res.finalDamage}`,
        amount: res.finalDamage,
        fromTile: oldB,
        toTile: boss.pos,
        heavy: true,
      });
      if (boss.hp <= 0) battleOver = true;
    } else if (boss.pos !== oldB) {
      events.push({
        kind: 'pull',
        actor: 'player',
        target: 'boss',
        label: '死斗铁链牵制',
        fromTile: oldB,
        toTile: boss.pos,
      });
    }
    if (boss.hp > 0) {
      detonateEmberMineAt(boss.pos, events, spawnedEchoes);
    }
  };

  const checkBossHitVoidRift = (
    events: CombatEvent[],
    newlyPlaced?: Set<string>,
    pathFromTile?: number
  ): boolean => {
    if (boss.hp <= 0) return false;
    const candidateTiles: number[] = [];
    if (pathFromTile !== undefined && pathFromTile !== boss.pos) {
      const step = boss.pos > pathFromTile ? 1 : -1;
      for (let t = pathFromTile + step; step > 0 ? t <= boss.pos : t >= boss.pos; t += step) {
        candidateTiles.push(t);
      }
    } else {
      candidateTiles.push(boss.pos);
    }
    const riftIdx = enemyHazards.findIndex(
      (h) =>
        h.kind === 'void_rift' &&
        candidateTiles.includes(h.tile) &&
        !newlyPlaced?.has(h.id)
    );
    if (riftIdx === -1) return false;
    const [rift] = enemyHazards.splice(riftIdx, 1);
    const res = applyDamageToActor('boss', 14, true);
    events.push({
      kind: 'trap_detonate',
      actor: 'player',
      target: 'boss',
      label: `深渊裂隙反噬 -${res.finalDamage} · -2韧!`,
      amount: res.finalDamage,
      poiseAmount: 2,
      toTile: rift.tile,
      tiles: [rift.tile],
      actionId: 'void_rift_tear',
      heavy: true,
      hitstop: true,
    });
    const staggered = boss.hp > 0 ? applyPoiseDamage('boss', 2, events) : false;
    if (boss.hp <= 0 && !promoteCompanionIfAlphaDied(events)) {
      battleOver = true;
    }
    return staggered;
  };

  const checkPlayerSteppedVoidRift = (
    events: CombatEvent[],
    immune: boolean,
    superArmor: boolean,
    newlyPlaced?: Set<string>,
    pathFromTile?: number
  ) => {
    if (player.hp <= 0) return;
    const candidateTiles: number[] = [];
    if (pathFromTile !== undefined && pathFromTile !== player.pos) {
      const step = player.pos > pathFromTile ? 1 : -1;
      for (let t = pathFromTile + step; step > 0 ? t <= player.pos : t >= player.pos; t += step) {
        candidateTiles.push(t);
      }
    } else {
      candidateTiles.push(player.pos);
    }
    const riftIdx = enemyHazards.findIndex(
      (h) =>
        h.kind === 'void_rift' &&
        candidateTiles.includes(h.tile) &&
        !newlyPlaced?.has(h.id)
    );
    if (riftIdx === -1) return;
    const [rift] = enemyHazards.splice(riftIdx, 1);
    if (immune) {
      events.push({
        kind: 'dodge',
        actor: 'player',
        label: '翻滚消散深渊裂隙',
        toTile: rift.tile,
        tiles: [rift.tile],
        actionId: 'void_rift_tear',
      });
      return;
    }
    const res = applyDamageToActor('player', rift.damage, false);
    const blockedAll = res.blocked > 0 && res.hpLost === 0;
    events.push({
      kind: 'trap_detonate',
      actor: 'boss',
      target: 'player',
      label: res.blocked > 0 ? `裂隙坍缩 -${res.hpLost} (盾挡${res.blocked})` : `裂隙坍缩 -${res.hpLost}`,
      amount: res.hpLost,
      poiseAmount: blockedAll || superArmor ? 0 : rift.poiseDamage ?? 1,
      toTile: rift.tile,
      tiles: [rift.tile],
      actionId: 'void_rift_tear',
      heavy: false,
    });
    if (!blockedAll && (rift.poiseDamage ?? 1) > 0) {
      applyPoiseDamage('player', rift.poiseDamage ?? 1, events, superArmor);
    }
    if (player.hp <= 0) checkPlayerUndyingRevive(events);
  };

  const checkPlayerSteppedFrostSnare = (
    events: CombatEvent[],
    immune: boolean,
    superArmor: boolean
  ) => {
    const snareIdx = enemyHazards.findIndex((h) => h.kind === 'frost_snare' && h.tile === player.pos);
    if (snareIdx === -1 || player.hp <= 0) return;
    const [snare] = enemyHazards.splice(snareIdx, 1);
    if (immune) {
      events.push({
        kind: 'dodge',
        actor: 'player',
        label: '无敌闪过冰霜绊索',
        toTile: snare.tile,
      });
      return;
    }
    const res = applyDamageToActor('player', snare.damage, false);
    const blockedAll = res.blocked > 0 && res.hpLost === 0;
    events.push({
      kind: 'trap_detonate',
      actor: 'boss',
      target: 'player',
      label: `踩中冰霜绊索 -${res.hpLost}`,
      amount: res.hpLost,
      poiseAmount: blockedAll || superArmor ? 0 : snare.poiseDamage ?? 1,
      toTile: snare.tile,
      tiles: [snare.tile],
      heavy: true,
    });
    if (!blockedAll && (snare.poiseDamage ?? 1) > 0) {
      applyPoiseDamage('player', snare.poiseDamage ?? 1, events, superArmor);
    }
    if (player.hp <= 0 && !checkPlayerUndyingRevive(events)) {
      battleOver = true;
    }
  };

  for (let beat = 0; beat < state.timeline.length; beat++) {
    if (battleOver) break;

    // Update Berserker blood rage passive (HP <= 50% -> +3 dmg)
    boss.bloodRage =
      boss.enemyId === 'snow_berserker' && boss.hp > 0 && boss.hp <= Math.floor(boss.maxHp / 2);
    boss.airborne = false;

    const pSlot = state.timeline[beat];
    const bAct = getBossActionAtBeat(boss, beat);
    const events: CombatEvent[] = [];
    activeBeatEvents = events;
    activeBeatBossStaggeredRef = { value: false };
    pendingIronCrossBeatEndHeal = 0;
    const spawnedEchoes: GroundTrap[] = [];
    const newlyPlacedEnemyHazardIds = new Set<string>();
    playerDealtDamageThisBeat = false;
    const obsidianDoubleActiveThisBeat = obsidianDoubleNextBeat;
    const passedThroughActiveThisBeat = passedThroughEnemyNextBeat;
    let obsidianDoubleEarnedThisBeat = false;

    const playerCancelled = player.staggeredThisTurn;
    const bossDazedThisBeat = bossNextBeatCancelled;
    bossNextBeatCancelled = false;
    const bossCancelled = boss.staggeredThisTurn || bossDazedThisBeat;

    const activePlayerSlot = playerCancelled ? null : pSlot;
    const activeBossAction = bossCancelled ? null : bAct;

    if (beat === 0 && activePlayerSlot?.kind === 'card' && activePlayerSlot.defId) {
      beat0CardDefId = activePlayerSlot.defId;
    }

    // Lock enemy facing when beginning a 2-beat windup charged attack; clear if cancelled.
    if (!activeBossAction) {
      bossLockedFacing = null;
    } else if (activeBossAction.isWindup) {
      bossLockedFacing = computeFacing(boss.pos, player.pos, boss.facing);
      boss.facing = bossLockedFacing;
    }
    const isLockedChargedStrike =
      bossLockedFacing !== null &&
      activeBossAction?.part === 2 &&
      activeBossAction.totalBeats === 2;

    const before = {
      player: snapshotPlayer(player),
      boss: snapshotBoss(boss),
      traps: cloneTraps(traps),
      enemyHazards: cloneEnemyHazards(enemyHazards),
      companion: cloneCompanion(companion),
      crosses: cloneCrosses(crosses),
      sacredRelic: cloneSacredRelic(sacredRelic),
    };

    if (playerCancelled && pSlot) {
      events.push({ kind: 'interrupted', actor: 'player', label: '破韧打断' });
    }
    if (bossDazedThisBeat) {
      events.push({ kind: 'interrupted', actor: 'boss', label: '行动打断 · 本拍取消' });
    } else if (boss.staggeredThisTurn) {
      events.push({ kind: 'interrupted', actor: 'boss', label: '破防硬直' });
    }

    const pendulumDoubled =
      beat === 3 &&
      relicMods.pendulumRepeatBeat4 &&
      beat0CardDefId !== null &&
      activePlayerSlot?.kind === 'card' &&
      activePlayerSlot.defId === beat0CardDefId;

    // =========================================================================
    // PRIORITY 1: Activate Stances & States
    // =========================================================================
    let playerIFrames = false;
    let playerAllDamageImmune = false;
    let playerDazeAttackerNextBeat = false;
    let playerParryWindow = false;
    let playerParryCardDef: CardDefinition | null = null;
    let playerKnockbackImmune = false;
    let playerSuperArmor = false;
    let playerStonewallCounter = false;
    let playerIronwallCrush = false;
    let flaskFireBreathTriggered = false;
    let martyrBracePainBonusThisBeat = 0;
    let meleeReflectDamageThisBeat = 0;
    let currentBeatIsPlayerAttack = false;

    const applyPriority1ForCard = (def: CardDefinition, slot: PlayerSlotAction) => {
      // Relic: Cloranthy Ring — first [action] card played per turn grants +1 draw next turn
      if (
        def.category === 'action' &&
        !firstActionDrawUsed &&
        relicMods.firstActionCardDrawBonus > 0
      ) {
        firstActionDrawUsed = true;
        player.bonusDrawNextTurn += relicMods.firstActionCardDrawBonus;
        events.push({
          kind: 'bonus_draw',
          actor: 'player',
          label: `绿花残戒抽牌 +${relicMods.firstActionCardDrawBonus}`,
        });
      }

      if (def.abyssalDoubleDamageNoShieldHeal) {
        abyssalSeverActiveThisTurn = true;
        events.push({
          kind: 'stance',
          actor: 'player',
          label: '深渊断界：本回合禁盾禁疗 · 全伤害×2',
          actionId: def.defId,
          heavy: true,
        });
      }

      if (def.allDamageImmune) {
        playerAllDamageImmune = true;
        events.push({
          kind: 'stance',
          actor: 'player',
          label: '雪人铁盔 · 全免伤',
          actionId: def.defId,
        });
      }
      if (def.dazeAttackerNextBeat) {
        playerDazeAttackerNextBeat = true;
      }

      if (def.iFrames) {
        playerIFrames = true;
        events.push({
          kind: 'stance',
          actor: 'player',
          label: def.vaultBehind ? '暗影无敌帧' : '翻滚无敌帧',
          actionId: def.defId,
        });
      }
      if (def.poiseRecoverOnPlay && def.poiseRecoverOnPlay > 0) {
        const gained = Math.min(def.poiseRecoverOnPlay, player.maxPoise - player.poise);
        player.poise += gained;
        events.push({
          kind: 'poise_recover',
          actor: 'player',
          label: `蓄势回韧 +${gained}`,
          poiseAmount: gained,
          actionId: def.defId,
        });
      }
      if (def.bonusDrawOnPlay && def.bonusDrawOnPlay > 0) {
        player.bonusDrawNextTurn += def.bonusDrawOnPlay;
        events.push({
          kind: 'bonus_draw',
          actor: 'player',
          label: `下回合抽牌 +${def.bonusDrawOnPlay}`,
          actionId: def.defId,
        });
      }
      if (def.nextAttackDamageBonus) {
        player.nextAttackDamageBonus += def.nextAttackDamageBonus;
        events.push({
          kind: 'stance',
          actor: 'player',
          label: `下击 +${def.nextAttackDamageBonus} 伤`,
          amount: def.nextAttackDamageBonus,
          actionId: def.defId,
        });
      }
      if (def.comboFromMagicBonusAndIFrames && prevWasMagic) {
        playerIFrames = true;
        events.push({
          kind: 'stance',
          actor: 'player',
          label: '连携无敌帧',
          actionId: def.defId,
        });
      }
      if (def.parry) {
        playerParryWindow = true;
        playerParryCardDef = def;
        events.push({
          kind: 'stance',
          actor: 'player',
          label: def.defId === 'desperate_parry' ? '绝境弹反架势' : '弹反架势',
          actionId: def.defId,
        });
      }
      if (def.knockbackImmune) {
        playerKnockbackImmune = true;
      }
      if (def.stonewallCounter) {
        playerStonewallCounter = true;
      }
      if (def.ironwallShieldCrush) {
        playerIronwallCrush = true;
      }
      if (
        (def.category === 'stance' || def.category === 'action' || def.category === 'relic_art') &&
        def.shield
      ) {
        grantPlayerShield(def.shield, `护盾 +${def.shield}`, events, undefined, def.defId);
      }

      // Blood Oath Nun Priority 1 effects
      if (def.martyrBracePainOnHit) {
        martyrBracePainBonusThisBeat += def.martyrBracePainOnHit;
      }
      if (def.meleeReflectDamage) {
        meleeReflectDamageThisBeat += def.meleeReflectDamage;
      }
      if (def.painTransmutation) {
        painTransmutationActiveThisTurn = true;
        if (turnTotalHpLost > 0) {
          grantPlayerShield(
            turnTotalHpLost,
            `痛觉转化护盾 +${turnTotalHpLost}`,
            events,
            undefined,
            def.defId
          );
        } else {
          events.push({
            kind: 'stance',
            actor: 'player',
            label: '痛觉转化 (本回合尚未掉血)',
            actionId: def.defId,
          });
        }
      }
      if (def.martyrdomProxy) {
        martyrdomProxyActiveThisTurn = true;
        events.push({
          kind: 'stance',
          actor: 'player',
          label: '殉道代受 · 十字架代承本回合全部伤害',
          actionId: def.defId,
          heavy: true,
        });
      }
      // Zealot Charge (`狂热冲撞`): self-damage on Priority 1 before moving
      if (def.category === 'action' && def.selfDamage && !def.selfDamageOnBeat1) {
        applyPlayerSelfDamage(def.selfDamage, def.name, events, def.defId);
      }
      // Carry Cross Execution (`背负十字行刑`) Beat 1: uproot adjacent Cross (|tile - pos| <= 1) & gain shield = Cross HP!
      if (def.carryCrossExecution && slot.part === 1) {
        const nearby = crosses
          .filter((c) => Math.abs(c.tile - player.pos) <= 1)
          .sort((a, b) => Math.abs(a.tile - player.pos) - Math.abs(b.tile - player.pos));
        if (nearby.length > 0) {
          const picked = nearby[0];
          crosses = crosses.filter((c) => c.id !== picked.id);
          carriedCrossHp = picked.hp;
          carriedCrossKind = picked.kind;
          events.push({
            kind: 'cross_effect',
            actor: 'player',
            label: `拔起${CROSS_KIND_META[picked.kind].name}(HP ${picked.hp})`,
            toTile: picked.tile,
            actionId: def.defId,
            heavy: true,
          });
          grantPlayerShield(
            picked.hp,
            `圣十字护盾 +${picked.hp}`,
            events,
            undefined,
            def.defId
          );
        } else {
          carriedCrossHp = 0;
          carriedCrossKind = null;
          events.push({
            kind: 'stance',
            actor: 'player',
            label: '身旁无十字架可拔起',
            actionId: def.defId,
          });
        }
      }

      // Track whether this beat resolves a player attack (for Sanguine Saintess Super Armor!)
      const beatWillAttack =
        Boolean(def.allBoardAttack) ||
        Boolean(def.divineRetribution) ||
        (Boolean(def.carryCrossExecution) && slot.part === 2) ||
        (def.placesCross === 'giant' && slot.part === 2) ||
        (Boolean(def.remoteStrike) && slot.part === 2) ||
        Boolean(def.twoBeatDualStrike) ||
        (!def.remoteStrike &&
          !def.twoBeatDualStrike &&
          !def.placesCross &&
          def.damage !== undefined &&
          (def.beats === 1 || slot.part === 2));
      if (beatWillAttack) {
        currentBeatIsPlayerAttack = true;
        if (isSaintessActive()) {
          playerSuperArmor = true;
        }
      }

      // 2-beat windup stances (excluding dual-strike cards which actually strike on Beat 1!)
      if (def.beats === 2 && slot.part === 1 && !def.twoBeatDualStrike) {
        if (def.selfDamage && def.selfDamageOnBeat1) {
          applyPlayerSelfDamage(def.selfDamage, def.name, events, def.defId);
        }
        const autoTearstoneArmor = isRedTearstoneActive() && relicMods.lowHpChargeSuperArmor;
        if (def.chargeSuperArmorBeat1) {
          playerSuperArmor = true;
          events.push({
            kind: 'stance',
            actor: 'player',
            label: `${def.name} · 血誓蓄力霸体`,
            actionId: def.defId,
          });
        } else if (def.enchantSuperArmorAndPoise && player.enchants.length > 0) {
          playerSuperArmor = true;
          events.push({
            kind: 'stance',
            actor: 'player',
            label: '附魔蓄力 · 霸体',
            actionId: def.defId,
          });
        } else if (autoTearstoneArmor) {
          playerSuperArmor = true;
          events.push({
            kind: 'stance',
            actor: 'player',
            label: `${def.name} · 红泪霸体`,
            element: def.element,
            actionId: def.defId,
          });
        } else {
          events.push({
            kind: 'stance',
            actor: 'player',
            label: `${def.name} · 蓄力`,
            element: def.element,
            actionId: def.defId,
          });
        }
      }
    };

    if (activePlayerSlot) {
      if (activePlayerSlot.kind === 'flask') {
        if (activePlayerSlot.part === 1) {
          events.push({
            kind: 'stance',
            actor: 'player',
            label: '举起元素瓶',
            actionId: 'flask_raise',
          });
        } else if (activePlayerSlot.part === 2 && player.flaskCharges > 0) {
          player.flaskCharges -= 1;
          stats.flasksUsed += 1;
          if (abyssalSeverActiveThisTurn) {
            events.push({
              kind: 'stance',
              actor: 'player',
              label: '深渊断界禁疗',
              actionId: 'flask_drink',
            });
          } else {
            const healBase = FLASK_HEAL_AMOUNT + relicMods.flaskHealBonus;
            const healed = Math.min(healBase, player.maxHp - player.hp);
            player.hp += healed;
            events.push({
              kind: 'heal',
              actor: 'player',
              target: 'player',
              label: `+${healed} HP`,
              amount: healed,
              actionId: 'flask_drink',
            });
          }
          if (relicMods.flaskFireBreath && relicMods.flaskFireBreath.damage > 0) {
            flaskFireBreathTriggered = true;
          }
          if (relicMods.flaskFireBreath && relicMods.flaskFireBreath.nextBeatDamageBonus > 0) {
            const bonus = relicMods.flaskFireBreath.nextBeatDamageBonus;
            player.nextAttackDamageBonus += bonus;
            events.push({
              kind: 'stance',
              actor: 'player',
              label: `余烬酒劲 下拍+${bonus}伤`,
              amount: bonus,
              element: 'fire',
            });
          }
        }
      } else if (activePlayerSlot.kind === 'card' && activePlayerSlot.defId) {
        const def = getEffectiveDefForSlot(activePlayerSlot, sacredRelic);
        applyPriority1ForCard(def, activePlayerSlot);
        // Instance self-damage on play (Mirrored card -4 HP, Frenzied Slash -1 HP) on the card's resolving beat
        const isResolvingBeat =
          activePlayerSlot.totalBeats === 1 || activePlayerSlot.part === 2;
        if (
          !battleOver &&
          isResolvingBeat &&
          activePlayerSlot.selfDamageOnPlay &&
          activePlayerSlot.selfDamageOnPlay > 0
        ) {
          const selfDmg = activePlayerSlot.selfDamageOnPlay;
          if (isBloodNun) {
            applyPlayerSelfDamage(
              selfDmg,
              activePlayerSlot.mirrorCursed ? '冰镜反噬' : '疯魔反噬',
              events,
              activePlayerSlot.defId
            );
          } else {
            player.hp = Math.max(0, player.hp - selfDmg);
            stats.damageTaken += selfDmg;
            events.push({
              kind: 'curse_tick',
              actor: 'player',
              target: 'player',
              label: activePlayerSlot.mirrorCursed
                ? `冰镜反噬 -${selfDmg}`
                : `疯魔反噬 -${selfDmg}`,
              amount: selfDmg,
            });
            if (player.hp <= 0 && !checkPlayerUndyingRevive(events)) {
              battleOver = true;
            }
          }
        }
        if (pendulumDoubled && !battleOver && (def.category === 'stance' || def.category === 'action')) {
          events.push({ kind: 'stance', actor: 'player', label: '钟摆共鸣 · 二次触发' });
          applyPriority1ForCard(def, activePlayerSlot);
        }
      }
    }

    if (activeBossAction && !battleOver) {
      if (activeBossAction.shieldGain) {
        if (abyssalSeverActiveThisTurn) {
          events.push({
            kind: 'stance',
            actor: 'boss',
            label: '深渊断界禁盾',
            actionId: activeBossAction.id,
          });
        } else {
          boss.shield += activeBossAction.shieldGain;
          events.push({
            kind: 'stance',
            actor: 'boss',
            label: `护盾 +${activeBossAction.shieldGain}`,
            amount: activeBossAction.shieldGain,
            actionId: activeBossAction.id,
          });
        }
      }
      if (activeBossAction.poiseRecover) {
        const gained = Math.min(activeBossAction.poiseRecover, boss.maxPoise - boss.poise);
        boss.poise += gained;
        events.push({
          kind: 'poise_recover',
          actor: 'boss',
          label: `重整 +${gained} 韧`,
          poiseAmount: gained,
          actionId: activeBossAction.id,
        });
      }
      if (activeBossAction.healSelf && activeBossAction.healSelf > 0) {
        if (abyssalSeverActiveThisTurn) {
          events.push({
            kind: 'stance',
            actor: 'boss',
            label: '深渊断界禁疗',
            actionId: activeBossAction.id,
          });
        } else {
          const healed = Math.min(activeBossAction.healSelf, boss.maxHp - boss.hp);
          boss.hp += healed;
          events.push({
            kind: 'heal',
            actor: 'boss',
            target: 'boss',
            label: `狂饮药剂 +${healed} HP`,
            amount: healed,
            actionId: activeBossAction.id,
          });
        }
      }
      if (activeBossAction.airborneUntargetable) {
        boss.airborne = true;
        events.push({
          kind: 'stance',
          actor: 'boss',
          label: '凌空升起 · 免疫近战!',
          actionId: activeBossAction.id,
          heavy: true,
        });
      }
      if (activeBossAction.isWindup) {
        events.push({
          kind: 'stance',
          actor: 'boss',
          label: activeBossAction.shortName,
          actionId: activeBossAction.id,
        });
      }
    }

    // =========================================================================
    // PRIORITY 2: Execute Movement (with Pass-Through, Vault-Behind, Bulwark & Ember Mine detection)
    // =========================================================================
    const pMove = !battleOver
      ? getMovementForPlayerSlot(
          activePlayerSlot,
          player.pos,
          boss.pos,
          relicMods.magnetSidestep,
          activeWind
        )
      : null;
    const bMove = !battleOver && activeBossAction
      ? getMovementForBossAction(
          activeBossAction,
          boss.pos,
          player.pos,
          isLockedChargedStrike ? bossLockedFacing : null,
          activeWind
        )
      : null;
    const mineTilesBeforeMove = getMineTiles();
    const enemyBlockersBeforeMove = getEnemyBlockerTiles();

    const pStart = player.pos;
    const bStart = boss.pos;
    // Sanctuary Blink (`圣域瞬步`): only teleport if target tile actually has a friendly Cross!
    const effectivePMove =
      pMove?.blinkToTile !== undefined && !getCrossTiles().has(pMove.blinkToTile)
        ? null
        : pMove;
    const moved = executeSimultaneousMovement(
      player.pos,
      boss.pos,
      effectivePMove,
      bMove,
      mineTilesBeforeMove,
      enemyBlockersBeforeMove,
      bounds,
      iceTiles
    );
    player.pos = moved.nextPlayerPos;
    boss.pos = moved.nextBossPos;

    // Abyss Whisperer: Space-Swap (`镜渊换位`) swaps positions and tears a Void Rift beside the Warlock (never under himself!)
    if (!battleOver && activeBossAction?.swapWithPlayer) {
      const preSwapP = player.pos;
      const preSwapB = boss.pos;
      player.pos = preSwapB;
      boss.pos = preSwapP;
      const towardPlayer: Direction = boss.pos < player.pos ? 1 : -1;
      let riftTile =
        Math.abs(player.pos - boss.pos) >= 2
          ? clampTile(boss.pos + towardPlayer, bounds)
          : clampTile(boss.pos - towardPlayer, bounds);
      if (riftTile === boss.pos) {
        riftTile = clampTile(player.pos + towardPlayer, bounds);
      }
      if (riftTile === boss.pos) {
        riftTile = player.pos;
      }
      addEnemyHazard('void_rift', riftTile, 0, 6, 1, 2, '深渊裂隙');
      newlyPlacedEnemyHazardIds.add(enemyHazards[enemyHazards.length - 1].id);
      events.push({
        kind: 'vault',
        actor: 'boss',
        label: `镜渊换位 · 第${riftTile}格撕开裂隙!`,
        fromTile: preSwapB,
        toTile: boss.pos,
        tiles: [riftTile],
        actionId: activeBossAction.id,
        heavy: true,
      });
    }

    // Relic: Obsidian Shadow Blade — passing through / vaulting over enemy doubles NEXT beat's damage!
    const playerPassedThroughEnemy =
      moved.vaulted ||
      (pMove !== null &&
        ((pStart < bStart && player.pos > boss.pos) ||
          (pStart > bStart && player.pos < boss.pos)));
    if (playerPassedThroughEnemy && relicMods.passThroughDoubleNextBeat) {
      obsidianDoubleEarnedThisBeat = true;
      events.push({
        kind: 'relic_trigger',
        actor: 'player',
        label: '漆黑影刃 · 下拍伤害×2',
      });
    }

    if (moved.vaulted) {
      events.push({
        kind: 'vault',
        actor: 'player',
        label: '暗影翻越绕背',
        fromTile: pStart,
        toTile: player.pos,
        actionId: 'shadow_vault',
      });
    } else if (player.pos !== pStart && !activeBossAction?.swapWithPlayer) {
      const pBaseLabel =
        activePlayerSlot?.kind === 'sidestep'
          ? relicMods.magnetSidestep
            ? '磁石垫步'
            : '垫步'
          : activePlayerSlot?.defId
            ? CARD_DEFINITIONS[activePlayerSlot.defId].name
            : '移动';
      events.push({
        kind: 'move',
        actor: 'player',
        label: moved.playerSlidOnIce ? `${pBaseLabel} · 冰面滑行` : pBaseLabel,
        fromTile: pStart,
        toTile: player.pos,
        actionId: activePlayerSlot?.kind === 'sidestep' ? 'sidestep' : activePlayerSlot?.defId,
      });
    }
    if (moved.bossVaulted) {
      events.push({
        kind: 'vault',
        actor: 'boss',
        label: '踏雪翻越绕背',
        fromTile: bStart,
        toTile: boss.pos,
        actionId: activeBossAction?.id,
      });
    } else if (boss.pos !== bStart && !activeBossAction?.swapWithPlayer) {
      const bBaseLabel = activeBossAction?.shortName ?? '移动';
      events.push({
        kind: 'move',
        actor: 'boss',
        label: moved.bossSlidOnIce ? `${bBaseLabel} · 冰面滑行` : bBaseLabel,
        fromTile: bStart,
        toTile: boss.pos,
        actionId: activeBossAction?.id,
      });
    }

    // Spawn origin-tile enemy hazards after leap/retreat (Frost Snare / Golden Feather)
    if (
      !battleOver &&
      activeBossAction?.placesEnemyHazard &&
      activeBossAction.hazardMode === 'self_origin'
    ) {
      const kind = activeBossAction.placesEnemyHazard;
      const dmg = kind === 'frost_snare' ? 5 : 0;
      addEnemyHazard(kind, bStart, 0, dmg, 1, 2, kind === 'frost_snare' ? '冰霜绊索' : '金羽地标');
      newlyPlacedEnemyHazardIds.add(enemyHazards[enemyHazards.length - 1].id);
      events.push({
        kind: 'trap_place',
        actor: 'boss',
        label: kind === 'frost_snare' ? `第 ${bStart} 格布下冰霜绊索` : `第 ${bStart} 格插下金羽地标`,
        toTile: bStart,
        actionId: activeBossAction.id,
      });
    }

    // Dual-Wolf Pack: Companion Shadow Wolf positioning (flank opposite side of player or close in!)
    if (!battleOver && companion && companion.alive && !bossCancelled && activeBossAction) {
      const oldCompPos = companion.pos;
      if (activeBossAction.companionAction === 'flank_leap') {
        const alphaSide = boss.pos >= player.pos ? 1 : -1;
        const desiredFlank = clampTile(player.pos - alphaSide, bounds);
        let nextC = desiredFlank;
        if (nextC === player.pos || nextC === boss.pos) {
          nextC = clampTile(player.pos - alphaSide * 2, bounds);
        }
        if (nextC !== player.pos && nextC !== boss.pos) {
          companion.pos = nextC;
        }
        companion.lastActionId = 'pack_pincer_howl';
      } else if (activeBossAction.companionAction === 'pincer_bite') {
        const stepDir = computeFacing(companion.pos, player.pos, companion.facing);
        if (Math.abs(companion.pos - player.pos) > 1) {
          const cand = clampTile(companion.pos + stepDir, bounds);
          if (cand !== player.pos && cand !== boss.pos) {
            companion.pos = cand;
          }
        }
        companion.lastActionId = 'frost_fang';
      } else {
        // Gentle stalk toward opposite flank
        const stepDir = computeFacing(companion.pos, player.pos, companion.facing);
        if (Math.abs(companion.pos - player.pos) > 2) {
          const cand = clampTile(companion.pos + stepDir, bounds);
          if (cand !== player.pos && cand !== boss.pos) {
            companion.pos = cand;
          }
        }
        companion.lastActionId = 'snow_pounce';
      }
      companion.facing = computeFacing(companion.pos, player.pos, companion.facing);
      if (companion.pos !== oldCompPos) {
        events.push({
          kind: 'move',
          actor: 'boss',
          label: '影狼绕翼包夹',
          fromTile: oldCompPos,
          toTile: companion.pos,
          actionId: 'snow_pounce',
        });
      }
    }

    // Check if player stepped onto an enemy Frost Snare or armed Void Rift during movement
    if (!battleOver && player.pos !== pStart) {
      checkPlayerSteppedFrostSnare(events, playerIFrames || playerAllDamageImmune, playerSuperArmor);
      checkPlayerSteppedVoidRift(
        events,
        playerIFrames || playerAllDamageImmune,
        playerSuperArmor,
        newlyPlacedEnemyHazardIds,
        activeBossAction?.swapWithPlayer ? undefined : pStart
      );
    }

    // Bulwark Stone Sigil or Cross collision during movement!
    if (moved.bossHitBulwarkTile !== null) {
      if (!shatterBulwarkAt(moved.bossHitBulwarkTile, events)) {
        if (getCrossTiles().has(moved.bossHitBulwarkTile)) {
          events.push({
            kind: 'cross_effect',
            actor: 'player',
            target: 'boss',
            label: `铁十字阻挡前进 (${moved.bossHitBulwarkTile}格)`,
            toTile: moved.bossHitBulwarkTile,
          });
        }
      }
    }

    // Detonate Ember Mine if enemy stepped onto one during movement
    if (!battleOver && moved.bossTriggeredMineTile !== null) {
      detonateEmberMineAt(moved.bossTriggeredMineTile, events, spawnedEchoes);
    }

    // Relic: Duelist's Chain — clamp max distance <= 3; if enemy tried to retreat > 3, deal 6 dmg!
    if (!battleOver && relicMods.duelistChainMaxDistance !== null) {
      const bossMovedAway =
        bMove !== null &&
        boss.pos !== bStart &&
        Math.abs(boss.pos - player.pos) > relicMods.duelistChainMaxDistance &&
        Math.abs(boss.pos - pStart) > Math.abs(bStart - pStart);
      enforceDuelistChain(events, bossMovedAway, spawnedEchoes);
    }

    // Relic: Magnet Boots — sidestep landing adjacent to enemy deals 4 dmg & 1 poise!
    if (
      !battleOver &&
      activePlayerSlot?.kind === 'sidestep' &&
      relicMods.magnetSidestep &&
      Math.abs(player.pos - boss.pos) === 1
    ) {
      let magnetDmg = relicMods.magnetSidestep.adjacentDamage;
      if (obsidianDoubleActiveThisBeat) magnetDmg *= 2;
      if (relicMods.fullHpDoubleDamage && boss.hp === boss.maxHp) magnetDmg *= 2;
      const mRes = applyDamageToActor('boss', magnetDmg, false);
      const mBlockedAll = mRes.blocked > 0 && mRes.hpLost === 0;
      events.push({
        kind: 'hit',
        actor: 'player',
        target: 'boss',
        label: `磁石践踏 -${mRes.finalDamage}`,
        amount: mRes.finalDamage,
        poiseAmount: mBlockedAll ? 0 : relicMods.magnetSidestep.adjacentPoiseDamage,
        actionId: 'sidestep',
      });
      applyLifestealIfActive(mRes.hpLost, events);
      if (!mBlockedAll && boss.hp > 0) {
        applyPoiseDamage('boss', relicMods.magnetSidestep.adjacentPoiseDamage, events);
      }
      if (boss.hp <= 0 && !promoteCompanionIfAlphaDied(events)) battleOver = true;
    }

    // Auto-face opponent after movement (EXCEPT enemy stays locked during windup & charged strike!)
    player.facing = computeFacing(player.pos, boss.pos, player.facing);
    if (activeBossAction?.isWindup || isLockedChargedStrike) {
      boss.facing = bossLockedFacing!;
    } else {
      boss.facing = computeFacing(boss.pos, player.pos, boss.facing);
    }

    const afterMove = {
      player: snapshotPlayer(player),
      boss: snapshotBoss(boss),
      traps: cloneTraps(traps),
      enemyHazards: cloneEnemyHazards(enemyHazards),
      companion: cloneCompanion(companion),
      crosses: cloneCrosses(crosses),
      sacredRelic: cloneSacredRelic(sacredRelic),
    };

    // =========================================================================
    // PRIORITY 3: Resolve Attacks, Powers, Traps, Combos & Counters
    // =========================================================================
    let bossStaggeredByPlayerAttack = false;
    const newlyPlacedTrapIds = new Set<string>();

    // Relic: Drunkard's Ember Gourd — Flask Beat 2 breathes fire 1..3 ahead (10 dmg, 2 burn, 1 KB)
    if (!battleOver && flaskFireBreathTriggered && relicMods.flaskFireBreath) {
      const breath = relicMods.flaskFireBreath;
      const breathTiles = getRangeTiles(player.pos, player.facing, 1, breath.maxRange, bounds);
      events.push({
        kind: 'attack',
        actor: 'player',
        target: 'boss',
        label: '酒鬼余烬喷火',
        tiles: breathTiles,
        element: 'fire',
        actionId: 'fireball',
        heavy: true,
      });
      if (breathTiles.includes(boss.pos)) {
        const res = applyDamageToActor('boss', breath.damage, false);
        boss.burn += breath.burn;
        events.push({
          kind: 'hit',
          actor: 'player',
          target: 'boss',
          label: `烈火喷吐 -${res.finalDamage} · 燃+${breath.burn}`,
          amount: res.finalDamage,
          element: 'fire',
          actionId: 'fireball',
          heavy: true,
          hitstop: true,
        });
        applyLifestealIfActive(res.hpLost, events);
        if (boss.hp > 0 && breath.knockback > 0) {
          const kbDir = computeFacing(player.pos, boss.pos, player.facing);
          const kbDist = applyWindToKnockbackDistance(breath.knockback, kbDir, activeWind);
          if (kbDist > 0) {
            const kb = resolveKnockback(
              boss.pos,
              kbDir,
              kbDist,
              player.pos,
              getMineTiles(),
              getBulwarkTiles(),
              bounds,
              iceTiles
            );
            const oldB = boss.pos;
            boss.pos = kb.endPos;
            if (boss.pos !== oldB) {
              events.push({
                kind: 'move',
                actor: 'boss',
                label: kb.slidOnIce ? '烈火击退 · 冰面滑行' : '烈火击退',
                fromTile: oldB,
                toTile: boss.pos,
                actionId: 'knockback',
              });
            }
            if (kb.hitBulwarkTile !== null) shatterBulwarkAt(kb.hitBulwarkTile, events);
            if (kb.triggeredStopTile !== null) detonateEmberMineAt(kb.triggeredStopTile, events, spawnedEchoes);
            if (kb.wallSlammed && boss.hp > 0) {
              if (applyBossWallSlam(events, spawnedEchoes)) {
                bossStaggeredByPlayerAttack = true;
              }
            }
          }
        }
        if (boss.hp <= 0) battleOver = true;
      }
    }

    // Helper: Execute a single strike (shared by standard attacks, dual-strike cards, forged blades, Blood Nun cards, and pendulum echo)
    const executePlayerStrike = (opts: {
      def: CardDefinition;
      slot: PlayerSlotAction;
      isSword: boolean;
      isMagic: boolean;
      baseDamage: number;
      basePoise: number;
      minRange?: number;
      maxRange?: number;
      remoteStrike?: boolean;
      allBoardAttack?: boolean;
      consumeEnchantsOnSword: boolean;
      effectivePrevSword: boolean;
      effectivePrevMagic: boolean;
      skipPostCastEnchantGrant?: boolean;
      allowAfterimage?: boolean;
      ignoreShieldOverride?: boolean;
      knockbackOverride?: number;
    }) => {
      if (battleOver) return;
      const { def, slot, isSword, isMagic } = opts;
      let attackTiles: number[] = [];
      let dmg = opts.baseDamage + undyingDamageBonus;
      let poiseDmg = opts.basePoise;
      let burnToAdd = def.burn ?? 0;
      let knockback = opts.knockbackOverride ?? def.knockback ?? 0;
      let triggeredEnchants: ElementType[] = [];

      // Blood Oath Nun: Sanguine Saintess transformation bonuses (+5 dmg, +1 poise, +1 range, 10% lifesteal)
      const saintessNow = isSaintessActive();
      if (saintessNow) {
        dmg += SAINTESS_TRANSFORM_DAMAGE_BONUS;
        poiseDmg += SAINTESS_TRANSFORM_POISE_BONUS;
      }

      // Fatal Riposte execute scaling when enemy is staggered!
      if (def.staggerExecuteBaseDamage && boss.staggeredThisTurn) {
        dmg = def.staggerExecuteBaseDamage + undyingDamageBonus + (saintessNow ? SAINTESS_TRANSFORM_DAMAGE_BONUS : 0);
      }

      // Ember Followup: +6 dmg & +2 burn when target is burning
      if (def.bonusVsBurningDamage && boss.burn > 0) {
        dmg += def.bonusVsBurningDamage;
        burnToAdd += def.bonusVsBurningBurn ?? 0;
      }

      // Gale Cascade: double base damage if prev beat was sword
      if (def.comboFromSwordDoubleDamageAndStep && opts.effectivePrevSword) {
        dmg *= 2;
      }

      // Relic flat melee/blood bonuses (Champion's Blood Axe +4 dmg / +1 poise, Spellblade Tassel Turn 1 +3)
      if (isSword || (isBloodNun && def.category === 'blood')) {
        if (relicMods.swordDamageBonus > 0) dmg += relicMods.swordDamageBonus;
        if (relicMods.swordPoiseBonus > 0) poiseDmg += relicMods.swordPoiseBonus;
        if (isSword && state.turn === 1 && !firstSwordUsedTurn1 && relicMods.turn1FirstSwordDamageBonus > 0) {
          firstSwordUsedTurn1 = true;
          dmg += relicMods.turn1FirstSwordDamageBonus;
        }
      }

      // Relic: Executioner's Ring (+4 dmg on all attacks vs staggered enemy this turn)
      if (
        executionerStaggerBonusActive &&
        boss.staggeredThisTurn &&
        relicMods.staggerDamageBonusThisTurn > 0
      ) {
        dmg += relicMods.staggerDamageBonusThisTurn;
      }

      // Starfall Thrust combo bonus (+5 dmg when previous beat was magic)
      if (def.comboFromMagicBonusAndIFrames && opts.effectivePrevMagic) {
        dmg += 5;
      }

      // Relic: Twin Metronome (sword <-> magic alternating bonus +4 dmg)
      const isAlternatingCombo =
        (opts.effectivePrevSword && isMagic) ||
        (opts.effectivePrevMagic && isSword);
      if (isAlternatingCombo && relicMods.twinMetronomeBonus > 0) {
        dmg += relicMods.twinMetronomeBonus;
        events.push({
          kind: 'stance',
          actor: 'player',
          label: `双生节拍 +${relicMods.twinMetronomeBonus}伤`,
          amount: relicMods.twinMetronomeBonus,
        });
      }

      // Shadow Vault / Poised Ready / Drunkard Gourd buff: bonus damage to next attack this turn
      if (player.nextAttackDamageBonus > 0) {
        dmg += player.nextAttackDamageBonus;
        player.nextAttackDamageBonus = 0;
      }

      // Earth magic / Forged Spellblade cards that grant shield on cast (`岩刺`, `地裂重盾`, `锻合魔刃`)
      if (def.shield && isMagic) {
        grantPlayerShield(def.shield, `岩盾 +${def.shield}`, events, 'earth', def.defId);
      }

      // Stone Riposte: if prev beat was magic, gain +8 shield
      if (def.comboFromMagicShield && opts.effectivePrevMagic) {
        grantPlayerShield(
          def.comboFromMagicShield,
          `连携岩盾 +${def.comboFromMagicShield}`,
          events,
          'earth',
          def.defId
        );
      }

      // Swordplay triggers active elemental enchantments
      let ignoreBossShield = Boolean(opts.ignoreShieldOverride);
      if (def.saintessIgnoreShieldBonusPoise && saintessNow) {
        ignoreBossShield = true;
        poiseDmg += def.saintessIgnoreShieldBonusPoise;
      }
      if (isSword && player.enchants.length > 0) {
        triggeredEnchants = [...player.enchants];
        if (opts.consumeEnchantsOnSword && !elementalResonanceActive) {
          player.enchants = [];
        }
        const mult = def.doubleEnchantEffect ? 2 : 1;

        if (def.enchantSuperArmorAndPoise) {
          poiseDmg += 2;
        }

        // Azure Thunder Cleave: when carrying Thunder enchant, ignores enemy shield & +2 extra poise!
        if (def.thunderIgnoreShieldBonusPoise && triggeredEnchants.includes('thunder')) {
          ignoreBossShield = true;
          poiseDmg += def.thunderIgnoreShieldBonusPoise;
        }

        const names = triggeredEnchants.map((el) => ELEMENT_META[el].name).join('/');
        events.push({
          kind: 'enchant_trigger',
          actor: 'player',
          label: mult > 1 ? `双倍${names}附魔解放` : `${names}附魔解放`,
          element: triggeredEnchants[0],
        });

        for (const el of triggeredEnchants) {
          if (el === 'thunder') {
            dmg += 4 * mult;
          } else if (el === 'fire') {
            burnToAdd += 2 * mult;
          } else if (el === 'water') {
            knockback += 1 * mult;
          } else if (el === 'earth') {
            const shieldAmt = 5 * mult;
            grantPlayerShield(shieldAmt, `地附魔护盾 +${shieldAmt}`, events, 'earth');
          }
        }

        // Relic: Luminous Talisman — +3 shield per triggered enchant!
        if (relicMods.enchantTriggerShield > 0) {
          const talismanShield = relicMods.enchantTriggerShield * triggeredEnchants.length;
          grantPlayerShield(talismanShield, `流光护符 +${talismanShield}盾`, events);
        }
      }

      // Relic: Obsidian Shadow Blade — double damage on the beat after passing through an enemy!
      if (obsidianDoubleActiveThisBeat) {
        dmg *= 2;
      }

      // Relic: Shattered Heart Core — double damage against full-HP enemy!
      if (relicMods.fullHpDoubleDamage && boss.hp === boss.maxHp) {
        dmg *= 2;
      }

      const multForRange = def.doubleEnchantEffect ? 2 : 1;
      const extraRange =
        (triggeredEnchants.includes('wind') ? 1 * multForRange : 0) +
        (saintessNow ? SAINTESS_TRANSFORM_RANGE_BONUS : 0);

      if (opts.allBoardAttack) {
        attackTiles = [];
        for (let t = bounds.minTile; t <= bounds.maxTile; t++) attackTiles.push(t);
      } else if (opts.remoteStrike) {
        attackTiles = getThunderTiles(slot.targetTile ?? boss.pos, bounds);
      } else if (opts.minRange !== undefined && opts.maxRange !== undefined) {
        attackTiles = getRangeTiles(
          player.pos,
          player.facing,
          opts.minRange,
          opts.maxRange + extraRange,
          bounds
        );
      }

      const primaryElement = triggeredEnchants[0] ?? def.element;
      const isHeavyStrike =
        def.defId === 'thunder_strike' ||
        def.defId === 'arcane_greatslash' ||
        def.defId === 'poise_earthshatter' ||
        def.defId === 'storm_sword_dance' ||
        def.defId === 'dual_spellblade' ||
        def.defId === 'azure_thunder_cleave' ||
        def.defId === 'crow_storm' ||
        (def.staggerExecuteBaseDamage !== undefined && boss.staggeredThisTurn) ||
        triggeredEnchants.includes('thunder');

      // Dual-Wolf Pack convenience: if Alpha is out of range and flanking Shadow Wolf is adjacent behind player, auto-turn to strike Shadow Wolf!
      let didHitBoss = attackTiles.includes(boss.pos);
      if (
        !didHitBoss &&
        companion &&
        companion.alive &&
        !opts.allBoardAttack &&
        !opts.remoteStrike &&
        opts.minRange !== undefined &&
        opts.maxRange !== undefined
      ) {
        const oppFacing = (player.facing === 1 ? -1 : 1) as Direction;
        const altTiles = getRangeTiles(
          player.pos,
          oppFacing,
          opts.minRange,
          opts.maxRange + extraRange,
          bounds
        );
        if (altTiles.includes(companion.pos)) {
          player.facing = oppFacing;
          attackTiles = altTiles;
        }
      }

      events.push({
        kind: 'attack',
        actor: 'player',
        target: 'boss',
        label: def.name,
        tiles: attackTiles,
        element: primaryElement,
        actionId: def.defId,
        heavy: isHeavyStrike,
      });

      // Valkyrie Sky Ascent: immune to close-range swordplay while soaring airborne!
      const blockedByAirborne =
        didHitBoss &&
        Boolean(boss.airborne) &&
        isSword &&
        !opts.allBoardAttack &&
        !opts.remoteStrike &&
        (opts.maxRange ?? 2) <= 2;

      if (blockedByAirborne) {
        didHitBoss = false;
        events.push({
          kind: 'dodge',
          actor: 'boss',
          target: 'player',
          label: '凌空升起 · 近战落空!',
          actionId: def.defId,
        });
      }

      // Dual-Wolf Pack: also hit flanking Shadow Wolf if caught inside attackTiles!
      const didHitCompanion = Boolean(
        companion && companion.alive && attackTiles.includes(companion.pos)
      );
      if (didHitCompanion) {
        damageCompanion(dmg, events, def.defId);
      }

      if (didHitBoss) {
        // Frost Shieldbearer passive: Backstab (passed through or attacking from behind facing) ignores ALL shield!
        let shieldbearerBackstab = false;
        const attackingFromBehind =
          (player.pos < boss.pos && boss.facing === 1) ||
          (player.pos > boss.pos && boss.facing === -1);
        if (
          boss.enemyId === 'frost_shieldbearer' &&
          boss.shield > 0 &&
          (playerPassedThroughEnemy ||
            passedThroughActiveThisBeat ||
            obsidianDoubleActiveThisBeat ||
            attackingFromBehind)
        ) {
          ignoreBossShield = true;
          shieldbearerBackstab = true;
          events.push({
            kind: 'stance',
            actor: 'player',
            target: 'boss',
            label: '背刺破盾 · 无视重盾!',
            actionId: def.defId,
            heavy: true,
          });
        }

        // Armor Breaker Thrust: shred up to 10 boss shield BEFORE damage!
        if (def.shredShieldBeforeHit && def.shredShieldBeforeHit > 0 && boss.shield > 0) {
          const shredded = Math.min(boss.shield, def.shredShieldBeforeHit);
          boss.shield -= shredded;
          events.push({
            kind: 'stance',
            actor: 'player',
            target: 'boss',
            label: `碎甲击碎护盾 -${shredded}`,
            amount: shredded,
            actionId: def.defId,
          });
        }

        const hadShieldBeforeHit = boss.shield > 0;
        const res = applyDamageToActor('boss', dmg, ignoreBossShield);
        events.push({
          kind: 'hit',
          actor: 'player',
          target: 'boss',
          label:
            def.staggerExecuteBaseDamage && boss.staggeredThisTurn
              ? `处决 -${res.finalDamage}!`
              : shieldbearerBackstab
                ? `背刺破盾 -${res.finalDamage}!`
                : ignoreBossShield
                  ? `破盾雷斩 -${res.finalDamage}`
                  : `-${res.finalDamage}`,
          amount: res.finalDamage,
          poiseAmount: poiseDmg,
          element: primaryElement,
          actionId: def.defId,
          heavy: res.finalDamage >= 12 || isHeavyStrike,
          hitstop: res.finalDamage >= 12 || isHeavyStrike,
        });

        applyLifestealIfActive(res.hpLost, events);

        // Sanguine Saintess 10% lifesteal
        if (saintessNow && res.hpLost > 0 && player.hp > 0) {
          const sHeal = Math.ceil(res.hpLost * SAINTESS_LIFESTEAL_RATIO);
          healPlayer(sHeal, '炽血吸血', events, 'saintess_transform');
        }
        // Crimson Siphon (`鲜血虹吸`): heal equal to damage dealt!
        if (def.lifestealFull && res.hpLost > 0 && player.hp > 0) {
          healPlayer(res.hpLost, '鲜血虹吸', events, def.defId);
        }

        // Shieldbearer & Winter Lancer frontal thorn/pike recoil when attacking into an active shield
        if (
          hadShieldBeforeHit &&
          !shieldbearerBackstab &&
          !playerIFrames &&
          !playerAllDamageImmune &&
          isSword &&
          boss.hp > 0
        ) {
          if (boss.enemyId === 'frost_shieldbearer' && Math.abs(player.pos - boss.pos) <= 2) {
            const thornRes = applyDamageToActor('player', 3, false);
            events.push({
              kind: 'counter_blast',
              actor: 'boss',
              target: 'player',
              label: `冻铁盾反刺 -${thornRes.hpLost}`,
              amount: thornRes.hpLost,
            });
          } else if (
            boss.enemyId === 'winter_lancer' &&
            Math.abs(player.pos - boss.pos) === 1 &&
            !playerPassedThroughEnemy
          ) {
            const pikeRes = applyDamageToActor('player', 2, false);
            events.push({
              kind: 'counter_blast',
              actor: 'boss',
              target: 'player',
              label: `枪盾反刺 -${pikeRes.hpLost}`,
              amount: pikeRes.hpLost,
            });
          }
          if (player.hp <= 0 && !checkPlayerUndyingRevive(events)) {
            battleOver = true;
          }
        }

        if (burnToAdd > 0) {
          boss.burn += burnToAdd;
          events.push({
            kind: 'stance',
            actor: 'player',
            target: 'boss',
            label: `燃烧 +${burnToAdd}`,
            element: 'fire',
          });
        }

        const bossShieldBlockedAll = res.blocked > 0 && res.hpLost === 0;
        let staggeredByThisHit = false;
        if (poiseDmg > 0 && !bossShieldBlockedAll && boss.hp > 0) {
          if (applyPoiseDamage('boss', poiseDmg, events)) {
            bossStaggeredByPlayerAttack = true;
            staggeredByThisHit = true;
          }
        }

        // Bloodletting Penance & Blood Communion: heal on kill or poise break!
        if (def.healOnKillOrStagger && (boss.hp <= 0 || staggeredByThisHit) && player.hp > 0) {
          healPlayer(def.healOnKillOrStagger, `${def.name}圣愈`, events, def.defId);
        }

        // Crow Storm: scramble enemy position to a random different valid tile!
        if (def.scrambleEnemyPosition && boss.hp > 0) {
          const candidates = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(
            (t) => t !== player.pos && t !== boss.pos
          );
          if (candidates.length > 0) {
            const r = nextRand(curRng);
            curRng = r.nextSeed;
            const targetT = candidates[Math.floor(r.value * candidates.length)];
            const oldB = boss.pos;
            boss.pos = targetT;
            events.push({
              kind: 'move',
              actor: 'boss',
              label: `鸦群乱位(${targetT}格)`,
              fromTile: oldB,
              toTile: targetT,
              element: 'wind',
              actionId: 'crow_storm',
            });
            detonateEmberMineAt(boss.pos, events, spawnedEchoes);
            if (checkBossHitVoidRift(events)) bossStaggeredByPlayerAttack = true;
          }
        }

        // Gravity Wave Pull (`引力剑气`: pull enemy 2 tiles toward player, stopping at Bulwark / Cross / Ember Mine!)
        if (def.pullDistance && def.pullDistance > 0 && boss.hp > 0) {
          const pullDir = computeFacing(
            boss.pos,
            player.pos,
            (player.facing === 1 ? -1 : 1) as Direction
          );
          const pullDist = applyWindToKnockbackDistance(def.pullDistance, pullDir, activeWind);
          if (pullDist > 0) {
            const pulled = resolveKnockback(
              boss.pos,
              pullDir,
              pullDist,
              player.pos,
              getMineTiles(),
              getEnemyBlockerTiles(),
              bounds,
              iceTiles
            );
            const oldBossPos = boss.pos;
            boss.pos = pulled.endPos;
            if (boss.pos !== oldBossPos) {
              events.push({
                kind: 'pull',
                actor: 'player',
                target: 'boss',
                label: pulled.slidOnIce ? '引力牵引 · 冰面滑行' : '引力牵引',
                fromTile: oldBossPos,
                toTile: boss.pos,
                actionId: 'gravity_wave',
              });
            }
            if (pulled.hitBulwarkTile !== null) {
              shatterBulwarkAt(pulled.hitBulwarkTile, events);
            }
            if (pulled.triggeredStopTile !== null) {
              detonateEmberMineAt(pulled.triggeredStopTile, events, spawnedEchoes);
            }
            if (checkBossHitVoidRift(events, undefined, oldBossPos)) bossStaggeredByPlayerAttack = true;
            if (pulled.wallSlammed && boss.hp > 0) {
              if (applyBossWallSlam(events, spawnedEchoes)) {
                bossStaggeredByPlayerAttack = true;
              }
            }
          }
        }

        // Knockback & Wall Slam (also triggers Bulwarks, Cross Crash, Ember Mines & Void Rift Backlash!)
        if (knockback > 0 && boss.hp > 0) {
          const kbDir = computeFacing(player.pos, boss.pos, player.facing);
          const kbDist = applyWindToKnockbackDistance(knockback, kbDir, activeWind);
          if (kbDist > 0) {
            const kb = resolveKnockback(
              boss.pos,
              kbDir,
              kbDist,
              player.pos,
              getMineTiles(),
              getEnemyBlockerTiles(),
              bounds,
              iceTiles
            );
            const oldBossPos = boss.pos;
            boss.pos = kb.endPos;
            if (boss.pos !== oldBossPos) {
              events.push({
                kind: 'move',
                actor: 'boss',
                label: kb.slidOnIce ? '击退 · 冰面滑行' : '击退',
                fromTile: oldBossPos,
                toTile: boss.pos,
                actionId: 'knockback',
              });
            }
            if (kb.hitBulwarkTile !== null) {
              if (!shatterBulwarkAt(kb.hitBulwarkTile, events) && getCrossTiles().has(kb.hitBulwarkTile)) {
                if (def.crossCrashBonusDamage && boss.hp > 0) {
                  const crashRes = applyDamageToActor('boss', def.crossCrashBonusDamage, false);
                  if (def.crossCrashCancelsNextBeat) {
                    bossNextBeatCancelled = true;
                  }
                  events.push({
                    kind: 'hit',
                    actor: 'player',
                    target: 'boss',
                    label: def.crossCrashCancelsNextBeat
                      ? `十字架钉刑撞碑 -${crashRes.finalDamage} · 下拍打断!`
                      : `撞击铁十字 -${crashRes.finalDamage}`,
                    amount: crashRes.finalDamage,
                    toTile: kb.hitBulwarkTile,
                    actionId: def.defId,
                    heavy: true,
                    hitstop: true,
                  });
                  if (saintessNow && crashRes.hpLost > 0 && player.hp > 0) {
                    healPlayer(Math.ceil(crashRes.hpLost * SAINTESS_LIFESTEAL_RATIO), '炽血吸血', events);
                  }
                } else {
                  events.push({
                    kind: 'cross_effect',
                    actor: 'player',
                    target: 'boss',
                    label: `撞上铁十字 (${kb.hitBulwarkTile}格)`,
                    toTile: kb.hitBulwarkTile,
                  });
                }
              }
            }
            if (kb.triggeredStopTile !== null) {
              detonateEmberMineAt(kb.triggeredStopTile, events, spawnedEchoes);
            }
            if (checkBossHitVoidRift(events, undefined, oldBossPos)) bossStaggeredByPlayerAttack = true;
            if (kb.wallSlammed && boss.hp > 0) {
              if (applyBossWallSlam(events, spawnedEchoes)) {
                bossStaggeredByPlayerAttack = true;
              }
            }
          }
        }

        // Optional 1-tile backstep on hit (`疾风刃`)
        if (def.optionalBackstep && slot.backstepOnHit) {
          const awayDir = (player.facing === 1 ? -1 : 1) as Direction;
          const back = resolveLinearMove(
            player.pos,
            awayDir,
            applyWindToMoveDistance(1, awayDir, activeWind),
            boss.pos,
            bounds,
            iceTiles
          );
          const oldP = player.pos;
          player.pos = back.endPos;
          if (player.pos !== oldP) {
            events.push({
              kind: 'move',
              actor: 'player',
              label: back.slidOnIce ? '疾风后撤 · 冰面滑行' : '疾风后撤',
              fromTile: oldP,
              toTile: player.pos,
              actionId: def.defId,
            });
            checkPlayerSteppedFrostSnare(
              events,
              playerIFrames || playerAllDamageImmune,
              playerSuperArmor
            );
          }
        }
      } else if (!blockedByAirborne && !didHitCompanion) {
        events.push({
          kind: 'miss',
          actor: 'player',
          target: 'boss',
          label: '挥空',
          actionId: def.defId,
        });
      }

      if (boss.hp <= 0) {
        promoteCompanionIfAlphaDied(events);
      }

      // Relic: Mirror Afterimage (`镜中残影`) — Beat 1 attack triggers 50%-power follow-up on the SAME tiles!
      if (
        opts.allowAfterimage &&
        beat === 0 &&
        relicMods.beat1AfterimageRatio > 0 &&
        boss.hp > 0 &&
        attackTiles.includes(boss.pos)
      ) {
        const echoRaw = Math.max(1, Math.ceil(dmg * relicMods.beat1AfterimageRatio));
        const echoRes = applyDamageToActor('boss', echoRaw, ignoreBossShield);
        events.push({
          kind: 'hit',
          actor: 'player',
          target: 'boss',
          label: `镜中残影追击 -${echoRes.finalDamage}`,
          amount: echoRes.finalDamage,
          tiles: attackTiles,
          element: primaryElement,
          actionId: def.defId,
        });
        applyLifestealIfActive(echoRes.hpLost, events);
      }

      // Combo post-cast effects
      if (def.comboFromSwordBackstepDraw && opts.effectivePrevSword) {
        const awayDir = (player.facing === 1 ? -1 : 1) as Direction;
        const back = resolveLinearMove(
          player.pos,
          awayDir,
          applyWindToMoveDistance(2, awayDir, activeWind),
          boss.pos,
          bounds,
          iceTiles
        );
        const oldP = player.pos;
        player.pos = back.endPos;
        player.bonusDrawNextTurn += 1;
        if (player.pos !== oldP) {
          events.push({
            kind: 'move',
            actor: 'player',
            label: back.slidOnIce ? '魔闪后跃 · 冰面滑行' : '魔闪后跃',
            fromTile: oldP,
            toTile: player.pos,
            actionId: 'blink_gale_flash',
          });
        }
        events.push({
          kind: 'bonus_draw',
          actor: 'player',
          label: '连携抽牌 +1',
          element: 'wind',
        });
      }

      if (def.comboFromMagicBackstepDraw && opts.effectivePrevMagic) {
        const awayDir = (player.facing === 1 ? -1 : 1) as Direction;
        const back = resolveLinearMove(
          player.pos,
          awayDir,
          applyWindToMoveDistance(1, awayDir, activeWind),
          boss.pos,
          bounds,
          iceTiles
        );
        const oldP = player.pos;
        player.pos = back.endPos;
        player.bonusDrawNextTurn += 1;
        if (player.pos !== oldP) {
          events.push({
            kind: 'move',
            actor: 'player',
            label: back.slidOnIce ? '燕返后撤 · 冰面滑行' : '燕返后撤',
            fromTile: oldP,
            toTile: player.pos,
            actionId: 'swallow_return',
          });
        }
        events.push({
          kind: 'bonus_draw',
          actor: 'player',
          label: '燕返抽牌 +1',
        });
      }

      if (def.comboFromSwordDoubleDamageAndStep && opts.effectivePrevSword && slot.stepChoice) {
        const moveDir = (
          slot.stepChoice === 1 ? player.facing : player.facing === 1 ? -1 : 1
        ) as Direction;
        const stepRes = resolveLinearMove(
          player.pos,
          moveDir,
          applyWindToMoveDistance(1, moveDir, activeWind),
          boss.pos,
          bounds,
          iceTiles
        );
        const oldP = player.pos;
        player.pos = stepRes.endPos;
        if (player.pos !== oldP) {
          events.push({
            kind: 'move',
            actor: 'player',
            label: stepRes.slidOnIce
              ? slot.stepChoice === 1
                ? '疾风前迈 · 冰面滑行'
                : '疾风后退 · 冰面滑行'
              : slot.stepChoice === 1
                ? '疾风前迈'
                : '疾风后退',
            fromTile: oldP,
            toTile: player.pos,
            actionId: 'gale_cascade',
          });
        }
      }

      if (def.comboFromSwordQuickcast && opts.effectivePrevSword) {
        events.push({
          kind: 'quickcast',
          actor: 'player',
          label: '魔导速咏就绪',
          element: 'thunder',
        });
      }

      // Grant Magic card's (or Forged Spellblade's) elemental enchantment(s) after cast
      if (!opts.skipPostCastEnchantGrant && isMagic) {
        if (def.dualElements && def.dualElements.length > 0) {
          grantPlayerEnchant(def.dualElements, events);
        } else if (def.element) {
          grantPlayerEnchant([def.element], events);
        }
      }

      if (boss.hp <= 0) battleOver = true;
    };

    const resolvePlayerCardPriority3 = (def: CardDefinition, slot: PlayerSlotAction) => {
      if (battleOver) return;

      // 3A-0. Power Card (`元素共鸣`)
      if (def.activatesElementalResonance && slot.part === 2) {
        elementalResonanceActive = true;
        if (slot.cardInstanceId) {
          exhaustedInstanceIds.add(slot.cardInstanceId);
        }
        events.push({
          kind: 'stance',
          actor: 'player',
          label: '元素共鸣激活 · 附魔永驻共存',
          actionId: def.defId,
          heavy: true,
        });
        if (def.shield) {
          grantPlayerShield(def.shield, `共鸣护盾 +${def.shield}`, events, undefined, def.defId);
        }
        return;
      }

      // 3A-i. Sigil Resonance (`阵律共鸣`): detonate all unexploded traps & strike every tile placed this turn!
      if (def.detonatesAllSigilsAndResonates) {
        const isAlt = prevWasSword;
        const altBonus =
          isAlt && relicMods.twinMetronomeBonus > 0 ? relicMods.twinMetronomeBonus : 0;
        if (altBonus > 0) {
          events.push({
            kind: 'stance',
            actor: 'player',
            label: `双生节拍 +${altBonus}伤`,
            amount: altBonus,
          });
        }

        // Detonate all currently unexploded delayed traps & mines
        const detonatable = traps.filter((t) => t.kind !== 'bulwark_stone_sigil');
        traps = traps.filter((t) => t.kind === 'bulwark_stone_sigil');
        for (const trap of detonatable) {
          if (detonateTrap(trap, events, spawnedEchoes)) {
            bossStaggeredByPlayerAttack = true;
          }
        }

        // Drop resonance bolt on every unique tile where a trap/mine was placed this turn
        const uniquePlacedTiles = Array.from(new Set(trapTilesPlacedThisTurn));
        let boltBase = (def.resonanceDamage ?? 10) + altBonus + undyingDamageBonus;
        if (obsidianDoubleActiveThisBeat) boltBase *= 2;
        const boltPoise = def.resonancePoiseDamage ?? 2;
        if (uniquePlacedTiles.length > 0) {
          events.push({
            kind: 'attack',
            actor: 'player',
            target: 'boss',
            label: '阵律共鸣冲击',
            tiles: uniquePlacedTiles,
            element: 'thunder',
            actionId: def.defId,
            heavy: true,
          });
          for (const tile of uniquePlacedTiles) {
            if (boss.hp <= 0) break;
            if (boss.pos === tile) {
              const boltFinal =
                relicMods.fullHpDoubleDamage && boss.hp === boss.maxHp ? boltBase * 2 : boltBase;
              const res = applyDamageToActor('boss', boltFinal, false);
              const blockedAll = res.blocked > 0 && res.hpLost === 0;
              events.push({
                kind: 'hit',
                actor: 'player',
                target: 'boss',
                label: `共鸣冲击 -${res.finalDamage}`,
                amount: res.finalDamage,
                poiseAmount: blockedAll ? 0 : boltPoise,
                toTile: tile,
                tiles: [tile],
                element: 'thunder',
                actionId: def.defId,
                heavy: true,
                hitstop: true,
              });
              applyLifestealIfActive(res.hpLost, events);
              if (!blockedAll && boss.hp > 0) {
                if (applyPoiseDamage('boss', boltPoise, events)) {
                  bossStaggeredByPlayerAttack = true;
                }
              }
            }
          }
        }
        if (boss.hp <= 0) battleOver = true;
        return;
      }

      // 3A-ii. Ground Trap Placement Cards (`凛霜法阵`, `炽炎地雷`, `磐石壁垒阵`, `天雷引阵`, `聚风漩涡`)
      if (def.placesTrap) {
        const legal = getLegalTrapTiles(
          player.pos,
          player.facing,
          def.trapMinDist ?? 0,
          def.trapMaxDist ?? 4,
          bounds
        );
        const desired = clampTile(slot.targetTile ?? clampTile(player.pos + player.facing, bounds), bounds);
        const targetTile = legal.includes(desired)
          ? desired
          : legal.reduce(
              (best, t) => (Math.abs(t - desired) < Math.abs(best - desired) ? t : best),
              legal[0] ?? player.pos
            );

        const countdown =
          def.placesTrap === 'frost_sigil' || def.placesTrap === 'sky_thunder_sigil'
            ? 2
            : def.placesTrap === 'gale_vortex_sigil'
              ? 1
              : undefined;
        const turnsRemaining = def.placesTrap === 'bulwark_stone_sigil' ? 2 : undefined;

        const newTrap: GroundTrap = {
          id: `trap_${trapSeq++}`,
          kind: def.placesTrap,
          tile: targetTile,
          countdown,
          turnsRemaining,
          owner: 'player',
          upgraded: slot.upgraded || undefined,
        };
        traps.push(newTrap);
        newlyPlacedTrapIds.add(newTrap.id);
        trapTilesPlacedThisTurn.push(targetTile);

        const trapNames: Record<TrapKind, string> = {
          frost_sigil: `布设凛霜法阵(${targetTile}格)`,
          ember_mine: `埋设炽炎地雷(${targetTile}格)`,
          bulwark_stone_sigil: `升起磐石壁垒(${targetTile}格)`,
          sky_thunder_sigil: `布设天雷引阵(${targetTile}格)`,
          gale_vortex_sigil: `布设聚风漩涡(${targetTile}格)`,
        };
        events.push({
          kind: 'trap_place',
          actor: 'player',
          label: trapNames[def.placesTrap],
          toTile: targetTile,
          tiles: [targetTile],
          element: def.element,
          actionId: def.defId,
        });

        // If Ember Mine or Bulwark Stone Sigil is placed directly beneath Boss's current tile, trigger immediately!
        if (def.placesTrap === 'ember_mine' && targetTile === boss.pos) {
          detonateEmberMineAt(targetTile, events, spawnedEchoes);
        } else if (def.placesTrap === 'bulwark_stone_sigil' && targetTile === boss.pos) {
          shatterBulwarkAt(targetTile, events);
        }

        // Grant spell's elemental enchantment
        if (def.element) {
          grantPlayerEnchant([def.element], events);
        }
        return;
      }

      // 3A-iii. Two-Beat Dual-Strike Cards (`风暴剑舞`, `魔剑双流`)
      if (def.twoBeatDualStrike) {
        const isQuickcastCompressed = slot.totalBeats === 1 && slot.part === 2;
        if (slot.part === 1 || isQuickcastCompressed) {
          executePlayerStrike({
            def,
            slot,
            isSword: true,
            isMagic: false,
            baseDamage: def.beat1Damage ?? 6,
            basePoise: def.beat1PoiseDamage ?? 1,
            minRange: def.beat1MinRange ?? 1,
            maxRange: def.beat1MaxRange ?? 2,
            consumeEnchantsOnSword: Boolean(def.dualBeatSwordMagic),
            effectivePrevSword: prevWasSword,
            effectivePrevMagic: prevWasMagic,
            skipPostCastEnchantGrant: true,
            allowAfterimage: true,
          });
        }
        if ((slot.part === 2 || isQuickcastCompressed) && !battleOver) {
          const isB2Magic = Boolean(def.dualBeatSwordMagic);
          executePlayerStrike({
            def,
            slot,
            isSword: !isB2Magic,
            isMagic: isB2Magic,
            baseDamage: def.beat2Damage ?? 8,
            basePoise: def.beat2PoiseDamage ?? 1,
            minRange: def.beat2MinRange ?? 1,
            maxRange: def.beat2MaxRange ?? 2,
            consumeEnchantsOnSword: true,
            effectivePrevSword: isB2Magic ? true : prevWasSword,
            effectivePrevMagic: isB2Magic ? false : prevWasMagic,
            skipPostCastEnchantGrant: !def.element,
            allowAfterimage: !isQuickcastCompressed,
          });
        }
        return;
      }

      // 3A-iv. Blood Oath Nun Specialized Cards (Blood Honing, Eternal Penance, Reflux, Sacred Relic Forge, Crosses, Divine Retribution, Carry Cross, Sacred Relic Cast)
      if (def.bloodHoningTicks && def.bloodHoningTicks > 0) {
        for (let t = 0; t < def.bloodHoningTicks; t++) {
          if (battleOver || player.hp <= 0) break;
          applyPlayerSelfDamage(1, def.name, events, def.defId);
        }
        return;
      }

      if (def.eternalPenance) {
        const maxPain = player.maxPain ?? relicMods.painMaxOverride ?? BLOOD_NUN_PAIN_MAX;
        const needed = isSaintessActive() ? 0 : Math.max(0, maxPain - (player.pain ?? 0));
        if (needed > 0) {
          applyPlayerSelfDamage(needed, def.name, events, def.defId);
          if (!battleOver && player.hp > 0) {
            grantPlayerShield(needed, `永劫苦修护盾 +${needed}`, events, undefined, def.defId);
          }
        } else {
          events.push({
            kind: 'stance',
            actor: 'player',
            label: '已处于炽血圣女形态 · 苦修无损',
            actionId: def.defId,
          });
        }
        return;
      }

      if (def.refluxBonusHealPerHit) {
        const totalHeal = (def.heal ?? 6) + turnDamageInstances * def.refluxBonusHealPerHit;
        healPlayer(totalHeal, '圣血回流', events, def.defId);
        return;
      }

      if (def.prematureLiberation) {
        if (!sacredRelic.crafted) {
          craftSacredRelicNow(events);
        } else {
          sacredRelic.damageMultiplier *= 2;
          const nextStats = computeSacredRelicStats(sacredRelic);
          events.push({
            kind: 'relic_forge',
            actor: 'player',
            label: `提前解放！血铸圣器本场伤害翻倍 (现 ${nextStats.damage}伤)`,
            actionId: def.defId,
            heavy: true,
            hitstop: true,
          });
        }
        return;
      }

      if (def.codexDoubleRelicCast) {
        if (sacredRelic.crafted) {
          retrieveSacredRelicThisTurn = true;
          sacredRelic.doubleNextCastThisTurn = true;
          events.push({
            kind: 'relic_forge',
            actor: 'player',
            label: '血铸圣典 · 检索圣器且下次打出触发两次!',
            actionId: def.defId,
            heavy: true,
          });
        } else {
          injectRandomSacredComponents(def.injectRandomComponents ?? 2, events);
        }
        return;
      }

      if (def.retrieveSacredRelicIfCrafted) {
        if (sacredRelic.crafted) {
          retrieveSacredRelicThisTurn = true;
          events.push({
            kind: 'relic_forge',
            actor: 'player',
            label: '速铸祷言 · 检索血铸圣器上手',
            actionId: def.defId,
          });
        } else {
          injectRandomSacredComponents(def.injectRandomComponents ?? 1, events);
        }
        return;
      }

      if (def.placesCross) {
        if (def.placesCross === 'giant') {
          if (slot.part !== 2 && slot.totalBeats !== 1) return;
          const legal = getLegalCrossTiles(
            player.pos,
            player.facing,
            'ahead_empty',
            def.crossMinDist ?? 1,
            def.crossMaxDist ?? 3,
            bounds,
            null
          );
          const desired = clampTile(slot.targetTile ?? clampTile(player.pos + player.facing, bounds), bounds);
          const targetTile = legal.includes(desired)
            ? desired
            : legal.reduce(
                (best, t) => (Math.abs(t - desired) < Math.abs(best - desired) ? t : best),
                legal[0] ?? clampTile(player.pos + player.facing, bounds)
              );
          const saintessNow = isSaintessActive();
          const slamDmg =
            (def.damage ?? 16) +
            undyingDamageBonus +
            (saintessNow ? SAINTESS_TRANSFORM_DAMAGE_BONUS : 0);
          const slamPoise =
            (def.poiseDamage ?? 3) + (saintessNow ? SAINTESS_TRANSFORM_POISE_BONUS : 0);
          events.push({
            kind: 'attack',
            actor: 'player',
            target: 'boss',
            label: '巨型圣墓碑砸落!',
            tiles: [targetTile],
            actionId: def.defId,
            heavy: true,
          });
          let plantTile = targetTile;
          if (boss.hp > 0 && boss.pos === targetTile) {
            const sRes = applyDamageToActor('boss', slamDmg, false);
            const sBlockedAll = sRes.blocked > 0 && sRes.hpLost === 0;
            events.push({
              kind: 'hit',
              actor: 'player',
              target: 'boss',
              label: `圣墓碑重砸 -${sRes.finalDamage} · ${slamPoise}韧`,
              amount: sRes.finalDamage,
              poiseAmount: sBlockedAll ? 0 : slamPoise,
              toTile: targetTile,
              actionId: def.defId,
              heavy: true,
              hitstop: true,
            });
            if (saintessNow && sRes.hpLost > 0 && player.hp > 0) {
              healPlayer(Math.ceil(sRes.hpLost * SAINTESS_LIFESTEAL_RATIO), '炽血吸血', events);
            }
            if (!sBlockedAll && boss.hp > 0) {
              if (applyPoiseDamage('boss', slamPoise, events)) {
                bossStaggeredByPlayerAttack = true;
              }
            }
            // Push enemy 1 tile away so the Giant Tombstone can stand on targetTile!
            if (boss.hp > 0) {
              const pushDir = computeFacing(player.pos, boss.pos, player.facing);
              const pushed = resolveKnockback(
                boss.pos,
                pushDir,
                1,
                player.pos,
                getMineTiles(),
                getEnemyBlockerTiles(),
                bounds,
                iceTiles
              );
              const oldB = boss.pos;
              boss.pos = pushed.endPos;
              if (boss.pos !== oldB) {
                events.push({
                  kind: 'move',
                  actor: 'boss',
                  label: '圣墓碑逼退',
                  fromTile: oldB,
                  toTile: boss.pos,
                  actionId: 'knockback',
                });
              }
              if (pushed.wallSlammed && boss.hp > 0) {
                if (applyBossWallSlam(events, spawnedEchoes)) {
                  bossStaggeredByPlayerAttack = true;
                }
              }
              if (boss.pos === plantTile) {
                const altTile = clampTile(targetTile - pushDir, bounds);
                if (altTile !== boss.pos) plantTile = altTile;
              }
            }
            if (boss.hp <= 0 && !promoteCompanionIfAlphaDied(events)) battleOver = true;
          }
          placeCrossOnBoard('giant', plantTile, events);
          return;
        }

        // Standard 1-beat Crosses (`iron`, `mercy`, `judgment`)
        const mode = def.crossPlaceMode ?? 'self_or_adjacent';
        const legal = getLegalCrossTiles(
          player.pos,
          player.facing,
          mode,
          def.crossMinDist ?? 1,
          def.crossMaxDist ?? 4,
          bounds,
          boss.pos
        );
        const desired = clampTile(slot.targetTile ?? player.pos, bounds);
        const targetTile = legal.includes(desired)
          ? desired
          : legal.reduce(
              (best, t) => (Math.abs(t - desired) < Math.abs(best - desired) ? t : best),
              legal[0] ?? player.pos
            );
        placeCrossOnBoard(def.placesCross, targetTile, events);
        if (def.shield) {
          grantPlayerShield(def.shield, `铁十字护盾 +${def.shield}`, events, undefined, def.defId);
        }
        return;
      }

      if (def.divineRetribution) {
        const rangeTiles = getRangeTiles(
          player.pos,
          player.facing,
          1,
          5 + (isSaintessActive() ? SAINTESS_TRANSFORM_RANGE_BONUS : 0),
          bounds
        );
        const desired = clampTile(slot.targetTile ?? boss.pos, bounds);
        const targetCross =
          crosses.find((c) => c.tile === desired) ??
          crosses.find((c) => rangeTiles.includes(c.tile)) ??
          crosses[0] ??
          null;
        if (!targetCross) {
          events.push({
            kind: 'stance',
            actor: 'player',
            label: '场上无我方十字架 · 神降天罚落空',
            actionId: def.defId,
          });
          return;
        }
        const centerTile = targetCross.tile;
        const primaryTiles = [centerTile - 1, centerTile, centerTile + 1].filter(
          (t) => t >= bounds.minTile && t <= bounds.maxTile
        );
        const saintessNow = isSaintessActive();
        const primaryDmg =
          (def.damage ?? 8) +
          undyingDamageBonus +
          (saintessNow ? SAINTESS_TRANSFORM_DAMAGE_BONUS : 0);
        const primaryPoise =
          (def.poiseDamage ?? 1) + (saintessNow ? SAINTESS_TRANSFORM_POISE_BONUS : 0);

        events.push({
          kind: 'attack',
          actor: 'player',
          target: 'boss',
          label: `神降天罚 (${primaryTiles.join('/')}格)`,
          tiles: primaryTiles,
          element: 'thunder',
          actionId: def.defId,
          heavy: true,
        });
        if (boss.hp > 0 && primaryTiles.includes(boss.pos)) {
          const pRes = applyDamageToActor('boss', primaryDmg, false);
          const pBlockedAll = pRes.blocked > 0 && pRes.hpLost === 0;
          events.push({
            kind: 'hit',
            actor: 'player',
            target: 'boss',
            label: `天罚圣雷 -${pRes.finalDamage} · ${primaryPoise}韧`,
            amount: pRes.finalDamage,
            poiseAmount: pBlockedAll ? 0 : primaryPoise,
            toTile: boss.pos,
            element: 'thunder',
            actionId: def.defId,
            heavy: true,
          });
          if (saintessNow && pRes.hpLost > 0 && player.hp > 0) {
            healPlayer(Math.ceil(pRes.hpLost * SAINTESS_LIFESTEAL_RATIO), '炽血吸血', events);
          }
          if (!pBlockedAll && boss.hp > 0) {
            if (applyPoiseDamage('boss', primaryPoise, events)) {
              bossStaggeredByPlayerAttack = true;
            }
          }
        }
        // Bonus lightning bolt per friendly Cross on the board (6 dmg, 1 poise each!)
        const bonusDmgPerCross = slot.upgraded ? 8 : 6;
        for (const c of crosses) {
          if (boss.hp <= 0) break;
          const bRes = applyDamageToActor('boss', bonusDmgPerCross, false);
          const bBlockedAll = bRes.blocked > 0 && bRes.hpLost === 0;
          events.push({
            kind: 'hit',
            actor: 'player',
            target: 'boss',
            label: `十字圣雷追击(${c.tile}格) -${bRes.finalDamage} · 1韧`,
            amount: bRes.finalDamage,
            poiseAmount: bBlockedAll ? 0 : 1,
            toTile: boss.pos,
            tiles: [c.tile, boss.pos],
            element: 'thunder',
            actionId: def.defId,
          });
          if (saintessNow && bRes.hpLost > 0 && player.hp > 0) {
            healPlayer(Math.ceil(bRes.hpLost * SAINTESS_LIFESTEAL_RATIO), '炽血吸血', events);
          }
          if (!bBlockedAll && boss.hp > 0) {
            if (applyPoiseDamage('boss', 1, events)) {
              bossStaggeredByPlayerAttack = true;
            }
          }
        }
        if (boss.hp <= 0 && !promoteCompanionIfAlphaDied(events)) battleOver = true;
        return;
      }

      if (def.carryCrossExecution) {
        if (slot.part !== 2 && slot.totalBeats !== 1) return;
        const bonusFromCross = carriedCrossHp;
        carriedCrossHp = 0;
        carriedCrossKind = null;
        executePlayerStrike({
          def,
          slot,
          isSword: true,
          isMagic: false,
          baseDamage: (def.damage ?? 14) + bonusFromCross,
          basePoise: def.poiseDamage ?? 3,
          minRange: def.minRange ?? 1,
          maxRange: def.maxRange ?? 3,
          consumeEnchantsOnSword: true,
          effectivePrevSword: prevWasSword,
          effectivePrevMagic: prevWasMagic,
          allowAfterimage: true,
        });
        return;
      }

      if (def.isSacredRelicCard) {
        const casts = sacredRelic.doubleNextCastThisTurn ? 2 : 1;
        if (casts === 2) {
          sacredRelic.doubleNextCastThisTurn = false;
          sacredRelicCastAfterCodexThisTurn = true;
        }
        for (let castIdx = 0; castIdx < casts; castIdx++) {
          if (battleOver) break;
          if (castIdx === 1) {
            events.push({
              kind: 'relic_forge',
              actor: 'player',
              label: '血铸圣典共鸣 · 血铸圣器二次解放!',
              actionId: def.defId,
              heavy: true,
            });
          }
          const sr = computeSacredRelicStats(sacredRelic, slot.upgraded);
          executePlayerStrike({
            def,
            slot,
            isSword: false,
            isMagic: false,
            baseDamage: sr.damage,
            basePoise: sr.poiseDamage,
            minRange: sr.minRange,
            maxRange: sr.maxRange,
            consumeEnchantsOnSword: false,
            effectivePrevSword: prevWasSword,
            effectivePrevMagic: prevWasMagic,
            allowAfterimage: castIdx === 0,
            ignoreShieldOverride: sr.ignoreShield,
            knockbackOverride: sr.knockback,
          });
          if (sr.healOnCast > 0 && player.hp > 0) {
            healPlayer(sr.healOnCast, '圣杯组件回血', events, def.defId);
          }
          if (sr.bonusDrawNextTurn > 0) {
            player.bonusDrawNextTurn += sr.bonusDrawNextTurn;
            events.push({
              kind: 'bonus_draw',
              actor: 'player',
              label: `圣钟抽牌 +${sr.bonusDrawNextTurn}`,
              actionId: def.defId,
            });
          }
          if (sr.painGainOnCast > 0 && player.hp > 0) {
            gainPain(sr.painGainOnCast, events);
          }
        }
        return;
      }

      // 3A-v. Standard / Advanced / Event Attack Cards (including Blood Nun attacks, multi-hit flagellation, mold strikes, forged blades)
      const isPlayerAttack =
        def.allBoardAttack ||
        (def.remoteStrike && slot.part === 2) ||
        (!def.remoteStrike && def.damage !== undefined && (def.beats === 1 || slot.part === 2));

      if (isPlayerAttack) {
        const hitCount = def.multiHitCount ?? 1;
        for (let hitIdx = 0; hitIdx < hitCount; hitIdx++) {
          if (battleOver || player.hp <= 0) break;
          if (def.selfDamage && !def.selfDamageOnBeat1 && def.category !== 'action') {
            applyPlayerSelfDamage(def.selfDamage, def.name, events, def.defId);
            if (isSaintessActive() && currentBeatIsPlayerAttack) {
              playerSuperArmor = true;
            }
          }
          if (battleOver || player.hp <= 0) break;
          executePlayerStrike({
            def,
            slot,
            isSword: Boolean(def.forgedSpellblade) || def.category === 'sword',
            isMagic: Boolean(def.forgedSpellblade) || def.category === 'magic',
            baseDamage: def.damage ?? 0,
            basePoise: def.poiseDamage ?? 0,
            minRange: def.minRange,
            maxRange: def.maxRange,
            remoteStrike: def.remoteStrike,
            allBoardAttack: def.allBoardAttack,
            consumeEnchantsOnSword: true,
            effectivePrevSword: prevWasSword,
            effectivePrevMagic: prevWasMagic,
            allowAfterimage: hitIdx === 0,
          });
        }
        if (!battleOver && def.injectComponent) {
          injectSacredComponent(def.injectComponent, events);
        }
        return;
      }

      // 3A-vi. Non-attack Blood Nun utility cards (chant_of_agony, sanguine_prayer, chalice_mold, thorn_crown_mold)
      if (def.selfDamage && !def.selfDamageOnBeat1 && def.category !== 'action') {
        applyPlayerSelfDamage(def.selfDamage, def.name, events, def.defId);
      }
      if (!battleOver && def.heal && player.hp > 0) {
        healPlayer(def.heal, def.name, events, def.defId);
      }
      if (!battleOver && def.injectComponent) {
        injectSacredComponent(def.injectComponent, events);
      }
    };

    if (!battleOver && activePlayerSlot?.kind === 'card' && activePlayerSlot.defId) {
      const def = getEffectiveDefForSlot(activePlayerSlot, sacredRelic);
      resolvePlayerCardPriority3(def, activePlayerSlot);
      // Broken Pendulum: Beat 4 matches Beat 1 -> trigger Beat 4 card effect a second time!
      if (pendulumDoubled && !battleOver && def.category !== 'stance' && def.category !== 'action') {
        events.push({ kind: 'stance', actor: 'player', label: '钟摆共鸣 · 二次触发' });
        resolvePlayerCardPriority3(def, activePlayerSlot);
      }
    }

    if (activeBeatBossStaggeredRef.value) {
      bossStaggeredByPlayerAttack = true;
    }

    // Re-enforce Duelist's Chain after player attacks/knockbacks/backsteps
    if (!battleOver && relicMods.duelistChainMaxDistance !== null) {
      enforceDuelistChain(events, false, spawnedEchoes);
    }

    if (boss.hp <= 0) {
      if (!promoteCompanionIfAlphaDied(events)) {
        battleOver = true;
      }
    }

    // 3B-0. Non-attack Enemy Hazard Spawners (e.g., arrow_rain_mark, bone_cage_chant, valkyrie_sky_ascend, valhalla_sky_call)
    if (
      !battleOver &&
      activeBossAction &&
      !bossStaggeredByPlayerAttack &&
      !boss.staggeredThisTurn
    ) {
      if (activeBossAction.marksSkyVolley) {
        const markTiles = [player.pos - 1, player.pos, player.pos + 1]
          .filter((t) => t >= bounds.minTile && t <= bounds.maxTile);
        for (const t of markTiles) {
          addEnemyHazard('arrow_mark', t, 0, activeBossAction.damage ?? 13, 2, 1, '箭雨落点');
          newlyPlacedEnemyHazardIds.add(enemyHazards[enemyHazards.length - 1].id);
        }
        events.push({
          kind: 'trap_place',
          actor: 'boss',
          label: `仰射标定 ${markTiles.join('/')} 格!`,
          tiles: markTiles,
          actionId: activeBossAction.id,
        });
      } else if (
        activeBossAction.placesEnemyHazard &&
        !activeBossAction.isAttack &&
        activeBossAction.hazardMode !== 'self_origin'
      ) {
        const kind = activeBossAction.placesEnemyHazard;
        if (activeBossAction.hazardMode === 'player_tile') {
          const dmg = kind === 'bone_cage' ? 14 : 0;
          const targetHazardTile =
            kind === 'golden_feather' && Math.abs(player.pos - boss.pos) > 3
              ? clampTile(boss.pos + computeFacing(boss.pos, player.pos, boss.facing) * 3, bounds)
              : player.pos;
          addEnemyHazard(
            kind,
            targetHazardTile,
            0,
            dmg,
            2,
            2,
            kind === 'bone_cage' ? '白骨牢笼' : '金羽地标'
          );
          newlyPlacedEnemyHazardIds.add(enemyHazards[enemyHazards.length - 1].id);
          events.push({
            kind: 'trap_place',
            actor: 'boss',
            label:
              kind === 'bone_cage'
                ? `第 ${targetHazardTile} 格唤起白骨牢笼!`
                : `第 ${targetHazardTile} 格落下金羽地标!`,
            toTile: targetHazardTile,
            tiles: [targetHazardTile],
            actionId: activeBossAction.id,
          });
        } else if (activeBossAction.hazardMode === 'valhalla_pair') {
          const tileA = clampTile(player.pos, bounds);
          const midRaw = Math.round((player.pos + boss.pos) / 2);
          const midCandidate = clampTile(
            midRaw === tileA
              ? boss.pos + (boss.pos > player.pos ? -1 : 1)
              : midRaw,
            bounds
          );
          const candidates = [tileA, midCandidate];
          // Phase 2 summons a 3rd collapsing pillar on the flank away from the boss!
          if (boss.phase === 2) {
            const awayDir = player.pos < boss.pos ? -1 : 1;
            const flankA = clampTile(player.pos + awayDir, bounds);
            const flankB = clampTile(player.pos - awayDir, bounds);
            const thirdTile = !candidates.includes(flankA)
              ? flankA
              : !candidates.includes(flankB)
                ? flankB
                : clampTile(boss.pos + awayDir, bounds);
            candidates.push(thirdTile);
          }
          const pillarTiles = Array.from(new Set(candidates)).sort((a, b) => a - b);
          for (const t of pillarTiles) {
            addEnemyHazard('valhalla_pillar', t, 2, 14, 2, undefined, '崩塌石柱');
            newlyPlacedEnemyHazardIds.add(enemyHazards[enemyHazards.length - 1].id);
          }
          events.push({
            kind: 'trap_place',
            actor: 'boss',
            label: `英灵石柱标定 ${pillarTiles.join('/')} 格 (2拍坠落)!`,
            tiles: pillarTiles,
            actionId: activeBossAction.id,
            heavy: true,
          });
        }
      }
    }

    // 3B. Boss / Enemy Attack (also cancelled if Boss was staggered earlier in this beat!)
    if (
      !battleOver &&
      activeBossAction &&
      activeBossAction.isAttack &&
      !bossStaggeredByPlayerAttack &&
      !boss.staggeredThisTurn
    ) {
      let bossTiles: number[] = [];
      if (activeBossAction.executesSkyVolley) {
        const marks = enemyHazards.filter((h) => h.kind === 'arrow_mark');
        enemyHazards = enemyHazards.filter((h) => h.kind !== 'arrow_mark');
        bossTiles = Array.from(new Set(marks.map((m) => m.tile))).sort((a, b) => a - b);
        if (bossTiles.length === 0) {
          bossTiles = [player.pos - 1, player.pos, player.pos + 1].filter(
            (t) => t >= bounds.minTile && t <= bounds.maxTile
          );
        }
      } else if (activeBossAction.detonatesHazards) {
        const targetKind = activeBossAction.detonatesHazards;
        const matched = enemyHazards.filter((h) => h.kind === targetKind);
        enemyHazards = enemyHazards.filter((h) => h.kind !== targetKind);
        const tileSet = new Set<number>();
        if (targetKind === 'golden_feather') {
          // Feather Recall: slices EVERY tile from each feather back to boss.pos!
          for (const f of matched) {
            const step = f.tile < boss.pos ? 1 : -1;
            for (let t = f.tile; t !== boss.pos; t += step) {
              tileSet.add(t);
            }
          }
          if (tileSet.size === 0) {
            // Fallback narrow sweep 1..3 if no feathers planted
            for (const t of getRangeTiles(boss.pos, boss.facing, 1, 3, bounds)) tileSet.add(t);
          }
        } else {
          // Acid puddle catalytic detonate / Bone cage snap: blasts hazard tile + adjacent tiles!
          for (const h of matched) {
            for (const t of getFrostSigilBlastTiles(h.tile, bounds)) tileSet.add(t);
          }
          if (tileSet.size === 0) {
            for (const t of getRangeTiles(boss.pos, boss.facing, 1, 2, bounds)) tileSet.add(t);
          }
        }
        bossTiles = Array.from(tileSet).sort((a, b) => a - b);
      } else if (activeBossAction.isWhirlwind) {
        bossTiles = getWhirlwindTiles(
          boss.pos,
          activeBossAction.minRange ?? 1,
          activeBossAction.maxRange ?? 2,
          bounds
        );
      } else if (activeBossAction.chargeRushDistance) {
        bossTiles = moved.bossChargeCrushedTiles;
      } else if (activeBossAction.minRange !== undefined && activeBossAction.maxRange !== undefined) {
        bossTiles = getRangeTiles(
          boss.pos,
          boss.facing,
          activeBossAction.minRange,
          activeBossAction.maxRange,
          bounds
        );
      }

      const isPincerActive = Boolean(
        companion &&
          companion.alive &&
          activeBossAction.companionAction === 'pincer_bite' &&
          (boss.pos - player.pos) * (companion.pos - player.pos) < 0
      );

      const rawBossDmg =
        (activeBossAction.damage ?? 0) +
        (boss.isBoss && boss.phase === 2 ? BOSS_PHASE2_DAMAGE_BONUS : 0) +
        (boss.bloodRage ? 3 : 0) +
        (boss.loneWolfEnraged ? 3 : 0) +
        (isPincerActive ? 3 : 0) +
        (activeBossAction.bonusDamageIfPlayerUnshielded && player.shield === 0
          ? activeBossAction.bonusDamageIfPlayerUnshielded
          : 0);
      const bossPoiseDmg = activeBossAction.poiseDamage ?? 0;

      events.push({
        kind: 'attack',
        actor: 'boss',
        target: 'player',
        label: isPincerActive ? `${activeBossAction.shortName} · 双狼合围` : activeBossAction.shortName,
        tiles: bossTiles,
        actionId: activeBossAction.id,
        heavy: rawBossDmg >= 14,
      });

      // Spawn post-attack hazards (acid puddles, golden feathers, void rifts, Valhalla Echo!)
      if (activeBossAction.placesEnemyHazard && activeBossAction.hazardMode !== 'self_origin') {
        const kind = activeBossAction.placesEnemyHazard;
        if (activeBossAction.hazardMode === 'player_tile') {
          addEnemyHazard(kind, player.pos, 0, kind === 'acid_puddle' ? 4 : 0, 0, 2, '霜酸毒池');
          newlyPlacedEnemyHazardIds.add(enemyHazards[enemyHazards.length - 1].id);
        } else if (activeBossAction.hazardMode === 'player_flanks') {
          const flankTiles = [player.pos - 1, player.pos + 1].filter(
            (t) => t >= bounds.minTile && t <= bounds.maxTile
          );
          for (const t of flankTiles) {
            addEnemyHazard(kind, t, 0, 4, 0, 2, '霜酸毒池');
            newlyPlacedEnemyHazardIds.add(enemyHazards[enemyHazards.length - 1].id);
          }
        } else if (activeBossAction.hazardMode === 'self_tile') {
          addEnemyHazard(kind, boss.pos, 0, 0, 0, 3, '金羽地标');
          newlyPlacedEnemyHazardIds.add(enemyHazards[enemyHazards.length - 1].id);
        } else if (activeBossAction.hazardMode === 'void_pair') {
          const towardPlayer: Direction = boss.pos < player.pos ? 1 : -1;
          const t1 = clampTile(player.pos, bounds);
          let t2 = clampTile(boss.pos + towardPlayer, bounds);
          if (t2 === t1 || t2 === boss.pos) {
            t2 = clampTile(boss.pos - towardPlayer, bounds);
          }
          const riftTiles = Array.from(new Set([t1, t2])).filter((t) => t !== boss.pos);
          for (const t of riftTiles) {
            addEnemyHazard('void_rift', t, 0, 6, 1, 2, '深渊裂隙');
            newlyPlacedEnemyHazardIds.add(enemyHazards[enemyHazards.length - 1].id);
          }
          if (riftTiles.length > 0) {
            events.push({
              kind: 'trap_place',
              actor: 'boss',
              label: `撕开深渊裂隙 (${riftTiles.join('/')}格)`,
              toTile: riftTiles[0],
              tiles: riftTiles,
              actionId: 'void_rift_tear',
            });
          }
        }
      }
      if (activeBossAction.spawnsEchoSlash && bossTiles.length > 0) {
        const echoDmg = boss.isBoss && boss.phase === 2 ? 14 : 12;
        for (const t of bossTiles) {
          addEnemyHazard('valhalla_echo', t, 1, echoDmg, 1, undefined, '英灵残影', boss.facing);
          newlyPlacedEnemyHazardIds.add(enemyHazards[enemyHazards.length - 1].id);
        }
        events.push({
          kind: 'trap_place',
          actor: 'boss',
          label: `英灵残影滞留 ${bossTiles.join('/')} 格 · 下拍复斩!`,
          toTile: bossTiles[0],
          tiles: bossTiles,
          actionId: 'valhalla_echo_slash',
        });
      }

      // Friendly Crosses caught inside enemy attack tiles take full attack damage!
      if (rawBossDmg > 0 && crosses.length > 0) {
        for (const cross of [...crosses]) {
          if (bossTiles.includes(cross.tile)) {
            damageCross(cross, rawBossDmg, true, events);
          }
        }
      }

      const hitsPlayer = bossTiles.includes(player.pos);
      if (hitsPlayer) {
        if (playerAllDamageImmune) {
          events.push({
            kind: 'dodge',
            actor: 'player',
            label: '雪人铁盔免疫',
            actionId: activePlayerSlot?.defId ?? 'snowman_helmet',
          });
          if (playerDazeAttackerNextBeat) {
            bossNextBeatCancelled = true;
            events.push({
              kind: 'stance',
              actor: 'player',
              target: 'boss',
              label: '熟悉铁盔震慑 · 敌人下拍取消',
              actionId: 'snowman_helmet',
              heavy: true,
            });
          }
        } else if (playerIFrames) {
          events.push({
            kind: 'dodge',
            actor: 'player',
            label: '无敌闪避',
            actionId: activePlayerSlot?.defId ?? 'roll',
          });
        } else if (playerParryWindow && activeBossAction.isMelee) {
          stats.parries += 1;
          const parryDef = playerParryCardDef as CardDefinition | null;
          const isDesperateActive =
            parryDef?.desperateParryThreshold !== undefined &&
            player.hp <= player.maxHp * parryDef.desperateParryThreshold;
          const baseParryPoise = parryDef?.parryPoiseDamage ?? PARRY_POISE_DAMAGE;
          const totalParryPoise =
            baseParryPoise +
            (isDesperateActive ? (parryDef?.desperateParryBonusPoise ?? 2) : 0);

          events.push({
            kind: 'parry',
            actor: 'player',
            target: 'boss',
            label: isDesperateActive
              ? `绝境弹反！-${totalParryPoise} 韧`
              : `完美弹反！-${totalParryPoise} 韧`,
            poiseAmount: totalParryPoise,
            heavy: true,
            hitstop: true,
          });
          applyPoiseDamage('boss', totalParryPoise, events);

          // Bloodblade Parry (`血刃弹反`): heal 5 HP on successful parry!
          if (parryDef?.parryHealAmount && player.hp > 0) {
            healPlayer(parryDef.parryHealAmount, '血刃弹反圣愈', events, parryDef.defId);
          }

          // Desperate Parry low-HP counter slash (12 / 16 dmg)!
          if (isDesperateActive && boss.hp > 0) {
            const counterDmg = parryDef?.desperateParryCounterDamage ?? 12;
            const cRes = applyDamageToActor('boss', counterDmg, false);
            events.push({
              kind: 'counter_blast',
              actor: 'player',
              target: 'boss',
              label: `绝境反斩 -${cRes.finalDamage}`,
              amount: cRes.finalDamage,
              actionId: 'desperate_parry',
              heavy: true,
              hitstop: true,
            });
            applyLifestealIfActive(cRes.hpLost, events);
          }

          // Relic: Recoil Gauntlets — reflect 50% (ceil) of enemy's raw attack damage!
          if (relicMods.parryReflectRatio > 0 && rawBossDmg > 0 && boss.hp > 0) {
            const reflected = Math.ceil(rawBossDmg * relicMods.parryReflectRatio);
            const rRes = applyDamageToActor('boss', reflected, false);
            events.push({
              kind: 'counter_blast',
              actor: 'player',
              target: 'boss',
              label: `反噬护手反弹 -${rRes.finalDamage}`,
              amount: rRes.finalDamage,
              heavy: true,
            });
            applyLifestealIfActive(rRes.hpLost, events);
          }

          // Relic: Oathkeeper's Buckler — first parry per battle heals 5 HP & +1 draw next turn!
          if (!firstParryTriggeredThisBattle) {
            firstParryTriggeredThisBattle = true;
            if (relicMods.firstParryHeal > 0 && !abyssalSeverActiveThisTurn) {
              const healed = Math.min(relicMods.firstParryHeal, player.maxHp - player.hp);
              player.hp += healed;
              events.push({
                kind: 'heal',
                actor: 'player',
                target: 'player',
                label: `守誓圆盾 +${healed} HP`,
                amount: healed,
              });
            }
            if (relicMods.firstParryDraw > 0) {
              player.bonusDrawNextTurn += relicMods.firstParryDraw;
              events.push({
                kind: 'bonus_draw',
                actor: 'player',
                label: `守誓圆盾抽牌 +${relicMods.firstParryDraw}`,
              });
            }
          }
          // Executioner Guillotine / Champion Judgment Parry Shatter: instant stagger + heavy counter damage!
          if (activeBossAction.parryShatterBonusDamage && boss.hp > 0) {
            const shatterDmg = activeBossAction.parryShatterBonusDamage;
            const sRes = applyDamageToActor('boss', shatterDmg, true);
            const shatterTitle =
              activeBossAction.id === 'valhalla_judgment_cleave' ? '弹反断空' : '弹反碎链';
            events.push({
              kind: 'counter_blast',
              actor: 'player',
              target: 'boss',
              label: `${shatterTitle}！直接破防 · 反伤 -${sRes.finalDamage}`,
              amount: sRes.finalDamage,
              actionId: 'parry_stance',
              heavy: true,
              hitstop: true,
            });
            applyLifestealIfActive(sRes.hpLost, events);
            if (boss.hp > 0 && !boss.staggeredThisTurn) {
              applyPoiseDamage('boss', boss.poise, events);
            }
          }

          if (boss.hp <= 0 && !promoteCompanionIfAlphaDied(events)) battleOver = true;
        } else {
          const res = applyDamageToActor('player', rawBossDmg, false);
          const playerShieldBlockedAll = res.blocked > 0 && res.hpLost === 0;
          events.push({
            kind: 'hit',
            actor: 'boss',
            target: 'player',
            label: res.blocked > 0 ? `-${res.hpLost} (盾挡${res.blocked})` : `-${res.hpLost}`,
            amount: res.hpLost,
            poiseAmount: playerShieldBlockedAll || playerSuperArmor ? 0 : bossPoiseDmg,
            actionId: activeBossAction.id,
            heavy: rawBossDmg >= 14,
            hitstop: rawBossDmg >= 14,
          });

          // Martyr Brace (`殉道迎击`): grants +6 Pain whenever struck this beat (even if shield blocked all dmg!)
          if (martyrBracePainBonusThisBeat > 0 && player.hp > 0) {
            gainPain(martyrBracePainBonusThisBeat, events);
          }

          // Thorn Crown Mold (`荆棘冠铸胚`): reflects 6 melee damage back to attacker!
          if (meleeReflectDamageThisBeat > 0 && activeBossAction.isMelee && boss.hp > 0) {
            const refRes = applyDamageToActor('boss', meleeReflectDamageThisBeat, false);
            events.push({
              kind: 'counter_blast',
              actor: 'player',
              target: 'boss',
              label: `荆棘反伤 -${refRes.finalDamage}`,
              amount: refRes.finalDamage,
              actionId: 'thorn_crown_mold',
            });
            if (boss.hp <= 0 && !promoteCompanionIfAlphaDied(events)) battleOver = true;
          }

          if (bossPoiseDmg > 0) {
            if (playerShieldBlockedAll) {
              events.push({
                kind: 'stance',
                actor: 'player',
                label: '护盾免削韧',
              });
            } else {
              applyPoiseDamage('player', bossPoiseDmg, events, playerSuperArmor);
            }
          }

          // Stonewall Counter (`岩壁反震`: if hit by melee attack, knock enemy back 2 tiles & deal 6/9 counter dmg!)
          if (playerStonewallCounter && activeBossAction.isMelee && boss.hp > 0) {
            const counterBase = activePlayerSlot?.upgraded ? 9 : 6;
            const counterRes = applyDamageToActor('boss', counterBase, false);
            events.push({
              kind: 'counter_blast',
              actor: 'player',
              target: 'boss',
              label: `岩壁反震 -${counterRes.finalDamage}`,
              amount: counterRes.finalDamage,
              element: 'earth',
              actionId: 'stonewall_counter',
              heavy: true,
              hitstop: true,
            });
            applyLifestealIfActive(counterRes.hpLost, events);
            if (boss.hp > 0) {
              const kbDir = computeFacing(player.pos, boss.pos, player.facing);
              const kbDist = applyWindToKnockbackDistance(2, kbDir, activeWind);
              if (kbDist > 0) {
                const kb = resolveKnockback(
                  boss.pos,
                  kbDir,
                  kbDist,
                  player.pos,
                  getMineTiles(),
                  getBulwarkTiles(),
                  bounds,
                  iceTiles
                );
                const oldB = boss.pos;
                boss.pos = kb.endPos;
                if (boss.pos !== oldB) {
                  events.push({
                    kind: 'move',
                    actor: 'boss',
                    label: kb.slidOnIce ? '反震击退 · 冰面滑行' : '反震击退',
                    fromTile: oldB,
                    toTile: boss.pos,
                    actionId: 'knockback',
                  });
                }
                if (kb.hitBulwarkTile !== null) shatterBulwarkAt(kb.hitBulwarkTile, events);
                if (kb.triggeredStopTile !== null) {
                  detonateEmberMineAt(kb.triggeredStopTile, events, spawnedEchoes);
                }
                if (kb.wallSlammed && boss.hp > 0) {
                  applyBossWallSlam(events, spawnedEchoes);
                }
                checkBossHitVoidRift(events, undefined, oldB);
              }
            }
          }

          // Enemy Chain Hook Pull (`霜链钩索拖曳`): pulls player toward enemy!
          if (activeBossAction.pullPlayer && activeBossAction.pullPlayer > 0 && player.hp > 0) {
            if (playerKnockbackImmune || playerSuperArmor) {
              events.push({ kind: 'stance', actor: 'player', label: '免拖拽' });
            } else {
              const pullDir = computeFacing(player.pos, boss.pos, boss.facing === 1 ? -1 : 1);
              const pullDist = applyWindToKnockbackDistance(
                activeBossAction.pullPlayer,
                pullDir,
                activeWind
              );
              if (pullDist > 0) {
                const pulled = resolveKnockback(
                  player.pos,
                  pullDir,
                  pullDist,
                  boss.pos,
                  undefined,
                  undefined,
                  bounds,
                  iceTiles
                );
                const oldP = player.pos;
                player.pos = pulled.endPos;
                if (player.pos !== oldP) {
                  events.push({
                    kind: 'pull',
                    actor: 'boss',
                    target: 'player',
                    label: pulled.slidOnIce ? '霜链钩索强拽 · 冰面滑行!' : '霜链钩索强拽!',
                    fromTile: oldP,
                    toTile: player.pos,
                    actionId: activeBossAction.id,
                    heavy: true,
                  });
                  checkPlayerSteppedFrostSnare(
                    events,
                    playerIFrames || playerAllDamageImmune,
                    playerSuperArmor
                  );
                }
              }
            }
          }

          if (activeBossAction.knockback && activeBossAction.knockback > 0 && player.hp > 0) {
            if (playerKnockbackImmune || playerSuperArmor) {
              events.push({ kind: 'stance', actor: 'player', label: '免击退' });
            } else {
              const kbDir = computeFacing(boss.pos, player.pos, boss.facing);
              const kbDist = applyWindToKnockbackDistance(
                activeBossAction.knockback,
                kbDir,
                activeWind
              );
              if (kbDist > 0) {
                const kb = resolveKnockback(
                  player.pos,
                  kbDir,
                  kbDist,
                  boss.pos,
                  undefined,
                  undefined,
                  bounds,
                  iceTiles
                );
                const oldP = player.pos;
                player.pos = kb.endPos;
                if (player.pos !== oldP) {
                  events.push({
                    kind: 'move',
                    actor: 'player',
                    label: kb.slidOnIce ? '击退 · 冰面滑行' : '击退',
                    fromTile: oldP,
                    toTile: player.pos,
                    actionId: 'knockback',
                  });
                  checkPlayerSteppedFrostSnare(
                    events,
                    playerIFrames || playerAllDamageImmune,
                    playerSuperArmor
                  );
                }
                if (kb.wallSlammed) {
                  stats.wallSlams += 1;
                  const wallRes = applyDamageToActor('player', WALL_SLAM_DAMAGE, false);
                  const wallBlockedAll = wallRes.blocked > 0 && wallRes.hpLost === 0;
                  const hitBrazier = isBrazierTile(terrain, player.pos);
                  const isCollapsedEdge =
                    bounds.minTile > ARENA_MIN_TILE || bounds.maxTile < ARENA_MAX_TILE;
                  if (hitBrazier && player.hp > 0) {
                    player.burn += BRAZIER_WALL_SLAM_BURN;
                  }
                  events.push({
                    kind: 'wall_slam',
                    actor: 'boss',
                    target: 'player',
                    label: hitBrazier
                      ? `火盆撞壁 -${wallRes.hpLost} · 燃烧+${BRAZIER_WALL_SLAM_BURN}`
                      : isCollapsedEdge
                        ? `雪崖撞壁 -${wallRes.hpLost}`
                        : `撞墙 -${wallRes.hpLost}`,
                    amount: wallRes.hpLost,
                    poiseAmount: wallBlockedAll || playerSuperArmor ? 0 : WALL_SLAM_POISE,
                    toTile: player.pos,
                    element: hitBrazier ? 'fire' : undefined,
                    heavy: true,
                    hitstop: true,
                  });
                  if (!wallBlockedAll) {
                    applyPoiseDamage('player', WALL_SLAM_POISE, events, playerSuperArmor);
                  }
                }
              }
            }
          }
        }
      } else {
        events.push({
          kind: 'miss',
          actor: 'boss',
          target: 'player',
          label: '落空',
          actionId: activeBossAction.id,
        });
      }

      // Abyss Rift Blast (`裂渊吞噬`): resonates & collapses ALL remaining Void Rifts cleanly!
      if (!battleOver && activeBossAction.id === 'abyss_rift_blast') {
        const armedRifts = enemyHazards.filter(
          (h) => h.kind === 'void_rift' && !newlyPlacedEnemyHazardIds.has(h.id)
        );
        if (armedRifts.length > 0) {
          const riftTileList = Array.from(new Set(armedRifts.map((r) => r.tile))).sort(
            (a, b) => a - b
          );
          enemyHazards = enemyHazards.filter(
            (h) => !(h.kind === 'void_rift' && !newlyPlacedEnemyHazardIds.has(h.id))
          );
          events.push({
            kind: 'trap_detonate',
            actor: 'boss',
            target: 'player',
            label: `裂隙共鸣坍缩 (${riftTileList.join('/')}格)!`,
            toTile: riftTileList[0],
            tiles: riftTileList,
            actionId: 'void_rift_tear',
            heavy: true,
          });
          // Only deal resonance blast damage if player wasn't already struck by the main 16-dmg beam
          if (!hitsPlayer && riftTileList.includes(player.pos) && player.hp > 0) {
            if (playerIFrames || playerAllDamageImmune) {
              events.push({
                kind: 'dodge',
                actor: 'player',
                label: '闪避裂隙坍缩',
                toTile: player.pos,
              });
            } else {
              const rRes = applyDamageToActor('player', 10, false);
              const blockedAll = rRes.blocked > 0 && rRes.hpLost === 0;
              events.push({
                kind: 'hit',
                actor: 'boss',
                target: 'player',
                label:
                  rRes.blocked > 0
                    ? `裂隙坍缩 -${rRes.hpLost} (盾挡${rRes.blocked})`
                    : `裂隙坍缩 -${rRes.hpLost}`,
                amount: rRes.hpLost,
                poiseAmount: blockedAll || playerSuperArmor ? 0 : 1,
                toTile: player.pos,
                actionId: 'void_rift_tear',
                heavy: true,
              });
              if (!blockedAll) {
                applyPoiseDamage('player', 1, events, playerSuperArmor);
              }
              if (player.hp <= 0) checkPlayerUndyingRevive(events);
            }
          }
        }
      }
    }

    // 3C. Dual-Wolf Pack: Companion Shadow Wolf Flank Bite!
    if (
      !battleOver &&
      companion &&
      companion.alive &&
      !bossCancelled &&
      !boss.staggeredThisTurn &&
      activeBossAction?.companionAction === 'pincer_bite' &&
      Math.abs(companion.pos - player.pos) === 1
    ) {
      events.push({
        kind: 'attack',
        actor: 'boss',
        target: 'player',
        label: '影狼侧翼扑咬',
        tiles: [player.pos],
        actionId: 'frost_fang',
      });
      if (playerAllDamageImmune || playerIFrames) {
        events.push({
          kind: 'dodge',
          actor: 'player',
          label: '闪过影狼扑咬',
        });
      } else if (playerParryWindow) {
        damageCompanion(8, events, 'parry_stance');
        events.push({
          kind: 'parry',
          actor: 'player',
          target: 'boss',
          label: '弹反影狼 -8!',
          amount: 8,
          heavy: true,
        });
      } else {
        const compRes = applyDamageToActor('player', 6, false);
        events.push({
          kind: 'hit',
          actor: 'boss',
          target: 'player',
          label:
            compRes.blocked > 0
              ? `影狼扑咬 -${compRes.hpLost} (盾挡${compRes.blocked})`
              : `影狼扑咬 -${compRes.hpLost}`,
          amount: compRes.hpLost,
          actionId: 'frost_fang',
        });
      }
    }

    player.facing = computeFacing(player.pos, boss.pos, player.facing);
    if (activeBossAction?.isWindup && !boss.staggeredThisTurn) {
      boss.facing = bossLockedFacing!;
    } else {
      bossLockedFacing = null;
      boss.facing = computeFacing(boss.pos, player.pos, boss.facing);
    }

    if (player.hp <= 0) {
      checkPlayerUndyingRevive(events);
    }
    if (player.hp <= 0 || boss.hp <= 0) {
      battleOver = true;
    }

    // =========================================================================
    // PRIORITY 4: End-of-Beat Effects (Ironwall Crush, Delayed Traps, Burn, Empty Poise, Hourglass)
    // =========================================================================
    if (!battleOver) {
      // 4-0. Ironwall Crush (`铁壁重压`): if player still has shield at beat end, slam 1..2 ahead for equal damage!
      if (playerIronwallCrush && player.shield > 0 && boss.hp > 0) {
        const slamTiles = getRangeTiles(player.pos, player.facing, 1, 2, bounds);
        const slamDmg = player.shield;
        events.push({
          kind: 'attack',
          actor: 'player',
          target: 'boss',
          label: '铁壁重压冲击',
          tiles: slamTiles,
          element: 'earth',
          actionId: 'ironwall_crush',
          heavy: slamDmg >= 10,
        });
        if (slamTiles.includes(boss.pos)) {
          const sRes = applyDamageToActor('boss', slamDmg, false);
          events.push({
            kind: 'hit',
            actor: 'player',
            target: 'boss',
            label: `铁壁重压 -${sRes.finalDamage}`,
            amount: sRes.finalDamage,
            element: 'earth',
            actionId: 'ironwall_crush',
            heavy: sRes.finalDamage >= 10,
            hitstop: sRes.finalDamage >= 10,
          });
          applyLifestealIfActive(sRes.hpLost, events);
          if (boss.hp <= 0) battleOver = true;
        }
      }

      // 4A. Tick all countdown traps (Frost Sigil, Sky Thunder Sigil, Gale Vortex Sigil, Origami Echoes)
      if (!battleOver) {
        const remainingTraps: GroundTrap[] = [];
        for (const trap of traps) {
          if (trap.countdown !== undefined && !newlyPlacedTrapIds.has(trap.id)) {
            const nextCountdown = trap.countdown - 1;
            if (nextCountdown <= 0) {
              detonateTrap(trap, events, spawnedEchoes);
            } else {
              remainingTraps.push({ ...trap, countdown: nextCountdown });
            }
          } else {
            remainingTraps.push(trap);
          }
        }
        traps = [...remainingTraps, ...spawnedEchoes];
      }

      // 4A-ii. Tick Enemy Hazards (Valhalla Echo 1-beat re-slash, Collapsing Valhalla Pillars, Acid Puddles & Single-Trigger Void Rifts!)
      if (!battleOver && enemyHazards.length > 0) {
        const nextEnemyHazards: EnemyHazard[] = [];
        const detonatingEchoes: EnemyHazard[] = [];

        for (const haz of enemyHazards) {
          if (haz.countdown > 0 && !newlyPlacedEnemyHazardIds.has(haz.id)) {
            const nextCd = haz.countdown - 1;
            if (nextCd <= 0) {
              if (haz.kind === 'valhalla_echo') {
                detonatingEchoes.push(haz);
              } else {
                // Detonate Collapsing Valhalla Pillar
                events.push({
                  kind: 'trap_detonate',
                  actor: 'boss',
                  target: 'player',
                  label: `英灵石柱崩落 (${haz.tile}格)!`,
                  toTile: haz.tile,
                  tiles: [haz.tile],
                  actionId: 'valhalla_sky_call',
                  heavy: true,
                });
                if (player.pos === haz.tile && player.hp > 0) {
                  if (playerIFrames || playerAllDamageImmune) {
                    events.push({
                      kind: 'dodge',
                      actor: 'player',
                      label: '闪避崩塌石柱',
                    });
                  } else {
                    const hRes = applyDamageToActor('player', haz.damage, false);
                    const blockedAll = hRes.blocked > 0 && hRes.hpLost === 0;
                    events.push({
                      kind: 'hit',
                      actor: 'boss',
                      target: 'player',
                      label: `石柱重砸 -${hRes.hpLost}`,
                      amount: hRes.hpLost,
                      poiseAmount: blockedAll || playerSuperArmor ? 0 : haz.poiseDamage ?? 1,
                      toTile: haz.tile,
                      heavy: true,
                      hitstop: true,
                    });
                    if (!blockedAll && (haz.poiseDamage ?? 1) > 0) {
                      applyPoiseDamage('player', haz.poiseDamage ?? 1, events, playerSuperArmor);
                    }
                  }
                }
                // Collapsing Valhalla Pillar ALSO crushes the Champion if knocked/pulled onto it!!
                if (haz.kind === 'valhalla_pillar' && boss.pos === haz.tile && boss.hp > 0) {
                  const crushDmg = haz.damage >= 14 ? 16 : haz.damage;
                  const crushPoise = haz.damage >= 14 ? 3 : (haz.poiseDamage ?? 2);
                  const cRes = applyDamageToActor('boss', crushDmg, true);
                  events.push({
                    kind: 'hit',
                    actor: 'player',
                    target: 'boss',
                    label: `英灵石柱反砸冠军 -${cRes.finalDamage} · -${crushPoise}韧!`,
                    amount: cRes.finalDamage,
                    poiseAmount: crushPoise,
                    toTile: haz.tile,
                    heavy: true,
                    hitstop: true,
                  });
                  if (boss.hp > 0) {
                    applyPoiseDamage('boss', crushPoise, events);
                  }
                }
              }
            } else {
              nextEnemyHazards.push({ ...haz, countdown: nextCd });
            }
          } else {
            // Persistent hazard end-of-beat tick (acid_puddle ticks; void_rift single-triggers & closes!)
            if (
              haz.countdown === 0 &&
              !newlyPlacedEnemyHazardIds.has(haz.id) &&
              player.pos === haz.tile &&
              player.hp > 0
            ) {
              if (haz.kind === 'acid_puddle') {
                if (!playerIFrames && !playerAllDamageImmune) {
                  const aRes = applyDamageToActor('player', haz.damage, false);
                  events.push({
                    kind: 'burn_tick',
                    actor: 'boss',
                    target: 'player',
                    label: `霜酸灼蚀 -${aRes.hpLost}`,
                    amount: aRes.hpLost,
                    toTile: haz.tile,
                  });
                }
                nextEnemyHazards.push(haz);
              } else if (haz.kind === 'void_rift') {
                // Single-trigger & consume! (Rolling/iFrames safely dissolves the rift)
                if (playerIFrames || playerAllDamageImmune) {
                  events.push({
                    kind: 'dodge',
                    actor: 'player',
                    label: '无敌消散深渊裂隙',
                    toTile: haz.tile,
                    tiles: [haz.tile],
                    actionId: 'void_rift_tear',
                  });
                } else {
                  const vRes = applyDamageToActor('player', haz.damage, false);
                  const blockedAll = vRes.blocked > 0 && vRes.hpLost === 0;
                  events.push({
                    kind: 'trap_detonate',
                    actor: 'boss',
                    target: 'player',
                    label:
                      vRes.blocked > 0
                        ? `裂隙坍缩 -${vRes.hpLost} (盾挡${vRes.blocked})`
                        : `裂隙坍缩 -${vRes.hpLost}`,
                    amount: vRes.hpLost,
                    poiseAmount: blockedAll || playerSuperArmor ? 0 : haz.poiseDamage ?? 1,
                    toTile: haz.tile,
                    tiles: [haz.tile],
                    actionId: 'void_rift_tear',
                  });
                  if (!blockedAll && (haz.poiseDamage ?? 1) > 0) {
                    applyPoiseDamage('player', haz.poiseDamage ?? 1, events, playerSuperArmor);
                  }
                }
                // Consumed — do NOT push back to nextEnemyHazards!
              } else {
                nextEnemyHazards.push(haz);
              }
            } else {
              nextEnemyHazards.push(haz);
            }
          }
        }

        // Resolve all simultaneous Valhalla Echo slashes as ONE cohesive crimson-gold sweep!
        if (detonatingEchoes.length > 0) {
          const echoTiles = Array.from(new Set(detonatingEchoes.map((e) => e.tile))).sort(
            (a, b) => a - b
          );
          const leadEcho = detonatingEchoes[0];
          events.push({
            kind: 'trap_detonate',
            actor: 'boss',
            target: 'player',
            label: `英灵残影复斩 (${echoTiles.join('/')}格)!`,
            toTile: echoTiles[Math.floor(echoTiles.length / 2)],
            tiles: echoTiles,
            actionId: 'valhalla_echo_slash',
            heavy: true,
          });
          if (echoTiles.includes(player.pos) && player.hp > 0) {
            if (playerIFrames || playerAllDamageImmune) {
              events.push({
                kind: 'dodge',
                actor: 'player',
                label: '闪避英灵残影',
                toTile: player.pos,
              });
            } else {
              const hRes = applyDamageToActor('player', leadEcho.damage, false);
              const blockedAll = hRes.blocked > 0 && hRes.hpLost === 0;
              events.push({
                kind: 'hit',
                actor: 'boss',
                target: 'player',
                label:
                  hRes.blocked > 0
                    ? `残影复斩 -${hRes.hpLost} (盾挡${hRes.blocked})`
                    : `残影复斩 -${hRes.hpLost}`,
                amount: hRes.hpLost,
                poiseAmount: blockedAll || playerSuperArmor ? 0 : leadEcho.poiseDamage ?? 1,
                toTile: player.pos,
                actionId: 'valhalla_echo_slash',
                heavy: true,
                hitstop: true,
              });
              if (!blockedAll && (leadEcho.poiseDamage ?? 1) > 0) {
                applyPoiseDamage('player', leadEcho.poiseDamage ?? 1, events, playerSuperArmor);
              }
            }
          }
        }

        enemyHazards = nextEnemyHazards;
        if (player.hp <= 0) checkPlayerUndyingRevive(events);
        if (boss.hp <= 0) promoteCompanionIfAlphaDied(events);
      }

      // 4-0b. Blood Oath Nun Beat-End Cross Auras (Iron Cross self-damage heal, Judgment Cross every-2-beats smite, Giant Tombstone beat-end smite)
      if (!battleOver && pendingIronCrossBeatEndHeal > 0 && player.hp > 0) {
        healPlayer(pendingIronCrossBeatEndHeal, '铁十字拍末圣愈', events, 'raise_iron_cross');
        pendingIronCrossBeatEndHeal = 0;
      }
      if (!battleOver && crosses.length > 0 && boss.hp > 0) {
        for (const cross of crosses) {
          if (boss.hp <= 0) break;
          if (cross.kind === 'judgment') {
            cross.beatCounter += 1;
            if (cross.beatCounter % 2 === 0 && Math.abs(boss.pos - cross.tile) <= 1) {
              const jRes = applyDamageToActor('boss', 5, false);
              const jBlockedAll = jRes.blocked > 0 && jRes.hpLost === 0;
              events.push({
                kind: 'cross_effect',
                actor: 'player',
                target: 'boss',
                label: `审判十字架圣罚 -${jRes.finalDamage} · 1韧`,
                amount: jRes.finalDamage,
                poiseAmount: jBlockedAll ? 0 : 1,
                toTile: boss.pos,
                tiles: [cross.tile, boss.pos],
                actionId: 'judgment_cross',
              });
              if (!jBlockedAll && boss.hp > 0) {
                applyPoiseDamage('boss', 1, events);
              }
            }
          } else if (cross.kind === 'giant') {
            if (Math.abs(boss.pos - cross.tile) <= 1) {
              const gRes = applyDamageToActor('boss', 6, false);
              events.push({
                kind: 'cross_effect',
                actor: 'player',
                target: 'boss',
                label: `巨型圣墓碑圣域 -${gRes.finalDamage}`,
                amount: gRes.finalDamage,
                toTile: boss.pos,
                tiles: [cross.tile, boss.pos],
                actionId: 'colossal_tombstone',
              });
            }
          }
        }
      }

      // 4B. Burn tick (with Eternal Ember +2 dmg on boss)
      if (!battleOver && boss.burn > 0 && boss.hp > 0) {
        const burnDmg = boss.burn + relicMods.burnTickExtraDamage;
        const res = applyDamageToActor('boss', burnDmg, true);
        boss.burn = Math.max(0, boss.burn - 1);
        events.push({
          kind: 'burn_tick',
          actor: 'player',
          target: 'boss',
          label: `燃烧 -${res.finalDamage}`,
          amount: res.finalDamage,
          element: 'fire',
        });
      }
      if (!battleOver && player.burn > 0 && boss.hp > 0 && player.hp > 0) {
        const burnDmg = player.burn;
        const res = applyDamageToActor('player', burnDmg, true);
        player.burn = Math.max(0, player.burn - 1);
        events.push({
          kind: 'burn_tick',
          actor: 'boss',
          target: 'player',
          label: `燃烧 -${res.hpLost}`,
          amount: res.hpLost,
          element: 'fire',
        });
        if (player.hp <= 0) checkPlayerUndyingRevive(events);
      }

      // 4C. Empty beat recovers 1 player poise
      if (!battleOver && !pSlot && !player.staggeredThisTurn && player.hp > 0 && player.poise < player.maxPoise) {
        player.poise = Math.min(player.maxPoise, player.poise + 1);
        events.push({
          kind: 'poise_recover',
          actor: 'player',
          label: '空拍调息 +1 韧',
          poiseAmount: 1,
        });
      }

      // 4D. Relic: Broken Valhalla Hourglass — any beat where player deals 0 damage deducts 1 HP!
      if (
        !battleOver &&
        relicMods.extraTimelineBeatSelfDamage > 0 &&
        !playerDealtDamageThisBeat &&
        boss.hp > 0 &&
        player.hp > 0
      ) {
        const loss = relicMods.extraTimelineBeatSelfDamage;
        if (isBloodNun) {
          applyPlayerSelfDamage(loss, '英灵沙漏反噬', events);
        } else {
          player.hp = Math.max(0, player.hp - loss);
          stats.damageTaken += loss;
          events.push({
            kind: 'curse_tick',
            actor: 'player',
            target: 'player',
            label: `英灵沙漏反噬 -${loss}`,
            amount: loss,
          });
          if (player.hp <= 0) checkPlayerUndyingRevive(events);
        }
      }

      if (boss.hp <= 0) {
        promoteCompanionIfAlphaDied(events);
      }
      if (player.hp <= 0 || boss.hp <= 0) {
        battleOver = true;
      }
    } else if (spawnedEchoes.length > 0) {
      traps = [...traps, ...spawnedEchoes];
    }

    if (phase2GatePendingNotice) {
      phase2GatePendingNotice = false;
      events.push({
        kind: 'stance',
        actor: 'boss',
        label: `神选护界！${BOSS_PHASE2_THRESHOLD}血锁血 · 英灵将觉醒!`,
        heavy: true,
        hitstop: true,
      });
    }

    beats.push({
      turn: state.turn,
      beatIndex: beat,
      playerAction: pSlot,
      bossAction: bAct,
      playerCancelled,
      bossCancelled,
      before,
      afterMove,
      after: {
        player: snapshotPlayer(player),
        boss: snapshotBoss(boss),
        traps: cloneTraps(traps),
        enemyHazards: cloneEnemyHazards(enemyHazards),
        companion: cloneCompanion(companion),
        crosses: cloneCrosses(crosses),
        sacredRelic: cloneSacredRelic(sacredRelic),
      },
      events,
    });

    obsidianDoubleNextBeat = obsidianDoubleEarnedThisBeat;
    passedThroughEnemyNextBeat = playerPassedThroughEnemy;

    if (!playerCancelled && !slotPreservesCombo(pSlot)) {
      prevWasSword = slotHasSwordTag(pSlot);
      prevWasMagic = slotHasMagicTag(pSlot);
    } else if (playerCancelled) {
      prevWasSword = false;
      prevWasMagic = false;
    }
  }

  // ===========================================================================
  // END OF TURN
  // ===========================================================================
  const endOfTurnEvents: CombatEvent[] = [];
  activeBeatEvents = endOfTurnEvents;
  let phaseChangedTo2 = false;
  let timedOut = false;

  // Blood Nun: Pain Transmutation (`痛觉转化`) — remaining shield at turn end converts directly into healing!
  if (!battleOver && painTransmutationActiveThisTurn && player.shield > 0 && player.hp > 0) {
    healPlayer(player.shield, '痛觉转化圣愈', endOfTurnEvents, 'pain_transmutation');
  }

  // Expire Crosses whose turnsRemaining hits 0 (giant tombstones have turnsRemaining === null and last all battle)
  crosses = crosses
    .map((c) =>
      c.turnsRemaining !== null ? { ...c, turnsRemaining: c.turnsRemaining - 1 } : c
    )
    .filter((c) => c.turnsRemaining === null || c.turnsRemaining > 0);

  // Decrement Sanguine Saintess duration at end of turn; when it ends, Pain resets to 0 and can be refilled!
  if (!battleOver && (player.transformedTurnsRemaining ?? 0) > 0) {
    player.transformedTurnsRemaining = (player.transformedTurnsRemaining ?? 0) - 1;
    if (player.transformedTurnsRemaining <= 0) {
      player.transformedTurnsRemaining = 0;
      player.pain = 0;
      endOfTurnEvents.push({
        kind: 'stance',
        actor: 'player',
        label: '炽血圣女形态结束 · 苦痛条归零',
      });
    }
  }

  // Expire Bulwark Stone Sigils after 2 turns
  traps = traps
    .map((t) =>
      t.kind === 'bulwark_stone_sigil' && t.turnsRemaining !== undefined
        ? { ...t, turnsRemaining: t.turnsRemaining - 1 }
        : t
    )
    .filter((t) => !(t.kind === 'bulwark_stone_sigil' && (t.turnsRemaining ?? 0) <= 0));

  // Expire persistent enemy hazards whose turnsRemaining hits 0 (and clear leftover arrow_marks/bone_cages)
  enemyHazards = enemyHazards
    .map((h) =>
      h.turnsRemaining !== undefined ? { ...h, turnsRemaining: h.turnsRemaining - 1 } : h
    )
    .filter((h) => {
      if (h.kind === 'arrow_mark' || h.kind === 'bone_cage') return false;
      if (h.turnsRemaining !== undefined && h.turnsRemaining <= 0) return false;
      return true;
    });

  if (!battleOver && boss.isBoss && boss.phase === 2 && boss.hp > 0) {
    boss.hp = Math.max(0, boss.hp - BOSS_PHASE2_CURSE_SELF_DMG);
    stats.damageDealt += BOSS_PHASE2_CURSE_SELF_DMG;
    endOfTurnEvents.push({
      kind: 'curse_tick',
      actor: 'boss',
      target: 'boss',
      label: `诅咒反噬 -${BOSS_PHASE2_CURSE_SELF_DMG}`,
      amount: BOSS_PHASE2_CURSE_SELF_DMG,
    });
    if (boss.hp <= 0) {
      battleOver = true;
    }
  }

  if (!battleOver && boss.isBoss && boss.phase === 1 && boss.hp > 0 && boss.hp <= BOSS_PHASE2_THRESHOLD) {
    boss.phase = 2;
    const p2Poise = Math.max(2, BOSS_PHASE2_POISE - relicMods.championPoiseReduction);
    boss.maxPoise = p2Poise;
    boss.poise = p2Poise;
    boss.shield = BOSS_PHASE2_AWAKEN_SHIELD;
    boss.patternIndex = 0;
    phaseChangedTo2 = true;
    endOfTurnEvents.push({
      kind: 'phase_change',
      actor: 'boss',
      label:
        relicMods.championPoiseReduction > 0
          ? `二阶段：英灵殿的悲鸣 · 获${BOSS_PHASE2_AWAKEN_SHIELD}霜甲 · 旧剑鞘削韧 -${relicMods.championPoiseReduction}`
          : `二阶段：英灵殿的悲鸣 · 获${BOSS_PHASE2_AWAKEN_SHIELD}霜甲 · 全攻+${BOSS_PHASE2_DAMAGE_BONUS}`,
      heavy: true,
      hitstop: true,
    });
  }

  let nextStatus: BattleState['status'] = 'planning';
  if (boss.hp <= 0) {
    nextStatus = 'victory';
  } else if (player.hp <= 0) {
    nextStatus = 'defeat';
  } else if (state.turnLimit && state.turn >= state.turnLimit) {
    // Timed Mirror Duel expired without killing target -> battle ends cleanly with timedOut = true
    nextStatus = 'victory';
    timedOut = true;
    endOfTurnEvents.push({
      kind: 'interrupted',
      actor: 'boss',
      label: '限时已至 · 冰霜倒影碎裂逃逸',
      heavy: true,
    });
  }

  const turnRecord: TurnRecord = {
    turn: state.turn,
    bossPatternName: state.boss.patternName,
    beats,
    endOfTurnEvents,
    phaseChangedTo2,
    finalPlayer: snapshotPlayer(player),
    finalBoss: snapshotBoss(boss),
    finalTraps: cloneTraps(traps),
    finalEnemyHazards: cloneEnemyHazards(enemyHazards),
    finalCompanion: cloneCompanion(companion),
    finalCrosses: cloneCrosses(crosses),
    finalSacredRelic: cloneSacredRelic(sacredRelic),
  };

  let nextDrawPile = [...state.drawPile];
  const nextExhaustPile = [...(state.exhaustPile ?? [])];
  const cardsToDiscard: CardInstance[] = [];
  for (const card of state.hand) {
    if (exhaustedInstanceIds.has(card.instanceId)) {
      nextExhaustPile.push(card);
    } else {
      cardsToDiscard.push(card);
    }
  }
  let nextDiscardPile = [...state.discardPile, ...cardsToDiscard];
  let nextHand: CardInstance[] = [];
  let nextRng = curRng;
  let nextBossIntent = boss.intent;
  let nextBossPatternName = boss.patternName;
  let nextBossPatternIdx = boss.patternIndex;

  if (nextStatus === 'planning') {
    player.shield = 0;
    boss.shield = phaseChangedTo2 ? BOSS_PHASE2_AWAKEN_SHIELD : 0;

    if (boss.staggeredThisTurn) {
      boss.poise = boss.maxPoise;
    }
    if (player.staggeredThisTurn) {
      player.poise = player.maxPoise;
    }
    player.staggeredThisTurn = false;
    boss.staggeredThisTurn = false;
    player.nextAttackDamageBonus = 0;

    const drawCount = HAND_DRAW_COUNT + relicMods.turnStartDrawBonus + player.bonusDrawNextTurn;
    player.bonusDrawNextTurn = 0;
    const drawn = drawCards(nextDrawPile, nextDiscardPile, [], drawCount, nextRng);
    nextDrawPile = drawn.drawPile;
    nextDiscardPile = drawn.discardPile;
    nextHand = drawn.hand;
    nextRng = drawn.rngState;

    // Blood Nun: Insert newly crafted Sacred Relic directly into next turn's hand (never duplicate!)
    const hasSacredRelicAnywhere =
      nextHand.some((c) => c.defId === 'bloodforged_sacred_relic') ||
      nextDrawPile.some((c) => c.defId === 'bloodforged_sacred_relic') ||
      nextDiscardPile.some((c) => c.defId === 'bloodforged_sacred_relic');
    if (craftedSacredRelicThisTurn && !hasSacredRelicAnywhere) {
      const relicCard: CardInstance = {
        instanceId: 'bloodforged_sacred_relic_crafted',
        defId: 'bloodforged_sacred_relic',
      };
      if (nextHand.length >= HAND_MAX_SIZE) {
        const bumped = nextHand.pop();
        if (bumped) nextDrawPile.unshift(bumped);
      }
      nextHand.push(relicCard);
    } else if (retrieveSacredRelicThisTurn && !nextHand.some((c) => c.defId === 'bloodforged_sacred_relic')) {
      const drawIdx = nextDrawPile.findIndex((c) => c.defId === 'bloodforged_sacred_relic');
      let foundRelic: CardInstance | null = null;
      if (drawIdx !== -1) {
        [foundRelic] = nextDrawPile.splice(drawIdx, 1);
      } else {
        const discIdx = nextDiscardPile.findIndex((c) => c.defId === 'bloodforged_sacred_relic');
        if (discIdx !== -1) {
          [foundRelic] = nextDiscardPile.splice(discIdx, 1);
        }
      }
      if (foundRelic) {
        if (nextHand.length >= HAND_MAX_SIZE) {
          const bumped = nextHand.pop();
          if (bumped) nextDrawPile.unshift(bumped);
        }
        nextHand.push(foundRelic);
      }
    }

    // Preserve Bloodforged Codex double-cast into next turn if it retrieved the relic and it wasn't cast yet this turn
    if (sacredRelicCastAfterCodexThisTurn || !retrieveSacredRelicThisTurn) {
      sacredRelic.doubleNextCastThisTurn = false;
    }

    // Relic: Valhalla Inverted Crown — lose 6 HP every time draw pile reshuffles!
    if (drawn.reshuffleCount > 0 && relicMods.reshuffleSelfDamage > 0) {
      const selfDmg = drawn.reshuffleCount * relicMods.reshuffleSelfDamage;
      player.hp = Math.max(0, player.hp - selfDmg);
      stats.damageTaken += selfDmg;
      endOfTurnEvents.push({
        kind: 'curse_tick',
        actor: 'player',
        target: 'player',
        label: `倒悬王冠反噬 -${selfDmg}`,
        amount: selfDmg,
      });
      if (player.hp <= 0) {
        checkPlayerUndyingRevive(endOfTurnEvents);
      }
      turnRecord.finalPlayer.hp = player.hp;
      if (player.hp <= 0) {
        nextStatus = 'defeat';
      }
    }

    if (!phaseChangedTo2) {
      nextBossPatternIdx = boss.patternIndex + 1;
    }
    const nextPat = getEnemyPatternForTurn(boss.enemyId, boss.phase, nextBossPatternIdx);
    nextBossPatternName = nextPat.name;
    nextBossIntent = nextPat.intent;
  }

  const nextTurnNum = nextStatus === 'planning' ? state.turn + 1 : state.turn;
  const nextActiveWind =
    nextStatus === 'planning'
      ? computeWindForTurn(terrain?.windSchedule, nextTurnNum, boss.phase)
      : activeWind;

  const nextState: BattleState = {
    turn: nextTurnNum,
    status: nextStatus,
    heroId,
    player,
    boss: {
      ...boss,
      airborne: false,
      patternIndex: nextBossPatternIdx,
      patternName: nextBossPatternName,
      intent: nextBossIntent,
    },
    traps,
    enemyHazards,
    companion,
    crosses,
    sacredRelic,
    turnTotalHpLost: 0,
    turnDamageInstances: 0,
    martyrdomProxyActiveThisTurn: false,
    painTransmutationActiveThisTurn: false,
    carriedCrossHp,
    carriedCrossKind,
    drawPile: nextDrawPile,
    hand: nextHand,
    discardPile: nextDiscardPile,
    exhaustPile: nextExhaustPile,
    timeline: Array.from({ length: state.timeline.length }, () => null),
    battleLog: [...state.battleLog, turnRecord],
    stats,
    rngState: nextRng,
    activeRelics: [...(state.activeRelics ?? [])],
    isElite: state.isElite,
    elementalResonanceActive,
    firstParryTriggeredThisBattle,
    firstSwordUsedTurn1,
    trapTilesPlacedThisTurn: [],
    turnLimit: state.turnLimit,
    specialBattleConfig: state.specialBattleConfig,
    timedOut,
    undyingReviveUsed,
    undyingDamageBonus,
    mulliganUsedThisTurn: false,
    abyssalSeverActiveThisTurn: false,
    obsidianDoubleNextBeat: false,
    bossNextBeatCancelled: false,
    mothersScabbardTriggered: state.mothersScabbardTriggered,
    flasksDisabled: state.flasksDisabled,
    terrain,
    activeWind: nextActiveWind,
  };

  return { nextState, turnRecord };
}

