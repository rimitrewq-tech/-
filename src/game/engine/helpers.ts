import {
  ARENA_MAX_TILE,
  ARENA_MIN_TILE,
  CARD_DEFINITIONS,
  HAND_DRAW_COUNT,
  HAND_MAX_SIZE,
  PLAYER_MAX_FLASKS,
  PLAYER_MAX_HP,
  PLAYER_MAX_POISE,
  PLAYER_START_TILE,
  buildStartingDeck,
  getEffectiveCardForInstance,
  getRewardPoolForHero,
} from '../data/cards';
import {
  ALL_SACRED_COMPONENTS,
  BLOOD_NUN_MAX_HP,
  BLOOD_NUN_PAIN_MAX,
  createInitialSacredRelicState,
} from '../data/bloodNunCards';
import {
  ENEMY_DEFINITIONS,
  EXPEDITION_STAGE_ORDER,
  getEnemyPatternForTurn,
} from '../data/enemies';
import {
  computeWindForTurn,
  getTerrainBounds,
  getTerrainForEnemy,
} from '../data/terrains';
import { aggregateRelicEffects, getStarterRelicForHero } from '../data/relics';
import { generateChapterMap } from '../expeditionMap';
import type {
  ActorSnapshot,
  ArenaBounds,
  BattleState,
  BossBeatAction,
  CardCategory,
  CardDefId,
  CardDefinition,
  CardInstance,
  CompanionState,
  CrossSummon,
  Direction,
  ElementType,
  EnemyHazard,
  EnemyId,
  GroundTrap,
  HeroId,
  PlayerSlotAction,
  RelicId,
  RunState,
  SacredRelicState,
  SpecialBattleConfig,
  TerrainId,
} from '../types';

export const FIFTH_BEAT_IDLE_BOSS_ACTION: BossBeatAction = {
  id: 'winter_regather',
  name: '时隙空档',
  shortName: '时隙空档',
  part: 1,
  totalBeats: 1,
  isAttack: false,
  description: '断裂沙漏切出的额外第 5 拍空档，敌人无法行动。',
};

export function getEffectiveDefForSlot(
  slot: PlayerSlotAction,
  sacredRelic?: SacredRelicState | null
): CardDefinition {
  return getEffectiveCardForInstance(
    {
      instanceId: slot.cardInstanceId ?? '',
      defId: slot.defId!,
      upgraded: slot.upgraded,
      bonusDamage: slot.bonusDamage,
      frenzied: slot.frenzied,
      mirrorCursed: slot.mirrorCursed,
      selfDamageOnPlay: slot.selfDamageOnPlay,
      forgedMeta: slot.forgedMeta,
    },
    sacredRelic
  );
}

export function getBossActionAtBeat(boss: BattleState['boss'], beat: number): BossBeatAction {
  return boss.intent[beat] ?? FIFTH_BEAT_IDLE_BOSS_ACTION;
}

// Deterministic Mulberry32 PRNG step
export function nextRand(seed: number): { value: number; nextSeed: number } {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextSeed: (seed + 0x6d2b79f5) | 0 };
}

export function shuffleCards<T>(items: T[], seed: number): { cards: T[]; nextSeed: number } {
  const arr = [...items];
  let curSeed = seed;
  for (let i = arr.length - 1; i > 0; i--) {
    const r = nextRand(curSeed);
    curSeed = r.nextSeed;
    const j = Math.floor(r.value * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return { cards: arr, nextSeed: curSeed };
}

export function computeFacing(selfPos: number, otherPos: number, fallback: Direction = 1): Direction {
  if (otherPos > selfPos) return 1;
  if (otherPos < selfPos) return -1;
  return fallback;
}

export function clampTile(tile: number, bounds?: ArenaBounds): number {
  const minT = bounds?.minTile ?? ARENA_MIN_TILE;
  const maxT = bounds?.maxTile ?? ARENA_MAX_TILE;
  return Math.max(minT, Math.min(maxT, tile));
}

export function getThunderTiles(targetTile: number, bounds?: ArenaBounds): number[] {
  const minT = bounds?.minTile ?? ARENA_MIN_TILE;
  const maxT = bounds?.maxTile ?? ARENA_MAX_TILE;
  const clamped = clampTile(targetTile, bounds);
  if (clamped >= maxT) {
    return [Math.max(minT, maxT - 1), maxT];
  }
  return [clamped, clamped + 1];
}

export function getFrostSigilBlastTiles(centerTile: number, bounds?: ArenaBounds): number[] {
  const minT = bounds?.minTile ?? ARENA_MIN_TILE;
  const maxT = bounds?.maxTile ?? ARENA_MAX_TILE;
  const tiles: number[] = [];
  for (let t = centerTile - 1; t <= centerTile + 1; t++) {
    if (t >= minT && t <= maxT) tiles.push(t);
  }
  return tiles;
}

export function getRangeTiles(
  origin: number,
  facing: Direction,
  minRange: number,
  maxRange: number,
  bounds?: ArenaBounds
): number[] {
  const minT = bounds?.minTile ?? ARENA_MIN_TILE;
  const maxT = bounds?.maxTile ?? ARENA_MAX_TILE;
  const tiles: number[] = [];
  for (let d = minRange; d <= maxRange; d++) {
    const t = origin + facing * d;
    if (t >= minT && t <= maxT) {
      tiles.push(t);
    }
  }
  return tiles;
}

export function getWhirlwindTiles(
  origin: number,
  minRange: number,
  maxRange: number,
  bounds?: ArenaBounds
): number[] {
  const minT = bounds?.minTile ?? ARENA_MIN_TILE;
  const maxT = bounds?.maxTile ?? ARENA_MAX_TILE;
  const tiles: number[] = [];
  for (let d = minRange; d <= maxRange; d++) {
    const left = origin - d;
    const right = origin + d;
    if (left >= minT && left <= maxT) tiles.push(left);
    if (right >= minT && right <= maxT) tiles.push(right);
  }
  return tiles.sort((a, b) => a - b);
}

export function getLegalTrapTiles(
  origin: number,
  facing: Direction,
  minDist: number,
  maxDist: number,
  bounds?: ArenaBounds
): number[] {
  const minT = bounds?.minTile ?? ARENA_MIN_TILE;
  const maxT = bounds?.maxTile ?? ARENA_MAX_TILE;
  const tiles: number[] = [];
  for (let d = minDist; d <= maxDist; d++) {
    const t = origin + facing * d;
    if (t >= minT && t <= maxT) {
      tiles.push(t);
    }
  }
  return tiles;
}

export function getLegalCrossTiles(
  origin: number,
  facing: Direction,
  mode: 'self_or_adjacent' | 'ahead_empty',
  minDist: number,
  maxDist: number,
  bounds?: ArenaBounds,
  occupiedEnemyPos?: number | null
): number[] {
  const minT = bounds?.minTile ?? ARENA_MIN_TILE;
  const maxT = bounds?.maxTile ?? ARENA_MAX_TILE;
  if (mode === 'self_or_adjacent') {
    return [origin - 1, origin, origin + 1].filter(
      (t) => t >= minT && t <= maxT && (occupiedEnemyPos == null || t !== occupiedEnemyPos)
    );
  }
  const tiles: number[] = [];
  for (let d = minDist; d <= maxDist; d++) {
    const t = origin + facing * d;
    if (t >= minT && t <= maxT && (occupiedEnemyPos == null || t !== occupiedEnemyPos)) {
      tiles.push(t);
    }
  }
  return tiles;
}

export function resolveLinearMove(
  startPos: number,
  dir: Direction,
  distance: number,
  blockerPos: number,
  bounds?: ArenaBounds,
  iceTiles?: Set<number>
): { endPos: number; traversed: number[]; slidOnIce: boolean } {
  const minT = bounds?.minTile ?? ARENA_MIN_TILE;
  const maxT = bounds?.maxTile ?? ARENA_MAX_TILE;
  let pos = startPos;
  const traversed: number[] = [];
  let slidOnIce = false;
  for (let step = 0; step < distance; step++) {
    const next = pos + dir;
    if (next < minT || next > maxT) break;
    if (next === blockerPos) break;
    pos = next;
    traversed.push(pos);
  }
  // Stepping onto an icy tile causes +1 extra slide step (max once per move)
  if (pos !== startPos && iceTiles?.has(pos)) {
    const slideNext = pos + dir;
    if (slideNext >= minT && slideNext <= maxT && slideNext !== blockerPos) {
      pos = slideNext;
      traversed.push(pos);
      slidOnIce = true;
    }
  }
  return { endPos: pos, traversed, slidOnIce };
}

export function resolveKnockback(
  startPos: number,
  dir: Direction,
  distance: number,
  blockerPos: number,
  stopAtTiles?: Set<number>,
  bulwarkTiles?: Set<number>,
  bounds?: ArenaBounds,
  iceTiles?: Set<number>
): {
  endPos: number;
  wallSlammed: boolean;
  triggeredStopTile: number | null;
  hitBulwarkTile: number | null;
  slidOnIce: boolean;
} {
  const minT = bounds?.minTile ?? ARENA_MIN_TILE;
  const maxT = bounds?.maxTile ?? ARENA_MAX_TILE;
  let pos = startPos;
  let wallSlammed = false;
  let triggeredStopTile: number | null = null;
  let hitBulwarkTile: number | null = null;
  let slidOnIce = false;
  let remaining = distance;

  if (remaining > 0 && iceTiles?.has(startPos)) {
    slidOnIce = true;
    remaining += 1;
  }

  while (remaining > 0) {
    remaining -= 1;
    const next = pos + dir;
    if (next < minT || next > maxT) {
      wallSlammed = true;
      break;
    }
    if (next === blockerPos) {
      break;
    }
    if (bulwarkTiles?.has(next)) {
      hitBulwarkTile = next;
      break;
    }
    pos = next;
    if (stopAtTiles?.has(pos)) {
      triggeredStopTile = pos;
      break;
    }
    if (!slidOnIce && iceTiles?.has(pos)) {
      slidOnIce = true;
      remaining += 1;
    }
  }
  return { endPos: pos, wallSlammed, triggeredStopTile, hitBulwarkTile, slidOnIce };
}

function getSlotCategory(slot: PlayerSlotAction | null): CardCategory | null {
  if (!slot) return null;
  if (slot.kind === 'flask') return 'flask';
  if (slot.kind === 'sidestep') return 'action';
  if (slot.defId) {
    const def = CARD_DEFINITIONS[slot.defId];
    if (def.dualBeatSwordMagic) {
      return slot.part === 2 ? 'magic' : 'sword';
    }
    return def.category;
  }
  return null;
}

export function slotHasSwordTag(slot: PlayerSlotAction | null): boolean {
  if (!slot || slot.kind !== 'card' || !slot.defId) return false;
  const def = CARD_DEFINITIONS[slot.defId];
  if (def.forgedSpellblade) return true;
  return getSlotCategory(slot) === 'sword';
}

export function slotHasMagicTag(slot: PlayerSlotAction | null): boolean {
  if (!slot || slot.kind !== 'card' || !slot.defId) return false;
  const def = CARD_DEFINITIONS[slot.defId];
  if (def.forgedSpellblade) return true;
  return getSlotCategory(slot) === 'magic';
}

export function slotPreservesCombo(slot: PlayerSlotAction | null): boolean {
  return Boolean(slot?.kind === 'card' && slot.defId && CARD_DEFINITIONS[slot.defId].preservesComboChain);
}

/**
 * Checks whether Arcane Quickcast (`魔导速咏` preceded by a `[剑术]` beat, allowing `流光踏步` bridge) is active and still unconsumed at `beatIndex`.
 */
export function isQuickcastReadyAtBeat(
  timeline: BattleState['timeline'],
  beatIndex: number
): boolean {
  let ready = false;
  let prevWasSword = false;
  for (let i = 0; i < beatIndex; i++) {
    const slot = timeline[i];
    if (slot?.quickcastCompressed) {
      ready = false;
    }
    if (
      slot?.kind === 'card' &&
      slot.defId === 'arcane_quickcast' &&
      prevWasSword
    ) {
      ready = true;
    }
    if (!slotPreservesCombo(slot)) {
      prevWasSword = slotHasSwordTag(slot);
    }
  }
  return ready;
}

export function drawCards(
  drawPile: CardInstance[],
  discardPile: CardInstance[],
  hand: CardInstance[],
  count: number,
  rngState: number
): {
  drawPile: CardInstance[];
  discardPile: CardInstance[];
  hand: CardInstance[];
  rngState: number;
  reshuffleCount: number;
} {
  let curDraw = [...drawPile];
  let curDiscard = [...discardPile];
  const curHand = [...hand];
  let curSeed = rngState;
  let reshuffleCount = 0;

  for (let i = 0; i < count; i++) {
    if (curHand.length >= HAND_MAX_SIZE) break;
    if (curDraw.length === 0) {
      if (curDiscard.length === 0) break;
      const shuffled = shuffleCards(curDiscard, curSeed);
      curDraw = shuffled.cards;
      curDiscard = [];
      curSeed = shuffled.nextSeed;
      reshuffleCount += 1;
    }
    const card = curDraw.shift();
    if (card) curHand.push(card);
  }

  return {
    drawPile: curDraw,
    discardPile: curDiscard,
    hand: curHand,
    rngState: curSeed,
    reshuffleCount,
  };
}

export function snapshotPlayer(p: BattleState['player']): ActorSnapshot {
  return {
    hp: p.hp,
    maxHp: p.maxHp,
    poise: p.poise,
    maxPoise: p.maxPoise,
    pos: p.pos,
    facing: p.facing,
    shield: p.shield,
    burn: p.burn,
    staggeredThisTurn: p.staggeredThisTurn,
    enchants: [...p.enchants],
    flaskCharges: p.flaskCharges,
    bonusDrawNextTurn: p.bonusDrawNextTurn,
    nextAttackDamageBonus: p.nextAttackDamageBonus,
    heroId: p.heroId,
    pain: p.pain,
    maxPain: p.maxPain,
    transformedTurnsRemaining: p.transformedTurnsRemaining,
  };
}

export function snapshotBoss(b: BattleState['boss']): ActorSnapshot {
  return {
    hp: b.hp,
    maxHp: b.maxHp,
    poise: b.poise,
    maxPoise: b.maxPoise,
    pos: b.pos,
    facing: b.facing,
    shield: b.shield,
    burn: b.burn,
    staggeredThisTurn: b.staggeredThisTurn,
    phase: b.phase,
    enemyId: b.enemyId,
    name: b.name,
    title: b.title,
    isBoss: b.isBoss,
    traitTitle: b.traitTitle,
    traitSummary: b.traitSummary,
    airborne: b.airborne,
    bloodRage: b.bloodRage,
    loneWolfEnraged: b.loneWolfEnraged,
  };
}

export function cloneTraps(traps: GroundTrap[]): GroundTrap[] {
  return traps.map((t) => ({ ...t }));
}

export function cloneEnemyHazards(hazards: EnemyHazard[] | undefined): EnemyHazard[] {
  return (hazards ?? []).map((h) => ({ ...h }));
}

export function cloneCompanion(companion: CompanionState | null | undefined): CompanionState | null {
  return companion ? { ...companion } : null;
}

export function cloneCrosses(crosses: CrossSummon[] | undefined): CrossSummon[] {
  return (crosses ?? []).map((c) => ({ ...c }));
}

export function cloneSacredRelic(sacredRelic: SacredRelicState | null | undefined): SacredRelicState {
  if (!sacredRelic) {
    return createInitialSacredRelicState(3);
  }
  return {
    ...sacredRelic,
    components: [...sacredRelic.components],
  };
}

export interface CreateBattleOptions {
  heroId?: HeroId;
  enemyId?: EnemyId;
  deck?: CardInstance[];
  playerHp?: number;
  playerMaxHp?: number;
  relics?: RelicId[];
  isElite?: boolean;
  flasksDisabled?: boolean;
  extraStartShield?: number;
  turnLimit?: number;
  specialBattleConfig?: SpecialBattleConfig | null;
  terrainId?: TerrainId;
}

export function createInitialBattle(
  seed = 20261225,
  options?: CreateBattleOptions
): BattleState {
  const heroId: HeroId = options?.heroId ?? 'spellblade';
  const enemyId = options?.enemyId ?? 'northern_champion';
  const enemyDef = ENEMY_DEFINITIONS[enemyId];
  const terrain = getTerrainForEnemy(enemyId, options?.terrainId);
  const bounds = getTerrainBounds(terrain);
  const activeWind = computeWindForTurn(terrain.windSchedule, 1, 1);
  const activeRelics = [...(options?.relics ?? [])];
  const relicMods = aggregateRelicEffects(activeRelics);
  const isElite = Boolean(options?.isElite && !enemyDef.isBoss);

  const rawDeck = options?.deck ? options.deck.map((c) => ({ ...c })) : buildStartingDeck(heroId);
  const shuffled = shuffleCards(rawDeck, seed);
  const initialDrawCount = HAND_DRAW_COUNT + relicMods.turnStartDrawBonus;
  const drawn = drawCards(shuffled.cards, [], [], initialDrawCount, shuffled.nextSeed);
  let curRng = drawn.rngState;
  const firstPattern = getEnemyPatternForTurn(enemyId, 1, 0);

  const baseHeroHp = heroId === 'blood_nun' ? BLOOD_NUN_MAX_HP : PLAYER_MAX_HP;
  const playerMaxHp = options?.playerMaxHp ?? baseHeroHp + relicMods.maxHpBonus;
  let playerHp = Math.min(playerMaxHp, Math.max(1, options?.playerHp ?? playerMaxHp));
  const playerMaxPoise = PLAYER_MAX_POISE + relicMods.maxPoiseBonus;
  const maxFlaskCharges = options?.flasksDisabled
    ? 0
    : PLAYER_MAX_FLASKS + relicMods.extraFlaskCharges;

  const startEnchants: ElementType[] = [...relicMods.battleStartEnchants];
  if (relicMods.battleStartRandomEnchant) {
    const allElements: ElementType[] = ['thunder', 'fire', 'water', 'wind', 'earth'];
    const r = nextRand(curRng);
    curRng = r.nextSeed;
    const pickedEl = allElements[Math.floor(r.value * allElements.length)];
    if (!startEnchants.includes(pickedEl)) {
      startEnchants.push(pickedEl);
    }
  }

  // Blood Oath Nun state initialization
  const maxPain = relicMods.painMaxOverride ?? BLOOD_NUN_PAIN_MAX;
  let startPain = 0;
  let startTurnTotalHpLost = 0;
  let startTurnDamageInstances = 0;
  const sacredRelic = createInitialSacredRelicState(relicMods.sacredRelicRequiredComponents);

  if (relicMods.battleStartSelfDamage > 0) {
    const rawSelfLoss = relicMods.battleStartSelfDamage;
    const actualSelfLoss =
      relicMods.selfDamageReduction > 0
        ? Math.max(1, rawSelfLoss - relicMods.selfDamageReduction)
        : rawSelfLoss;
    playerHp = Math.max(1, playerHp - actualSelfLoss);
    if (heroId === 'blood_nun') {
      startPain = Math.min(maxPain, startPain + rawSelfLoss * 2);
    }
    sacredRelic.damageTakenCount += 1;
    startTurnTotalHpLost += actualSelfLoss;
    startTurnDamageInstances += 1;
  }

  if (relicMods.battleStartRandomComponent) {
    const r = nextRand(curRng);
    curRng = r.nextSeed;
    const pickedComp = ALL_SACRED_COMPONENTS[Math.floor(r.value * ALL_SACRED_COMPONENTS.length)];
    sacredRelic.components.push(pickedComp);
  }

  const startShield = relicMods.disablePlayerShield
    ? 0
    : relicMods.battleStartShield + (options?.extraStartShield ?? 0);
  const playerStartPos = clampTile(PLAYER_START_TILE, bounds);
  let enemyStartPos = clampTile(enemyDef.startTile, bounds);
  if (
    relicMods.duelistChainMaxDistance !== null &&
    Math.abs(enemyStartPos - playerStartPos) > relicMods.duelistChainMaxDistance
  ) {
    const sign = enemyStartPos > playerStartPos ? 1 : -1;
    enemyStartPos = clampTile(playerStartPos + sign * relicMods.duelistChainMaxDistance, bounds);
  }

  const enemyMaxHp = isElite ? Math.round(enemyDef.maxHp * 1.25) : enemyDef.maxHp;
  const scabbardReduction =
    enemyDef.isBoss && relicMods.championPoiseReduction > 0
      ? relicMods.championPoiseReduction
      : 0;
  const enemyMaxPoise = Math.max(
    2,
    (isElite ? enemyDef.maxPoise + 1 : enemyDef.maxPoise) - scabbardReduction
  );
  const timelineLen = relicMods.extraTimelineBeatSelfDamage > 0 ? 5 : 4;

  return {
    turn: 1,
    status: 'planning',
    heroId,
    player: {
      heroId,
      hp: playerHp,
      maxHp: playerMaxHp,
      poise: playerMaxPoise,
      maxPoise: playerMaxPoise,
      pos: playerStartPos,
      facing: 1,
      shield: startShield,
      burn: 0,
      staggeredThisTurn: false,
      enchants: startEnchants,
      flaskCharges: maxFlaskCharges,
      maxFlaskCharges,
      bonusDrawNextTurn: 0,
      nextAttackDamageBonus: 0,
      pain: startPain,
      maxPain,
      transformedTurnsRemaining: 0,
      firstTransformUsed: false,
    },
    boss: {
      enemyId: enemyDef.id,
      name: isElite ? `精英 · ${enemyDef.name}` : enemyDef.name,
      title: isElite ? `精英强敌 · ${enemyDef.name}` : enemyDef.title,
      isBoss: enemyDef.isBoss,
      hp: enemyMaxHp,
      maxHp: enemyMaxHp,
      poise: enemyMaxPoise,
      maxPoise: enemyMaxPoise,
      pos: enemyStartPos,
      facing: -1,
      shield: 0,
      burn: 0,
      staggeredThisTurn: false,
      phase: 1,
      patternIndex: 0,
      patternName: firstPattern.name,
      intent: firstPattern.intent,
      traitTitle: enemyDef.traitTitle,
      traitSummary: enemyDef.traitSummary,
      airborne: false,
      bloodRage: false,
      loneWolfEnraged: false,
    },
    traps: [],
    enemyHazards: [],
    companion: enemyDef.companionConfig
      ? {
          id: enemyDef.companionConfig.id,
          name: enemyDef.companionConfig.name,
          hp: isElite
            ? Math.round(enemyDef.companionConfig.maxHp * 1.25)
            : enemyDef.companionConfig.maxHp,
          maxHp: isElite
            ? Math.round(enemyDef.companionConfig.maxHp * 1.25)
            : enemyDef.companionConfig.maxHp,
          pos: clampTile(enemyDef.companionConfig.startTile, bounds),
          facing: computeFacing(clampTile(enemyDef.companionConfig.startTile, bounds), playerStartPos, 1),
          alive: true,
          enraged: false,
        }
      : null,
    crosses: [],
    sacredRelic,
    turnTotalHpLost: startTurnTotalHpLost,
    turnDamageInstances: startTurnDamageInstances,
    martyrdomProxyActiveThisTurn: false,
    painTransmutationActiveThisTurn: false,
    carriedCrossHp: 0,
    carriedCrossKind: null,
    drawPile: drawn.drawPile,
    hand: drawn.hand,
    discardPile: drawn.discardPile,
    exhaustPile: [],
    timeline: Array.from({ length: timelineLen }, () => null),
    battleLog: [],
    stats: {
      turns: 0,
      damageDealt: 0,
      damageTaken: 0,
      parries: 0,
      bossStaggers: 0,
      playerStaggers: 0,
      wallSlams: 0,
      flasksUsed: 0,
    },
    rngState: curRng,
    activeRelics,
    isElite,
    elementalResonanceActive: false,
    firstParryTriggeredThisBattle: false,
    firstSwordUsedTurn1: false,
    trapTilesPlacedThisTurn: [],
    turnLimit: options?.turnLimit ?? options?.specialBattleConfig?.turnLimit,
    specialBattleConfig: options?.specialBattleConfig ?? null,
    timedOut: false,
    undyingReviveUsed: false,
    undyingDamageBonus: 0,
    mulliganUsedThisTurn: false,
    abyssalSeverActiveThisTurn: false,
    obsidianDoubleNextBeat: false,
    bossNextBeatCancelled: false,
    mothersScabbardTriggered: scabbardReduction > 0,
    flasksDisabled: Boolean(options?.flasksDisabled),
    terrain,
    activeWind,
  };
}

// =============================================================================
// ROGUELIKE EXPEDITION RUN HELPERS
// =============================================================================
export function createInitialRun(
  mode: 'expedition' | 'boss_rush' = 'expedition',
  seed = 20261225,
  heroId: HeroId = 'spellblade'
): RunState {
  const masterDeck = buildStartingDeck(heroId);
  const baseHp = heroId === 'blood_nun' ? BLOOD_NUN_MAX_HP : PLAYER_MAX_HP;
  return {
    heroId,
    mode,
    stageIndex: mode === 'boss_rush' ? EXPEDITION_STAGE_ORDER.length - 1 : 0,
    totalStages: EXPEDITION_STAGE_ORDER.length,
    masterDeck,
    nextCardSeq: masterDeck.length + 1,
    rewardChoices: null,
    rngState: seed,
    stagesCleared: 0,
    playerHp: baseHp,
    playerMaxHp: baseHp,
    relics: [getStarterRelicForHero(heroId)],
    map: generateChapterMap(seed),
    activeNodeId: null,
    pendingRewardRelic: null,
    bossRelicChoices: null,
    chosenBossRelic: null,
    pendingEventId: null,
    seenEventIds: [],
  };
}

export function rollRewardChoices(
  rngState: number,
  count = 3,
  heroId: HeroId = 'spellblade'
): { choices: CardDefId[]; nextSeed: number } {
  const shuffled = shuffleCards(getRewardPoolForHero(heroId), rngState);
  return {
    choices: shuffled.cards.slice(0, count),
    nextSeed: shuffled.nextSeed,
  };
}

export function addRewardCardToRun(run: RunState, defId: CardDefId | null): RunState {
  const nextDeck = defId
    ? [
        ...run.masterDeck,
        {
          instanceId: `${defId}_${run.nextCardSeq}`,
          defId,
        },
      ]
    : [...run.masterDeck];

  return {
    ...run,
    masterDeck: nextDeck,
    nextCardSeq: defId ? run.nextCardSeq + 1 : run.nextCardSeq,
    stageIndex: Math.min(run.totalStages - 1, run.stageIndex + 1),
    rewardChoices: null,
  };
}

