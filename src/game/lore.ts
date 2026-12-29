import { CARD_DEFINITIONS } from './cards';
import type { BeatResolution, EnemyId } from './types';

export const WORLD_LORE_SUBTITLE = '北境极寒冻土 · 生死失界 · 神选南下';

export const OPENING_MONOLOGUE_STANZAS: string[][] = [
  ['是的，确实如此……', '死亡早已遗忘了这片土地。'],
  [
    '传闻在遥远的过去，高居王座的帝皇曾向深渊低头，只为换取永恒。',
    '那一夜，宏伟的帝都凭空消逝。',
    '留下的，只有永无止境的亡灵潮水，以及在灰烬中苟延残喘的残破王国。',
  ],
  [
    '而在王国之北，终年不息的暴风雪里，诅咒正悄然蔓延。',
    '战死者的灵魂再也找不到归处，云端之上，古老的英灵殿正在寂静中缓缓崩塌。',
    '冻土上的部族逐渐遗忘了人的模样，唯有风雪尽头的那位冠军，仍握着最后的兵刃，踏出了极北之地。',
  ],
  ['如今，废墟深处再次响起亡者的低语。', '有人说，帝皇已然归来。'],
  [
    '而你，无名的行者……',
    '拾起你那尚存微光的残刃吧。',
    '在一切彻底腐朽之前，去见证这场迟来的终结。',
  ],
];

export const WORLD_LORE_PARAGRAPHS: string[] = OPENING_MONOLOGUE_STANZAS.map((stanza) =>
  stanza.join('\n')
);

export interface EnemyDialogueSet {
  factionTag: string;
  factionTone: 'honorable' | 'cursed' | 'undead' | 'champion';
  opening: string;
  attackLines: string[];
  staggerLines: string[];
  phase2Line?: string;
  defeatLine: string;
  victoryLine: string;
}

export const ENEMY_DIALOGUES: Record<EnemyId, EnemyDialogueSet> = {
  winter_lancer: {
    factionTag: '抗咒北境战士 · 恪守武德',
    factionTone: 'honorable',
    opening: '南方来的旅人，亮出你的兵器吧。神选大军南下之前，我不会放任何人踏过前哨半步。',
    attackLines: [
      '看枪！我虽身负寒咒，仍以正大光明之势与你交锋。',
      '莫要分心，北境长枪最重进退分寸。',
      '举盾立阵——来试我北境军容！',
    ],
    staggerLines: [
      '好快的破势……你的武艺值得敬重。',
      '唔……盾架竟被震开了！',
    ],
    defeatLine: '痛快的一战……愿女武神还能听见这片冻土上的战歌。',
    victoryLine: '收兵吧，南方人。今日我留你一命，莫再阻拦北境的宿命。',
  },
  frost_archer: {
    factionTag: '抗咒北境游侠 · 踏雪试锋',
    factionTone: 'honorable',
    opening: '别把我和那些失去理智的疯子混为一谈。踏进冰崖射界，就按猎手的规矩来决胜负。',
    attackLines: [
      '靠太近了——翻身换位，风雪可不会替你挡箭！',
      '满弓已开，留神你脚下的雪线。',
      '好身法，但你能追上冻土上的风吗？',
    ],
    staggerLines: [
      '啧，竟被你摸到了近身破绽……',
      '弓弦震断了……好一记重击。',
    ],
    defeatLine: '是我输了。前路还有被诅咒吞噬的同袍……请帮他们解脱吧。',
    victoryLine: '记住这支霜矢的分寸，退回南方去。',
  },
  snow_berserker: {
    factionTag: '失智蛮兵 · 诅咒噬心',
    factionTone: 'cursed',
    opening: '南方人的臭味……哈哈哈哈！你们害得我们回不去英灵殿，把你们全剁成冻肉！',
    attackLines: [
      '去死吧南方虫子！斧头要喝血！',
      '别跑！我的灵魂烧得好痛——拿你的命来抵！',
      '碾碎你！把南方人的骨头全砸烂！',
    ],
    staggerLines: [
      '吼啊——！！疼死我了！别想让我停下！',
      '脑子里的诅咒在尖叫……我要撕碎你！',
    ],
    defeatLine: '呃啊……终于……安静了……同胞们，别忘了帮我守住火堆……',
    victoryLine: '哈哈哈！脆弱的南方软骨头，连一斧都扛不住！',
  },
  rime_necromancer: {
    factionTag: '帝国亡灵余孽 · 契约信徒',
    factionTone: 'undead',
    opening: '愚昧的生者啊，听见了吗？帝皇已经苏醒，生死之界早已不复存在，帝国将在寒渊中永生！',
    attackLines: [
      '寒骨听令，将这违逆永生的躯壳化作霜灰！',
      '躲得开吗？帝皇的寒渊射线将吞没一切生灵！',
      '英灵殿注定坍塌，所有亡魂终将归于帝国旗帜之下！',
    ],
    staggerLines: [
      '不可能……区区凡胎竟能震碎冰渊法障！',
      '休想打断复苏仪式……帝皇必将归来！',
    ],
    defeatLine: '咳……就算毁了我这具骨骸，帝皇的契约也不会终结……',
    victoryLine: '倒下吧，成为伟大帝国永恒军团的新一员。',
  },
  northern_champion: {
    factionTag: '北境神选冠军 · 挽歌之躯',
    factionTone: 'champion',
    opening: '我承诸部落比武之托南下，只为重铸生死之界、挽救将塌的英灵殿。若你欲挡我前路，便以全力一战！',
    attackLines: [
      '接我北境巨剑！让我看看你是否有资格左右这乱世！',
      '莫要退缩——生死失序之世，唯强者能定乾坤！',
      '诅咒正在灼烧我的神智……趁我还清醒，拿出你最强的一招！',
    ],
    staggerLines: [
      '好沉的力道……你竟真的撼动了神选之躯！',
      '唔……这一击，令我短暂摆脱了耳边的低语。',
    ],
    phase2Line: '啊——！！我看到了！英灵殿正在崩塌，我们将去往何方？来吧，在化作亡灵之前，与我决一死战！！',
    defeatLine: '……终于……诅咒散去了。英灵殿的钟声……我听见女武神在呼唤了。如果真的是这样就好了……',
    victoryLine: '安息吧，可敬的对手。我将背负所有北境之魂，继续南下。',
  },
  blizzard_hound: {
    factionTag: '冻原双狼 · 霜牙与寒尾',
    factionTone: 'cursed',
    opening: '呜——吼！！（两头结满霜棘的雪狼一前一后伏低身躯，侧翼影狼悄然绕向你的背后！）',
    attackLines: [
      '嗷呜——！（霜牙正面扑杀，影狼寒尾从背后夹击合围！）',
      '咔嚓！（两道霜牙同时撕裂寒风！）',
      '呜吼！（双狼交错疾掠，封死了你的退路！）',
    ],
    staggerLines: [
      '嗷——！（锋锐一击震碎了首狼背脊上的冰棘！）',
      '呜咽……（雪狼踉跄伏地，另一头发出焦躁的低嗥！）',
    ],
    defeatLine: '呜……（两头冻原猎狼相继化作碎雪倒在寒风中。）',
    victoryLine: '嗷呜——！（双狼踩在雪原之上，发出嗜血的群嚎。）',
  },
  frost_shieldbearer: {
    factionTag: '抗咒北境重步 · 冰壁铁卫',
    factionTone: 'honorable',
    opening: '举盾！无论你是南方刺客还是亡灵探子，想踏过这条雪线，先砸碎我手里这面冻铁塔盾！',
    attackLines: [
      '稳住阵脚——重盾压进！',
      '试试撞在北境城墙上是什么滋味！',
      '铁壁不倒，霜线不退！',
    ],
    staggerLines: [
      '唔……竟能正面震开我的塔盾？！',
      '好沉的破甲势头……胳膊麻了！',
    ],
    defeatLine: '盾碎人亡……北境的防线，终究还是没能守住啊……',
    victoryLine: '连这面盾都撼动不了，就别去送死了。',
  },
  frostbite_alchemist: {
    factionTag: '帝国游荡炼金师 · 冻血异端',
    factionTone: 'undead',
    opening: '嘿嘿嘿……多么新鲜的活人血液！刚好拿来测试我新调制的永冻爆裂瓶！',
    attackLines: [
      '接好这份冻血赠礼吧，哈哈哈哈！',
      '晃一晃，摇一摇——冰霜炼金就要炸开啦！',
      '别站那么近，我的实验品可不长眼睛！',
    ],
    staggerLines: [
      '哎呀！我的珍藏试剂瓶全摔碎了！',
      '住手！粗鲁的剑客，你懂什么是炼金艺术吗？！',
    ],
    defeatLine: '咳咳……我的永生配方……明明只差最后一滴……',
    victoryLine: '完美的样本！等把你泡进寒液罐里，一定非常漂亮。',
  },
  icebound_executioner: {
    factionTag: '失智刑官 · 霜链断头',
    factionTone: 'cursed',
    opening: '铁链在响……脖子洗干净了吗？神选大军容不得任何逃兵，跪下受刑！',
    attackLines: [
      '高举大铡——砍下你的头颅！',
      '跑？拖着这条霜链，你能逃去哪里？！',
      '罪人！接下北境断头台的审判！',
    ],
    staggerLines: [
      '呃啊……大铡被震偏了！',
      '这股力道……铁链竟被斩裂了一环！',
    ],
    defeatLine: '沉重的铁链……终于不再勒着我的脖子了……',
    victoryLine: '行刑完毕。下一个罪人在哪儿……',
  },
  valkyrie_sentinel: {
    factionTag: '英灵殿守望残躯 · 折翼女武神',
    factionTone: 'honorable',
    opening: '云端的圣殿正在化作碎金坠落……吾乃英灵殿最后的守望者，唯强者配踏入神选之路！',
    attackLines: [
      '残翼起风——受我英灵贯刺！',
      '金羽化刃，审判凡胎！',
      '既欲直面冠军，便先接下圣殿的试炼！',
    ],
    staggerLines: [
      '铿……好凌厉的剑意，宛若昔日英雄之姿！',
      '残翼竟被逼落于雪地之上……',
    ],
    defeatLine: '善哉……愿你手中的微光，能替我们为冠军送行……',
    victoryLine: '羽翼未丰者，尚不足以承受英灵殿的重量。',
  },
  abyss_whisperer: {
    factionTag: '深渊低语者 · 永生秘教',
    factionTone: 'undead',
    opening: '听见裂隙里的歌声了吗？死亡已死，帝皇归来，一切挣扎都只是徒劳的杂音。',
    attackLines: [
      '沉溺于裂渊的暗流之中吧！',
      '漆黑的契约已刻在你脚下的冻土上！',
      '闭上眼，迎接永恒无痛的死寂！',
    ],
    staggerLines: [
      '嘶——！凡人的剑光怎能撕裂深渊低语？！',
      '契约的共鸣被打断了……不可饶恕！',
    ],
    defeatLine: '低语不会停止……帝都的废墟下，祂正注视着你……',
    victoryLine: '又一道灵魂归入了深渊的合唱。',
  },
  frost_mirror_self: {
    factionTag: '冰面镜像 · 寒晶复刻',
    factionTone: 'cursed',
    opening: '冰面下的“你”微笑着踏出寒湖，握紧一模一样的冰铸残刃——它比你慢了半拍，却同样致命。',
    attackLines: [
      '（冰霜倒影无声挥出与你如出一辙的剑势！）',
      '（寒镜中的你扬起冰炎，向你复刻出招！）',
      '（镜中残影滑步贴近，剑锋直指你的破绽！）',
    ],
    staggerLines: [
      '咔嚓——！（冰霜镜像的表面裂开数道细纹！）',
      '（倒影膝盖一软，化作漫天碎晶颤抖！）',
    ],
    defeatLine: '哗啦——冰霜复制体彻底崩碎，一缕冷冽剑影缠上了你的腕间。',
    victoryLine: '冰面下的倒影俯下身，取代了雪地上的你。',
  },
  dual_berserkers: {
    factionTag: '失智蛮兵双煞 · 雪人护卫',
    factionTone: 'cursed',
    opening: '偷行囊的贼！！敢动我们的雪人兄弟？！宰了你！把你的骨头插在雪人头上！',
    attackLines: [
      '左劈右砸！把小偷剁成肉泥！',
      '别想逃！两把战斧一起招呼你！',
      '谁都不准破坏我们的北境部落！吼啊！！',
    ],
    staggerLines: [
      '哇啊！撞到一块儿去了！',
      '好痛！这家伙的剑怎么这么快！',
    ],
    defeatLine: '雪人……别倒啊……兄弟们……',
    victoryLine: '哈哈哈哈！拿你的披风给雪人当围巾吧！',
  },
  fallen_valkyrie_echo: {
    factionTag: '古战场残魂 · 半损女武神',
    factionTone: 'honorable',
    opening: '冰层裂开，一具身负旧伤的折翼女武神残魂缓缓起身：“既然踏足古战场，便以兵刃告慰战死者吧。”',
    attackLines: [
      '虽只余半具残躯，枪锋犹存昔日荣光！',
      '折翼俯冲——看你能否接住这一枪！',
      '古战场的英魂，仍在注视着这场对决！',
    ],
    staggerLines: [
      '唔……旧伤发作了……好精准的破防！',
      '好剑法……足以承接战场的遗赠！',
    ],
    defeatLine: '干得漂亮……拿走这片战场留下的护符与秘技，继续前行吧。',
    victoryLine: '古战场的风雪，再次吞没了一位挑战者。',
  },
};

export interface EnemyDialogueDisplay {
  factionTag: string;
  factionTone: EnemyDialogueSet['factionTone'];
  text: string;
  trigger: 'opening' | 'action' | 'stagger' | 'phase2' | 'defeat' | 'victory';
}

export function getOpeningDialogue(enemyId: EnemyId): EnemyDialogueDisplay {
  const set = ENEMY_DIALOGUES[enemyId];
  return {
    factionTag: set.factionTag,
    factionTone: set.factionTone,
    text: set.opening,
    trigger: 'opening',
  };
}

export function pickDialogueForBeat(
  enemyId: EnemyId,
  beat: BeatResolution,
  phaseChangedTo2: boolean,
  enemyDefeated: boolean,
  playerDefeated: boolean
): EnemyDialogueDisplay | null {
  const set = ENEMY_DIALOGUES[enemyId];

  if (enemyDefeated) {
    return {
      factionTag: set.factionTag,
      factionTone: set.factionTone,
      text: set.defeatLine,
      trigger: 'defeat',
    };
  }
  if (playerDefeated) {
    return {
      factionTag: set.factionTag,
      factionTone: set.factionTone,
      text: set.victoryLine,
      trigger: 'victory',
    };
  }
  if (phaseChangedTo2 && set.phase2Line) {
    return {
      factionTag: set.factionTag,
      factionTone: set.factionTone,
      text: set.phase2Line,
      trigger: 'phase2',
    };
  }

  const enemyStaggeredNow = beat.events.some(
    (e) => e.kind === 'stagger' && e.target === 'boss'
  );
  if (enemyStaggeredNow) {
    const line = set.staggerLines[(beat.turn + beat.beatIndex) % set.staggerLines.length];
    return {
      factionTag: set.factionTag,
      factionTone: set.factionTone,
      text: line,
      trigger: 'stagger',
    };
  }

  if (!beat.bossCancelled && (beat.bossAction.isAttack || beat.bossAction.vaultOverWhenClose)) {
    const line = set.attackLines[(beat.turn + beat.beatIndex) % set.attackLines.length];
    return {
      factionTag: set.factionTag,
      factionTone: set.factionTone,
      text: line,
      trigger: 'action',
    };
  }

  return null;
}

export interface BeatSummaryItem {
  actor: 'player' | 'boss' | 'system';
  text: string;
  tone: 'neutral' | 'damage' | 'defense' | 'highlight' | 'danger';
}

export function summarizeBeatOutcome(beat: BeatResolution, enemyName: string): BeatSummaryItem[] {
  const items: BeatSummaryItem[] = [];

  // Player primary action description
  const playerActName = beat.playerCancelled
    ? '破韧打断'
    : beat.playerAction?.kind === 'flask'
      ? beat.playerAction.part === 1
        ? '元素瓶·举瓶'
        : '元素瓶·饮用'
      : beat.playerAction?.kind === 'sidestep'
        ? '万能垫步'
        : beat.playerAction?.defId
          ? CARD_DEFINITIONS[beat.playerAction.defId].name
          : '空拍调息';

  const playerPosChanged = beat.before.player.pos !== beat.after.player.pos;
  const bossPosChanged = beat.before.boss.pos !== beat.after.boss.pos;

  items.push({
    actor: 'player',
    text: `你：${playerActName}${playerPosChanged ? `（${beat.before.player.pos}→${beat.after.player.pos}格）` : ''}`,
    tone: beat.playerCancelled ? 'danger' : 'neutral',
  });

  items.push({
    actor: 'boss',
    text: `${enemyName}：${beat.bossCancelled ? '破防硬直' : beat.bossAction.shortName}${bossPosChanged ? `（${beat.before.boss.pos}→${beat.after.boss.pos}格）` : ''}`,
    tone: beat.bossCancelled ? 'highlight' : 'neutral',
  });

  // Key combat outcomes from events
  for (const ev of beat.events) {
    if (ev.kind === 'parry') {
      items.push({
        actor: 'player',
        text: `弹反成功！反扣对手 ${ev.poiseAmount ?? 3} 韧性`,
        tone: 'highlight',
      });
    } else if (ev.kind === 'dodge') {
      items.push({
        actor: 'player',
        text: '无敌帧完美闪避！',
        tone: 'defense',
      });
    } else if (ev.kind === 'stagger') {
      const hitEnemy = ev.target === 'boss';
      items.push({
        actor: hitEnemy ? 'boss' : 'player',
        text: hitEnemy
          ? `${enemyName}破防！本回合后续动作取消且易伤×1.5`
          : '自身韧性归零，后续排布被打断',
        tone: hitEnemy ? 'highlight' : 'danger',
      });
    } else if (ev.kind === 'hit') {
      const dmg = ev.amount ?? 0;
      const poise = ev.poiseAmount ?? 0;
      if (ev.target === 'boss') {
        items.push({
          actor: 'player',
          text: `命中${enemyName}：-${dmg} HP${poise > 0 ? ` · -${poise}韧` : ''}`,
          tone: 'damage',
        });
      } else {
        items.push({
          actor: 'boss',
          text: `受到伤害：-${dmg} HP${poise > 0 ? ` · -${poise}韧` : ''}`,
          tone: 'danger',
        });
      }
    } else if (ev.kind === 'wall_slam') {
      const hitEnemy = ev.target === 'boss';
      items.push({
        actor: hitEnemy ? 'boss' : 'player',
        text: `${hitEnemy ? enemyName : '你'}撞墙额外 -${ev.amount ?? 4} HP · -1 韧`,
        tone: hitEnemy ? 'highlight' : 'danger',
      });
    } else if (ev.kind === 'trap_detonate') {
      const hitPlayer = ev.target === 'player';
      const cleanText =
        ev.label.includes('-') || ev.label.includes('!') || ev.label.includes('！')
          ? ev.label
          : `${ev.label}引爆！-${ev.amount ?? 0} HP`;
      items.push({
        actor: hitPlayer ? 'boss' : 'player',
        text: cleanText,
        tone: hitPlayer ? 'danger' : 'highlight',
      });
    } else if (ev.kind === 'heal' && ev.amount) {
      items.push({
        actor: 'player',
        text: `回复 +${ev.amount} HP`,
        tone: 'defense',
      });
    } else if (ev.kind === 'burn_tick' && ev.amount) {
      const hitEnemy = ev.target === 'boss';
      items.push({
        actor: hitEnemy ? 'boss' : 'player',
        text: `${hitEnemy ? enemyName : '你'}燃烧灼伤 -${ev.amount} HP`,
        tone: hitEnemy ? 'damage' : 'danger',
      });
    } else if (ev.kind === 'vault' && ev.actor === 'boss') {
      items.push({
        actor: 'boss',
        text:
          ev.actionId === 'abyss_position_swap'
            ? `${enemyName}发动镜渊换位，双方位置互换！`
            : `${enemyName}踏雪翻越至你背后！`,
        tone: 'danger',
      });
    } else if (ev.kind === 'counter_blast') {
      items.push({
        actor: 'player',
        text: `反震反伤！${ev.label}`,
        tone: 'highlight',
      });
    } else if (ev.kind === 'self_damage') {
      items.push({
        actor: 'player',
        text: ev.label,
        tone: 'danger',
      });
    } else if (ev.kind === 'transform') {
      items.push({
        actor: 'player',
        text: ev.label,
        tone: 'highlight',
      });
    } else if (ev.kind === 'relic_forge' || ev.kind === 'cross_place' || ev.kind === 'cross_effect') {
      items.push({
        actor: 'player',
        text: ev.label,
        tone: 'highlight',
      });
    } else if (ev.kind === 'cross_break') {
      items.push({
        actor: 'player',
        text: ev.label,
        tone: 'danger',
      });
    }
  }

  return items;
}
