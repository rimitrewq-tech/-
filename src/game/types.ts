export type HeroId = 'spellblade' | 'blood_nun';

export type ElementType = 'thunder' | 'fire' | 'water' | 'wind' | 'earth';

export type CardCategory =
  | 'sword'
  | 'magic'
  | 'action'
  | 'stance'
  | 'power'
  | 'flask'
  | 'blood'
  | 'cross'
  | 'relic_art';

export type CardRarity = 'starter' | 'common' | 'rare' | 'event';

export type CardArchetype =
  | 'starter'
  | 'enchant_burst'
  | 'spellblade_tempo'
  | 'delayed_sigil'
  | 'souls_trump'
  | 'blood_sacrifice'
  | 'sacred_relic_forge'
  | 'sanctuary_cross';

export type SacredComponentId = 'blade' | 'chalice' | 'thorns' | 'bell';

export type CrossKind = 'iron' | 'mercy' | 'judgment' | 'giant';

export interface CrossSummon {
  id: string;
  kind: CrossKind;
  tile: number; // 1..9
  hp: number;
  maxHp: number;
  /** null = lasts entire battle (Colossal Tombstone) */
  turnsRemaining: number | null;
  /** Counts completed beats since placement for Judgment Cross (every 2 beats) */
  beatCounter: number;
  label: string;
}

export interface SacredRelicState {
  components: SacredComponentId[];
  requiredComponents: number;
  crafted: boolean;
  /** Total damage/self-damage instances taken this battle (permanent scaling) */
  damageTakenCount: number;
  /** Starts at 1; Premature Liberation when already crafted doubles this */
  damageMultiplier: number;
  /** Bloodforged Codex: next Sacred Relic played this turn triggers twice */
  doubleNextCastThisTurn: boolean;
}

export type CardDefId =
  // 15-card starting deck (10 unique defs) — Spellblade
  | 'slash'
  | 'thunder_strike'
  | 'fireball'
  | 'water_surge'
  | 'gale_blade'
  | 'earth_spike'
  | 'roll'
  | 'dash_step'
  | 'shield_guard'
  | 'parry_stance'
  // Original 12 advanced cards
  | 'arcane_greatslash'
  | 'stormfire_weave'
  | 'poise_earthshatter'
  | 'blink_gale_flash'
  | 'starfall_thrust'
  | 'arcane_quickcast'
  | 'frost_sigil'
  | 'ember_mine'
  | 'gravity_wave'
  | 'fatal_riposte'
  | 'shadow_vault'
  | 'stonewall_counter'
  // 18 NEW advanced cards (30-card reward pool total)
  | 'earthshatter_shield'
  | 'cold_surge'
  | 'ember_followup'
  | 'elemental_resonance'
  | 'storm_sword_dance'
  | 'swallow_return'
  | 'gale_cascade'
  | 'stone_riposte'
  | 'luminous_step'
  | 'dual_spellblade'
  | 'bulwark_stone_sigil'
  | 'sky_thunder_sigil'
  | 'gale_vortex_sigil'
  | 'sigil_resonance'
  | 'armor_breaker_thrust'
  | 'ironwall_crush'
  | 'poised_ready'
  | 'desperate_parry'
  // 5 exclusive Event cards (not in standard reward pool)
  | 'snowman_helmet'
  | 'abyssal_sever'
  | 'forged_spellblade'
  | 'crow_storm'
  | 'azure_thunder_cleave'
  // Blood Oath Nun — 8 unique starter defs (+ shared 'roll')
  | 'iron_hammer_smite'
  | 'blood_scourge'
  | 'bloodforged_maul'
  | 'chant_of_agony'
  | 'raise_iron_cross'
  | 'zealot_charge'
  | 'martyr_brace'
  | 'bloodblade_parry'
  // Blood Oath Nun — Route 1: 血祭苦痛流 (8 cards)
  | 'bloodletting_penance'
  | 'sanguine_prayer'
  | 'pain_transmutation'
  | 'crimson_siphon'
  | 'ecstatic_flagellation'
  | 'sacred_blood_reflux'
  | 'blood_communion'
  | 'eternal_penance'
  // Blood Oath Nun — Route 2: 合成圣器流 (8 cards + generated Sacred Relic)
  | 'holy_nail_mold'
  | 'chalice_mold'
  | 'thorn_crown_mold'
  | 'reliquary_bell_mold'
  | 'blood_honing'
  | 'hasty_forging_prayer'
  | 'premature_liberation'
  | 'bloodforged_codex'
  | 'bloodforged_sacred_relic'
  // Blood Oath Nun — Route 3: 圣域十字架流 (8 cards)
  | 'mercy_iron_cross'
  | 'judgment_cross'
  | 'cross_crucifixion'
  | 'sanctuary_blink'
  | 'martyrdom_proxy'
  | 'divine_retribution'
  | 'colossal_tombstone'
  | 'carry_cross_execution'
  // Blood Oath Nun — Adapted Event card
  | 'crimson_judgment_lance';

export type Direction = -1 | 1;

export type TerrainId =
  | 'standard'
  | 'frozen_lake'
  | 'collapsed_cliff'
  | 'brazier_citadel'
  | 'frost_bastion'
  | 'gale_ridge'
  | 'howling_tundra'
  | 'collapsed_gale_cliff'
  | 'valhalla_bridge';

export type WindSchedule =
  | 'none'
  | 'odd_turns_alternating'
  | 'even_turns_alternating'
  | 'boss_storm';

export interface ArenaBounds {
  minTile: number;
  maxTile: number;
}

export interface ActiveWindState {
  dir: Direction; // -1 = blowing left (←), 1 = blowing right (→)
  label: string;
  shortRule: string;
}

export interface BattlefieldTerrain {
  id: TerrainId;
  name: string;
  shortTag: string;
  summary: string;
  minTile: number;
  maxTile: number;
  iceTiles: number[];
  phase2IceTiles?: number[];
  brazierTiles: number[];
  windSchedule: WindSchedule;
}

export type TrapKind =
  | 'frost_sigil'
  | 'ember_mine'
  | 'bulwark_stone_sigil'
  | 'sky_thunder_sigil'
  | 'gale_vortex_sigil';

export interface CardDefinition {
  defId: CardDefId;
  name: string;
  heroId?: HeroId;
  rarity?: CardRarity;
  category: Exclude<CardCategory, 'flask'>;
  /** Optional exact display label for category badge (e.g. '血祭·回血', '组件·血祭') */
  categoryLabel?: string;
  archetype: CardArchetype;
  element?: ElementType;
  dualElements?: ElementType[];
  beats: 1 | 2;
  minRange?: number;
  maxRange?: number;
  damage?: number;
  poiseDamage?: number;
  shield?: number;
  burn?: number;
  knockback?: number;
  moveDistance?: number;
  remoteStrike?: boolean;
  iFrames?: boolean;
  knockbackImmune?: boolean;
  parry?: boolean;
  parryPoiseDamage?: number;
  needsDirection?: boolean;
  towardTarget?: boolean;
  canPassThrough?: boolean;
  optionalBackstep?: boolean;
  optionalStepDir?: boolean; // e.g. gale_cascade: when comboed from sword, choose forward/back/stay 1 tile
  // Advanced card flags
  doubleEnchantEffect?: boolean;
  enchantSuperArmorAndPoise?: boolean;
  comboFromSwordBackstepDraw?: boolean;
  comboFromMagicBonusAndIFrames?: boolean;
  comboFromSwordQuickcast?: boolean;
  placesTrap?: TrapKind;
  trapMinDist?: number;
  trapMaxDist?: number;
  pullDistance?: number;
  staggerExecuteBaseDamage?: number;
  vaultBehind?: boolean;
  vaultBehindMaxRange?: number;
  nextAttackDamageBonus?: number;
  stonewallCounter?: boolean;
  // 18-card expansion flags
  exhaust?: boolean; // Removed from play for rest of battle after resolving
  activatesElementalResonance?: boolean; // Enchants persist on attack & coexist across elements
  bonusVsBurningDamage?: number;
  bonusVsBurningBurn?: number;
  twoBeatDualStrike?: boolean; // Attacks on BOTH Beat 1 and Beat 2
  beat1Damage?: number;
  beat1PoiseDamage?: number;
  beat2Damage?: number;
  beat2PoiseDamage?: number;
  beat1MinRange?: number;
  beat1MaxRange?: number;
  beat2MinRange?: number;
  beat2MaxRange?: number;
  dualBeatSwordMagic?: boolean; // Beat 1 = sword, Beat 2 = magic (auto-triggers combo!)
  comboFromMagicBackstepDraw?: boolean; // swallow_return
  comboFromSwordDoubleDamageAndStep?: boolean; // gale_cascade
  comboFromMagicShield?: number; // stone_riposte
  preservesComboChain?: boolean; // luminous_step
  bonusDrawOnPlay?: number; // luminous_step (+1), poised_ready (+2)
  poiseRecoverOnPlay?: number; // poised_ready (+2)
  detonatesAllSigilsAndResonates?: boolean; // sigil_resonance
  resonanceDamage?: number; // sigil_resonance (10)
  resonancePoiseDamage?: number; // sigil_resonance (2)
  shredShieldBeforeHit?: number; // armor_breaker_thrust (10)
  ironwallShieldCrush?: boolean; // ironwall_crush (deal remaining shield dmg to 1~2 ahead at beat end)
  desperateParryThreshold?: number; // 0.5
  desperateParryBonusPoise?: number; // +2
  desperateParryCounterDamage?: number; // 12
  // 5 exclusive Event card flags
  allDamageImmune?: boolean; // snowman_helmet
  dazeAttackerNextBeat?: boolean; // snowman_helmet
  abyssalDoubleDamageNoShieldHeal?: boolean; // abyssal_sever
  darkMagic?: boolean; // abyssal_sever
  forgedSpellblade?: boolean; // forged_spellblade (dual sword+magic)
  allBoardAttack?: boolean; // crow_storm
  scrambleEnemyPosition?: boolean; // crow_storm
  thunderIgnoreShieldBonusPoise?: number; // azure_thunder_cleave (+2 poise & ignore shield)
  // Blood Oath Nun mechanics
  selfDamage?: number; // self-damage HP cost (grants 2x Pain per raw HP lost)
  selfDamageOnBeat1?: boolean; // 2-beat charge cards self-damage on beat 1 (bloodforged_maul, blood_communion, colossal_tombstone)
  chargeSuperArmorBeat1?: boolean; // super armor during beat 1 charge
  heal?: number; // immediate HP heal
  healOnKillOrStagger?: number; // bloodletting_penance (+12), blood_communion (+15)
  lifestealFull?: boolean; // crimson_siphon: heal equal to damage dealt
  multiHitCount?: number; // ecstatic_flagellation (2 hits, each self-damages & attacks)
  refluxBonusHealPerHit?: number; // sacred_blood_reflux (+4 heal per damage instance this turn)
  painTransmutation?: boolean; // gain shield = turnTotalHpLost; heal remaining shield at end of turn
  eternalPenance?: boolean; // self-damage X = remaining Pain to transform, gain X shield
  martyrBracePainOnHit?: number; // martyr_brace (+6 Pain when hit this beat)
  parryHealAmount?: number; // bloodblade_parry (+5 heal on melee parry)
  meleeReflectDamage?: number; // thorn_crown_mold (6 dmg reflect on melee hit this beat)
  chargeStopOnEnemy?: boolean; // zealot_charge (move up to 3 toward enemy, hit first enemy)
  // Sacred Relic Forge
  injectComponent?: SacredComponentId; // blade | chalice | thorns | bell
  injectRandomComponents?: number; // hasty_forging_prayer (1), bloodforged_codex (2 if not crafted)
  retrieveSacredRelicIfCrafted?: boolean; // hasty_forging_prayer, bloodforged_codex
  bloodHoningTicks?: number; // blood_honing: deal 1 self-dmg repeated N times (4)
  prematureLiberation?: boolean; // craft immediately if uncrafted; else double Sacred Relic dmg
  codexDoubleRelicCast?: boolean; // bloodforged_codex: if crafted, retrieve & double next Sacred Relic cast this turn
  isSacredRelicCard?: boolean; // bloodforged_sacred_relic
  // Sanctuary Crosses
  placesCross?: CrossKind; // iron | mercy | judgment | giant
  crossPlaceMode?: 'self_or_adjacent' | 'ahead_empty';
  crossMinDist?: number;
  crossMaxDist?: number;
  crossSlamKnockback?: number; // colossal_tombstone pushes enemy 1 tile on slam
  crossCrashBonusDamage?: number; // cross_crucifixion (+12 dmg & cancel enemy next beat)
  crossCrashCancelsNextBeat?: boolean; // cross_crucifixion cancels enemy next beat on crash
  blinkToCross?: boolean; // sanctuary_blink
  martyrdomProxy?: boolean; // martyrdom_proxy (crosses absorb all damage this turn, player still gains Pain)
  divineRetribution?: boolean; // divine_retribution (8 dmg 1 poise around target cross + 6 dmg 1 poise per cross)
  carryCrossExecution?: boolean; // carry_cross_execution (Beat 1 uproot cross -> shield = hp; Beat 2 slam 14 + hp & shatter)
  saintessIgnoreShieldBonusPoise?: number; // crimson_judgment_lance (+2 poise & ignore shield while transformed)
  /** Optional explicit stat overrides when upgraded to `+` at a Bonfire or Event */
  upgradeOverride?: Partial<
    Omit<CardDefinition, 'defId' | 'upgradeOverride'>
  >;
  description: string;
  shortTag: string;
}

export interface ForgedSpellbladeMeta {
  name: string;
  swordDefId: CardDefId;
  magicDefId: CardDefId;
  damage: number;
  poiseDamage: number;
  minRange: number;
  maxRange: number;
  element?: ElementType;
  dualElements?: ElementType[];
  burn?: number;
  knockback?: number;
  shield?: number;
  pullDistance?: number;
  // Blood Nun Ghost Forge additions
  isBloodForge?: boolean;
  selfDamage?: number;
  heal?: number;
}

export interface CardInstance {
  instanceId: string;
  defId: CardDefId;
  upgraded?: boolean;
  selfDamageOnPlay?: number; // e.g., 4 for mirrored duplicate, 1 for frenzied slash
  bonusDamage?: number; // e.g., +3 frenzied slash, +5 golden dust on 2-beat cards
  frenzied?: boolean;
  mirrorCursed?: boolean;
  forgedMeta?: ForgedSpellbladeMeta;
}

export type PlayerActionKind = 'card' | 'sidestep' | 'flask';

export interface PlayerSlotAction {
  kind: PlayerActionKind;
  cardInstanceId?: string;
  defId?: CardDefId;
  upgraded?: boolean;
  selfDamageOnPlay?: number;
  bonusDamage?: number;
  frenzied?: boolean;
  mirrorCursed?: boolean;
  forgedMeta?: ForgedSpellbladeMeta;
  part: 1 | 2; // 1 for 1-beat or first beat of 2-beat; 2 for second beat of 2-beat (or quickcast instant!)
  totalBeats: 1 | 2;
  startBeat: number; // 0..4 (supports 5-beat timeline)
  direction?: Direction; // for sidestep, roll, dash_step, luminous_step
  stepChoice?: -1 | 0 | 1; // for gale_cascade optional forward (+1) / back (-1) / stay (0)
  targetTile?: number; // 1..9 for thunder_strike & all trap/sigil cards
  backstepOnHit?: boolean; // for gale_blade optional 1-tile backstep on hit
  quickcastCompressed?: boolean;
}

export type EnemyId =
  | 'winter_lancer'
  | 'frost_archer'
  | 'snow_berserker'
  | 'rime_necromancer'
  | 'northern_champion'
  // 6 NEW Chapter 1 regular / elite enemies
  | 'frost_shieldbearer'
  | 'blizzard_hound'
  | 'frostbite_alchemist'
  | 'icebound_executioner'
  | 'valkyrie_sentinel'
  | 'abyss_whisperer'
  // 3 Event-exclusive enemies
  | 'frost_mirror_self'
  | 'dual_berserkers'
  | 'fallen_valkyrie_echo';

export type BossActionId =
  // Northern Champion Boss actions
  | 'snow_dash'
  | 'frost_sweep'
  | 'northern_cleave_charge'
  | 'northern_cleave_strike'
  | 'winter_regather'
  | 'savage_charge_windup'
  | 'savage_charge_rush'
  | 'frenzy_slash_1'
  | 'frenzy_slash_2'
  // Minion / Elite enemy actions
  | 'spear_advance'
  | 'spear_thrust'
  | 'shield_brace'
  | 'archer_retreat'
  | 'frost_arrow'
  | 'snipe_aim'
  | 'snipe_shot'
  | 'berserker_roar'
  | 'crag_windup'
  | 'crag_smash'
  | 'wild_chop'
  | 'rime_surge'
  | 'bone_scythe'
  | 'soul_blink'
  | 'ice_coffin'
  | 'blizzard_chant'
  | 'blizzard_burst'
  // Expanded enemy & event-enemy actions
  | 'iron_advance'
  | 'tower_shield_wall'
  | 'shield_bash'
  | 'snow_pounce'
  | 'frost_fang'
  | 'howl_step'
  | 'flask_lob'
  | 'rime_bomb_windup'
  | 'rime_bomb_blast'
  | 'guillotine_windup'
  | 'guillotine_drop'
  | 'chain_drag'
  | 'valkyrie_dive_windup'
  | 'valkyrie_dive_strike'
  | 'wing_sweep'
  | 'feather_retreat'
  | 'void_bolt'
  | 'abyss_chant'
  | 'abyss_rift_blast'
  | 'mirror_slash'
  | 'mirror_roll'
  | 'mirror_fireball'
  | 'mirror_water_surge'
  | 'twin_rush'
  | 'twin_chop_1'
  | 'twin_chop_2'
  // NEW distinctive regular enemy 3rd-pattern actions
  | 'spear_feint_step'
  | 'spear_vault_thrust'
  | 'spear_sweep'
  | 'archer_backflip_snare'
  | 'arrow_rain_mark'
  | 'arrow_rain_fall'
  | 'berserker_leap_windup'
  | 'berserker_leap_slam'
  | 'axe_whirlwind'
  | 'pack_pincer_howl'
  | 'pack_cross_fang'
  | 'shield_lock_stance'
  | 'phalanx_ram'
  | 'shield_quake'
  | 'alchemist_drink'
  | 'volatile_toss_double'
  | 'catalytic_detonate'
  | 'bone_cage_chant'
  | 'bone_cage_snap'
  // NEW bold Elite & Boss signature actions
  | 'chain_hook_pull'
  | 'execution_stomp'
  | 'valkyrie_sky_ascend'
  | 'valkyrie_heaven_spear'
  | 'feather_recall'
  | 'abyss_position_swap'
  | 'void_rift_tear'
  | 'valhalla_echo_slash'
  | 'valhalla_sky_call'
  | 'champion_frost_leap'
  | 'champion_frost_tempest'
  | 'valhalla_judgment_windup'
  | 'valhalla_judgment_cleave';

export type EnemyHazardKind =
  | 'frost_snare'
  | 'acid_puddle'
  | 'void_rift'
  | 'golden_feather'
  | 'bone_cage'
  | 'valhalla_pillar'
  | 'valhalla_echo'
  | 'arrow_mark';

export interface EnemyHazard {
  id: string;
  kind: EnemyHazardKind;
  tile: number; // 1..9
  /** 0 = persistent/step/end-of-beat hazard; >0 = countdown beats until detonation/strike */
  countdown: number;
  /** Turns remaining for persistent floor hazards (acid_puddle, frost_snare, void_rift, golden_feather) */
  turnsRemaining?: number;
  damage: number;
  poiseDamage?: number;
  /** Optional label for visual cue */
  label?: string;
  /** Facing direction for spectral afterimage hazards (valhalla_echo) */
  facing?: Direction;
}

export interface CompanionState {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  pos: number; // 1..9
  facing: Direction;
  alive: boolean;
  enraged?: boolean;
  lastActionId?: string;
}

export interface BossBeatAction {
  id: BossActionId;
  name: string;
  shortName: string;
  part: 1 | 2;
  totalBeats: 1 | 2;
  isAttack: boolean;
  isMelee?: boolean;
  isWindup?: boolean;
  moveToward?: number;
  moveAway?: number;
  vaultOverWhenClose?: number;
  chargeRushDistance?: number;
  minRange?: number;
  maxRange?: number;
  damage?: number;
  poiseDamage?: number;
  knockback?: number;
  poiseRecover?: number;
  shieldGain?: number;
  /** Hits BOTH left and right around enemy (pos-max..pos-min AND pos+min..pos+max) */
  isWhirlwind?: boolean;
  /** Pulls player toward enemy by N tiles on hit */
  pullPlayer?: number;
  /** Enemy heals self on Priority 1 */
  healSelf?: number;
  /** Enemy soars airborne during this beat (immune to melee attacks!) */
  airborneUntargetable?: boolean;
  /** Enemy swaps positions with player and leaves a Void Rift on player's previous tile */
  swapWithPlayer?: boolean;
  /** Spawns an EnemyHazard on the bridge */
  placesEnemyHazard?: EnemyHazardKind;
  /** Where the hazard is placed */
  hazardMode?:
    | 'self_origin'
    | 'player_tile'
    | 'player_flanks'
    | 'struck_tiles'
    | 'valhalla_pair'
    | 'void_pair'
    | 'self_tile';
  /** Detonates or recalls all active hazards of this kind */
  detonatesHazards?: EnemyHazardKind;
  /** Spawns a 1-beat delayed Valhalla Echo on struck tiles */
  spawnsEchoSlash?: boolean;
  /** Parrying this strike shatters chains: instant stagger + heavy counter damage */
  parryShatterBonusDamage?: number;
  /** Bonus damage if player currently has 0 shield */
  bonusDamageIfPlayerUnshielded?: number;
  /** Dual-Wolf Pack companion behavior on this beat */
  companionAction?: 'flank_leap' | 'pincer_bite' | 'pack_howl';
  /** Locks 3 tiles around player's current position with arrow_mark */
  marksSkyVolley?: boolean;
  /** Rains arrows onto all active arrow_mark tiles */
  executesSkyVolley?: boolean;
  description: string;
}

export interface GroundTrap {
  id: string;
  kind: TrapKind;
  tile: number; // 1..9
  countdown?: number; // frost_sigil (2), sky_thunder_sigil (2), gale_vortex_sigil (1), echo (1)
  turnsRemaining?: number; // bulwark_stone_sigil (2 turns)
  owner: 'player';
  upgraded?: boolean;
  echo?: boolean; // Spawned by origami_sigil (50% power, does not chain infinitely)
  powerScale?: number; // Default 1, 0.5 for origami echoes
}

export interface ActorState {
  hp: number;
  maxHp: number;
  poise: number;
  maxPoise: number;
  pos: number; // 1..9
  facing: Direction; // 1 = right, -1 = left
  shield: number;
  burn: number;
  staggeredThisTurn: boolean;
}

export interface PlayerState extends ActorState {
  heroId?: HeroId;
  enchants: ElementType[];
  flaskCharges: number;
  maxFlaskCharges: number;
  bonusDrawNextTurn: number;
  nextAttackDamageBonus: number;
  // Blood Oath Nun state
  pain?: number;
  maxPain?: number;
  /** >0 means Sanguine Saintess active (2 = rest of current turn + next turn; decrements at turn end) */
  transformedTurnsRemaining?: number;
  firstTransformUsed?: boolean;
}

export interface BossState extends ActorState {
  enemyId: EnemyId;
  name: string;
  title: string;
  isBoss: boolean;
  phase: 1 | 2;
  patternIndex: number;
  patternName: string;
  intent: [BossBeatAction, BossBeatAction, BossBeatAction, BossBeatAction];
  traitTitle?: string;
  traitSummary?: string;
  airborne?: boolean;
  bloodRage?: boolean;
  loneWolfEnraged?: boolean;
}

export type BattleStatus = 'planning' | 'victory' | 'defeat';

export type CombatEventKind =
  | 'stance'
  | 'move'
  | 'attack'
  | 'hit'
  | 'parry'
  | 'dodge'
  | 'stagger'
  | 'wall_slam'
  | 'heal'
  | 'enchant_gain'
  | 'enchant_trigger'
  | 'burn_tick'
  | 'poise_recover'
  | 'curse_tick'
  | 'phase_change'
  | 'interrupted'
  | 'miss'
  | 'trap_place'
  | 'trap_detonate'
  | 'pull'
  | 'vault'
  | 'counter_blast'
  | 'quickcast'
  | 'bonus_draw'
  | 'relic_trigger'
  | 'self_damage'
  | 'pain_gain'
  | 'transform'
  | 'relic_forge'
  | 'cross_place'
  | 'cross_effect'
  | 'cross_break';

export interface CombatEvent {
  kind: CombatEventKind;
  actor: 'player' | 'boss';
  target?: 'player' | 'boss';
  label: string;
  amount?: number;
  poiseAmount?: number;
  fromTile?: number;
  toTile?: number;
  tiles?: number[];
  element?: ElementType;
  actionId?: string;
  heavy?: boolean;
  hitstop?: boolean;
}

export interface ActorSnapshot {
  hp: number;
  maxHp: number;
  poise: number;
  maxPoise: number;
  pos: number;
  facing: Direction;
  shield: number;
  burn: number;
  staggeredThisTurn: boolean;
  heroId?: HeroId;
  enchants?: ElementType[];
  flaskCharges?: number;
  bonusDrawNextTurn?: number;
  nextAttackDamageBonus?: number;
  pain?: number;
  maxPain?: number;
  transformedTurnsRemaining?: number;
  phase?: 1 | 2;
  enemyId?: EnemyId;
  name?: string;
  title?: string;
  isBoss?: boolean;
  traitTitle?: string;
  traitSummary?: string;
  airborne?: boolean;
  bloodRage?: boolean;
  loneWolfEnraged?: boolean;
}

export interface BeatResolution {
  turn: number;
  beatIndex: number; // 0..3
  playerAction: PlayerSlotAction | null;
  bossAction: BossBeatAction;
  playerCancelled: boolean;
  bossCancelled: boolean;
  before: {
    player: ActorSnapshot;
    boss: ActorSnapshot;
    traps: GroundTrap[];
    crosses?: CrossSummon[];
    sacredRelic?: SacredRelicState;
    enemyHazards?: EnemyHazard[];
    companion?: CompanionState | null;
  };
  afterMove: {
    player: ActorSnapshot;
    boss: ActorSnapshot;
    traps: GroundTrap[];
    crosses?: CrossSummon[];
    sacredRelic?: SacredRelicState;
    enemyHazards?: EnemyHazard[];
    companion?: CompanionState | null;
  };
  after: {
    player: ActorSnapshot;
    boss: ActorSnapshot;
    traps: GroundTrap[];
    crosses?: CrossSummon[];
    sacredRelic?: SacredRelicState;
    enemyHazards?: EnemyHazard[];
    companion?: CompanionState | null;
  };
  events: CombatEvent[];
}

export interface TurnRecord {
  turn: number;
  bossPatternName: string;
  beats: BeatResolution[];
  endOfTurnEvents: CombatEvent[];
  phaseChangedTo2: boolean;
  finalPlayer: ActorSnapshot;
  finalBoss: ActorSnapshot;
  finalTraps: GroundTrap[];
  finalCrosses?: CrossSummon[];
  finalSacredRelic?: SacredRelicState;
  finalEnemyHazards?: EnemyHazard[];
  finalCompanion?: CompanionState | null;
}

export interface BattleStats {
  turns: number;
  damageDealt: number;
  damageTaken: number;
  parries: number;
  bossStaggers: number;
  playerStaggers: number;
  wallSlams: number;
  flasksUsed: number;
}

export interface BattleState {
  heroId?: HeroId;
  turn: number;
  status: BattleStatus;
  player: PlayerState;
  boss: BossState;
  traps: GroundTrap[];
  crosses?: CrossSummon[];
  sacredRelic?: SacredRelicState;
  enemyHazards?: EnemyHazard[];
  companion?: CompanionState | null;
  drawPile: CardInstance[];
  hand: CardInstance[];
  discardPile: CardInstance[];
  exhaustPile: CardInstance[];
  timeline: Array<PlayerSlotAction | null>;
  battleLog: TurnRecord[];
  stats: BattleStats;
  rngState: number;
  activeRelics: RelicId[];
  isElite?: boolean;
  // Battle-persistent card/relic state
  elementalResonanceActive?: boolean;
  firstParryTriggeredThisBattle?: boolean;
  firstSwordUsedTurn1?: boolean;
  trapTilesPlacedThisTurn?: number[];
  // Blood Nun per-turn / carry-cross combat tracking
  turnTotalHpLost?: number;
  turnDamageInstances?: number;
  martyrdomProxyActiveThisTurn?: boolean;
  painTransmutationActiveThisTurn?: boolean;
  carriedCrossHp?: number;
  carriedCrossKind?: CrossKind | null;
  // Event cards, relics & timed/special battle state
  turnLimit?: number;
  specialBattleConfig?: SpecialBattleConfig | null;
  timedOut?: boolean;
  undyingReviveUsed?: boolean;
  undyingDamageBonus?: number;
  mulliganUsedThisTurn?: boolean;
  abyssalSeverActiveThisTurn?: boolean;
  obsidianDoubleNextBeat?: boolean;
  bossNextBeatCancelled?: boolean;
  mothersScabbardTriggered?: boolean;
  flasksDisabled?: boolean;
  /** Battlefield terrain & periodic blizzard headwind/tailwind state */
  terrain?: BattlefieldTerrain;
  activeWind?: ActiveWindState | null;
}

export interface GhostBeatPreview {
  beatIndex: number;
  playerPosBefore: number;
  playerPosAfter: number;
  playerFacing: Direction;
  bossPosBefore: number;
  bossPosAfter: number;
  bossFacing: Direction;
  bossDangerTiles: number[];
  playerAttackTiles: number[];
  playerEnchantsAfter: ElementType[];
  playerInvulnerable: boolean;
  playerParrying: boolean;
  playerGuarding: boolean;
  bossAction: BossBeatAction;
  playerAction: PlayerSlotAction | null;
  trapTargetTile?: number | null;
  bossAirborne?: boolean;
  companionPosAfter?: number | null;
  companionDangerTiles?: number[];
  /** Tiles struck by a 1-beat delayed Boss Valhalla Echo on this beat */
  echoDangerTiles?: number[];
  /** Tiles struck by a falling Valhalla Pillar on this beat */
  pillarDangerTiles?: number[];
  /** Active/armed Void Rift tiles on this beat */
  voidRiftTiles?: number[];
}

// =============================================================================
// RELIC / TALISMAN FRAMEWORK TYPES (21 RELICS)
// =============================================================================
export type RelicId = string;

export type RelicRarity = 'starter' | 'common' | 'rare' | 'boss' | 'event';

export type RelicIconKey =
  | 'ember'
  | 'frost_shield'
  | 'wind_chime'
  | 'shard'
  | 'chalice'
  | 'seal'
  | 'blade'
  | 'crown'
  | 'boots'
  | 'pendulum'
  | 'chain'
  | 'gauntlet'
  | 'ring'
  | 'stele'
  | 'tearstone'
  | 'furnace'
  | 'metronome'
  | 'origami'
  | 'collapse'
  | 'gourd'
  | 'axe'
  // 8 Event relic icons
  | 'mirror'
  | 'scabbard'
  | 'core'
  | 'heart'
  | 'dice'
  | 'hourglass'
  | 'shadow'
  | 'flame'
  // 5 Blood Oath Nun relic icons
  | 'belt'
  | 'whip'
  | 'reliquary'
  | 'cross_hammer'
  | 'thorn_crown';

export interface RelicEffects {
  // Starter & battle start
  battleStartRandomEnchant?: boolean;
  turn1FirstSwordDamageBonus?: number;
  battleStartShield?: number;
  battleStartEnchant?: ElementType;
  maxHpBonus?: number;
  maxPoiseBonus?: number;
  // Flasks
  extraFlaskCharges?: number;
  flaskHealBonus?: number;
  flaskFireBreath?: {
    damage: number;
    burn: number;
    knockback: number;
    maxRange: number;
    nextBeatDamageBonus: number;
  };
  // Sidestep & Movement
  magnetSidestep?: {
    distance: number;
    adjacentDamage: number;
    adjacentPoiseDamage: number;
  };
  duelistChainMaxDistance?: number;
  duelistChainPullDamage?: number;
  firstMoveShield?: number;
  // Beat / Tempo / Combo
  pendulumRepeatBeat4?: boolean;
  firstActionCardDrawBonus?: number;
  twinMetronomeBonus?: number;
  // Parry & Stagger
  parryReflectRatio?: number; // 0.5 -> Math.ceil(rawDmg * 0.5)
  firstParryHealAndDraw?: { heal: number; draw: number };
  parryBonusDraw?: number;
  parryDamage?: number;
  staggerDamageBonusThisTurn?: number; // executioner_ring +4 all hits on staggered target this turn
  staggerBonusDraw?: number; // executioner_ring +1 draw next turn
  staggerPoiseRecover?: number;
  staggerNextAttackBonus?: number;
  // Wall slam
  wallSlamBonusDamage?: number;
  wallSlamBonusPoise?: number;
  wallSlamBounceInward?: number;
  // Low HP
  lowHpThreshold?: number; // 0.4
  lowHpLifestealRatio?: number; // 0.25
  lowHpChargeSuperArmor?: boolean;
  // Enchants & Burn
  enchantOverwriteShockwaveDamage?: number; // elemental_furnace: 6
  enchantTriggerShield?: number; // luminous_talisman: 3 per enchant triggered
  enchantDamageBonus?: Partial<Record<ElementType, number>>;
  enchantBurnBonus?: number;
  burnTickExtraDamage?: number; // eternal_ember: +2
  // Traps / Sigils
  origamiSigilEcho?: boolean; // 1 tile forward, 1 beat later, 50% power
  trapBonusDamage?: number; // collapse_sigil: +4
  trapBonusRadius?: number; // collapse_sigil: +1 left & right
  // Sword / Magic / Draw / Boss drawbacks
  swordDamageBonus?: number;
  swordPoiseBonus?: number;
  magicDamageBonus?: number;
  disablePlayerShield?: boolean; // champion_blood_axe
  turnStartDrawBonus?: number;
  reshuffleSelfDamage?: number; // valhalla_inverted_crown: 6
  betweenBattleHealBonus?: number;
  // 8 Event-exclusive relic effects
  beat1AfterimageRatio?: number; // mirror_afterimage: 0.5
  championPoiseReduction?: number; // mothers_scabbard: 2 (hidden effect vs northern_champion)
  fullHpDoubleDamage?: boolean; // shattered_heart_core
  undyingRevive?: { reviveHp: number; battleDamageBonus: number }; // undying_cracked_heart
  freeMulliganOncePerTurn?: boolean; // reapers_loaded_dice
  extraTimelineBeatSelfDamage?: number; // broken_valhalla_hourglass (+1 beat, 1 HP loss on 0-dmg beat)
  passThroughDoubleNextBeat?: boolean; // obsidian_shadow_blade
  instantFlaskBeat?: boolean; // first_flame_ember (2 beats -> 1 beat)
  // Blood Oath Nun relic effects
  battleStartSelfDamage?: number; // barbed_penance_belt (3 HP -> 6 Pain)
  firstTransformBonusHeal?: number; // barbed_penance_belt (+8 HP)
  selfDamageReduction?: number; // bloodstained_scourge (-1 self dmg, min 1, Pain still uses raw amount)
  battleStartRandomComponent?: boolean; // living_reliquary (+1 random component at battle start)
  sacredRelicRequiredComponents?: number; // living_reliquary (2 instead of 3)
  crossMaxHpBonus?: number; // nailing_hammer (+10 maxHp)
  crossBreakExplosion?: { damage: number; poiseDamage: number; radius: number }; // nailing_hammer (12 dmg, 2 poise, radius 2)
  painMaxOverride?: number; // fallen_saintess_crown (18 instead of 25)
}

export interface RelicDefinition {
  id: RelicId;
  name: string;
  heroId?: HeroId;
  rarity: RelicRarity;
  iconKey: RelicIconKey;
  flavor: string;
  description: string;
  drawback?: string;
  effects: RelicEffects;
}

// =============================================================================
// NARRATIVE EVENT FRAMEWORK TYPES
// =============================================================================
export type ExpeditionEventId = string;

export type EventArtTone = 'ruin' | 'shrine' | 'frost' | 'ember';

export interface SpecialBattleConfig {
  enemyId: EnemyId;
  title: string;
  turnLimit?: number;
  rewardRelicId?: RelicId;
  rewardRandomRelic?: boolean;
  rewardRandomRareCard?: boolean;
  timeoutMessage?: string;
  victoryMessage?: string;
  sourceEventId?: ExpeditionEventId;
}

export interface EventOptionEffects {
  hpDelta?: number;
  maxHpDelta?: number;
  fullHeal?: boolean;
  grantRandomRelic?: boolean;
  grantRelicId?: RelicId;
  grantRandomCard?: boolean;
  grantRandomRareCard?: boolean;
  grantCardDefId?: CardDefId;
  upgradeGrantedCard?: boolean;
  upgradeRandomCard?: boolean;
  openCardUpgradePicker?: boolean;
  openCardPurgePicker?: boolean;
  openMultiPurgeMax?: number; // e.g., 2 cards at intact_snow_bonfire
  openDuplicateCursedPicker?: { selfDamageOnPlay: number }; // frozen_reflection
  openForgePicker?: boolean; // mad_ghost_forge (1 sword + 1 magic -> forged_spellblade)
  openCorpseGamble?: boolean; // endless_corpse_gamble
  purgeThenGrantCardDefId?: CardDefId; // eldritch_rift (destroy 1 card -> abyssal_sever)
  disableFlasks?: boolean; // eldritch_rift
  frenzyAllSlashes?: { bonusDamage: number; selfDamageOnPlay: number }; // mad_ghost_forge
  boostTwoBeatCardsDamage?: number; // suspended_valhalla_shard (+5)
  tradeRandomRelicForTwo?: boolean; // three_eyed_crow
  nextBattleStartShield?: number; // three_eyed_crow (+12)
  chanceLootOrAmbush?: {
    winChance: number;
    ambushBattle: SpecialBattleConfig;
    winText: string;
    loseText: string;
  }; // mad_barbarians_snowman
  chanceCardOrDamage?: {
    winChance: number;
    cardDefId: CardDefId;
    failDamage: number;
    winText: string;
    loseText: string;
  }; // frozen_ancient_battlefield thunder sword
  triggerSpecialBattle?: SpecialBattleConfig;
  outcomeText: string;
}

export interface EventOptionDefinition {
  id: string;
  label: string;
  hint: string;
  minHp?: number;
  minMaxHp?: number;
  minDeckSize?: number;
  minRelics?: number;
  requiresUpgradeableCard?: boolean;
  requiresForgeablePair?: boolean;
  requiresFlasksEnabled?: boolean;
  requiresSlashCard?: boolean;
  requiresTwoBeatCard?: boolean;
  effects: EventOptionEffects;
}

export interface ExpeditionEventDefinition {
  id: ExpeditionEventId;
  title: string;
  subtitle: string;
  locationTag: string;
  artTone: EventArtTone;
  narrative: string[];
  options: EventOptionDefinition[];
}

// =============================================================================
// BRANCHING EXPEDITION MAP TYPES
// =============================================================================
export type MapNodeType = 'battle' | 'elite' | 'bonfire' | 'event' | 'boss';

export interface MapNode {
  id: string;
  layer: number; // 0..6 (left to right)
  row: number; // 0..2 vertical slot within layer
  type: MapNodeType;
  label: string;
  subtitle: string;
  enemyId?: EnemyId;
  terrainId?: TerrainId;
  nextIds: string[];
  completed: boolean;
}

export interface ExpeditionMap {
  chapterTitle: string;
  chapterSubtitle: string;
  totalLayers: number;
  nodes: MapNode[];
  currentNodeId: string | null;
  visitedNodeIds: string[];
}

export interface RunState {
  heroId?: HeroId;
  mode: 'expedition' | 'boss_rush';
  stageIndex: number; // 0..4 (kept for Boss Rush & legacy compatibility)
  totalStages: number;
  masterDeck: CardInstance[];
  nextCardSeq: number;
  rewardChoices: CardDefId[] | null;
  rngState: number;
  stagesCleared: number;
  // Chapter 1 Roguelike Framework State
  playerHp: number;
  playerMaxHp: number;
  relics: RelicId[];
  map: ExpeditionMap;
  activeNodeId: string | null;
  pendingRewardRelic: RelicId | null;
  bossRelicChoices?: RelicId[] | null;
  chosenBossRelic?: RelicId | null;
  pendingEventId: ExpeditionEventId | null;
  seenEventIds: ExpeditionEventId[];
  flasksDisabled?: boolean;
  nextBattleStartShield?: number;
  pendingSpecialBattle?: SpecialBattleConfig | null;
}
