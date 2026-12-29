import type { EnemyId, PlayerSlotAction } from './types';

export type PoseStyleTag =
  | 'idle'
  | 'stagger_kneel'
  | 'slash_iaido'
  | 'thunder_charge'
  | 'thunder_call'
  | 'fireball_palm'
  | 'water_wave'
  | 'gale_flick'
  | 'earth_stomp'
  | 'roll_tuck'
  | 'dash_sprint'
  | 'shield_fortress'
  | 'parry_deflect'
  | 'greatslash_charge'
  | 'greatslash_cleave'
  | 'stormfire_weave'
  | 'earthshatter_charge'
  | 'earthshatter_slam'
  | 'blink_gale_backvault'
  | 'starfall_lance'
  | 'quickcast_sigil'
  | 'frost_sigil_inscribe'
  | 'ember_mine_plant'
  | 'gravity_yank'
  | 'fatal_riposte_impale'
  | 'shadow_vault_flip'
  | 'stonewall_monolith'
  | 'sidestep_glide'
  | 'flask_drink'
  | 'earthshatter_shield_bash'
  | 'cold_surge_push'
  | 'ember_followup_rend'
  | 'elemental_resonance_charge'
  | 'elemental_resonance_ascend'
  | 'storm_dance_first'
  | 'storm_dance_finale'
  | 'swallow_return_arc'
  | 'gale_cascade_spiral'
  | 'stone_riposte_guard_thrust'
  | 'luminous_step_blink'
  | 'dual_spellblade_slash'
  | 'dual_spellblade_wave'
  | 'bulwark_stone_raise'
  | 'sky_thunder_call'
  | 'gale_vortex_draw'
  | 'sigil_resonance_snap'
  | 'armor_breaker_pierce'
  | 'ironwall_crush_ram'
  | 'poised_ready_exhale'
  | 'desperate_parry_counter'
  | 'snowman_helmet_brace'
  | 'abyssal_sever_rend'
  | 'forged_spellblade_strike'
  | 'crow_storm_invoke'
  | 'azure_thunder_charge'
  | 'azure_thunder_cleave'
  | 'nun_hammer_smite'
  | 'nun_blood_scourge'
  | 'nun_maul_charge'
  | 'nun_maul_slam'
  | 'nun_chant_agony'
  | 'nun_raise_cross'
  | 'nun_zealot_charge'
  | 'nun_martyr_brace'
  | 'nun_bloodblade_parry'
  | 'nun_bloodletting'
  | 'nun_sanguine_prayer'
  | 'nun_pain_transmute'
  | 'nun_crimson_siphon'
  | 'nun_ecstatic_whip'
  | 'nun_blood_reflux'
  | 'nun_communion_charge'
  | 'nun_communion_strike'
  | 'nun_eternal_penance'
  | 'nun_nail_embryo'
  | 'nun_chalice_embryo'
  | 'nun_crown_embryo'
  | 'nun_bell_embryo'
  | 'nun_blood_honing'
  | 'nun_hasty_prayer'
  | 'nun_premature_lib'
  | 'nun_codex_invoke'
  | 'nun_sacred_relic_unleash'
  | 'nun_mercy_cross'
  | 'nun_judgment_cross'
  | 'nun_cross_crucifixion'
  | 'nun_sanctuary_blink'
  | 'nun_martyrdom_proxy'
  | 'nun_divine_retribution'
  | 'nun_tombstone_charge'
  | 'nun_tombstone_drop'
  | 'nun_carry_cross_lift'
  | 'nun_carry_cross_smash'
  | 'nun_crimson_lance_charge'
  | 'nun_crimson_lance_pierce'
  | 'enemy_charge'
  | 'enemy_crouch_charge'
  | 'enemy_bow'
  | 'enemy_sky_bow'
  | 'enemy_backflip_vault'
  | 'enemy_spear_thrust'
  | 'enemy_spear_feint'
  | 'enemy_spear_vault_thrust'
  | 'enemy_spear_sweep'
  | 'enemy_heavy_swing'
  | 'enemy_heavy_upcut'
  | 'enemy_guard'
  | 'enemy_dash'
  | 'enemy_roll'
  | 'enemy_cast'
  | 'enemy_roar'
  | 'enemy_valkyrie_sky_ascend'
  | 'enemy_valkyrie_heaven_spear'
  | 'enemy_feather_recall'
  | 'enemy_wolf_pounce'
  | 'enemy_wolf_pack_howl'
  | 'enemy_wolf_fang'
  | 'enemy_wolf_howl'
  | 'enemy_whirlwind'
  | 'enemy_stomp'
  | 'enemy_leap_slam'
  | 'enemy_guillotine_windup'
  | 'enemy_guillotine_drop'
  | 'enemy_chain_hook'
  | 'enemy_phalanx_ram'
  | 'enemy_shield_quake'
  | 'enemy_alchemist_drink'
  | 'enemy_catalytic_snap'
  | 'enemy_double_lob'
  | 'enemy_abyss_swap'
  | 'enemy_bone_snap'
  | 'enemy_void_ritual'
  | 'enemy_valhalla_echo'
  | 'enemy_valhalla_sky_call'
  | 'enemy_champion_frost_leap'
  | 'enemy_champion_tempest'
  | 'enemy_valhalla_judgment_windup'
  | 'enemy_valhalla_judgment_cleave';

export interface FighterPose {
  styleTag: PoseStyleTag;
  breath: number;
  squatY: number;
  torsoLean: number;
  headTilt: number;
  lungeX: number;
  weaponAngle: number;
  weaponOffsetX: number;
  weaponOffsetY: number;
  weaponScale: number;
  offhandAngle: number;
  offhandLift: number;
  backFootX: number;
  frontFootX: number;
  windBoost: number;
  swingIntensity: number;
  swingArcStart: number;
  swingArcEnd: number;
  bodyRollAngle: number;
  isKneeling: boolean;
  isCharging: boolean;
  isVaulting: boolean;
  isParry: boolean;
  isShieldWall: boolean;
  isFlaskDrink: boolean;
  isBowDraw: boolean;
  bowDrawAmt: number;
  isSpearThrust: boolean;
  spearThrustAmt: number;
  handProp:
    | 'none'
    | 'flame_orb'
    | 'water_ribbon'
    | 'wind_rings'
    | 'earth_shock'
    | 'thunder_sparks'
    | 'stormfire_dual'
    | 'quickcast_star'
    | 'frost_rune'
    | 'ember_crystal'
    | 'gravity_tether'
    | 'parry_glint'
    | 'stonewall'
    | 'flask'
    | 'starfall_cone'
    | 'riposte_flash';
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - (1 - c) * (1 - c) * (1 - c);
}

function easeInOutQuad(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

/**
 * Resolves a PlayerSlotAction into a concrete pose action ID, distinguishing
 * 2-beat windup beats (`part === 1 && totalBeats === 2`) from release beats,
 * as well as `sidestep` and `flask`.
 */
export function resolvePlayerPoseActionId(
  action: PlayerSlotAction | null | undefined,
  cancelled = false
): string | undefined {
  if (cancelled || !action) return undefined;
  if (action.kind === 'sidestep') return 'sidestep';
  if (action.kind === 'flask') return 'flask';
  const defId = action.defId;
  if (!defId) return undefined;
  if (action.totalBeats === 2 && action.part === 1) {
    return `${defId}_charge`;
  }
  return defId;
}

/**
 * Pure articulated pose kinematics solver for the Spellblade (24 distinct action stances + 3 charge poses)
 * and all 5 Northern Expedition enemies, including grounded one-knee stagger kneel.
 */
export function computeFighterPose(
  isBoss: boolean,
  enemyId: EnemyId,
  staggered: boolean,
  phase: 1 | 2,
  actionId: string | undefined,
  actionProg: number,
  time: number
): FighterPose {
  const speed = isBoss ? (phase === 2 ? 2.9 : 2.15) : 3.1;
  const breath = Math.sin(time * speed) * 2.4;
  const isFinalBoss = isBoss && enemyId === 'northern_champion';
  const p = Math.max(0, Math.min(1, actionProg));

  const pose: FighterPose = {
    styleTag: 'idle',
    breath,
    squatY: 0,
    torsoLean: 0.04,
    headTilt: 0,
    lungeX: 0,
    weaponAngle: isFinalBoss ? -0.26 : isBoss ? -0.2 : -0.16,
    weaponOffsetX: 0,
    weaponOffsetY: 0,
    weaponScale: 1,
    offhandAngle: -0.2,
    offhandLift: 0,
    backFootX: isFinalBoss ? -28 : -26,
    frontFootX: isFinalBoss ? 26 : 22,
    windBoost: phase === 2 ? 1.45 : 1.0,
    swingIntensity: 0,
    swingArcStart: -1.65,
    swingArcEnd: -0.55,
    bodyRollAngle: 0,
    isKneeling: false,
    isCharging: false,
    isVaulting: false,
    isParry: false,
    isShieldWall: false,
    isFlaskDrink: false,
    isBowDraw: false,
    bowDrawAmt: 0,
    isSpearThrust: false,
    spearThrustAmt: 0,
    handProp: 'none',
  };

  // =========================================================================
  // TRUE GROUNDED ONE-KNEE STAGGER KNEEL (破防跪地)
  // =========================================================================
  if (staggered) {
    const heavyBreath = Math.sin(time * 5.2) * 2.2;
    pose.styleTag = 'stagger_kneel';
    pose.isKneeling = true;
    pose.breath = heavyBreath;
    pose.squatY = isFinalBoss ? 28 : isBoss ? 25 : 22;
    pose.torsoLean = 0.34;
    pose.headTilt = 0.28;
    pose.lungeX = -4;
    // Plant weapon tip firmly downward into the frozen deck to prop slumped body
    pose.weaponAngle = isFinalBoss ? 2.12 : isBoss ? 2.05 : 2.18;
    pose.weaponOffsetX = 10;
    pose.weaponOffsetY = 8;
    pose.offhandAngle = 0.72;
    pose.offhandLift = -0.3;
    pose.backFootX = isFinalBoss ? -44 : -40;
    pose.frontFootX = isFinalBoss ? 24 : 20;
    pose.windBoost = 0.52;
    return pose;
  }

  // =========================================================================
  // SPELLBLADE — 24 UNIQUE PER-CARD ACTION POSES + 3 TWO-BEAT CHARGE POSES
  // =========================================================================
  if (!isBoss && actionId) {
    switch (actionId) {
      // 1. 挥剑 (slash): Crisp horizontal-diagonal iaido forehand cut
      case 'slash': {
        pose.styleTag = 'slash_iaido';
        if (p < 0.2) {
          const w = easeInOutQuad(p / 0.2);
          pose.torsoLean = -0.16 * w;
          pose.lungeX = -8 * w;
          pose.squatY = 5 * w;
          pose.weaponAngle = -0.25 - 1.25 * w;
        } else {
          const swing = easeOutCubic(Math.min(1, (p - 0.2) / 0.42));
          const settle = p > 0.68 ? (p - 0.68) / 0.32 : 0;
          const snap = swing * (1 - settle * 0.3);
          pose.torsoLean = -0.16 + 0.46 * snap;
          pose.lungeX = -8 + 24 * snap;
          pose.squatY = 6 * snap;
          pose.frontFootX = 24 + 12 * snap;
          pose.backFootX = -28 - 6 * snap;
          pose.weaponAngle = -1.5 + 2.65 * swing;
          pose.swingIntensity = p < 0.68 ? Math.sin(((p - 0.2) / 0.48) * Math.PI) : 0;
          pose.windBoost = 1.85;
        }
        return pose;
      }

      // 2a. 雷击蓄力 (thunder_strike_charge): Skyward vertical blade invocation
      case 'thunder_strike_charge': {
        pose.styleTag = 'thunder_charge';
        pose.isCharging = true;
        pose.squatY = 9;
        pose.torsoLean = -0.16;
        pose.headTilt = -0.24;
        pose.lungeX = -5 + Math.sin(time * 40) * 1.1;
        pose.weaponAngle = -0.78 + Math.sin(time * 32) * 0.03; // Straight vertical skyward
        pose.weaponOffsetX = 2;
        pose.weaponOffsetY = -12;
        pose.offhandAngle = -1.35;
        pose.offhandLift = 1.3;
        pose.backFootX = -30;
        pose.frontFootX = 22;
        pose.windBoost = 1.95;
        pose.handProp = 'thunder_sparks';
        return pose;
      }

      // 2b. 雷击落雷 (thunder_strike): Sharp downward sky-cleave thunder beckon
      case 'thunder_strike': {
        pose.styleTag = 'thunder_call';
        const snap = p < 0.22 ? 0 : easeOutCubic(Math.min(1, (p - 0.22) / 0.34));
        pose.squatY = 4 + 9 * snap;
        pose.torsoLean = -0.18 + 0.34 * snap;
        pose.headTilt = -0.2 + 0.24 * snap;
        pose.lungeX = 10 * snap;
        pose.weaponAngle = -0.85 + 1.78 * snap; // Sky vertical -> sharp forward-down point
        pose.weaponOffsetY = -10 * (1 - snap);
        pose.offhandAngle = -1.2 + 1.45 * snap;
        pose.offhandLift = 1.1;
        pose.swingIntensity = p >= 0.2 && p <= 0.65 ? Math.sin(((p - 0.2) / 0.45) * Math.PI) * 0.85 : 0;
        pose.windBoost = 2.05;
        pose.handProp = 'thunder_sparks';
        return pose;
      }

      // 3. 火球 (fireball): Sword tucked back, open-palm arcane fire thrust forward
      case 'fireball': {
        pose.styleTag = 'fireball_palm';
        const cast = p < 0.22 ? easeInOutQuad(p / 0.22) : Math.max(0.25, 1 - (p - 0.22) * 0.7);
        const thrust = p < 0.2 ? 0 : easeOutCubic(Math.min(1, (p - 0.2) / 0.32));
        pose.squatY = 7;
        pose.torsoLean = -0.12 + 0.34 * thrust;
        pose.lungeX = -6 + 16 * thrust;
        pose.weaponAngle = 1.22; // Tucked cleanly behind hip above ground
        pose.weaponOffsetX = -10;
        pose.weaponOffsetY = 1;
        pose.offhandAngle = -0.12 - 0.08 * cast; // Straight forward palm thrust
        pose.offhandLift = 1.35;
        pose.frontFootX = 30;
        pose.backFootX = -32;
        pose.windBoost = 1.65;
        pose.handProp = 'flame_orb';
        return pose;
      }

      // 4. 水流冲击 (water_surge): Low flowing martial under-to-upper crescent wave sweep
      case 'water_surge': {
        pose.styleTag = 'water_wave';
        const sweep = easeInOutQuad(Math.min(1, p / 0.65));
        pose.squatY = 13 - 5 * Math.sin(p * Math.PI);
        pose.torsoLean = 0.22 - 0.16 * sweep;
        pose.lungeX = 14 * Math.sin(p * Math.PI);
        // Sweeps smoothly from low (+1.1) upward to high (-0.82)
        pose.weaponAngle = 1.12 - 1.94 * sweep;
        pose.offhandAngle = 0.45 - 1.05 * sweep;
        pose.offhandLift = 0.95;
        pose.frontFootX = 28;
        pose.backFootX = -30;
        pose.swingIntensity = p < 0.72 ? Math.sin((p / 0.72) * Math.PI) * 0.85 : 0;
        pose.swingArcStart = -0.35;
        pose.swingArcEnd = 0.85;
        pose.windBoost = 1.8;
        pose.handProp = 'water_ribbon';
        return pose;
      }

      // 5. 疾风刃 (gale_blade): Agile reverse upward wind-flick + airy recoil hop
      case 'gale_blade': {
        pose.styleTag = 'gale_flick';
        const flick = easeOutCubic(Math.min(1, p / 0.45));
        const hop = p > 0.35 ? Math.sin(Math.min(1, (p - 0.35) / 0.55) * Math.PI) : 0;
        pose.squatY = -14 * hop + 4 * (1 - hop);
        pose.torsoLean = 0.18 - 0.42 * flick; // Snaps backward gracefully with wind
        pose.lungeX = 10 * Math.sin(Math.min(1, p / 0.45) * Math.PI) - 10 * hop;
        pose.weaponAngle = 1.25 - 2.45 * flick; // Reverse whip upward
        pose.offhandAngle = -0.85;
        pose.offhandLift = 0.75;
        pose.frontFootX = 18 - 6 * hop;
        pose.backFootX = -30 - 8 * hop;
        pose.swingIntensity = p < 0.58 ? Math.sin((p / 0.58) * Math.PI) * 0.9 : 0;
        pose.windBoost = 2.35;
        pose.handProp = 'wind_rings';
        return pose;
      }

      // 6. 岩刺 (earth_spike): Heavy front-boot stomp + vertical pommel/blade ground-plunge
      case 'earth_spike': {
        pose.styleTag = 'earth_stomp';
        const lift = p < 0.26 ? easeOutCubic(p / 0.26) : 0;
        const stomp = p >= 0.26 ? easeOutCubic(Math.min(1, (p - 0.26) / 0.3)) : 0;
        pose.squatY = -6 * lift + 17 * stomp;
        pose.torsoLean = -0.14 * lift + 0.28 * stomp;
        pose.lungeX = 6 * stomp;
        pose.weaponAngle = -0.75 * lift + (2.32 * stomp + (1 - stomp) * -0.4); // Drives point vertically into deck!
        pose.weaponOffsetY = -8 * lift + 10 * stomp;
        pose.offhandAngle = 0.85 * stomp - 0.5 * lift;
        pose.frontFootX = 28;
        pose.backFootX = -28;
        pose.windBoost = 1.55;
        pose.handProp = 'earth_shock';
        return pose;
      }

      // 7. 翻滚 (roll): True low tactical forward somersault tuck
      case 'roll': {
        pose.styleTag = 'roll_tuck';
        const arc = Math.sin(p * Math.PI);
        pose.isVaulting = true;
        pose.squatY = 25 * arc;
        pose.torsoLean = 0.35 * arc;
        pose.bodyRollAngle = easeInOutQuad(p) * Math.PI * 2;
        pose.lungeX = 14 * arc;
        pose.weaponAngle = -1.2;
        pose.frontFootX = 14;
        pose.backFootX = -16;
        pose.windBoost = 2.4;
        return pose;
      }

      // 8. 疾步突进 (dash_step): Razor-low blade-runner sprint dash, sword trailed parallel behind
      case 'dash_step': {
        pose.styleTag = 'dash_sprint';
        const burst = Math.sin(Math.min(1, p * 1.15) * Math.PI);
        pose.torsoLean = 0.54 * (0.4 + 0.6 * burst);
        pose.squatY = 14;
        pose.lungeX = 18 * burst;
        pose.frontFootX = 36;
        pose.backFootX = -42;
        pose.weaponAngle = 2.12; // Swept straight back parallel to stone deck
        pose.weaponOffsetX = -12;
        pose.offhandAngle = 0.65;
        pose.windBoost = 2.65;
        return pose;
      }

      // 9. 剑盾格挡 (shield_guard): Fortress hexagonal runic frost-shield braced upright
      case 'shield_guard': {
        pose.styleTag = 'shield_fortress';
        pose.isParry = true;
        pose.isShieldWall = true;
        pose.torsoLean = -0.14;
        pose.squatY = 8;
        pose.lungeX = -4;
        pose.weaponAngle = -0.82; // Held upright safely behind shield
        pose.weaponOffsetX = -6;
        pose.offhandAngle = -0.05;
        pose.offhandLift = 1.05;
        pose.frontFootX = 24;
        pose.backFootX = -32;
        pose.windBoost = 1.15;
        return pose;
      }

      // 10. 弹反架势 (parry_stance): Razor-poised Sekiro diagonal blade deflect stance
      case 'parry_stance': {
        pose.styleTag = 'parry_deflect';
        const snap = Math.sin(Math.min(1, p * 1.6) * Math.PI);
        pose.isParry = true;
        pose.torsoLean = -0.04 + 0.1 * snap;
        pose.squatY = 5;
        pose.lungeX = 6 * snap;
        // Diagonal crisp cross-chest parry angle with golden glint
        pose.weaponAngle = -0.34 - 0.18 * snap;
        pose.weaponOffsetX = 9;
        pose.weaponOffsetY = -5;
        pose.offhandAngle = -0.45;
        pose.offhandLift = 0.85;
        pose.frontFootX = 22;
        pose.backFootX = -26;
        pose.windBoost = 1.35;
        pose.handProp = 'parry_glint';
        return pose;
      }

      // 11a. 魔剑重斩蓄力 (arcane_greatslash_charge): Deep two-handed back-slung charge
      case 'arcane_greatslash_charge': {
        pose.styleTag = 'greatslash_charge';
        pose.isCharging = true;
        pose.squatY = 14;
        pose.torsoLean = -0.28;
        pose.lungeX = -10 + Math.sin(time * 44) * 1.4;
        pose.weaponAngle = -2.18 + Math.sin(time * 26) * 0.04;
        pose.weaponOffsetX = -10;
        pose.weaponOffsetY = -6;
        pose.weaponScale = 1.24;
        pose.offhandAngle = -1.6;
        pose.frontFootX = 26;
        pose.backFootX = -36;
        pose.windBoost = 2.25;
        return pose;
      }

      // 11b. 魔剑重斩释放 (arcane_greatslash): Colossal 220° overhead two-handed greatslash cleave
      case 'arcane_greatslash': {
        pose.styleTag = 'greatslash_cleave';
        pose.weaponScale = 1.36;
        if (p < 0.18) {
          const w = easeInOutQuad(p / 0.18);
          pose.torsoLean = -0.32 * w;
          pose.squatY = 12 * w;
          pose.lungeX = -12 * w;
          pose.weaponAngle = -2.25;
          pose.weaponOffsetY = -10 * w;
        } else {
          const sw = easeOutCubic(Math.min(1, (p - 0.18) / 0.42));
          pose.torsoLean = -0.32 + 0.78 * sw;
          pose.squatY = 14 * sw;
          pose.lungeX = -12 + 40 * sw;
          pose.frontFootX = 32 + 10 * sw;
          pose.backFootX = -34 - 8 * sw;
          pose.weaponAngle = -2.25 + 3.85 * sw; // Huge monumental cleave!
          pose.weaponOffsetX = 6 * sw;
          pose.swingIntensity = p < 0.72 ? Math.sin(((p - 0.18) / 0.54) * Math.PI) * 1.25 : 0;
          pose.swingArcStart = -2.1;
          pose.swingArcEnd = -0.3;
          pose.windBoost = 2.6;
        }
        return pose;
      }

      // 12. 雷火交织 (stormfire_weave): Slight arcane levitation, twin gold-thunder + fire weave
      case 'stormfire_weave': {
        pose.styleTag = 'stormfire_weave';
        const lift = Math.sin(p * Math.PI);
        pose.squatY = -10 * lift;
        pose.torsoLean = -0.14 + 0.22 * easeOutCubic(p);
        pose.headTilt = -0.1;
        pose.weaponAngle = -1.25 + 0.35 * lift;
        pose.weaponOffsetY = -8;
        pose.offhandAngle = -0.15;
        pose.offhandLift = 1.4;
        pose.frontFootX = 16;
        pose.backFootX = -20;
        pose.windBoost = 2.2;
        pose.handProp = 'stormfire_dual';
        return pose;
      }

      // 13a. 霸体裂地斩蓄力 (poise_earthshatter_charge): Immovable mountain super-armor overhead brace
      case 'poise_earthshatter_charge': {
        pose.styleTag = 'earthshatter_charge';
        pose.isCharging = true;
        pose.squatY = 18;
        pose.torsoLean = -0.08;
        pose.lungeX = Math.sin(time * 38) * 1.2;
        pose.weaponAngle = -1.62; // Braced directly overhead like an executioner pillar
        pose.weaponOffsetY = -14;
        pose.weaponScale = 1.22;
        pose.frontFootX = 32;
        pose.backFootX = -34;
        pose.windBoost = 1.9;
        pose.handProp = 'earth_shock';
        return pose;
      }

      // 13b. 霸体裂地斩释放 (poise_earthshatter): Airborne meteor leap into crushing downward slam
      case 'poise_earthshatter': {
        pose.styleTag = 'earthshatter_slam';
        pose.weaponScale = 1.28;
        const jumpArc = p < 0.45 ? Math.sin((p / 0.45) * Math.PI) : 0;
        const slam = p >= 0.38 ? easeOutCubic(Math.min(1, (p - 0.38) / 0.28)) : 0;
        pose.squatY = -30 * jumpArc + 20 * slam;
        pose.torsoLean = -0.16 * jumpArc + 0.48 * slam;
        pose.lungeX = 16 * jumpArc + 28 * slam;
        pose.weaponAngle = -1.75 + 3.8 * slam; // Overhead meteor crash into ground!
        pose.frontFootX = 30;
        pose.backFootX = -32;
        pose.swingIntensity = p >= 0.32 && p < 0.72 ? Math.sin(((p - 0.32) / 0.4) * Math.PI) * 1.2 : 0;
        pose.windBoost = 2.55;
        pose.handProp = 'earth_shock';
        return pose;
      }

      // 14. 瞬步魔闪 (blink_gale_flash): Instant flash-flick + acrobatic back-vault
      case 'blink_gale_flash': {
        pose.styleTag = 'blink_gale_backvault';
        const arc = Math.sin(p * Math.PI);
        const snap = easeOutCubic(Math.min(1, p / 0.45));
        pose.squatY = -18 * arc;
        pose.torsoLean = -0.36 * arc;
        pose.lungeX = -18 * arc;
        pose.weaponAngle = -1.55 + 0.9 * snap;
        pose.offhandAngle = -0.35;
        pose.offhandLift = 1.1;
        pose.frontFootX = 14;
        pose.backFootX = -32;
        pose.swingIntensity = p < 0.5 ? Math.sin((p / 0.5) * Math.PI) * 0.8 : 0;
        pose.windBoost = 2.6;
        pose.handProp = 'wind_rings';
        return pose;
      }

      // 15. 追星突刺 (starfall_thrust): Full-extension horizontal comet lance lunge!
      case 'starfall_thrust': {
        pose.styleTag = 'starfall_lance';
        const thrust =
          p < 0.2
            ? -(p / 0.2) * 0.45
            : easeOutCubic(Math.min(1, (p - 0.2) / 0.34)) *
              (p > 0.68 ? 1 - (p - 0.68) / 0.32 : 1);
        pose.isSpearThrust = true;
        pose.spearThrustAmt = thrust;
        pose.lungeX = thrust * 36;
        pose.torsoLean = 0.42 * Math.max(0, thrust);
        pose.squatY = 12 * Math.max(0, thrust);
        // Blade drawn at 45° up-right in local space -> +0.785 rad points dead horizontal forward!
        pose.weaponAngle = 0.785;
        pose.weaponOffsetX = thrust * 14;
        pose.weaponScale = 1.18;
        pose.frontFootX = 26 + 16 * Math.max(0, thrust);
        pose.backFootX = -30 - 12 * Math.max(0, thrust);
        pose.swingIntensity = Math.max(0, thrust) * 0.75;
        pose.windBoost = 2.55;
        pose.handProp = 'starfall_cone';
        return pose;
      }

      // 16. 魔导速咏 (arcane_quickcast): Crisp upright conductor snap weaving golden acceleration sigil
      case 'arcane_quickcast': {
        pose.styleTag = 'quickcast_sigil';
        const snap = Math.sin(Math.min(1, p * 1.5) * Math.PI);
        pose.squatY = -3 * snap;
        pose.torsoLean = -0.1;
        pose.weaponAngle = -0.78; // Floated upright at side
        pose.weaponOffsetX = -6;
        pose.weaponOffsetY = -8;
        pose.offhandAngle = -0.55 - 0.35 * snap;
        pose.offhandLift = 1.45;
        pose.frontFootX = 18;
        pose.backFootX = -22;
        pose.windBoost = 1.75;
        pose.handProp = 'quickcast_star';
        return pose;
      }

      // 17. 凛霜法阵 (frost_sigil): Graceful low lunge pressing palm downward to inscribe frost circle
      case 'frost_sigil': {
        pose.styleTag = 'frost_sigil_inscribe';
        const press = easeOutCubic(Math.min(1, p / 0.5));
        pose.squatY = 17 * press;
        pose.torsoLean = 0.34 * press;
        pose.headTilt = 0.2 * press;
        pose.weaponAngle = 1.85; // Balanced cleanly backward
        pose.weaponOffsetX = -8;
        pose.offhandAngle = 1.15; // Palm pressed straight down toward stone deck
        pose.offhandLift = -0.5;
        pose.frontFootX = 28;
        pose.backFootX = -32;
        pose.windBoost = 1.5;
        pose.handProp = 'frost_rune';
        return pose;
      }

      // 18. 炽炎地雷 (ember_mine): Rapid hunter crouch planting molten ember core onto tile
      case 'ember_mine': {
        pose.styleTag = 'ember_mine_plant';
        const plant = Math.sin(Math.min(1, p * 1.35) * Math.PI);
        pose.squatY = 21 * (0.35 + 0.65 * plant);
        pose.torsoLean = 0.44 * (0.35 + 0.65 * plant);
        pose.lungeX = 8 * plant;
        pose.weaponAngle = -1.92; // Reverse grip behind shoulder while crouching low
        pose.weaponOffsetX = -6;
        pose.offhandAngle = 1.05;
        pose.frontFootX = 24;
        pose.backFootX = -30;
        pose.windBoost = 1.6;
        pose.handProp = 'ember_crystal';
        return pose;
      }

      // 19. 引力剑气 (gravity_wave): Extended reach followed by violent backward gravity-yank!
      case 'gravity_wave': {
        pose.styleTag = 'gravity_yank';
        if (p < 0.32) {
          const reach = easeOutCubic(p / 0.32);
          pose.lungeX = 18 * reach;
          pose.torsoLean = 0.28 * reach;
          pose.weaponAngle = 0.65 * reach;
          pose.offhandAngle = -0.05;
        } else {
          const yank = easeOutCubic(Math.min(1, (p - 0.32) / 0.42));
          pose.lungeX = 18 - 30 * yank;
          pose.torsoLean = 0.28 - 0.64 * yank; // Violent backward tug!
          pose.squatY = 10 * yank;
          pose.weaponAngle = 0.65 - 2.45 * yank;
          pose.offhandAngle = -0.05 - 1.2 * yank;
          pose.frontFootX = 32;
          pose.backFootX = -30;
          pose.swingIntensity = p < 0.78 ? Math.sin(((p - 0.32) / 0.46) * Math.PI) * 0.95 : 0;
        }
        pose.windBoost = 2.0;
        pose.handProp = 'gravity_tether';
        return pose;
      }

      // 20. 致命处决 (fatal_riposte): Iconic Souls-like dash-in -> deep impale -> violent upward rip!
      case 'fatal_riposte': {
        pose.styleTag = 'fatal_riposte_impale';
        pose.weaponScale = 1.3;
        if (p < 0.18) {
          const coil = easeInOutQuad(p / 0.18);
          pose.squatY = 14 * coil;
          pose.torsoLean = 0.22 * coil;
          pose.lungeX = -10 * coil;
          pose.weaponAngle = 0.785;
          pose.weaponOffsetX = -12 * coil;
        } else if (p < 0.56) {
          const impale = easeOutCubic(Math.min(1, (p - 0.18) / 0.18));
          pose.squatY = 10;
          pose.torsoLean = 0.38 * impale;
          pose.lungeX = -10 + 46 * impale;
          pose.weaponAngle = 0.785; // Dead horizontal chest impale!
          pose.weaponOffsetX = 16 * impale;
          pose.frontFootX = 36;
          pose.backFootX = -36;
          pose.swingIntensity = 0.95;
          pose.handProp = 'riposte_flash';
        } else {
          const rip = easeOutCubic(Math.min(1, (p - 0.56) / 0.38));
          pose.squatY = 10 - 12 * rip;
          pose.torsoLean = 0.38 - 0.62 * rip;
          pose.lungeX = 36 - 22 * rip;
          pose.weaponAngle = 0.785 - 2.05 * rip; // Violent upward rip-out!
          pose.swingIntensity = (1 - rip) * 1.15;
          pose.handProp = 'riposte_flash';
        }
        pose.windBoost = 2.7;
        return pose;
      }

      // 21. 暗影翻越 (shadow_vault): High acrobatic phantom flip over the enemy's head
      case 'shadow_vault': {
        pose.styleTag = 'shadow_vault_flip';
        const arc = Math.sin(p * Math.PI);
        pose.isVaulting = true;
        pose.squatY = -48 * arc;
        pose.torsoLean = 0.3 * arc;
        pose.bodyRollAngle = easeInOutQuad(p) * Math.PI * 2;
        pose.lungeX = 16 * arc;
        pose.weaponAngle = -1.45;
        pose.frontFootX = 12;
        pose.backFootX = -16;
        pose.windBoost = 2.9;
        return pose;
      }

      // 22. 岩壁反震 (stonewall_counter): Immovable monolith shield wall + seismic counter bash
      case 'stonewall_counter': {
        pose.styleTag = 'stonewall_monolith';
        const bash = p > 0.35 ? Math.sin(Math.min(1, (p - 0.35) / 0.45) * Math.PI) : 0;
        pose.isParry = true;
        pose.isShieldWall = true;
        pose.squatY = 15;
        pose.torsoLean = -0.1 + 0.3 * bash;
        pose.lungeX = 14 * bash;
        pose.weaponAngle = -1.08 + 0.45 * bash;
        pose.offhandAngle = -0.05;
        pose.offhandLift = 1.2;
        pose.frontFootX = 28;
        pose.backFootX = -36;
        pose.windBoost = 1.7;
        pose.handProp = 'stonewall';
        return pose;
      }

      // 23. 步进 (sidestep): Light rhythmic duelist fencing footwork glide
      case 'sidestep': {
        pose.styleTag = 'sidestep_glide';
        const step = Math.sin(p * Math.PI);
        pose.squatY = 5 * step;
        pose.torsoLean = 0.16 * step;
        pose.lungeX = 10 * step;
        pose.frontFootX = 26 + 8 * step;
        pose.backFootX = -26 - 6 * step;
        pose.weaponAngle = -0.22 + 0.15 * step;
        pose.windBoost = 1.55;
        return pose;
      }

      // 24. 原素瓶 (flask): Classic Souls-like Estus Flask raise & drink
      case 'flask': {
        pose.styleTag = 'flask_drink';
        const drink = Math.sin(Math.min(1, p * 1.15) * Math.PI);
        pose.isFlaskDrink = true;
        pose.squatY = 2;
        pose.torsoLean = -0.15 * drink;
        pose.headTilt = -0.26 * drink;
        pose.weaponAngle = 1.48; // Sword lowered calmly at side
        pose.weaponOffsetX = -6;
        pose.weaponOffsetY = 6;
        pose.offhandAngle = -1.45 * drink - 0.2 * (1 - drink); // Lifts Estus flask right to visor!
        pose.offhandLift = 1.25 * drink;
        pose.frontFootX = 18;
        pose.backFootX = -22;
        pose.windBoost = 1.05;
        pose.handProp = 'flask';
        return pose;
      }

      // 25. 地裂重盾 (earthshatter_shield): Braced earth-shield ram + seismic shockwave
      case 'earthshatter_shield': {
        pose.styleTag = 'earthshatter_shield_bash';
        const ram = easeOutCubic(Math.min(1, p / 0.55));
        pose.isShieldWall = true;
        pose.squatY = 16;
        pose.torsoLean = 0.28 * ram;
        pose.lungeX = 16 * ram;
        pose.weaponAngle = -0.6 + 1.5 * ram;
        pose.offhandAngle = -0.05;
        pose.offhandLift = 1.25;
        pose.frontFootX = 32;
        pose.backFootX = -34;
        pose.windBoost = 1.75;
        pose.handProp = 'earth_shock';
        return pose;
      }

      // 26. 寒潮涌动 (cold_surge): Sweeping double-palm frost tide push
      case 'cold_surge': {
        pose.styleTag = 'cold_surge_push';
        const surge = easeOutCubic(Math.min(1, p / 0.5));
        pose.squatY = 10;
        pose.torsoLean = -0.14 + 0.44 * surge;
        pose.lungeX = -6 + 22 * surge;
        pose.weaponAngle = 1.45;
        pose.weaponOffsetX = -10;
        pose.offhandAngle = -0.25 + 0.1 * surge;
        pose.offhandLift = 1.4;
        pose.frontFootX = 30;
        pose.backFootX = -32;
        pose.windBoost = 2.15;
        pose.handProp = 'water_ribbon';
        return pose;
      }

      // 27. 余烬追斩 (ember_followup): Low fierce upward fiery rending cut
      case 'ember_followup': {
        pose.styleTag = 'ember_followup_rend';
        const rend = easeOutCubic(Math.min(1, p / 0.45));
        pose.squatY = 14 - 8 * rend;
        pose.torsoLean = 0.36 - 0.18 * rend;
        pose.lungeX = 28 * rend;
        pose.weaponAngle = 1.65 - 3.1 * rend;
        pose.weaponScale = 1.15;
        pose.swingIntensity = p < 0.65 ? Math.sin((p / 0.65) * Math.PI) * 1.1 : 0;
        pose.frontFootX = 34;
        pose.backFootX = -30;
        pose.windBoost = 2.3;
        pose.handProp = 'flame_orb';
        return pose;
      }

      // 28a. 元素共鸣蓄力 (elemental_resonance_charge): Levitating cross-arm harmonic channel
      case 'elemental_resonance_charge': {
        pose.styleTag = 'elemental_resonance_charge';
        pose.isCharging = true;
        pose.squatY = -12 + Math.sin(time * 8) * 3;
        pose.torsoLean = -0.12;
        pose.headTilt = -0.22;
        pose.weaponAngle = -0.785;
        pose.weaponOffsetY = -14;
        pose.offhandAngle = -1.2;
        pose.offhandLift = 1.45;
        pose.windBoost = 2.3;
        pose.handProp = 'stormfire_dual';
        return pose;
      }

      // 28b. 元素共鸣生效 (elemental_resonance): Radiant elemental ascension outburst
      case 'elemental_resonance': {
        pose.styleTag = 'elemental_resonance_ascend';
        const bloom = Math.sin(p * Math.PI);
        pose.squatY = -22 * bloom;
        pose.torsoLean = -0.22 * bloom;
        pose.headTilt = -0.3 * bloom;
        pose.weaponAngle = -1.55 + 0.8 * p;
        pose.weaponOffsetY = -16;
        pose.offhandAngle = -1.5;
        pose.offhandLift = 1.6;
        pose.windBoost = 2.85;
        pose.handProp = 'quickcast_star';
        return pose;
      }

      // 29a. 风暴剑舞第1拍 (storm_sword_dance_charge): Whirling cyclone first slash
      case 'storm_sword_dance_charge': {
        pose.styleTag = 'storm_dance_first';
        const spin = easeOutCubic(Math.min(1, p / 0.5));
        pose.squatY = 8;
        pose.torsoLean = 0.26 * spin;
        pose.lungeX = 22 * spin;
        pose.weaponAngle = -1.8 + 3.0 * spin;
        pose.swingIntensity = p < 0.7 ? Math.sin((p / 0.7) * Math.PI) * 1.05 : 0;
        pose.frontFootX = 30;
        pose.backFootX = -28;
        pose.windBoost = 2.5;
        pose.handProp = 'wind_rings';
        return pose;
      }

      // 29b. 风暴剑舞第2拍 (storm_sword_dance): Rising tempest twin-arc finisher
      case 'storm_sword_dance': {
        pose.styleTag = 'storm_dance_finale';
        const sw = easeOutCubic(Math.min(1, p / 0.48));
        pose.squatY = -12 * Math.sin(p * Math.PI) + 6;
        pose.torsoLean = -0.2 + 0.62 * sw;
        pose.lungeX = 32 * sw;
        pose.weaponScale = 1.24;
        pose.weaponAngle = 1.45 - 3.6 * sw;
        pose.swingIntensity = p < 0.72 ? Math.sin((p / 0.72) * Math.PI) * 1.22 : 0;
        pose.frontFootX = 34;
        pose.backFootX = -32;
        pose.windBoost = 2.75;
        pose.handProp = 'wind_rings';
        return pose;
      }

      // 30. 燕返剑闪 (swallow_return): Flashing swallow-tail reverse cut & poised retreat
      case 'swallow_return': {
        pose.styleTag = 'swallow_return_arc';
        const cut = easeOutCubic(Math.min(1, p / 0.42));
        const back = p > 0.42 ? easeOutCubic(Math.min(1, (p - 0.42) / 0.5)) : 0;
        pose.squatY = -10 * back + 6 * (1 - back);
        pose.torsoLean = 0.28 * cut - 0.52 * back;
        pose.lungeX = 20 * cut - 26 * back;
        pose.weaponAngle = -1.35 + 2.5 * cut - 1.9 * back;
        pose.swingIntensity = p < 0.62 ? Math.sin((p / 0.62) * Math.PI) * 0.95 : 0;
        pose.windBoost = 2.4;
        return pose;
      }

      // 31. 疾风连咏 (gale_cascade): Flowing wind-spiral spellcast with nimble step
      case 'gale_cascade': {
        pose.styleTag = 'gale_cascade_spiral';
        const flow = easeInOutQuad(Math.min(1, p / 0.6));
        pose.squatY = -6 * Math.sin(p * Math.PI);
        pose.torsoLean = 0.16 * flow;
        pose.lungeX = 14 * flow;
        pose.weaponAngle = -0.95 + 0.55 * flow;
        pose.offhandAngle = -0.35 - 0.45 * flow;
        pose.offhandLift = 1.3;
        pose.windBoost = 2.55;
        pose.handProp = 'wind_rings';
        return pose;
      }

      // 32. 岩盾反刺 (stone_riposte): Shield-guarded tight counter-thrust
      case 'stone_riposte': {
        pose.styleTag = 'stone_riposte_guard_thrust';
        const thrust = easeOutCubic(Math.min(1, p / 0.42));
        pose.isShieldWall = true;
        pose.isSpearThrust = true;
        pose.spearThrustAmt = thrust;
        pose.squatY = 12;
        pose.torsoLean = 0.24 * thrust;
        pose.lungeX = 26 * thrust;
        pose.weaponAngle = 0.785;
        pose.weaponOffsetX = 12 * thrust;
        pose.offhandLift = 1.1;
        pose.frontFootX = 32;
        pose.backFootX = -32;
        pose.windBoost = 1.9;
        pose.handProp = 'stonewall';
        return pose;
      }

      // 33. 流光踏步 (luminous_step): Sleek afterimage flash-step glide
      case 'luminous_step': {
        pose.styleTag = 'luminous_step_blink';
        const glide = Math.sin(p * Math.PI);
        pose.squatY = 10 * glide;
        pose.torsoLean = 0.46 * glide;
        pose.lungeX = 24 * glide;
        pose.weaponAngle = 1.95;
        pose.weaponOffsetX = -10;
        pose.frontFootX = 34;
        pose.backFootX = -38;
        pose.windBoost = 2.8;
        pose.handProp = 'quickcast_star';
        return pose;
      }

      // 34a. 魔剑双流第1拍 (dual_spellblade_charge): Heavy opening sword cleave
      case 'dual_spellblade_charge': {
        pose.styleTag = 'dual_spellblade_slash';
        const cut = easeOutCubic(Math.min(1, p / 0.48));
        pose.squatY = 10;
        pose.torsoLean = -0.18 + 0.56 * cut;
        pose.lungeX = 28 * cut;
        pose.weaponScale = 1.18;
        pose.weaponAngle = -1.9 + 3.2 * cut;
        pose.swingIntensity = p < 0.68 ? Math.sin((p / 0.68) * Math.PI) * 1.12 : 0;
        pose.frontFootX = 32;
        pose.backFootX = -30;
        pose.windBoost = 2.35;
        return pose;
      }

      // 34b. 魔剑双流第2拍 (dual_spellblade): Follow-up arcane blade-beam release
      case 'dual_spellblade': {
        pose.styleTag = 'dual_spellblade_wave';
        const beam = easeOutCubic(Math.min(1, p / 0.45));
        pose.squatY = 8;
        pose.torsoLean = 0.34 * beam;
        pose.lungeX = 18 * beam;
        pose.weaponAngle = 0.62;
        pose.weaponScale = 1.26;
        pose.offhandAngle = -0.15;
        pose.offhandLift = 1.45;
        pose.swingIntensity = p < 0.7 ? Math.sin((p / 0.7) * Math.PI) * 1.05 : 0;
        pose.windBoost = 2.55;
        pose.handProp = 'stormfire_dual';
        return pose;
      }

      // 35. 磐石壁垒阵 (bulwark_stone_sigil): Ground-slam summoning monolith barrier
      case 'bulwark_stone_sigil': {
        pose.styleTag = 'bulwark_stone_raise';
        const rise = easeOutCubic(Math.min(1, p / 0.55));
        pose.squatY = 18 - 10 * rise;
        pose.torsoLean = 0.2 - 0.32 * rise;
        pose.weaponAngle = 1.8 - 2.6 * rise;
        pose.offhandAngle = 0.9 - 1.8 * rise;
        pose.offhandLift = 1.35 * rise;
        pose.frontFootX = 28;
        pose.backFootX = -30;
        pose.windBoost = 1.7;
        pose.handProp = 'stonewall';
        return pose;
      }

      // 36. 天雷引阵 (sky_thunder_sigil): High conductor spire pointing to lightning seal
      case 'sky_thunder_sigil': {
        pose.styleTag = 'sky_thunder_call';
        const snap = easeOutCubic(Math.min(1, p / 0.48));
        pose.squatY = 4;
        pose.torsoLean = -0.18 + 0.24 * snap;
        pose.headTilt = -0.22;
        pose.weaponAngle = -0.95 + 0.6 * snap;
        pose.weaponOffsetY = -12;
        pose.offhandAngle = -0.75 + 0.85 * snap;
        pose.offhandLift = 1.4;
        pose.windBoost = 2.15;
        pose.handProp = 'thunder_sparks';
        return pose;
      }

      // 37. 聚风漩涡 (gale_vortex_sigil): Swirling spiral gesture drawing cyclone sigil
      case 'gale_vortex_sigil': {
        pose.styleTag = 'gale_vortex_draw';
        const swirl = easeInOutQuad(Math.min(1, p / 0.65));
        pose.squatY = 10;
        pose.torsoLean = 0.16;
        pose.weaponAngle = -1.2 + Math.sin(swirl * Math.PI * 2) * 0.9;
        pose.offhandAngle = -0.3 + Math.cos(swirl * Math.PI * 2) * 0.6;
        pose.offhandLift = 1.25;
        pose.windBoost = 2.5;
        pose.handProp = 'wind_rings';
        return pose;
      }

      // 38. 阵律共鸣 (sigil_resonance): Dramatic upright snap detonating all active sigils
      case 'sigil_resonance': {
        pose.styleTag = 'sigil_resonance_snap';
        const snap = p < 0.3 ? easeOutCubic(p / 0.3) : 1;
        pose.squatY = -8 * Math.sin(p * Math.PI);
        pose.torsoLean = -0.2 * snap;
        pose.headTilt = -0.18 * snap;
        pose.weaponAngle = -0.785;
        pose.weaponOffsetX = -6;
        pose.offhandAngle = -1.35 * snap;
        pose.offhandLift = 1.55;
        pose.windBoost = 2.65;
        pose.handProp = 'quickcast_star';
        return pose;
      }

      // 39. 碎甲突刺 (armor_breaker_thrust): Piercing armor-shattering drill thrust
      case 'armor_breaker_thrust': {
        pose.styleTag = 'armor_breaker_pierce';
        const drill = easeOutCubic(Math.min(1, p / 0.38));
        pose.isSpearThrust = true;
        pose.spearThrustAmt = drill * 1.15;
        pose.squatY = 15 * drill;
        pose.torsoLean = 0.48 * drill;
        pose.lungeX = 38 * drill;
        pose.weaponAngle = 0.785;
        pose.weaponOffsetX = 16 * drill;
        pose.weaponScale = 1.22;
        pose.frontFootX = 38;
        pose.backFootX = -38;
        pose.swingIntensity = drill * 0.9;
        pose.windBoost = 2.4;
        pose.handProp = 'riposte_flash';
        return pose;
      }

      // 40. 铁壁重压 (ironwall_crush): Fortress brace erupting into heavy shield shockwave
      case 'ironwall_crush': {
        pose.styleTag = 'ironwall_crush_ram';
        const slam = p > 0.45 ? easeOutCubic(Math.min(1, (p - 0.45) / 0.38)) : 0;
        pose.isShieldWall = true;
        pose.squatY = 14 + 6 * slam;
        pose.torsoLean = -0.15 + 0.48 * slam;
        pose.lungeX = -4 + 26 * slam;
        pose.weaponAngle = -0.95 + 1.15 * slam;
        pose.offhandLift = 1.3;
        pose.frontFootX = 32;
        pose.backFootX = -34;
        pose.windBoost = 1.85;
        pose.handProp = 'stonewall';
        return pose;
      }

      // 41. 蓄势待发 (poised_ready): Centered deep breathing warrior focus stance
      case 'poised_ready': {
        pose.styleTag = 'poised_ready_exhale';
        const focus = Math.sin(p * Math.PI);
        pose.squatY = 12 * focus;
        pose.torsoLean = -0.06;
        pose.headTilt = 0.1 * focus;
        pose.weaponAngle = -0.52;
        pose.weaponOffsetX = 4;
        pose.offhandAngle = -0.4;
        pose.offhandLift = 0.9;
        pose.frontFootX = 24;
        pose.backFootX = -26;
        pose.windBoost = 1.65;
        pose.handProp = 'parry_glint';
        return pose;
      }

      // 42. 绝境弹反 (desperate_parry): Razor-low blood-oath deflect into instant counter-rip
      case 'desperate_parry': {
        pose.styleTag = 'desperate_parry_counter';
        const rip = p > 0.4 ? easeOutCubic(Math.min(1, (p - 0.4) / 0.35)) : 0;
        pose.isParry = true;
        pose.squatY = 11;
        pose.torsoLean = -0.08 + 0.42 * rip;
        pose.lungeX = 6 + 22 * rip;
        pose.weaponAngle = -0.45 + 2.2 * rip;
        pose.weaponScale = 1.18;
        pose.swingIntensity = rip > 0 ? Math.sin(rip * Math.PI) * 1.15 : 0;
        pose.frontFootX = 28;
        pose.backFootX = -30;
        pose.windBoost = 2.25;
        pose.handProp = 'riposte_flash';
        return pose;
      }

      // 43. 雪人铁盔 (snowman_helmet): Comedic yet stalwart helmet-braced hunkered guard
      case 'snowman_helmet': {
        pose.styleTag = 'snowman_helmet_brace';
        pose.isParry = true;
        pose.isShieldWall = true;
        pose.squatY = 18;
        pose.torsoLean = -0.18;
        pose.headTilt = 0.22;
        pose.lungeX = -6;
        pose.weaponAngle = -1.15;
        pose.weaponOffsetX = -8;
        pose.offhandAngle = -0.65;
        pose.offhandLift = 1.15;
        pose.frontFootX = 24;
        pose.backFootX = -28;
        pose.windBoost = 1.2;
        pose.handProp = 'frost_rune';
        return pose;
      }

      // 44. 深渊断界 (abyssal_sever): Ominous cross-rend invoking abyssal silence rift
      case 'abyssal_sever': {
        pose.styleTag = 'abyssal_sever_rend';
        const bloom = Math.sin(p * Math.PI);
        pose.squatY = -14 * bloom;
        pose.torsoLean = -0.24 * bloom;
        pose.headTilt = -0.25 * bloom;
        pose.weaponAngle = -1.65 + 2.4 * easeOutCubic(p);
        pose.weaponScale = 1.22;
        pose.offhandAngle = -1.25;
        pose.offhandLift = 1.55;
        pose.swingIntensity = p < 0.7 ? Math.sin((p / 0.7) * Math.PI) * 1.1 : 0;
        pose.windBoost = 2.7;
        pose.handProp = 'gravity_tether';
        return pose;
      }

      // 45. 锻合魔刃 (forged_spellblade): Dual-weave ghost-forged sword + arcane burst slash
      case 'forged_spellblade': {
        pose.styleTag = 'forged_spellblade_strike';
        const sw = easeOutCubic(Math.min(1, p / 0.45));
        pose.squatY = 9;
        pose.torsoLean = -0.22 + 0.66 * sw;
        pose.lungeX = 30 * sw;
        pose.weaponAngle = -1.95 + 3.45 * sw;
        pose.weaponScale = 1.24;
        pose.offhandAngle = -0.18;
        pose.offhandLift = 1.4;
        pose.swingIntensity = p < 0.7 ? Math.sin((p / 0.7) * Math.PI) * 1.18 : 0;
        pose.frontFootX = 34;
        pose.backFootX = -32;
        pose.windBoost = 2.6;
        pose.handProp = 'stormfire_dual';
        return pose;
      }

      // 46. 乌鸦风暴 (crow_storm): Sweeping cloak-flare summoning circling black-feather cyclone
      case 'crow_storm': {
        pose.styleTag = 'crow_storm_invoke';
        const swirl = Math.sin(p * Math.PI);
        pose.squatY = -12 * swirl;
        pose.torsoLean = -0.18 * swirl;
        pose.weaponAngle = -1.35 + Math.sin(p * Math.PI * 2) * 0.75;
        pose.offhandAngle = -1.1;
        pose.offhandLift = 1.5;
        pose.windBoost = 3.0;
        pose.handProp = 'wind_rings';
        return pose;
      }

      // 47a. 青雷裂空斩蓄力 (azure_thunder_cleave_charge): Sky-drawn azure lightning blade stance
      case 'azure_thunder_cleave_charge': {
        pose.styleTag = 'azure_thunder_charge';
        pose.isCharging = true;
        pose.squatY = 14;
        pose.torsoLean = -0.3;
        pose.headTilt = -0.2;
        pose.lungeX = -10 + Math.sin(time * 46) * 1.3;
        pose.weaponAngle = -2.05;
        pose.weaponOffsetX = -8;
        pose.weaponOffsetY = -10;
        pose.weaponScale = 1.28;
        pose.offhandAngle = -1.4;
        pose.offhandLift = 1.4;
        pose.frontFootX = 28;
        pose.backFootX = -36;
        pose.windBoost = 2.4;
        pose.handProp = 'thunder_sparks';
        return pose;
      }

      // 47b. 青雷裂空斩释放 (azure_thunder_cleave): Full-horizon azure lightning sky-splitting cleave
      case 'azure_thunder_cleave': {
        pose.styleTag = 'azure_thunder_cleave';
        const sw = easeOutCubic(Math.min(1, p / 0.4));
        pose.squatY = 12 * sw;
        pose.torsoLean = -0.3 + 0.8 * sw;
        pose.lungeX = -8 + 42 * sw;
        pose.weaponAngle = -2.1 + 3.9 * sw;
        pose.weaponScale = 1.38;
        pose.swingIntensity = p < 0.75 ? Math.sin((p / 0.75) * Math.PI) * 1.3 : 0;
        pose.frontFootX = 36;
        pose.backFootX = -36;
        pose.windBoost = 2.85;
        pose.handProp = 'thunder_sparks';
        return pose;
      }

      // =======================================================================
      // BLOOD OATH NUN (血誓修女) — 34 BESPOKE CARD POSES + 5 CHARGE POSES
      // =======================================================================
      case 'iron_hammer_smite': {
        pose.styleTag = 'nun_hammer_smite';
        const sw = easeOutCubic(Math.min(1, p / 0.44));
        pose.squatY = 8 * sw;
        pose.torsoLean = -0.18 + 0.56 * sw;
        pose.lungeX = 22 * sw;
        pose.weaponAngle = -1.75 + 2.95 * sw;
        pose.weaponScale = 1.12;
        pose.swingIntensity = p < 0.72 ? Math.sin((p / 0.72) * Math.PI) * 1.0 : 0;
        pose.frontFootX = 30;
        pose.backFootX = -28;
        pose.windBoost = 1.9;
        return pose;
      }
      case 'blood_scourge': {
        pose.styleTag = 'nun_blood_scourge';
        const lash = easeOutCubic(Math.min(1, p / 0.42));
        pose.squatY = 6;
        pose.torsoLean = -0.24 + 0.64 * lash;
        pose.lungeX = 26 * lash;
        pose.weaponAngle = -2.1 + 3.4 * lash;
        pose.weaponScale = 1.18;
        pose.offhandLift = 1.2;
        pose.swingIntensity = p < 0.74 ? Math.sin((p / 0.74) * Math.PI) * 1.15 : 0;
        pose.windBoost = 2.3;
        pose.handProp = 'flame_orb';
        return pose;
      }
      case 'bloodforged_maul_charge': {
        pose.styleTag = 'nun_maul_charge';
        pose.isCharging = true;
        pose.squatY = 16;
        pose.torsoLean = -0.34;
        pose.lungeX = -10 + Math.sin(time * 42) * 1.4;
        pose.weaponAngle = -2.25;
        pose.weaponOffsetY = -12;
        pose.weaponScale = 1.28;
        pose.frontFootX = 28;
        pose.backFootX = -34;
        pose.windBoost = 2.2;
        pose.handProp = 'flame_orb';
        return pose;
      }
      case 'bloodforged_maul': {
        pose.styleTag = 'nun_maul_slam';
        const slam = easeOutCubic(Math.min(1, p / 0.4));
        pose.squatY = 18 * slam;
        pose.torsoLean = -0.32 + 0.84 * slam;
        pose.lungeX = -8 + 38 * slam;
        pose.weaponAngle = -2.25 + 3.95 * slam;
        pose.weaponScale = 1.35;
        pose.swingIntensity = p < 0.76 ? Math.sin((p / 0.76) * Math.PI) * 1.3 : 0;
        pose.frontFootX = 36;
        pose.backFootX = -36;
        pose.windBoost = 2.8;
        pose.handProp = 'earth_shock';
        return pose;
      }
      case 'chant_of_agony': {
        pose.styleTag = 'nun_chant_agony';
        const pray = Math.sin(p * Math.PI);
        pose.squatY = -6 * pray;
        pose.torsoLean = -0.14 * pray;
        pose.headTilt = -0.22 * pray;
        pose.weaponAngle = -0.95;
        pose.offhandAngle = -1.1;
        pose.offhandLift = 1.35;
        pose.windBoost = 1.75;
        pose.handProp = 'flame_orb';
        return pose;
      }
      case 'raise_iron_cross': {
        pose.styleTag = 'nun_raise_cross';
        const plant = easeOutCubic(Math.min(1, p / 0.5));
        pose.squatY = 14 * plant;
        pose.torsoLean = 0.24 * plant;
        pose.weaponAngle = 0.65 * plant - 0.8;
        pose.offhandAngle = 0.5;
        pose.offhandLift = 1.1;
        pose.frontFootX = 28;
        pose.backFootX = -26;
        pose.windBoost = 1.8;
        pose.handProp = 'earth_shock';
        return pose;
      }
      case 'zealot_charge': {
        pose.styleTag = 'nun_zealot_charge';
        const rush = easeOutCubic(Math.min(1, p / 0.45));
        pose.squatY = 14;
        pose.torsoLean = 0.54 * rush;
        pose.lungeX = 36 * rush;
        pose.weaponAngle = -0.45 + 1.55 * rush;
        pose.swingIntensity = p < 0.7 ? Math.sin((p / 0.7) * Math.PI) * 1.1 : 0;
        pose.frontFootX = 38;
        pose.backFootX = -38;
        pose.windBoost = 2.7;
        return pose;
      }
      case 'martyr_brace': {
        pose.styleTag = 'nun_martyr_brace';
        pose.isShieldWall = true;
        pose.squatY = 12;
        pose.torsoLean = -0.1;
        pose.weaponAngle = -0.78;
        pose.offhandAngle = -0.45;
        pose.offhandLift = 1.15;
        pose.frontFootX = 26;
        pose.backFootX = -30;
        pose.windBoost = 1.4;
        pose.handProp = 'stonewall';
        return pose;
      }
      case 'bloodblade_parry': {
        pose.styleTag = 'nun_bloodblade_parry';
        pose.isParry = true;
        pose.squatY = 10;
        pose.torsoLean = 0.14;
        pose.weaponAngle = -0.35 + 1.1 * easeOutCubic(p);
        pose.offhandLift = 1.1;
        pose.frontFootX = 28;
        pose.backFootX = -28;
        pose.windBoost = 2.0;
        pose.handProp = 'parry_glint';
        return pose;
      }
      case 'bloodletting_penance': {
        pose.styleTag = 'nun_bloodletting';
        const sw = easeOutCubic(Math.min(1, p / 0.4));
        pose.squatY = 11 * sw;
        pose.torsoLean = -0.25 + 0.72 * sw;
        pose.lungeX = 30 * sw;
        pose.weaponAngle = -2.0 + 3.55 * sw;
        pose.weaponScale = 1.2;
        pose.swingIntensity = p < 0.72 ? Math.sin((p / 0.72) * Math.PI) * 1.2 : 0;
        pose.windBoost = 2.4;
        pose.handProp = 'riposte_flash';
        return pose;
      }
      case 'sanguine_prayer': {
        pose.styleTag = 'nun_sanguine_prayer';
        const rise = Math.sin(p * Math.PI);
        pose.squatY = -10 * rise;
        pose.torsoLean = -0.18 * rise;
        pose.headTilt = -0.25 * rise;
        pose.weaponAngle = -1.2;
        pose.offhandAngle = -1.35;
        pose.offhandLift = 1.5;
        pose.windBoost = 2.0;
        pose.handProp = 'quickcast_star';
        return pose;
      }
      case 'pain_transmutation': {
        pose.styleTag = 'nun_pain_transmute';
        pose.isShieldWall = true;
        pose.squatY = 8;
        pose.torsoLean = -0.16;
        pose.weaponAngle = -1.1;
        pose.offhandAngle = -0.9;
        pose.offhandLift = 1.4;
        pose.windBoost = 2.1;
        pose.handProp = 'stonewall';
        return pose;
      }
      case 'crimson_siphon': {
        pose.styleTag = 'nun_crimson_siphon';
        const pull = easeOutCubic(Math.min(1, p / 0.45));
        pose.squatY = 8;
        pose.torsoLean = 0.36 * pull;
        pose.lungeX = 24 * pull;
        pose.weaponAngle = 0.45 * pull - 0.6;
        pose.offhandLift = 1.3;
        pose.swingIntensity = p < 0.7 ? Math.sin((p / 0.7) * Math.PI) * 1.05 : 0;
        pose.windBoost = 2.2;
        pose.handProp = 'gravity_tether';
        return pose;
      }
      case 'ecstatic_flagellation': {
        pose.styleTag = 'nun_ecstatic_whip';
        const doubleArc = Math.sin(p * Math.PI * 2);
        pose.squatY = 9;
        pose.torsoLean = 0.28 + 0.22 * doubleArc;
        pose.lungeX = 24 + 10 * doubleArc;
        pose.weaponAngle = -1.6 + 2.8 * (p < 0.5 ? p * 2 : (p - 0.5) * 2);
        pose.weaponScale = 1.18;
        pose.swingIntensity = Math.abs(doubleArc) * 1.2;
        pose.windBoost = 2.6;
        pose.handProp = 'flame_orb';
        return pose;
      }
      case 'sacred_blood_reflux': {
        pose.styleTag = 'nun_blood_reflux';
        const pulse = Math.sin(p * Math.PI);
        pose.squatY = -8 * pulse;
        pose.torsoLean = -0.15 * pulse;
        pose.weaponAngle = -1.05;
        pose.offhandAngle = -1.2;
        pose.offhandLift = 1.45;
        pose.windBoost = 1.95;
        pose.handProp = 'water_ribbon';
        return pose;
      }
      case 'blood_communion_charge': {
        pose.styleTag = 'nun_communion_charge';
        pose.isCharging = true;
        pose.squatY = 18;
        pose.torsoLean = -0.36;
        pose.headTilt = -0.24;
        pose.lungeX = -12 + Math.sin(time * 48) * 1.5;
        pose.weaponAngle = -2.35;
        pose.weaponOffsetY = -14;
        pose.weaponScale = 1.32;
        pose.offhandLift = 1.5;
        pose.windBoost = 2.6;
        pose.handProp = 'flame_orb';
        return pose;
      }
      case 'blood_communion': {
        pose.styleTag = 'nun_communion_strike';
        const strike = easeOutCubic(Math.min(1, p / 0.38));
        pose.squatY = 16 * strike;
        pose.torsoLean = -0.34 + 0.9 * strike;
        pose.lungeX = -10 + 44 * strike;
        pose.weaponAngle = -2.35 + 4.15 * strike;
        pose.weaponScale = 1.42;
        pose.swingIntensity = p < 0.78 ? Math.sin((p / 0.78) * Math.PI) * 1.35 : 0;
        pose.frontFootX = 38;
        pose.backFootX = -38;
        pose.windBoost = 3.1;
        pose.handProp = 'stormfire_dual';
        return pose;
      }
      case 'eternal_penance': {
        pose.styleTag = 'nun_eternal_penance';
        const ascend = Math.sin(p * Math.PI);
        pose.squatY = -18 * ascend;
        pose.torsoLean = -0.26 * ascend;
        pose.headTilt = -0.3 * ascend;
        pose.weaponAngle = -1.75;
        pose.offhandAngle = -1.4;
        pose.offhandLift = 1.6;
        pose.windBoost = 3.0;
        pose.handProp = 'thunder_sparks';
        return pose;
      }
      case 'holy_nail_mold': {
        pose.styleTag = 'nun_nail_embryo';
        const thrust = easeOutCubic(Math.min(1, p / 0.4));
        pose.isSpearThrust = true;
        pose.spearThrustAmt = thrust;
        pose.squatY = 10;
        pose.torsoLean = 0.38 * thrust;
        pose.lungeX = 26 * thrust;
        pose.weaponAngle = 0.55;
        pose.swingIntensity = p < 0.68 ? Math.sin((p / 0.68) * Math.PI) * 1.0 : 0;
        pose.windBoost = 2.0;
        pose.handProp = 'riposte_flash';
        return pose;
      }
      case 'chalice_mold': {
        pose.styleTag = 'nun_chalice_embryo';
        const lift = Math.sin(p * Math.PI);
        pose.squatY = -6 * lift;
        pose.torsoLean = -0.14;
        pose.weaponAngle = -0.85;
        pose.offhandAngle = -1.25;
        pose.offhandLift = 1.45;
        pose.windBoost = 1.7;
        pose.handProp = 'flask';
        return pose;
      }
      case 'thorn_crown_mold': {
        pose.styleTag = 'nun_crown_embryo';
        pose.isShieldWall = true;
        pose.squatY = 13;
        pose.torsoLean = -0.14;
        pose.weaponAngle = -0.95;
        pose.offhandLift = 1.3;
        pose.windBoost = 1.75;
        pose.handProp = 'stonewall';
        return pose;
      }
      case 'reliquary_bell_mold': {
        pose.styleTag = 'nun_bell_embryo';
        const toll = Math.sin(p * Math.PI);
        pose.squatY = -4 * toll;
        pose.torsoLean = 0.22 * toll;
        pose.lungeX = 18 * toll;
        pose.weaponAngle = -1.45 + 1.8 * easeOutCubic(p);
        pose.offhandLift = 1.4;
        pose.windBoost = 2.4;
        pose.handProp = 'wind_rings';
        return pose;
      }
      case 'blood_honing': {
        pose.styleTag = 'nun_blood_honing';
        const whet = Math.sin(p * Math.PI * 4);
        pose.squatY = 10;
        pose.torsoLean = 0.16;
        pose.weaponAngle = -0.5 + whet * 0.25;
        pose.offhandLift = 1.1;
        pose.windBoost = 2.1;
        pose.handProp = 'ember_crystal';
        return pose;
      }
      case 'hasty_forging_prayer': {
        pose.styleTag = 'nun_hasty_prayer';
        pose.isShieldWall = true;
        pose.squatY = 7;
        pose.torsoLean = -0.12;
        pose.weaponAngle = -1.25;
        pose.offhandLift = 1.35;
        pose.windBoost = 1.85;
        pose.handProp = 'quickcast_star';
        return pose;
      }
      case 'premature_liberation': {
        pose.styleTag = 'nun_premature_lib';
        const burst = Math.sin(p * Math.PI);
        pose.squatY = -16 * burst;
        pose.torsoLean = -0.22 * burst;
        pose.weaponAngle = -1.9 + 1.5 * burst;
        pose.weaponScale = 1.25;
        pose.offhandLift = 1.6;
        pose.windBoost = 2.9;
        pose.handProp = 'thunder_sparks';
        return pose;
      }
      case 'bloodforged_codex': {
        pose.styleTag = 'nun_codex_invoke';
        const read = Math.sin(p * Math.PI);
        pose.squatY = -8 * read;
        pose.torsoLean = -0.1;
        pose.weaponAngle = -1.1;
        pose.offhandAngle = -0.8;
        pose.offhandLift = 1.45;
        pose.windBoost = 2.2;
        pose.handProp = 'frost_rune';
        return pose;
      }
      case 'bloodforged_sacred_relic': {
        pose.styleTag = 'nun_sacred_relic_unleash';
        const unleash = easeOutCubic(Math.min(1, p / 0.38));
        pose.squatY = 14 * unleash;
        pose.torsoLean = -0.3 + 0.86 * unleash;
        pose.lungeX = 44 * unleash;
        pose.weaponAngle = -2.2 + 4.1 * unleash;
        pose.weaponScale = 1.45;
        pose.swingIntensity = p < 0.8 ? Math.sin((p / 0.8) * Math.PI) * 1.4 : 0;
        pose.frontFootX = 38;
        pose.backFootX = -38;
        pose.windBoost = 3.2;
        pose.handProp = 'stormfire_dual';
        return pose;
      }
      case 'mercy_iron_cross': {
        pose.styleTag = 'nun_mercy_cross';
        const plant = easeOutCubic(Math.min(1, p / 0.48));
        pose.squatY = 12 * plant;
        pose.torsoLean = 0.2 * plant;
        pose.weaponAngle = -0.95 + 1.3 * plant;
        pose.offhandLift = 1.3;
        pose.windBoost = 1.8;
        pose.handProp = 'water_ribbon';
        return pose;
      }
      case 'judgment_cross': {
        pose.styleTag = 'nun_judgment_cross';
        const cast = easeOutCubic(Math.min(1, p / 0.45));
        pose.squatY = -6 * Math.sin(p * Math.PI);
        pose.torsoLean = 0.18 * cast;
        pose.weaponAngle = -1.6 + 1.4 * cast;
        pose.offhandLift = 1.5;
        pose.windBoost = 2.1;
        pose.handProp = 'thunder_sparks';
        return pose;
      }
      case 'cross_crucifixion': {
        pose.styleTag = 'nun_cross_crucifixion';
        const ram = easeOutCubic(Math.min(1, p / 0.42));
        pose.squatY = 12 * ram;
        pose.torsoLean = 0.52 * ram;
        pose.lungeX = 34 * ram;
        pose.weaponAngle = -1.5 + 2.8 * ram;
        pose.weaponScale = 1.24;
        pose.swingIntensity = p < 0.72 ? Math.sin((p / 0.72) * Math.PI) * 1.2 : 0;
        pose.windBoost = 2.5;
        pose.handProp = 'earth_shock';
        return pose;
      }
      case 'sanctuary_blink': {
        pose.styleTag = 'nun_sanctuary_blink';
        pose.isVaulting = true;
        pose.squatY = -28 * Math.sin(p * Math.PI);
        pose.torsoLean = 0.35;
        pose.bodyRollAngle = Math.sin(p * Math.PI) * 0.45;
        pose.weaponAngle = -1.3;
        pose.windBoost = 3.2;
        pose.handProp = 'wind_rings';
        return pose;
      }
      case 'martyrdom_proxy': {
        pose.styleTag = 'nun_martyrdom_proxy';
        const open = Math.sin(p * Math.PI);
        pose.squatY = -10 * open;
        pose.torsoLean = -0.22 * open;
        pose.weaponAngle = -1.55;
        pose.offhandAngle = -1.35;
        pose.offhandLift = 1.55;
        pose.windBoost = 2.3;
        pose.handProp = 'gravity_tether';
        return pose;
      }
      case 'divine_retribution': {
        pose.styleTag = 'nun_divine_retribution';
        const call = Math.sin(p * Math.PI);
        pose.squatY = -14 * call;
        pose.torsoLean = -0.2 * call;
        pose.headTilt = -0.26 * call;
        pose.weaponAngle = -1.85;
        pose.offhandAngle = -1.45;
        pose.offhandLift = 1.6;
        pose.windBoost = 2.9;
        pose.handProp = 'thunder_sparks';
        return pose;
      }
      case 'colossal_tombstone_charge': {
        pose.styleTag = 'nun_tombstone_charge';
        pose.isCharging = true;
        pose.squatY = 18;
        pose.torsoLean = -0.35;
        pose.lungeX = -10 + Math.sin(time * 40) * 1.4;
        pose.weaponAngle = -2.2;
        pose.weaponScale = 1.3;
        pose.offhandLift = 1.5;
        pose.windBoost = 2.5;
        pose.handProp = 'earth_shock';
        return pose;
      }
      case 'colossal_tombstone': {
        pose.styleTag = 'nun_tombstone_drop';
        const drop = easeOutCubic(Math.min(1, p / 0.42));
        pose.squatY = 20 * drop;
        pose.torsoLean = 0.6 * drop;
        pose.lungeX = 32 * drop;
        pose.weaponAngle = -2.1 + 3.6 * drop;
        pose.weaponScale = 1.38;
        pose.swingIntensity = p < 0.75 ? Math.sin((p / 0.75) * Math.PI) * 1.3 : 0;
        pose.windBoost = 2.9;
        pose.handProp = 'earth_shock';
        return pose;
      }
      case 'carry_cross_execution_charge': {
        pose.styleTag = 'nun_carry_cross_lift';
        pose.isCharging = true;
        pose.squatY = 16;
        pose.torsoLean = -0.28;
        pose.weaponAngle = -1.95;
        pose.weaponScale = 1.32;
        pose.offhandAngle = -1.2;
        pose.offhandLift = 1.45;
        pose.windBoost = 2.3;
        pose.handProp = 'stonewall';
        return pose;
      }
      case 'carry_cross_execution': {
        pose.styleTag = 'nun_carry_cross_smash';
        const smash = easeOutCubic(Math.min(1, p / 0.38));
        pose.squatY = 18 * smash;
        pose.torsoLean = -0.28 + 0.88 * smash;
        pose.lungeX = 40 * smash;
        pose.weaponAngle = -2.15 + 4.0 * smash;
        pose.weaponScale = 1.44;
        pose.swingIntensity = p < 0.78 ? Math.sin((p / 0.78) * Math.PI) * 1.35 : 0;
        pose.frontFootX = 38;
        pose.backFootX = -36;
        pose.windBoost = 3.0;
        pose.handProp = 'earth_shock';
        return pose;
      }
      case 'crimson_judgment_lance_charge': {
        pose.styleTag = 'nun_crimson_lance_charge';
        pose.isCharging = true;
        pose.squatY = 15;
        pose.torsoLean = -0.26;
        pose.lungeX = -10 + Math.sin(time * 44) * 1.2;
        pose.weaponAngle = -1.75;
        pose.weaponScale = 1.32;
        pose.windBoost = 2.5;
        pose.handProp = 'starfall_cone';
        return pose;
      }
      case 'crimson_judgment_lance': {
        pose.styleTag = 'nun_crimson_lance_pierce';
        const pierce = easeOutCubic(Math.min(1, p / 0.36));
        pose.isSpearThrust = true;
        pose.spearThrustAmt = pierce * 1.35;
        pose.squatY = 12 * pierce;
        pose.torsoLean = 0.56 * pierce;
        pose.lungeX = 44 * pierce;
        pose.weaponAngle = 0.65;
        pose.weaponScale = 1.4;
        pose.swingIntensity = p < 0.75 ? Math.sin((p / 0.75) * Math.PI) * 1.3 : 0;
        pose.frontFootX = 40;
        pose.backFootX = -38;
        pose.windBoost = 3.1;
        pose.handProp = 'starfall_cone';
        return pose;
      }
    }
  }

  // =========================================================================
  // ENEMY / BOSS ARTICULATED POSES (26+ BESPOKE FLUID ANIMATIONS)
  // =========================================================================

  // 1. Valkyrie Skyborne Ascent (`valkyrie_sky_ascend`) — soars high above the bridge!
  if (actionId === 'valkyrie_sky_ascend') {
    const rise = easeOutCubic(Math.min(1, p * 1.45));
    const hover = Math.sin(time * 8) * 6;
    pose.styleTag = 'enemy_valkyrie_sky_ascend';
    pose.isCharging = true;
    pose.squatY = -112 * rise + hover;
    pose.torsoLean = -0.18 * rise;
    pose.lungeX = -6 * rise;
    pose.weaponAngle = -1.48 - 0.15 * Math.sin(time * 10);
    pose.offhandLift = 1.35 * rise;
    pose.frontFootX = 12;
    pose.backFootX = -18;
    pose.windBoost = 3.2;
    return pose;
  }

  // 2. Valkyrie Heaven Spear Dive (`valkyrie_heaven_spear`) — drops like a golden meteor!
  if (actionId === 'valkyrie_heaven_spear') {
    const dive = easeOutCubic(Math.min(1, p / 0.52));
    const impact = p > 0.52 ? Math.sin(((p - 0.52) / 0.48) * Math.PI) : 0;
    pose.styleTag = 'enemy_valkyrie_heaven_spear';
    pose.isSpearThrust = true;
    pose.spearThrustAmt = p < 0.65 ? 1.25 * dive : 1.25 * (1 - (p - 0.65) / 0.35);
    pose.squatY = -105 * (1 - dive) + 18 * impact;
    pose.torsoLean = 0.42 * dive;
    pose.lungeX = -10 * (1 - dive) + 34 * dive;
    pose.weaponAngle = 0.38;
    pose.weaponScale = 1.22;
    pose.frontFootX = 34;
    pose.backFootX = -38;
    pose.swingIntensity = p < 0.72 ? Math.sin((p / 0.72) * Math.PI) * 1.3 : 0;
    pose.windBoost = 3.1;
    return pose;
  }

  // 3. Valkyrie Feather Recall (`feather_recall`) — dramatic wide-wing summoning posture
  if (actionId === 'feather_recall') {
    const summon = Math.sin(Math.min(1, p * 1.25) * Math.PI);
    pose.styleTag = 'enemy_feather_recall';
    pose.squatY = -18 * summon;
    pose.torsoLean = -0.28 * summon;
    pose.offhandLift = 1.55 * summon;
    pose.weaponAngle = -1.85 * summon - 0.3;
    pose.frontFootX = 22;
    pose.backFootX = -26;
    pose.windBoost = 2.8;
    pose.swingIntensity = summon;
    return pose;
  }

  // 4. Dual-Wolf Pack Airborne Pounce & Flank Howl (`snow_pounce`, `pack_pincer_howl`)
  if (actionId === 'snow_pounce' || actionId === 'pack_pincer_howl') {
    const arc = Math.sin(p * Math.PI);
    const launch = p < 0.2 ? -easeInOutQuad(p / 0.2) : 0;
    pose.styleTag = actionId === 'pack_pincer_howl' ? 'enemy_wolf_pack_howl' : 'enemy_wolf_pounce';
    pose.squatY = p < 0.2 ? 12 * -launch : -44 * arc;
    pose.torsoLean = p < 0.2 ? -0.22 : 0.38 * (1 - p * 1.5);
    pose.lungeX = p < 0.2 ? -10 : 28 * Math.sin(Math.min(1, (p - 0.2) / 0.65) * Math.PI);
    pose.frontFootX = 24 + 18 * arc;
    pose.backFootX = -26 - 18 * arc;
    pose.weaponAngle = -0.65 + 1.15 * p; // drives articulated quadruped head/jaw pitch
    pose.swingIntensity = arc * 0.9;
    pose.windBoost = 2.4;
    return pose;
  }

  // 5. Dual-Wolf Pack Snap Bite (`frost_fang`, `pack_cross_fang`)
  if (actionId === 'frost_fang' || actionId === 'pack_cross_fang') {
    pose.styleTag = 'enemy_wolf_fang';
    if (p < 0.24) {
      const coil = easeInOutQuad(p / 0.24);
      pose.squatY = 14 * coil;
      pose.torsoLean = -0.24 * coil;
      pose.lungeX = -12 * coil;
      pose.frontFootX = 16;
      pose.backFootX = -32;
      pose.weaponAngle = -0.75 * coil; // jaws opening wide
    } else {
      const snap = easeOutCubic(Math.min(1, (p - 0.24) / 0.36));
      const rec = p > 0.65 ? (p - 0.65) / 0.35 : 0;
      const bite = snap * (1 - rec * 0.55);
      pose.squatY = -16 * Math.sin(Math.min(1, (p - 0.24) / 0.4) * Math.PI) + 6 * bite;
      pose.torsoLean = -0.24 + 0.62 * bite;
      pose.lungeX = -12 + 44 * bite;
      pose.frontFootX = 36 * bite + 14;
      pose.backFootX = -36;
      pose.weaponAngle = -0.75 + 1.55 * snap; // jaws clamping shut!
      pose.swingIntensity = p < 0.68 ? Math.sin(((p - 0.24) / 0.44) * Math.PI) * 1.25 : 0;
      pose.windBoost = 2.5;
    }
    return pose;
  }

  // 6. Wolf Back-Leap Howl (`howl_step`)
  if (actionId === 'howl_step') {
    const arc = Math.sin(p * Math.PI);
    pose.styleTag = 'enemy_wolf_howl';
    pose.squatY = -36 * arc;
    pose.torsoLean = -0.34 * arc;
    pose.lungeX = -14 * arc;
    pose.frontFootX = 28;
    pose.backFootX = -36;
    pose.weaponAngle = -1.15 * arc; // snout raised skyward howling
    pose.windBoost = 2.2;
    return pose;
  }

  // 7. Archer Acrobatic Backflip Somersault (`archer_retreat`, `archer_backflip_snare`, `feather_retreat`)
  if (
    actionId === 'archer_retreat' ||
    actionId === 'archer_backflip_snare' ||
    actionId === 'feather_retreat'
  ) {
    const arc = Math.sin(p * Math.PI);
    pose.styleTag = 'enemy_backflip_vault';
    pose.squatY = -48 * arc;
    pose.bodyRollAngle = actionId === 'feather_retreat' ? -0.35 * arc : -easeInOutQuad(p) * Math.PI * 2;
    pose.torsoLean = -0.28 * arc;
    pose.lungeX = -14 * arc;
    pose.frontFootX = 20;
    pose.backFootX = -24;
    pose.weaponAngle = -0.6;
    pose.offhandLift = actionId === 'archer_backflip_snare' ? 1.1 * arc : 0.7 * arc;
    pose.windBoost = 2.7;
    return pose;
  }

  // 8. Archer Sky Arrow Rain Mark & Fall (`arrow_rain_mark`, `arrow_rain_fall`)
  if (actionId === 'arrow_rain_mark' || actionId === 'arrow_rain_fall') {
    const draw =
      actionId === 'arrow_rain_mark'
        ? 0.4 + easeInOutQuad(p) * 0.6
        : Math.max(0, 1 - easeOutCubic(p * 2.4));
    pose.styleTag = 'enemy_sky_bow';
    pose.isBowDraw = true;
    pose.isCharging = actionId === 'arrow_rain_mark';
    pose.bowDrawAmt = draw;
    pose.torsoLean = -0.28 * (0.4 + 0.6 * draw);
    pose.squatY = 8 * draw;
    pose.weaponAngle = -0.92; // aimed sharply skyward!
    pose.frontFootX = 24;
    pose.backFootX = -28;
    pose.windBoost = 1.9;
    return pose;
  }

  // 9. Archer Direct Shot & Snipe (`snipe_aim`, `frost_arrow`, `snipe_shot`)
  if (actionId === 'snipe_aim' || actionId === 'frost_arrow' || actionId === 'snipe_shot') {
    const draw =
      actionId === 'snipe_aim'
        ? 0.45 + easeInOutQuad(p) * 0.55
        : Math.max(0, 1 - easeOutCubic(p * 2.2));
    pose.styleTag = 'enemy_bow';
    pose.isBowDraw = true;
    pose.isCharging = actionId === 'snipe_aim';
    pose.bowDrawAmt = draw;
    pose.torsoLean = actionId === 'snipe_aim' ? -0.14 * draw : 0.08 * (1 - draw);
    pose.squatY = (actionId === 'snipe_aim' ? 10 : 4) * draw;
    pose.lungeX = -6 * draw;
    pose.weaponAngle = -0.04;
    pose.frontFootX = 26;
    pose.backFootX = -28;
    return pose;
  }

  // 10. 360° Axe Whirlwind & Executioner Stomp (`axe_whirlwind`, `execution_stomp`)
  if (actionId === 'axe_whirlwind') {
    const spin = p * Math.PI * 4;
    pose.styleTag = 'enemy_whirlwind';
    pose.squatY = -12 * Math.sin(p * Math.PI) + 8;
    pose.torsoLean = Math.sin(spin) * 0.34;
    pose.lungeX = Math.cos(spin) * 14;
    pose.weaponAngle = -1.6 + p * Math.PI * 4.6;
    pose.weaponScale = 1.24;
    pose.frontFootX = 28 * Math.cos(spin);
    pose.backFootX = -28 * Math.cos(spin);
    pose.swingIntensity = Math.sin(p * Math.PI) * 1.35;
    pose.windBoost = 3.2;
    return pose;
  }

  if (actionId === 'execution_stomp') {
    const lift = p < 0.34 ? easeInOutQuad(p / 0.34) : 0;
    const slam = p >= 0.34 ? easeOutCubic(Math.min(1, (p - 0.34) / 0.28)) : 0;
    pose.styleTag = 'enemy_stomp';
    pose.squatY = p < 0.34 ? -22 * lift : 20 * slam * (1 - Math.max(0, p - 0.65));
    pose.torsoLean = p < 0.34 ? -0.18 * lift : 0.36 * slam;
    pose.frontFootX = p < 0.34 ? 14 : 38;
    pose.backFootX = -30;
    pose.weaponAngle = p < 0.34 ? -1.4 : 0.55;
    pose.swingIntensity = p >= 0.34 && p < 0.72 ? 1.2 : 0;
    pose.windBoost = 2.6;
    return pose;
  }

  // 11. Berserker Airborne Leap Slam (`berserker_leap_slam`)
  if (actionId === 'berserker_leap_slam') {
    const arc = Math.sin(Math.min(1, p / 0.64) * Math.PI);
    const land = p > 0.58 ? easeOutCubic(Math.min(1, (p - 0.58) / 0.25)) : 0;
    pose.styleTag = 'enemy_leap_slam';
    pose.squatY = p < 0.62 ? -64 * arc : 22 * land;
    pose.torsoLean = p < 0.52 ? -0.28 : 0.46 * Math.min(1, (p - 0.45) / 0.25);
    pose.lungeX = p < 0.52 ? 12 * arc : 34;
    pose.weaponAngle = p < 0.48 ? -2.35 : -2.35 + 3.9 * easeOutCubic(Math.min(1, (p - 0.48) / 0.28));
    pose.weaponScale = 1.24;
    pose.frontFootX = 34;
    pose.backFootX = -34;
    pose.swingIntensity = p >= 0.45 && p < 0.85 ? 1.35 : 0;
    pose.windBoost = 3.0;
    return pose;
  }

  // 12. Guillotine Overhead Execution (`guillotine_windup` & `guillotine_drop`)
  if (actionId === 'guillotine_windup') {
    const raise = easeInOutQuad(Math.min(1, p * 1.4));
    pose.styleTag = 'enemy_guillotine_windup';
    pose.isCharging = true;
    pose.squatY = -8 * raise + 6;
    pose.torsoLean = -0.32 * raise;
    pose.lungeX = -12 + Math.sin(time * 48) * 1.8;
    pose.weaponAngle = -2.38 + Math.sin(time * 32) * 0.05;
    pose.weaponScale = 1.2;
    pose.backFootX = -36;
    pose.frontFootX = 24;
    pose.windBoost = 2.2;
    return pose;
  }

  if (actionId === 'guillotine_drop') {
    pose.styleTag = 'enemy_guillotine_drop';
    if (p < 0.16) {
      const hold = p / 0.16;
      pose.torsoLean = -0.34;
      pose.lungeX = -12 - 4 * hold;
      pose.weaponAngle = -2.42;
      pose.weaponScale = 1.24;
    } else {
      const chop = easeOutCubic(Math.min(1, (p - 0.16) / 0.34));
      pose.torsoLean = -0.34 + 0.86 * chop;
      pose.lungeX = -16 + 52 * chop;
      pose.squatY = 20 * chop;
      pose.weaponAngle = -2.42 + 4.05 * chop;
      pose.weaponScale = 1.28;
      pose.frontFootX = 38;
      pose.backFootX = -36;
      pose.swingIntensity = p < 0.68 ? Math.sin(((p - 0.16) / 0.52) * Math.PI) * 1.4 : 0;
      pose.windBoost = 3.0;
    }
    return pose;
  }

  // 13. Executioner Barbed Chain Hook Yank (`chain_hook_pull`)
  if (actionId === 'chain_hook_pull') {
    pose.styleTag = 'enemy_chain_hook';
    if (p < 0.45) {
      const toss = easeOutCubic(p / 0.45);
      pose.torsoLean = 0.28 * toss;
      pose.lungeX = 24 * toss;
      pose.offhandLift = 1.15 * toss;
      pose.weaponAngle = 0.35 * toss;
      pose.frontFootX = 30;
      pose.backFootX = -26;
    } else {
      const yank = easeOutCubic(Math.min(1, (p - 0.45) / 0.35));
      pose.torsoLean = 0.28 - 0.66 * yank;
      pose.lungeX = 24 - 40 * yank;
      pose.squatY = 12 * yank;
      pose.offhandLift = 1.25;
      pose.weaponAngle = -1.25 * yank;
      pose.frontFootX = 28;
      pose.backFootX = -38;
      pose.swingIntensity = 1.1 * (1 - Math.max(0, p - 0.78) * 3);
      pose.windBoost = 2.6;
    }
    return pose;
  }

  // 14. Spear Specialist Variations (`spear_feint_step`, `spear_vault_thrust`, `spear_sweep`, `spear_thrust`, `valkyrie_dive_strike`)
  if (actionId === 'spear_feint_step') {
    const hop = Math.sin(p * Math.PI);
    pose.styleTag = 'enemy_spear_feint';
    pose.isParry = true;
    pose.squatY = -18 * hop + 4;
    pose.torsoLean = -0.18 * hop;
    pose.lungeX = -10 * hop;
    pose.weaponAngle = -0.85;
    pose.offhandLift = 0.9;
    pose.frontFootX = 18;
    pose.backFootX = -30;
    return pose;
  }

  if (
    actionId === 'spear_thrust' ||
    actionId === 'spear_vault_thrust' ||
    actionId === 'valkyrie_dive_strike'
  ) {
    const isVault = actionId === 'spear_vault_thrust' || actionId === 'valkyrie_dive_strike';
    const thrust =
      p < 0.22
        ? -(p / 0.22) * 0.48
        : easeOutCubic(Math.min(1, (p - 0.22) / 0.34)) * (p > 0.66 ? 1 - (p - 0.66) / 0.34 : 1);
    pose.styleTag = isVault ? 'enemy_spear_vault_thrust' : 'enemy_spear_thrust';
    pose.isSpearThrust = true;
    pose.spearThrustAmt = thrust * (isVault ? 1.28 : 1.05);
    pose.lungeX = thrust * (isVault ? 36 : 26);
    pose.torsoLean = (isVault ? 0.34 : 0.24) * Math.max(0, thrust);
    pose.squatY = isVault && p < 0.45 ? -18 * Math.sin((p / 0.45) * Math.PI) : 9 * Math.max(0, thrust);
    pose.frontFootX = 26 + 16 * Math.max(0, thrust);
    pose.backFootX = -30 - 10 * Math.max(0, thrust);
    pose.swingIntensity = Math.max(0, thrust) * (isVault ? 1.25 : 1);
    pose.windBoost = isVault ? 2.5 : 1.9;
    return pose;
  }

  if (actionId === 'spear_sweep') {
    const sw = easeOutCubic(Math.min(1, p / 0.55));
    pose.styleTag = 'enemy_spear_sweep';
    pose.squatY = 18 * Math.sin(p * Math.PI);
    pose.torsoLean = 0.32 * sw;
    pose.lungeX = 20 * sw;
    pose.weaponAngle = -0.9 + 2.2 * sw;
    pose.frontFootX = 36;
    pose.backFootX = -34;
    pose.swingIntensity = p < 0.68 ? Math.sin((p / 0.68) * Math.PI) * 1.15 : 0;
    pose.windBoost = 2.2;
    return pose;
  }

  // 15. Shieldbearer Bulldozer Ram & Quake Slam (`phalanx_ram`, `shield_quake`)
  if (actionId === 'phalanx_ram') {
    const ram = easeOutCubic(Math.min(1, p / 0.55));
    pose.styleTag = 'enemy_phalanx_ram';
    pose.isParry = true;
    pose.squatY = 14;
    pose.torsoLean = 0.36 * ram;
    pose.lungeX = 32 * ram;
    pose.offhandLift = 1.2;
    pose.weaponAngle = -0.35;
    pose.frontFootX = 36;
    pose.backFootX = -38;
    pose.swingIntensity = ram * 1.1;
    pose.windBoost = 2.6;
    return pose;
  }

  if (actionId === 'shield_quake') {
    const up = p < 0.32 ? easeInOutQuad(p / 0.32) : 0;
    const down = p >= 0.32 ? easeOutCubic(Math.min(1, (p - 0.32) / 0.3)) : 0;
    pose.styleTag = 'enemy_shield_quake';
    pose.squatY = p < 0.32 ? -18 * up : 20 * down;
    pose.torsoLean = p < 0.32 ? -0.18 * up : 0.38 * down;
    pose.offhandLift = p < 0.32 ? 1.5 * up : 0.2;
    pose.lungeX = 18 * down;
    pose.weaponAngle = p < 0.32 ? -1.4 * up : 0.85 * down;
    pose.swingIntensity = p >= 0.32 && p < 0.75 ? 1.25 : 0;
    pose.windBoost = 2.4;
    return pose;
  }

  // 16. Alchemist Serum Chug & Catalytic Snap (`alchemist_drink`, `catalytic_detonate`, `volatile_toss_double`)
  if (actionId === 'alchemist_drink') {
    const chug = Math.sin(Math.min(1, p * 1.15) * Math.PI);
    pose.styleTag = 'enemy_alchemist_drink';
    pose.torsoLean = -0.32 * chug;
    pose.squatY = -6 * chug + Math.sin(time * 24) * 2;
    pose.offhandLift = 1.45 * chug;
    pose.weaponAngle = -1.25 * chug;
    pose.handProp = 'flask';
    pose.windBoost = 1.8;
    return pose;
  }

  if (actionId === 'catalytic_detonate' || actionId === 'volatile_toss_double') {
    const snap = Math.sin(Math.min(1, p * 1.35) * Math.PI);
    pose.styleTag = actionId === 'catalytic_detonate' ? 'enemy_catalytic_snap' : 'enemy_double_lob';
    pose.torsoLean = actionId === 'catalytic_detonate' ? -0.16 * snap : 0.24 * snap;
    pose.squatY = actionId === 'catalytic_detonate' ? -10 * snap : 6 * snap;
    pose.offhandLift = 1.5 * snap;
    pose.lungeX = actionId === 'volatile_toss_double' ? 18 * snap : -6 * snap;
    pose.weaponAngle = -1.35 * snap;
    pose.swingIntensity = snap * 1.1;
    pose.windBoost = 2.2;
    return pose;
  }

  // 17. Necromancer Bone Cage Levitation & Abyss Whisperer Space Swap / Rift Tear
  if (
    actionId === 'bone_cage_chant' ||
    actionId === 'bone_cage_snap' ||
    actionId === 'abyss_position_swap' ||
    actionId === 'void_rift_tear'
  ) {
    const isSnap = actionId === 'bone_cage_snap';
    const isSwap = actionId === 'abyss_position_swap';
    const pulse = Math.sin(Math.min(1, p * 1.25) * Math.PI);
    pose.styleTag = isSwap ? 'enemy_abyss_swap' : isSnap ? 'enemy_bone_snap' : 'enemy_void_ritual';
    pose.isCharging = actionId === 'bone_cage_chant';
    pose.squatY = isSnap ? -24 * (1 - p) + 12 * p : -26 * pulse;
    pose.bodyRollAngle = isSwap ? easeInOutQuad(p) * Math.PI * 2 : 0;
    pose.torsoLean = isSnap ? 0.34 * p : -0.16 * pulse;
    pose.offhandLift = 1.55 * pulse;
    pose.weaponAngle = isSnap ? -1.4 + 2.5 * easeOutCubic(p) : -1.55 * pulse;
    pose.swingIntensity = pulse * 1.2;
    pose.windBoost = 2.8;
    return pose;
  }

  // 18. Northern Champion Signature Valhalla Echo Slash & Sky Pillar Call!
  if (actionId === 'valhalla_echo_slash') {
    pose.styleTag = 'enemy_valhalla_echo';
    if (p < 0.2) {
      const w = easeInOutQuad(p / 0.2);
      pose.squatY = 14 * w;
      pose.torsoLean = -0.3 * w;
      pose.lungeX = -14 * w;
      pose.weaponAngle = -2.2 * w;
    } else {
      const sw = easeOutCubic(Math.min(1, (p - 0.2) / 0.38));
      pose.squatY = 14 * (1 - sw * 0.4);
      pose.torsoLean = -0.3 + 0.78 * sw;
      pose.lungeX = -14 + 54 * sw;
      pose.weaponAngle = -2.2 + 3.85 * sw;
      pose.weaponScale = 1.3;
      pose.frontFootX = 40;
      pose.backFootX = -38;
      pose.swingIntensity = p < 0.72 ? Math.sin(((p - 0.2) / 0.52) * Math.PI) * 1.45 : 0;
      pose.windBoost = 3.2;
    }
    return pose;
  }

  if (actionId === 'valhalla_sky_call') {
    const surge = Math.sin(Math.min(1, p * 1.2) * Math.PI);
    pose.styleTag = 'enemy_valhalla_sky_call';
    pose.isCharging = true;
    pose.squatY = -16 * surge;
    pose.torsoLean = -0.22 * surge;
    pose.lungeX = -6 * surge;
    pose.weaponAngle = -1.57; // Greatsword held straight to the shattering sky!
    pose.weaponScale = 1.22;
    pose.offhandLift = 1.3 * surge;
    pose.frontFootX = 24;
    pose.backFootX = -28;
    pose.windBoost = 3.3;
    pose.swingIntensity = surge * 1.1;
    return pose;
  }

  if (actionId === 'champion_frost_leap') {
    pose.styleTag = 'enemy_champion_frost_leap';
    if (p < 0.36) {
      const soar = easeOutCubic(p / 0.36);
      pose.squatY = -44 * soar;
      pose.torsoLean = -0.28 * soar;
      pose.lungeX = 16 * soar;
      pose.weaponAngle = -2.25 * soar;
      pose.weaponScale = 1.22;
      pose.windBoost = 2.8;
    } else {
      const slam = easeOutCubic(Math.min(1, (p - 0.36) / 0.34));
      pose.squatY = -44 * (1 - slam) + 18 * slam;
      pose.torsoLean = -0.28 + 0.84 * slam;
      pose.lungeX = 16 + 34 * slam;
      pose.weaponAngle = -2.25 + 3.65 * slam;
      pose.weaponScale = 1.26;
      pose.frontFootX = 42;
      pose.backFootX = -38;
      pose.swingIntensity = p < 0.78 ? Math.sin(((p - 0.36) / 0.42) * Math.PI) * 1.4 : 0;
      pose.windBoost = 3.2;
    }
    return pose;
  }

  if (actionId === 'champion_frost_tempest') {
    const spin = easeInOutQuad(Math.min(1, p * 1.15));
    const pulse = Math.sin(Math.min(1, p * 1.15) * Math.PI);
    pose.styleTag = 'enemy_champion_tempest';
    pose.squatY = 14 * pulse;
    pose.torsoLean = 0.26 * Math.cos(spin * Math.PI * 2);
    pose.lungeX = 10 * Math.sin(spin * Math.PI * 2);
    pose.weaponAngle = -1.6 + spin * Math.PI * 4;
    pose.weaponScale = 1.32;
    pose.offhandLift = 1.25 * pulse;
    pose.frontFootX = 34;
    pose.backFootX = -34;
    pose.swingIntensity = pulse * 1.5;
    pose.windBoost = 3.6;
    return pose;
  }

  if (actionId === 'valhalla_judgment_windup') {
    const ramp = easeInOutQuad(Math.min(1, p * 1.25));
    pose.styleTag = 'enemy_valhalla_judgment_windup';
    pose.isCharging = true;
    pose.squatY = -12 * ramp + Math.sin(time * 28) * 1.6;
    pose.torsoLean = -0.34 * ramp;
    pose.lungeX = -16 * ramp + Math.sin(time * 48) * 1.8;
    pose.weaponAngle = -2.18 * ramp + Math.sin(time * 34) * 0.04;
    pose.weaponScale = 1.34;
    pose.offhandLift = 1.45 * ramp;
    pose.frontFootX = 28;
    pose.backFootX = -42;
    pose.windBoost = 3.6;
    pose.swingIntensity = 0.55 * ramp;
    return pose;
  }

  if (actionId === 'valhalla_judgment_cleave') {
    pose.styleTag = 'enemy_valhalla_judgment_cleave';
    if (p < 0.18) {
      const w = easeInOutQuad(p / 0.18);
      pose.squatY = -10 * (1 - w) + 12 * w;
      pose.torsoLean = -0.36 * w;
      pose.lungeX = -18 * w;
      pose.weaponAngle = -2.35 * w;
      pose.weaponScale = 1.38;
    } else {
      const sw = easeOutCubic(Math.min(1, (p - 0.18) / 0.38));
      pose.squatY = 18 * sw;
      pose.torsoLean = -0.36 + 0.98 * sw;
      pose.lungeX = -18 + 68 * sw;
      pose.weaponAngle = -2.35 + 4.15 * sw;
      pose.weaponScale = 1.42;
      pose.frontFootX = 46;
      pose.backFootX = -42;
      pose.swingIntensity = p < 0.76 ? Math.sin(((p - 0.18) / 0.58) * Math.PI) * 1.65 : 0;
      pose.windBoost = 4.0;
    }
    return pose;
  }

  // 19. Charged Windups (`northern_cleave_charge`, `savage_charge_windup`, `berserker_leap_windup`, etc.)
  if (
    actionId === 'northern_cleave_charge' ||
    actionId === 'savage_charge_windup' ||
    actionId === 'berserker_leap_windup' ||
    actionId === 'crag_windup' ||
    actionId === 'blizzard_chant' ||
    actionId === 'rime_bomb_windup' ||
    actionId === 'valkyrie_dive_windup' ||
    actionId === 'abyss_chant'
  ) {
    const isDeepCrouch =
      actionId === 'savage_charge_windup' ||
      actionId === 'berserker_leap_windup' ||
      actionId === 'valkyrie_dive_windup';
    const ramp = easeInOutQuad(Math.min(1, p * 1.35));
    pose.styleTag = isDeepCrouch ? 'enemy_crouch_charge' : 'enemy_charge';
    pose.isCharging = true;
    pose.squatY = (isDeepCrouch ? 22 : 10) * ramp;
    pose.torsoLean = (isDeepCrouch ? 0.22 : -0.26) * ramp;
    pose.lungeX = -10 * ramp + Math.sin(time * 46) * 1.6;
    pose.weaponAngle = (isDeepCrouch ? -1.15 : -1.88) * ramp + Math.sin(time * 30) * 0.05;
    pose.backFootX = -36;
    pose.frontFootX = 22;
    pose.windBoost = 2.0;
    return pose;
  }

  // 20. Heavy Cleaves & Slashes (enhanced anticipation + follow-through snap!)
  if (
    actionId === 'frost_sweep' ||
    actionId === 'northern_cleave_strike' ||
    actionId === 'frenzy_slash_1' ||
    actionId === 'frenzy_slash_2' ||
    actionId === 'crag_smash' ||
    actionId === 'wild_chop' ||
    actionId === 'bone_scythe' ||
    actionId === 'shield_bash' ||
    actionId === 'wing_sweep' ||
    actionId === 'mirror_slash' ||
    actionId === 'twin_chop_1' ||
    actionId === 'twin_chop_2'
  ) {
    const isUpcut = actionId === 'frenzy_slash_2' || actionId === 'twin_chop_2';
    pose.styleTag = isUpcut ? 'enemy_heavy_upcut' : 'enemy_heavy_swing';
    if (p < 0.2) {
      const w = easeInOutQuad(p / 0.2);
      pose.torsoLean = -0.24 * w;
      pose.lungeX = -12 * w;
      pose.squatY = 8 * w;
      pose.weaponAngle = isUpcut ? 0.85 * w : -0.25 - 1.65 * w;
    } else {
      const swing = easeOutCubic(Math.min(1, (p - 0.2) / 0.4));
      const settle = p > 0.65 ? (p - 0.65) / 0.35 : 0;
      const snap = swing * (1 - settle * 0.3);
      pose.torsoLean = -0.24 + 0.62 * snap;
      pose.lungeX = -12 + (isFinalBoss ? 40 : 32) * snap;
      pose.squatY = 10 * snap;
      pose.frontFootX = 24 + 16 * snap;
      pose.backFootX = -28 - 10 * snap;
      pose.weaponAngle = isUpcut ? 0.85 - 2.95 * swing : -1.9 + 3.25 * swing;
      pose.weaponScale = isFinalBoss ? 1.18 : 1.08;
      pose.swingIntensity = p < 0.72 ? Math.sin(((p - 0.2) / 0.52) * Math.PI) * 1.2 : 0;
      pose.windBoost = 2.3;
    }
    return pose;
  }

  // 21. Guard / Shield Fortification
  if (
    actionId === 'shield_brace' ||
    actionId === 'shield_lock_stance' ||
    actionId === 'ice_coffin' ||
    actionId === 'tower_shield_wall' ||
    actionId === 'iron_advance'
  ) {
    const brace = easeOutCubic(Math.min(1, p * 2.2));
    pose.styleTag = 'enemy_guard';
    pose.isParry = true;
    pose.torsoLean = -0.14 * brace;
    pose.squatY = 10 * brace;
    pose.lungeX = actionId === 'iron_advance' ? 14 * brace : -4 * brace;
    pose.weaponAngle = -1.05;
    pose.offhandLift = 1.15 * brace;
    pose.frontFootX = 22;
    pose.backFootX = -32;
    return pose;
  }

  // 22. Forward Rush & Blink
  if (
    actionId === 'savage_charge_rush' ||
    actionId === 'snow_dash' ||
    actionId === 'spear_advance' ||
    actionId === 'soul_blink' ||
    actionId === 'chain_drag' ||
    actionId === 'mirror_roll' ||
    actionId === 'twin_rush'
  ) {
    const surge = Math.sin(Math.min(1, p * 1.15) * Math.PI);
    pose.styleTag = actionId === 'mirror_roll' ? 'enemy_roll' : 'enemy_dash';
    pose.torsoLean = 0.36 * (0.4 + 0.6 * surge);
    pose.squatY = actionId === 'soul_blink' ? -20 * surge : 12 * surge;
    pose.bodyRollAngle = actionId === 'mirror_roll' ? easeInOutQuad(p) * Math.PI * 2 : 0;
    pose.lungeX = 22 * surge;
    pose.frontFootX = 34;
    pose.backFootX = -38;
    pose.weaponAngle = 0.42;
    pose.windBoost = 2.5;
    return pose;
  }

  // 23. Ranged Casts & Roars
  if (
    actionId === 'rime_surge' ||
    actionId === 'blizzard_burst' ||
    actionId === 'winter_regather' ||
    actionId === 'berserker_roar' ||
    actionId === 'flask_lob' ||
    actionId === 'rime_bomb_blast' ||
    actionId === 'void_bolt' ||
    actionId === 'abyss_rift_blast' ||
    actionId === 'mirror_fireball' ||
    actionId === 'mirror_water_surge'
  ) {
    pose.styleTag = actionId === 'berserker_roar' ? 'enemy_roar' : 'enemy_cast';
    const cast = Math.sin(Math.min(1, p * 1.35) * Math.PI);
    pose.torsoLean = actionId === 'berserker_roar' ? -0.34 * cast : 0.18 * cast;
    pose.squatY = actionId === 'berserker_roar' ? -8 * cast : 6 * cast;
    pose.lungeX = actionId === 'berserker_roar' ? -6 * cast : 12 * cast;
    pose.offhandLift = 1.35 * cast;
    pose.weaponAngle = actionId === 'berserker_roar' ? -1.45 * cast : -0.92 * cast - 0.16;
    pose.swingIntensity = cast * 0.9;
    pose.windBoost = 2.0;
  }

  return pose;
}
