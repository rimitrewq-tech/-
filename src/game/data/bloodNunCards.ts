import type {
  CardDefId,
  CardDefinition,
  CrossKind,
  SacredComponentId,
  SacredRelicState,
} from '../types';

export const BLOOD_NUN_MAX_HP = 80;
export const BLOOD_NUN_PAIN_MAX = 25;
export const BLOOD_NUN_TRANSFORM_HEAL = 10;
export const BLOOD_NUN_TRANSFORM_WAVE_DAMAGE = 8;
export const BLOOD_NUN_TRANSFORM_WAVE_POISE = 2;
export const BLOOD_NUN_TRANSFORM_WAVE_MAX_RANGE = 3;
export const BLOOD_NUN_TRANSFORM_DAMAGE_BONUS = 5;
export const BLOOD_NUN_TRANSFORM_POISE_BONUS = 1;
export const BLOOD_NUN_TRANSFORM_RANGE_BONUS = 1;
export const BLOOD_NUN_TRANSFORM_LIFESTEAL_RATIO = 0.1;

export const SACRED_COMPONENT_META: Record<
  SacredComponentId,
  { id: SacredComponentId; name: string; short: string; color: string; effect: string }
> = {
  blade: {
    id: 'blade',
    name: '锋刃',
    short: '刃',
    color: '#F87171',
    effect: '圣器基础伤害 +6',
  },
  chalice: {
    id: 'chalice',
    name: '圣杯',
    short: '杯',
    color: '#34D399',
    effect: '打出圣器时回复 10 血',
  },
  thorns: {
    id: 'thorns',
    name: '荆冠',
    short: '荆',
    color: '#FBBF24',
    effect: '圣器无视护盾、削韧 +2 且击退 2 格',
  },
  bell: {
    id: 'bell',
    name: '圣钟',
    short: '钟',
    color: '#A78BFA',
    effect: '攻击范围扩至 1~5 格贯穿，打出时下回合 +1 抽并获 8 点苦痛',
  },
};

export const ALL_SACRED_COMPONENTS: readonly SacredComponentId[] = [
  'blade',
  'chalice',
  'thorns',
  'bell',
];

export const CROSS_KIND_META: Record<
  CrossKind,
  {
    kind: CrossKind;
    name: string;
    short: string;
    baseHp: number;
    turns: number | null;
    color: string;
    auraSummary: string;
  }
> = {
  iron: {
    kind: 'iron',
    name: '铁十字架',
    short: '铁十字',
    baseHp: 15,
    turns: 3,
    color: '#94A3B8',
    auraSummary: '自身及左右1格内自残，拍末回 4 血',
  },
  mercy: {
    kind: 'mercy',
    name: '慈悲十字架',
    short: '慈悲',
    baseHp: 15,
    turns: 3,
    color: '#34D399',
    auraSummary: '自身及左右1格内自残，立刻回双倍血',
  },
  judgment: {
    kind: 'judgment',
    name: '审判十字架',
    short: '审判',
    baseHp: 15,
    turns: 3,
    color: '#F59E0B',
    auraSummary: '每隔 2 拍末对自身及左右1格敌人 5 伤 1 削韧',
  },
  giant: {
    kind: 'giant',
    name: '巨型圣墓碑',
    short: '圣墓碑',
    baseHp: 35,
    turns: null,
    color: '#F43F5E',
    auraSummary: '持续整场 · 自残回双倍血 + 每拍末周围1格 6 伤',
  },
};

export interface ComputedSacredRelicStats {
  damage: number;
  poiseDamage: number;
  minRange: number;
  maxRange: number;
  healOnCast: number;
  ignoreShield: boolean;
  knockback: number;
  bonusDrawNextTurn: number;
  painGainOnCast: number;
  piercing: boolean;
  componentSummary: string;
}

export function computeSacredRelicStats(
  relic?: SacredRelicState | null,
  upgraded?: boolean
): ComputedSacredRelicStats {
  const comps = relic?.components ?? [];
  const bladeCount = comps.filter((c) => c === 'blade').length;
  const chaliceCount = comps.filter((c) => c === 'chalice').length;
  const thornsCount = comps.filter((c) => c === 'thorns').length;
  const bellCount = comps.filter((c) => c === 'bell').length;
  const hitCount = relic?.damageTakenCount ?? 0;
  const mult = relic?.damageMultiplier ?? 1;

  const baseDamage = 12 + bladeCount * 6 + hitCount * 2 + (upgraded ? 4 : 0);
  const damage = baseDamage * mult;
  const poiseDamage = 2 + thornsCount * 2 + Math.floor(hitCount / 3);
  const maxRange = bellCount > 0 ? 5 : 2;
  const healOnCast = chaliceCount * 10;
  const ignoreShield = thornsCount > 0;
  const knockback = thornsCount * 2;
  const bonusDrawNextTurn = bellCount;
  const painGainOnCast = bellCount * 8;
  const piercing = bellCount > 0;

  const parts: string[] = [];
  if (bladeCount > 0) parts.push(`锋刃×${bladeCount}(+${bladeCount * 6}伤)`);
  if (chaliceCount > 0) parts.push(`圣杯×${chaliceCount}(回${healOnCast}血)`);
  if (thornsCount > 0) parts.push(`荆冠×${thornsCount}(破盾/+${thornsCount * 2}韧/退${knockback})`);
  if (bellCount > 0) parts.push(`圣钟×${bellCount}(1~5贯穿/+${bellCount}抽/+${painGainOnCast}痛)`);
  if (hitCount > 0) parts.push(`受击${hitCount}次(+${hitCount * 2}伤/+${Math.floor(hitCount / 3)}韧)`);
  if (mult > 1) parts.push(`解放×${mult}`);

  return {
    damage,
    poiseDamage,
    minRange: 1,
    maxRange,
    healOnCast,
    ignoreShield,
    knockback,
    bonusDrawNextTurn,
    painGainOnCast,
    piercing,
    componentSummary: parts.length > 0 ? parts.join(' · ') : '无注入组件',
  };
}

export function createInitialSacredRelicState(requiredComponents = 3): SacredRelicState {
  return {
    components: [],
    requiredComponents,
    crafted: false,
    damageTakenCount: 0,
    damageMultiplier: 1,
    doubleNextCastThisTurn: false,
  };
}

/**
 * =============================================================================
 * 血誓修女完整卡牌目录（初始 8 种 + 共享翻滚 + 24 张进阶池 + 血铸圣器 + 猩红审罪枪）
 * =============================================================================
 */
export const BLOOD_NUN_CARD_DEFINITIONS: Partial<Record<CardDefId, CardDefinition>> = {
  // ---------------------------------------------------------------------------
  // 一、血誓修女初始卡组（共 15 张 / 9 种，其中翻滚 ×2 与魔剑士共享）
  // ---------------------------------------------------------------------------
  iron_hammer_smite: {
    defId: 'iron_hammer_smite',
    name: '铁锤惩戒',
    heroId: 'blood_nun',
    rarity: 'starter',
    category: 'sword',
    categoryLabel: '近战',
    archetype: 'starter',
    beats: 1,
    minRange: 1,
    maxRange: 2,
    damage: 6,
    poiseDamage: 1,
    description: '距离 1~2 格挥砸重铁战锤，造成 6 点伤害、1 点削韧。',
    shortTag: '近战 · 1~2格 6伤 1韧',
  },
  blood_scourge: {
    defId: 'blood_scourge',
    name: '血祭鞭笞',
    heroId: 'blood_nun',
    rarity: 'starter',
    category: 'blood',
    categoryLabel: '血祭',
    archetype: 'starter',
    beats: 1,
    minRange: 1,
    maxRange: 3,
    selfDamage: 4,
    damage: 11,
    poiseDamage: 2,
    description: '自残 4 点生命并获双倍苦痛，对前方 1~3 格挥出染血荆鞭，造成 11 伤、2 削韧。',
    shortTag: '血祭 · 自残4 · 1~3格11伤',
  },
  bloodforged_maul: {
    defId: 'bloodforged_maul',
    name: '血铸重锤',
    heroId: 'blood_nun',
    rarity: 'starter',
    category: 'blood',
    categoryLabel: '血祭',
    archetype: 'starter',
    beats: 2,
    minRange: 1,
    maxRange: 2,
    selfDamage: 5,
    selfDamageOnBeat1: true,
    chargeSuperArmorBeat1: true,
    damage: 18,
    poiseDamage: 3,
    description: '第 1 拍自残 5 血蓄力并获得霸体；第 2 拍对前方 1~2 格砸下 18 伤、3 削韧。',
    shortTag: '血祭 · 2拍自残5 · 18伤3韧',
  },
  chant_of_agony: {
    defId: 'chant_of_agony',
    name: '苦痛圣咏',
    heroId: 'blood_nun',
    rarity: 'starter',
    category: 'blood',
    categoryLabel: '血祭·回血',
    archetype: 'starter',
    beats: 1,
    selfDamage: 3,
    heal: 8,
    description: '自残 3 点生命并获 6 点苦痛，随后沐浴圣血回复 8 点生命。',
    shortTag: '血祭·回血 · 自残3回8',
  },
  raise_iron_cross: {
    defId: 'raise_iron_cross',
    name: '立起铁十字',
    heroId: 'blood_nun',
    rarity: 'starter',
    category: 'cross',
    categoryLabel: '十字架',
    archetype: 'starter',
    beats: 1,
    placesCross: 'iron',
    crossPlaceMode: 'self_or_adjacent',
    description:
      '在自身格或左右相邻 1 格插下 1 座 HP 15、持续 3 回合、不挡己但挡敌的铁十字架；在其所在格及左右 1 格内每次自残，拍末回复 4 血。',
    shortTag: '十字架 · HP15 自残拍末回4',
  },
  zealot_charge: {
    defId: 'zealot_charge',
    name: '狂热冲撞',
    heroId: 'blood_nun',
    rarity: 'starter',
    category: 'action',
    categoryLabel: '动作·血祭',
    archetype: 'starter',
    beats: 1,
    moveDistance: 3,
    towardTarget: true,
    chargeStopOnEnemy: true,
    selfDamage: 2,
    damage: 6,
    poiseDamage: 1,
    minRange: 1,
    maxRange: 1,
    description: '自残 2 血，朝目标最多冲锋 3 格，冲撞路径上首个敌人造成 6 伤、1 削韧。',
    shortTag: '动作·血祭 · 自残2 冲3格6伤',
  },
  martyr_brace: {
    defId: 'martyr_brace',
    name: '殉道迎击',
    heroId: 'blood_nun',
    rarity: 'starter',
    category: 'stance',
    categoryLabel: '姿态',
    archetype: 'starter',
    beats: 1,
    shield: 8,
    martyrBracePainOnHit: 6,
    description: '获得 8 点护盾；本拍若受到敌方攻击，额外获得 6 点苦痛。',
    shortTag: '姿态 · 8盾 受击+6苦痛',
  },
  bloodblade_parry: {
    defId: 'bloodblade_parry',
    name: '血刃弹反',
    heroId: 'blood_nun',
    rarity: 'starter',
    category: 'stance',
    categoryLabel: '姿态',
    archetype: 'starter',
    beats: 1,
    parry: true,
    parryPoiseDamage: 3,
    parryHealAmount: 5,
    description: '本拍受近战攻击时免伤、反扣对手 3 韧性，并立刻回复 5 点生命。',
    shortTag: '姿态 · 弹反3韧 回5血',
  },

  // ---------------------------------------------------------------------------
  // 二、路线一：血祭苦痛流（8 张：普通 6 / 稀有 2）
  // ---------------------------------------------------------------------------
  bloodletting_penance: {
    defId: 'bloodletting_penance',
    name: '放血赎罪',
    heroId: 'blood_nun',
    rarity: 'common',
    category: 'blood',
    categoryLabel: '血祭',
    archetype: 'blood_sacrifice',
    beats: 1,
    minRange: 1,
    maxRange: 2,
    selfDamage: 5,
    damage: 13,
    poiseDamage: 2,
    healOnKillOrStagger: 12,
    description: '自残 5 血，对前方 1~2 格造成 13 伤、2 削韧；若击杀或破防目标，回复 12 血。',
    shortTag: '血祭 · 自残5 13伤 破防回12',
  },
  sanguine_prayer: {
    defId: 'sanguine_prayer',
    name: '嗜血祈祷',
    heroId: 'blood_nun',
    rarity: 'common',
    category: 'blood',
    categoryLabel: '血祭·回血',
    archetype: 'blood_sacrifice',
    beats: 1,
    selfDamage: 4,
    heal: 8,
    bonusDrawOnPlay: 1,
    description: '自残 4 血，回复 8 点生命，且下回合多抽 1 张牌。',
    shortTag: '血祭·回血 · 自残4 回8 +1抽',
  },
  pain_transmutation: {
    defId: 'pain_transmutation',
    name: '痛觉转化',
    heroId: 'blood_nun',
    rarity: 'common',
    category: 'stance',
    categoryLabel: '姿态',
    archetype: 'blood_sacrifice',
    beats: 1,
    painTransmutation: true,
    description: '本拍获得等同于本回合已失去全部生命值的护盾；若护盾在回合末仍有剩余，回复等同于剩余护盾值的生命。',
    shortTag: '姿态 · 失血化盾 剩盾回血',
  },
  crimson_siphon: {
    defId: 'crimson_siphon',
    name: '鲜血虹吸',
    heroId: 'blood_nun',
    rarity: 'common',
    category: 'sword',
    categoryLabel: '近战',
    archetype: 'blood_sacrifice',
    beats: 1,
    minRange: 1,
    maxRange: 3,
    damage: 8,
    poiseDamage: 1,
    lifestealFull: true,
    description: '距离 1~3 格造成 8 伤、1 削韧，回复等同于造成伤害的生命值。',
    shortTag: '近战 · 1~3格 8伤 全额吸血',
  },
  ecstatic_flagellation: {
    defId: 'ecstatic_flagellation',
    name: '狂喜鞭刑',
    heroId: 'blood_nun',
    rarity: 'common',
    category: 'blood',
    categoryLabel: '血祭',
    archetype: 'blood_sacrifice',
    beats: 1,
    minRange: 1,
    maxRange: 2,
    selfDamage: 2,
    damage: 7,
    poiseDamage: 1,
    multiHitCount: 2,
    description: '对前方 1~2 格连续抽打 2 次，每次自残 2 血并造成 7 伤、1 削韧，独立触发 2 次自残计数。',
    shortTag: '血祭 · 2连击 各自残2打7伤',
  },
  sacred_blood_reflux: {
    defId: 'sacred_blood_reflux',
    name: '圣血回流',
    heroId: 'blood_nun',
    rarity: 'common',
    category: 'blood',
    categoryLabel: '回血',
    archetype: 'blood_sacrifice',
    beats: 1,
    heal: 6,
    refluxBonusHealPerHit: 4,
    description: '回复 6 点生命；本回合内你每受到 1 次自残或受击伤害，额外多回复 4 血。',
    shortTag: '回血 · 回6 + 每次受伤+4',
  },
  blood_communion: {
    defId: 'blood_communion',
    name: '血之圣餐',
    heroId: 'blood_nun',
    rarity: 'rare',
    category: 'blood',
    categoryLabel: '血祭',
    archetype: 'blood_sacrifice',
    beats: 2,
    minRange: 1,
    maxRange: 3,
    selfDamage: 10,
    selfDamageOnBeat1: true,
    chargeSuperArmorBeat1: true,
    damage: 22,
    poiseDamage: 3,
    healOnKillOrStagger: 15,
    description: '第 1 拍自残 10 血蓄力并获得霸体；第 2 拍对前方 1~3 格造成 22 伤、3 削韧，仅在击杀或破防目标时回复 15 血。',
    shortTag: '血祭 · 2拍自残10 22伤破防回15',
  },
  eternal_penance: {
    defId: 'eternal_penance',
    name: '永劫苦修',
    heroId: 'blood_nun',
    rarity: 'rare',
    category: 'blood',
    categoryLabel: '血祭',
    archetype: 'blood_sacrifice',
    beats: 1,
    eternalPenance: true,
    description: '对自己造成 X 点伤害，X 为当前距离变身所需的全额苦痛值而非二分之一，然后立刻获得等同于 X 的护盾。',
    shortTag: '血祭 · 自残全额差值X并获X盾',
  },

  // ---------------------------------------------------------------------------
  // 三、路线二：合成圣器流（8 张：普通 6 / 稀有 2 + 专属生成牌「血铸圣器」）
  // ---------------------------------------------------------------------------
  holy_nail_mold: {
    defId: 'holy_nail_mold',
    name: '圣钉铸胚',
    heroId: 'blood_nun',
    rarity: 'common',
    category: 'relic_art',
    categoryLabel: '组件',
    archetype: 'sacred_relic_forge',
    beats: 1,
    minRange: 1,
    maxRange: 2,
    damage: 7,
    poiseDamage: 1,
    injectComponent: 'blade',
    description: '距离 1~2 格造成 7 伤、1 削韧；向圣器槽注入组件「锋刃」，使圣器基础伤害 +6。',
    shortTag: '组件·锋刃 · 7伤 圣器+6伤',
  },
  chalice_mold: {
    defId: 'chalice_mold',
    name: '圣杯铸胚',
    heroId: 'blood_nun',
    rarity: 'common',
    category: 'relic_art',
    categoryLabel: '组件·血祭',
    archetype: 'sacred_relic_forge',
    beats: 1,
    selfDamage: 3,
    heal: 6,
    injectComponent: 'chalice',
    description: '自残 3 血，回复 6 血；向圣器槽注入组件「圣杯」，打出圣器时回复 10 血。',
    shortTag: '组件·圣杯 · 自残3回6 圣器回10',
  },
  thorn_crown_mold: {
    defId: 'thorn_crown_mold',
    name: '荆棘冠铸胚',
    heroId: 'blood_nun',
    rarity: 'common',
    category: 'relic_art',
    categoryLabel: '组件',
    archetype: 'sacred_relic_forge',
    beats: 1,
    shield: 10,
    meleeReflectDamage: 6,
    injectComponent: 'thorns',
    description: '获得 10 护盾，本拍受近战攻击反伤 6 点；向圣器槽注入组件「荆冠」，使圣器无视护盾、削韧 +2 且击退 2 格。',
    shortTag: '组件·荆冠 · 10盾反6 圣器破盾退2',
  },
  reliquary_bell_mold: {
    defId: 'reliquary_bell_mold',
    name: '圣骸钟铸胚',
    heroId: 'blood_nun',
    rarity: 'common',
    category: 'relic_art',
    categoryLabel: '组件',
    archetype: 'sacred_relic_forge',
    beats: 1,
    minRange: 1,
    maxRange: 4,
    damage: 7,
    poiseDamage: 1,
    injectComponent: 'bell',
    description: '距离 1~4 格造成 7 伤、1 削韧；向圣器槽注入组件「圣钟」，使圣器攻击扩至 1~5 格贯穿，打出时下回合 +1 抽并获 8 点苦痛。',
    shortTag: '组件·圣钟 · 1~4格7伤 圣器1~5贯',
  },
  blood_honing: {
    defId: 'blood_honing',
    name: '以血开锋',
    heroId: 'blood_nun',
    rarity: 'common',
    category: 'relic_art',
    categoryLabel: '血祭·圣器',
    archetype: 'sacred_relic_forge',
    beats: 1,
    bloodHoningTicks: 4,
    description: '对自己造成 1 点伤害，重复 4 次，独立触发 4 次受伤计数强化圣器与双倍苦痛。',
    shortTag: '血祭·圣器 · 自残1×4 养圣器',
  },
  hasty_forging_prayer: {
    defId: 'hasty_forging_prayer',
    name: '速铸祷言',
    heroId: 'blood_nun',
    rarity: 'common',
    category: 'relic_art',
    categoryLabel: '圣器',
    archetype: 'sacred_relic_forge',
    beats: 1,
    shield: 6,
    injectRandomComponents: 1,
    retrieveSacredRelicIfCrafted: true,
    description: '获得 6 点护盾并随机注入 1 个圣器组件；若「血铸圣器」已合成，改为直接将圣器检索上手。',
    shortTag: '圣器 · 6盾 随机注1件/检索圣器',
  },
  premature_liberation: {
    defId: 'premature_liberation',
    name: '提前解放',
    heroId: 'blood_nun',
    rarity: 'rare',
    category: 'relic_art',
    categoryLabel: '圣器',
    archetype: 'sacred_relic_forge',
    beats: 1,
    prematureLiberation: true,
    description: '无视剩余组件缺口立刻完成「血铸圣器」合成并置入手牌；若圣器已合成，改为使圣器本场伤害直接翻倍。',
    shortTag: '圣器 · 立即合成 / 已成则伤害×2',
  },
  bloodforged_codex: {
    defId: 'bloodforged_codex',
    name: '血铸圣典',
    heroId: 'blood_nun',
    rarity: 'rare',
    category: 'relic_art',
    categoryLabel: '圣器',
    archetype: 'sacred_relic_forge',
    beats: 1,
    injectRandomComponents: 2,
    retrieveSacredRelicIfCrafted: true,
    codexDoubleRelicCast: true,
    description: '若圣器已合成：将其检索上手，且本回合打出的下一张「血铸圣器」触发两次；若未合成：直接随机注入 2 个组件。',
    shortTag: '圣器 · 检索且双发 / 未成注2件',
  },
  bloodforged_sacred_relic: {
    defId: 'bloodforged_sacred_relic',
    name: '血铸圣器',
    heroId: 'blood_nun',
    rarity: 'event',
    category: 'relic_art',
    categoryLabel: '专属圣器',
    archetype: 'sacred_relic_forge',
    beats: 1,
    minRange: 1,
    maxRange: 2,
    damage: 12,
    poiseDamage: 2,
    isSacredRelicCard: true,
    description:
      '本场合成的专属圣器，默认 1~2 格 12 伤 2 削韧并继承全部已注入组件特效；本场每次受伤或自残永久令其伤害 +2、每累计 3 次削韧 +1。',
    shortTag: '专属圣器 · 1拍成长神器',
  },

  // ---------------------------------------------------------------------------
  // 四、路线三：圣域十字架流（8 张：普通 6 / 稀有 2）
  // ---------------------------------------------------------------------------
  mercy_iron_cross: {
    defId: 'mercy_iron_cross',
    name: '慈悲铁十字',
    heroId: 'blood_nun',
    rarity: 'common',
    category: 'cross',
    categoryLabel: '十字架',
    archetype: 'sanctuary_cross',
    beats: 1,
    placesCross: 'mercy',
    crossPlaceMode: 'self_or_adjacent',
    description:
      '在自身格或左右相邻 1 格插下 HP 15、持续 3 回合、不挡己挡敌的慈悲十字架：在其所在格及左右 1 格内自残时，立刻回复双倍于自残数值的血量。',
    shortTag: '十字架 · HP15 自残即回双倍血',
  },
  judgment_cross: {
    defId: 'judgment_cross',
    name: '审判十字架',
    heroId: 'blood_nun',
    rarity: 'common',
    category: 'cross',
    categoryLabel: '十字架',
    archetype: 'sanctuary_cross',
    beats: 1,
    placesCross: 'judgment',
    crossPlaceMode: 'ahead_empty',
    crossMinDist: 1,
    crossMaxDist: 4,
    description:
      '在前方 1~4 格空位插下 HP 15、持续 3 回合、不挡己挡敌的审判十字架：每隔 2 拍末对所在格及左右 1 格敌人降下圣罚，造成 5 伤、1 削韧。',
    shortTag: '十字架 · 前1~4格 每2拍降5伤1韧',
  },
  cross_crucifixion: {
    defId: 'cross_crucifixion',
    name: '十字架钉刑',
    heroId: 'blood_nun',
    rarity: 'common',
    category: 'sword',
    categoryLabel: '近战',
    archetype: 'sanctuary_cross',
    beats: 1,
    minRange: 1,
    maxRange: 2,
    damage: 8,
    poiseDamage: 2,
    knockback: 2,
    crossCrashBonusDamage: 12,
    crossCrashCancelsNextBeat: true,
    description:
      '距离 1~2 格造成 8 伤、2 削韧并击退 2 格；若敌人撞到我方十字架，额外受 12 伤并打断其下一拍行动。',
    shortTag: '近战 · 8伤退2 撞十字+12伤打断',
  },
  sanctuary_blink: {
    defId: 'sanctuary_blink',
    name: '圣域瞬步',
    heroId: 'blood_nun',
    rarity: 'common',
    category: 'action',
    categoryLabel: '动作·十字架',
    archetype: 'sanctuary_cross',
    beats: 1,
    iFrames: true,
    knockbackImmune: true,
    blinkToCross: true,
    bonusDrawOnPlay: 1,
    description: '立刻瞬移至场上任意目标十字架所在格，本拍获得无敌帧，下回合多抽 1 张牌。',
    shortTag: '动作·十字架 · 瞬移无敌 +1抽',
  },
  martyrdom_proxy: {
    defId: 'martyrdom_proxy',
    name: '殉道代受',
    heroId: 'blood_nun',
    rarity: 'common',
    category: 'stance',
    categoryLabel: '姿态·十字架',
    archetype: 'sanctuary_cross',
    beats: 1,
    martyrdomProxy: true,
    description: '本回合内你受到的自残与敌方攻击伤害均由场上我方十字架代为承受，你依然正常获得苦痛层数。',
    shortTag: '姿态·十字架 · 十字代受全伤',
  },
  divine_retribution: {
    defId: 'divine_retribution',
    name: '神降天罚',
    heroId: 'blood_nun',
    rarity: 'common',
    category: 'cross',
    categoryLabel: '十字架',
    archetype: 'sanctuary_cross',
    beats: 1,
    minRange: 1,
    maxRange: 5,
    damage: 8,
    poiseDamage: 1,
    divineRetribution: true,
    description:
      '对前方 1~5 格的目标十字架所在格及左右 1 格降下 8 伤、1 削韧的圣雷；场上每存在 1 座我方十字架，各向敌人额外追加一道 6 伤、1 削韧的圣雷。',
    shortTag: '十字架 · 圣雷8伤 + 每十字追6伤',
  },
  colossal_tombstone: {
    defId: 'colossal_tombstone',
    name: '巨型圣墓碑',
    heroId: 'blood_nun',
    rarity: 'rare',
    category: 'cross',
    categoryLabel: '十字架',
    archetype: 'sanctuary_cross',
    beats: 2,
    selfDamage: 10,
    selfDamageOnBeat1: true,
    chargeSuperArmorBeat1: true,
    placesCross: 'giant',
    crossPlaceMode: 'ahead_empty',
    crossMinDist: 1,
    crossMaxDist: 3,
    minRange: 1,
    maxRange: 3,
    damage: 16,
    poiseDamage: 3,
    crossSlamKnockback: 1,
    description:
      '第 1 拍蓄力自残 10 血；第 2 拍向前方 1~3 格砸下巨型十字，砸中造成 16 伤、3 削韧并逼退，留下 HP 35 且持续整场的巨型圣十字，同时拥有旁侧自残回双倍血与每拍末周围 1 格 6 伤双光环。',
    shortTag: '十字架 · 2拍自残10 16伤留35血巨碑',
  },
  carry_cross_execution: {
    defId: 'carry_cross_execution',
    name: '背负十字行刑',
    heroId: 'blood_nun',
    rarity: 'rare',
    category: 'cross',
    categoryLabel: '近战·十字架',
    archetype: 'sanctuary_cross',
    beats: 2,
    minRange: 1,
    maxRange: 3,
    damage: 14,
    poiseDamage: 3,
    carryCrossExecution: true,
    description:
      '第 1 拍拔起自身或左右 1 格内 1 座十字架，其每有 1 点血便获得 1 点护盾；第 2 拍挥动十字架砸击前方 1~3 格，造成 14 伤、3 削韧，且十字架每有 1 点血额外追加 1 点伤害，砸完碎裂。',
    shortTag: '近战·十字架 · 拔碑化盾 14+血量重砸',
  },

  // ---------------------------------------------------------------------------
  // 五、血誓修女奇遇适配专属卡（冰封古战场替代「苍雷断空」）
  // ---------------------------------------------------------------------------
  crimson_judgment_lance: {
    defId: 'crimson_judgment_lance',
    name: '猩红审罪枪',
    heroId: 'blood_nun',
    rarity: 'event',
    category: 'blood',
    categoryLabel: '血祭·奇遇',
    archetype: 'blood_sacrifice',
    beats: 2,
    minRange: 1,
    maxRange: 5,
    selfDamage: 4,
    selfDamageOnBeat1: true,
    chargeSuperArmorBeat1: true,
    damage: 16,
    poiseDamage: 2,
    saintessIgnoreShieldBonusPoise: 2,
    description:
      '第 1 拍自残 4 血蓄力霸体，第 2 拍向前方 1~5 格贯出 16 伤、2 削韧的猩红审罪枪；处于【炽血圣女】变身期间无视护盾且额外 +2 削韧。',
    shortTag: '血祭·奇遇 · 2拍1~5格16伤 变身破盾',
  },
};

/** 血誓修女初始卡组配方（共 15 张 / 9 种） */
export const BLOOD_NUN_STARTING_DECK_RECIPE: Array<{ defId: CardDefId; count: number }> = [
  { defId: 'iron_hammer_smite', count: 5 },
  { defId: 'blood_scourge', count: 2 },
  { defId: 'bloodforged_maul', count: 1 },
  { defId: 'chant_of_agony', count: 1 },
  { defId: 'raise_iron_cross', count: 1 },
  { defId: 'roll', count: 2 },
  { defId: 'zealot_charge', count: 1 },
  { defId: 'martyr_brace', count: 1 },
  { defId: 'bloodblade_parry', count: 1 },
];

/** 血誓修女进阶三选一卡池（共 24 张：普通 18 / 稀有 6） */
export const BLOOD_NUN_REWARD_POOL: CardDefId[] = [
  // Route 1: 血祭苦痛流 (8)
  'bloodletting_penance',
  'sanguine_prayer',
  'pain_transmutation',
  'crimson_siphon',
  'ecstatic_flagellation',
  'sacred_blood_reflux',
  'blood_communion',
  'eternal_penance',
  // Route 2: 合成圣器流 (8)
  'holy_nail_mold',
  'chalice_mold',
  'thorn_crown_mold',
  'reliquary_bell_mold',
  'blood_honing',
  'hasty_forging_prayer',
  'premature_liberation',
  'bloodforged_codex',
  // Route 3: 圣域十字架流 (8)
  'mercy_iron_cross',
  'judgment_cross',
  'cross_crucifixion',
  'sanctuary_blink',
  'martyrdom_proxy',
  'divine_retribution',
  'colossal_tombstone',
  'carry_cross_execution',
];

export const BLOOD_NUN_RARE_REWARD_POOL: CardDefId[] = [
  'blood_communion',
  'eternal_penance',
  'premature_liberation',
  'bloodforged_codex',
  'colossal_tombstone',
  'carry_cross_execution',
];
