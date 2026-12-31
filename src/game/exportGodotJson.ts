import {
  ADVANCED_REWARD_POOL,
  ARCHETYPE_META,
  ARENA_MAX_TILE,
  ARENA_MIN_TILE,
  BETWEEN_STAGE_HEAL,
  BOSS_MAX_HP,
  BOSS_PHASE1_POISE,
  BOSS_PHASE2_AWAKEN_SHIELD,
  BOSS_PHASE2_CURSE_SELF_DMG,
  BOSS_PHASE2_DAMAGE_BONUS,
  BOSS_PHASE2_POISE,
  BOSS_PHASE2_THRESHOLD,
  BOSS_START_TILE,
  CARD_DEFINITIONS,
  ELEMENT_META,
  FLASK_HEAL_AMOUNT,
  HAND_DRAW_COUNT,
  HAND_MAX_SIZE,
  PARRY_POISE_DAMAGE,
  PLAYER_MAX_FLASKS,
  PLAYER_MAX_HP,
  PLAYER_MAX_POISE,
  PLAYER_START_TILE,
  RARE_REWARD_POOL,
  STARTING_DECK_RECIPE,
  WALL_SLAM_DAMAGE,
  WALL_SLAM_POISE,
  getCardUpgradeSummary,
  getEffectiveCardDef,
} from './data/cards';
import {
  BLOOD_NUN_MAX_HP,
  BLOOD_NUN_PAIN_MAX,
  BLOOD_NUN_RARE_REWARD_POOL,
  BLOOD_NUN_REWARD_POOL,
  BLOOD_NUN_STARTING_DECK_RECIPE,
  BLOOD_NUN_TRANSFORM_DAMAGE_BONUS,
  BLOOD_NUN_TRANSFORM_HEAL,
  BLOOD_NUN_TRANSFORM_LIFESTEAL_RATIO,
  BLOOD_NUN_TRANSFORM_POISE_BONUS,
  BLOOD_NUN_TRANSFORM_RANGE_BONUS,
  BLOOD_NUN_TRANSFORM_WAVE_DAMAGE,
  BLOOD_NUN_TRANSFORM_WAVE_MAX_RANGE,
  BLOOD_NUN_TRANSFORM_WAVE_POISE,
  CROSS_KIND_META,
  SACRED_COMPONENT_META,
} from './data/bloodNunCards';
import {
  BOSS_ACTIONS,
  CHAPTER1_EARLY_ENEMIES,
  CHAPTER1_ELITE_ENEMIES,
  CHAPTER1_LATE_ENEMIES,
  CHAPTER1_MID_ENEMIES,
  ENEMY_DEFINITIONS,
  EXPEDITION_STAGE_ORDER,
  PHASE1_PATTERNS,
  PHASE2_PATTERNS,
} from './data/enemies';
import { EVENT_POOL, EXPEDITION_EVENTS, getExpeditionEvent } from './data/events';
import {
  BLOOD_NUN_RELIC_POOL,
  BLOOD_NUN_STARTER_RELIC_ID,
  BOSS_RELIC_POOL,
  RELIC_DEFINITIONS,
  RELIC_POOL,
  RELIC_RARITY_META,
  STARTER_RELIC_ID,
  getRelicDisplayForHero,
} from './data/relics';
import {
  BRAZIER_WALL_SLAM_BURN,
  ENEMY_TERRAIN_MAP,
  TERRAIN_DEFINITIONS,
} from './data/terrains';
import { ENEMY_DIALOGUES } from './lore';
import type { CardDefId, CardDefinition, ExpeditionEventId, RelicId } from './types';

export interface GodotExportFile {
  filename: 'cards.json' | 'enemies.json' | 'relics.json' | 'terrains.json' | 'events.json';
  label: string;
  count: number;
  data: unknown;
}

export function buildGodotExportFiles(): GodotExportFile[] {
  const exportedAt = new Date().toISOString();
  const cardIds = Object.keys(CARD_DEFINITIONS) as CardDefId[];

  const upgradedCards: Record<string, CardDefinition> = {};
  const upgradeSummaries: Record<string, string> = {};
  for (const id of cardIds) {
    upgradedCards[id] = getEffectiveCardDef(id, true);
    upgradeSummaries[id] = getCardUpgradeSummary(id);
  }

  const cardsData = {
    schemaVersion: 1,
    exportedAt,
    constants: {
      arenaMinTile: ARENA_MIN_TILE,
      arenaMaxTile: ARENA_MAX_TILE,
      playerStartTile: PLAYER_START_TILE,
      bossStartTile: BOSS_START_TILE,
      handDrawCount: HAND_DRAW_COUNT,
      handMaxSize: HAND_MAX_SIZE,
      wallSlamDamage: WALL_SLAM_DAMAGE,
      wallSlamPoise: WALL_SLAM_POISE,
      parryPoiseDamage: PARRY_POISE_DAMAGE,
      flaskHealAmount: FLASK_HEAL_AMOUNT,
      betweenStageHeal: BETWEEN_STAGE_HEAL,
      heroes: {
        spellblade: {
          maxHp: PLAYER_MAX_HP,
          maxPoise: PLAYER_MAX_POISE,
          maxFlasks: PLAYER_MAX_FLASKS,
          starterRelicId: STARTER_RELIC_ID,
        },
        blood_nun: {
          maxHp: BLOOD_NUN_MAX_HP,
          maxPoise: PLAYER_MAX_POISE,
          maxFlasks: PLAYER_MAX_FLASKS,
          starterRelicId: BLOOD_NUN_STARTER_RELIC_ID,
          painMax: BLOOD_NUN_PAIN_MAX,
          transformHeal: BLOOD_NUN_TRANSFORM_HEAL,
          transformWaveDamage: BLOOD_NUN_TRANSFORM_WAVE_DAMAGE,
          transformWavePoise: BLOOD_NUN_TRANSFORM_WAVE_POISE,
          transformWaveMaxRange: BLOOD_NUN_TRANSFORM_WAVE_MAX_RANGE,
          transformDamageBonus: BLOOD_NUN_TRANSFORM_DAMAGE_BONUS,
          transformPoiseBonus: BLOOD_NUN_TRANSFORM_POISE_BONUS,
          transformRangeBonus: BLOOD_NUN_TRANSFORM_RANGE_BONUS,
          transformLifestealRatio: BLOOD_NUN_TRANSFORM_LIFESTEAL_RATIO,
        },
      },
    },
    elementMeta: ELEMENT_META,
    archetypeMeta: ARCHETYPE_META,
    sacredComponentMeta: SACRED_COMPONENT_META,
    crossKindMeta: CROSS_KIND_META,
    startingDecks: {
      spellblade: STARTING_DECK_RECIPE,
      blood_nun: BLOOD_NUN_STARTING_DECK_RECIPE,
    },
    rewardPools: {
      spellblade: {
        all: ADVANCED_REWARD_POOL,
        rare: RARE_REWARD_POOL,
      },
      blood_nun: {
        all: BLOOD_NUN_REWARD_POOL,
        rare: BLOOD_NUN_RARE_REWARD_POOL,
      },
    },
    cards: CARD_DEFINITIONS,
    upgradedCards,
    upgradeSummaries,
  };

  const enemiesData = {
    schemaVersion: 1,
    exportedAt,
    bossConstants: {
      maxHp: BOSS_MAX_HP,
      phase2Threshold: BOSS_PHASE2_THRESHOLD,
      phase1Poise: BOSS_PHASE1_POISE,
      phase2Poise: BOSS_PHASE2_POISE,
      phase2DamageBonus: BOSS_PHASE2_DAMAGE_BONUS,
      phase2AwakenShield: BOSS_PHASE2_AWAKEN_SHIELD,
      phase2CurseSelfDmg: BOSS_PHASE2_CURSE_SELF_DMG,
    },
    stagePools: {
      expeditionStageOrder: EXPEDITION_STAGE_ORDER,
      chapter1Early: CHAPTER1_EARLY_ENEMIES,
      chapter1Mid: CHAPTER1_MID_ENEMIES,
      chapter1Late: CHAPTER1_LATE_ENEMIES,
      chapter1Elite: CHAPTER1_ELITE_ENEMIES,
    },
    actions: BOSS_ACTIONS,
    bossPhase1Patterns: PHASE1_PATTERNS,
    bossPhase2Patterns: PHASE2_PATTERNS,
    enemies: ENEMY_DEFINITIONS,
    dialogues: ENEMY_DIALOGUES,
  };

  const relicIds = Object.keys(RELIC_DEFINITIONS) as RelicId[];
  const bloodNunRelicOverrides: Record<string, unknown> = {};
  for (const id of relicIds) {
    const base = RELIC_DEFINITIONS[id];
    const adapted = getRelicDisplayForHero(id, 'blood_nun');
    if (adapted && JSON.stringify(adapted) !== JSON.stringify(base)) {
      bloodNunRelicOverrides[id] = adapted;
    }
  }

  const relicsData = {
    schemaVersion: 1,
    exportedAt,
    starterRelics: {
      spellblade: STARTER_RELIC_ID,
      blood_nun: BLOOD_NUN_STARTER_RELIC_ID,
    },
    pools: {
      spellblade: RELIC_POOL,
      blood_nun: BLOOD_NUN_RELIC_POOL,
      boss: BOSS_RELIC_POOL,
    },
    rarityMeta: RELIC_RARITY_META,
    relics: RELIC_DEFINITIONS,
    heroOverrides: {
      blood_nun: bloodNunRelicOverrides,
    },
  };

  const terrainsData = {
    schemaVersion: 1,
    exportedAt,
    constants: {
      brazierWallSlamBurn: BRAZIER_WALL_SLAM_BURN,
    },
    enemyTerrainMap: ENEMY_TERRAIN_MAP,
    terrains: TERRAIN_DEFINITIONS,
  };

  const spellbladeEvents: Record<string, unknown> = {};
  const bloodNunEvents: Record<string, unknown> = {};
  for (const eventId of EVENT_POOL as ExpeditionEventId[]) {
    spellbladeEvents[eventId] = getExpeditionEvent(eventId, 'spellblade');
    bloodNunEvents[eventId] = getExpeditionEvent(eventId, 'blood_nun');
  }

  const eventsData = {
    schemaVersion: 1,
    exportedAt,
    eventPool: EVENT_POOL,
    events: EXPEDITION_EVENTS,
    heroAdaptedEvents: {
      spellblade: spellbladeEvents,
      blood_nun: bloodNunEvents,
    },
  };

  return [
    { filename: 'cards.json', label: '卡牌', count: cardIds.length, data: cardsData },
    {
      filename: 'enemies.json',
      label: '敌人',
      count: Object.keys(ENEMY_DEFINITIONS).length,
      data: enemiesData,
    },
    { filename: 'relics.json', label: '遗物', count: relicIds.length, data: relicsData },
    {
      filename: 'terrains.json',
      label: '地形',
      count: Object.keys(TERRAIN_DEFINITIONS).length,
      data: terrainsData,
    },
    { filename: 'events.json', label: '事件', count: EVENT_POOL.length, data: eventsData },
  ];
}

export function triggerJsonDownload(file: GodotExportFile): void {
  const json = JSON.stringify(file.data, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadAllGodotJsonFiles(): GodotExportFile[] {
  const files = buildGodotExportFiles();
  files.forEach((file, idx) => {
    window.setTimeout(() => triggerJsonDownload(file), idx * 180);
  });
  return files;
}
