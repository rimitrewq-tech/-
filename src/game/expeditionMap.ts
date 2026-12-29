import {
  CARD_DEFINITIONS,
  CHAPTER1_EARLY_ENEMIES,
  CHAPTER1_ELITE_ENEMIES,
  CHAPTER1_LATE_ENEMIES,
  CHAPTER1_MID_ENEMIES,
  ENEMY_DEFINITIONS,
  getEffectiveCardDef,
  getEffectiveCardForInstance,
  getRareRewardPoolForHero,
  getRewardPoolForHero,
} from './cards';
import { EVENT_POOL } from './events';
import { RELIC_DEFINITIONS, getRelicPoolForHero } from './relics';
import { ENEMY_TERRAIN_MAP, TERRAIN_DEFINITIONS } from './data/terrains';
import type {
  CardDefId,
  CardInstance,
  EnemyId,
  EventOptionDefinition,
  ExpeditionEventId,
  ExpeditionMap,
  ForgedSpellbladeMeta,
  HeroId,
  MapNode,
  MapNodeType,
  RelicId,
  RunState,
  SpecialBattleConfig,
} from './types';

export const BONFIRE_HEAL_RATIO = 0.4;
export const MIN_DECK_SIZE = 5;
export const CORPSE_GAMBLE_HP_COST = 8;
export const CORPSE_GAMBLE_WIN_RATES: readonly [number, number, number] = [0.75, 0.5, 0.35];

function nextMapRand(seed: number): { value: number; nextSeed: number } {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextSeed: (seed + 0x6d2b79f5) | 0 };
}

function pickFrom<T>(arr: readonly T[], seed: number): { item: T; nextSeed: number } {
  const r = nextMapRand(seed);
  const idx = Math.floor(r.value * arr.length);
  return { item: arr[idx], nextSeed: r.nextSeed };
}

function pickDistinct<T>(
  arr: readonly T[],
  count: number,
  seed: number
): { items: T[]; nextSeed: number } {
  const pool = [...arr];
  const items: T[] = [];
  let cur = seed;
  while (items.length < count && pool.length > 0) {
    const r = nextMapRand(cur);
    cur = r.nextSeed;
    const idx = Math.floor(r.value * pool.length);
    items.push(pool.splice(idx, 1)[0]);
  }
  return { items, nextSeed: cur };
}

function makeBattleNode(
  id: string,
  layer: number,
  row: number,
  enemyId: EnemyId,
  isElite: boolean,
  nextIds: string[]
): MapNode {
  const def = ENEMY_DEFINITIONS[enemyId];
  const terrainId = ENEMY_TERRAIN_MAP[enemyId] ?? 'standard';
  const terrainDef = TERRAIN_DEFINITIONS[terrainId];
  return {
    id,
    layer,
    row,
    type: isElite ? 'elite' : def.isBoss ? 'boss' : 'battle',
    label: def.isBoss ? def.name : isElite ? `精英 · ${def.name}` : def.name,
    subtitle: def.isBoss
      ? `终局首领 · ${terrainDef.shortTag}`
      : isElite
        ? `落护符+卡 · ${terrainDef.shortTag}`
        : `地形：${terrainDef.shortTag}`,
    enemyId,
    terrainId,
    nextIds,
    completed: false,
  };
}

function makeNonCombatNode(
  id: string,
  layer: number,
  row: number,
  type: 'bonfire' | 'event',
  nextIds: string[]
): MapNode {
  if (type === 'bonfire') {
    return {
      id,
      layer,
      row,
      type: 'bonfire',
      label: '霜火篝火',
      subtitle: '休整回血 · 锻魂强化 · 断契删牌',
      nextIds,
      completed: false,
    };
  }
  return {
    id,
    layer,
    row,
    type: 'event',
    label: '北境奇遇',
    subtitle: '风雪途中的未知抉择',
    nextIds,
    completed: false,
  };
}

/**
 * Generates a deterministic 11-layer branching Chapter 1 Northern Expedition DAG.
 * Every node is reachable from Layer 0 and every path converges cleanly to Layer 10 Boss.
 * Draws across the full 10-enemy Chapter 1 regular & elite roster.
 */
export function generateChapterMap(seed: number): ExpeditionMap {
  let curSeed = seed;

  const earlyPick = pickDistinct(CHAPTER1_EARLY_ENEMIES, 3, curSeed);
  curSeed = earlyPick.nextSeed;
  const [early0, early1, early2] = earlyPick.items;

  const midPick = pickDistinct(CHAPTER1_MID_ENEMIES, 4, curSeed);
  curSeed = midPick.nextSeed;
  const [mid0, mid1, mid2, mid3] = midPick.items;

  const latePick = pickDistinct(CHAPTER1_LATE_ENEMIES, 4, curSeed);
  curSeed = latePick.nextSeed;
  const [late0, late1, late2, late3] = latePick.items;

  const elitePick = pickDistinct(CHAPTER1_ELITE_ENEMIES, 3, curSeed);
  curSeed = elitePick.nextSeed;
  const [elite0, elite1, elite2] = elitePick.items;

  const swapL3 = nextMapRand(curSeed);
  curSeed = swapL3.nextSeed;
  const l3UpperElite = swapL3.value >= 0.5;

  const swapL6 = nextMapRand(curSeed);
  curSeed = swapL6.nextSeed;
  const l6UpperEvent = swapL6.value >= 0.5;

  const nodes: MapNode[] = [
    // Layer 0: Opening 2-way fork (Vanguard battle vs Northland event)
    makeBattleNode('n0_0', 0, 0, early0, false, ['n1_0', 'n1_1']),
    makeNonCombatNode('n0_2', 0, 2, 'event', ['n1_1', 'n1_2']),

    // Layer 1: Vanguard skirmish + early camp
    makeNonCombatNode('n1_0', 1, 0, 'bonfire', ['n2_0', 'n2_1']),
    makeBattleNode('n1_1', 1, 1, early1, false, ['n2_0', 'n2_1', 'n2_2']),
    makeBattleNode('n1_2', 1, 2, early2, false, ['n2_1', 'n2_2']),

    // Layer 2: Snowfield crossroads (2 Events + Mid skirmish)
    makeNonCombatNode('n2_0', 2, 0, 'event', ['n3_0', 'n3_1']),
    makeBattleNode('n2_1', 2, 1, mid0, false, ['n3_0', 'n3_1', 'n3_2']),
    makeNonCombatNode('n2_2', 2, 2, 'event', ['n3_1', 'n3_2']),

    // Layer 3: First Elite Gate / Bonfire / Mid Battle (seeded upper/lower swap)
    l3UpperElite
      ? makeBattleNode('n3_0', 3, 0, elite0, true, ['n4_0', 'n4_1'])
      : makeNonCombatNode('n3_0', 3, 0, 'bonfire', ['n4_0', 'n4_1']),
    makeBattleNode('n3_1', 3, 1, mid1, false, ['n4_0', 'n4_1', 'n4_2']),
    l3UpperElite
      ? makeNonCombatNode('n3_2', 3, 2, 'bonfire', ['n4_1', 'n4_2'])
      : makeBattleNode('n3_2', 3, 2, elite0, true, ['n4_1', 'n4_2']),

    // Layer 4: Frozen Ridge (Mid Battles + Central Event)
    makeBattleNode('n4_0', 4, 0, mid2, false, ['n5_0', 'n5_1']),
    makeNonCombatNode('n4_1', 4, 1, 'event', ['n5_0', 'n5_1', 'n5_2']),
    makeBattleNode('n4_2', 4, 2, mid3, false, ['n5_1', 'n5_2']),

    // Layer 5: Mid-Chapter Sanctuary (Dual Bonfires flanking Central Elite)
    makeNonCombatNode('n5_0', 5, 0, 'bonfire', ['n6_0', 'n6_1']),
    makeBattleNode('n5_1', 5, 1, elite1, true, ['n6_0', 'n6_1', 'n6_2']),
    makeNonCombatNode('n5_2', 5, 2, 'bonfire', ['n6_1', 'n6_2']),

    // Layer 6: Ancient Ruins (Event + Late Battles)
    l6UpperEvent
      ? makeNonCombatNode('n6_0', 6, 0, 'event', ['n7_0', 'n7_1'])
      : makeBattleNode('n6_0', 6, 0, late0, false, ['n7_0', 'n7_1']),
    makeNonCombatNode('n6_1', 6, 1, 'event', ['n7_0', 'n7_1', 'n7_2']),
    l6UpperEvent
      ? makeBattleNode('n6_2', 6, 2, late0, false, ['n7_1', 'n7_2'])
      : makeNonCombatNode('n6_2', 6, 2, 'event', ['n7_1', 'n7_2']),

    // Layer 7: Icebound Gauntlet (Late Heavy Battles + Final Elite)
    makeBattleNode('n7_0', 7, 0, late1, false, ['n8_0']),
    makeBattleNode('n7_1', 7, 1, elite2, true, ['n8_0', 'n8_2']),
    makeBattleNode('n7_2', 7, 2, late2, false, ['n8_2']),

    // Layer 8: Pre-Bridge Approach (Event vs Final Guard)
    makeNonCombatNode('n8_0', 8, 0, 'event', ['n9_0']),
    makeBattleNode('n8_2', 8, 2, late3, false, ['n9_0', 'n9_2']),

    // Layer 9: Guaranteed Pre-Boss Bonfires on both paths
    makeNonCombatNode('n9_0', 9, 0, 'bonfire', ['n10_1']),
    makeNonCombatNode('n9_2', 9, 2, 'bonfire', ['n10_1']),

    // Layer 10: Convergent Chapter 1 Boss
    makeBattleNode('n10_1', 10, 1, 'northern_champion', false, []),
  ];

  return {
    chapterTitle: '第一章 · 永冬行军',
    chapterSubtitle: '北境十一重古道分叉图 · 择路前往神选陨落之桥',
    totalLayers: 11,
    nodes,
    currentNodeId: null,
    visitedNodeIds: [],
  };
}

export function getMapNode(map: ExpeditionMap, nodeId: string | null): MapNode | undefined {
  if (!nodeId) return undefined;
  return map.nodes.find((n) => n.id === nodeId);
}

/**
 * Returns the node IDs the player is legally allowed to enter right now.
 */
export function getSelectableNodeIds(map: ExpeditionMap): string[] {
  if (map.currentNodeId === null) {
    return map.nodes.filter((n) => n.layer === 0).map((n) => n.id);
  }
  const current = getMapNode(map, map.currentNodeId);
  if (!current || !current.completed) return [];
  return [...current.nextIds];
}

export function isNodeSelectable(map: ExpeditionMap, nodeId: string): boolean {
  return getSelectableNodeIds(map).includes(nodeId);
}

export function getMapNodeTypeMeta(type: MapNodeType): {
  tag: string;
  color: string;
  borderColor: string;
} {
  switch (type) {
    case 'battle':
      return { tag: '遭遇战', color: '#CBD5E1', borderColor: '#475569' };
    case 'elite':
      return { tag: '精英强敌', color: '#F8D46B', borderColor: '#D4AF6A' };
    case 'bonfire':
      return { tag: '霜火篝火', color: '#FB923C', borderColor: '#C25E28' };
    case 'event':
      return { tag: '北境奇遇', color: '#7DD3FC', borderColor: '#3B7FA8' };
    case 'boss':
      return { tag: '章节首领', color: '#F87171', borderColor: '#B93838' };
  }
}

// =============================================================================
// RUN PROGRESSION ACTIONS (RELICS, BONFIRE, EVENTS, MAP TRAVERSAL)
// =============================================================================
export function rollUnownedRelic(
  ownedRelics: RelicId[],
  rngState: number,
  heroId: HeroId = 'spellblade'
): { relicId: RelicId | null; nextSeed: number } {
  const pool = getRelicPoolForHero(heroId);
  const available = pool.filter((id) => !ownedRelics.includes(id));
  if (available.length === 0) {
    return { relicId: null, nextSeed: rngState };
  }
  const picked = pickFrom(available, rngState);
  return { relicId: picked.item, nextSeed: picked.nextSeed };
}

export function rollRareCardChoices(
  rngState: number,
  count = 3,
  heroId: HeroId = 'spellblade'
): { choices: CardDefId[]; nextSeed: number } {
  const rarePool = getRareRewardPoolForHero(heroId);
  const fallbackPool = getRewardPoolForHero(heroId);
  const pool = rarePool.length >= count ? rarePool : fallbackPool;
  const picked = pickDistinct(pool, count, rngState);
  return { choices: picked.items, nextSeed: picked.nextSeed };
}

export function grantRelicToRun(run: RunState, relicId: RelicId): RunState {
  if (run.relics.includes(relicId)) return run;
  const def = RELIC_DEFINITIONS[relicId];
  const maxHpGain = def?.effects.maxHpBonus ?? 0;
  const nextMaxHp = run.playerMaxHp + maxHpGain;
  const nextHp = Math.min(nextMaxHp, run.playerHp + maxHpGain);
  return {
    ...run,
    relics: [...run.relics, relicId],
    playerMaxHp: nextMaxHp,
    playerHp: nextHp,
  };
}

export function claimBossRelic(run: RunState, relicId: RelicId): RunState {
  if (run.chosenBossRelic) return run;
  const granted = grantRelicToRun(run, relicId);
  return {
    ...granted,
    chosenBossRelic: relicId,
  };
}

export function pickNextEventId(
  seenEventIds: ExpeditionEventId[],
  rngState: number
): { eventId: ExpeditionEventId; nextSeed: number } {
  const unseen = EVENT_POOL.filter((id) => !seenEventIds.includes(id));
  const pool = unseen.length > 0 ? unseen : EVENT_POOL;
  const picked = pickFrom(pool, rngState);
  return { eventId: picked.item, nextSeed: picked.nextSeed };
}

export function enterMapNode(
  run: RunState,
  nodeId: string
): { nextRun: RunState; node: MapNode } | null {
  if (!isNodeSelectable(run.map, nodeId)) return null;
  const node = getMapNode(run.map, nodeId);
  if (!node) return null;

  let curSeed = run.rngState;
  let pendingEventId: ExpeditionEventId | null = null;
  let seenEventIds = run.seenEventIds;

  if (node.type === 'event') {
    const picked = pickNextEventId(run.seenEventIds, curSeed);
    pendingEventId = picked.eventId;
    curSeed = picked.nextSeed;
    seenEventIds = run.seenEventIds.includes(picked.eventId)
      ? run.seenEventIds
      : [...run.seenEventIds, picked.eventId];
  }

  const nextMap: ExpeditionMap = {
    ...run.map,
    currentNodeId: node.id,
    visitedNodeIds: run.map.visitedNodeIds.includes(node.id)
      ? run.map.visitedNodeIds
      : [...run.map.visitedNodeIds, node.id],
  };

  return {
    node,
    nextRun: {
      ...run,
      rngState: curSeed,
      map: nextMap,
      activeNodeId: node.id,
      pendingEventId,
      seenEventIds,
    },
  };
}

export function completeActiveMapNode(run: RunState): RunState {
  const targetId = run.activeNodeId ?? run.map.currentNodeId;
  if (!targetId) return run;

  const nextNodes = run.map.nodes.map((n) =>
    n.id === targetId ? { ...n, completed: true } : n
  );

  return {
    ...run,
    map: {
      ...run.map,
      nodes: nextNodes,
    },
    activeNodeId: null,
    pendingEventId: null,
    pendingSpecialBattle: null,
  };
}

export function applyBonfireRest(run: RunState): { nextRun: RunState; healedAmount: number } {
  const healAmt = Math.round(run.playerMaxHp * BONFIRE_HEAL_RATIO);
  const nextHp = Math.min(run.playerMaxHp, run.playerHp + healAmt);
  const actual = Math.max(0, nextHp - run.playerHp);
  return {
    healedAmount: actual,
    nextRun: completeActiveMapNode({
      ...run,
      playerHp: nextHp,
    }),
  };
}

export function upgradeCardInRun(run: RunState, cardInstanceId: string): RunState {
  return {
    ...run,
    masterDeck: run.masterDeck.map((c) =>
      c.instanceId === cardInstanceId ? { ...c, upgraded: true } : c
    ),
  };
}

export function purgeCardFromRun(run: RunState, cardInstanceId: string): RunState {
  if (run.masterDeck.length <= MIN_DECK_SIZE) return run;
  return {
    ...run,
    masterDeck: run.masterDeck.filter((c) => c.instanceId !== cardInstanceId),
  };
}

export function buildForgedSpellbladeMeta(
  swordCard: CardInstance,
  magicCard: CardInstance,
  heroId: HeroId = 'spellblade'
): ForgedSpellbladeMeta {
  const swordEff = getEffectiveCardForInstance(swordCard);
  const magicEff = getEffectiveCardForInstance(magicCard);
  const swordDmg = swordEff.damage ?? (swordEff.placesCross ? 8 : 6);
  const magicDmg = magicEff.damage ?? (magicEff.placesTrap ? 10 : magicEff.heal ? 8 : 6);
  const damage = Math.max(6, Math.ceil((swordDmg + magicDmg) * 0.8));
  const poiseDamage = Math.max(1, (swordEff.poiseDamage ?? 1) + (magicEff.poiseDamage ?? 0));
  const minRange = Math.min(swordEff.minRange ?? 1, magicEff.minRange ?? 1);
  const maxRange = Math.max(swordEff.maxRange ?? 2, Math.min(4, magicEff.maxRange ?? 2));
  const baseSwordShort = swordEff.name.replace(/\+$/, '').slice(0, 2);
  const baseMagicShort = magicEff.name.replace(/\+$/, '').slice(0, 2);
  const isBloodForge = heroId === 'blood_nun';
  const totalSelfDmg = (swordEff.selfDamage ?? 0) + (magicEff.selfDamage ?? 0);
  const totalHeal = (swordEff.heal ?? 0) + (magicEff.heal ?? 0);
  return {
    name: isBloodForge
      ? `血锻·${baseMagicShort}${baseSwordShort}`
      : `锻合·${baseMagicShort}${baseSwordShort}`,
    swordDefId: swordCard.defId,
    magicDefId: magicCard.defId,
    damage,
    poiseDamage,
    minRange,
    maxRange,
    element: isBloodForge ? undefined : magicEff.element,
    dualElements: isBloodForge ? undefined : magicEff.dualElements,
    burn: magicEff.burn,
    knockback: swordEff.knockback ?? magicEff.knockback,
    shield: (swordEff.shield ?? 0) + (magicEff.shield ?? 0) || undefined,
    pullDistance: swordEff.pullDistance ?? magicEff.pullDistance,
    isBloodForge,
    selfDamage: totalSelfDmg > 0 ? Math.min(6, totalSelfDmg) : undefined,
    heal: totalHeal > 0 ? Math.min(10, totalHeal) : undefined,
  };
}

export interface EventOptionPayload {
  pickedCardInstanceId?: string;
  pickedCardInstanceIds?: string[];
  forgeSwordInstanceId?: string;
  forgeMagicInstanceId?: string;
}

export interface EventOptionResult {
  nextRun: RunState;
  summaryTags: string[];
  outcomeText: string;
  launchSpecialBattle?: SpecialBattleConfig;
}

export function applyEventOption(
  run: RunState,
  option: EventOptionDefinition,
  payloadOrCardId?: string | EventOptionPayload
): EventOptionResult {
  const payload: EventOptionPayload =
    typeof payloadOrCardId === 'string'
      ? { pickedCardInstanceId: payloadOrCardId }
      : (payloadOrCardId ?? {});

  let next: RunState = { ...run };
  const summaryTags: string[] = [];
  const fx = option.effects;
  let outcomeText = fx.outcomeText;
  let launchSpecialBattle: SpecialBattleConfig | undefined;

  if (fx.maxHpDelta && fx.maxHpDelta !== 0) {
    next.playerMaxHp = Math.max(20, next.playerMaxHp + fx.maxHpDelta);
    next.playerHp = Math.min(next.playerMaxHp, next.playerHp);
    summaryTags.push(`生命上限 ${fx.maxHpDelta > 0 ? '+' : ''}${fx.maxHpDelta}`);
  }

  if (fx.fullHeal) {
    const healed = Math.max(0, next.playerMaxHp - next.playerHp);
    next.playerHp = next.playerMaxHp;
    summaryTags.push(healed > 0 ? `生命回满 (+${healed})` : '生命已满');
  } else if (fx.hpDelta && fx.hpDelta !== 0) {
    const before = next.playerHp;
    next.playerHp = Math.max(1, Math.min(next.playerMaxHp, next.playerHp + fx.hpDelta));
    const delta = next.playerHp - before;
    if (delta > 0) summaryTags.push(`回复 ${delta} 生命`);
    else if (delta < 0) summaryTags.push(`损失 ${Math.abs(delta)} 生命`);
  }

  if (fx.disableFlasks) {
    next.flasksDisabled = true;
    summaryTags.push('永久失去元素瓶');
  }

  if (fx.nextBattleStartShield && fx.nextBattleStartShield > 0) {
    next.nextBattleStartShield = (next.nextBattleStartShield ?? 0) + fx.nextBattleStartShield;
    summaryTags.push(`下战开局 +${fx.nextBattleStartShield} 护盾`);
  }

  // Random 50/50 Steal Pack vs Ambush (Event 3)
  const heroId: HeroId = next.heroId ?? 'spellblade';
  const heroRarePool = getRareRewardPoolForHero(heroId);
  const heroRewardPool = getRewardPoolForHero(heroId);

  if (fx.chanceLootOrAmbush) {
    const roll = nextMapRand(next.rngState + 31);
    next.rngState = roll.nextSeed;
    if (roll.value < fx.chanceLootOrAmbush.winChance) {
      outcomeText = fx.chanceLootOrAmbush.winText;
      const relicRoll = rollUnownedRelic(next.relics, next.rngState + 47, heroId);
      next.rngState = relicRoll.nextSeed;
      if (relicRoll.relicId) {
        next = grantRelicToRun(next, relicRoll.relicId);
        const rDef = RELIC_DEFINITIONS[relicRoll.relicId];
        if (rDef) summaryTags.push(`获得护符「${rDef.name}」`);
      }
      const rarePick = pickFrom(heroRarePool, next.rngState + 59);
      next.rngState = rarePick.nextSeed;
      next.masterDeck = [
        ...next.masterDeck,
        { instanceId: `${rarePick.item}_${next.nextCardSeq}`, defId: rarePick.item },
      ];
      next.nextCardSeq += 1;
      summaryTags.push(`获得稀有卡「${CARD_DEFINITIONS[rarePick.item].name}」`);
    } else {
      outcomeText = fx.chanceLootOrAmbush.loseText;
      launchSpecialBattle = fx.chanceLootOrAmbush.ambushBattle;
      next.pendingSpecialBattle = launchSpecialBattle;
      summaryTags.push('惊动狂暴者 · 爆发遭遇战');
    }
  }

  // Random 60/40 Thunder Sword / Crimson Lance vs 12 Damage (Event 9)
  if (fx.chanceCardOrDamage) {
    const roll = nextMapRand(next.rngState + 67);
    next.rngState = roll.nextSeed;
    if (roll.value < fx.chanceCardOrDamage.winChance) {
      outcomeText = fx.chanceCardOrDamage.winText;
      const defId = fx.chanceCardOrDamage.cardDefId;
      next.masterDeck = [
        ...next.masterDeck,
        { instanceId: `${defId}_${next.nextCardSeq}`, defId },
      ];
      next.nextCardSeq += 1;
      summaryTags.push(`获得专属卡「${CARD_DEFINITIONS[defId].name}」`);
    } else {
      outcomeText = fx.chanceCardOrDamage.loseText;
      const before = next.playerHp;
      next.playerHp = Math.max(1, next.playerHp - fx.chanceCardOrDamage.failDamage);
      summaryTags.push(
        `${heroId === 'blood_nun' ? '血晶反噬' : '古雷反噬'} -${Math.max(0, before - next.playerHp)} 生命`
      );
    }
  }

  // Direct Special Battle trigger (Event 1 Mirror Duel, Event 9 Fallen Valkyrie)
  if (fx.triggerSpecialBattle) {
    launchSpecialBattle = fx.triggerSpecialBattle;
    next.pendingSpecialBattle = launchSpecialBattle;
    summaryTags.push(`进入战斗「${launchSpecialBattle.title}」`);
  }

  // Trade 1 random owned relic for 2 random regular relics (Event 8)
  if (fx.tradeRandomRelicForTwo && next.relics.length > 0) {
    const lostPick = pickFrom(next.relics, next.rngState + 83);
    next.rngState = lostPick.nextSeed;
    const lostId = lostPick.item;
    next.relics = next.relics.filter((id) => id !== lostId);
    const lostDef = RELIC_DEFINITIONS[lostId];
    summaryTags.push(`交出「${lostDef?.name ?? lostId}」`);

    for (let i = 0; i < 2; i++) {
      const gained = rollUnownedRelic(next.relics, next.rngState + 97 + i * 29, heroId);
      next.rngState = gained.nextSeed;
      if (gained.relicId) {
        next = grantRelicToRun(next, gained.relicId);
        const rDef = RELIC_DEFINITIONS[gained.relicId];
        if (rDef) summaryTags.push(`获得护符「${rDef.name}」`);
      }
    }
  }

  // Frenzied Basic Attacks (Event 6 Option 2: slash for spellblade, iron_hammer_smite for blood_nun)
  if (fx.frenzyAllSlashes) {
    const targetDefId: CardDefId = heroId === 'blood_nun' ? 'iron_hammer_smite' : 'slash';
    const targetName = heroId === 'blood_nun' ? '铁锤惩戒' : '挥剑';
    let count = 0;
    next.masterDeck = next.masterDeck.map((card) => {
      if (card.defId !== targetDefId) return card;
      count += 1;
      return {
        ...card,
        frenzied: true,
        bonusDamage: (card.bonusDamage ?? 0) + fx.frenzyAllSlashes!.bonusDamage,
        selfDamageOnPlay: (card.selfDamageOnPlay ?? 0) + fx.frenzyAllSlashes!.selfDamageOnPlay,
      };
    });
    summaryTags.push(`${count} 张「${targetName}」变为疯魔版 (+3伤/-1血)`);
  }

  // Boost all 2-beat cards +5 base damage (Event 7 Option 2)
  if (fx.boostTwoBeatCardsDamage && fx.boostTwoBeatCardsDamage > 0) {
    let count = 0;
    next.masterDeck = next.masterDeck.map((card) => {
      const def = CARD_DEFINITIONS[card.defId];
      if (def.beats !== 2) return card;
      count += 1;
      return {
        ...card,
        bonusDamage: (card.bonusDamage ?? 0) + fx.boostTwoBeatCardsDamage!,
      };
    });
    summaryTags.push(`${count} 张 2 拍重招基础伤害 +${fx.boostTwoBeatCardsDamage}`);
  }

  if (fx.grantRelicId) {
    next = grantRelicToRun(next, fx.grantRelicId);
    const def = RELIC_DEFINITIONS[fx.grantRelicId];
    if (def) summaryTags.push(`获得护符「${def.name}」`);
  } else if (fx.grantRandomRelic) {
    const rolled = rollUnownedRelic(next.relics, next.rngState + 43, heroId);
    next.rngState = rolled.nextSeed;
    if (rolled.relicId) {
      next = grantRelicToRun(next, rolled.relicId);
      const def = RELIC_DEFINITIONS[rolled.relicId];
      if (def) summaryTags.push(`获得护符「${def.name}」`);
    } else {
      next.playerHp = Math.min(next.playerMaxHp, next.playerHp + 15);
      summaryTags.push('护符池已满 · 转为回复 15 生命');
    }
  }

  if (fx.grantCardDefId || fx.grantRandomCard || fx.grantRandomRareCard) {
    let defId: CardDefId;
    if (fx.grantCardDefId) {
      defId = fx.grantCardDefId;
    } else if (fx.grantRandomRareCard) {
      const picked = pickFrom(heroRarePool, next.rngState + 73);
      defId = picked.item;
      next.rngState = picked.nextSeed;
    } else {
      const picked = pickFrom(heroRewardPool, next.rngState + 71);
      defId = picked.item;
      next.rngState = picked.nextSeed;
    }
    const upgraded = Boolean(fx.upgradeGrantedCard);
    next.masterDeck = [
      ...next.masterDeck,
      {
        instanceId: `${defId}_${next.nextCardSeq}`,
        defId,
        upgraded,
      },
    ];
    next.nextCardSeq += 1;
    const eff = getEffectiveCardDef(defId, upgraded);
    summaryTags.push(`获得卡牌「${eff.name}」`);
  }

  if (fx.upgradeRandomCard) {
    const candidates = next.masterDeck.filter((c) => !c.upgraded);
    if (candidates.length > 0) {
      const picked = pickFrom(candidates, next.rngState + 97);
      next.rngState = picked.nextSeed;
      next = upgradeCardInRun(next, picked.item.instanceId);
      const eff = getEffectiveCardDef(picked.item.defId, true);
      summaryTags.push(`强化「${eff.name}」`);
    }
  }

  // Single card upgrade picker
  if (fx.openCardUpgradePicker && payload.pickedCardInstanceId) {
    const target = next.masterDeck.find((c) => c.instanceId === payload.pickedCardInstanceId);
    if (target && !target.upgraded) {
      next = upgradeCardInRun(next, target.instanceId);
      const eff = getEffectiveCardDef(target.defId, true);
      summaryTags.push(`强化「${eff.name}」`);
    }
  }

  // Single card purge picker (optionally grants forbidden card e.g. abyssal_sever)
  if (fx.openCardPurgePicker && payload.pickedCardInstanceId) {
    const target = next.masterDeck.find((c) => c.instanceId === payload.pickedCardInstanceId);
    if (target && next.masterDeck.length > MIN_DECK_SIZE) {
      const eff = getEffectiveCardForInstance(target);
      next = purgeCardFromRun(next, target.instanceId);
      summaryTags.push(`销毁「${eff.name}」`);
      if (fx.purgeThenGrantCardDefId) {
        const gId = fx.purgeThenGrantCardDefId;
        next.masterDeck = [
          ...next.masterDeck,
          { instanceId: `${gId}_${next.nextCardSeq}`, defId: gId },
        ];
        next.nextCardSeq += 1;
        summaryTags.push(`获得禁忌卡「${CARD_DEFINITIONS[gId].name}」`);
      }
    }
  }

  // Multi-purge up to N cards (Event 10 Intact Snow Bonfire: up to 2 cards)
  if (fx.openMultiPurgeMax && payload.pickedCardInstanceIds) {
    const toRemove = payload.pickedCardInstanceIds.slice(0, fx.openMultiPurgeMax);
    for (const cid of toRemove) {
      if (next.masterDeck.length <= MIN_DECK_SIZE) break;
      const target = next.masterDeck.find((c) => c.instanceId === cid);
      if (target) {
        const eff = getEffectiveCardForInstance(target);
        next = purgeCardFromRun(next, cid);
        summaryTags.push(`移除「${eff.name}」`);
      }
    }
  }

  // Duplicate any 1 card with self-damage curse (Event 1 Frozen Reflection)
  if (fx.openDuplicateCursedPicker && payload.pickedCardInstanceId) {
    const source = next.masterDeck.find((c) => c.instanceId === payload.pickedCardInstanceId);
    if (source) {
      const mirrorCopy: CardInstance = {
        ...source,
        instanceId: `${source.defId}_mirror_${next.nextCardSeq}`,
        mirrorCursed: true,
        selfDamageOnPlay:
          (source.selfDamageOnPlay ?? 0) + fx.openDuplicateCursedPicker.selfDamageOnPlay,
      };
      next.masterDeck = [...next.masterDeck, mirrorCopy];
      next.nextCardSeq += 1;
      const eff = getEffectiveCardForInstance(mirrorCopy);
      summaryTags.push(`复制「${eff.name}」(-${mirrorCopy.selfDamageOnPlay}血/次)`);
    }
  }

  // Forge 1 primary + 1 secondary into custom forged_spellblade / forged blood relic (Event 6)
  if (fx.openForgePicker && payload.forgeSwordInstanceId && payload.forgeMagicInstanceId) {
    const swordCard = next.masterDeck.find((c) => c.instanceId === payload.forgeSwordInstanceId);
    const magicCard = next.masterDeck.find((c) => c.instanceId === payload.forgeMagicInstanceId);
    if (swordCard && magicCard && swordCard.instanceId !== magicCard.instanceId) {
      const forgedMeta = buildForgedSpellbladeMeta(swordCard, magicCard, heroId);
      const forgedInstance: CardInstance = {
        instanceId: `forged_spellblade_${next.nextCardSeq}`,
        defId: 'forged_spellblade',
        forgedMeta,
      };
      next.masterDeck = [
        ...next.masterDeck.filter(
          (c) => c.instanceId !== swordCard.instanceId && c.instanceId !== magicCard.instanceId
        ),
        forgedInstance,
      ];
      next.nextCardSeq += 1;
      summaryTags.push(
        `锻成「${forgedMeta.name}」(${forgedMeta.damage}伤 · ${forgedMeta.isBloodForge ? '血锻秘器' : '剑/魔双标签'})`
      );
    }
  }

  return {
    nextRun: launchSpecialBattle ? next : completeActiveMapNode(next),
    summaryTags,
    outcomeText,
    launchSpecialBattle,
  };
}

// =============================================================================
// EVENT 5: 《永不落幕的冰尸牌局》 PURE RESOLVERS
// =============================================================================
export interface CorpseGambleRoundResult {
  nextRun: RunState;
  won: boolean;
  newTier: 0 | 1 | 2 | 3;
  rareChoices?: CardDefId[];
  message: string;
}

export function resolveCorpseGambleRound(
  run: RunState,
  currentTier: 0 | 1 | 2
): CorpseGambleRoundResult {
  const nextHp = Math.max(1, run.playerHp - CORPSE_GAMBLE_HP_COST);
  const winRate = CORPSE_GAMBLE_WIN_RATES[currentTier];
  const roll = nextMapRand(run.rngState + 113 + currentTier * 37);
  const won = roll.value < winRate;

  let nextRun: RunState = {
    ...run,
    playerHp: nextHp,
    rngState: roll.nextSeed,
  };

  if (!won) {
    return {
      nextRun: completeActiveMapNode(nextRun),
      won: false,
      newTier: 0,
      message:
        '骨牌翻开——是一张空白死兆。枯骨遗憾地收走桌上所有筹码，礼貌地挥手送客（不会塞入诅咒牌）。',
    };
  }

  const nextTier = (currentTier + 1) as 1 | 2 | 3;
  if (nextTier === 1) {
    return {
      nextRun,
      won: true,
      newTier: 1,
      message:
        '第一轮告捷！奖池升级为【随机 1 张进阶卡】。你可以立刻【见好就收】，或继续押 8 血挑战第二轮（50% 胜率）！',
    };
  }
  if (nextTier === 2) {
    const rareRoll = rollRareCardChoices(nextRun.rngState + 53, 3, nextRun.heroId ?? 'spellblade');
    nextRun = { ...nextRun, rngState: rareRoll.nextSeed };
    return {
      nextRun,
      won: true,
      newTier: 2,
      rareChoices: rareRoll.choices,
      message:
        '第二轮大胜！奖池升级为【自选 1 张稀有卡 + 移除 1 张初始牌】。你可以立刻【见好就收】，或押上 8 血冲击最终大奖（35% 胜率）！',
    };
  }

  // Round 3 jackpot!
  nextRun = grantRelicToRun(nextRun, 'reapers_loaded_dice');
  return {
    nextRun: completeActiveMapNode(nextRun),
    won: true,
    newTier: 3,
    message:
      '第三轮通杀！枯骨仰天大笑散作一地白骨，双手奉上压箱底的专属遗物「死神的出千骨骰」！',
  };
}

export function cashOutCorpseGamble(
  run: RunState,
  tier: 1 | 2,
  pickedRareDefId?: CardDefId,
  purgeStarterInstanceId?: string
): { nextRun: RunState; summaryTags: string[]; outcomeText: string } {
  let next: RunState = { ...run };
  const summaryTags: string[] = [];
  const heroId: HeroId = next.heroId ?? 'spellblade';
  const rewardPool = getRewardPoolForHero(heroId);
  const rarePool = getRareRewardPoolForHero(heroId);

  if (tier === 1) {
    const picked = pickFrom(rewardPool, next.rngState + 61);
    next.rngState = picked.nextSeed;
    next.masterDeck = [
      ...next.masterDeck,
      { instanceId: `${picked.item}_${next.nextCardSeq}`, defId: picked.item },
    ];
    next.nextCardSeq += 1;
    summaryTags.push(`获得进阶卡「${CARD_DEFINITIONS[picked.item].name}」`);
    return {
      nextRun: completeActiveMapNode(next),
      summaryTags,
      outcomeText: `你果断推牌收手，枯骨颔首致意，将「${CARD_DEFINITIONS[picked.item].name}」推到你面前。`,
    };
  }

  // Tier 2: Chosen rare card + optional remove 1 starter card
  const chosenRare = pickedRareDefId ?? rarePool[0];
  next.masterDeck = [
    ...next.masterDeck,
    { instanceId: `${chosenRare}_${next.nextCardSeq}`, defId: chosenRare },
  ];
  next.nextCardSeq += 1;
  summaryTags.push(`获得稀有卡「${CARD_DEFINITIONS[chosenRare].name}」`);

  if (purgeStarterInstanceId && next.masterDeck.length > MIN_DECK_SIZE) {
    const target = next.masterDeck.find((c) => c.instanceId === purgeStarterInstanceId);
    if (target) {
      const eff = getEffectiveCardForInstance(target);
      next = purgeCardFromRun(next, purgeStarterInstanceId);
      summaryTags.push(`移除初始牌「${eff.name}」`);
    }
  }

  return {
    nextRun: completeActiveMapNode(next),
    summaryTags,
    outcomeText: '见好就收！你带走了心仪的稀有战技并清除了冗余初始牌，枯骨轻轻鼓掌目送你离开。',
  };
}

/**
 * Grants post-victory rewards for an event special battle (Mirror Duel, Fallen Valkyrie, etc.)
 * and completes the active event map node.
 */
export function resolveSpecialBattleOutcome(
  run: RunState,
  config: SpecialBattleConfig,
  timedOut: boolean
): { nextRun: RunState; summaryTags: string[]; message: string } {
  let next: RunState = { ...run };
  const summaryTags: string[] = [];
  const heroId: HeroId = next.heroId ?? 'spellblade';
  const rarePool = getRareRewardPoolForHero(heroId);

  if (timedOut) {
    return {
      nextRun: completeActiveMapNode(next),
      summaryTags: ['超时未击杀 · 无奖励'],
      message: config.timeoutMessage ?? '限时已至，敌人消失在风雪中。',
    };
  }

  if (config.rewardRelicId) {
    next = grantRelicToRun(next, config.rewardRelicId);
    const def = RELIC_DEFINITIONS[config.rewardRelicId];
    if (def) summaryTags.push(`获得专属遗物「${def.name}」`);
  }
  if (config.rewardRandomRelic) {
    const rolled = rollUnownedRelic(next.relics, next.rngState + 131, heroId);
    next.rngState = rolled.nextSeed;
    if (rolled.relicId) {
      next = grantRelicToRun(next, rolled.relicId);
      const def = RELIC_DEFINITIONS[rolled.relicId];
      if (def) summaryTags.push(`获得遗物「${def.name}」`);
    }
  }
  if (config.rewardRandomRareCard) {
    const picked = pickFrom(rarePool, next.rngState + 149);
    next.rngState = picked.nextSeed;
    next.masterDeck = [
      ...next.masterDeck,
      { instanceId: `${picked.item}_${next.nextCardSeq}`, defId: picked.item },
    ];
    next.nextCardSeq += 1;
    summaryTags.push(`获得稀有卡「${CARD_DEFINITIONS[picked.item].name}」`);
  }

  return {
    nextRun: completeActiveMapNode(next),
    summaryTags,
    message: config.victoryMessage ?? '奇遇战斗获胜！',
  };
}
