import {
  BOSS_ACTIONS,
  ENEMY_DEFINITIONS,
  PLAYER_MAX_FLASKS,
  PLAYER_MAX_HP,
  PLAYER_MAX_POISE,
} from './cards';
import { TERRAIN_DEFINITIONS } from './data/terrains';
import type {
  BattleState,
  BossBeatAction,
  CardDefId,
  CardInstance,
  Direction,
  EnemyId,
  TurnRecord,
} from './types';

export type TutorialLessonId =
  | 'enchant_combo'
  | 'roll_backstab'
  | 'parry_riposte'
  | 'flask_thunder';

export type TutorialHighlightTarget =
  | { kind: 'card'; defId: CardDefId }
  | { kind: 'beat'; beatIndex: number }
  | { kind: 'beat_direction'; beatIndex: number; direction: Direction }
  | { kind: 'flask' }
  | { kind: 'execute' }
  | { kind: 'next_beat' }
  | null;

export interface TutorialSubStep {
  id: string;
  label: string;
  completed: boolean;
}

export interface TutorialLiveStatus {
  steps: TutorialSubStep[];
  activeStepIndex: number;
  prompt: string;
  highlight: TutorialHighlightTarget;
  readyToExecute: boolean;
}

export interface TutorialLessonResult {
  passed: boolean;
  headline: string;
  takeaway: string;
}

export interface TutorialLessonSpec {
  id: TutorialLessonId;
  index: number; // 0..3
  tabLabel: string;
  title: string;
  subtitle: string;
  conceptSummary: string;
  coachOpeningLine: string;
  enemyId: EnemyId;
  enemyName: string;
  enemyTitle: string;
  enemyHp: number;
  enemyMaxHp: number;
  enemyPoise: number;
  enemyMaxPoise: number;
  enemyPos: number;
  playerHp: number;
  playerPos: number;
  playerFlasks: number;
  patternName: string;
  intent: [BossBeatAction, BossBeatAction, BossBeatAction, BossBeatAction];
  handDefs: CardDefId[];
}

const TUT_IDLE_STANCE: BossBeatAction = {
  ...BOSS_ACTIONS.shield_brace,
  name: '演武整备',
  shortName: '演武整备',
  shieldGain: 0,
  poiseRecover: 0,
  description: '原地保持演武架势，等待你的行动。',
};

const TUT_ADVANCE_2: BossBeatAction = {
  ...BOSS_ACTIONS.spear_advance,
  name: '列阵逼近',
  shortName: '列阵逼近',
  moveToward: 2,
  description: '持枪朝你逼近 2 格。',
};

const TUT_SPEAR_THRUST: BossBeatAction = {
  ...BOSS_ACTIONS.spear_thrust,
  name: '霜枪突刺',
  shortName: '霜枪突刺',
  damage: 9,
  poiseDamage: 1,
  description: '近战突刺前方 1~2 格（9 伤、1 削韧，可被弹反）。',
};

const TUT_CLEAVE_CHARGE: BossBeatAction = {
  ...BOSS_ACTIONS.northern_cleave_charge,
  name: '重斧蓄力',
  shortName: '重斧蓄力',
  description: '两拍蓄力并锁定当前朝向（向左），下一拍发动重劈。',
};

const TUT_CLEAVE_STRIKE: BossBeatAction = {
  ...BOSS_ACTIONS.northern_cleave_strike,
  name: '锁向重劈',
  shortName: '锁向重劈',
  damage: 16,
  poiseDamage: 2,
  description: '沿蓄力锁定的朝向重劈前方 1~2 格（16 伤、2 削韧）。',
};

export const TUTORIAL_LESSONS: readonly TutorialLessonSpec[] = [
  {
    id: 'enchant_combo',
    index: 0,
    tabLabel: '附魔连携',
    title: '四拍时间轴与元素附魔',
    subtitle: '先施法附魔，再挥剑引爆',
    conceptSummary:
      '每回合包含 4 个同步拍位（P1~P4）。先打出任意「魔法」获得元素附魔，再打出「剑术」即可触发并消耗附魔追加特效。',
    coachOpeningLine: '来吧，试着先以火球凝结火附魔，再趁我踏近时一剑引燃！',
    enemyId: 'winter_lancer',
    enemyName: '凛冬教官',
    enemyTitle: '剑契试炼 · 第一课',
    enemyHp: 40,
    enemyMaxHp: 40,
    enemyPoise: 4,
    enemyMaxPoise: 4,
    enemyPos: 7,
    playerHp: PLAYER_MAX_HP,
    playerPos: 3,
    playerFlasks: PLAYER_MAX_FLASKS,
    patternName: '基础连携演练',
    intent: [TUT_ADVANCE_2, TUT_IDLE_STANCE, TUT_IDLE_STANCE, TUT_IDLE_STANCE],
    handDefs: ['fireball', 'slash', 'gale_blade'],
  },
  {
    id: 'roll_backstab',
    index: 1,
    tabLabel: '翻滚绕背',
    title: '翻滚穿身与蓄力锁向',
    subtitle: '无敌帧绕背，避开重劈',
    conceptSummary:
      '敌人的两拍蓄力攻击会锁定蓄力时的朝向。用「翻滚」向右穿身绕到敌人背后，既可借无敌帧避伤，又能趁其挥空反击。',
    coachOpeningLine: '看清我第 1 拍举斧蓄力的朝向——第 2 拍向右翻滚绕到我身后！',
    enemyId: 'snow_berserker',
    enemyName: '重斧教官',
    enemyTitle: '剑契试炼 · 第二课',
    enemyHp: 40,
    enemyMaxHp: 40,
    enemyPoise: 6,
    enemyMaxPoise: 6,
    enemyPos: 5,
    playerHp: PLAYER_MAX_HP,
    playerPos: 4,
    playerFlasks: PLAYER_MAX_FLASKS,
    patternName: '蓄力锁向演练',
    intent: [TUT_CLEAVE_CHARGE, TUT_CLEAVE_STRIKE, TUT_IDLE_STANCE, TUT_IDLE_STANCE],
    handDefs: ['roll', 'slash', 'shield_guard'],
  },
  {
    id: 'parry_riposte',
    index: 2,
    tabLabel: '弹反处决',
    title: '完美弹反、破防与处决',
    subtitle: '以静制动，破韧一击终结',
    conceptSummary:
      '面对近战攻击打出「弹反架势」可免伤并反扣 3 点韧性。敌人韧性归零后会「破防跪地」，本回合剩余招式全部打断且承伤 ×1.5！',
    coachOpeningLine: '我只剩 3 点韧性。在第 1 拍弹反我的突刺，再接上致命处决！',
    enemyId: 'winter_lancer',
    enemyName: '凛冬教官',
    enemyTitle: '剑契试炼 · 第三课',
    enemyHp: 36,
    enemyMaxHp: 36,
    enemyPoise: 3,
    enemyMaxPoise: 4,
    enemyPos: 4,
    playerHp: PLAYER_MAX_HP,
    playerPos: 3,
    playerFlasks: PLAYER_MAX_FLASKS,
    patternName: '破防处决演练',
    intent: [TUT_SPEAR_THRUST, TUT_SPEAR_THRUST, TUT_SPEAR_THRUST, TUT_SPEAR_THRUST],
    handDefs: ['parry_stance', 'fatal_riposte', 'slash'],
  },
  {
    id: 'flask_thunder',
    index: 3,
    tabLabel: '元素瓶落雷',
    title: '独立元素瓶与远程落雷',
    subtitle: '两拍回复与自由瞄准终结',
    conceptSummary:
      '右侧「元素瓶」不占手牌，需占用连续 2 拍并于第 2 拍回复 25 生命；「雷击」同样占 2 拍，可点击战场任意格子远程精准落雷。',
    coachOpeningLine: '先饮下元素瓶稳住伤势，再召唤两拍天雷从远处击倒我吧！',
    enemyId: 'frost_archer',
    enemyName: '霜弓教官',
    enemyTitle: '剑契试炼 · 终课',
    enemyHp: 14,
    enemyMaxHp: 36,
    enemyPoise: 4,
    enemyMaxPoise: 4,
    enemyPos: 8,
    playerHp: 40,
    playerPos: 3,
    playerFlasks: PLAYER_MAX_FLASKS,
    patternName: '续航与落雷演练',
    intent: [TUT_IDLE_STANCE, TUT_IDLE_STANCE, TUT_IDLE_STANCE, TUT_IDLE_STANCE],
    handDefs: ['thunder_strike', 'water_surge', 'slash'],
  },
];

export function createTutorialBattle(lessonIndex: number): BattleState {
  const clampedIdx = Math.max(0, Math.min(TUTORIAL_LESSONS.length - 1, lessonIndex));
  const spec = TUTORIAL_LESSONS[clampedIdx];
  const enemyDef = ENEMY_DEFINITIONS[spec.enemyId];

  const hand: CardInstance[] = spec.handDefs.map((defId, idx) => ({
    instanceId: `tut_${spec.id}_${defId}_${idx + 1}`,
    defId,
  }));

  return {
    turn: 1,
    status: 'planning',
    player: {
      hp: spec.playerHp,
      maxHp: PLAYER_MAX_HP,
      poise: PLAYER_MAX_POISE,
      maxPoise: PLAYER_MAX_POISE,
      pos: spec.playerPos,
      facing: spec.enemyPos >= spec.playerPos ? 1 : -1,
      shield: 0,
      burn: 0,
      staggeredThisTurn: false,
      enchants: [],
      flaskCharges: spec.playerFlasks,
      maxFlaskCharges: PLAYER_MAX_FLASKS,
      bonusDrawNextTurn: 0,
      nextAttackDamageBonus: 0,
    },
    boss: {
      enemyId: enemyDef.id,
      name: spec.enemyName,
      title: spec.enemyTitle,
      isBoss: false,
      hp: spec.enemyHp,
      maxHp: spec.enemyMaxHp,
      poise: spec.enemyPoise,
      maxPoise: spec.enemyMaxPoise,
      pos: spec.enemyPos,
      facing: spec.enemyPos >= spec.playerPos ? -1 : 1,
      shield: 0,
      burn: 0,
      staggeredThisTurn: false,
      phase: 1,
      patternIndex: 0,
      patternName: spec.patternName,
      intent: spec.intent,
    },
    traps: [],
    drawPile: [],
    hand,
    discardPile: [],
    exhaustPile: [],
    timeline: [null, null, null, null],
    terrain: { ...TERRAIN_DEFINITIONS.standard },
    activeWind: null,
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
    rngState: 20261226 + clampedIdx * 13,
    activeRelics: [],
  };
}

export interface SelectionSnapshot {
  kind: 'card' | 'sidestep' | 'flask';
  cardDefId?: CardDefId;
  direction?: Direction;
}

export function evaluateTutorialLiveStatus(
  lessonIndex: number,
  state: BattleState,
  selection: SelectionSnapshot | null,
  isExecutingOrStepped: boolean,
  awaitingContinue: boolean
): TutorialLiveStatus {
  const spec = TUTORIAL_LESSONS[Math.max(0, Math.min(TUTORIAL_LESSONS.length - 1, lessonIndex))];

  if (isExecutingOrStepped) {
    return {
      steps: [
        { id: 'plan', label: '时间轴排布完成', completed: true },
        {
          id: 'watch',
          label: awaitingContinue
            ? '点击「继续」按钮或按 Space 推进下一拍'
            : '观察本拍同步交锋演出',
          completed: false,
        },
      ],
      activeStepIndex: 1,
      prompt: awaitingContinue
        ? '每一拍结算后会自动停顿方便复盘，点击上方「继续」或按 Space 推进下一拍。'
        : '正在按「架势 → 位移 → 攻击 → 拍末」顺序逐拍结算……',
      highlight: awaitingContinue ? { kind: 'next_beat' } : null,
      readyToExecute: false,
    };
  }

  const tl = state.timeline;

  if (spec.id === 'enchant_combo') {
    const hasFireballP1 = tl[0]?.kind === 'card' && tl[0].defId === 'fireball';
    const hasSlashAfter =
      (tl[1]?.kind === 'card' && tl[1].defId === 'slash') ||
      (tl[2]?.kind === 'card' && tl[2].defId === 'slash') ||
      (tl[3]?.kind === 'card' && tl[3].defId === 'slash');

    const steps: TutorialSubStep[] = [
      { id: 'fireball', label: '将「火球」排入第 1 拍（挂上火附魔）', completed: hasFireballP1 },
      { id: 'slash', label: '将「挥剑」排入第 2 拍（引爆火附魔）', completed: hasSlashAfter },
      { id: 'exec', label: '点击「开始结算 [Space]」发动连携', completed: false },
    ];

    if (!hasFireballP1) {
      const selectedFire = selection?.kind === 'card' && selection.cardDefId === 'fireball';
      return {
        steps,
        activeStepIndex: 0,
        prompt: selectedFire
          ? '已选中「火球」！点击时间轴的「第 1 拍 (P1)」放入。'
          : '先点击下方手牌中的「火球」（悬停拍位可提前看幽灵预演）。',
        highlight: selectedFire ? { kind: 'beat', beatIndex: 0 } : { kind: 'card', defId: 'fireball' },
        readyToExecute: false,
      };
    }
    if (!hasSlashAfter) {
      const selectedSlash = selection?.kind === 'card' && selection.cardDefId === 'slash';
      return {
        steps,
        activeStepIndex: 1,
        prompt: selectedSlash
          ? '已选中「挥剑」！点击「第 2 拍 (P2)」放入，趁敌人走近一剑引爆火附魔。'
          : '太棒了！现在点击手牌中的「挥剑」，准备在下一拍触发火附魔。',
        highlight: selectedSlash ? { kind: 'beat', beatIndex: 1 } : { kind: 'card', defId: 'slash' },
        readyToExecute: false,
      };
    }
    return {
      steps,
      activeStepIndex: 2,
      prompt: '连携已排妥！看一眼下方伤害预测，点击右侧「开始结算 [Space]」吧！',
      highlight: { kind: 'execute' },
      readyToExecute: true,
    };
  }

  if (spec.id === 'roll_backstab') {
    const rollSlotP2 = tl[1]?.kind === 'card' && tl[1].defId === 'roll' ? tl[1] : null;
    const rollRightP2 = rollSlotP2 !== null && rollSlotP2.direction === 1;
    const slashAfter =
      (tl[2]?.kind === 'card' && tl[2].defId === 'slash') ||
      (tl[3]?.kind === 'card' && tl[3].defId === 'slash');

    const steps: TutorialSubStep[] = [
      { id: 'roll', label: '将「翻滚」排入第 2 拍（对位敌人重劈）', completed: rollSlotP2 !== null },
      { id: 'dir', label: '在第 2 拍卡槽内点击「右 →」穿身绕背', completed: rollRightP2 },
      { id: 'slash', label: '将「挥剑」排入第 3 拍从背后反击', completed: slashAfter },
      { id: 'exec', label: '点击「开始结算 [Space]」无伤绕背斩', completed: false },
    ];

    if (!rollSlotP2) {
      const selectedRoll = selection?.kind === 'card' && selection.cardDefId === 'roll';
      return {
        steps,
        activeStepIndex: 0,
        prompt: selectedRoll
          ? '已选中「翻滚」！点击「第 2 拍 (P2)」放入，精准躲避重斧落斩。'
          : '敌人在 P1 蓄力锁向左方、P2 落下重劈！先选中手牌中的「翻滚」。',
        highlight: selectedRoll ? { kind: 'beat', beatIndex: 1 } : { kind: 'card', defId: 'roll' },
        readyToExecute: false,
      };
    }
    if (!rollRightP2) {
      return {
        steps,
        activeStepIndex: 1,
        prompt: '翻滚默认向左后撤——请点击第 2 拍卡槽中的「右 →」按钮，改为直接穿过敌人绕到背后！',
        highlight: { kind: 'beat_direction', beatIndex: 1, direction: 1 },
        readyToExecute: false,
      };
    }
    if (!slashAfter) {
      const selectedSlash = selection?.kind === 'card' && selection.cardDefId === 'slash';
      return {
        steps,
        activeStepIndex: 2,
        prompt: selectedSlash
          ? '已选中「挥剑」！点击「第 3 拍 (P3)」从敌人背后安全斩击。'
          : '看战场预测：你已无伤绕到第 6 格！现在选中「挥剑」准备背刺。',
        highlight: selectedSlash ? { kind: 'beat', beatIndex: 2 } : { kind: 'card', defId: 'slash' },
        readyToExecute: false,
      };
    }
    return {
      steps,
      activeStepIndex: 3,
      prompt: '完美绕背！点击「开始结算 [Space]」，欣赏敌人重劈挥空与你的背刺反击！',
      highlight: { kind: 'execute' },
      readyToExecute: true,
    };
  }

  if (spec.id === 'parry_riposte') {
    const hasParryP1 = tl[0]?.kind === 'card' && tl[0].defId === 'parry_stance';
    const hasRiposteAfter =
      (tl[1]?.kind === 'card' && tl[1].defId === 'fatal_riposte') ||
      (tl[2]?.kind === 'card' && tl[2].defId === 'fatal_riposte') ||
      (tl[3]?.kind === 'card' && tl[3].defId === 'fatal_riposte');

    const steps: TutorialSubStep[] = [
      { id: 'parry', label: '将「弹反架势」排入第 1 拍（反扣 3 韧破防）', completed: hasParryP1 },
      { id: 'riposte', label: '将「致命处决」排入第 2 拍（36 伤斩杀）', completed: hasRiposteAfter },
      { id: 'exec', label: '点击「开始结算 [Space]」触发破防处决', completed: false },
    ];

    if (!hasParryP1) {
      const selectedParry = selection?.kind === 'card' && selection.cardDefId === 'parry_stance';
      return {
        steps,
        activeStepIndex: 0,
        prompt: selectedParry
          ? '已选中「弹反架势」！点击「第 1 拍 (P1)」迎击敌人的霜枪突刺。'
          : '敌人仅剩 3 点韧性且 P1 发动近战突刺！先选中手牌中的「弹反架势」。',
        highlight: selectedParry ? { kind: 'beat', beatIndex: 0 } : { kind: 'card', defId: 'parry_stance' },
        readyToExecute: false,
      };
    }
    if (!hasRiposteAfter) {
      const selectedRiposte = selection?.kind === 'card' && selection.cardDefId === 'fatal_riposte';
      return {
        steps,
        activeStepIndex: 1,
        prompt: selectedRiposte
          ? '已选中「致命处决」！点击「第 2 拍 (P2)」对破防跪地的敌人打出 36 点斩杀！'
          : '弹反将直接击溃敌人韧性并打断后续所有攻击！现在选中「致命处决」。',
        highlight: selectedRiposte
          ? { kind: 'beat', beatIndex: 1 }
          : { kind: 'card', defId: 'fatal_riposte' },
        readyToExecute: false,
      };
    }
    return {
      steps,
      activeStepIndex: 2,
      prompt: '破防处决已就绪！点击「开始结算 [Space]」，感受弹反破防与致命处决的终结演出！',
      highlight: { kind: 'execute' },
      readyToExecute: true,
    };
  }

  // Lesson 4: flask_thunder
  const hasFlask = tl.some((s) => s?.kind === 'flask' && s.part === 1);
  const hasThunder = tl.some((s) => s?.kind === 'card' && s.defId === 'thunder_strike' && s.part === 2);

  const steps: TutorialSubStep[] = [
    { id: 'flask', label: '点击右侧「元素瓶」排入第 1 拍（占 P1~P2）', completed: hasFlask },
    { id: 'thunder', label: '将「雷击」排入第 3 拍（占 P3~P4 远程瞄准）', completed: hasThunder },
    { id: 'exec', label: '点击「开始结算 [Space]」回血并天雷终结', completed: false },
  ];

  if (!hasFlask) {
    const selectedFlask = selection?.kind === 'flask';
    return {
      steps,
      activeStepIndex: 0,
      prompt: selectedFlask
        ? '已选中「元素瓶」（占 2 拍）！点击「第 1 拍 (P1)」放入，将在 P2 回复 25 生命。'
        : '你当前血量偏低，先点击时间轴右侧的独立「元素瓶」按钮准备回血。',
      highlight: selectedFlask ? { kind: 'beat', beatIndex: 0 } : { kind: 'flask' },
      readyToExecute: false,
    };
  }
  if (!hasThunder) {
    const selectedThunder = selection?.kind === 'card' && selection.cardDefId === 'thunder_strike';
    return {
      steps,
      activeStepIndex: 1,
      prompt: selectedThunder
        ? '已选中「雷击」（占 2 拍）！点击「第 3 拍 (P3)」放入，也可点击战场格子微调落雷落点。'
        : '元素瓶已就位！现在选中手牌中的 2 拍远程魔法「雷击」。',
      highlight: selectedThunder
        ? { kind: 'beat', beatIndex: 2 }
        : { kind: 'card', defId: 'thunder_strike' },
      readyToExecute: false,
    };
  }
  return {
    steps,
    activeStepIndex: 2,
    prompt: '回血与落雷全部就位（也可点击战场第 7~8 格微调落点）！点击「开始结算 [Space]」完成试炼！',
    highlight: { kind: 'execute' },
    readyToExecute: true,
  };
}

export function evaluateTutorialLessonOutcome(
  lessonIndex: number,
  turnRecord: TurnRecord,
  nextState: BattleState
): TutorialLessonResult {
  const spec = TUTORIAL_LESSONS[Math.max(0, Math.min(TUTORIAL_LESSONS.length - 1, lessonIndex))];
  const allEvents = [
    ...turnRecord.beats.flatMap((b) => b.events),
    ...turnRecord.endOfTurnEvents,
  ];

  if (spec.id === 'enchant_combo') {
    const triggeredEnchant = allEvents.some((e) => e.kind === 'enchant_trigger');
    const dealtEnough = nextState.stats.damageDealt >= 10;
    if (triggeredEnchant || dealtEnough) {
      return {
        passed: true,
        headline: '第一课达成 · 魔剑附魔连携',
        takeaway: '记住这个核心节奏：任意魔法牌赋予元素附魔，下一张剑术牌触发并消耗它打出爆发或特效！',
      };
    }
    return {
      passed: false,
      headline: '尚未触发元素附魔连携',
      takeaway: '请先将「火球」排在 P1 获得火附魔，再将「挥剑」排在 P2 趁敌人走近时挥剑引燃。',
    };
  }

  if (spec.id === 'roll_backstab') {
    const tookZeroDmg = nextState.stats.damageTaken === 0;
    const hitEnemy = nextState.stats.damageDealt > 0;
    if (tookZeroDmg && hitEnemy) {
      return {
        passed: true,
        headline: '第二课达成 · 穿身绕背与锁向反击',
        takeaway: '翻滚与疾步可穿身绕背；两拍蓄力敌招会锁定朝向挥空，而手牌底部的「万能垫步」也能随时救急移位。',
      };
    }
    return {
      passed: false,
      headline: '未能无伤躲开重斧并反击',
      takeaway: '试试将「翻滚」排在 P2 并点选卡槽内「右 →」穿身绕背，再于 P3 用「挥剑」背刺敌人！',
    };
  }

  if (spec.id === 'parry_riposte') {
    const parried = nextState.stats.parries >= 1;
    const staggered = nextState.stats.bossStaggers >= 1;
    const finished = nextState.status === 'victory' || nextState.stats.damageDealt >= 24;
    if (parried && staggered && finished) {
      return {
        passed: true,
        headline: '第三课达成 · 完美弹反与致命处决',
        takeaway: '弹反近战免伤并反扣 3 韧性；一旦破防跪地，敌人本回合剩余招式全部作废，所有伤害享 1.5 倍加成！',
      };
    }
    return {
      passed: false,
      headline: '尚未完成弹反破防与处决',
      takeaway: '请将「弹反架势」排在第 1 拍破防敌人的霜枪突刺，再将「致命处决」排在第 2 拍打出 36 伤终结！',
    };
  }

  // Lesson 4: flask_thunder
  const usedFlask = nextState.stats.flasksUsed >= 1;
  const killedEnemy = nextState.status === 'victory' || nextState.boss.hp <= 0;
  if (usedFlask && killedEnemy) {
    return {
      passed: true,
      headline: '试炼圆满通关 · 剑契初成',
      takeaway: '你已掌握四拍同步、元素附魔、穿身绕背、弹反破防与元素瓶落雷。极寒北境正等待你的残刃！',
    };
  }
  return {
    passed: false,
    headline: usedFlask ? '远程落雷尚未命中终结敌人' : '尚未同时使用元素瓶与远程落雷',
    takeaway: '请点击右侧「元素瓶」排入 P1~P2 回血，再将「雷击」排入 P3~P4 瞄准敌人所在格子（第 8 格）终结！',
  };
}
