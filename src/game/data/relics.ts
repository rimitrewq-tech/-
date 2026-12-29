import type { ElementType, HeroId, RelicDefinition, RelicEffects, RelicId } from '../types';

/**
 * =============================================================================
 * 护符遗物注册表（魔剑士 + 血誓修女 专属与通用遗物）
 * =============================================================================
 */
export const STARTER_RELIC_ID: RelicId = 'spellblade_tassel';
export const BLOOD_NUN_STARTER_RELIC_ID: RelicId = 'barbed_penance_belt';

export function getStarterRelicForHero(heroId: HeroId = 'spellblade'): RelicId {
  return heroId === 'blood_nun' ? BLOOD_NUN_STARTER_RELIC_ID : STARTER_RELIC_ID;
}

export const RELIC_DEFINITIONS: Record<RelicId, RelicDefinition> = {
  // =========================================================================
  // 初始遗物（魔剑士 / 血誓修女各 1 件）
  // =========================================================================
  spellblade_tassel: {
    id: 'spellblade_tassel',
    name: '魔导剑穗',
    heroId: 'spellblade',
    rarity: 'starter',
    iconKey: 'ember',
    flavor: '织入五色魔导丝线的剑柄绒穗，拔剑瞬间即与风雪中的游离元素共鸣。',
    description:
      '每场战斗第 1 回合开始时，随机获得 1 种元素附魔（雷/火/水/风/地），且第 1 回合你的第一张 [剑术] 伤害 +3。',
    effects: {
      battleStartRandomEnchant: true,
      turn1FirstSwordDamageBonus: 3,
    },
  },
  barbed_penance_belt: {
    id: 'barbed_penance_belt',
    name: '带刺苦修带',
    heroId: 'blood_nun',
    rarity: 'starter',
    iconKey: 'belt',
    flavor: '内侧嵌满倒刺铁钉的漆黑束腰，修女在踏入雪原前总会亲手将其勒紧一扣。',
    description:
      '每场战斗第 1 回合开始时，自身失去 3 点生命（开局自带 6 点苦痛），且本场首次变身「炽血圣女」额外回复 8 点生命。',
    effects: {
      battleStartSelfDamage: 3,
      firstTransformBonusHeal: 8,
    },
  },

  // =========================================================================
  // 常规与精英遗物池（17 件）
  // =========================================================================
  magnet_boots: {
    id: 'magnet_boots',
    name: '磁石战靴',
    rarity: 'common',
    iconKey: 'boots',
    flavor: '鞋底嵌有北境磁铁矿的重靴，每一步垫步都能借地磁疾掠穿阵。',
    description:
      '使用万能垫步时，移动距离变为 2 格（可穿身）；落地若紧贴敌人，造成 4 伤、1 削韧。',
    effects: {
      magnetSidestep: {
        distance: 2,
        adjacentDamage: 4,
        adjacentPoiseDamage: 1,
      },
    },
  },
  broken_pendulum: {
    id: 'broken_pendulum',
    name: '折断的钟摆',
    rarity: 'rare',
    iconKey: 'pendulum',
    flavor: '停在午夜前三息的古老怀表残件，能让首尾呼应的剑招产生时间回响。',
    description:
      '若一回合内你的第 1 拍与第 4 拍打出同名卡牌，第 4 拍的卡牌效果触发两次。',
    effects: {
      pendulumRepeatBeat4: true,
    },
  },
  duelist_chain: {
    id: 'duelist_chain',
    name: '死斗者铁链',
    rarity: 'rare',
    iconKey: 'chain',
    flavor: '缠满霜血的角斗场锁链，一端扣在腕间，另一端锁死猎物的退路。',
    description:
      '战斗中你与最近敌人的距离无法超过 3 格；敌人试图拉远超过 3 格会被拽停并受 6 伤。',
    effects: {
      duelistChainMaxDistance: 3,
      duelistChainPullDamage: 6,
    },
  },
  recoil_gauntlets: {
    id: 'recoil_gauntlets',
    name: '反噬护手',
    rarity: 'common',
    iconKey: 'gauntlet',
    flavor: '布满逆向魔纹的铁甲手甲，能在架开重兵的刹那将劲力原路奉还。',
    description:
      '每当你弹反成功时，将敌人那一招 50% 的原本伤害（向上取整）反弹回它自己脸上。',
    effects: {
      parryReflectRatio: 0.5,
    },
  },
  oathkeeper_buckler: {
    id: 'oathkeeper_buckler',
    name: '守誓者的圆盾',
    rarity: 'common',
    iconKey: 'frost_shield',
    flavor: '铭刻守夜人誓辞的小圆铁盾，挡下第一击重刃便能重燃斗志。',
    description:
      '每场战斗中，你的第一次弹反成功时，回复 5 点生命并使下回合多抽 1 张牌。',
    effects: {
      firstParryHealAndDraw: { heal: 5, draw: 1 },
    },
  },
  executioner_ring: {
    id: 'executioner_ring',
    name: '处决者指环',
    rarity: 'rare',
    iconKey: 'ring',
    flavor: '行刑官佩戴的冷铁指环，嗅到敌人失衡破绽的瞬间便会骤然收紧。',
    description:
      '每当你击破任意敌人韧性时，本回合你对该破防目标的所有攻击伤害额外 +4，且下回合多抽 1 张牌。',
    effects: {
      staggerDamageBonusThisTurn: 4,
      staggerBonusDraw: 1,
    },
  },
  spiked_boundary_stele: {
    id: 'spiked_boundary_stele',
    name: '尖刺冰原界碑',
    rarity: 'rare',
    iconKey: 'stele',
    flavor: '微缩的极北铁棘界碑挂饰，令每一面战阵边壁都化作致命倒刺。',
    description:
      '敌人被击退撞到 1 格或 9 格边界时，额外受 10 伤、2 削韧，并被弹回场内 2 格。',
    effects: {
      wallSlamBonusDamage: 10,
      wallSlamBonusPoise: 2,
      wallSlamBounceInward: 2,
    },
  },
  cloranthy_ring: {
    id: 'cloranthy_ring',
    name: '绿花残戒',
    rarity: 'common',
    iconKey: 'wind_chime',
    flavor: '雕着枯萎青草纹样的旧戒，仍残留着令身法行云流水的气息。',
    description: '每回合你第一次打出 [动作] 牌时，下回合多抽 1 张牌。',
    effects: {
      firstActionCardDrawBonus: 1,
    },
  },
  red_tearstone: {
    id: 'red_tearstone',
    name: '嗜血红泪石',
    rarity: 'rare',
    iconKey: 'tearstone',
    flavor: '在濒死之际才会剧烈搏动的深红晶石，将伤痛化作饮血与不屈。',
    description:
      '生命值 ≤ 40% 时，所有攻击获得 25% 吸血（向上取整），且 2 拍重招第 1 拍蓄力期间自动获得霸体。',
    effects: {
      lowHpThreshold: 0.4,
      lowHpLifestealRatio: 0.25,
      lowHpChargeSuperArmor: true,
    },
  },
  elemental_furnace: {
    id: 'elemental_furnace',
    name: '暴走元素熔炉',
    heroId: 'spellblade',
    rarity: 'rare',
    iconKey: 'furnace',
    flavor: '极不稳定的微型元素炉芯，异种魔力冲撞时会炸裂出炽烈余波。',
    description:
      '当你用不同元素的新魔法覆盖尚未消耗的旧附魔时，旧附魔化作冲击波轰向最近敌人，造成 6 点伤害。',
    effects: {
      enchantOverwriteShockwaveDamage: 6,
    },
  },
  luminous_talisman: {
    id: 'luminous_talisman',
    name: '流光魔导护符',
    heroId: 'spellblade',
    rarity: 'common',
    iconKey: 'seal',
    flavor: '银丝编织的魔导护符，剑锋释放元素之际会顺势凝成光幕。',
    description:
      '每当你通过 [剑术] 触发元素附魔时，获得 3 点护盾（共存多附魔时按触发次数叠算）。',
    effects: {
      enchantTriggerShield: 3,
    },
  },
  twin_metronome: {
    id: 'twin_metronome',
    name: '双生节拍器',
    heroId: 'spellblade',
    rarity: 'common',
    iconKey: 'metronome',
    flavor: '双摆交错运转的青铜节拍器，奖赏剑与魔完美交替的战斗韵律。',
    description:
      '每当你连续两拍分别打出「[剑术] → [魔法]」或「[魔法] → [剑术]」时，后一张牌伤害或护盾 +4。',
    effects: {
      twinMetronomeBonus: 4,
    },
  },
  origami_sigil: {
    id: 'origami_sigil',
    name: '时空折纸法印',
    heroId: 'spellblade',
    rarity: 'rare',
    iconKey: 'origami',
    flavor: '以霜纸叠成的残缺法印，炸裂的术式会在前方的时空折痕中再度重演。',
    description:
      '我方延迟法阵与地雷引爆后，会顺着你的朝向往前跳 1 格，在 1 拍后以 50% 威力再炸一次。',
    effects: {
      origamiSigilEcho: true,
    },
  },
  collapse_sigil: {
    id: 'collapse_sigil',
    name: '坍缩法印',
    heroId: 'spellblade',
    rarity: 'rare',
    iconKey: 'collapse',
    flavor: '重心向内坍缩的铅灰刻印，令地面法阵的爆裂波纹更加猛烈宽广。',
    description:
      '我方所有延迟法阵与地雷的引爆伤害 +4，且触发范围向左右各多扩散 1 格。',
    effects: {
      trapBonusDamage: 4,
      trapBonusRadius: 1,
    },
  },
  eternal_ember: {
    id: 'eternal_ember',
    name: '永燃余烬',
    heroId: 'spellblade',
    rarity: 'common',
    iconKey: 'shard',
    flavor: '在万年冰渊下也未曾熄灭的暗金火种，贴骨之焰永不停歇。',
    description: '敌人身上的燃烧在拍末结算伤害时，每次额外多扣 2 点血。',
    effects: {
      burnTickExtraDamage: 2,
    },
  },
  // =========================================================================
  // 血誓修女专属常规/精英遗物（4 件）
  // =========================================================================
  bloodstained_scourge: {
    id: 'bloodstained_scourge',
    name: '染血苦修鞭',
    heroId: 'blood_nun',
    rarity: 'common',
    iconKey: 'whip',
    flavor: '浸过陈年圣血的九尾铁丝鞭，抽落时痛感如旧，却不再撕开深可见骨的伤口。',
    description:
      '你的所有自残扣血效果减少 1 点（最低为 1），但获得的苦痛层数依然按原扣血量计算。',
    effects: {
      selfDamageReduction: 1,
    },
  },
  living_reliquary: {
    id: 'living_reliquary',
    name: '活体圣骸盒',
    heroId: 'blood_nun',
    rarity: 'rare',
    iconKey: 'reliquary',
    flavor: '盒内圣骨仍在微微搏动，仿佛迫不及待想与铁钉和圣钟融为一体。',
    description:
      '每场战斗开局自动注入 1 个随机圣器组件，且圣器只需 2 个组件即可提前合成。',
    effects: {
      battleStartRandomComponent: true,
      sacredRelicRequiredComponents: 2,
    },
  },
  nailing_hammer: {
    id: 'nailing_hammer',
    name: '钉刑铁锤',
    heroId: 'blood_nun',
    rarity: 'rare',
    iconKey: 'cross_hammer',
    flavor: '用来把异端十字深深钉入冻土的重锤，砸裂铁碑的宵小必遭圣火反噬。',
    description:
      '所有十字架生命上限 +10，且十字架被敌人打碎时会爆发圣火，对周围 2 格敌人造成 12 伤、2 削韧。',
    effects: {
      crossMaxHpBonus: 10,
      crossBreakExplosion: { damage: 12, poiseDamage: 2, radius: 2 },
    },
  },
  fallen_saintess_crown: {
    id: 'fallen_saintess_crown',
    name: '堕落圣女冠',
    heroId: 'blood_nun',
    rarity: 'rare',
    iconKey: 'thorn_crown',
    flavor: '折断的暗金荆棘王冠，戴上它只需片刻苦痛便能点燃炽血神火。',
    description: '变身「炽血圣女」所需的苦痛上限从 25 永久降至 18。',
    effects: {
      painMaxOverride: 18,
    },
  },
  warm_ashen_flask: {
    id: 'warm_ashen_flask',
    name: '微温的灰烬瓶',
    rarity: 'common',
    iconKey: 'chalice',
    flavor: '外壁始终带着余温的旧帝国药瓶，盛装的甘露比寻常更为充沛。',
    description: '每场战斗的元素瓶可用次数 +1（变为 4 次），且单次回复量 +5（变为 30 血）。',
    effects: {
      extraFlaskCharges: 1,
      flaskHealBonus: 5,
    },
  },
  drunkard_gourd: {
    id: 'drunkard_gourd',
    name: '酒鬼的余烬葫芦',
    rarity: 'rare',
    iconKey: 'gourd',
    flavor: '北境老兵秘酿的烈酒葫芦，痛饮一口便能喷吐火浪、挥刃如狂。',
    description:
      '喝下元素瓶时，同时向前方 1~3 格喷出烈火（10 伤、2 层燃烧、击退 1 格），且下一拍你的伤害 +6。',
    effects: {
      flaskFireBreath: {
        damage: 10,
        burn: 2,
        knockback: 1,
        maxRange: 3,
        nextBeatDamageBonus: 6,
      },
    },
  },

  // =========================================================================
  // 第一章 Boss 遗物池（3 件，击败「北境神选冠军」后三选一）
  // =========================================================================
  champion_blood_axe: {
    id: 'champion_blood_axe',
    name: '神选者的狂血断斧',
    rarity: 'boss',
    iconKey: 'axe',
    flavor: '自神选冠军手中崩落的染血战斧残刃，唯余舍弃防御、以死破阵的决绝。',
    description: '你所有 [剑术] 牌基础伤害 +4、削韧 +1。',
    drawback: '你永久无法获得任何护盾。',
    effects: {
      swordDamageBonus: 4,
      swordPoiseBonus: 1,
      disablePlayerShield: true,
    },
  },
  valhalla_inverted_crown: {
    id: 'valhalla_inverted_crown',
    name: '英灵殿倒悬王冠',
    rarity: 'boss',
    iconKey: 'crown',
    flavor: '倒置棘刺向内刺入额骨的铁冠，以鲜血换取源源不断的战技灵光。',
    description: '每回合抽牌数 +2（变为每回合抽 7 张牌）。',
    drawback: '每当牌库抽空重新洗牌时，自身失去 6 点生命值。',
    effects: {
      turnStartDrawBonus: 2,
      reshuffleSelfDamage: 6,
    },
  },
  valhalla_afterglow: {
    id: 'valhalla_afterglow',
    name: '英灵殿残光',
    rarity: 'boss',
    iconKey: 'blade',
    flavor: '风雪散去后浮现的一缕温柔微光，见证着不屈者的誓言仍未断绝。',
    description: '每回合抽牌数 +1，且自身韧性上限 +1（变为 4），无负面代价。',
    effects: {
      turnStartDrawBonus: 1,
      maxPoiseBonus: 1,
    },
  },

  // =========================================================================
  // 奇遇专属遗物（8 件，仅通过对应奇遇事件获取，不进入常规随机池）
  // =========================================================================
  mirror_afterimage: {
    id: 'mirror_afterimage',
    name: '镜中残影',
    rarity: 'event',
    iconKey: 'mirror',
    flavor: '碎冰里封存着比你慢了半拍的剑锋，挥出第一剑时它会如影随形。',
    description: '每回合第 1 拍打出的攻击牌，会在同一格触发一次 50% 威力的残影追击。',
    effects: {
      beat1AfterimageRatio: 0.5,
    },
  },
  mothers_scabbard: {
    id: 'mothers_scabbard',
    name: '母亲的旧剑鞘',
    rarity: 'event',
    iconKey: 'scabbard',
    flavor: '失明老妇人日夜摩挲的旧物，剑鞘内壁早已磨得温润发亮。',
    description: '一只被反复擦拭过的古旧剑鞘，里面空空如也。',
    effects: {
      championPoiseReduction: 2,
    },
  },
  shattered_heart_core: {
    id: 'shattered_heart_core',
    name: '碎心冻核',
    rarity: 'event',
    iconKey: 'core',
    flavor: '母亲得知真相后泪落凝结的诅咒冰核，冷冽得足以刺穿毫无防备的躯壳。',
    description: '你的所有攻击对满血敌人伤害翻倍，无负面代价。',
    effects: {
      fullHpDoubleDamage: true,
    },
  },
  undying_cracked_heart: {
    id: 'undying_cracked_heart',
    name: '不死者的裂心',
    rarity: 'event',
    iconKey: 'heart',
    flavor: '以砸碎甘露瓶换来的残缺永生契约，在心跳停摆的刹那轰然反噬生死。',
    description:
      '每场战斗中，当你生命值归零时不会死亡，立刻以 25 血复活、震碎场上所有敌人韧性，并使本场剩余回合内你的所有攻击 +4 伤。',
    effects: {
      undyingRevive: {
        reviveHp: 25,
        battleDamageBonus: 4,
      },
    },
  },
  reapers_loaded_dice: {
    id: 'reapers_loaded_dice',
    name: '死神的出千骨骰',
    rarity: 'event',
    iconKey: 'dice',
    flavor: '旧帝国枯骨贵族珍藏的灌铅指骨骰，连牌序的命数也能随心改写。',
    description: '每回合抽牌后，你可以免费重抽手中任意数量的牌 1 次。',
    effects: {
      freeMulliganOncePerTurn: true,
    },
  },
  broken_valhalla_hourglass: {
    id: 'broken_valhalla_hourglass',
    name: '断裂的英灵沙漏',
    rarity: 'event',
    iconKey: 'hourglass',
    flavor: '坠落英灵殿碎片里凝固的时沙，为你多切出一拍间隙，却苛求分秒见血。',
    description: '时间轴从 4 拍永久扩充为 5 拍。',
    drawback: '回合中每有 1 拍未对敌人造成伤害，自身扣除 1 点生命值。',
    effects: {
      extraTimelineBeatSelfDamage: 1,
    },
  },
  obsidian_shadow_blade: {
    id: 'obsidian_shadow_blade',
    name: '漆黑影刃',
    rarity: 'event',
    iconKey: 'shadow',
    flavor: '冰封古战场暗影中凝出的无声黑刃，最擅自对手背后斩出绝命一击。',
    description: '每当你穿身越过敌人时，你的下一拍伤害翻倍。',
    effects: {
      passThroughDoubleNextBeat: true,
    },
  },
  first_flame_ember: {
    id: 'first_flame_ember',
    name: '初火余温',
    rarity: 'event',
    iconKey: 'flame',
    flavor: '漫天风雪中唯一未熄篝火里撷取的一撮火种，瞬息便能温热甘露。',
    description: '元素瓶的饮用耗时从 2 拍永久缩短为 1 拍瞬饮。',
    effects: {
      instantFlaskBeat: true,
    },
  },
};

/** 魔剑士 17 件常规与精英随机掉落遗物池 */
export const RELIC_POOL: RelicId[] = [
  'magnet_boots',
  'broken_pendulum',
  'duelist_chain',
  'recoil_gauntlets',
  'oathkeeper_buckler',
  'executioner_ring',
  'spiked_boundary_stele',
  'cloranthy_ring',
  'red_tearstone',
  'elemental_furnace',
  'luminous_talisman',
  'twin_metronome',
  'origami_sigil',
  'collapse_sigil',
  'eternal_ember',
  'warm_ashen_flask',
  'drunkard_gourd',
];

/** 血誓修女 15 件常规与精英随机掉落遗物池（11 件通用 + 4 件修女专属） */
export const BLOOD_NUN_RELIC_POOL: RelicId[] = [
  'magnet_boots',
  'broken_pendulum',
  'duelist_chain',
  'recoil_gauntlets',
  'oathkeeper_buckler',
  'executioner_ring',
  'spiked_boundary_stele',
  'cloranthy_ring',
  'red_tearstone',
  'warm_ashen_flask',
  'drunkard_gourd',
  'bloodstained_scourge',
  'living_reliquary',
  'nailing_hammer',
  'fallen_saintess_crown',
];

export function getRelicPoolForHero(heroId: HeroId = 'spellblade'): RelicId[] {
  return heroId === 'blood_nun' ? BLOOD_NUN_RELIC_POOL : RELIC_POOL;
}

/** 3 件第一章 Boss 专属遗物池（击败北境神选冠军后三选一） */
export const BOSS_RELIC_POOL: RelicId[] = [
  'champion_blood_axe',
  'valhalla_inverted_crown',
  'valhalla_afterglow',
];

export const RELIC_RARITY_META: Record<
  RelicDefinition['rarity'],
  { label: string; color: string }
> = {
  starter: { label: '初始护符', color: '#7DD3FC' },
  common: { label: '普通遗物', color: '#94A3B8' },
  rare: { label: '稀有遗物', color: '#D4AF6A' },
  boss: { label: '首领圣物', color: '#E05A47' },
  event: { label: '奇遇遗物', color: '#C084FC' },
};

export interface AggregatedRelicModifiers {
  battleStartRandomEnchant: boolean;
  turn1FirstSwordDamageBonus: number;
  battleStartShield: number;
  battleStartEnchants: ElementType[];
  maxHpBonus: number;
  maxPoiseBonus: number;
  extraFlaskCharges: number;
  flaskHealBonus: number;
  flaskFireBreath: RelicEffects['flaskFireBreath'] | null;
  magnetSidestep: RelicEffects['magnetSidestep'] | null;
  duelistChainMaxDistance: number | null;
  duelistChainPullDamage: number;
  pendulumRepeatBeat4: boolean;
  firstActionCardDrawBonus: number;
  twinMetronomeBonus: number;
  parryReflectRatio: number;
  firstParryHeal: number;
  firstParryDraw: number;
  parryBonusDraw: number;
  parryDamage: number;
  staggerDamageBonusThisTurn: number;
  staggerBonusDraw: number;
  staggerPoiseRecover: number;
  staggerNextAttackBonus: number;
  wallSlamBonusDamage: number;
  wallSlamBonusPoise: number;
  wallSlamBounceInward: number;
  lowHpThreshold: number;
  lowHpLifestealRatio: number;
  lowHpChargeSuperArmor: boolean;
  enchantOverwriteShockwaveDamage: number;
  enchantTriggerShield: number;
  enchantDamageBonus: Record<ElementType, number>;
  enchantBurnBonus: number;
  burnTickExtraDamage: number;
  origamiSigilEcho: boolean;
  trapBonusDamage: number;
  trapBonusRadius: number;
  swordDamageBonus: number;
  swordPoiseBonus: number;
  magicDamageBonus: number;
  disablePlayerShield: boolean;
  firstMoveShield: number;
  turnStartDrawBonus: number;
  reshuffleSelfDamage: number;
  betweenBattleHealBonus: number;
  // 8 Event-exclusive relic modifiers
  beat1AfterimageRatio: number;
  championPoiseReduction: number;
  fullHpDoubleDamage: boolean;
  undyingRevive: { reviveHp: number; battleDamageBonus: number } | null;
  freeMulliganOncePerTurn: boolean;
  extraTimelineBeatSelfDamage: number;
  passThroughDoubleNextBeat: boolean;
  instantFlaskBeat: boolean;
  // Blood Oath Nun relic modifiers
  battleStartSelfDamage: number;
  firstTransformBonusHeal: number;
  selfDamageReduction: number;
  battleStartRandomComponent: boolean;
  sacredRelicRequiredComponents: number;
  crossMaxHpBonus: number;
  crossBreakExplosion: { damage: number; poiseDamage: number; radius: number } | null;
  painMaxOverride: number | null;
}

export function aggregateRelicEffects(relicIds: RelicId[]): AggregatedRelicModifiers {
  const agg: AggregatedRelicModifiers = {
    battleStartRandomEnchant: false,
    turn1FirstSwordDamageBonus: 0,
    battleStartShield: 0,
    battleStartEnchants: [],
    maxHpBonus: 0,
    maxPoiseBonus: 0,
    extraFlaskCharges: 0,
    flaskHealBonus: 0,
    flaskFireBreath: null,
    magnetSidestep: null,
    duelistChainMaxDistance: null,
    duelistChainPullDamage: 0,
    pendulumRepeatBeat4: false,
    firstActionCardDrawBonus: 0,
    twinMetronomeBonus: 0,
    parryReflectRatio: 0,
    firstParryHeal: 0,
    firstParryDraw: 0,
    parryBonusDraw: 0,
    parryDamage: 0,
    staggerDamageBonusThisTurn: 0,
    staggerBonusDraw: 0,
    staggerPoiseRecover: 0,
    staggerNextAttackBonus: 0,
    wallSlamBonusDamage: 0,
    wallSlamBonusPoise: 0,
    wallSlamBounceInward: 0,
    lowHpThreshold: 0,
    lowHpLifestealRatio: 0,
    lowHpChargeSuperArmor: false,
    enchantOverwriteShockwaveDamage: 0,
    enchantTriggerShield: 0,
    enchantDamageBonus: {
      thunder: 0,
      fire: 0,
      water: 0,
      wind: 0,
      earth: 0,
    },
    enchantBurnBonus: 0,
    burnTickExtraDamage: 0,
    origamiSigilEcho: false,
    trapBonusDamage: 0,
    trapBonusRadius: 0,
    swordDamageBonus: 0,
    swordPoiseBonus: 0,
    magicDamageBonus: 0,
    disablePlayerShield: false,
    firstMoveShield: 0,
    turnStartDrawBonus: 0,
    reshuffleSelfDamage: 0,
    betweenBattleHealBonus: 0,
    beat1AfterimageRatio: 0,
    championPoiseReduction: 0,
    fullHpDoubleDamage: false,
    undyingRevive: null,
    freeMulliganOncePerTurn: false,
    extraTimelineBeatSelfDamage: 0,
    passThroughDoubleNextBeat: false,
    instantFlaskBeat: false,
    battleStartSelfDamage: 0,
    firstTransformBonusHeal: 0,
    selfDamageReduction: 0,
    battleStartRandomComponent: false,
    sacredRelicRequiredComponents: 3,
    crossMaxHpBonus: 0,
    crossBreakExplosion: null,
    painMaxOverride: null,
  };

  for (const id of relicIds) {
    const def = RELIC_DEFINITIONS[id];
    if (!def) continue;
    const fx: RelicEffects = def.effects;
    if (fx.battleStartRandomEnchant) agg.battleStartRandomEnchant = true;
    if (fx.turn1FirstSwordDamageBonus) {
      agg.turn1FirstSwordDamageBonus += fx.turn1FirstSwordDamageBonus;
    }
    if (fx.battleStartShield) agg.battleStartShield += fx.battleStartShield;
    if (fx.battleStartEnchant && !agg.battleStartEnchants.includes(fx.battleStartEnchant)) {
      agg.battleStartEnchants.push(fx.battleStartEnchant);
    }
    if (fx.maxHpBonus) agg.maxHpBonus += fx.maxHpBonus;
    if (fx.maxPoiseBonus) agg.maxPoiseBonus += fx.maxPoiseBonus;
    if (fx.extraFlaskCharges) agg.extraFlaskCharges += fx.extraFlaskCharges;
    if (fx.flaskHealBonus) agg.flaskHealBonus += fx.flaskHealBonus;
    if (fx.flaskFireBreath) agg.flaskFireBreath = fx.flaskFireBreath;
    if (fx.magnetSidestep) agg.magnetSidestep = fx.magnetSidestep;
    if (fx.duelistChainMaxDistance !== undefined) {
      agg.duelistChainMaxDistance =
        agg.duelistChainMaxDistance === null
          ? fx.duelistChainMaxDistance
          : Math.min(agg.duelistChainMaxDistance, fx.duelistChainMaxDistance);
    }
    if (fx.duelistChainPullDamage) agg.duelistChainPullDamage += fx.duelistChainPullDamage;
    if (fx.pendulumRepeatBeat4) agg.pendulumRepeatBeat4 = true;
    if (fx.firstActionCardDrawBonus) agg.firstActionCardDrawBonus += fx.firstActionCardDrawBonus;
    if (fx.twinMetronomeBonus) agg.twinMetronomeBonus += fx.twinMetronomeBonus;
    if (fx.parryReflectRatio) agg.parryReflectRatio += fx.parryReflectRatio;
    if (fx.firstParryHealAndDraw) {
      agg.firstParryHeal += fx.firstParryHealAndDraw.heal;
      agg.firstParryDraw += fx.firstParryHealAndDraw.draw;
    }
    if (fx.parryBonusDraw) agg.parryBonusDraw += fx.parryBonusDraw;
    if (fx.parryDamage) agg.parryDamage += fx.parryDamage;
    if (fx.staggerDamageBonusThisTurn) {
      agg.staggerDamageBonusThisTurn += fx.staggerDamageBonusThisTurn;
    }
    if (fx.staggerBonusDraw) agg.staggerBonusDraw += fx.staggerBonusDraw;
    if (fx.staggerPoiseRecover) agg.staggerPoiseRecover += fx.staggerPoiseRecover;
    if (fx.staggerNextAttackBonus) agg.staggerNextAttackBonus += fx.staggerNextAttackBonus;
    if (fx.wallSlamBonusDamage) agg.wallSlamBonusDamage += fx.wallSlamBonusDamage;
    if (fx.wallSlamBonusPoise) agg.wallSlamBonusPoise += fx.wallSlamBonusPoise;
    if (fx.wallSlamBounceInward) agg.wallSlamBounceInward += fx.wallSlamBounceInward;
    if (fx.lowHpThreshold) agg.lowHpThreshold = Math.max(agg.lowHpThreshold, fx.lowHpThreshold);
    if (fx.lowHpLifestealRatio) agg.lowHpLifestealRatio += fx.lowHpLifestealRatio;
    if (fx.lowHpChargeSuperArmor) agg.lowHpChargeSuperArmor = true;
    if (fx.enchantOverwriteShockwaveDamage) {
      agg.enchantOverwriteShockwaveDamage += fx.enchantOverwriteShockwaveDamage;
    }
    if (fx.enchantTriggerShield) agg.enchantTriggerShield += fx.enchantTriggerShield;
    if (fx.enchantDamageBonus) {
      for (const el of Object.keys(fx.enchantDamageBonus) as ElementType[]) {
        agg.enchantDamageBonus[el] += fx.enchantDamageBonus[el] ?? 0;
      }
    }
    if (fx.enchantBurnBonus) agg.enchantBurnBonus += fx.enchantBurnBonus;
    if (fx.burnTickExtraDamage) agg.burnTickExtraDamage += fx.burnTickExtraDamage;
    if (fx.origamiSigilEcho) agg.origamiSigilEcho = true;
    if (fx.trapBonusDamage) agg.trapBonusDamage += fx.trapBonusDamage;
    if (fx.trapBonusRadius) agg.trapBonusRadius += fx.trapBonusRadius;
    if (fx.swordDamageBonus) agg.swordDamageBonus += fx.swordDamageBonus;
    if (fx.swordPoiseBonus) agg.swordPoiseBonus += fx.swordPoiseBonus;
    if (fx.magicDamageBonus) agg.magicDamageBonus += fx.magicDamageBonus;
    if (fx.disablePlayerShield) agg.disablePlayerShield = true;
    if (fx.firstMoveShield) agg.firstMoveShield += fx.firstMoveShield;
    if (fx.turnStartDrawBonus) agg.turnStartDrawBonus += fx.turnStartDrawBonus;
    if (fx.reshuffleSelfDamage) agg.reshuffleSelfDamage += fx.reshuffleSelfDamage;
    if (fx.betweenBattleHealBonus) agg.betweenBattleHealBonus += fx.betweenBattleHealBonus;
    if (fx.beat1AfterimageRatio) {
      agg.beat1AfterimageRatio = Math.max(agg.beat1AfterimageRatio, fx.beat1AfterimageRatio);
    }
    if (fx.championPoiseReduction) agg.championPoiseReduction += fx.championPoiseReduction;
    if (fx.fullHpDoubleDamage) agg.fullHpDoubleDamage = true;
    if (fx.undyingRevive) agg.undyingRevive = fx.undyingRevive;
    if (fx.freeMulliganOncePerTurn) agg.freeMulliganOncePerTurn = true;
    if (fx.extraTimelineBeatSelfDamage) {
      agg.extraTimelineBeatSelfDamage += fx.extraTimelineBeatSelfDamage;
    }
    if (fx.passThroughDoubleNextBeat) agg.passThroughDoubleNextBeat = true;
    if (fx.instantFlaskBeat) agg.instantFlaskBeat = true;
    if (fx.battleStartSelfDamage) agg.battleStartSelfDamage += fx.battleStartSelfDamage;
    if (fx.firstTransformBonusHeal) agg.firstTransformBonusHeal += fx.firstTransformBonusHeal;
    if (fx.selfDamageReduction) agg.selfDamageReduction += fx.selfDamageReduction;
    if (fx.battleStartRandomComponent) agg.battleStartRandomComponent = true;
    if (fx.sacredRelicRequiredComponents !== undefined) {
      agg.sacredRelicRequiredComponents = Math.min(
        agg.sacredRelicRequiredComponents,
        fx.sacredRelicRequiredComponents
      );
    }
    if (fx.crossMaxHpBonus) agg.crossMaxHpBonus += fx.crossMaxHpBonus;
    if (fx.crossBreakExplosion) agg.crossBreakExplosion = fx.crossBreakExplosion;
    if (fx.painMaxOverride !== undefined) {
      agg.painMaxOverride =
        agg.painMaxOverride === null
          ? fx.painMaxOverride
          : Math.min(agg.painMaxOverride, fx.painMaxOverride);
    }
  }

  return agg;
}

export function getRelicDefinition(id: RelicId): RelicDefinition | undefined {
  return RELIC_DEFINITIONS[id];
}

export function getRelicDisplayForHero(
  id: RelicId,
  heroId: HeroId = 'spellblade'
): RelicDefinition | undefined {
  const def = RELIC_DEFINITIONS[id];
  if (!def) return undefined;
  if (heroId === 'blood_nun' && id === 'champion_blood_axe') {
    return {
      ...def,
      description: '你所有 [近战 / 血祭] 牌基础伤害 +4、削韧 +1。',
    };
  }
  return def;
}
