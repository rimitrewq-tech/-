import { CARD_DEFINITIONS, ELEMENT_META } from './cards';
import type { CardDefId } from './types';

export type KeywordId =
  | 'enchant_thunder'
  | 'enchant_fire'
  | 'enchant_water'
  | 'enchant_wind'
  | 'enchant_earth'
  | 'enchant_passive'
  | 'shield'
  | 'burn'
  | 'poise_break'
  | 'iframes'
  | 'pass_through'
  | 'parry'
  | 'super_armor'
  | 'knockback_wall'
  | 'knockback_immune'
  | 'quickcast'
  | 'frost_sigil'
  | 'ember_mine'
  | 'gravity_pull'
  | 'execute'
  | 'stonewall_counter'
  | 'combo_tempo'
  | 'exhaust_power'
  | 'bulwark_sigil'
  | 'sky_thunder_sigil'
  | 'gale_vortex_sigil'
  | 'sigil_resonance'
  | 'shred_shield'
  | 'shield_crush'
  | 'poise_recover'
  | 'snowman_daze'
  | 'abyssal_cursed_field'
  | 'forged_dual_tag'
  | 'crow_scramble'
  | 'azure_pierce'
  | 'pain_transform'
  | 'blood_sacrifice'
  | 'sacred_relic'
  | 'cross_aura'
  | 'martyrdom_proxy';

export interface KeywordTip {
  id: KeywordId;
  title: string;
  color: string;
  summary: string;
}

export const KEYWORD_GLOSSARY: Record<KeywordId, KeywordTip> = {
  enchant_thunder: {
    id: 'enchant_thunder',
    title: '雷附魔',
    color: ELEMENT_META.thunder.color,
    summary: '保留至下一次打出「剑术」时触发并消耗：本次伤害额外 +4。',
  },
  enchant_fire: {
    id: 'enchant_fire',
    title: '火附魔',
    color: ELEMENT_META.fire.color,
    summary: '保留至下一次「剑术」命中时触发并消耗：附加 2 层燃烧。',
  },
  enchant_water: {
    id: 'enchant_water',
    title: '水附魔',
    color: ELEMENT_META.water.color,
    summary: '保留至下一次「剑术」命中时触发并消耗：击退目标 1 格（撞墙可触发额外伤害与削韧）。',
  },
  enchant_wind: {
    id: 'enchant_wind',
    title: '风附魔',
    color: ELEMENT_META.wind.color,
    summary: '保留至下一次打出「剑术」时触发并消耗：本次剑术攻击范围 +1 格。',
  },
  enchant_earth: {
    id: 'enchant_earth',
    title: '地附魔',
    color: ELEMENT_META.earth.color,
    summary: '保留至下一次打出「剑术」时触发并消耗：同时获得 5 点护盾。',
  },
  enchant_passive: {
    id: 'enchant_passive',
    title: '元素附魔（职业被动）',
    color: '#D4AF6A',
    summary: '打出任意「魔法」牌获得对应元素附魔（新元素会覆盖旧附魔，部分招式可同时附带双重元素）；仅在下一次「剑术」牌时触发并消耗。',
  },
  shield: {
    id: 'shield',
    title: '护盾',
    color: '#93C5FD',
    summary: '抵消等量直接伤害（回合末未消耗的护盾清零）。拥有护盾时，若攻击未能击穿护盾（无过量伤害），不会受到任何削韧伤害。',
  },
  burn: {
    id: 'burn',
    title: '燃烧',
    color: ELEMENT_META.fire.color,
    summary: '每拍结束时，目标直接失去等同于当前燃烧层数的生命值（无视护盾），随后燃烧层数减 1。',
  },
  poise_break: {
    id: 'poise_break',
    title: '削韧与破防',
    color: '#FBBF24',
    summary: '韧性归零时立刻打断目标本回合后续所有排布动作；敌人破防后直到回合末承受伤害 ×1.5，下回合初韧性回满。',
  },
  iframes: {
    id: 'iframes',
    title: '无敌帧',
    color: '#7DD3FC',
    summary: '本拍完全免疫所有敌方攻击伤害、削韧与击退，可安全穿越挥砍、冲锋或远程狙击。',
  },
  pass_through: {
    id: 'pass_through',
    title: '穿身绕背',
    color: '#6CE0B3',
    summary: '专门移动牌在空间足够时可穿过对手并自动转身。敌人的两拍蓄力攻击会锁定原方向停在原地挥出，而普通攻击则会转身朝向主角出招。',
  },
  parry: {
    id: 'parry',
    title: '弹反',
    color: '#F8D46B',
    summary: '本拍受到敌方「近战」攻击时免伤，并反扣对手 3 点韧性（不无条件打断，仅在打空韧性时触发破防打断；无法弹反远程法术或弓箭）。',
  },
  super_armor: {
    id: 'super_armor',
    title: '霸体',
    color: '#F59E0B',
    summary: '霸体期间完全不受削韧伤害，免疫破防打断与击退，可顶着敌人重击稳定挥出蓄力斩击。',
  },
  knockback_wall: {
    id: 'knockback_wall',
    title: '击退与撞墙',
    color: '#F97352',
    summary: '被击退撞到 1 格或 9 格边界壁时，额外承受 4 点撞墙伤害与 1 点削韧（若护盾完全吸收撞墙伤则免削韧）。',
  },
  knockback_immune: {
    id: 'knockback_immune',
    title: '免击退',
    color: '#C79B63',
    summary: '本拍承受攻击时不会被推离当前格子，防止撞墙吃额外伤害或被推离输出位置。',
  },
  quickcast: {
    id: 'quickcast',
    title: '速咏瞬发',
    color: ELEMENT_META.thunder.color,
    summary: '上一拍打出「剑术」时触发：本回合后续排入的下一张 2 拍卡牌压缩为 1 拍瞬发（可直接放入第 4 拍）。',
  },
  frost_sigil: {
    id: 'frost_sigil',
    title: '延时法阵（2 拍引爆）',
    color: ELEMENT_META.water.color,
    summary: '在目标格埋下冰霜法阵，经过 2 拍后于拍末自动引爆，对该格及左右相邻共 3 格敌人造成 12 伤与 3 削韧。',
  },
  ember_mine: {
    id: 'ember_mine',
    title: '触发陷阱（踏入引爆）',
    color: ELEMENT_META.fire.color,
    summary: '在地面埋下火焰印记；任意敌人移动、翻越、被击退或被牵引进该格时立刻引爆，造成 10 伤、1 削韧、3 层燃烧并打断其移动。',
  },
  gravity_pull: {
    id: 'gravity_pull',
    title: '牵引控位',
    color: '#A78BFA',
    summary: '将目标朝自己拉近最多 2 格（遇自身停在前一格）；若路径上存在地面触发陷阱，会立刻将敌人拽入引爆。',
  },
  execute: {
    id: 'execute',
    title: '破防处决',
    color: '#F87171',
    summary: '目标处于破防失衡状态时基础伤害由 8 提升至 24（叠加破防 1.5 倍易伤可直接打出 36 点高额斩杀）。',
  },
  stonewall_counter: {
    id: 'stonewall_counter',
    title: '近战反震',
    color: ELEMENT_META.earth.color,
    summary: '本拍受到近战攻击时，立刻将对手击退 2 格并反伤 6 点（若对手靠墙还会连带触发撞墙伤与削韧）。',
  },
  combo_tempo: {
    id: 'combo_tempo',
    title: '剑魔交替连携',
    color: '#7DD3FC',
    summary: '按时间轴顺序交替排布「剑术」与「魔法」，满足上一拍类别条件即可触发额外伤害、后跃抽牌、无敌帧或速咏瞬发。',
  },
  exhaust_power: {
    id: 'exhaust_power',
    title: '能力 · 消耗',
    color: '#C084FC',
    summary: '生效后移出本场战斗牌库（进入消耗堆），提供持续整场战斗的核心增益效果。',
  },
  bulwark_sigil: {
    id: 'bulwark_sigil',
    title: '磐石壁垒（持续 2 回合）',
    color: ELEMENT_META.earth.color,
    summary: '在目标格升起石阵阻挡敌人移入；敌人撞上时立刻被阻停，承受 8 伤与 2 削韧并震碎石阵。',
  },
  sky_thunder_sigil: {
    id: 'sky_thunder_sigil',
    title: '延迟雷阵（2 拍引爆）',
    color: ELEMENT_META.thunder.color,
    summary: '经过 2 拍后于拍末降下雷霆轰击阵心格，造成 15 伤与 3 削韧。',
  },
  gale_vortex_sigil: {
    id: 'gale_vortex_sigil',
    title: '风涡牵引（1 拍触发）',
    color: ELEMENT_META.wind.color,
    summary: '经过 1 拍后于拍末爆发，对阵心及左右相邻 1 格造成 6 伤，并将范围内敌人向阵心拉近 1 格。',
  },
  sigil_resonance: {
    id: 'sigil_resonance',
    title: '法阵共鸣引爆',
    color: '#F5C451',
    summary: '立刻引爆场上所有未爆的我方延迟法阵与地雷，并在本回合曾布阵的所有格子上各降下一道 10 伤、2 削韧的共鸣冲击。',
  },
  shred_shield: {
    id: 'shred_shield',
    title: '破盾碎甲',
    color: '#FBBF24',
    summary: '在计算本次伤害前，先直接击碎目标至多 10 点护盾，确保削韧与直接伤害穿透厚盾。',
  },
  shield_crush: {
    id: 'shield_crush',
    title: '铁壁反冲',
    color: ELEMENT_META.earth.color,
    summary: '本拍末若自身仍保有护盾，向前方 1~2 格释放等同于剩余护盾值的重压冲击。',
  },
  poise_recover: {
    id: 'poise_recover',
    title: '回复韧性',
    color: '#6CE0B3',
    summary: '立刻回复自身韧性值并强化本回合下一次攻击与下回合抽牌，稳住对攻节奏。',
  },
  snowman_daze: {
    id: 'snowman_daze',
    title: '雪盔惊愕',
    color: '#7DD3FC',
    summary: '本拍免疫一切伤害与击退；若敌人本拍对你发动攻击，取消其下一拍行动。',
  },
  abyssal_cursed_field: {
    id: 'abyssal_cursed_field',
    title: '深渊绝界',
    color: '#C084FC',
    summary: '本回合敌我双方均无法获得护盾与回复生命，且受到的一切伤害翻倍。',
  },
  forged_dual_tag: {
    id: 'forged_dual_tag',
    title: '剑魔双印',
    color: '#F5C451',
    summary: '同时拥有剑术与魔法双标签，打出时可同时触发已有附魔并付与自身附魔。',
  },
  crow_scramble: {
    id: 'crow_scramble',
    title: '鸦群扰位',
    color: '#6CE0B3',
    summary: '席卷全场 9 格，命中后将敌人随机传送到场上另一空闲格子。',
  },
  azure_pierce: {
    id: 'azure_pierce',
    title: '雷罡破盾',
    color: '#F8D46B',
    summary: '携带雷附魔释放时完全无视目标护盾，并额外造成 2 点削韧。',
  },
  pain_transform: {
    id: 'pain_transform',
    title: '苦痛圣痕 · 炽血变身',
    color: '#F43F5E',
    summary:
      '受敌伤害每掉 1 血获 1 点苦痛，自残每掉 1 血获 2 点苦痛。满 25 点自动变身「炽血圣女」（持续本回合剩余拍数+下一整回合）：降下 1~3 格 8 伤 2 削韧圣血冲击并回 10 血；变身期间所有攻击 +5 伤、+1 削韧、射程 +1 且带霸体与 10% 吸血。',
  },
  blood_sacrifice: {
    id: 'blood_sacrifice',
    title: '血祭自残',
    color: '#FB7185',
    summary:
      '扣除自身生命值以换取高额伤害或回复，且按原自残血量获得双倍苦痛、同时累加圣器受伤强化次数与十字架回血光环。',
  },
  sacred_relic: {
    id: 'sacred_relic',
    title: '合成圣器（受击成长神器）',
    color: '#F59E0B',
    summary:
      '注入 3 个组件（活体圣骸盒为 2 个）立刻合成 1 拍专属神器牌置入手牌并留存至本战结束。本场内每次受伤或自残均永久令其伤害 +2、每累计 3 次削韧 +1。',
  },
  cross_aura: {
    id: 'cross_aura',
    title: '十字架阵地与光环',
    color: '#34D399',
    summary:
      '十字架不阻挡我方移动，但可阻挡敌人移动与击退。所有十字架光环覆盖「其所在格及左右各 1 格」共 3 格区域。',
  },
  martyrdom_proxy: {
    id: 'martyrdom_proxy',
    title: '十字代受（伤害转嫁）',
    color: '#C084FC',
    summary: '本回合内你承受的一切伤害（含自残与敌攻）均由场上我方十字架代扣血量，且你依然正常获得苦痛与受伤计数。',
  },
};

export function getKeywordsForCard(defId: CardDefId): KeywordTip[] {
  const def = CARD_DEFINITIONS[defId];
  const ids: KeywordId[] = [];
  const add = (id: KeywordId) => {
    if (!ids.includes(id)) ids.push(id);
  };

  // 1. Element / Dual-element enchant tips
  if (def.dualElements) {
    for (const el of def.dualElements) {
      add(`enchant_${el}` as KeywordId);
    }
  } else if (def.element) {
    add(`enchant_${def.element}` as KeywordId);
  }

  // 2. Card-specific core mechanics
  if (def.exhaust || def.activatesElementalResonance) {
    add('exhaust_power');
    add('enchant_passive');
  }
  if (def.placesTrap === 'frost_sigil') add('frost_sigil');
  if (def.placesTrap === 'bulwark_stone_sigil') add('bulwark_sigil');
  if (def.placesTrap === 'sky_thunder_sigil') {
    add('sky_thunder_sigil');
    add('poise_break');
  }
  if (def.placesTrap === 'gale_vortex_sigil') add('gale_vortex_sigil');
  if (def.placesTrap === 'ember_mine') {
    add('ember_mine');
    add('burn');
    add('poise_break');
  }
  if (def.detonatesAllSigilsAndResonates) {
    add('sigil_resonance');
    add('poise_break');
  }
  if (def.comboFromSwordQuickcast) {
    add('quickcast');
    add('combo_tempo');
  }
  if (
    def.comboFromSwordBackstepDraw ||
    def.comboFromMagicBonusAndIFrames ||
    def.comboFromMagicBackstepDraw ||
    def.comboFromSwordDoubleDamageAndStep ||
    def.comboFromMagicShield ||
    def.preservesComboChain ||
    def.dualBeatSwordMagic
  ) {
    add('combo_tempo');
  }
  if (def.staggerExecuteBaseDamage) {
    add('execute');
    add('poise_break');
  }
  if (def.stonewallCounter) {
    add('stonewall_counter');
    add('shield');
    add('knockback_wall');
  }
  if (def.ironwallShieldCrush) {
    add('shield_crush');
    add('shield');
  }
  if (def.shredShieldBeforeHit) {
    add('shred_shield');
  }
  if (def.poiseRecoverOnPlay) {
    add('poise_recover');
  }
  if (def.enchantSuperArmorAndPoise) {
    add('super_armor');
    add('enchant_passive');
  }
  if (def.doubleEnchantEffect) {
    add('enchant_passive');
    add('enchant_thunder');
    add('enchant_fire');
    add('enchant_water');
    add('enchant_wind');
    add('enchant_earth');
  }
  if (def.pullDistance) {
    add('gravity_pull');
    add('ember_mine');
  }
  if (def.dazeAttackerNextBeat) {
    add('snowman_daze');
    add('iframes');
  }
  if (def.abyssalDoubleDamageNoShieldHeal) {
    add('abyssal_cursed_field');
  }
  if (def.forgedSpellblade) {
    add('forged_dual_tag');
    add('combo_tempo');
  }
  if (def.allBoardAttack && def.scrambleEnemyPosition) {
    add('crow_scramble');
  }
  if (def.thunderIgnoreShieldBonusPoise) {
    add('azure_pierce');
    add('enchant_thunder');
  }

  // 3. Universal mechanical flags
  if (def.shield || def.comboFromMagicShield) add('shield');
  if (
    def.burn ||
    def.bonusVsBurningDamage ||
    def.element === 'fire' ||
    def.dualElements?.includes('fire')
  ) {
    add('burn');
  }
  if (def.element === 'water' || (def.knockback ?? 0) > 0) add('knockback_wall');
  if (def.element === 'earth') add('shield');
  if (def.parry) {
    add('parry');
    add('poise_break');
  }
  if (def.iFrames || def.comboFromMagicBonusAndIFrames) add('iframes');
  if (def.canPassThrough || def.vaultBehind) add('pass_through');
  if (def.knockbackImmune) add('knockback_immune');
  if (
    (def.poiseDamage ?? 0) > 0 ||
    (def.beat1PoiseDamage ?? 0) > 0 ||
    (def.beat2PoiseDamage ?? 0) > 0
  ) {
    add('poise_break');
  }

  // 4. Blood Oath Nun mechanics
  if (
    def.selfDamage ||
    def.bloodHoningTicks ||
    def.eternalPenance ||
    def.painTransmutation ||
    def.martyrBracePainOnHit ||
    def.saintessIgnoreShieldBonusPoise ||
    def.refluxBonusHealPerHit
  ) {
    add('blood_sacrifice');
    add('pain_transform');
  }
  if (
    def.injectComponent ||
    def.injectRandomComponents ||
    def.prematureLiberation ||
    def.codexDoubleRelicCast ||
    def.isSacredRelicCard ||
    def.bloodHoningTicks
  ) {
    add('sacred_relic');
  }
  if (
    def.placesCross ||
    def.blinkToCross ||
    def.divineRetribution ||
    def.carryCrossExecution ||
    def.crossCrashBonusDamage
  ) {
    add('cross_aura');
  }
  if (def.martyrdomProxy) {
    add('martyrdom_proxy');
    add('cross_aura');
  }
  if (def.chargeSuperArmorBeat1) {
    add('super_armor');
  }
  if (def.heroId === 'blood_nun' && ids.length === 0) {
    add('pain_transform');
  }

  // 5. General enchant passive for Spellblade swordplay / magic cards if not already crowded
  if (
    def.heroId !== 'blood_nun' &&
    (def.category === 'sword' || def.category === 'magic') &&
    !def.doubleEnchantEffect
  ) {
    add('enchant_passive');
  }

  return ids.map((id) => KEYWORD_GLOSSARY[id]);
}
