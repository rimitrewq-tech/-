import { CARD_DEFINITIONS } from './cards';
import type {
  EventOptionDefinition,
  ExpeditionEventDefinition,
  ExpeditionEventId,
  RunState,
} from '../types';

/**
 * =============================================================================
 * 第一章 · 北境十重奇遇事件注册表（10 Narrative Events）
 * =============================================================================
 */
export const EXPEDITION_EVENTS: Record<ExpeditionEventId, ExpeditionEventDefinition> = {
  frozen_reflection: {
    id: 'frozen_reflection',
    title: '冰面下的倒影',
    subtitle: '镜湖滞影',
    locationTag: '封冻明镜湖',
    artTone: 'frost',
    narrative: [
      '冻湖薄冰如镜，冰下的“你”却比你慢了半拍。',
      '它举起冰铸的怪刃，微笑着隔着冰面向你伸出手。',
    ],
    options: [
      {
        id: 'clap_reflection',
        label: '与冰下倒影击掌',
        hint: '复制牌库中任意 1 张牌，但这张镜像牌每次打出扣自身 4 点生命值',
        effects: {
          openDuplicateCursedPicker: { selfDamageOnPlay: 4 },
          outcomeText:
            '冰下的手掌与你严丝合缝地相抵。一缕刺骨寒意顺着指尖钻入剑契，一张泛着镜面寒光的复制牌已落入牌库。',
        },
      },
      {
        id: 'shatter_reflection',
        label: '一剑刺碎倒影',
        hint: '立刻进入 3 回合限时镜像战（HP 55、韧性 4）；3 回合内击杀获专属遗物「镜中残影」，超时无奖励',
        effects: {
          triggerSpecialBattle: {
            enemyId: 'frost_mirror_self',
            title: '3 回合限时镜像战 · 冰霜倒影',
            turnLimit: 3,
            rewardRelicId: 'mirror_afterimage',
            victoryMessage:
              '冰铸的倒影在最后一剑下轰然崩碎，化作一缕紧随你首拍剑锋的寒光——获得专属遗物「镜中残影」。',
            timeoutMessage:
              '第三回合的风雪落下，薄冰裂开细纹，冰霜倒影笑着沉入湖底消失不见……此战未能斩获奖励。',
            sourceEventId: 'frozen_reflection',
          },
          outcomeText:
            '剑尖贯入镜面！薄冰碎裂的刹那，冰下那个慢半拍的“你”提着寒刃破冰而出，直扑面门！',
        },
      },
    ],
  },

  champion_scabbard: {
    id: 'champion_scabbard',
    title: '神选冠军的旧剑鞘',
    subtitle: '雪屋盲母',
    locationTag: '风雪孤屋',
    artTone: 'shrine',
    narrative: [
      '暴风雪的木屋里，一名失明的老妇人正反复擦拭一把空剑鞘。',
      '她错把你的脚步当成了南下的儿子——那个在比武中胜出、被推上神坛的北境神选冠军。',
    ],
    options: [
      {
        id: 'accept_scabbard',
        label: '沉默着接过她递来的旧剑鞘',
        hint: '获得专属遗物「母亲的旧剑鞘」',
        effects: {
          grantRelicId: 'mothers_scabbard',
          outcomeText:
            '你没有出声，只是双手接过那只被擦得温润发亮的旧剑鞘。老妇人安心地笑了笑，轻轻合上了门。',
        },
      },
      {
        id: 'tell_cruel_truth',
        label: '残忍地告诉她真相：英灵殿正在坍塌，他已经快疯了',
        hint: '获得专属遗物「碎心冻核」（所有攻击对满血敌人伤害翻倍，无负面代价）',
        effects: {
          grantRelicId: 'shattered_heart_core',
          outcomeText:
            '木屋陷入死寂。老妇人无声落泪，颤抖着将一块藏了一辈子的诅咒冰核塞进你的掌心：“若他真已失心……便替我早些解脱他吧。”',
        },
      },
      {
        id: 'add_firewood_leave',
        label: '替她添一把柴，悄然离开',
        hint: '回复 12 点生命值',
        effects: {
          hpDelta: 12,
          outcomeText:
            '你悄悄将干柴架进炉火，在温暖的松烟里稍作歇息，随即推门重返风雪之中。',
        },
      },
    ],
  },

  mad_barbarians_snowman: {
    id: 'mad_barbarians_snowman',
    title: '失智野蛮人的“过家家”',
    subtitle: '血雪部落',
    locationTag: '残破部落营地',
    artTone: 'frost',
    narrative: [
      '三名满身血污的失智狂暴者围坐在一堆歪斜的雪人旁，正笨拙地给雪人戴上破头盔，像极了曾经温暖的北境部落。',
      '雪人脚下压着半截新鲜的旅人行囊。',
    ],
    options: [
      {
        id: 'steal_pack',
        label: '趁他们专注，伸手偷走脚下的行囊',
        hint: '50% 概率获得随机 1 件常规遗物 + 1 张稀有卡；50% 概率惊动他们，爆发遭遇战',
        effects: {
          chanceLootOrAmbush: {
            winChance: 0.5,
            ambushBattle: {
              enemyId: 'dual_berserkers',
              title: '遭遇战 · 失智狂暴双煞',
              victoryMessage: '你击倒了两名陷入狂乱的北境蛮兵，风雪中只剩歪斜的雪人独自矗立。',
              sourceEventId: 'mad_barbarians_snowman',
            },
            winText:
              '你屏息凝神抽走了雪人脚下的旅人行囊，三名狂暴者浑然未觉，依旧咯咯笑着拍打雪人肩头。',
            loseText:
              '行囊扯动时雪人轰然倾倒！两名满眼血丝的狂暴者猛然回头，嘶吼着抡起双斧朝你扑来！',
          },
          outcomeText: '你俯下身，悄悄探向雪人脚下的行囊……',
        },
      },
      {
        id: 'place_helmet_on_snowman',
        label: '帮他们把掉在地上的头盔扣回雪人头上',
        hint: '获得专属卡「雪人铁盔」（姿态 · 1拍免疫一切伤害与击退，敌人攻击你则取消其下一拍行动）',
        effects: {
          grantCardDefId: 'snowman_helmet',
          outcomeText:
            '狂暴者们把你误认成了北境同族，欢呼着拍打胸膛，硬把那枚沉甸甸的铁盔塞进了你怀里。',
        },
      },
    ],
  },

  eldritch_rift: {
    id: 'eldritch_rift',
    title: '邪神契约的裂缝',
    subtitle: '永生深渊',
    locationTag: '漆黑冻土裂隙',
    artTone: 'ruin',
    narrative: [
      '冻土裂开一道漆黑深渊，和当年帝皇签下永生契约时一模一样。',
      '低语钻进脑海：“生与死早已是笑话……砸碎你那可笑的酒瓶，换真正的‘不死’吧。”',
    ],
    options: [
      {
        id: 'shatter_flasks_pact',
        label: '打碎元素瓶，签下残缺永生契约',
        hint: '永久失去所有元素瓶（本局无法再喝药），换取专属遗物「不死者的裂心」（每战死而复生 25 血并破全敌韧 +4 伤）',
        requiresFlasksEnabled: true,
        effects: {
          disableFlasks: true,
          grantRelicId: 'undying_cracked_heart',
          outcomeText:
            '玻璃碎裂在漆黑裂隙边缘，琥珀甘露瞬间蒸发。一颗带着狰狞裂纹的黑红心脏在你胸腔里搏动起来。',
        },
      },
      {
        id: 'feed_card_to_rift',
        label: '往裂缝里扔进 1 张牌喂给邪神',
        hint: '永久销毁任意 1 张牌，换取禁忌卡「深渊断界」（本回合双方禁盾禁疗、一切伤害翻倍）',
        minDeckSize: 6,
        effects: {
          openCardPurgePicker: true,
          purgeThenGrantCardDefId: 'abyssal_sever',
          outcomeText:
            '那张剑契飘入裂缝便被黑雾吞噬，紧接着一道漆黑断界符文反吐而出，烙印在你的牌库之中。',
        },
      },
      {
        id: 'cover_ears_leave',
        label: '捂住耳朵快步离开',
        hint: '无事发生',
        effects: {
          outcomeText: '你死死按住太阳穴疾步远离裂隙，那股甜腻而癫狂的低语渐渐被风雪吞没。',
        },
      },
    ],
  },

  endless_corpse_gamble: {
    id: 'endless_corpse_gamble',
    title: '永不落幕的冰尸牌局',
    subtitle: '枯骨博弈',
    locationTag: '废墟贵族酒馆',
    artTone: 'ruin',
    narrative: [
      '废墟酒馆里，一具身穿旧帝国贵族礼服的枯骨正坐在桌前洗着骨牌，空洞的眼眶转向你，指骨轻敲桌面。',
      '“押上 8 点鲜血即可翻牌——赢了筹码步步加倍，随时可以见好就收；输了也只是前功尽弃，绝不塞你废牌。”',
    ],
    options: [
      {
        id: 'sit_at_gamble_table',
        label: '入座开局（每轮押 8 HP，连胜最高赢取「死神的出千骨骰」）',
        hint: '第1轮 75% 胜→随机进阶卡；第2轮 50%→自选稀有卡+删1初始牌；第3轮 35%→专属遗物「死神的出千骨骰」',
        minHp: 9,
        effects: {
          openCorpseGamble: true,
          outcomeText: '枯骨优雅地欠身致意，将三枚泛着冷光的骨牌推至桌心。',
        },
      },
      {
        id: 'decline_gamble',
        label: '转身离开酒馆',
        hint: '无事发生',
        effects: {
          outcomeText: '你没有理会枯骨的邀约，听着身后骨牌清脆碰撞的回声走出废墟。',
        },
      },
    ],
  },

  mad_ghost_forge: {
    id: 'mad_ghost_forge',
    title: '发疯的北境鬼火炉',
    subtitle: '幽蓝锻砧',
    locationTag: '冰谷幽蓝火炉',
    artTone: 'ember',
    narrative: [
      '冰谷深处烧着一座幽蓝鬼火炉，半身冻成冰雕的北境老铁匠狂砸铁砧：',
      '“好铁不该躺着！扔两块破烂进来，老子给你焊成一把活刀！”',
    ],
    options: [
      {
        id: 'forge_spellblade_card',
        label: '投入 1 张 [剑术] + 1 张 [魔法] 强行锻合',
        hint: '永久移除这两张牌，焊成 1 拍双标签定制卡「锻合魔刃」（伤害为两卡之和 80% 向上取整，附带魔法附魔与特效）',
        requiresForgeablePair: true,
        effects: {
          openForgePicker: true,
          outcomeText:
            '幽蓝鬼火轰然冲天！老铁匠大笑着一锤定音，将剑锋与魔纹硬生生焊成了一柄鸣啸不止的活刃！',
        },
      },
      {
        id: 'quench_slashes_in_ghostfire',
        label: '把整副牌库在鬼火里过一遍',
        hint: '牌库里所有「挥剑」永久变为疯魔版：伤害 +3，但每次打出自身扣 1 点血',
        requiresSlashCard: true,
        effects: {
          frenzyAllSlashes: { bonusDamage: 3, selfDamageOnPlay: 1 },
          outcomeText:
            '整副剑契掠过幽蓝炉焰，每一张「挥剑」的刃口都燃起了诡异鬼火——更加锋利，却也渴饮持剑者之血。',
        },
      },
      {
        id: 'leave_ghost_forge',
        label: '转身离开',
        hint: '无事发生',
        effects: {
          outcomeText: '你收剑退后，任由疯狂的打铁声在冰谷间回荡。',
        },
      },
    ],
  },

  suspended_valhalla_shard: {
    id: 'suspended_valhalla_shard',
    title: '悬在半空的英灵殿碎片',
    subtitle: '凝滞金石',
    locationTag: '坠落圣殿残垣',
    artTone: 'shrine',
    narrative: [
      '一块刻满金色战纹的英灵殿石板静静悬停在半空，四周飘落的雪花在触及金光的瞬间彻底静止。',
      '细碎的金色时沙正不断从石板裂隙间渗落。',
    ],
    options: [
      {
        id: 'touch_timeless_shard',
        label: '触碰静止的时空碎片',
        hint: '获得专属遗物「断裂的英灵沙漏」（时间轴扩为 5 拍；每有 1 拍未造成伤害扣 1 血）',
        effects: {
          grantRelicId: 'broken_valhalla_hourglass',
          outcomeText:
            '指尖触及石板的瞬间，时间流逝猛地拉长了一瞬。一只裂纹纵横的金沙漏落入你掌中。',
        },
      },
      {
        id: 'scrape_gold_dust',
        label: '用剑敲下金粉撒在武器上',
        hint: '当前牌库中所有 2 拍卡牌永久获得 +5 基础伤害',
        requiresTwoBeatCard: true,
        effects: {
          boostTwoBeatCardsDamage: 5,
          outcomeText:
            '璀璨金粉沿着剑脊渗入重招铭文，你牌库中所有 2 拍重击都沉重得足以裂冰断岳。',
        },
      },
      {
        id: 'wait_until_fall',
        label: '等它坠毁后离开',
        hint: '回复 10 点生命值',
        effects: {
          hpDelta: 10,
          outcomeText:
            '你在静谧的金光下调息片刻，待石板耗尽余晖轰然坠入雪堆后，才再度启程。',
        },
      },
    ],
  },

  three_eyed_crow: {
    id: 'three_eyed_crow',
    title: '讨价还价的三眼乌鸦',
    subtitle: '黑羽商贩',
    locationTag: '枯树冻鸦坡',
    artTone: 'ruin',
    narrative: [
      '一只长着三只浑浊金眼的巨鸦蹲在枯树枝头，爪下压着亮晶晶的旧帝国护符与漆黑羽翼。',
      '它歪着头口吐人言：“亮闪闪换亮闪闪！或者……卖我一点滚烫的寿元？”',
    ],
    options: [
      {
        id: 'trade_relic_to_crow',
        label: '把你身上随机 1 件现有遗物丢给它',
        hint: '失去随机 1 件已有遗物，立刻获得 2 件随机新常规遗物',
        minRelics: 1,
        effects: {
          tradeRandomRelicForTwo: true,
          outcomeText:
            '三眼乌鸦嘎嘎大笑着一口吞下你的旧护符，随后从黑羽间抖落了两件沾满雪尘的珍贵遗物！',
        },
      },
      {
        id: 'sell_max_hp_for_crows',
        label: '永久卖掉 15 点最大生命值',
        hint: '最大生命 -15，获得专属卡「鸦群风暴」（魔法·风 · 1拍全场 8 伤 1 削韧并随机打乱敌人位置）',
        minMaxHp: 26,
        effects: {
          maxHpDelta: -15,
          grantCardDefId: 'crow_storm',
          outcomeText:
            '乌鸦的第三只眼骤然亮起，抽走了你一缕温热精魄。漫天黑羽随之俯冲，化作一张蕴含风暴的禁忌魔卡。',
        },
      },
      {
        id: 'shoo_crow_away',
        label: '挥剑赶走它',
        hint: '下一场战斗开始时自动获得 12 点护盾',
        effects: {
          nextBattleStartShield: 12,
          outcomeText:
            '剑风惊起漫天鸦羽，几片坚硬如铁的护身黑羽飘落肩头，将在下场战斗开局为你凝出 12 点护盾。',
        },
      },
    ],
  },

  frozen_ancient_battlefield: {
    id: 'frozen_ancient_battlefield',
    title: '被冰封的古老战场',
    subtitle: '万年冰棺',
    locationTag: '永冻古战壕',
    artTone: 'frost',
    narrative: [
      '透明的万年坚冰下封存着一场惨烈厮杀的残影——一柄噼啪作响的雷光古剑、一具金甲残破的女武神尸骸，以及一团仍在微微蠕动的漆黑阴影。',
      '你的剑锋只能砸开其中一处冰层。',
    ],
    options: [
      {
        id: 'smash_thunder_sword',
        label: '砸开雷光古剑',
        hint: '60% 概率获专属卡「苍雷断空」（2拍 1~5 格 16 伤 2 削韧，带雷附魔无视护盾 +2 削韧）；40% 概率炸裂扣 12 血',
        effects: {
          chanceCardOrDamage: {
            winChance: 0.6,
            cardDefId: 'azure_thunder_cleave',
            failDamage: 12,
            winText:
              '坚冰应声崩裂，湛蓝雷光温顺地缠绕上你的剑锋——你领悟了古战场遗留的绝技「苍雷断空」！',
            loseText:
              '剑锋刚触及冰核，积蓄千年的古雷骤然失控炸裂，狂暴电弧将你震退并灼伤了 12 点生命！',
          },
          outcomeText: '你挥剑狠狠劈向封存雷光古剑的冰层……',
        },
      },
      {
        id: 'smash_golden_corpse',
        label: '砸开金甲尸骸',
        hint: '立刻与半血「坠落女武神残影」（HP 55、韧性 5）开战；获胜必得 1 件常规遗物 + 1 张稀有卡',
        effects: {
          triggerSpecialBattle: {
            enemyId: 'fallen_valkyrie_echo',
            title: '古战强敌 · 坠落女武神残影',
            rewardRandomRelic: true,
            rewardRandomRareCard: true,
            victoryMessage:
              '金甲残影终于在剑光中安息。冰层下遗留的护符与稀有战技归于你的行囊！',
            sourceEventId: 'frozen_ancient_battlefield',
          },
          outcomeText:
            '冰棺碎裂的刹那，金甲女武神空洞的头盔燃起淡金战火，残翼骤展，提枪向你发起决死冲锋！',
        },
      },
      {
        id: 'smash_dark_shadow',
        label: '砸开漆黑阴影',
        hint: '获得专属遗物「漆黑影刃」（每当你穿身越过敌人时，你的下一拍伤害翻倍）',
        effects: {
          grantRelicId: 'obsidian_shadow_blade',
          outcomeText:
            '冰层裂开后没有发出半点声响，那团漆黑阴影如活物般没入你的影子，凝作一柄无声的「漆黑影刃」。',
        },
      },
    ],
  },

  intact_snow_bonfire: {
    id: 'intact_snow_bonfire',
    title: '雪地里唯一完整的篝火',
    subtitle: '不灭初火',
    locationTag: '避风雪坳',
    artTone: 'ember',
    narrative: [
      '漫天暴风雪中，一处背风石坳里竟燃着一簇温暖而完整的篝火，火光如旧帝国未坠前般安宁。',
      '你可以放心在此休整片刻，或带走这簇奇迹般的火种。',
    ],
    options: [
      {
        id: 'sit_listen_to_snow',
        label: '坐在火旁听雪',
        hint: '生命值恢复至 100% 满血',
        effects: {
          fullHeal: true,
          outcomeText:
            '你靠在石壁旁听着雪落声渐渐安眠，醒来时身上的冻伤与疲惫已彻底痊愈，重回巅峰状态。',
        },
      },
      {
        id: 'burn_distractions',
        label: '将杂念投入火中',
        hint: '从牌库中自由移除最多 2 张牌',
        minDeckSize: 6,
        effects: {
          openMultiPurgeMax: 2,
          outcomeText:
            '累赘的旧招化作火星升入夜空，你的剑路变得前所未有的纯粹而凌厉。',
        },
      },
      {
        id: 'take_undying_ember',
        label: '带走一撮不灭的火种',
        hint: '获得专属遗物「初火余温」（元素瓶饮用耗时从 2 拍永久缩短为 1 拍瞬饮）',
        effects: {
          grantRelicId: 'first_flame_ember',
          outcomeText:
            '你用剑柄挑起一簇永不熄灭的温暖余烬藏入怀中，今后只需一拍便能瞬饮元素甘露。',
        },
      },
    ],
  },
};

export const EVENT_DEFINITIONS = EXPEDITION_EVENTS;

export const EVENT_POOL: ExpeditionEventId[] = Object.keys(EXPEDITION_EVENTS);

export function getExpeditionEvent(
  id: ExpeditionEventId,
  heroId: 'spellblade' | 'blood_nun' = 'spellblade'
): ExpeditionEventDefinition | undefined {
  const base = EXPEDITION_EVENTS[id];
  if (!base || heroId !== 'blood_nun') return base;

  if (id === 'mad_ghost_forge') {
    return {
      ...base,
      options: base.options.map((opt) => {
        if (opt.id === 'forge_spellblade_card') {
          return {
            ...opt,
            label: '投入 1 张 [近战/十字架] + 1 张 [血祭/圣器] 强行锻合',
            hint: '永久移除这两张牌，焊成 1 拍定制卡「血锻秘器」（伤害为两卡之和 80% 向上取整，继承血祭自残/回血与特效）',
            effects: {
              ...opt.effects,
              outcomeText:
                '幽蓝鬼火轰然冲天！老铁匠狂笑着将铁锤与圣血符文砸融一体，锻成一柄滴血鸣啸的秘器！',
            },
          };
        }
        if (opt.id === 'quench_slashes_in_ghostfire') {
          return {
            ...opt,
            label: '把整副牌库在鬼火里过一遍',
            hint: '牌库里所有「铁锤惩戒」永久变为疯魔版：伤害 +3，但每次打出自身扣 1 点血（同时触发双倍苦痛与圣器强化！）',
            effects: {
              ...opt.effects,
              outcomeText:
                '整副誓约掠过幽蓝炉焰，每一张「铁锤惩戒」的锤面都缠上了嗜血鬼火——更沉重，也更契合你的苦修之道。',
            },
          };
        }
        return opt;
      }),
    };
  }

  if (id === 'frozen_ancient_battlefield') {
    return {
      ...base,
      narrative: [
        '透明的万年坚冰下封存着一场惨烈厮杀的残影——一柄滴落暗红冰晶的猩红审罪长枪、一具金甲残破的女武神尸骸，以及一团仍在微微蠕动的漆黑阴影。',
        '你的战锤只能砸开其中一处冰层。',
      ],
      options: base.options.map((opt) => {
        if (opt.id === 'smash_thunder_sword') {
          return {
            ...opt,
            label: '砸开猩红审罪枪',
            hint: '60% 概率获专属卡「猩红审罪枪」（2拍自残4，1~5 格 16 伤 2 削韧，炽血圣女变身期间无视护盾 +2 削韧）；40% 概率血晶炸裂扣 12 血',
            effects: {
              ...opt.effects,
              chanceCardOrDamage: {
                winChance: 0.6,
                cardDefId: 'crimson_judgment_lance',
                failDamage: 12,
                winText:
                  '坚冰应声崩裂，滚烫的暗红长枪顺从地落入你掌心——你领悟了古战场遗留的绝技「猩红审罪枪」！',
                loseText:
                  '战锤刚触及冰核，封存千年的猩红血晶骤然炸裂，碎晶将你震退并划伤了 12 点生命！',
              },
              outcomeText: '你挥动战锤狠狠砸向封存猩红审罪枪的冰层……',
            },
          };
        }
        return opt;
      }),
    };
  }

  if (id === 'three_eyed_crow') {
    return {
      ...base,
      options: base.options.map((opt) => {
        if (opt.id === 'sell_max_hp_for_crows') {
          return {
            ...opt,
            hint: '最大生命 -15，获得专属卡「鸦群风暴」（1拍全场 8 伤 1 削韧并随机打乱敌人位置）',
          };
        }
        return opt;
      }),
    };
  }

  return base;
}

export const getEventDefinition = getExpeditionEvent;

export function isBloodForgePrimary(defId: keyof typeof CARD_DEFINITIONS): boolean {
  const cat = CARD_DEFINITIONS[defId].category;
  return cat === 'sword' || cat === 'cross';
}

export function isBloodForgeSecondary(defId: keyof typeof CARD_DEFINITIONS): boolean {
  const cat = CARD_DEFINITIONS[defId].category;
  return cat === 'blood' || cat === 'relic_art';
}

export function isEventOptionAvailable(
  option: EventOptionDefinition,
  run: RunState
): { available: boolean; reason?: string } {
  const heroId = run.heroId ?? 'spellblade';
  if (option.minHp !== undefined && run.playerHp < option.minHp) {
    return { available: false, reason: `需要至少 ${option.minHp} 点生命` };
  }
  if (option.minMaxHp !== undefined && run.playerMaxHp < option.minMaxHp) {
    return { available: false, reason: `需要至少 ${option.minMaxHp} 点生命上限` };
  }
  if (option.minDeckSize !== undefined && run.masterDeck.length < option.minDeckSize) {
    return { available: false, reason: `牌库至少需 ${option.minDeckSize} 张牌` };
  }
  if (option.minRelics !== undefined && run.relics.length < option.minRelics) {
    return { available: false, reason: `至少需要 ${option.minRelics} 件护符遗物` };
  }
  if (option.requiresFlasksEnabled && run.flasksDisabled) {
    return { available: false, reason: '元素瓶已永久碎裂' };
  }
  if (option.requiresUpgradeableCard && !run.masterDeck.some((c) => !c.upgraded)) {
    return { available: false, reason: '牌库已全部强化' };
  }
  if (option.requiresForgeablePair) {
    if (heroId === 'blood_nun') {
      const hasPrimary = run.masterDeck.some((c) => isBloodForgePrimary(c.defId));
      const hasSecondary = run.masterDeck.some((c) => isBloodForgeSecondary(c.defId));
      if (!hasPrimary || !hasSecondary) {
        return { available: false, reason: '需要至少 1 张 [近战/十字架] 与 1 张 [血祭/圣器]' };
      }
    } else {
      const hasSword = run.masterDeck.some((c) => CARD_DEFINITIONS[c.defId].category === 'sword');
      const hasMagic = run.masterDeck.some((c) => CARD_DEFINITIONS[c.defId].category === 'magic');
      if (!hasSword || !hasMagic) {
        return { available: false, reason: '需要至少 1 张 [剑术] 与 1 张 [魔法]' };
      }
    }
  }
  if (option.requiresSlashCard) {
    const basicDefId = heroId === 'blood_nun' ? 'iron_hammer_smite' : 'slash';
    if (!run.masterDeck.some((c) => c.defId === basicDefId)) {
      return {
        available: false,
        reason: heroId === 'blood_nun' ? '牌库中没有「铁锤惩戒」' : '牌库中没有「挥剑」',
      };
    }
  }
  if (
    option.requiresTwoBeatCard &&
    !run.masterDeck.some((c) => CARD_DEFINITIONS[c.defId].beats === 2)
  ) {
    return { available: false, reason: '牌库中没有 2 拍卡牌' };
  }
  return { available: true };
}

