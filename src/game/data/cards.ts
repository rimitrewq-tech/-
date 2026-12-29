import {
  BLOOD_NUN_CARD_DEFINITIONS,
  BLOOD_NUN_RARE_REWARD_POOL,
  BLOOD_NUN_REWARD_POOL,
  BLOOD_NUN_STARTING_DECK_RECIPE,
  computeSacredRelicStats,
} from './bloodNunCards';
import type {
  CardArchetype,
  CardDefId,
  CardDefinition,
  CardInstance,
  ElementType,
  HeroId,
  SacredRelicState,
} from '../types';

export const ARENA_MIN_TILE = 1;
export const ARENA_MAX_TILE = 9;
export const PLAYER_START_TILE = 3;
export const BOSS_START_TILE = 7;

export const PLAYER_MAX_HP = 70;
export const PLAYER_MAX_POISE = 3;
export const PLAYER_MAX_FLASKS = 3;
export const FLASK_HEAL_AMOUNT = 25;
export const BETWEEN_STAGE_HEAL = 20;

export const BOSS_MAX_HP = 240;
export const BOSS_PHASE2_THRESHOLD = 120;
export const BOSS_PHASE1_POISE = 10;
export const BOSS_PHASE2_POISE = 12;
export const BOSS_PHASE2_DAMAGE_BONUS = 4;
export const BOSS_PHASE2_AWAKEN_SHIELD = 18;
export const BOSS_PHASE2_CURSE_SELF_DMG = 4;

export const WALL_SLAM_DAMAGE = 4;
export const WALL_SLAM_POISE = 1;
export const PARRY_POISE_DAMAGE = 3;
export const HAND_DRAW_COUNT = 5;
export const HAND_MAX_SIZE = 8;

export const ELEMENT_META: Record<
  ElementType,
  { name: string; label: string; effect: string; color: string; bg: string }
> = {
  thunder: {
    name: '雷',
    label: '雷附魔',
    effect: '下次剑术伤害 +4',
    color: '#F5C451',
    bg: 'rgba(245, 196, 81, 0.16)',
  },
  fire: {
    name: '火',
    label: '火附魔',
    effect: '下次剑术命中附加 2 层燃烧',
    color: '#F26B4E',
    bg: 'rgba(242, 107, 78, 0.16)',
  },
  water: {
    name: '水',
    label: '水附魔',
    effect: '下次剑术命中击退目标 1 格',
    color: '#56B8F0',
    bg: 'rgba(86, 184, 240, 0.16)',
  },
  wind: {
    name: '风',
    label: '风附魔',
    effect: '下次剑术攻击范围 +1 格',
    color: '#6CE0B3',
    bg: 'rgba(108, 224, 179, 0.16)',
  },
  earth: {
    name: '地',
    label: '地附魔',
    effect: '下次剑术同时获得 5 点护盾',
    color: '#C79B63',
    bg: 'rgba(199, 155, 99, 0.16)',
  },
};

export const ARCHETYPE_META: Record<
  CardArchetype,
  { name: string; subtitle: string; color: string }
> = {
  starter: {
    name: '初始剑契',
    subtitle: '基础魔剑技法',
    color: '#94A3B8',
  },
  enchant_burst: {
    name: '元素附魔流',
    subtitle: '强化附魔爆发',
    color: '#F59E0B',
  },
  spellblade_tempo: {
    name: '剑魔连携流',
    subtitle: '交替穿梭与速咏',
    color: '#6CE0B3',
  },
  delayed_sigil: {
    name: '延迟法阵流',
    subtitle: '地面布阵与控位引爆',
    color: '#56B8F0',
  },
  souls_trump: {
    name: '通用魂系王牌',
    subtitle: '破防处决与高阶博弈',
    color: '#E05A47',
  },
  blood_sacrifice: {
    name: '血祭苦痛流',
    subtitle: '卖血蓄痛与炽血变身',
    color: '#F43F5E',
  },
  sacred_relic_forge: {
    name: '合成圣器流',
    subtitle: '注胚铸器与受击成长',
    color: '#F59E0B',
  },
  sanctuary_cross: {
    name: '圣域十字架流',
    subtitle: '圣碑光环与地形钉刑',
    color: '#34D399',
  },
};

export const CARD_DEFINITIONS = {
  // =========================================================================
  // 15-CARD STARTING DECK DEFINITIONS
  // =========================================================================
  slash: {
    defId: 'slash',
    name: '挥剑',
    category: 'sword',
    archetype: 'starter',
    beats: 1,
    minRange: 1,
    maxRange: 2,
    damage: 6,
    poiseDamage: 1,
    description: '距离 1~2 格，造成 6 伤、1 削韧。触发并消耗当前元素附魔。',
    shortTag: '剑术 · 1~2格',
  },
  thunder_strike: {
    defId: 'thunder_strike',
    name: '雷击',
    category: 'magic',
    archetype: 'starter',
    element: 'thunder',
    beats: 2,
    damage: 14,
    poiseDamage: 3,
    remoteStrike: true,
    description: '第 1 拍蓄力，第 2 拍对指定 2 格天降落雷，无视路径阻挡，造成 14 伤、3 削韧，获雷附魔。',
    shortTag: '魔法·雷 · 2拍',
  },
  fireball: {
    defId: 'fireball',
    name: '火球',
    category: 'magic',
    archetype: 'starter',
    element: 'fire',
    beats: 1,
    minRange: 2,
    maxRange: 4,
    damage: 4,
    poiseDamage: 0,
    burn: 1,
    description: '距离 2~4 格，4 伤、附加 1 层燃烧，获火附魔。',
    shortTag: '魔法·火 · 2~4格',
  },
  water_surge: {
    defId: 'water_surge',
    name: '水流冲击',
    category: 'magic',
    archetype: 'starter',
    element: 'water',
    beats: 1,
    minRange: 1,
    maxRange: 3,
    damage: 4,
    poiseDamage: 1,
    description: '距离 1~3 格，4 伤、1 削韧，获水附魔。',
    shortTag: '魔法·水 · 1~3格',
  },
  gale_blade: {
    defId: 'gale_blade',
    name: '疾风刃',
    category: 'magic',
    archetype: 'starter',
    element: 'wind',
    beats: 1,
    minRange: 2,
    maxRange: 5,
    damage: 4,
    poiseDamage: 0,
    optionalBackstep: true,
    description: '距离 2~5 格，4 伤，命中后可选向后退 1 格，获风附魔。',
    shortTag: '魔法·风 · 2~5格退1',
  },
  earth_spike: {
    defId: 'earth_spike',
    name: '岩刺',
    category: 'magic',
    archetype: 'starter',
    element: 'earth',
    beats: 1,
    minRange: 1,
    maxRange: 2,
    damage: 4,
    poiseDamage: 0,
    shield: 3,
    description: '距离 1~2 格，4 伤、获 3 护盾，获地附魔。',
    shortTag: '魔法·地 · 1~2格',
  },
  roll: {
    defId: 'roll',
    name: '翻滚',
    category: 'action',
    archetype: 'starter',
    beats: 1,
    moveDistance: 2,
    iFrames: true,
    needsDirection: true,
    canPassThrough: true,
    description: '向选定方向移动 2 格，空间足够时可穿过对手并转身，本拍获得无敌帧，免疫攻击伤害与击退。',
    shortTag: '动作 · 2格穿身无敌',
  },
  dash_step: {
    defId: 'dash_step',
    name: '疾步突进',
    category: 'action',
    archetype: 'starter',
    beats: 1,
    moveDistance: 3,
    needsDirection: true,
    canPassThrough: true,
    description: '向左或向右疾步移动最多 3 格，空间足够时可穿过对手并转身。',
    shortTag: '动作 · 左右3格穿身',
  },
  shield_guard: {
    defId: 'shield_guard',
    name: '剑盾格挡',
    category: 'stance',
    archetype: 'starter',
    beats: 1,
    shield: 8,
    knockbackImmune: true,
    description: '获得 8 点护盾，且本拍免疫击退。',
    shortTag: '姿态 · 8盾免击退',
  },
  parry_stance: {
    defId: 'parry_stance',
    name: '弹反架势',
    category: 'stance',
    archetype: 'starter',
    beats: 1,
    parry: true,
    description: '本拍受近战攻击时免伤并反扣对手 3 韧性。',
    shortTag: '姿态 · 弹反3韧',
  },

  // =========================================================================
  // 12-CARD ADVANCED REWARD POOL (3-PICK-1)
  // =========================================================================
  // 流派一：元素附魔流
  arcane_greatslash: {
    defId: 'arcane_greatslash',
    name: '魔剑重斩',
    category: 'sword',
    archetype: 'enchant_burst',
    beats: 2,
    minRange: 1,
    maxRange: 2,
    damage: 12,
    poiseDamage: 2,
    moveDistance: 1,
    towardTarget: true,
    doubleEnchantEffect: true,
    description: '第 1 拍蓄力，第 2 拍向前迈 1 格并斩击 1~2 格造成 12 伤、2 削韧；若触发元素附魔，附魔效果翻倍。',
    shortTag: '剑术 · 2拍进1双倍附魔',
  },
  stormfire_weave: {
    defId: 'stormfire_weave',
    name: '雷火交织',
    category: 'magic',
    archetype: 'enchant_burst',
    element: 'thunder',
    dualElements: ['thunder', 'fire'],
    beats: 1,
    minRange: 2,
    maxRange: 4,
    damage: 6,
    poiseDamage: 0,
    description: '距离 2~4 格造成 6 伤，使下一次剑术同时触发雷与火双重附魔。',
    shortTag: '魔法·雷火 · 2~4格',
  },
  poise_earthshatter: {
    defId: 'poise_earthshatter',
    name: '霸体裂地斩',
    category: 'sword',
    archetype: 'enchant_burst',
    beats: 2,
    minRange: 1,
    maxRange: 2,
    damage: 10,
    poiseDamage: 2,
    moveDistance: 2,
    towardTarget: true,
    enchantSuperArmorAndPoise: true,
    description: '第 1 拍蓄力，第 2 拍突进 2 格斩击 1~2 格造成 10 伤、2 削韧；带附魔时蓄力霸体且额外 +2 削韧。',
    shortTag: '剑术 · 2拍霸体突斩',
  },

  // 流派二：剑魔连携流
  blink_gale_flash: {
    defId: 'blink_gale_flash',
    name: '瞬步魔闪',
    category: 'magic',
    archetype: 'spellblade_tempo',
    element: 'wind',
    beats: 1,
    minRange: 1,
    maxRange: 3,
    damage: 5,
    poiseDamage: 0,
    comboFromSwordBackstepDraw: true,
    description: '距离 1~3 格造成 5 伤并获风附魔；若上一拍打出剑术，额外向后跳 2 格且下回合多抽 1 张牌。',
    shortTag: '魔法·风 · 剑后退2抽1',
  },
  starfall_thrust: {
    defId: 'starfall_thrust',
    name: '追星突刺',
    category: 'sword',
    archetype: 'spellblade_tempo',
    beats: 1,
    minRange: 1,
    maxRange: 2,
    damage: 7,
    poiseDamage: 1,
    moveDistance: 2,
    towardTarget: true,
    comboFromMagicBonusAndIFrames: true,
    description: '朝目标突进 2 格造成 7 伤、1 削韧；若上一拍打出魔法，额外 +5 伤且本拍自带无敌帧。',
    shortTag: '剑术 · 魔后+5伤无敌',
  },
  arcane_quickcast: {
    defId: 'arcane_quickcast',
    name: '魔导速咏',
    category: 'magic',
    archetype: 'spellblade_tempo',
    element: 'thunder',
    beats: 1,
    minRange: 2,
    maxRange: 5,
    damage: 6,
    poiseDamage: 0,
    comboFromSwordQuickcast: true,
    description: '距离 2~5 格造成 6 伤并获雷附魔；若上一拍打出剑术，本回合下一张 2 拍卡压缩为 1 拍瞬发。',
    shortTag: '魔法·雷 · 2拍压缩1拍',
  },

  // 流派三：延迟法阵流
  frost_sigil: {
    defId: 'frost_sigil',
    name: '凛霜法阵',
    category: 'magic',
    archetype: 'delayed_sigil',
    element: 'water',
    beats: 1,
    placesTrap: 'frost_sigil',
    trapMinDist: 1,
    trapMaxDist: 4,
    description: '获水附魔，在前方 1~4 格埋下法阵；2 拍后引爆，对该格及左右相邻 1 格造成 12 伤、3 削韧。',
    shortTag: '魔法·水 · 2拍后爆12伤',
  },
  ember_mine: {
    defId: 'ember_mine',
    name: '炽炎地雷',
    category: 'magic',
    archetype: 'delayed_sigil',
    element: 'fire',
    beats: 1,
    placesTrap: 'ember_mine',
    trapMinDist: 0,
    trapMaxDist: 2,
    description: '获火附魔，在脚下或前方 1~2 格放置印记；敌人踏入或被击退/拉入即爆，10 伤、1 削韧、3 燃烧并截停移动。',
    shortTag: '魔法·火 · 踏入爆10伤1韧',
  },
  gravity_wave: {
    defId: 'gravity_wave',
    name: '引力剑气',
    category: 'sword',
    archetype: 'delayed_sigil',
    beats: 1,
    minRange: 1,
    maxRange: 4,
    damage: 6,
    poiseDamage: 1,
    pullDistance: 2,
    description: '距离 1~4 格造成 6 伤、1 削韧，并将目标朝自己拉近 2 格。',
    shortTag: '剑术 · 1~4格拉近2格',
  },

  // 通用魂系王牌
  fatal_riposte: {
    defId: 'fatal_riposte',
    name: '致命处决',
    category: 'sword',
    archetype: 'souls_trump',
    beats: 1,
    minRange: 1,
    maxRange: 2,
    damage: 8,
    poiseDamage: 1,
    staggerExecuteBaseDamage: 24,
    description: '距离 1~2 格造成 8 伤；若目标处于破防状态，基础伤害提升至 24 点。',
    shortTag: '剑术 · 破防24基础伤',
  },
  shadow_vault: {
    defId: 'shadow_vault',
    name: '暗影翻越',
    category: 'action',
    archetype: 'souls_trump',
    beats: 1,
    iFrames: true,
    vaultBehind: true,
    vaultBehindMaxRange: 2,
    nextAttackDamageBonus: 4,
    description: '距离 1~2 格内翻越到目标背后 1 格，本拍获得无敌帧，并使本回合下一次攻击伤害 +4。',
    shortTag: '动作 · 1~2格绕背+4伤',
  },
  stonewall_counter: {
    defId: 'stonewall_counter',
    name: '岩壁反震',
    rarity: 'common',
    category: 'stance',
    archetype: 'souls_trump',
    beats: 1,
    shield: 10,
    stonewallCounter: true,
    description: '获得 10 点护盾；若本拍受到近战攻击，将对手击退 2 格并反伤 6 点。',
    shortTag: '姿态 · 10盾反震退2',
  },

  // =========================================================================
  // 新增 18 张进阶卡牌（与原有 12 张共同构成 30 张奖励池）
  // =========================================================================
  // --- 元素附魔流扩充 ---
  earthshatter_shield: {
    defId: 'earthshatter_shield',
    name: '地裂重盾',
    rarity: 'common',
    category: 'magic',
    archetype: 'enchant_burst',
    element: 'earth',
    beats: 1,
    minRange: 1,
    maxRange: 2,
    damage: 5,
    poiseDamage: 1,
    shield: 7,
    knockbackImmune: true,
    description: '距离 1~2 格造成 5 伤、1 削韧，获得 7 护盾与地附魔；本拍免疫击退。',
    shortTag: '魔法·地 · 5伤7盾免退',
  },
  cold_surge: {
    defId: 'cold_surge',
    name: '寒潮涌动',
    rarity: 'common',
    category: 'magic',
    archetype: 'enchant_burst',
    element: 'water',
    beats: 1,
    minRange: 1,
    maxRange: 4,
    damage: 6,
    poiseDamage: 1,
    knockback: 2,
    description: '距离 1~4 格造成 6 伤、1 削韧，击退目标 2 格并获水附魔。',
    shortTag: '魔法·水 · 6伤击退2',
  },
  ember_followup: {
    defId: 'ember_followup',
    name: '余烬追斩',
    rarity: 'common',
    category: 'sword',
    archetype: 'enchant_burst',
    beats: 1,
    minRange: 1,
    maxRange: 2,
    damage: 6,
    poiseDamage: 1,
    bonusVsBurningDamage: 6,
    bonusVsBurningBurn: 2,
    description: '距离 1~2 格造成 6 伤、1 削韧；若目标处于燃烧状态，额外 +6 伤并续加 2 层燃烧。',
    shortTag: '剑术 · 燃敌+6伤+2燃',
  },
  elemental_resonance: {
    defId: 'elemental_resonance',
    name: '元素共鸣',
    rarity: 'rare',
    category: 'power',
    archetype: 'enchant_burst',
    beats: 2,
    exhaust: true,
    activatesElementalResonance: true,
    description:
      '第 1 拍蓄力，第 2 拍生效并消耗：本场战斗中附魔不会因攻击消失，且不同元素附魔可共存。',
    shortTag: '能力·消耗 · 2拍永久共存',
  },
  storm_sword_dance: {
    defId: 'storm_sword_dance',
    name: '风暴剑舞',
    rarity: 'rare',
    category: 'sword',
    archetype: 'enchant_burst',
    beats: 2,
    minRange: 1,
    maxRange: 2,
    damage: 14,
    poiseDamage: 2,
    twoBeatDualStrike: true,
    beat1Damage: 6,
    beat1PoiseDamage: 1,
    beat2Damage: 8,
    beat2PoiseDamage: 1,
    beat1MinRange: 1,
    beat1MaxRange: 2,
    beat2MinRange: 1,
    beat2MaxRange: 2,
    description: '第 1 拍 6 伤 1 削韧，第 2 拍 8 伤 1 削韧；带附魔时两段皆触发附魔。',
    shortTag: '剑术 · 2拍双段触附魔',
  },

  // --- 剑魔连携流扩充 ---
  swallow_return: {
    defId: 'swallow_return',
    name: '燕返剑闪',
    rarity: 'common',
    category: 'sword',
    archetype: 'spellblade_tempo',
    beats: 1,
    minRange: 1,
    maxRange: 2,
    damage: 7,
    poiseDamage: 1,
    comboFromMagicBackstepDraw: true,
    description: '距离 1~2 格造成 7 伤、1 削韧；若上一拍打出魔法，后撤 1 格且下回合多抽 1 张牌。',
    shortTag: '剑术 · 魔后退1抽1',
  },
  gale_cascade: {
    defId: 'gale_cascade',
    name: '疾风连咏',
    rarity: 'common',
    category: 'magic',
    archetype: 'spellblade_tempo',
    element: 'wind',
    beats: 1,
    minRange: 2,
    maxRange: 5,
    damage: 5,
    poiseDamage: 0,
    optionalStepDir: true,
    comboFromSwordDoubleDamageAndStep: true,
    description: '距离 2~5 格造成 5 伤并获风附魔；若上一拍打出剑术，伤害翻倍至 10 伤，且可选前迈或后退 1 格。',
    shortTag: '魔法·风 · 剑后双倍移1',
  },
  stone_riposte: {
    defId: 'stone_riposte',
    name: '岩盾反刺',
    rarity: 'common',
    category: 'sword',
    archetype: 'spellblade_tempo',
    beats: 1,
    minRange: 1,
    maxRange: 2,
    damage: 6,
    poiseDamage: 1,
    comboFromMagicShield: 8,
    description: '距离 1~2 格造成 6 伤、1 削韧；若上一拍打出魔法，额外获得 8 点护盾。',
    shortTag: '剑术 · 魔后+8护盾',
  },
  luminous_step: {
    defId: 'luminous_step',
    name: '流光踏步',
    rarity: 'common',
    category: 'action',
    archetype: 'spellblade_tempo',
    beats: 1,
    moveDistance: 2,
    needsDirection: true,
    canPassThrough: true,
    preservesComboChain: true,
    bonusDrawOnPlay: 1,
    description: '左/右移动 2 格，可穿身并转身；不中断上一拍的剑/魔连携记录，且下回合多抽 1 张牌。',
    shortTag: '动作 · 2格续连携抽1',
  },
  dual_spellblade: {
    defId: 'dual_spellblade',
    name: '魔剑双流',
    rarity: 'rare',
    category: 'sword',
    archetype: 'spellblade_tempo',
    beats: 2,
    minRange: 1,
    maxRange: 3,
    damage: 17,
    poiseDamage: 3,
    twoBeatDualStrike: true,
    dualBeatSwordMagic: true,
    beat1Damage: 8,
    beat1PoiseDamage: 1,
    beat1MinRange: 1,
    beat1MaxRange: 2,
    beat2Damage: 9,
    beat2PoiseDamage: 2,
    beat2MinRange: 1,
    beat2MaxRange: 3,
    description:
      '第 1 拍 1~2 格剑斩造成 8 伤、1 削韧，视作剑术；第 2 拍 1~3 格魔导波造成 9 伤、2 削韧，视作魔法并自动触发连携。',
    shortTag: '剑/魔 · 2拍双流连携',
  },

  // --- 延迟法阵流扩充 ---
  bulwark_stone_sigil: {
    defId: 'bulwark_stone_sigil',
    name: '磐石壁垒阵',
    rarity: 'common',
    category: 'magic',
    archetype: 'delayed_sigil',
    element: 'earth',
    beats: 1,
    placesTrap: 'bulwark_stone_sigil',
    trapMinDist: 1,
    trapMaxDist: 3,
    description: '获地附魔并在前方 1~3 格升起持续 2 回合的石阵；阻挡敌人移入该格，撞上受 8 伤 2 削韧并震碎石阵。',
    shortTag: '魔法·地 · 1~3格阻敌石阵',
  },
  sky_thunder_sigil: {
    defId: 'sky_thunder_sigil',
    name: '天雷引阵',
    rarity: 'common',
    category: 'magic',
    archetype: 'delayed_sigil',
    element: 'thunder',
    beats: 1,
    placesTrap: 'sky_thunder_sigil',
    trapMinDist: 1,
    trapMaxDist: 4,
    description: '获雷附魔并在前方 1~4 格布阵；2 拍后引爆，对阵心造成 15 伤、3 削韧。',
    shortTag: '魔法·雷 · 2拍后爆15伤',
  },
  gale_vortex_sigil: {
    defId: 'gale_vortex_sigil',
    name: '聚风漩涡',
    rarity: 'common',
    category: 'magic',
    archetype: 'delayed_sigil',
    element: 'wind',
    beats: 1,
    placesTrap: 'gale_vortex_sigil',
    trapMinDist: 1,
    trapMaxDist: 5,
    description: '获风附魔并在前方 1~5 格布阵；1 拍后触发，对阵心及左右 1 格造成 6 伤并将敌人拉向阵心 1 格。',
    shortTag: '魔法·风 · 1拍后聚风拉1',
  },
  sigil_resonance: {
    defId: 'sigil_resonance',
    name: '阵律共鸣',
    rarity: 'rare',
    category: 'magic',
    archetype: 'delayed_sigil',
    beats: 1,
    detonatesAllSigilsAndResonates: true,
    resonanceDamage: 10,
    resonancePoiseDamage: 2,
    description:
      '全场生效：立刻引爆场上未爆的我方延迟法阵与地雷；本回合内曾布下过法阵/地雷的所有格子，各降下 10 伤、2 削韧的共鸣冲击。',
    shortTag: '魔法·无 · 全场瞬爆共鸣',
  },

  // --- 通用魂系王牌扩充 ---
  armor_breaker_thrust: {
    defId: 'armor_breaker_thrust',
    name: '碎甲突刺',
    rarity: 'common',
    category: 'sword',
    archetype: 'souls_trump',
    beats: 1,
    minRange: 1,
    maxRange: 2,
    damage: 5,
    poiseDamage: 3,
    shredShieldBeforeHit: 10,
    description: '距离 1~2 格造成 5 伤、3 削韧；命中前先击碎目标 10 点护盾。',
    shortTag: '剑术 · 碎10盾3削韧',
  },
  ironwall_crush: {
    defId: 'ironwall_crush',
    name: '铁壁重压',
    rarity: 'common',
    category: 'stance',
    archetype: 'souls_trump',
    beats: 1,
    minRange: 1,
    maxRange: 2,
    shield: 12,
    ironwallShieldCrush: true,
    description: '获得 12 护盾；若本拍末仍有剩余护盾，对前方 1~2 格造成等量护盾值伤害。',
    shortTag: '姿态 · 12盾余盾反压',
  },
  poised_ready: {
    defId: 'poised_ready',
    name: '蓄势待发',
    rarity: 'common',
    category: 'action',
    archetype: 'souls_trump',
    beats: 1,
    poiseRecoverOnPlay: 2,
    bonusDrawOnPlay: 2,
    nextAttackDamageBonus: 4,
    description: '回复 2 点自身韧性，下回合多抽 2 张牌，且本回合下一张攻击牌伤害 +4。',
    shortTag: '动作 · 回2韧抽2+4伤',
  },
  desperate_parry: {
    defId: 'desperate_parry',
    name: '绝境弹反',
    rarity: 'rare',
    category: 'stance',
    archetype: 'souls_trump',
    beats: 1,
    parry: true,
    parryPoiseDamage: 2,
    desperateParryThreshold: 0.5,
    desperateParryBonusPoise: 2,
    desperateParryCounterDamage: 12,
    description:
      '本拍受近战攻击时免伤并反扣对手 2 韧性；若当前生命值 ≤ 50%，额外反扣 2 韧性并立刻反击造成 12 点伤害。',
    shortTag: '姿态 · 半血弹反4韧12伤',
  },

  // =========================================================================
  // 奇遇专属卡牌（5 张，不进入常规 30 张奖励池）
  // =========================================================================
  snowman_helmet: {
    defId: 'snowman_helmet',
    name: '雪人铁盔',
    rarity: 'event',
    category: 'stance',
    archetype: 'souls_trump',
    beats: 1,
    allDamageImmune: true,
    knockbackImmune: true,
    dazeAttackerNextBeat: true,
    description:
      '本拍免疫一切伤害与击退；若敌人本拍攻击了你，会因这枚熟悉的头盔发愣，直接取消其下一拍行动。',
    shortTag: '姿态 · 全免伤震慑下拍',
  },
  abyssal_sever: {
    defId: 'abyssal_sever',
    name: '深渊断界',
    rarity: 'event',
    category: 'magic',
    archetype: 'souls_trump',
    beats: 1,
    darkMagic: true,
    abyssalDoubleDamageNoShieldHeal: true,
    description: '全场生效：本回合敌我双方无法获得护盾、无法回血，且受到的一切伤害翻倍。',
    shortTag: '魔法·暗 · 全场禁盾禁疗双倍伤',
  },
  forged_spellblade: {
    defId: 'forged_spellblade',
    name: '锻合魔刃',
    rarity: 'event',
    category: 'sword',
    archetype: 'spellblade_tempo',
    beats: 1,
    minRange: 1,
    maxRange: 2,
    damage: 10,
    poiseDamage: 1,
    forgedSpellblade: true,
    description: '同时视作剑术与魔法，伤害取锻合双卡之和的八成，并附带原魔法的元素附魔与特效。',
    shortTag: '剑/魔 · 定制锻合魔刃',
  },
  crow_storm: {
    defId: 'crow_storm',
    name: '鸦群风暴',
    rarity: 'event',
    category: 'magic',
    archetype: 'spellblade_tempo',
    element: 'wind',
    beats: 1,
    damage: 8,
    poiseDamage: 1,
    allBoardAttack: true,
    scrambleEnemyPosition: true,
    description: '获风附魔并席卷全场九格，造成 8 伤、1 削韧，并随机打乱敌人所处位置。',
    shortTag: '魔法·风 · 全场8伤乱位',
  },
  azure_thunder_cleave: {
    defId: 'azure_thunder_cleave',
    name: '苍雷断空',
    rarity: 'event',
    category: 'sword',
    archetype: 'enchant_burst',
    beats: 2,
    minRange: 1,
    maxRange: 5,
    damage: 16,
    poiseDamage: 2,
    thunderIgnoreShieldBonusPoise: 2,
    description:
      '第 1 拍蓄力，第 2 拍斩出贯穿 1~5 格的直线雷斩，造成 16 伤、2 削韧；若带雷附魔则无视护盾并额外 +2 削韧。',
    shortTag: '剑术 · 2拍1~5格破盾雷斩',
  },
  ...BLOOD_NUN_CARD_DEFINITIONS,
} as Record<CardDefId, CardDefinition>;

export const ADVANCED_REWARD_POOL: CardDefId[] = [
  // Original 12
  'arcane_greatslash',
  'stormfire_weave',
  'poise_earthshatter',
  'blink_gale_flash',
  'starfall_thrust',
  'arcane_quickcast',
  'frost_sigil',
  'ember_mine',
  'gravity_wave',
  'fatal_riposte',
  'shadow_vault',
  'stonewall_counter',
  // New 18 (30 total)
  'earthshatter_shield',
  'cold_surge',
  'ember_followup',
  'elemental_resonance',
  'storm_sword_dance',
  'swallow_return',
  'gale_cascade',
  'stone_riposte',
  'luminous_step',
  'dual_spellblade',
  'bulwark_stone_sigil',
  'sky_thunder_sigil',
  'gale_vortex_sigil',
  'sigil_resonance',
  'armor_breaker_thrust',
  'ironwall_crush',
  'poised_ready',
  'desperate_parry',
];

export const RARE_REWARD_POOL: CardDefId[] = ADVANCED_REWARD_POOL.filter(
  (id) => CARD_DEFINITIONS[id].rarity === 'rare'
);

export function getRewardPoolForHero(heroId: HeroId = 'spellblade'): CardDefId[] {
  return heroId === 'blood_nun' ? BLOOD_NUN_REWARD_POOL : ADVANCED_REWARD_POOL;
}

export function getRareRewardPoolForHero(heroId: HeroId = 'spellblade'): CardDefId[] {
  return heroId === 'blood_nun' ? BLOOD_NUN_RARE_REWARD_POOL : RARE_REWARD_POOL;
}

export const STARTING_DECK_RECIPE: Array<{ defId: CardDefId; count: number }> = [
  { defId: 'slash', count: 5 },
  { defId: 'thunder_strike', count: 1 },
  { defId: 'fireball', count: 1 },
  { defId: 'water_surge', count: 1 },
  { defId: 'gale_blade', count: 1 },
  { defId: 'earth_spike', count: 1 },
  { defId: 'roll', count: 2 },
  { defId: 'dash_step', count: 1 },
  { defId: 'shield_guard', count: 1 },
  { defId: 'parry_stance', count: 1 },
];

export function buildStartingDeck(heroId: HeroId = 'spellblade'): CardInstance[] {
  const recipe =
    heroId === 'blood_nun' ? BLOOD_NUN_STARTING_DECK_RECIPE : STARTING_DECK_RECIPE;
  const deck: CardInstance[] = [];
  let seq = 1;
  for (const entry of recipe) {
    for (let i = 0; i < entry.count; i++) {
      deck.push({
        instanceId: `${entry.defId}_${seq++}`,
        defId: entry.defId,
      });
    }
  }
  return deck;
}

/**
 * Returns the effective CardDefinition for a card, applying `+` upgrade stats when `upgraded` is true.
 * Supports explicit `upgradeOverride` on any card in CARD_DEFINITIONS, plus an automatic fallback
 * formula so every card in the 40-card catalog automatically works with Bonfire upgrades.
 */
export function getEffectiveCardDef(defId: CardDefId, upgraded?: boolean): CardDefinition {
  const base = CARD_DEFINITIONS[defId];
  if (!upgraded) return base;

  if (base.upgradeOverride) {
    return {
      ...base,
      ...base.upgradeOverride,
      name: base.upgradeOverride.name ?? `${base.name}+`,
    };
  }

  const upgradedDef: CardDefinition = {
    ...base,
    name: `${base.name}+`,
  };

  if (base.activatesElementalResonance) {
    upgradedDef.shield = (base.shield ?? 0) + 8;
    upgradedDef.description =
      '第 1 拍蓄力，第 2 拍生效（消耗）并获 8 护盾：本场战斗中附魔不会因攻击消失，且不同元素附魔可共存。';
    upgradedDef.shortTag = '能力·消耗 · 2拍8盾共存';
    return upgradedDef;
  }

  if (base.twoBeatDualStrike) {
    upgradedDef.beat1Damage = (base.beat1Damage ?? 6) + 2;
    upgradedDef.beat2Damage = (base.beat2Damage ?? 8) + 2;
    upgradedDef.damage = upgradedDef.beat1Damage + upgradedDef.beat2Damage;
    upgradedDef.description = `${base.description}（强化：两段伤害各 +2）`;
    return upgradedDef;
  }

  if (base.detonatesAllSigilsAndResonates) {
    upgradedDef.resonanceDamage = (base.resonanceDamage ?? 10) + 4;
    upgradedDef.description = `全场生效：立刻引爆场上未爆的我方延迟法阵与地雷；本回合内曾布下过法阵/地雷的所有格子，各降下 ${upgradedDef.resonanceDamage} 伤、2 削韧的共鸣冲击。`;
    return upgradedDef;
  }

  if (base.staggerExecuteBaseDamage !== undefined) {
    upgradedDef.damage = (base.damage ?? 0) + 3;
    upgradedDef.staggerExecuteBaseDamage = base.staggerExecuteBaseDamage + 6;
    upgradedDef.description = `距离 ${base.minRange}~${base.maxRange} 格造成 ${upgradedDef.damage} 伤；若目标处于破防状态，基础伤害提升至 ${upgradedDef.staggerExecuteBaseDamage} 点。`;
    return upgradedDef;
  }

  if (base.placesTrap === 'frost_sigil') {
    upgradedDef.description =
      '获水附魔，在前方 1~4 格埋下强化法阵；2 拍后引爆，对该格及左右相邻 1 格造成 16 伤、4 削韧。';
    upgradedDef.shortTag = '魔法·水 · 2拍后爆16伤';
    return upgradedDef;
  }

  if (base.placesTrap === 'ember_mine') {
    upgradedDef.description =
      '获火附魔，在脚下或前方 1~2 格放置强化印记；敌人踏入或被击退/拉入即爆，14 伤、2 削韧、4 燃烧并截停移动。';
    upgradedDef.shortTag = '魔法·火 · 踏入爆14伤2韧';
    return upgradedDef;
  }

  if (base.placesTrap === 'bulwark_stone_sigil') {
    upgradedDef.description =
      '获地附魔并在前方 1~3 格升起强化石阵（持续 2 回合）；阻挡敌人移入该格，撞上受 12 伤 3 削韧并震碎石阵。';
    upgradedDef.shortTag = '魔法·地 · 撞碎12伤3韧';
    return upgradedDef;
  }

  if (base.placesTrap === 'sky_thunder_sigil') {
    upgradedDef.description =
      '获雷附魔并在前方 1~4 格布阵；2 拍后引爆，对阵心造成 19 伤、4 削韧。';
    upgradedDef.shortTag = '魔法·雷 · 2拍后爆19伤';
    return upgradedDef;
  }

  if (base.placesTrap === 'gale_vortex_sigil') {
    upgradedDef.description =
      '获风附魔并在前方 1~5 格布阵；1 拍后触发，对阵心及左右 1 格造成 9 伤并将敌人拉向阵心 1 格。';
    upgradedDef.shortTag = '魔法·风 · 1拍后爆9伤拉1';
    return upgradedDef;
  }

  if (base.parry) {
    upgradedDef.shield = (base.shield ?? 0) + 4;
    if (base.parryHealAmount !== undefined) {
      upgradedDef.parryHealAmount = base.parryHealAmount + 3;
      upgradedDef.description = `获得 4 点护盾；本拍受近战攻击时免伤、反扣对手 3 韧性并回复 ${upgradedDef.parryHealAmount} 点生命。`;
      upgradedDef.shortTag = `姿态 · 4盾弹反回${upgradedDef.parryHealAmount}`;
    } else if (base.desperateParryCounterDamage !== undefined) {
      upgradedDef.desperateParryCounterDamage = base.desperateParryCounterDamage + 4;
      upgradedDef.description = `获得 4 护盾；受近战攻击免伤反扣 2 韧性；生命 ≤ 50% 时额外反扣 2 韧并反击 ${upgradedDef.desperateParryCounterDamage} 伤。`;
      upgradedDef.shortTag = `姿态 · 4盾绝境${upgradedDef.desperateParryCounterDamage}伤`;
    } else {
      upgradedDef.description = '获得 4 点护盾；本拍受近战攻击时免伤并反扣对手 3 韧性。';
      upgradedDef.shortTag = '姿态 · 4盾弹反3韧';
    }
    return upgradedDef;
  }

  // Blood Nun heal-only / utility cards
  if (base.heal && (!base.damage || base.damage === 0)) {
    upgradedDef.heal = base.heal + 3;
    upgradedDef.description = `${base.description}（强化：基础回血 +3，共 ${upgradedDef.heal} 点）`;
    return upgradedDef;
  }
  if (base.bloodHoningTicks) {
    upgradedDef.bloodHoningTicks = base.bloodHoningTicks + 1;
    upgradedDef.description = `对自己造成 1 点伤害，重复 ${upgradedDef.bloodHoningTicks} 次（强化：多触发 1 次受伤计数）。`;
    return upgradedDef;
  }
  if (base.placesCross && (!base.damage || base.damage === 0)) {
    upgradedDef.shield = (base.shield ?? 0) + 5;
    upgradedDef.description = `${base.description}（强化：插碑同时获得 5 点护盾）`;
    return upgradedDef;
  }

  if (base.vaultBehind) {
    upgradedDef.nextAttackDamageBonus = (base.nextAttackDamageBonus ?? 0) + 3;
    upgradedDef.description = `距离 1~2 格内翻越到目标背后 1 格，本拍获得无敌帧，并使本回合下一次攻击伤害 +${upgradedDef.nextAttackDamageBonus}。`;
    upgradedDef.shortTag = `动作 · 绕背+${upgradedDef.nextAttackDamageBonus}伤`;
    return upgradedDef;
  }

  if (base.poiseRecoverOnPlay !== undefined) {
    upgradedDef.nextAttackDamageBonus = (base.nextAttackDamageBonus ?? 4) + 3;
    upgradedDef.shield = (base.shield ?? 0) + 4;
    upgradedDef.description = `回复 ${base.poiseRecoverOnPlay} 点韧性，获 4 护盾，下回合多抽 ${base.bonusDrawOnPlay ?? 2} 张牌，且本回合下张攻击牌伤害 +${upgradedDef.nextAttackDamageBonus}。`;
    return upgradedDef;
  }

  if (base.stonewallCounter) {
    upgradedDef.shield = (base.shield ?? 0) + 4;
    upgradedDef.description = `获得 ${upgradedDef.shield} 点护盾；若本拍受到近战攻击，将对手击退 2 格并反伤 9 点。`;
    upgradedDef.shortTag = `姿态 · ${upgradedDef.shield}盾反震`;
    return upgradedDef;
  }

  if (base.damage !== undefined && base.damage > 0) {
    const dmgBonus = base.beats === 2 ? 4 : 3;
    upgradedDef.damage = base.damage + dmgBonus;
    if (base.burn && base.burn > 0) {
      upgradedDef.burn = base.burn + 1;
    }
    if (base.shield && base.shield > 0) {
      upgradedDef.shield = base.shield + 2;
    }
    if (base.comboFromMagicShield && base.comboFromMagicShield > 0) {
      upgradedDef.comboFromMagicShield = base.comboFromMagicShield + 3;
    }
    const extras: string[] = [`伤害 +${dmgBonus}`];
    if (upgradedDef.burn && base.burn && upgradedDef.burn > base.burn) extras.push('燃烧 +1');
    if (upgradedDef.shield && base.shield && upgradedDef.shield > base.shield) extras.push('护盾 +2');
    if (
      upgradedDef.comboFromMagicShield &&
      base.comboFromMagicShield &&
      upgradedDef.comboFromMagicShield > base.comboFromMagicShield
    ) {
      extras.push('连携护盾 +3');
    }
    upgradedDef.description = `${base.description}（强化：${extras.join('、')}）`;
    return upgradedDef;
  }

  if (base.shield !== undefined && base.shield > 0) {
    upgradedDef.shield = base.shield + 4;
    upgradedDef.description = `${base.description}（强化：护盾 +4，共 ${upgradedDef.shield} 点）`;
    return upgradedDef;
  }

  // Movement/action fallback (e.g., roll, dash_step, luminous_step, snowman_helmet, abyssal_sever)
  if (base.dazeAttackerNextBeat) {
    upgradedDef.shield = (base.shield ?? 0) + 5;
    upgradedDef.description = `${base.description}（强化：同时获得 5 点护盾）`;
    return upgradedDef;
  }
  if (base.abyssalDoubleDamageNoShieldHeal) {
    upgradedDef.bonusDrawOnPlay = (base.bonusDrawOnPlay ?? 0) + 1;
    upgradedDef.description = `${base.description}（强化：下回合多抽 1 张牌）`;
    return upgradedDef;
  }
  upgradedDef.shield = (base.shield ?? 0) + 4;
  upgradedDef.description = `${base.description}（强化：动作同时获得 4 点护盾）`;
  return upgradedDef;
}

/**
 * Returns the effective CardDefinition for a specific CardInstance, incorporating:
 * - `+` Bonfire upgrades
 * - Custom `forgedMeta` from the Ghost Forge event
 * - Live `SacredRelicState` stats for `bloodforged_sacred_relic`
 * - Instance `bonusDamage` (e.g., Frenzied Slash +3, Golden Dust +5 on 2-beat cards)
 * - Instance `frenzied` / `mirrorCursed` labels and self-damage notes
 */
export function getEffectiveCardForInstance(
  card: CardInstance,
  sacredRelic?: SacredRelicState | null
): CardDefinition {
  const base = getEffectiveCardDef(card.defId, card.upgraded);
  let def: CardDefinition = { ...base };

  if (def.isSacredRelicCard && sacredRelic) {
    const stats = computeSacredRelicStats(sacredRelic, card.upgraded);
    def = {
      ...def,
      damage: stats.damage,
      poiseDamage: stats.poiseDamage,
      minRange: stats.minRange,
      maxRange: stats.maxRange,
      knockback: stats.knockback > 0 ? stats.knockback : undefined,
      shortTag: `圣器 · ${stats.minRange}~${stats.maxRange}格 ${stats.damage}伤 ${stats.poiseDamage}韧`,
      description: `距离 ${stats.minRange}~${stats.maxRange} 格造成 ${stats.damage} 伤、${stats.poiseDamage} 削韧${
        stats.ignoreShield ? '（无视护盾）' : ''
      }${stats.knockback > 0 ? `、击退 ${stats.knockback} 格` : ''}${
        stats.healOnCast > 0 ? `、回 ${stats.healOnCast} 血` : ''
      }${stats.bonusDrawNextTurn > 0 ? `、下回合+${stats.bonusDrawNextTurn}抽` : ''}${
        stats.painGainOnCast > 0 ? `、+${stats.painGainOnCast}苦痛` : ''
      }。当前铭刻：${stats.componentSummary}。`,
    };
  }

  if (card.forgedMeta) {
    const m = card.forgedMeta;
    const upDmg = card.upgraded ? 3 : 0;
    const fxParts: string[] = [];
    if (m.selfDamage) fxParts.push(`自残${m.selfDamage}血`);
    if (m.heal) fxParts.push(`回${m.heal}血`);
    if (m.dualElements && m.dualElements.length > 0) {
      fxParts.push(`获${m.dualElements.map((e) => ELEMENT_META[e].name).join('')}附魔`);
    } else if (m.element) {
      fxParts.push(`获${ELEMENT_META[m.element].label}`);
    }
    if (m.burn) fxParts.push(`${m.burn}层燃烧`);
    if (m.knockback) fxParts.push(`击退${m.knockback}格`);
    if (m.shield) fxParts.push(`${m.shield}护盾`);
    if (m.pullDistance) fxParts.push(`拉近${m.pullDistance}格`);
    const dmg = m.damage + upDmg;
    def = {
      ...def,
      name: card.upgraded ? `${m.name}+` : m.name,
      category: m.isBloodForge ? 'blood' : def.category,
      categoryLabel: m.isBloodForge ? '血锻秘器' : undefined,
      damage: dmg,
      poiseDamage: m.poiseDamage,
      minRange: m.minRange,
      maxRange: m.maxRange,
      selfDamage: m.selfDamage,
      heal: m.heal,
      element: m.element,
      dualElements: m.dualElements,
      burn: m.burn,
      knockback: m.knockback,
      shield: m.shield,
      pullDistance: m.pullDistance,
      shortTag: m.isBloodForge
        ? `血锻 · ${m.minRange}~${m.maxRange}格 ${dmg}伤`
        : `剑/魔 · ${m.minRange}~${m.maxRange}格 ${dmg}伤`,
      description: `${
        m.isBloodForge ? '鬼火锻成的血誓秘器。' : '同时视作剑术与魔法。'
      }距离 ${m.minRange}~${m.maxRange} 格造成 ${dmg} 伤、${m.poiseDamage} 削韧${
        fxParts.length > 0 ? `，${fxParts.join('、')}` : ''
      }。`,
    };
  }

  if (card.bonusDamage && card.bonusDamage > 0) {
    if (def.twoBeatDualStrike) {
      const half1 = Math.floor(card.bonusDamage / 2);
      const half2 = card.bonusDamage - half1;
      def = {
        ...def,
        beat1Damage: (def.beat1Damage ?? 0) + half1,
        beat2Damage: (def.beat2Damage ?? 0) + half2,
        damage: (def.damage ?? 0) + card.bonusDamage,
      };
    } else if (def.damage !== undefined) {
      def = {
        ...def,
        damage: def.damage + card.bonusDamage,
      };
    }
  }

  if (card.frenzied && !def.name.startsWith('疯魔·')) {
    def = {
      ...def,
      name: `疯魔·${def.name}`,
      description: `${def.description} 鬼火淬炼：伤害 +${card.bonusDamage ?? 3}，打出扣 ${card.selfDamageOnPlay ?? 1} 血。`,
    };
  } else if (card.bonusDamage && card.bonusDamage > 0 && !card.frenzied) {
    def = {
      ...def,
      description: `${def.description} 金粉淬刃：基础伤害 +${card.bonusDamage}。`,
    };
  }

  if (card.mirrorCursed) {
    def = {
      ...def,
      name: `镜像·${def.name}`,
      description: `${def.description} 冰镜反噬：打出扣除自身 ${card.selfDamageOnPlay ?? 4} 血。`,
    };
  }

  return def;
}

export function getCardUpgradeSummary(defId: CardDefId): string {
  const base = CARD_DEFINITIONS[defId];
  const up = getEffectiveCardDef(defId, true);
  const parts: string[] = [];
  if (base.twoBeatDualStrike) {
    parts.push(
      `两段伤害 ${base.beat1Damage}+${base.beat2Damage}→${up.beat1Damage}+${up.beat2Damage}`
    );
  } else if (up.damage !== undefined && base.damage !== undefined && up.damage > base.damage) {
    parts.push(`伤害 ${base.damage}→${up.damage}`);
  }
  if (
    up.staggerExecuteBaseDamage !== undefined &&
    base.staggerExecuteBaseDamage !== undefined &&
    up.staggerExecuteBaseDamage > base.staggerExecuteBaseDamage
  ) {
    parts.push(`处决 ${base.staggerExecuteBaseDamage}→${up.staggerExecuteBaseDamage}`);
  }
  if (
    up.resonanceDamage !== undefined &&
    base.resonanceDamage !== undefined &&
    up.resonanceDamage > base.resonanceDamage
  ) {
    parts.push(`共鸣伤害 ${base.resonanceDamage}→${up.resonanceDamage}`);
  }
  if (up.burn !== undefined && base.burn !== undefined && up.burn > base.burn) {
    parts.push(`燃烧 ${base.burn}→${up.burn}`);
  }
  if (up.shield !== undefined && up.shield > (base.shield ?? 0)) {
    parts.push(
      base.shield ? `护盾 ${base.shield}→${up.shield}` : `附加护盾 +${up.shield}`
    );
  }
  if (
    up.nextAttackDamageBonus !== undefined &&
    base.nextAttackDamageBonus !== undefined &&
    up.nextAttackDamageBonus > base.nextAttackDamageBonus
  ) {
    parts.push(`下击增伤 +${base.nextAttackDamageBonus}→+${up.nextAttackDamageBonus}`);
  }
  if (
    up.desperateParryCounterDamage !== undefined &&
    base.desperateParryCounterDamage !== undefined &&
    up.desperateParryCounterDamage > base.desperateParryCounterDamage
  ) {
    parts.push(`绝境反伤 ${base.desperateParryCounterDamage}→${up.desperateParryCounterDamage}`);
  }
  if (base.placesTrap === 'frost_sigil') {
    parts.push('爆伤 12→16 · 削韧 3→4');
  } else if (base.placesTrap === 'ember_mine') {
    parts.push('爆伤 10→14 · 削韧 1→2 · 燃烧 3→4');
  } else if (base.placesTrap === 'bulwark_stone_sigil') {
    parts.push('撞碎 8→12伤 · 2→3削韧');
  } else if (base.placesTrap === 'sky_thunder_sigil') {
    parts.push('爆伤 15→19 · 削韧 3→4');
  } else if (base.placesTrap === 'gale_vortex_sigil') {
    parts.push('聚风伤害 6→9');
  } else if (base.stonewallCounter) {
    parts.push('反伤 6→9');
  }
  return parts.length > 0 ? parts.join(' · ') : '属性全面强化';
}

