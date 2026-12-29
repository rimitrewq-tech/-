import React, { useEffect, useRef } from 'react';
import { ARENA_MAX_TILE, ARENA_MIN_TILE, ELEMENT_META } from '../game/cards';
import type { CinematicCutIn, ImpactFrameStyle } from '../game/cinematics';
import {
  getActiveIceTileSet,
  getTerrainBounds,
  isBrazierTile,
} from '../game/data/terrains';
import { getFrostSigilBlastTiles, getThunderTiles, type TurnForecast } from '../game/engine';
import { resolvePlayerPoseActionId } from '../game/fighterPose';
import type {
  ActiveWindState,
  ActorSnapshot,
  BattlefieldTerrain,
  BeatResolution,
  CompanionState,
  CrossSummon,
  Direction,
  ElementType,
  EnemyHazard,
  EnemyId,
  GhostBeatPreview,
  GroundTrap,
  HeroId,
} from '../game/types';
import { CROSS_KIND_META } from '../game/data/bloodNunCards';
import { drawStyle1Fighter, type SilhouetteOverride } from './fighterRenderer';

const ARENA_BG_URL = '/src/assets/images/arena_bg_1798268442159.jpg';

export interface ActivePlaybackFrame {
  beat: BeatResolution;
  progress: number; // 0..1 within this beat
  beatDuration: number;
  isReplay: boolean;
}

export interface AimOverlay {
  kind:
    | 'thunder'
    | 'frost_sigil'
    | 'ember_mine'
    | 'bulwark_stone_sigil'
    | 'sky_thunder_sigil'
    | 'gale_vortex_sigil'
    | 'cross_place'
    | 'cross_blink'
    | 'divine_retribution';
  targetTile: number;
  legalTiles?: number[];
}

interface ArenaCanvasProps {
  player: ActorSnapshot;
  boss: ActorSnapshot;
  traps: GroundTrap[];
  crosses?: CrossSummon[];
  enemyHazards?: EnemyHazard[];
  companion?: CompanionState | null;
  terrain?: BattlefieldTerrain;
  activeWind?: ActiveWindState | null;
  ghostPreview: GhostBeatPreview | null;
  allBeatPreviews: GhostBeatPreview[];
  turnForecast?: TurnForecast | null;
  playback: ActivePlaybackFrame | null;
  aimOverlay: AimOverlay | null;
  onTileClick?: (tile: number) => void;
  vfxTriggerKey: number;
  vfxEvents: BeatResolution['events'];
  bossPhase: 1 | 2;
  hitstopSignal: number;
  heavyShakeSignal: number;
  whiteFlashSignal: number;
  activeCutIn?: CinematicCutIn | null;
  cutInSignal?: number;
}

interface SnowParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

interface BurstParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
  streak: boolean;
}

interface GroundCrack {
  active: boolean;
  x: number;
  y: number;
  spread: number;
  color: string;
  life: number;
  maxLife: number;
  seed: number;
}

interface SlashVfx {
  active: boolean;
  kind:
    | 'sword'
    | 'boss_axe'
    | 'thunder'
    | 'fire'
    | 'water'
    | 'wind'
    | 'earth'
    | 'parry'
    | 'charge'
    | 'heal'
    | 'shield'
    | 'wall'
    | 'stagger'
    | 'frost_blast'
    | 'mine_boom'
    | 'gravity_pull'
    | 'chain_hook'
    | 'arrow_rain'
    | 'whirlwind'
    | 'feather_beam'
    | 'void_swap'
    | 'pillar_drop'
    | 'echo_slash'
    | 'void_rift_boom'
    | 'acid_boom';
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  tiles: number[];
  dir: Direction;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

interface Afterimage {
  active: boolean;
  isBoss: boolean;
  enemyId: EnemyId;
  x: number;
  y: number;
  facing: Direction;
  life: number;
  maxLife: number;
  color: string;
}

const ELEMENT_COLORS: Record<ElementType, string> = {
  thunder: '#F8D46B',
  fire: '#F97352',
  water: '#5BC4F5',
  wind: '#71E8BC',
  earth: '#D6A469',
};

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

export const ArenaCanvas: React.FC<ArenaCanvasProps> = ({
  player,
  boss,
  traps,
  crosses = [],
  enemyHazards = [],
  companion = null,
  terrain,
  activeWind = null,
  ghostPreview,
  allBeatPreviews,
  turnForecast,
  playback,
  aimOverlay,
  onTileClick,
  vfxTriggerKey,
  vfxEvents,
  bossPhase,
  hitstopSignal,
  heavyShakeSignal,
  whiteFlashSignal,
  activeCutIn = null,
  cutInSignal = 0,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoveredTileRef = useRef<number | null>(null);

  const stateRef = useRef({
    player,
    boss,
    traps,
    crosses,
    enemyHazards,
    companion,
    terrain,
    activeWind,
    ghostPreview,
    allBeatPreviews,
    turnForecast,
    playback,
    aimOverlay,
    bossPhase,
    activeCutIn,
  });
  stateRef.current = {
    player,
    boss,
    traps,
    crosses,
    enemyHazards,
    companion,
    terrain,
    activeWind,
    ghostPreview,
    allBeatPreviews,
    turnForecast,
    playback,
    aimOverlay,
    bossPhase,
    activeCutIn,
  };

  // Pre-allocated zero-GC ring buffers
  const simRef = useRef({
    width: 1200,
    height: 400,
    time: 0,
    hitstopTimer: 0,
    trauma: 0,
    whiteFlash: 0,
    playerHitFlash: 0,
    bossHitFlash: 0,
    lastPlayerDrawX: -1,
    lastBossDrawX: -1,
    // Dynamic camera zoom & key-moment impact frame state
    cameraZoom: 1,
    cameraZoomTarget: 1,
    cameraZoomHold: 0,
    cameraFocusX: 600,
    cameraFocusY: 220,
    impactFrameTimer: 0,
    impactFrameMax: 0.1,
    impactAccent: '#F8D46B',
    impactSecondary: '#EF4444',
    impactStyle: 'bw_invert' as ImpactFrameStyle,
    impactFullScreenSlash: false,
    impactSlashAngle: -0.22,
    impactCrossSlash: false,
    screenSlashTimer: 0,
    screenSlashMax: 0.28,
    letterboxTimer: 0,
    letterboxMax: 0.72,
    snow: Array.from({ length: 110 }, () => ({
      x: Math.random() * 1440,
      y: Math.random() * 520,
      vx: -42 - Math.random() * 56,
      vy: 28 + Math.random() * 44,
      r: 0.9 + Math.random() * 2.1,
      alpha: 0.2 + Math.random() * 0.45,
    })) as SnowParticle[],
    particles: Array.from({ length: 280 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.5,
      size: 3,
      color: '#ffffff',
      gravity: 220,
      streak: false,
    })) as BurstParticle[],
    particleCursor: 0,
    cracks: Array.from({ length: 12 }, () => ({
      active: false,
      x: 0,
      y: 0,
      spread: 60,
      color: '#7DD3FC',
      life: 0,
      maxLife: 1.4,
      seed: 1,
    })) as GroundCrack[],
    crackCursor: 0,
    slashes: Array.from({ length: 32 }, () => ({
      active: false,
      kind: 'sword',
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      tiles: [],
      dir: 1,
      color: '#e2e8f0',
      life: 0,
      maxLife: 0.4,
    })) as SlashVfx[],
    slashCursor: 0,
    texts: Array.from({ length: 28 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: -48,
      text: '',
      color: '#ffffff',
      scale: 1,
      life: 0,
      maxLife: 0.95,
    })) as FloatingText[],
    textCursor: 0,
    afterimages: Array.from({ length: 28 }, () => ({
      active: false,
      isBoss: false,
      enemyId: 'northern_champion',
      x: 0,
      y: 0,
      facing: 1,
      life: 0,
      maxLife: 0.25,
      color: '#7DD3FC',
    })) as Afterimage[],
    afterimageCursor: 0,
  });

  const getTileGeometry = (w: number, h: number) => {
    const isCompactW = w < 640;
    const isUltraShortH = h < 185;
    const isShortH = h < 220;
    const padX = isCompactW
      ? Math.max(10, w * 0.025)
      : isUltraShortH
        ? Math.max(18, w * 0.03)
        : Math.max(40, w * 0.065);
    const gridW = w - padX * 2;
    const tileW = gridW / 9;
    const tileH = isUltraShortH
      ? Math.min(36, Math.max(26, h * 0.24))
      : isShortH
        ? Math.min(46, Math.max(32, h * 0.24))
        : isCompactW
          ? Math.min(56, Math.max(42, h * 0.19))
          : Math.min(72, Math.max(54, h * 0.19));
    const groundY =
      h - tileH - Math.max(isUltraShortH ? 5 : isShortH ? 8 : 14, h * 0.045);
    const tileCenterX = (tile: number) => padX + (tile - 0.5) * tileW;
    return { padX, gridW, tileW, tileH, groundY, tileCenterX };
  };

  useEffect(() => {
    if (hitstopSignal > 0) simRef.current.hitstopTimer = 0.12;
  }, [hitstopSignal]);

  useEffect(() => {
    if (heavyShakeSignal > 0) simRef.current.trauma = Math.min(1, simRef.current.trauma + 0.72);
  }, [heavyShakeSignal]);

  useEffect(() => {
    if (whiteFlashSignal > 0) simRef.current.whiteFlash = 0.5;
  }, [whiteFlashSignal]);

  // Trigger key-moment camera micro-zoom, impact frames, and cinematic letterbox
  useEffect(() => {
    if (cutInSignal <= 0 || !activeCutIn) return;
    const sim = simRef.current;
    const cur = stateRef.current;
    const { tileCenterX, groundY } = getTileGeometry(sim.width, sim.height);
    const pTile = cur.playback ? cur.playback.beat.afterMove.player.pos : cur.player.pos;
    const bTile = cur.playback ? cur.playback.beat.afterMove.boss.pos : cur.boss.pos;
    const px = tileCenterX(pTile);
    const bx = tileCenterX(bTile);

    sim.cameraFocusX =
      activeCutIn.focusActor === 'player'
        ? px
        : activeCutIn.focusActor === 'boss'
          ? bx
          : (px + bx) / 2;
    sim.cameraFocusY = groundY - 68;
    sim.cameraZoomTarget = activeCutIn.zoomScale;
    sim.cameraZoomHold = 0.3;
    sim.impactFrameMax = activeCutIn.impactFramesSec;
    sim.impactFrameTimer = activeCutIn.impactFramesSec;
    sim.impactAccent = activeCutIn.accentColor;
    sim.impactSecondary = activeCutIn.secondaryColor;
    sim.impactStyle = activeCutIn.impactStyle;
    sim.impactFullScreenSlash = activeCutIn.fullScreenSlash;
    sim.impactSlashAngle = activeCutIn.slashAngle;
    sim.impactCrossSlash = Boolean(activeCutIn.crossSlash);
    if (activeCutIn.fullScreenSlash) {
      sim.screenSlashMax = 0.3;
      sim.screenSlashTimer = 0.3;
    }
    sim.hitstopTimer = Math.max(sim.hitstopTimer, activeCutIn.impactFramesSec * 0.92);
    sim.letterboxMax = activeCutIn.durationMs / 1000;
    sim.letterboxTimer = activeCutIn.durationMs / 1000;
    sim.trauma = Math.min(1, sim.trauma + 0.54);
  }, [cutInSignal, activeCutIn]);

  // Spawn combat VFX & floating combat text on beat resolution
  useEffect(() => {
    const sim = simRef.current;
    if (vfxTriggerKey === 0) {
      for (let i = 0; i < sim.slashes.length; i++) sim.slashes[i].active = false;
      for (let i = 0; i < sim.particles.length; i++) sim.particles[i].active = false;
      for (let i = 0; i < sim.texts.length; i++) sim.texts[i].active = false;
      for (let i = 0; i < sim.cracks.length; i++) sim.cracks[i].active = false;
      for (let i = 0; i < sim.afterimages.length; i++) sim.afterimages[i].active = false;
      return;
    }
    if (vfxEvents.length === 0) return;

    // Dampen any lingering slashes from previous beat so multi-beat exchanges stay crisp
    for (let i = 0; i < sim.slashes.length; i++) {
      if (sim.slashes[i].active) {
        sim.slashes[i].life = Math.min(sim.slashes[i].life, 0.08);
      }
    }

    const { tileCenterX, groundY } = getTileGeometry(sim.width, sim.height);
    const cur = stateRef.current;
    const pTile = cur.playback ? cur.playback.beat.afterMove.player.pos : cur.player.pos;
    const bTile = cur.playback ? cur.playback.beat.afterMove.boss.pos : cur.boss.pos;
    const pFacing = cur.playback ? cur.playback.beat.afterMove.player.facing : cur.player.facing;
    const bFacing = cur.playback ? cur.playback.beat.afterMove.boss.facing : cur.boss.facing;
    const densityScale = vfxEvents.length >= 5 ? 0.65 : vfxEvents.length >= 3 ? 0.82 : 1;

    const spawnParticles = (
      x: number,
      y: number,
      count: number,
      color: string,
      speedMin: number,
      speedMax: number,
      gravity = 240,
      streak = false
    ) => {
      const scaledCount = Math.max(4, Math.round(count * densityScale));
      for (let i = 0; i < scaledCount; i++) {
        const p = sim.particles[sim.particleCursor];
        sim.particleCursor = (sim.particleCursor + 1) % sim.particles.length;
        const angle = Math.random() * Math.PI * 2;
        const spd = speedMin + Math.random() * (speedMax - speedMin);
        p.active = true;
        p.x = x + (Math.random() - 0.5) * 18;
        p.y = y + (Math.random() - 0.5) * 18;
        p.vx = Math.cos(angle) * spd;
        p.vy = Math.sin(angle) * spd - 45;
        p.maxLife = 0.28 + Math.random() * 0.34;
        p.life = p.maxLife;
        p.size = 2 + Math.random() * 3.4;
        p.color = color;
        p.gravity = gravity;
        p.streak = streak;
      }
    };

    const spawnCrack = (x: number, color: string, spread = 68) => {
      const c = sim.cracks[sim.crackCursor];
      sim.crackCursor = (sim.crackCursor + 1) % sim.cracks.length;
      c.active = true;
      c.x = x;
      c.y = groundY + 4;
      c.spread = spread;
      c.color = color;
      c.maxLife = 1.35;
      c.life = c.maxLife;
      c.seed = Math.random() * 100;
    };

    const spawnSlash = (
      kind: SlashVfx['kind'],
      x: number,
      y: number,
      targetX: number,
      targetY: number,
      tiles: number[],
      dir: Direction,
      color: string,
      maxLife = 0.38
    ) => {
      const s = sim.slashes[sim.slashCursor];
      sim.slashCursor = (sim.slashCursor + 1) % sim.slashes.length;
      s.active = true;
      s.kind = kind;
      s.x = x;
      s.y = y;
      s.targetX = targetX;
      s.targetY = targetY;
      s.tiles = tiles;
      s.dir = dir;
      s.color = color;
      s.maxLife = maxLife;
      s.life = maxLife;
    };

    const spawnText = (x: number, y: number, text: string, color: string, scale = 1) => {
      const t = sim.texts[sim.textCursor];
      sim.textCursor = (sim.textCursor + 1) % sim.texts.length;
      const clampedX = Math.max(58, Math.min(sim.width - 58, x));
      const clampedY = Math.max(32, Math.min(Math.max(46, groundY - 26), y));
      t.active = true;
      t.x = clampedX;
      t.y = clampedY;
      t.vy = -44;
      t.text = text;
      t.color = color;
      t.scale = scale;
      t.maxLife = 0.92;
      t.life = t.maxLife;
    };

    // Deduplicate trap_detonate labels when a hit event for the same hazard already renders in this beat
    const hasEchoHit = vfxEvents.some(
      (e) => e.kind === 'hit' && e.actionId === 'valhalla_echo_slash'
    );
    const hasPillarHit = vfxEvents.some(
      (e) => e.kind === 'hit' && (e.label.includes('石柱') || e.actionId === 'valhalla_sky_call')
    );
    const hasRiftHit = vfxEvents.some(
      (e) => e.kind === 'hit' && e.actionId === 'void_rift_tear'
    );

    let pTextOffset = 0;
    let bTextOffset = 0;

    for (const ev of vfxEvents) {
      const px = tileCenterX(pTile);
      const bx = tileCenterX(bTile);
      const actorX = ev.actor === 'player' ? px : bx;
      const targetX = ev.target === 'boss' ? bx : ev.target === 'player' ? px : actorX;
      const charMidY = groundY - 62;

      if (ev.kind === 'attack') {
        const tiles = ev.tiles ?? [];
        const tgtTile = ev.target === 'boss' ? bTile : pTile;
        const hitTarget = tiles.length === 0 || tiles.includes(tgtTile);
        const impactX = hitTarget
          ? ev.target === 'boss'
            ? bx
            : px
          : tileCenterX(tiles[tiles.length - 1]);
        const midTilesX =
          tiles.length > 0
            ? (tileCenterX(Math.min(...tiles)) + tileCenterX(Math.max(...tiles))) / 2
            : impactX;

        const color = ev.element
          ? ELEMENT_COLORS[ev.element]
          : ev.actor === 'boss'
            ? cur.bossPhase === 2
              ? '#E65C65'
              : '#7DD3FC'
            : '#E2E8F0';
        if (ev.actionId === 'thunder_strike' || ev.actionId === 'arcane_quickcast') {
          const strikeX =
            ev.actionId === 'thunder_strike' && tiles.length > 0 ? midTilesX : impactX;
          spawnSlash('thunder', strikeX, 0, strikeX, groundY, tiles, pFacing, '#F8D46B', 0.46);
          spawnParticles(strikeX, groundY - 24, 30, '#F8D46B', 130, 340, 140, true);
          spawnCrack(strikeX, '#F8D46B', 82);
          sim.trauma = Math.min(1, sim.trauma + 0.44);
        } else if (ev.actionId === 'fireball' || ev.actionId === 'stormfire_weave') {
          spawnSlash('fire', px, charMidY, impactX, charMidY, tiles, pFacing, '#F97352', 0.36);
          spawnParticles(impactX, charMidY, 22, '#F97352', 80, 220, -40, false);
          if (ev.actionId === 'stormfire_weave') {
            spawnParticles(impactX, charMidY, 16, '#F8D46B', 100, 260, 20, true);
          }
        } else if (ev.actionId === 'water_surge') {
          spawnSlash('water', px, groundY - 30, impactX, groundY - 30, tiles, pFacing, '#5BC4F5', 0.38);
          spawnParticles(impactX, groundY - 34, 20, '#5BC4F5', 70, 200, 160, false);
        } else if (ev.actionId === 'gale_blade' || ev.actionId === 'blink_gale_flash') {
          spawnSlash('wind', px, charMidY, impactX, charMidY, tiles, pFacing, '#71E8BC', 0.34);
          spawnParticles(impactX, charMidY, 18, '#71E8BC', 100, 260, 0, true);
        } else if (ev.actionId === 'earth_spike') {
          spawnSlash('earth', px, groundY, impactX, groundY, tiles, pFacing, '#D6A469', 0.4);
          spawnParticles(impactX, groundY - 20, 20, '#D6A469', 80, 220, 320, false);
          spawnCrack(impactX, '#D6A469', 74);
        } else if (ev.actionId === 'gravity_wave') {
          spawnSlash('gravity_pull', px, charMidY, impactX, charMidY, tiles, pFacing, '#A78BFA', 0.42);
          spawnParticles(impactX, charMidY, 20, '#A78BFA', 70, 210, 0, true);
        } else if (ev.actionId === 'savage_charge_rush') {
          spawnSlash('charge', bx, groundY - 40, impactX, groundY - 40, tiles, bFacing, '#E65C65', 0.44);
          spawnParticles(bx, groundY - 20, 26, '#E65C65', 110, 300, 210, true);
          spawnCrack(impactX, '#E65C65', 86);
          sim.trauma = Math.min(1, sim.trauma + 0.46);
        } else if (ev.actionId === 'chain_hook_pull') {
          spawnSlash('chain_hook', bx, charMidY, impactX, charMidY, tiles, bFacing, '#94A3B8', 0.46);
          spawnParticles(impactX, charMidY, 20, '#CBD5E1', 90, 250, 140, true);
          sim.trauma = Math.min(1, sim.trauma + 0.32);
        } else if (ev.actionId === 'arrow_rain_fall') {
          spawnSlash('arrow_rain', bx, 0, midTilesX, groundY, tiles, bFacing, '#7DD3FC', 0.5);
          for (const t of tiles) {
            spawnParticles(tileCenterX(t), groundY - 18, 10, '#7DD3FC', 80, 210, 180, true);
          }
          sim.trauma = Math.min(1, sim.trauma + 0.35);
        } else if (
          ev.actionId === 'axe_whirlwind' ||
          ev.actionId === 'execution_stomp' ||
          ev.actionId === 'shield_quake' ||
          ev.actionId === 'champion_frost_tempest'
        ) {
          const wCol =
            ev.actionId === 'shield_quake' || ev.actionId === 'champion_frost_tempest'
              ? '#7DD3FC'
              : '#F97352';
          spawnSlash('whirlwind', bx, charMidY, bx, charMidY, tiles, bFacing, wCol, 0.5);
          spawnParticles(bx, charMidY, 32, wCol, 120, 330, 100, true);
          spawnCrack(bx, wCol, 100);
          sim.trauma = Math.min(1, sim.trauma + 0.48);
        } else if (ev.actionId === 'valhalla_judgment_cleave') {
          spawnSlash('boss_axe', bx, charMidY - 18, impactX, charMidY, tiles, bFacing, '#F8D46B', 0.54);
          spawnParticles(bx + bFacing * 72, charMidY, 38, '#F8D46B', 130, 360, 110, true);
          spawnParticles(bx + bFacing * 72, charMidY, 22, '#E65C65', 110, 300, 150, true);
          spawnCrack(bx + bFacing * 84, '#F8D46B', 120);
          sim.trauma = Math.min(1, sim.trauma + 0.6);
        } else if (ev.actionId === 'feather_recall') {
          spawnSlash('feather_beam', bx, charMidY - 24, impactX, charMidY, tiles, bFacing, '#F8D46B', 0.5);
          for (const t of tiles) {
            spawnParticles(tileCenterX(t), charMidY, 9, '#F8D46B', 90, 230, 0, true);
          }
          sim.trauma = Math.min(1, sim.trauma + 0.4);
        } else if (ev.actionId === 'abyss_rift_blast' || ev.actionId === 'void_rift_tear') {
          spawnSlash(
            'void_rift_boom',
            bx,
            charMidY,
            midTilesX,
            groundY,
            tiles.length > 0 ? tiles : [tgtTile],
            bFacing,
            '#C084FC',
            0.5
          );
          for (const t of tiles.slice(0, 4)) {
            spawnParticles(tileCenterX(t), groundY - 34, 10, '#C084FC', 70, 210, -20, true);
          }
          sim.trauma = Math.min(1, sim.trauma + 0.42);
        } else if (ev.actionId === 'abyss_position_swap') {
          spawnSlash('void_swap', px, charMidY, bx, charMidY, tiles, bFacing, '#C084FC', 0.52);
          spawnParticles(px, charMidY, 20, '#C084FC', 80, 220, -20, true);
          spawnParticles(bx, charMidY, 20, '#C084FC', 80, 220, -20, true);
        } else if (ev.actor === 'boss') {
          spawnSlash('boss_axe', bx, charMidY - 12, impactX, charMidY, tiles, bFacing, color, 0.38);
          spawnParticles(bx + bFacing * 56, charMidY, 20, color, 95, 260, 140, true);
          if (
            ev.actionId === 'northern_cleave_strike' ||
            ev.actionId === 'crag_smash' ||
            ev.actionId === 'guillotine_drop' ||
            ev.actionId === 'valhalla_echo_slash' ||
            ev.actionId === 'champion_frost_leap'
          ) {
            spawnCrack(bx + bFacing * 70, color, 94);
          }
        } else {
          const isHeavyBlade =
            ev.actionId === 'arcane_greatslash' ||
            ev.actionId === 'poise_earthshatter' ||
            ev.actionId === 'fatal_riposte';
          spawnSlash('sword', px, charMidY, impactX, charMidY, tiles, pFacing, color, isHeavyBlade ? 0.42 : 0.32);
          spawnParticles(px + pFacing * 48, charMidY, isHeavyBlade ? 24 : 15, color, 90, 260, 120, true);
          if (isHeavyBlade) {
            spawnCrack(impactX, color, 82);
          }
        }
      } else if (ev.kind === 'trap_detonate') {
        const detTiles = ev.tiles && ev.tiles.length > 0 ? ev.tiles : [ev.toTile ?? pTile];
        const tx =
          ev.toTile !== undefined
            ? tileCenterX(ev.toTile)
            : (tileCenterX(Math.min(...detTiles)) + tileCenterX(Math.max(...detTiles))) / 2;
        if (ev.actionId === 'valhalla_sky_call') {
          spawnSlash('pillar_drop', tx, 0, tx, groundY, detTiles, 1, '#F8D46B', 0.54);
          spawnParticles(tx, groundY - 26, 26, '#F8D46B', 110, 320, 160, true);
          spawnCrack(tx, '#F8D46B', 90);
          if (!hasPillarHit) {
            spawnText(tx, groundY - 144 - bTextOffset, ev.label, '#F8D46B', 1.15);
            bTextOffset += 26;
          }
        } else if (ev.actionId === 'valhalla_echo_slash') {
          spawnSlash('echo_slash', tx, charMidY, tx, charMidY, detTiles, bFacing, '#E65C65', 0.52);
          for (const t of detTiles.slice(0, 4)) {
            spawnParticles(tileCenterX(t), charMidY, 12, '#F8D46B', 100, 290, 80, true);
            spawnParticles(tileCenterX(t), charMidY, 10, '#E65C65', 90, 260, 100, true);
          }
          if (!hasEchoHit) {
            spawnText(tx, groundY - 146 - bTextOffset, ev.label, '#FDE68A', 1.18);
            bTextOffset += 26;
          }
        } else if (ev.actionId === 'void_rift_tear' || ev.label.includes('裂隙')) {
          spawnSlash('void_rift_boom', tx, groundY, tx, groundY, detTiles, 1, '#C084FC', 0.52);
          for (const t of detTiles.slice(0, 4)) {
            spawnParticles(tileCenterX(t), groundY - 30, 14, '#C084FC', 90, 270, -20, true);
          }
          if (!hasRiftHit) {
            spawnText(tx, groundY - 142 - bTextOffset, ev.label, '#D8B4FE', 1.14);
            bTextOffset += 26;
          }
        } else if (ev.label.includes('酸')) {
          spawnSlash('acid_boom', tx, groundY, tx, groundY, detTiles, 1, '#34D399', 0.48);
          for (const t of detTiles.slice(0, 4)) {
            spawnParticles(tileCenterX(t), groundY - 22, 12, '#34D399', 70, 220, 160, false);
          }
          spawnText(tx, groundY - 142 - bTextOffset, ev.label, '#6EE7B7', 1.12);
          bTextOffset += 26;
        } else if (ev.actor === 'boss' || ev.label.includes('绊索')) {
          spawnSlash('frost_blast', tx, groundY, tx, groundY, detTiles, 1, '#7DD3FC', 0.46);
          spawnParticles(tx, groundY - 26, 22, '#7DD3FC', 100, 290, 140, true);
          spawnText(tx, groundY - 142 - bTextOffset, ev.label, '#7DD3FC', 1.12);
          bTextOffset += 26;
        } else if (ev.actionId === 'frost_sigil') {
          spawnSlash('frost_blast', tx, groundY, tx, groundY, detTiles, 1, '#5BC4F5', 0.52);
          spawnParticles(tx, groundY - 28, 32, '#7DD3FC', 120, 340, 160, true);
          spawnCrack(tx, '#7DD3FC', 104);
          spawnText(tx, groundY - 146 - bTextOffset, ev.label, '#7DD3FC', 1.22);
          bTextOffset += 26;
        } else {
          spawnSlash('mine_boom', tx, groundY, tx, groundY, detTiles, 1, '#F97352', 0.5);
          spawnParticles(tx, groundY - 24, 30, '#F97352', 120, 330, 110, true);
          spawnCrack(tx, '#F97352', 90);
          spawnText(tx, groundY - 146 - bTextOffset, ev.label, '#F97352', 1.22);
          bTextOffset += 26;
        }
        sim.trauma = Math.min(1, sim.trauma + 0.46);
      } else if (ev.kind === 'trap_place') {
        const tx = ev.toTile ? tileCenterX(ev.toTile) : ev.actor === 'boss' ? bx : px;
        const col =
          ev.actor === 'boss'
            ? ev.label.includes('金羽') || ev.label.includes('石柱')
              ? '#F8D46B'
              : ev.label.includes('裂隙') || ev.label.includes('骨牢')
                ? '#C084FC'
                : ev.label.includes('酸')
                  ? '#34D399'
                  : '#7DD3FC'
            : ev.element === 'fire'
              ? '#F97352'
              : '#5BC4F5';
        spawnParticles(tx, groundY - 10, 14, col, 40, 120, -40);
        spawnText(tx, groundY - 90, ev.label, col, 0.92);
      } else if (ev.kind === 'pull') {
        spawnSlash('gravity_pull', px, charMidY, bx, charMidY, [], pFacing, '#C4B5FD', 0.42);
        spawnText(bx, groundY - 134 - bTextOffset, ev.label, '#C4B5FD', 1.0);
        bTextOffset += 24;
      } else if (ev.kind === 'vault') {
        if (ev.actionId === 'abyss_position_swap') {
          spawnSlash('void_swap', px, charMidY, bx, charMidY, ev.tiles ?? [], bFacing, '#C084FC', 0.55);
          spawnParticles(px, charMidY, 24, '#C084FC', 80, 240, -20, true);
          spawnParticles(bx, charMidY, 24, '#C084FC', 80, 240, -20, true);
          spawnText(bx, groundY - 136 - bTextOffset, ev.label, '#D8B4FE', 1.1);
          bTextOffset += 24;
        } else {
          spawnParticles(px, charMidY, 22, '#7DD3FC', 90, 240, 0, true);
          spawnText(px, groundY - 122 - pTextOffset, ev.label, '#A5B4FC', 1.05);
          pTextOffset += 24;
        }
      } else if (ev.kind === 'counter_blast') {
        spawnSlash('stagger', px, charMidY, bx, charMidY, [], pFacing, '#D6A469', 0.48);
        spawnParticles(bx, charMidY, 30, '#D6A469', 140, 360, 200, true);
        spawnCrack(bx, '#D6A469', 82);
        spawnText(bx, groundY - 150 - bTextOffset, ev.label, '#F8D46B', 1.25);
        bTextOffset += 26;
      } else if (ev.kind === 'quickcast' || ev.kind === 'bonus_draw') {
        spawnText(px, groundY - 132 - pTextOffset, ev.label, '#F8D46B', 1.05);
        pTextOffset += 24;
      } else if (ev.kind === 'hit') {
        const isBossTarget = ev.target === 'boss';
        if (isBossTarget) {
          sim.bossHitFlash = 0.16;
          spawnText(
            bx,
            groundY - 160 - bTextOffset,
            ev.label,
            ev.heavy ? '#F8D46B' : '#F8FAFC',
            ev.heavy ? 1.28 : 1.05
          );
          bTextOffset += 26;
        } else {
          sim.playerHitFlash = 0.16;
          spawnText(
            px,
            groundY - 126 - pTextOffset,
            ev.label,
            '#F87171',
            ev.heavy ? 1.25 : 1.05
          );
          pTextOffset += 26;
        }
        spawnParticles(
          targetX,
          charMidY,
          ev.heavy ? 28 : 14,
          ev.element ? ELEMENT_COLORS[ev.element] : isBossTarget ? '#F8D46B' : '#F87171',
          110,
          320,
          210,
          true
        );
        sim.trauma = Math.min(1, sim.trauma + (ev.heavy ? 0.55 : 0.25));
      } else if (ev.kind === 'parry') {
        spawnSlash('parry', px + pFacing * 28, charMidY, px + pFacing * 28, charMidY, [], pFacing, '#F8D46B', 0.5);
        spawnParticles(px + pFacing * 28, charMidY, 42, '#F8D46B', 160, 440, 120, true);
        spawnText(px, groundY - 134 - pTextOffset, ev.label, '#F8D46B', 1.32);
        pTextOffset += 28;
      } else if (ev.kind === 'stagger') {
        const isBossT = ev.target === 'boss';
        const sx = isBossT ? bx : px;
        spawnSlash('stagger', sx, charMidY, sx, charMidY, [], 1, '#F59E0B', 0.56);
        spawnParticles(sx, charMidY, 44, '#F59E0B', 140, 420, 180, true);
        spawnCrack(sx, '#FBBF24', 94);
        spawnText(sx, groundY - 172 - (isBossT ? bTextOffset : pTextOffset), ev.label, '#FBBF24', 1.35);
        if (isBossT) bTextOffset += 28;
        else pTextOffset += 28;
      } else if (ev.kind === 'wall_slam') {
        const isBossT = ev.target === 'boss';
        const wx = ev.toTile ? tileCenterX(ev.toTile) : targetX;
        const isBrazier = ev.element === 'fire';
        const wallCol = isBrazier ? '#F97352' : '#E05A47';
        spawnSlash('wall', wx, charMidY, wx, charMidY, [], 1, wallCol, 0.48);
        spawnParticles(wx, charMidY, isBrazier ? 42 : 32, wallCol, 130, 360, isBrazier ? 140 : 260, true);
        if (isBrazier) {
          spawnParticles(wx, charMidY - 12, 22, '#FDE68A', 90, 260, -60, false);
        }
        spawnCrack(wx, wallCol, 84);
        spawnText(wx, groundY - 152 - (isBossT ? bTextOffset : pTextOffset), ev.label, isBrazier ? '#FB923C' : '#F97352', 1.25);
        if (isBossT) bTextOffset += 26;
        else pTextOffset += 26;
      } else if (ev.kind === 'move' && ev.label.includes('冰面滑行')) {
        const isBossA = ev.actor === 'boss';
        const sx = ev.toTile ? tileCenterX(ev.toTile) : isBossA ? bx : px;
        spawnParticles(sx, groundY - 10, 18, '#BAE6FD', 70, 210, 80, true);
        spawnText(sx, groundY - 114 - (isBossA ? bTextOffset : pTextOffset), '冰面滑行 +1', '#7DD3FC', 0.96);
        if (isBossA) bTextOffset += 22;
        else pTextOffset += 22;
      } else if (ev.kind === 'heal') {
        spawnSlash('heal', px, groundY - 40, px, groundY - 40, [], 1, '#F5B951', 0.48);
        spawnParticles(px, groundY - 44, 22, '#F5B951', 40, 130, -90);
        spawnText(px, groundY - 128 - pTextOffset, ev.label, '#FCD34D', 1.18);
        pTextOffset += 24;
      } else if (ev.kind === 'dodge') {
        spawnParticles(px, charMidY, 12, '#7DD3FC', 60, 160, 20);
        spawnText(px, groundY - 126 - pTextOffset, ev.label, '#7DD3FC', 1.05);
        pTextOffset += 24;
      } else if (ev.kind === 'stance' && ev.amount) {
        const isBossA = ev.actor === 'boss';
        const sx = isBossA ? bx : px;
        spawnSlash('shield', sx, charMidY, sx, charMidY, [], 1, '#93C5FD', 0.36);
        spawnText(sx, groundY - 122 - (isBossA ? bTextOffset : pTextOffset), ev.label, '#93C5FD', 0.96);
        if (isBossA) bTextOffset += 24;
        else pTextOffset += 24;
      } else if (ev.kind === 'burn_tick' || ev.kind === 'curse_tick') {
        const isBossT = ev.target === 'boss';
        const tx = isBossT ? bx : px;
        const col = ev.kind === 'burn_tick' ? '#F97352' : '#C084FC';
        spawnParticles(tx, charMidY, 12, col, 40, 130, -70);
        spawnText(tx, groundY - 142 - (isBossT ? bTextOffset : pTextOffset), ev.label, col, 1.0);
        if (isBossT) bTextOffset += 24;
        else pTextOffset += 24;
      } else if (ev.kind === 'poise_recover') {
        const isBossA = ev.actor === 'boss';
        const tx = isBossA ? bx : px;
        spawnText(tx, groundY - 156 - (isBossA ? bTextOffset : pTextOffset), ev.label, '#A5F3FC', 0.94);
        if (isBossA) bTextOffset += 24;
        else pTextOffset += 24;
      } else if (ev.kind === 'enchant_gain' && ev.element) {
        spawnParticles(px, charMidY, 12, ELEMENT_COLORS[ev.element], 50, 140, -30);
      } else if (ev.kind === 'self_damage') {
        sim.playerHitFlash = 0.1;
        spawnParticles(px, charMidY, 14, '#F43F5E', 60, 180, 180, true);
        spawnText(px, groundY - 122 - pTextOffset, ev.label, '#FB7185', 1.02);
        pTextOffset += 22;
      } else if (ev.kind === 'transform') {
        sim.trauma = Math.min(1, sim.trauma + 0.72);
        sim.whiteFlash = 0.42;
        spawnSlash('stagger', px, charMidY, bx, charMidY, ev.tiles ?? [], pFacing, '#F43F5E', 0.62);
        spawnParticles(px, charMidY, 52, '#F43F5E', 140, 440, 110, true);
        spawnParticles(px, charMidY - 18, 28, '#FDE68A', 80, 260, -80, false);
        spawnCrack(px, '#F43F5E', 98);
        spawnText(px, groundY - 156 - pTextOffset, ev.label, '#FDE68A', 1.38);
        pTextOffset += 30;
      } else if (ev.kind === 'relic_forge') {
        spawnParticles(px, charMidY - 10, 24, '#F59E0B', 70, 220, -40, true);
        spawnText(px, groundY - 134 - pTextOffset, ev.label, '#FCD34D', 1.12);
        pTextOffset += 24;
      } else if (ev.kind === 'cross_place') {
        const cx = ev.toTile ? tileCenterX(ev.toTile) : px;
        spawnParticles(cx, groundY - 22, 22, '#34D399', 80, 220, 160, true);
        spawnCrack(cx, '#34D399', 58);
        spawnText(cx, groundY - 118, ev.label, '#6EE7B7', 1.05);
      } else if (ev.kind === 'cross_effect') {
        const cx = ev.toTile ? tileCenterX(ev.toTile) : bx;
        spawnSlash('thunder', cx, groundY - 140, cx, groundY, ev.tiles ?? [ev.toTile ?? bTile], 1, '#FDE68A', 0.46);
        spawnParticles(cx, charMidY, 24, '#F59E0B', 90, 260, 140, true);
        spawnText(cx, groundY - 142 - bTextOffset, ev.label, '#FDE68A', 1.15);
        bTextOffset += 24;
      } else if (ev.kind === 'cross_break') {
        const cx = ev.toTile ? tileCenterX(ev.toTile) : px;
        spawnParticles(cx, groundY - 30, 26, '#F43F5E', 100, 280, 240, true);
        spawnText(cx, groundY - 124, ev.label, '#FDA4AF', 1.08);
      }
    }
  }, [vfxTriggerKey, vfxEvents]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(120, Math.floor(rect.height));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      simRef.current.width = w;
      simRef.current.height = h;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();

    const getFighterScale = (w: number, groundY: number) =>
      Math.min(1, Math.max(0.36, Math.min(w / 680, (groundY - 12) / 238)));

    const drawFighter = (
      ctx: CanvasRenderingContext2D,
      x: number,
      groundY: number,
      facing: Direction,
      isBoss: boolean,
      enemyId: EnemyId,
      alpha: number,
      enchants: ElementType[],
      shield: number,
      staggered: boolean,
      hitFlash: number,
      phase: 1 | 2,
      actionId: string | undefined,
      actionProg: number,
      time: number,
      silhouetteOverride: SilhouetteOverride | null = null,
      extra?: {
        isShadowCompanion?: boolean;
        airborne?: boolean;
        enraged?: boolean;
        heroId?: HeroId;
        transformed?: boolean;
      }
    ) => {
      const fScale = getFighterScale(simRef.current.width, groundY);
      ctx.save();
      if (fScale < 0.995) {
        ctx.translate(x, groundY);
        ctx.scale(fScale, fScale);
        ctx.translate(-x, -groundY);
      }
      drawStyle1Fighter({
        ctx,
        x,
        groundY,
        facing,
        isBoss,
        enemyId,
        alpha,
        enchants,
        shield,
        staggered,
        hitFlash,
        phase,
        actionId,
        actionProg,
        time,
        silhouetteOverride,
        isShadowCompanion: extra?.isShadowCompanion,
        airborne: extra?.airborne,
        enraged: extra?.enraged,
        heroId: extra?.heroId,
        transformed: extra?.transformed,
      });
      ctx.restore();
    };

    const tick = (now: number) => {
      const rawDt = Math.max(0, (now - lastTime) / 1000);
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      const sim = simRef.current;
      const cur = stateRef.current;

      const isHitstopped = sim.hitstopTimer > 0;
      if (isHitstopped) {
        sim.hitstopTimer = Math.max(0, sim.hitstopTimer - dt);
      }
      const simDt = isHitstopped ? dt * 0.06 : dt;
      sim.time += simDt;

      sim.trauma = Math.max(0, sim.trauma - dt * 1.9);
      sim.whiteFlash = Math.max(0, sim.whiteFlash - dt * 2.8);
      sim.playerHitFlash = Math.max(0, sim.playerHitFlash - dt);
      sim.bossHitFlash = Math.max(0, sim.bossHitFlash - dt);
      sim.impactFrameTimer = Math.max(0, sim.impactFrameTimer - dt);
      sim.screenSlashTimer = Math.max(0, sim.screenSlashTimer - dt);
      sim.letterboxTimer = Math.max(0, sim.letterboxTimer - dt);

      if (sim.cameraZoomHold > 0) {
        sim.cameraZoomHold = Math.max(0, sim.cameraZoomHold - dt);
      } else {
        sim.cameraZoomTarget = 1;
      }
      const zoomLerp = 1 - Math.exp(-dt * (sim.cameraZoomTarget > sim.cameraZoom ? 16 : 6.5));
      sim.cameraZoom += (sim.cameraZoomTarget - sim.cameraZoom) * zoomLerp;
      if (Math.abs(sim.cameraZoom - 1) < 0.001 && sim.cameraZoomTarget === 1) {
        sim.cameraZoom = 1;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = sim.width;
      const h = sim.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const shakeMag = sim.trauma * sim.trauma * 15;
      const shakeX = shakeMag > 0.2 ? (Math.random() * 2 - 1) * shakeMag : 0;
      const shakeY = shakeMag > 0.2 ? (Math.random() * 2 - 1) * shakeMag * 0.65 : 0;

      // Apply key-moment dynamic camera micro-zoom centered toward the focal impact point
      if (sim.cameraZoom > 1.001) {
        const fx = Math.max(w * 0.2, Math.min(w * 0.8, sim.cameraFocusX));
        const fy = Math.max(h * 0.25, Math.min(h * 0.78, sim.cameraFocusY));
        ctx.translate(fx + shakeX, fy + shakeY);
        ctx.scale(sim.cameraZoom, sim.cameraZoom);
        ctx.translate(-fx, -fy);
      } else {
        ctx.translate(shakeX, shakeY);
      }

      // Boss Phase 2 Atmospheric Sky Rift Overlay
      if (cur.bossPhase === 2) {
        const riftPulse = 0.22 + Math.sin(sim.time * 4.5) * 0.1;
        ctx.save();
        ctx.strokeStyle = `rgba(230, 92, 101, ${riftPulse})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(w * 0.28, 0);
        ctx.lineTo(w * 0.34, h * 0.16);
        ctx.lineTo(w * 0.31, h * 0.28);
        ctx.moveTo(w * 0.72, 0);
        ctx.lineTo(w * 0.67, h * 0.14);
        ctx.lineTo(w * 0.71, h * 0.26);
        ctx.stroke();
        ctx.restore();
      }

      // Subtle Diagonal Pale Moonlight / Phase-2 Crimson Shafts Slicing Across the Bridge
      {
        ctx.save();
        const beamCol =
          cur.bossPhase === 2 ? 'rgba(224, 92, 102,' : 'rgba(176, 212, 245,';
        for (let b = 0; b < 3; b++) {
          const sway = Math.sin(sim.time * 0.45 + b * 2.1) * 18;
          const bx = w * (0.24 + b * 0.27) + sway;
          const bw = 72 + b * 24;
          const bg = ctx.createLinearGradient(bx, 0, bx - 90, h * 0.78);
          bg.addColorStop(0, `${beamCol} ${0.055 - b * 0.008})`);
          bg.addColorStop(0.65, `${beamCol} ${0.024 - b * 0.004})`);
          bg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.moveTo(bx - bw * 0.4, 0);
          ctx.lineTo(bx + bw * 0.6, 0);
          ctx.lineTo(bx + bw * 0.2 - 110, h * 0.8);
          ctx.lineTo(bx - bw * 0.8 - 110, h * 0.8);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Pooled Blizzard Snow (accelerates & tilts along activeWind direction or Phase 2)
      const wind = cur.activeWind;
      const windDir = wind?.dir ?? 0;
      ctx.fillStyle = wind ? '#e0f2fe' : '#dcebfa';
      ctx.strokeStyle = wind ? '#bae6fd' : '#dcebfa';
      for (let i = 0; i < sim.snow.length; i++) {
        const s = sim.snow[i];
        if (windDir !== 0) {
          const speedMag = Math.abs(s.vx) * 4.2 + 120;
          s.x += windDir * speedMag * simDt;
          s.y += s.vy * simDt * 1.15;
          if (windDir < 0 && s.x < -24) s.x = w + 24;
          if (windDir > 0 && s.x > w + 24) s.x = -24;
        } else {
          s.x += s.vx * simDt * (cur.bossPhase === 2 ? 1.75 : 1);
          s.y += s.vy * simDt * (cur.bossPhase === 2 ? 1.45 : 1);
          if (s.x < -10) s.x = w + 10;
        }
        if (s.y > h + 10) {
          s.y = -10;
          s.x = Math.random() * (w + 180) - 90;
        }
        ctx.globalAlpha = wind ? Math.min(0.82, s.alpha * 1.35) : s.alpha;
        if (windDir !== 0 || (cur.bossPhase === 2 && i % 3 === 0)) {
          ctx.lineWidth = windDir !== 0 ? Math.max(1, s.r * 0.85) : s.r * 0.8;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          const streakX = windDir !== 0 ? -windDir * (14 + s.r * 6) : 8;
          const streakY = windDir !== 0 ? -3.5 : -4;
          ctx.lineTo(s.x + streakX, s.y + streakY);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      const { padX, tileW, tileH, groundY, tileCenterX } = getTileGeometry(w, h);
      const enemyId: EnemyId = cur.boss.enemyId ?? 'northern_champion';
      const bounds = getTerrainBounds(cur.terrain);
      const activeIceSet = getActiveIceTileSet(cur.terrain, cur.bossPhase);
      const hasCollapsedCliff = bounds.minTile > ARENA_MIN_TILE || bounds.maxTile < ARENA_MAX_TILE;

      // Directional Blizzard Wind Ribbons across the Upper Arena Sky
      if (windDir !== 0) {
        ctx.save();
        for (let g = 0; g < 6; g++) {
          const laneY = 38 + ((g * 47) % Math.max(80, groundY - 82));
          const span = w + 260;
          const travel = ((sim.time * (290 + g * 38) + g * 210) % span);
          const gx = windDir > 0 ? travel - 130 : w + 130 - travel;
          const glen = 95 + (g % 3) * 42;
          const grad = ctx.createLinearGradient(gx - windDir * glen, laneY, gx, laneY);
          grad.addColorStop(0, 'rgba(186, 230, 253, 0)');
          grad.addColorStop(0.65, 'rgba(186, 230, 253, 0.22)');
          grad.addColorStop(1, 'rgba(224, 242, 254, 0.04)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = g % 2 === 0 ? 1.8 : 1.1;
          ctx.beginPath();
          ctx.moveTo(gx - windDir * glen, laneY - 3);
          ctx.quadraticCurveTo(gx - windDir * glen * 0.45, laneY + 4, gx, laneY);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Danger tiles & Attack preview tiles (with dedicated Boss Echo danger tracking)
      const dangerBeatsByTile = new Map<number, number[]>();
      const echoBeatsByTile = new Map<number, number[]>();
      const playerPreviewSet = new Set<number>();

      if (cur.playback) {
        for (const ev of cur.playback.beat.events) {
          if (ev.kind === 'attack' && ev.tiles) {
            if (ev.actor === 'boss') {
              ev.tiles.forEach((t) => dangerBeatsByTile.set(t, [cur.playback!.beat.beatIndex + 1]));
            } else {
              ev.tiles.forEach((t) => playerPreviewSet.add(t));
            }
          } else if (ev.kind === 'trap_detonate' && ev.actionId === 'valhalla_echo_slash' && ev.tiles) {
            ev.tiles.forEach((t) => {
              dangerBeatsByTile.set(t, [cur.playback!.beat.beatIndex + 1]);
              echoBeatsByTile.set(t, [cur.playback!.beat.beatIndex + 1]);
            });
          }
        }
      } else if (cur.ghostPreview) {
        cur.ghostPreview.bossDangerTiles.forEach((t) =>
          dangerBeatsByTile.set(t, [cur.ghostPreview!.beatIndex + 1])
        );
        cur.ghostPreview.echoDangerTiles?.forEach((t) =>
          echoBeatsByTile.set(t, [cur.ghostPreview!.beatIndex + 1])
        );
        cur.ghostPreview.companionDangerTiles?.forEach((t) => {
          const arr = dangerBeatsByTile.get(t) ?? [];
          if (!arr.includes(cur.ghostPreview!.beatIndex + 1)) arr.push(cur.ghostPreview!.beatIndex + 1);
          dangerBeatsByTile.set(t, arr);
        });
        cur.ghostPreview.playerAttackTiles.forEach((t) => playerPreviewSet.add(t));
      } else {
        for (const p of cur.allBeatPreviews) {
          p.bossDangerTiles.forEach((t) => {
            const arr = dangerBeatsByTile.get(t) ?? [];
            if (!arr.includes(p.beatIndex + 1)) arr.push(p.beatIndex + 1);
            dangerBeatsByTile.set(t, arr);
          });
          p.echoDangerTiles?.forEach((t) => {
            const arr = echoBeatsByTile.get(t) ?? [];
            if (!arr.includes(p.beatIndex + 1)) arr.push(p.beatIndex + 1);
            echoBeatsByTile.set(t, arr);
          });
          p.companionDangerTiles?.forEach((t) => {
            const arr = dangerBeatsByTile.get(t) ?? [];
            if (!arr.includes(p.beatIndex + 1)) arr.push(p.beatIndex + 1);
            dangerBeatsByTile.set(t, arr);
          });
        }
      }

      const aimHighlightTiles = new Set<number>();
      if (cur.aimOverlay && !cur.playback) {
        if (cur.aimOverlay.kind === 'thunder') {
          getThunderTiles(cur.aimOverlay.targetTile, bounds).forEach((t) =>
            aimHighlightTiles.add(t)
          );
        } else if (
          cur.aimOverlay.kind === 'frost_sigil' ||
          cur.aimOverlay.kind === 'gale_vortex_sigil' ||
          cur.aimOverlay.kind === 'cross_place' ||
          cur.aimOverlay.kind === 'divine_retribution'
        ) {
          getFrostSigilBlastTiles(cur.aimOverlay.targetTile, bounds).forEach((t) =>
            aimHighlightTiles.add(t)
          );
        } else {
          aimHighlightTiles.add(cur.aimOverlay.targetTile);
        }
      }

      // Drifting Cold Ground Mist along the Frozen Bridge Horizon
      {
        const mistTint =
          cur.bossPhase === 2 ? 'rgba(218, 104, 118,' : 'rgba(156, 196, 232,';
        for (let m = 0; m < 3; m++) {
          const drift = ((sim.time * (18 + m * 9) + m * 310) % (w + 380)) - 190;
          const my = groundY - 12 - m * 20;
          const mh = 34 + m * 16;
          const mg = ctx.createRadialGradient(w - drift, my, 18, w - drift, my, 240 + m * 60);
          mg.addColorStop(0, `${mistTint} ${0.09 - m * 0.018})`);
          mg.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = mg;
          ctx.fillRect(0, my - mh, w, mh * 2);
        }
      }

      // Draw 9-Tile Gothic Stone Deck with Beveled Rim (narrowed cleanly on Collapsed Cliffs)
      const deckLeftX = padX + (bounds.minTile - 1) * tileW;
      const deckSpanW = (bounds.maxTile - bounds.minTile + 1) * tileW;
      ctx.fillStyle = 'rgba(6, 9, 15, 0.94)';
      ctx.fillRect(deckLeftX - 8, groundY - 5, deckSpanW + 16, tileH + 14);
      ctx.fillStyle = 'rgba(12, 18, 28, 0.92)';
      ctx.fillRect(deckLeftX - 6, groundY - 4, deckSpanW + 12, tileH + 10);
      ctx.strokeStyle =
        cur.bossPhase === 2 ? 'rgba(224, 90, 71, 0.38)' : 'rgba(154, 182, 212, 0.34)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(deckLeftX - 6, groundY - 4, deckSpanW + 12, tileH + 10);
      // Crisp frozen top bevel highlight along the playable bridge ledge
      ctx.fillStyle =
        cur.bossPhase === 2 ? 'rgba(248, 165, 165, 0.22)' : 'rgba(196, 226, 250, 0.22)';
      ctx.fillRect(deckLeftX - 5, groundY - 4, deckSpanW + 10, 1.5);

      // Per-tile landing beats map for intuitive movement visualization during planning
      const playerLandBeats = new Map<number, number[]>();
      const bossLandBeats = new Map<number, number[]>();
      if (!cur.playback && cur.turnForecast) {
        for (const bf of cur.turnForecast.perBeat) {
          if (bf.playerPosAfter !== cur.player.pos || bf.playerPosBefore !== bf.playerPosAfter) {
            const arr = playerLandBeats.get(bf.playerPosAfter) ?? [];
            arr.push(bf.beatIndex + 1);
            playerLandBeats.set(bf.playerPosAfter, arr);
          }
          if (bf.bossPosAfter !== cur.boss.pos || bf.bossPosBefore !== bf.bossPosAfter) {
            const arr = bossLandBeats.get(bf.bossPosAfter) ?? [];
            arr.push(bf.beatIndex + 1);
            bossLandBeats.set(bf.bossPosAfter, arr);
          }
        }
      }

      const formatBeatTags = (prefix: string, nums: number[]): string => {
        if (nums.length === 1) return `${prefix}P${nums[0]}`;
        const contiguous = nums.every((n, i) => i === 0 || n === nums[i - 1] + 1);
        return contiguous
          ? `${prefix}P${nums[0]}-${nums[nums.length - 1]}`
          : `${prefix}P${nums.join(',')}`;
      };

      const drawBrazierPillar = (edgeX: number, side: -1 | 1) => {
        const flicker = Math.sin(sim.time * 13 + side * 2.1) * 2.5;
        const bx = edgeX + side * 6;
        const bowlY = groundY - 26;
        ctx.save();
        // Ambient warm radial firelight
        const glow = ctx.createRadialGradient(bx, bowlY - 14, 4, bx, bowlY - 12, 46);
        glow.addColorStop(0, 'rgba(251, 146, 60, 0.55)');
        glow.addColorStop(0.55, 'rgba(239, 68, 68, 0.22)');
        glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(bx, bowlY - 12, 46, 0, Math.PI * 2);
        ctx.fill();

        // Forged iron pedestal & bowl
        ctx.fillStyle = '#1e2532';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.4;
        ctx.fillRect(bx - 4, bowlY + 4, 8, 28);
        ctx.beginPath();
        ctx.moveTo(bx - 12, bowlY - 4);
        ctx.lineTo(bx + 12, bowlY - 4);
        ctx.lineTo(bx + 8, bowlY + 6);
        ctx.lineTo(bx - 8, bowlY + 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Animated layered flame tongue
        ctx.fillStyle = '#F97352';
        ctx.beginPath();
        ctx.moveTo(bx - 9, bowlY - 4);
        ctx.quadraticCurveTo(bx - 7, bowlY - 20, bx + flicker * 0.4, bowlY - 30 - Math.abs(flicker));
        ctx.quadraticCurveTo(bx + 7, bowlY - 20, bx + 9, bowlY - 4);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.moveTo(bx - 4.5, bowlY - 4);
        ctx.quadraticCurveTo(bx - 3, bowlY - 14, bx + flicker * 0.2, bowlY - 21);
        ctx.quadraticCurveTo(bx + 3, bowlY - 14, bx + 4.5, bowlY - 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      for (let tile = ARENA_MIN_TILE; tile <= ARENA_MAX_TILE; tile++) {
        const tx = padX + (tile - 1) * tileW;
        const isCompactTile = tileW < 64;
        const maxLabelW = Math.max(20, tileW - 6);
        const isCollapsed = tile < bounds.minTile || tile > bounds.maxTile;

        if (isCollapsed) {
          // Recessed fissured snow-cliff abyss for collapsed tiles (Tile 1 / Tile 9)
          ctx.save();
          ctx.fillStyle = 'rgba(4, 7, 13, 0.88)';
          ctx.fillRect(tx + 2, groundY + 4, tileW - 4, tileH - 4);
          ctx.strokeStyle = 'rgba(71, 85, 105, 0.28)';
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(tx + 3, groundY + 4, tileW - 6, tileH - 6);
          ctx.setLineDash([]);

          // Jagged chasm fracture lines
          ctx.strokeStyle = 'rgba(100, 116, 139, 0.34)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(tx + 8, groundY + 14);
          ctx.lineTo(tx + tileW * 0.45, groundY + tileH * 0.48);
          ctx.lineTo(tx + tileW - 10, groundY + tileH - 12);
          ctx.moveTo(tx + tileW - 12, groundY + 16);
          ctx.lineTo(tx + tileW * 0.52, groundY + tileH * 0.52);
          ctx.stroke();

          ctx.font = isCompactTile
            ? '600 9px "Noto Sans SC", sans-serif'
            : '600 10px "Noto Sans SC", sans-serif';
          ctx.fillStyle = 'rgba(148, 163, 184, 0.58)';
          ctx.textAlign = 'center';
          ctx.fillText(isCompactTile ? '雪崖' : '坍塌雪崖', tx + tileW / 2, groundY + tileH * 0.44, maxLabelW);

          ctx.font = '600 11px "JetBrains Mono", monospace';
          ctx.fillStyle = 'rgba(100, 116, 139, 0.45)';
          ctx.fillText(`×${tile}`, tx + tileW / 2, groundY + tileH - 10);
          ctx.restore();
          continue;
        }

        const isWallEdge = tile === bounds.minTile || tile === bounds.maxTile;
        const isIceTile = activeIceSet.has(tile);
        const isBrazier = isBrazierTile(cur.terrain, tile);
        const dangerBeats = dangerBeatsByTile.get(tile);
        const echoBeats = echoBeatsByTile.get(tile);
        const isEchoDanger = Boolean(echoBeats && echoBeats.length > 0);
        const isDanger = Boolean(dangerBeats && dangerBeats.length > 0);
        const isPlayerAtk = playerPreviewSet.has(tile);
        const isAimTarget = aimHighlightTiles.has(tile);
        const isLegalAim = cur.aimOverlay?.legalTiles?.includes(tile) ?? false;
        const isHovered = hoveredTileRef.current === tile && Boolean(cur.aimOverlay);
        const isPlayerStanding = !cur.playback && cur.player.pos === tile;
        const isBossStanding = !cur.playback && cur.boss.pos === tile;
        const pLand = playerLandBeats.get(tile);
        const bLand = bossLandBeats.get(tile);

        ctx.fillStyle = isWallEdge ? 'rgba(21, 27, 38, 0.95)' : 'rgba(16, 22, 33, 0.92)';
        ctx.fillRect(tx + 2, groundY, tileW - 4, tileH);

        // Glacial Icy Tile surface sheen + diagonal crystal glints
        if (isIceTile) {
          const iceGrad = ctx.createLinearGradient(tx + 2, groundY, tx + tileW - 2, groundY + tileH);
          iceGrad.addColorStop(0, 'rgba(125, 211, 252, 0.28)');
          iceGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.14)');
          iceGrad.addColorStop(1, 'rgba(186, 230, 253, 0.24)');
          ctx.fillStyle = iceGrad;
          ctx.fillRect(tx + 2, groundY, tileW - 4, tileH);

          ctx.save();
          ctx.beginPath();
          ctx.rect(tx + 2, groundY, tileW - 4, tileH);
          ctx.clip();
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.34)';
          ctx.lineWidth = 1.4;
          for (let s = -1; s <= 2; s++) {
            const sx = tx + s * (tileW * 0.44);
            ctx.beginPath();
            ctx.moveTo(sx, groundY + tileH);
            ctx.lineTo(sx + tileW * 0.38, groundY);
            ctx.stroke();
          }
          ctx.restore();

          ctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
          ctx.fillRect(tx + 2, groundY, tileW - 4, 2);
        }

        // Fire Brazier warm edge radiance on Tile 1 / Tile 9
        if (isBrazier) {
          const firePulse = 0.2 + Math.sin(sim.time * 9 + tile) * 0.06;
          const bGrad =
            tile === bounds.minTile
              ? ctx.createLinearGradient(tx + 2, groundY, tx + tileW - 2, groundY)
              : ctx.createLinearGradient(tx + tileW - 2, groundY, tx + 2, groundY);
          bGrad.addColorStop(0, `rgba(249, 115, 82, ${firePulse + 0.18})`);
          bGrad.addColorStop(1, 'rgba(249, 115, 82, 0.03)');
          ctx.fillStyle = bGrad;
          ctx.fillRect(tx + 2, groundY, tileW - 4, tileH);
        }

        ctx.fillStyle = 'rgba(203, 213, 225, 0.08)';
        ctx.fillRect(tx + 3, groundY + 1, tileW - 6, 2);

        if (isPlayerStanding) {
          ctx.fillStyle = 'rgba(212, 175, 106, 0.16)';
          ctx.fillRect(tx + 2, groundY, tileW - 4, tileH);
        } else if (isBossStanding) {
          ctx.fillStyle =
            cur.bossPhase === 2 ? 'rgba(224, 90, 71, 0.18)' : 'rgba(125, 211, 252, 0.16)';
          ctx.fillRect(tx + 2, groundY, tileW - 4, tileH);
        }

        if (isDanger) {
          const pulse = 0.25 + Math.sin(sim.time * 6) * 0.07;
          ctx.fillStyle = isEchoDanger
            ? `rgba(220, 38, 38, ${cur.ghostPreview || cur.playback ? pulse + 0.24 : pulse + 0.12})`
            : `rgba(224, 90, 71, ${cur.ghostPreview || cur.playback ? pulse + 0.18 : pulse})`;
          ctx.fillRect(tx + 2, groundY, tileW - 4, tileH);
          ctx.fillStyle = isEchoDanger ? '#F8D46B' : 'rgba(248, 113, 113, 0.85)';
          ctx.fillRect(tx + 2, groundY, tileW - 4, 3);
          if (isEchoDanger) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(tx + 2, groundY, tileW - 4, tileH);
            ctx.clip();
            ctx.strokeStyle = 'rgba(248, 212, 107, 0.34)';
            ctx.lineWidth = 2;
            for (let s = -1; s <= 2; s++) {
              const sx = tx + s * (tileW * 0.42);
              ctx.beginPath();
              ctx.moveTo(sx, groundY + tileH);
              ctx.lineTo(sx + tileW * 0.34, groundY);
              ctx.stroke();
            }
            ctx.restore();
          }
        }

        if (isPlayerAtk) {
          ctx.fillStyle = 'rgba(212, 175, 106, 0.25)';
          ctx.fillRect(tx + 2, groundY, tileW - 4, tileH);
          ctx.fillStyle = '#F5C451';
          ctx.fillRect(tx + 2, groundY + tileH - 3, tileW - 4, 3);
        }

        if (isAimTarget && cur.aimOverlay) {
          const aimCol =
            cur.aimOverlay.kind === 'frost_sigil'
              ? '#5BC4F5'
              : cur.aimOverlay.kind === 'ember_mine'
                ? '#F97352'
                : cur.aimOverlay.kind === 'bulwark_stone_sigil'
                  ? '#C79B63'
                  : cur.aimOverlay.kind === 'gale_vortex_sigil' ||
                      cur.aimOverlay.kind === 'cross_place' ||
                      cur.aimOverlay.kind === 'cross_blink'
                    ? '#34D399'
                    : cur.aimOverlay.kind === 'divine_retribution'
                      ? '#F59E0B'
                      : '#F8D46B';
          ctx.strokeStyle = aimCol;
          ctx.lineWidth = 2;
          ctx.strokeRect(tx + 5, groundY + 4, tileW - 10, tileH - 8);
          ctx.fillStyle = `${aimCol}28`;
          ctx.fillRect(tx + 5, groundY + 4, tileW - 10, tileH - 8);
        } else if (isLegalAim && !cur.playback) {
          ctx.strokeStyle = 'rgba(212, 175, 106, 0.45)';
          ctx.lineWidth = 1;
          ctx.strokeRect(tx + 6, groundY + 6, tileW - 12, tileH - 12);
        }

        if (isHovered) {
          ctx.strokeStyle = '#FDE68A';
          ctx.lineWidth = 2;
          ctx.strokeRect(tx + 3, groundY + 2, tileW - 6, tileH - 4);
        }

        ctx.strokeStyle = isPlayerStanding
          ? 'rgba(212, 175, 106, 0.72)'
          : isBossStanding
            ? cur.bossPhase === 2
              ? 'rgba(248, 113, 113, 0.75)'
              : 'rgba(125, 211, 252, 0.7)'
            : isDanger
              ? 'rgba(248, 113, 113, 0.6)'
              : isIceTile
                ? 'rgba(125, 211, 252, 0.58)'
                : isBrazier
                  ? 'rgba(249, 115, 82, 0.55)'
                  : 'rgba(148, 163, 184, 0.24)';
        ctx.lineWidth = isPlayerStanding || isBossStanding || isIceTile ? 1.5 : 1;
        ctx.strokeRect(tx + 2, groundY, tileW - 4, tileH);

        // Outer Boundary Walls / Fire Braziers at playable minTile & maxTile
        if (tile === bounds.minTile) {
          ctx.fillStyle = isBrazier ? 'rgba(249, 115, 82, 0.85)' : 'rgba(224, 90, 71, 0.68)';
          ctx.fillRect(tx - 4, groundY - 52, 4, tileH + 56);
          if (isBrazier) drawBrazierPillar(tx - 2, -1);
        } else if (tile === bounds.maxTile) {
          ctx.fillStyle = isBrazier ? 'rgba(249, 115, 82, 0.85)' : 'rgba(224, 90, 71, 0.68)';
          ctx.fillRect(tx + tileW, groundY - 52, 4, tileH + 56);
          if (isBrazier) drawBrazierPillar(tx + tileW + 2, 1);
        }

        const isShortTile = tileH <= 44;
        // Tile Number (Bottom-left on short landscape tiles, centered otherwise)
        ctx.font = isShortTile
          ? '700 10px "JetBrains Mono", monospace'
          : isCompactTile
            ? '700 12px "JetBrains Mono", monospace'
            : '700 14px "JetBrains Mono", monospace';
        ctx.fillStyle = isPlayerStanding
          ? '#F8D46B'
          : isBossStanding
            ? '#BAE6FD'
            : isDanger
              ? '#FECACA'
              : isIceTile
                ? '#E0F2FE'
                : '#94A3B8';
        if (isShortTile) {
          ctx.textAlign = 'left';
          ctx.fillText(String(tile), tx + 6, groundY + tileH - 6);
          ctx.textAlign = 'center';
        } else {
          ctx.textAlign = 'center';
          ctx.fillText(String(tile), tx + tileW / 2, groundY + tileH - (isCompactTile ? 8 : 10));
        }

        // Persistent corner glyph for Ice / Brazier so danger overlays never obscure terrain type
        if (isIceTile && !isCompactTile && !isShortTile) {
          ctx.font = '700 9px "Noto Sans SC", sans-serif';
          ctx.fillStyle = '#7DD3FC';
          ctx.textAlign = 'left';
          ctx.fillText('冰', tx + 6, groundY + tileH - 10);
          ctx.textAlign = 'center';
        }
        if (isBrazier && !isCompactTile && !isShortTile) {
          ctx.font = '700 9px "Noto Sans SC", sans-serif';
          ctx.fillStyle = '#FB923C';
          ctx.textAlign = 'right';
          ctx.fillText('火', tx + tileW - 6, groundY + tileH - 10);
          ctx.textAlign = 'center';
        }

        // Top-center danger/aim/terrain indicator
        const topLabelY = groundY + (isShortTile ? 12 : isCompactTile ? 13 : 15);
        if (isDanger && dangerBeats) {
          ctx.font =
            isShortTile || isCompactTile
              ? '700 9px "JetBrains Mono", "Noto Sans SC", monospace'
              : '700 10px "JetBrains Mono", "Noto Sans SC", monospace';
          ctx.fillStyle = isEchoDanger ? '#FDE68A' : '#FCA5A5';
          const dangerText = isEchoDanger && echoBeats
            ? isCompactTile
              ? `残影${echoBeats.join('/')}`
              : `残影 ${echoBeats.map((b) => `P${b}`).join('/')}`
            : isCompactTile
              ? `危${dangerBeats.join('/')}`
              : `危 ${dangerBeats.map((b) => `P${b}`).join('/')}`;
          ctx.fillText(dangerText, tx + tileW / 2, topLabelY, maxLabelW);
        } else if (isAimTarget && cur.aimOverlay) {
          ctx.font =
            isShortTile || isCompactTile
              ? '600 9px "Noto Sans SC", sans-serif'
              : '600 10px "Noto Sans SC", sans-serif';
          ctx.fillStyle =
            cur.aimOverlay.kind === 'frost_sigil'
              ? '#7DD3FC'
              : cur.aimOverlay.kind === 'ember_mine'
                ? '#F97352'
                : cur.aimOverlay.kind === 'bulwark_stone_sigil'
                  ? '#D6A469'
                  : cur.aimOverlay.kind === 'gale_vortex_sigil' ||
                      cur.aimOverlay.kind === 'cross_place' ||
                      cur.aimOverlay.kind === 'cross_blink'
                    ? '#6EE7B7'
                    : cur.aimOverlay.kind === 'divine_retribution'
                      ? '#FCD34D'
                      : '#F8D46B';
          ctx.fillText(
            cur.aimOverlay.kind === 'frost_sigil'
              ? tile === cur.aimOverlay.targetTile
                ? isCompactTile ? '霜阵' : '凛霜阵心'
                : isCompactTile ? '溅射' : '溅射区'
              : cur.aimOverlay.kind === 'gale_vortex_sigil'
                ? tile === cur.aimOverlay.targetTile
                  ? isCompactTile ? '漩涡' : '漩涡阵心'
                  : isCompactTile ? '聚风' : '聚风区'
                : cur.aimOverlay.kind === 'cross_place'
                  ? tile === cur.aimOverlay.targetTile
                    ? isCompactTile ? '十字' : '立碑格'
                    : isCompactTile ? '光环' : '十字光环'
                  : cur.aimOverlay.kind === 'cross_blink'
                    ? isCompactTile ? '瞬移' : '瞬移落点'
                    : cur.aimOverlay.kind === 'divine_retribution'
                      ? tile === cur.aimOverlay.targetTile
                        ? isCompactTile ? '天罚' : '天罚中心'
                        : isCompactTile ? '圣雷' : '圣雷范围'
                      : cur.aimOverlay.kind === 'bulwark_stone_sigil'
                        ? isCompactTile ? '石阵' : '磐石壁垒'
                        : cur.aimOverlay.kind === 'sky_thunder_sigil'
                          ? isCompactTile ? '天雷' : '天雷阵心'
                          : cur.aimOverlay.kind === 'ember_mine'
                            ? isCompactTile ? '地雷' : '地雷点'
                            : isCompactTile ? '落雷' : '落雷区',
            tx + tileW / 2,
            topLabelY,
            maxLabelW
          );
        } else if (isBrazier) {
          ctx.font =
            isShortTile || isCompactTile
              ? '600 9px "Noto Sans SC", sans-serif'
              : '600 10px "Noto Sans SC", sans-serif';
          ctx.fillStyle = '#FB923C';
          ctx.fillText(isCompactTile ? '火盆' : '火盆·燃+2', tx + tileW / 2, topLabelY, maxLabelW);
        } else if (isIceTile) {
          ctx.font =
            isShortTile || isCompactTile
              ? '600 9px "Noto Sans SC", sans-serif'
              : '600 10px "Noto Sans SC", sans-serif';
          ctx.fillStyle = '#7DD3FC';
          ctx.fillText(isCompactTile ? '结冰' : '结冰·滑+1', tx + tileW / 2, topLabelY, maxLabelW);
        } else if (isWallEdge) {
          ctx.font =
            isShortTile || isCompactTile
              ? '500 9px "Noto Sans SC", sans-serif'
              : '500 10px "Noto Sans SC", sans-serif';
          ctx.fillStyle = 'rgba(224, 90, 71, 0.85)';
          ctx.fillText(
            hasCollapsedCliff
              ? isCompactTile ? '崖壁' : '雪崖边界'
              : isCompactTile ? '边界' : '边界壁',
            tx + tileW / 2,
            topLabelY,
            maxLabelW
          );
        }

        // Mid-tile (or bottom-right on short landscape tiles) position markers
        if (!cur.playback) {
          const midY = isShortTile ? groundY + tileH - 6 : groundY + tileH * 0.56;
          const midFont =
            isShortTile || isCompactTile
              ? '700 9px "JetBrains Mono", "Noto Sans SC", sans-serif'
              : '700 10px "JetBrains Mono", "Noto Sans SC", sans-serif';
          const shortRightX = tx + tileW - 6;
          const shortMaxW = Math.max(24, tileW - 24);
          if (pLand && bLand) {
            ctx.font = midFont;
            if (isShortTile) {
              ctx.textAlign = 'right';
              ctx.fillStyle = '#F8D46B';
              ctx.fillText(`我${pLand[0]}/敌${bLand[0]}`, shortRightX, midY, shortMaxW);
              ctx.textAlign = 'center';
            } else if (isCompactTile) {
              ctx.textAlign = 'center';
              ctx.fillStyle = '#F8D46B';
              ctx.fillText(`我${pLand[0]}/敌${bLand[0]}`, tx + tileW / 2, midY, maxLabelW);
            } else {
              ctx.textAlign = 'left';
              ctx.fillStyle = '#F8D46B';
              ctx.fillText(formatBeatTags('我', pLand), tx + 6, midY, tileW / 2 - 6);
              ctx.textAlign = 'right';
              ctx.fillStyle = '#7DD3FC';
              ctx.fillText(formatBeatTags('敌', bLand), tx + tileW - 6, midY, tileW / 2 - 6);
              ctx.textAlign = 'center';
            }
          } else if (pLand) {
            ctx.font = midFont;
            ctx.textAlign = isShortTile ? 'right' : 'center';
            ctx.fillStyle = '#F8D46B';
            ctx.fillText(
              isCompactTile ? formatBeatTags('我', pLand).replace('P', '') : formatBeatTags('我→', pLand),
              isShortTile ? shortRightX : tx + tileW / 2,
              midY,
              isShortTile ? shortMaxW : maxLabelW
            );
            ctx.textAlign = 'center';
          } else if (bLand) {
            ctx.font = midFont;
            ctx.textAlign = isShortTile ? 'right' : 'center';
            ctx.fillStyle = '#7DD3FC';
            ctx.fillText(
              isCompactTile ? formatBeatTags('敌', bLand).replace('P', '') : formatBeatTags('敌→', bLand),
              isShortTile ? shortRightX : tx + tileW / 2,
              midY,
              isShortTile ? shortMaxW : maxLabelW
            );
            ctx.textAlign = 'center';
          } else if (isPlayerStanding) {
            ctx.font =
              isShortTile || isCompactTile
                ? '600 9px "Noto Sans SC", sans-serif'
                : '600 10px "Noto Sans SC", sans-serif';
            ctx.textAlign = isShortTile ? 'right' : 'center';
            ctx.fillStyle = 'rgba(248, 212, 107, 0.9)';
            ctx.fillText(
              isShortTile || isCompactTile ? '我方' : '我方位置',
              isShortTile ? shortRightX : tx + tileW / 2,
              midY,
              isShortTile ? shortMaxW : maxLabelW
            );
            ctx.textAlign = 'center';
          } else if (isBossStanding) {
            ctx.font =
              isShortTile || isCompactTile
                ? '600 9px "Noto Sans SC", sans-serif'
                : '600 10px "Noto Sans SC", sans-serif';
            ctx.textAlign = isShortTile ? 'right' : 'center';
            ctx.fillStyle = 'rgba(186, 230, 253, 0.9)';
            ctx.fillText(
              isShortTile || isCompactTile ? '敌方' : '敌方位置',
              isShortTile ? shortRightX : tx + tileW / 2,
              midY,
              isShortTile ? shortMaxW : maxLabelW
            );
            ctx.textAlign = 'center';
          }
        }
      }

      // 4B. Render Active Ground Traps (凛霜法阵 & 炽炎地雷) + Persistent Impact Ground Cracks
      for (let i = 0; i < sim.cracks.length; i++) {
        const cr = sim.cracks[i];
        if (!cr.active) continue;
        cr.life -= simDt;
        if (cr.life <= 0) {
          cr.active = false;
          continue;
        }
        const a = Math.max(0, cr.life / cr.maxLife);
        ctx.save();
        ctx.globalAlpha = a * 0.78;
        ctx.strokeStyle = cr.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cr.x - cr.spread * 0.75, cr.y + 8);
        ctx.lineTo(cr.x - cr.spread * 0.3, cr.y + 2);
        ctx.lineTo(cr.x, cr.y + 10);
        ctx.lineTo(cr.x + cr.spread * 0.35, cr.y + 3);
        ctx.lineTo(cr.x + cr.spread * 0.78, cr.y + 9);
        ctx.moveTo(cr.x - cr.spread * 0.25, cr.y + 4);
        ctx.lineTo(cr.x - cr.spread * 0.48, cr.y + 18);
        ctx.moveTo(cr.x + cr.spread * 0.2, cr.y + 5);
        ctx.lineTo(cr.x + cr.spread * 0.44, cr.y + 19);
        ctx.stroke();
        ctx.restore();
      }

      const activeTraps = cur.playback
        ? cur.playback.progress >= 0.36
          ? cur.playback.beat.after.traps
          : cur.playback.beat.before.traps
        : cur.traps;
      for (const trap of activeTraps) {
        const cx = tileCenterX(trap.tile);
        const cy = groundY + tileH * 0.48;
        const echoTag = trap.echo ? '折纸·' : '';
        ctx.save();
        if (trap.echo) ctx.globalAlpha = 0.76;

        if (trap.kind === 'frost_sigil') {
          // Subtle 3-tile frost resonance band
          const blastTiles = getFrostSigilBlastTiles(trap.tile, bounds);
          const pulse = 0.65 + Math.sin(sim.time * 5.2) * 0.35;
          for (const bt of blastTiles) {
            const btx = padX + (bt - 1) * tileW;
            ctx.fillStyle = `rgba(91, 196, 245, ${0.11 * pulse})`;
            ctx.fillRect(btx + 3, groundY + 1, tileW - 6, tileH - 2);
          }

          const rot = sim.time * 1.6;
          ctx.translate(cx, cy);
          ctx.strokeStyle = '#5BC4F5';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, tileW * 0.36, 16, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.rotate(rot * 0.35);
          ctx.strokeStyle = '#BAE6FD';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(-12, -12, 24, 24);
          ctx.rotate(Math.PI / 4);
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.7)';
          ctx.strokeRect(-10, -10, 20, 20);
          ctx.restore();

          ctx.font = '700 11px "Noto Sans SC", sans-serif';
          ctx.fillStyle = '#BAE6FD';
          ctx.textAlign = 'center';
          ctx.fillText(`${echoTag}霜阵 ${trap.countdown ?? 1}拍`, cx, groundY - 8);
        } else if (trap.kind === 'bulwark_stone_sigil') {
          // Rising monolithic amber-stone barrier
          ctx.translate(cx, groundY);
          ctx.fillStyle = 'rgba(199, 155, 99, 0.25)';
          ctx.fillRect(-tileW * 0.34, -44, tileW * 0.68, 46);
          ctx.strokeStyle = '#D6A469';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-18, 2);
          ctx.lineTo(-14, -36);
          ctx.lineTo(0, -48);
          ctx.lineTo(14, -36);
          ctx.lineTo(18, 2);
          ctx.closePath();
          ctx.fillStyle = 'rgba(66, 52, 36, 0.88)';
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#F5C451';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, -38);
          ctx.lineTo(0, -10);
          ctx.moveTo(-8, -24);
          ctx.lineTo(8, -24);
          ctx.stroke();
          ctx.restore();

          ctx.font = '700 11px "Noto Sans SC", sans-serif';
          ctx.fillStyle = '#E5C391';
          ctx.textAlign = 'center';
          ctx.fillText(`磐石 ${trap.turnsRemaining ?? 1}回`, cx, groundY - 52);
        } else if (trap.kind === 'sky_thunder_sigil') {
          // Golden crackling lightning seal
          const pulse = 0.65 + Math.sin(sim.time * 9.5) * 0.35;
          ctx.translate(cx, cy);
          ctx.strokeStyle = '#F5C451';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, tileW * 0.35, 16, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = `rgba(254, 240, 138, ${0.9 * pulse})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(3, -15);
          ctx.lineTo(-5, -1);
          ctx.lineTo(2, -1);
          ctx.lineTo(-3, 15);
          ctx.stroke();
          ctx.restore();

          ctx.font = '700 11px "Noto Sans SC", sans-serif';
          ctx.fillStyle = '#FDE68A';
          ctx.textAlign = 'center';
          ctx.fillText(`${echoTag}雷阵 ${trap.countdown ?? 1}拍`, cx, groundY - 8);
        } else if (trap.kind === 'gale_vortex_sigil') {
          // Emerald cyclone vortex with 3-tile pull zone
          const blastTiles = getFrostSigilBlastTiles(trap.tile, bounds);
          const pulse = 0.6 + Math.sin(sim.time * 7.2) * 0.35;
          for (const bt of blastTiles) {
            const btx = padX + (bt - 1) * tileW;
            ctx.fillStyle = `rgba(108, 224, 179, ${0.1 * pulse})`;
            ctx.fillRect(btx + 3, groundY + 1, tileW - 6, tileH - 2);
          }
          ctx.translate(cx, cy);
          ctx.rotate(sim.time * 3.2);
          ctx.strokeStyle = '#6CE0B3';
          ctx.lineWidth = 1.8;
          for (let a = 0; a < 3; a++) {
            ctx.rotate((Math.PI * 2) / 3);
            ctx.beginPath();
            ctx.arc(0, 0, 14, 0, Math.PI * 0.72);
            ctx.stroke();
          }
          ctx.restore();

          ctx.font = '700 11px "Noto Sans SC", sans-serif';
          ctx.fillStyle = '#6CE0B3';
          ctx.textAlign = 'center';
          ctx.fillText(`${echoTag}风涡 ${trap.countdown ?? 1}拍`, cx, groundY - 8);
        } else {
          const pulse = 0.7 + Math.sin(sim.time * 8.5) * 0.3;
          ctx.translate(cx, cy);
          ctx.fillStyle = `rgba(249, 115, 82, ${0.36 * pulse})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, tileW * 0.34, 15, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#F97352';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, -12);
          ctx.lineTo(14, 0);
          ctx.lineTo(0, 12);
          ctx.lineTo(-14, 0);
          ctx.closePath();
          ctx.stroke();
          // Pulsing magma core
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(0, 0, 3.2 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          ctx.font = '700 11px "Noto Sans SC", sans-serif';
          ctx.fillStyle = '#FCA5A5';
          ctx.textAlign = 'center';
          ctx.fillText(
            trap.echo ? `折纸地雷 ${trap.countdown ?? 1}拍` : '炽炎地雷',
            cx,
            groundY - 8
          );
        }
      }

      // 4b. Render Active Blood Oath Nun Cross Summons (3-tile floor aura + gothic iron cross + HP bar)
      const activeCrosses = cur.playback
        ? (cur.playback.progress >= 0.36
            ? cur.playback.beat.after.crosses
            : cur.playback.beat.before.crosses) ?? []
        : cur.crosses;
      for (const cross of activeCrosses) {
        const meta = CROSS_KIND_META[cross.kind];
        const cx = tileCenterX(cross.tile);
        const auraTiles = getFrostSigilBlastTiles(cross.tile, bounds);
        const pulse = 0.65 + Math.sin(sim.time * 4.5 + cross.tile) * 0.35;
        const isGiant = cross.kind === 'giant';
        const auraRgb =
          cross.kind === 'judgment'
            ? '245, 158, 11'
            : cross.kind === 'giant'
              ? '244, 63, 94'
              : '52, 211, 153';

        // 3-tile ground sanctuary aura (cross.tile - 1, cross.tile, cross.tile + 1)
        for (const at of auraTiles) {
          const atx = padX + (at - 1) * tileW;
          ctx.fillStyle = `rgba(${auraRgb}, ${(at === cross.tile ? 0.16 : 0.09) * pulse})`;
          ctx.fillRect(atx + 3, groundY + 1, tileW - 6, tileH - 2);
          ctx.fillStyle = `rgba(${auraRgb}, ${0.58 * pulse})`;
          ctx.fillRect(atx + 3, groundY + tileH - 3, tileW - 6, 2);
        }

        // Tall Gothic Cross Silhouette planted on cross.tile
        const cScale = getFighterScale(w, groundY) * (isGiant ? 1.18 : 0.92);
        const pillarH = 66 * cScale;
        const crossArmW = (isGiant ? 26 : 19) * cScale;
        const stemW = (isGiant ? 10 : 7) * cScale;
        ctx.save();
        ctx.translate(cx, groundY + 2);
        // Subtle glow halo
        const glow = ctx.createRadialGradient(0, -pillarH * 0.62, 4, 0, -pillarH * 0.62, 34 * cScale);
        glow.addColorStop(0, `rgba(${auraRgb}, ${0.38 * pulse})`);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, -pillarH * 0.62, 34 * cScale, 0, Math.PI * 2);
        ctx.fill();

        // Dark forged iron cross body
        ctx.fillStyle = isGiant ? '#2b121b' : '#18202c';
        ctx.strokeStyle = meta.color;
        ctx.lineWidth = isGiant ? 2.1 : 1.6;
        // Vertical beam
        ctx.fillRect(-stemW / 2, -pillarH, stemW, pillarH);
        ctx.strokeRect(-stemW / 2, -pillarH, stemW, pillarH);
        // Horizontal crossbeam
        const armY = -pillarH * 0.68;
        const armH = (isGiant ? 9 : 6.5) * cScale;
        ctx.fillRect(-crossArmW, armY - armH / 2, crossArmW * 2, armH);
        ctx.strokeRect(-crossArmW, armY - armH / 2, crossArmW * 2, armH);
        // Glowing central rune gem
        ctx.fillStyle = isGiant ? '#FDE68A' : meta.color;
        ctx.beginPath();
        ctx.arc(0, armY, (isGiant ? 4.2 : 3) * cScale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Compact HP Bar & Duration Label above Cross
        const barW = Math.min(54, Math.max(38, tileW * 0.62));
        const barY = Math.max(22, groundY - pillarH - 12);
        const hpRatio = Math.max(0, Math.min(1, cross.hp / Math.max(1, cross.maxHp)));
        const durText = cross.turnsRemaining === null ? '整场' : `${cross.turnsRemaining}回`;
        ctx.save();
        ctx.fillStyle = 'rgba(7, 10, 16, 0.9)';
        ctx.fillRect(cx - barW / 2 - 3, barY - 14, barW + 6, 21);
        ctx.strokeStyle = `${meta.color}88`;
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - barW / 2 - 3, barY - 14, barW + 6, 21);
        ctx.font = '700 9px "Noto Sans SC", "JetBrains Mono", sans-serif';
        ctx.fillStyle = '#EEF4FA';
        ctx.textAlign = 'center';
        ctx.fillText(`${meta.short}·${durText}`, cx, barY - 4);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(cx - barW / 2, barY + 1, barW, 4);
        ctx.fillStyle = meta.color;
        ctx.fillRect(cx - barW / 2, barY + 1, barW * hpRatio, 4);
        ctx.restore();
      }

      // 4C. Render Active Enemy Battlefield Hazards (捕兽夹 / 酸液 / 虚空裂隙 / 金羽 / 骨牢 / 石柱 / 英灵残影 / 箭雨落点)
      const activeEnemyHazards = cur.playback
        ? cur.playback.progress >= 0.36
          ? (cur.playback.beat.after.enemyHazards ?? [])
          : (cur.playback.beat.before.enemyHazards ?? [])
        : cur.enemyHazards;
      const echoHazards: EnemyHazard[] = [];
      for (const hz of activeEnemyHazards) {
        if (hz.kind === 'valhalla_echo') {
          echoHazards.push(hz);
          continue;
        }
        const cx = tileCenterX(hz.tile);
        const cy = groundY + tileH * 0.46;
        ctx.save();
        if (hz.kind === 'frost_snare') {
          ctx.translate(cx, groundY + 4);
          ctx.strokeStyle = '#7DD3FC';
          ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-20, 6);
          ctx.lineTo(-14, -10);
          ctx.lineTo(-6, 2);
          ctx.lineTo(0, -12);
          ctx.lineTo(6, 2);
          ctx.lineTo(14, -10);
          ctx.lineTo(20, 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          ctx.font = '700 10px "Noto Sans SC", sans-serif';
          ctx.fillStyle = '#BAE6FD';
          ctx.textAlign = 'center';
          ctx.fillText('霜兽夹', cx, groundY - 12);
        } else if (hz.kind === 'acid_puddle') {
          const pulse = 0.65 + Math.sin(sim.time * 6.5 + hz.tile) * 0.3;
          ctx.translate(cx, cy);
          ctx.fillStyle = `rgba(16, 185, 129, ${0.34 * pulse})`;
          ctx.beginPath();
          ctx.ellipse(0, 2, tileW * 0.42, 13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#34D399';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          for (let b = 0; b < 3; b++) {
            const bt = (sim.time * 2.1 + b * 0.35) % 1;
            ctx.fillStyle = '#A7F3D0';
            ctx.beginPath();
            ctx.arc(-10 + b * 10, -4 - bt * 18, 2.2 * (1 - bt * 0.4), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          ctx.font = '700 10px "Noto Sans SC", sans-serif';
          ctx.fillStyle = '#6EE7B7';
          ctx.textAlign = 'center';
          ctx.fillText(`酸池 ${hz.turnsRemaining ?? 1}回`, cx, groundY - 8);
        } else if (hz.kind === 'void_rift') {
          const pulse = 0.72 + Math.sin(sim.time * 5.8 + hz.tile) * 0.28;
          // Ground distortion halo across tile
          ctx.fillStyle = `rgba(147, 51, 234, ${0.22 * pulse})`;
          ctx.fillRect(padX + (hz.tile - 1) * tileW + 3, groundY + 1, tileW - 6, tileH - 2);
          // Swirling obsidian-violet floor vortex + vertical spatial tear
          ctx.translate(cx, groundY - 4);
          ctx.strokeStyle = `rgba(192, 132, 252, ${0.85 * pulse})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(0, 4, tileW * 0.34, 10, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(59, 7, 100, 0.72)';
          ctx.beginPath();
          ctx.ellipse(0, -18, 12, 24, Math.sin(sim.time * 3 + hz.tile) * 0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#E879F9';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = '#090314';
          ctx.beginPath();
          ctx.ellipse(0, -18, 5.5, 17, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Dark-backed crisp label: shift neatly onto the tile ledge if a fighter stands on this tile
          const curPPos = cur.playback
            ? cur.playback.progress >= 0.36
              ? cur.playback.beat.after.player.pos
              : cur.playback.beat.before.player.pos
            : cur.player.pos;
          const curBPos = cur.playback
            ? cur.playback.progress >= 0.36
              ? cur.playback.beat.after.boss.pos
              : cur.playback.beat.before.boss.pos
            : cur.boss.pos;
          const isOccupied = hz.tile === curPPos || hz.tile === curBPos;
          const labelTxt = isOccupied
            ? '虚空裂隙'
            : tileW >= 82
              ? '虚空裂隙·反噬'
              : '虚空裂隙';
          ctx.font = '700 10px "Noto Sans SC", sans-serif';
          ctx.textAlign = 'center';
          const lw = ctx.measureText(labelTxt).width + 10;
          const boxY = isOccupied ? groundY + 4 : groundY - 62;
          ctx.fillStyle = 'rgba(20, 7, 36, 0.9)';
          ctx.fillRect(cx - lw / 2, boxY, lw, 15);
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.75)';
          ctx.lineWidth = 1;
          ctx.strokeRect(cx - lw / 2, boxY, lw, 15);
          ctx.fillStyle = '#E9D5FF';
          ctx.fillText(labelTxt, cx, boxY + 11);
        } else if (hz.kind === 'golden_feather') {
          const bob = Math.sin(sim.time * 4.8 + hz.tile) * 5;
          ctx.translate(cx, groundY - 30 + bob);
          ctx.rotate(-0.22);
          ctx.fillStyle = 'rgba(248, 212, 107, 0.88)';
          ctx.strokeStyle = '#FFFBEB';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(0, -24);
          ctx.quadraticCurveTo(10, -6, 2, 20);
          ctx.quadraticCurveTo(-8, -4, 0, -24);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          ctx.font = '700 10px "Noto Sans SC", sans-serif';
          ctx.fillStyle = '#FDE68A';
          ctx.textAlign = 'center';
          ctx.fillText('金羽', cx, groundY - 60);
        } else if (hz.kind === 'bone_cage') {
          const pulse = 0.7 + Math.sin(sim.time * 8) * 0.3;
          ctx.translate(cx, groundY);
          ctx.strokeStyle = `rgba(192, 132, 252, ${0.85 * pulse})`;
          ctx.lineWidth = 2;
          for (const bxOff of [-18, -8, 8, 18]) {
            ctx.beginPath();
            ctx.moveTo(bxOff, 4);
            ctx.lineTo(bxOff * 0.7, -34);
            ctx.stroke();
          }
          ctx.restore();
          ctx.font = '700 10px "Noto Sans SC", sans-serif';
          ctx.fillStyle = '#E9D5FF';
          ctx.textAlign = 'center';
          ctx.fillText(`骨牢 ${hz.countdown ?? 1}拍`, cx, groundY - 38);
        } else if (hz.kind === 'valhalla_pillar') {
          const pulse = 0.65 + Math.sin(sim.time * 9) * 0.35;
          const skyG = ctx.createLinearGradient(cx, 0, cx, groundY);
          skyG.addColorStop(0, 'rgba(248, 212, 107, 0.04)');
          skyG.addColorStop(1, `rgba(248, 212, 107, ${0.28 * pulse})`);
          ctx.fillStyle = skyG;
          ctx.fillRect(cx - tileW * 0.38, 0, tileW * 0.76, groundY);
          const pillarY = Math.max(18, groundY - 165) + Math.sin(sim.time * 5) * 4;
          ctx.fillStyle = 'rgba(30, 38, 52, 0.92)';
          ctx.strokeStyle = '#F8D46B';
          ctx.lineWidth = 1.8;
          ctx.fillRect(cx - 16, pillarY, 32, 46);
          ctx.strokeRect(cx - 16, pillarY, 32, 46);
          ctx.restore();
          ctx.font = '700 10px "Noto Sans SC", sans-serif';
          ctx.fillStyle = '#FDE68A';
          ctx.textAlign = 'center';
          ctx.fillText(`石柱落 ${hz.countdown ?? 1}拍`, cx, groundY - 12);
        } else if (hz.kind === 'arrow_mark') {
          const pulse = 0.65 + Math.sin(sim.time * 9) * 0.35;
          ctx.strokeStyle = `rgba(125, 211, 252, ${0.85 * pulse})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(cx, groundY - 68);
          ctx.lineTo(cx, groundY - 14);
          ctx.lineTo(cx - 7, groundY - 24);
          ctx.moveTo(cx, groundY - 14);
          ctx.lineTo(cx + 7, groundY - 24);
          ctx.stroke();
          ctx.restore();
          ctx.font = '700 10px "Noto Sans SC", sans-serif';
          ctx.fillStyle = '#BAE6FD';
          ctx.textAlign = 'center';
          ctx.fillText('箭雨落点', cx, groundY - 72);
        } else {
          ctx.restore();
        }
      }

      // Render Boss Valhalla Echoes as an unmistakable crimson-gold danger zone + spectral Champion phantom!
      if (echoHazards.length > 0) {
        const echoPulse = 0.72 + Math.sin(sim.time * 9.5) * 0.28;
        const sortedEchoTiles = Array.from(new Set(echoHazards.map((e) => e.tile))).sort(
          (a, b) => a - b
        );
        const leadEcho = echoHazards[0];
        const minEchoX = padX + (sortedEchoTiles[0] - 1) * tileW;
        const maxEchoX = padX + sortedEchoTiles[sortedEchoTiles.length - 1] * tileW;
        const centerEchoX = (minEchoX + maxEchoX) / 2;

        // 1. Pulsing crimson-gold danger floor band across every echo tile
        ctx.save();
        for (const et of sortedEchoTiles) {
          const etx = padX + (et - 1) * tileW;
          const eg = ctx.createLinearGradient(etx, groundY - 90, etx, groundY + tileH);
          eg.addColorStop(0, 'rgba(220, 38, 38, 0)');
          eg.addColorStop(0.55, `rgba(220, 38, 38, ${0.24 * echoPulse})`);
          eg.addColorStop(1, `rgba(220, 38, 38, ${0.42 * echoPulse})`);
          ctx.fillStyle = eg;
          ctx.fillRect(etx + 2, groundY - 90, tileW - 4, tileH + 90);
          ctx.fillStyle = `rgba(248, 212, 107, ${0.9 * echoPulse})`;
          ctx.fillRect(etx + 2, groundY - 2, tileW - 4, 3);
        }

        // Glowing poised greatsword arc telegraph across the echo span
        const sweepSpan = Math.max(tileW * 0.9, maxEchoX - minEchoX);
        ctx.strokeStyle = `rgba(248, 113, 113, ${0.82 * echoPulse})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(centerEchoX - sweepSpan * 0.44, groundY - 28);
        ctx.quadraticCurveTo(centerEchoX, groundY - 68, centerEchoX + sweepSpan * 0.44, groundY - 34);
        ctx.stroke();
        ctx.strokeStyle = `rgba(254, 240, 138, ${0.75 * echoPulse})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();

        // 2. Tall hovering spectral Champion phantom poised to re-slash!
        const phantomFacing: Direction = leadEcho.facing ?? cur.boss.facing;
        const echoScale = getFighterScale(w, groundY);
        drawFighter(
          ctx,
          centerEchoX,
          groundY,
          phantomFacing,
          true,
          'northern_champion',
          0.66 + echoPulse * 0.14,
          [],
          0,
          false,
          0,
          cur.bossPhase,
          'valhalla_echo_slash',
          0.34,
          sim.time,
          {
            body: 'rgba(153, 27, 27, 0.56)',
            rim: '#F8D46B',
            weapon: '#FCA5A5',
            eye: '#FEF08A',
          }
        );

        // 3. High-contrast banner above the spectral phantom
        const bannerText = `英灵残影 · 下拍复斩 ${leadEcho.damage}伤`;
        const bannerY = Math.max(26, groundY - 178 * echoScale);
        ctx.save();
        ctx.font = w < 560 ? '700 10px "Noto Sans SC", sans-serif' : '700 11px "Noto Sans SC", sans-serif';
        ctx.textAlign = 'center';
        const bw = ctx.measureText(bannerText).width + 16;
        const bxClamped = Math.max(bw / 2 + 6, Math.min(w - bw / 2 - 6, centerEchoX));
        ctx.fillStyle = 'rgba(42, 10, 16, 0.92)';
        ctx.fillRect(bxClamped - bw / 2, bannerY - 14, bw, 20);
        ctx.strokeStyle = `rgba(248, 212, 107, ${0.88 * echoPulse})`;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(bxClamped - bw / 2, bannerY - 14, bw, 20);
        ctx.fillStyle = '#FEF08A';
        ctx.fillText(bannerText, bxClamped, bannerY);
        ctx.restore();
      }

      // 5. Compute Animated Positions
      let pDrawX = tileCenterX(cur.player.pos);
      let bDrawX = tileCenterX(cur.boss.pos);
      let pFacing = cur.player.facing;
      let bFacing = cur.boss.facing;
      let pActionId: string | undefined;
      let bActionId: string | undefined;
      let actionProg = 0;

      if (cur.playback) {
        const pb = cur.playback;
        const moveT = easeOutCubic(Math.min(1, pb.progress / 0.42));
        const kbT = pb.progress > 0.62 ? easeOutCubic((pb.progress - 0.62) / 0.28) : 0;

        const pBeforeX = tileCenterX(pb.beat.before.player.pos);
        const pMidX = tileCenterX(pb.beat.afterMove.player.pos);
        const pEndX = tileCenterX(pb.beat.after.player.pos);
        pDrawX =
          pb.progress <= 0.55
            ? pBeforeX + (pMidX - pBeforeX) * moveT
            : pMidX + (pEndX - pMidX) * kbT;

        const bBeforeX = tileCenterX(pb.beat.before.boss.pos);
        const bMidX = tileCenterX(pb.beat.afterMove.boss.pos);
        const bEndX = tileCenterX(pb.beat.after.boss.pos);
        bDrawX =
          pb.progress <= 0.55
            ? bBeforeX + (bMidX - bBeforeX) * moveT
            : bMidX + (bEndX - bMidX) * kbT;

        pFacing = pb.progress < 0.35 ? pb.beat.before.player.facing : pb.beat.afterMove.player.facing;
        bFacing = pb.progress < 0.35 ? pb.beat.before.boss.facing : pb.beat.afterMove.boss.facing;
        pActionId = resolvePlayerPoseActionId(pb.beat.playerAction, pb.beat.playerCancelled);
        bActionId = pb.beat.bossCancelled ? undefined : pb.beat.bossAction.id;
        actionProg = pb.progress;

        if (sim.lastPlayerDrawX >= 0 && Math.abs(pDrawX - sim.lastPlayerDrawX) > 4.5) {
          const ai = sim.afterimages[sim.afterimageCursor];
          sim.afterimageCursor = (sim.afterimageCursor + 1) % sim.afterimages.length;
          ai.active = true;
          ai.isBoss = false;
          ai.enemyId = enemyId;
          ai.x = sim.lastPlayerDrawX;
          ai.y = groundY;
          ai.facing = pFacing;
          ai.maxLife = 0.22;
          ai.life = 0.22;
          ai.color = pActionId === 'roll' || pActionId === 'shadow_vault' ? '#7DD3FC' : '#D4AF6A';
        }
        if (sim.lastBossDrawX >= 0 && Math.abs(bDrawX - sim.lastBossDrawX) > 4.5) {
          const ai = sim.afterimages[sim.afterimageCursor];
          sim.afterimageCursor = (sim.afterimageCursor + 1) % sim.afterimages.length;
          ai.active = true;
          ai.isBoss = true;
          ai.enemyId = enemyId;
          ai.x = sim.lastBossDrawX;
          ai.y = groundY;
          ai.facing = bFacing;
          ai.maxLife = 0.24;
          ai.life = 0.24;
          ai.color = cur.bossPhase === 2 ? '#E65C65' : '#7DD3FC';
        }
      }
      sim.lastPlayerDrawX = pDrawX;
      sim.lastBossDrawX = bDrawX;

      // 6. Afterimages
      for (let i = 0; i < sim.afterimages.length; i++) {
        const ai = sim.afterimages[i];
        if (!ai.active) continue;
        ai.life -= simDt;
        if (ai.life <= 0) {
          ai.active = false;
          continue;
        }
        const ratio = ai.life / ai.maxLife;
        drawFighter(
          ctx,
          ai.x,
          ai.y,
          ai.facing,
          ai.isBoss,
          ai.enemyId,
          ratio * 0.36,
          [],
          0,
          false,
          0,
          cur.bossPhase,
          undefined,
          0,
          sim.time,
          null,
          ai.isBoss
            ? undefined
            : {
                heroId: cur.player.heroId,
                transformed: (cur.player.transformedTurnsRemaining ?? 0) > 0,
              }
        );
      }

      // 7. Ghost Preview Overlay
      if (!cur.playback && cur.ghostPreview) {
        const gp = cur.ghostPreview;
        const gpPX = tileCenterX(gp.playerPosAfter);
        const gpBX = tileCenterX(gp.bossPosAfter);

        const drawTrajectory = (fromTile: number, toTile: number, color: string) => {
          if (fromTile === toTile) return;
          const x1 = tileCenterX(fromTile);
          const x2 = tileCenterX(toTile);
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.moveTo(x1, groundY - 24);
          ctx.quadraticCurveTo((x1 + x2) / 2, groundY - 72, x2, groundY - 24);
          ctx.stroke();
          ctx.restore();
        };

        drawTrajectory(cur.player.pos, gp.playerPosAfter, 'rgba(212, 175, 106, 0.8)');
        drawTrajectory(cur.boss.pos, gp.bossPosAfter, 'rgba(248, 113, 113, 0.8)');

        const bf = cur.turnForecast?.perBeat[gp.beatIndex];

        if (gp.playerPosAfter !== cur.player.pos) {
          drawFighter(
            ctx,
            gpPX,
            groundY,
            gp.playerFacing,
            false,
            enemyId,
            0.46,
            gp.playerEnchantsAfter,
            gp.playerGuarding ? 8 : 0,
            false,
            0,
            cur.bossPhase,
            resolvePlayerPoseActionId(gp.playerAction, false),
            0.5,
            sim.time,
            null,
            {
              heroId: cur.player.heroId,
              transformed: (cur.player.transformedTurnsRemaining ?? 0) > 0,
            }
          );
          // Floating position callout above player ghost
          const pTag = `我 → 第${gp.playerPosAfter}格`;
          ctx.font = '700 11px "Noto Sans SC", sans-serif';
          const ptw = ctx.measureText(pTag).width + 14;
          ctx.fillStyle = 'rgba(9, 14, 23, 0.9)';
          ctx.fillRect(gpPX - ptw / 2, groundY - 134, ptw, 20);
          ctx.strokeStyle = 'rgba(248, 212, 107, 0.75)';
          ctx.lineWidth = 1;
          ctx.strokeRect(gpPX - ptw / 2, groundY - 134, ptw, 20);
          ctx.fillStyle = '#F8D46B';
          ctx.textAlign = 'center';
          ctx.fillText(pTag, gpPX, groundY - 120);
        }
        if (gp.bossPosAfter !== cur.boss.pos) {
          drawFighter(
            ctx,
            gpBX,
            groundY,
            gp.bossFacing,
            true,
            enemyId,
            0.46,
            [],
            0,
            false,
            0,
            cur.bossPhase,
            gp.bossAction.id,
            0.5,
            sim.time
          );
          // Floating position callout above enemy ghost
          const bTag = `敌 → 第${gp.bossPosAfter}格`;
          ctx.font = '700 11px "Noto Sans SC", sans-serif';
          const btw = ctx.measureText(bTag).width + 14;
          ctx.fillStyle = 'rgba(9, 14, 23, 0.9)';
          ctx.fillRect(gpBX - btw / 2, groundY - 172, btw, 20);
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.75)';
          ctx.lineWidth = 1;
          ctx.strokeRect(gpBX - btw / 2, groundY - 172, btw, 20);
          ctx.fillStyle = '#7DD3FC';
          ctx.textAlign = 'center';
          ctx.fillText(bTag, gpBX, groundY - 158);
        }

        const clashBits: string[] = [];
        if (bf) {
          if (bf.bossDiesHere) clashBits.push('预计斩杀!');
          else if (bf.dmgToBoss > 0) clashBits.push(`攻 -${bf.dmgToBoss}`);
          if (bf.bossStaggersHere) clashBits.push('敌破防!');
          if (bf.parriedHere) clashBits.push('弹反!');
          if (bf.dodgedHere) clashBits.push('无敌闪避');
          if (bf.healPlayer > 0) clashBits.push(`回 +${bf.healPlayer}`);
          if (bf.playerDiesHere) clashBits.push('我方阵亡!');
          else if (bf.dmgToPlayer > 0) clashBits.push(`受 -${bf.dmgToPlayer}`);
        }
        const clashSuffix = clashBits.length > 0 ? ` · ${clashBits.join(' / ')}` : '';
        const label = `第 ${gp.beatIndex + 1} 拍预演 · 我 ${gp.playerPosAfter} 格 / 敌 ${gp.bossPosAfter} 格${clashSuffix}`;
        ctx.font = '600 12px "Noto Sans SC", sans-serif';
        const tw = ctx.measureText(label).width + 26;
        ctx.fillStyle = 'rgba(9, 14, 23, 0.9)';
        ctx.fillRect(w / 2 - tw / 2, 10, tw, 26);
        ctx.strokeStyle = 'rgba(212, 175, 106, 0.6)';
        ctx.lineWidth = 1;
        ctx.strokeRect(w / 2 - tw / 2, 10, tw, 26);
        ctx.fillStyle = '#F8D46B';
        ctx.textAlign = 'center';
        ctx.fillText(label, w / 2, 27);
      }

      // 8. Live Fighters (transition status/stagger-kneel on exact impact frame >= 0.36)
      const pSnap = cur.playback
        ? cur.playback.progress >= 0.36
          ? cur.playback.beat.after.player
          : cur.playback.beat.before.player
        : cur.player;
      const bSnap = cur.playback
        ? cur.playback.progress >= 0.36
          ? cur.playback.beat.after.boss
          : cur.playback.beat.before.boss
        : cur.boss;
      const activeComp: CompanionState | null = cur.playback
        ? (cur.playback.progress >= 0.36
            ? cur.playback.beat.after.companion
            : cur.playback.beat.before.companion) ?? null
        : cur.companion;

      // Render Dual-Wolf Pincer ground warning arc when both wolves flank opposite sides of player!
      if (activeComp && activeComp.alive && bSnap.hp > 0) {
        const compBefore = cur.playback?.beat.before.companion;
        const compMid = cur.playback?.beat.afterMove.companion;
        const compAfter = cur.playback?.beat.after.companion;
        let cDrawX = tileCenterX(activeComp.pos);
        if (cur.playback && compBefore && compMid && compAfter) {
          const moveT = easeOutCubic(Math.min(1, cur.playback.progress / 0.42));
          const kbT = cur.playback.progress > 0.62 ? easeOutCubic((cur.playback.progress - 0.62) / 0.28) : 0;
          const cBX = tileCenterX(compBefore.pos);
          const cMX = tileCenterX(compMid.pos);
          const cEX = tileCenterX(compAfter.pos);
          cDrawX =
            cur.playback.progress <= 0.55
              ? cBX + (cMX - cBX) * moveT
              : cMX + (cEX - cMX) * kbT;
        }
        const compFacing: Direction = pDrawX >= cDrawX ? 1 : -1;
        const compActId =
          cur.playback && cur.playback.beat.bossAction.companionAction === 'pincer_bite'
            ? 'frost_fang'
            : cur.playback && cur.playback.beat.bossAction.companionAction === 'flank_leap'
              ? 'snow_pounce'
              : undefined;

        const isFlanking =
          (bSnap.pos < pSnap.pos && activeComp.pos > pSnap.pos) ||
          (bSnap.pos > pSnap.pos && activeComp.pos < pSnap.pos);
        if (isFlanking) {
          ctx.save();
          const pPulse = 0.45 + Math.sin(sim.time * 6) * 0.25;
          ctx.strokeStyle = `rgba(232, 121, 249, ${pPulse})`;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(bDrawX, groundY - 4);
          ctx.lineTo(cDrawX, groundY - 4);
          ctx.stroke();
          ctx.restore();
        }

        drawFighter(
          ctx,
          cDrawX,
          groundY,
          compFacing,
          true,
          'blizzard_hound',
          1,
          [],
          0,
          false,
          0,
          1,
          compActId,
          actionProg,
          sim.time,
          null,
          { isShadowCompanion: true }
        );

        // Compact HP bar & tag above Shadow Wolf companion
        const compScale = getFighterScale(w, groundY);
        const barW = 54;
        const barY = Math.max(24, groundY - 82 * compScale);
        const clampedCX = Math.max(barW / 2 + 6, Math.min(w - barW / 2 - 6, cDrawX));
        const hpRatio = Math.max(0, Math.min(1, activeComp.hp / activeComp.maxHp));
        ctx.save();
        ctx.fillStyle = 'rgba(7, 10, 16, 0.88)';
        ctx.fillRect(clampedCX - barW / 2 - 2, barY - 15, barW + 4, 22);
        ctx.font = '700 10px "Noto Sans SC", "JetBrains Mono", sans-serif';
        ctx.fillStyle = '#E9D5FF';
        ctx.textAlign = 'center';
        ctx.fillText(`影狼 ${activeComp.hp}/${activeComp.maxHp}`, clampedCX, barY - 4);
        ctx.fillStyle = '#1e1b33';
        ctx.fillRect(clampedCX - barW / 2, barY + 1, barW, 4);
        ctx.fillStyle = '#C084FC';
        ctx.fillRect(clampedCX - barW / 2, barY + 1, barW * hpRatio, 4);
        ctx.restore();
      }

      drawFighter(
        ctx,
        bDrawX,
        groundY,
        bFacing,
        true,
        enemyId,
        1,
        [],
        bSnap.shield,
        bSnap.staggeredThisTurn,
        sim.bossHitFlash,
        cur.bossPhase,
        bActionId,
        actionProg,
        sim.time,
        null,
        {
          airborne: Boolean(bSnap.airborne),
          enraged: Boolean(bSnap.bloodRage || bSnap.loneWolfEnraged),
        }
      );

      drawFighter(
        ctx,
        pDrawX,
        groundY,
        pFacing,
        false,
        enemyId,
        1,
        pSnap.enchants ?? [],
        pSnap.shield,
        pSnap.staggeredThisTurn,
        sim.playerHitFlash,
        cur.bossPhase,
        pActionId,
        actionProg,
        sim.time,
        null,
        {
          heroId: pSnap.heroId ?? cur.player.heroId,
          transformed: (pSnap.transformedTurnsRemaining ?? 0) > 0,
        }
      );

      // Mini cues above heads (scaled proportionally with fighter sprite scale)
      const fScale = getFighterScale(w, groundY);
      const drawActorMiniCues = (cx: number, isBoss: boolean, snap: ActorSnapshot) => {
        const kneelDrop = (snap.staggeredThisTurn ? (isBoss ? 36 : 26) : 0) * fScale;
        const airborneLift = isBoss && snap.airborne ? 36 * fScale : 0;
        const yBase = Math.max(
          26,
          groundY -
            (isBoss ? (enemyId === 'northern_champion' ? 204 : 164) : 140) * fScale +
            kneelDrop -
            airborneLift
        );
        const cues: Array<{ text: string; color: string }> = [];
        if (snap.staggeredThisTurn) cues.push({ text: isBoss ? '破防 ×1.5' : '破韧', color: '#FBBF24' });
        if (isBoss && snap.airborne) cues.push({ text: '凌空 · 免近战', color: '#F8D46B' });
        if (isBoss && snap.bloodRage) cues.push({ text: '血怒 · 攻+3', color: '#F87171' });
        if (isBoss && snap.loneWolfEnraged) cues.push({ text: '孤狼狂化 · 攻+3', color: '#F87171' });
        if (snap.shield > 0) cues.push({ text: `盾 ${snap.shield}`, color: '#93C5FD' });
        if (snap.burn > 0) cues.push({ text: `燃 ${snap.burn}`, color: '#F97352' });
        if (!isBoss && snap.enchants && snap.enchants.length > 0) {
          const names = snap.enchants.map((el) => ELEMENT_META[el].name).join('/');
          cues.push({
            text: `${names}附魔`,
            color: ELEMENT_META[snap.enchants[0]].color,
          });
        }
        if (cues.length === 0) return;

        const fontPx = w < 520 ? 10 : 11;
        ctx.font = `600 ${fontPx}px "Noto Sans SC", sans-serif`;
        ctx.textAlign = 'center';
        const line = cues.map((c) => c.text).join(' · ');
        ctx.fillStyle = 'rgba(7, 10, 16, 0.84)';
        const textW = ctx.measureText(line).width + 12;
        const clampedX = Math.max(textW / 2 + 4, Math.min(w - textW / 2 - 4, cx));
        ctx.fillRect(clampedX - textW / 2, yBase - 14, textW, 19);
        ctx.fillStyle = cues[0].color;
        ctx.fillText(line, clampedX, yBase);
      };

      drawActorMiniCues(pDrawX, false, pSnap);
      drawActorMiniCues(bDrawX, true, bSnap);

      // 9. Active Combat VFX
      for (let i = 0; i < sim.slashes.length; i++) {
        const s = sim.slashes[i];
        if (!s.active) continue;
        s.life -= simDt;
        if (s.life <= 0) {
          s.active = false;
          continue;
        }
        const prog = 1 - s.life / s.maxLife;
        const alpha = Math.max(0, 1 - prog);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = s.color;
        ctx.fillStyle = s.color;

        if (s.kind === 'sword' || s.kind === 'boss_axe') {
          const radius = s.kind === 'boss_axe' ? tileW * 1.56 : tileW * 1.18;
          ctx.translate(s.x, s.y);
          ctx.scale(s.dir, 1);
          ctx.lineCap = 'round';
          // Outer kinetic sweep bloom
          ctx.globalAlpha = alpha * 0.34;
          ctx.lineWidth = (s.kind === 'boss_axe' ? 32 : 24) * (1 - prog * 0.4);
          ctx.beginPath();
          ctx.arc(10, 0, radius, -1.25 + prog * 0.45, 0.95 + prog * 0.3);
          ctx.stroke();
          // Primary elemental crescent
          ctx.globalAlpha = alpha;
          ctx.lineWidth = (s.kind === 'boss_axe' ? 14 : 9.5) * (1 - prog * 0.48);
          ctx.beginPath();
          ctx.arc(10, 0, radius, -1.18 + prog * 0.42, 0.88 + prog * 0.3);
          ctx.stroke();
          // Secondary inner echo arc
          ctx.globalAlpha = alpha * 0.7;
          ctx.lineWidth = (s.kind === 'boss_axe' ? 6 : 4.5) * (1 - prog * 0.5);
          ctx.beginPath();
          ctx.arc(16, 0, radius * 0.78, -0.95 + prog * 0.5, 0.72 + prog * 0.35);
          ctx.stroke();
          // White-hot blade core
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = (s.kind === 'boss_axe' ? 4.5 : 3.2) * (1 - prog * 0.5);
          ctx.beginPath();
          ctx.arc(10, 0, radius * 0.94, -1.02 + prog * 0.4, 0.78 + prog * 0.3);
          ctx.stroke();
        } else if (s.kind === 'parry') {
          // Luminous 4-point metallic cross-flare + dual expanding clash rings
          const r = 22 + prog * 74;
          ctx.lineWidth = 5.5 * (1 - prog * 0.5);
          ctx.beginPath();
          ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = alpha * 0.55;
          ctx.lineWidth = 2.5 * (1 - prog * 0.4);
          ctx.beginPath();
          ctx.arc(s.x, s.y, r * 1.38, 0, Math.PI * 2);
          ctx.stroke();
          const flareLen = (1 - prog * 0.55) * 96;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#FFFBEB';
          ctx.beginPath();
          ctx.moveTo(s.x - flareLen, s.y);
          ctx.lineTo(s.x - 7, s.y - 7);
          ctx.lineTo(s.x, s.y - flareLen * 0.85);
          ctx.lineTo(s.x + 7, s.y - 7);
          ctx.lineTo(s.x + flareLen, s.y);
          ctx.lineTo(s.x + 7, s.y + 7);
          ctx.lineTo(s.x, s.y + flareLen * 0.85);
          ctx.lineTo(s.x - 7, s.y + 7);
          ctx.closePath();
          ctx.fill();
        } else if (s.kind === 'stagger') {
          // Shattered poise diamond shockwave + radial armor-break shards
          const r = 20 + prog * 108;
          ctx.lineWidth = 7 * (1 - prog * 0.5);
          ctx.beginPath();
          ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#FFFBEB';
          ctx.lineWidth = 3 * (1 - prog * 0.6);
          ctx.beginPath();
          ctx.moveTo(s.x, s.y - r * 0.72);
          ctx.lineTo(s.x + r * 0.72, s.y);
          ctx.lineTo(s.x, s.y + r * 0.72);
          ctx.lineTo(s.x - r * 0.72, s.y);
          ctx.closePath();
          ctx.stroke();
        } else if (s.kind === 'thunder') {
          ctx.beginPath();
          ctx.moveTo(s.targetX - 16, 0);
          const segs = 7;
          for (let k = 1; k <= segs; k++) {
            const jy = (groundY / segs) * k;
            const jx = s.targetX + (k === segs ? 0 : (k % 2 === 0 ? 22 : -22) * (1 - prog * 0.3));
            ctx.lineTo(jx, jy);
          }
          ctx.globalAlpha = alpha * 0.35;
          ctx.lineWidth = 22 * (1 - prog * 0.5);
          ctx.stroke();
          ctx.globalAlpha = alpha;
          ctx.lineWidth = 7.5 * (1 - prog * 0.5);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.8;
          ctx.stroke();
          // Ground electric impact ring
          ctx.globalAlpha = alpha * 0.7;
          ctx.strokeStyle = '#F8D46B';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(s.targetX, groundY, 22 + prog * 68, 8 + prog * 16, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (s.kind === 'frost_blast') {
          for (const t of s.tiles) {
            const fx = tileCenterX(t);
            const hPeak = 98 * Math.sin(Math.min(1, prog * 1.4) * Math.PI);
            ctx.globalAlpha = alpha * 0.62;
            ctx.fillStyle = s.color;
            ctx.beginPath();
            ctx.moveTo(fx - 22, groundY);
            ctx.lineTo(fx, groundY - hPeak);
            ctx.lineTo(fx + 22, groundY);
            ctx.closePath();
            ctx.fill();
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        } else if (s.kind === 'void_rift_boom') {
          // Deep obsidian-violet spatial implosion rings + jagged rift tears on each affected tile
          for (const t of s.tiles) {
            const vx = tileCenterX(t);
            const vy = groundY - 34;
            const ringR = 14 + prog * 48;
            ctx.globalAlpha = alpha * 0.45;
            ctx.fillStyle = '#4C1D95';
            ctx.beginPath();
            ctx.arc(vx, vy, ringR * 0.72, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalAlpha = alpha;
            ctx.strokeStyle = '#C084FC';
            ctx.lineWidth = 4.5 * (1 - prog * 0.45);
            ctx.beginPath();
            ctx.arc(vx, vy, ringR, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = '#F0ABFC';
            ctx.lineWidth = 2.4 * (1 - prog * 0.4);
            ctx.beginPath();
            ctx.moveTo(vx - 16, vy - 34);
            ctx.lineTo(vx + 6, vy - 6);
            ctx.lineTo(vx - 8, vy + 10);
            ctx.lineTo(vx + 14, vy + 32);
            ctx.stroke();
          }
        } else if (s.kind === 'acid_boom') {
          // Toxic emerald splash dome + bubbling spray arcs on each affected tile
          for (const t of s.tiles) {
            const ax = tileCenterX(t);
            const hSplash = 64 * Math.sin(Math.min(1, prog * 1.45) * Math.PI);
            ctx.globalAlpha = alpha * 0.55;
            ctx.fillStyle = '#10B981';
            ctx.beginPath();
            ctx.ellipse(ax, groundY - hSplash * 0.25, 22 + prog * 26, Math.max(8, hSplash * 0.55), 0, Math.PI, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = '#6EE7B7';
            ctx.lineWidth = 2.5 * (1 - prog * 0.4);
            ctx.beginPath();
            ctx.ellipse(ax, groundY - 6, 18 + prog * 34, 8 + prog * 6, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (s.kind === 'echo_slash') {
          // Cohesive crimson-gold phantom greatsword cleave strictly spanning all echo tiles
          const minX =
            s.tiles.length > 0 ? tileCenterX(Math.min(...s.tiles)) - tileW * 0.42 : s.x - tileW * 0.8;
          const maxX =
            s.tiles.length > 0 ? tileCenterX(Math.max(...s.tiles)) + tileW * 0.42 : s.x + tileW * 0.8;
          const midX = (minX + maxX) / 2;
          const arcLift = 48 + Math.min(36, (maxX - minX) * 0.16);
          ctx.lineCap = 'round';
          // Outer crimson shadow wave
          ctx.globalAlpha = alpha * 0.44;
          ctx.strokeStyle = '#DC2626';
          ctx.lineWidth = 30 * (1 - prog * 0.45);
          ctx.beginPath();
          ctx.moveTo(minX, groundY - 22);
          ctx.quadraticCurveTo(midX, groundY - arcLift - 28, maxX, groundY - 30);
          ctx.stroke();
          // Golden-crimson primary blade arc
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = '#F8D46B';
          ctx.lineWidth = 11 * (1 - prog * 0.48);
          ctx.beginPath();
          ctx.moveTo(minX, groundY - 22);
          ctx.quadraticCurveTo(midX, groundY - arcLift - 28, maxX, groundY - 30);
          ctx.stroke();
          // White-hot edge core
          ctx.strokeStyle = '#FFFBEB';
          ctx.lineWidth = 3.8 * (1 - prog * 0.5);
          ctx.stroke();
        } else if (s.kind === 'mine_boom') {
          // Rising molten pillar + radial blast wave
          ctx.fillStyle = 'rgba(249, 115, 82, 0.45)';
          ctx.beginPath();
          ctx.arc(s.targetX, groundY - 24, 24 + prog * 82, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(254, 240, 138, 0.78)';
          ctx.fillRect(
            s.targetX - 18 * (1 - prog * 0.6),
            groundY - (120 * Math.sin(Math.min(1, prog * 1.5) * Math.PI)),
            36 * (1 - prog * 0.6),
            120 * Math.sin(Math.min(1, prog * 1.5) * Math.PI)
          );
          ctx.strokeStyle = '#FDE047';
          ctx.lineWidth = 3 * (1 - prog * 0.5);
          ctx.beginPath();
          ctx.arc(s.targetX, groundY - 24, 34 + prog * 96, 0, Math.PI * 2);
          ctx.stroke();
        } else if (s.kind === 'gravity_pull') {
          ctx.strokeStyle = '#C4B5FD';
          ctx.lineWidth = 6 * (1 - prog * 0.5);
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.quadraticCurveTo((s.x + s.targetX) / 2, s.y - 36, s.targetX, s.targetY);
          ctx.stroke();
          ctx.globalAlpha = alpha * 0.5;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y + 8);
          ctx.quadraticCurveTo((s.x + s.targetX) / 2, s.y + 28, s.targetX, s.targetY + 8);
          ctx.stroke();
        } else if (s.kind === 'fire') {
          const fx = s.x + (s.targetX - s.x) * Math.min(1, prog * 2.1);
          ctx.globalAlpha = alpha * 0.38;
          ctx.beginPath();
          ctx.arc(fx, s.y, 26 + prog * 28, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(fx, s.y, 15 + prog * 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(fx, s.y, 8 + prog * 8, 0, Math.PI * 2);
          ctx.fill();
        } else if (s.kind === 'water') {
          ctx.lineWidth = 14 * (1 - prog * 0.4);
          ctx.beginPath();
          ctx.moveTo(s.x, groundY - 24);
          ctx.quadraticCurveTo(
            (s.x + s.targetX) / 2,
            groundY - 82 * (1 - prog * 0.4),
            s.targetX,
            groundY - 18
          );
          ctx.stroke();
          ctx.strokeStyle = '#E0F2FE';
          ctx.lineWidth = 3.5 * (1 - prog * 0.4);
          ctx.stroke();
        } else if (s.kind === 'wind') {
          const wx = s.x + (s.targetX - s.x) * Math.min(1, prog * 1.8);
          ctx.lineWidth = 6 * (1 - prog * 0.4);
          ctx.beginPath();
          ctx.arc(wx, s.y, 38, -0.95, 0.95);
          ctx.stroke();
          ctx.strokeStyle = '#ECFEFF';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(wx - s.dir * 8, s.y, 28, -0.85, 0.85);
          ctx.stroke();
        } else if (s.kind === 'earth') {
          for (const t of s.tiles) {
            const ex = tileCenterX(t);
            const spikeH = (68 + (t % 2) * 16) * Math.sin(Math.min(1, prog * 1.4) * Math.PI);
            ctx.beginPath();
            ctx.moveTo(ex - 16, groundY);
            ctx.lineTo(ex, groundY - spikeH);
            ctx.lineTo(ex + 16, groundY);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#FDE68A';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        } else if (s.kind === 'charge') {
          ctx.lineWidth = 20 * (1 - prog * 0.5);
          ctx.beginPath();
          ctx.moveTo(s.x, groundY - 40);
          ctx.lineTo(s.targetX, groundY - 40);
          ctx.stroke();
        } else if (s.kind === 'chain_hook') {
          // Barbed frost-iron chain whipping between Executioner and player
          const curEndX = s.x + (s.targetX - s.x) * Math.min(1, prog * 2.2);
          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = 4;
          ctx.setLineDash([8, 5]);
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(curEndX, s.targetY);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.strokeStyle = '#E0F2FE';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(curEndX - 10, s.targetY - 10);
          ctx.lineTo(curEndX + 10, s.targetY);
          ctx.lineTo(curEndX - 10, s.targetY + 10);
          ctx.stroke();
        } else if (s.kind === 'arrow_rain') {
          for (const t of s.tiles) {
            const ax = tileCenterX(t);
            for (let k = -1; k <= 1; k++) {
              const dropY = groundY * Math.min(1, prog * 1.9 + k * 0.08);
              ctx.strokeStyle = '#BAE6FD';
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.moveTo(ax + k * 14 - 10, dropY - 58);
              ctx.lineTo(ax + k * 14, dropY);
              ctx.stroke();
            }
          }
        } else if (s.kind === 'whirlwind') {
          const rx = tileW * (0.95 + prog * 1.15);
          const ry = 26 + prog * 18;
          ctx.lineWidth = 10 * (1 - prog * 0.5);
          ctx.beginPath();
          ctx.ellipse(s.x, groundY - 38, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 3 * (1 - prog * 0.5);
          ctx.beginPath();
          ctx.ellipse(s.x, groundY - 46, rx * 0.82, ry * 0.72, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (s.kind === 'feather_beam') {
          if (s.tiles.length > 0) {
            const minX = tileCenterX(Math.min(...s.tiles)) - tileW * 0.4;
            const maxX = tileCenterX(Math.max(...s.tiles)) + tileW * 0.4;
            ctx.strokeStyle = '#F8D46B';
            ctx.lineWidth = 20 * (1 - prog * 0.55);
            ctx.beginPath();
            ctx.moveTo(minX, groundY - 44);
            ctx.lineTo(maxX, groundY - 44);
            ctx.stroke();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 6 * (1 - prog * 0.55);
            ctx.beginPath();
            ctx.moveTo(minX, groundY - 44);
            ctx.lineTo(maxX, groundY - 44);
            ctx.stroke();
          }
        } else if (s.kind === 'void_swap') {
          for (const pxPos of [s.x, s.targetX]) {
            ctx.strokeStyle = '#C084FC';
            ctx.lineWidth = 4 * (1 - prog * 0.4);
            ctx.beginPath();
            ctx.ellipse(pxPos, groundY - 50, 20 + prog * 24, 52 * (1 - prog * 0.3), 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (s.kind === 'pillar_drop') {
          const dropH = groundY * Math.min(1, prog * 2.4);
          ctx.fillStyle = 'rgba(248, 212, 107, 0.38)';
          ctx.fillRect(s.targetX - 24, 0, 48, dropH);
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#F8D46B';
          ctx.lineWidth = 2.4;
          ctx.fillRect(s.targetX - 18, Math.max(0, dropH - 76), 36, 76);
          ctx.strokeRect(s.targetX - 18, Math.max(0, dropH - 76), 36, 76);
        } else {
          ctx.lineWidth = 3.8 * (1 - prog * 0.5);
          ctx.beginPath();
          ctx.arc(s.x, s.y, 18 + prog * 70, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 10. Burst Particles (Velocity-aligned metallic spark streaks + elemental embers)
      for (let i = 0; i < sim.particles.length; i++) {
        const p = sim.particles[i];
        if (!p.active) continue;
        p.life -= simDt;
        if (p.life <= 0) {
          p.active = false;
          continue;
        }
        p.vy += p.gravity * simDt;
        p.x += p.vx * simDt;
        p.y += p.vy * simDt;
        const pa = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = pa;
        if (p.streak) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.4, p.size * 0.55);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        }
      }
      ctx.globalAlpha = 1;

      // 11. Floating Combat Numbers
      for (let i = 0; i < sim.texts.length; i++) {
        const ft = sim.texts[i];
        if (!ft.active) continue;
        ft.life -= dt;
        if (ft.life <= 0) {
          ft.active = false;
          continue;
        }
        ft.y = Math.max(26, ft.y + ft.vy * dt);
        ft.vy *= 0.94;
        const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.8);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `700 ${Math.round(16 * ft.scale)}px "JetBrains Mono", "Noto Sans SC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(5, 8, 14, 0.92)';
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      // 11B. World-Space High-Contrast B&W / Crimson-Gold Inverted Silhouette Impact Frame
      // Renders INSIDE the zoomed camera transform so fighters freeze at peak impact pose on pure obsidian!
      if (sim.impactFrameTimer > 0.001) {
        const ir = sim.impactFrameTimer / Math.max(0.01, sim.impactFrameMax);
        const isFirstHalf = ir > 0.45;
        const useBW =
          (sim.impactStyle === 'bw_invert' && isFirstHalf) ||
          (sim.impactStyle === 'crimson_gold' && !isFirstHalf);

        // Oversized opaque high-contrast backdrop (covers full zoomed viewport edges!)
        ctx.save();
        ctx.fillStyle = useBW ? '#040509' : '#0b0206';
        ctx.fillRect(-w * 0.5, -h * 0.5, w * 2, h * 2);

        // Dramatic tapered radial speed-wedges centered on impact focal point
        const fx = Math.max(w * 0.14, Math.min(w * 0.86, sim.cameraFocusX));
        const fy = Math.max(h * 0.2, Math.min(h * 0.82, sim.cameraFocusY));
        const wedgeCount = 20;
        const maxR = Math.hypot(w, h) * 1.1;
        for (let rIdx = 0; rIdx < wedgeCount; rIdx++) {
          const ang = (rIdx / wedgeCount) * Math.PI * 2 + (isFirstHalf ? 0.11 : 0.27);
          const innerR = 64 + (rIdx % 3) * 30;
          const halfSpread = 0.014 + (rIdx % 2) * 0.011;
          ctx.fillStyle = useBW
            ? rIdx % 4 === 0
              ? sim.impactAccent
              : 'rgba(255, 255, 255, 0.88)'
            : rIdx % 2 === 0
              ? '#EF4444'
              : '#F8D46B';
          ctx.globalAlpha = (0.34 + (rIdx % 3) * 0.12) * Math.min(1, ir * 1.4);
          ctx.beginPath();
          ctx.moveTo(fx + Math.cos(ang) * innerR, fy + Math.sin(ang) * innerR);
          ctx.lineTo(
            fx + Math.cos(ang - halfSpread) * maxR,
            fy + Math.sin(ang - halfSpread) * maxR
          );
          ctx.lineTo(
            fx + Math.cos(ang + halfSpread) * maxR,
            fy + Math.sin(ang + halfSpread) * maxR
          );
          ctx.closePath();
          ctx.fill();
        }

        // Stark ground horizon cut line beneath fighters
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = useBW ? '#FFFFFF' : '#F8D46B';
        ctx.fillRect(-w * 0.5, groundY - 1, w * 2, 2.5);
        ctx.globalAlpha = 1;

        // Re-render both fighters as stark B&W-invert or Crimson-Gold high-contrast silhouettes!
        const bossSil: SilhouetteOverride = useBW
          ? { body: '#FFFFFF', rim: '#FFFFFF', weapon: '#F8D46B', eye: '#EF4444' }
          : { body: '#EF4444', rim: '#F8D46B', weapon: '#FFFBEB', eye: '#FFFBEB' };
        const playerSil: SilhouetteOverride = useBW
          ? { body: '#FFFFFF', rim: '#FFFFFF', weapon: '#FFFFFF', eye: sim.impactAccent }
          : { body: '#FFFBEB', rim: '#F8D46B', weapon: '#F8D46B', eye: '#EF4444' };

        drawFighter(
          ctx,
          bDrawX,
          groundY,
          bFacing,
          true,
          enemyId,
          1,
          [],
          0,
          bSnap.staggeredThisTurn,
          0,
          cur.bossPhase,
          bActionId,
          actionProg,
          sim.time,
          bossSil
        );
        drawFighter(
          ctx,
          pDrawX,
          groundY,
          pFacing,
          false,
          enemyId,
          1,
          [],
          0,
          pSnap.staggeredThisTurn,
          0,
          cur.bossPhase,
          pActionId,
          actionProg,
          sim.time,
          playerSil,
          {
            heroId: pSnap.heroId ?? cur.player.heroId,
            transformed: (pSnap.transformedTurnsRemaining ?? 0) > 0,
          }
        );
        ctx.restore();
      }

      ctx.restore();

      // 12. Screen-Space Full-Screen Horizon-Splitting Blade Slash (刀光横贯全屏) & Cinematic Letterbox
      ctx.save();
      ctx.scale(dpr, dpr);

      if (sim.screenSlashTimer > 0.001 && sim.impactFullScreenSlash) {
        const sr = sim.screenSlashTimer / Math.max(0.01, sim.screenSlashMax); // 1 -> 0
        const slashProg = 1 - sr;
        const fx = Math.max(w * 0.14, Math.min(w * 0.86, sim.cameraFocusX));
        const fy = Math.max(h * 0.2, Math.min(h * 0.8, sim.cameraFocusY));
        const span = Math.hypot(w, h) * 1.15;

        const drawScreenCut = (angle: number, thicknessScale: number, primaryCol: string) => {
          ctx.save();
          ctx.translate(fx, fy);
          ctx.rotate(angle);
          const halfLen = span * Math.min(1, 0.35 + slashProg * 3.8);
          const outerHalfH = (26 * sr + 2) * thicknessScale;
          const coreHalfH = (11 * sr + 1) * thicknessScale;

          // Outer crimson / gold energy ribbon (tapered razor diamond spanning edge to edge!)
          ctx.globalAlpha = Math.min(1, sr * 1.35) * 0.82;
          ctx.fillStyle = primaryCol;
          ctx.beginPath();
          ctx.moveTo(-halfLen, 0);
          ctx.quadraticCurveTo(0, -outerHalfH, halfLen, 0);
          ctx.quadraticCurveTo(0, outerHalfH, -halfLen, 0);
          ctx.closePath();
          ctx.fill();

          // Blinding pure-white razor core cutting all the way across screen!
          ctx.globalAlpha = Math.min(1, sr * 1.6);
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(-halfLen * 1.04, 0);
          ctx.quadraticCurveTo(0, -coreHalfH, halfLen * 1.04, 0);
          ctx.quadraticCurveTo(0, coreHalfH, -halfLen * 1.04, 0);
          ctx.closePath();
          ctx.fill();

          // Crisp diamond slash sparks scattered along the full-screen cut
          ctx.fillStyle = '#FFFBEB';
          for (let sp = -3; sp <= 3; sp++) {
            if (sp === 0) continue;
            const sx = sp * (w * 0.12) + slashProg * sp * 34;
            const sy = (sp % 2 === 0 ? -1 : 1) * (8 + slashProg * 22);
            const sz = (5.5 - Math.abs(sp) * 0.8) * sr;
            if (sz <= 0.6) continue;
            ctx.beginPath();
            ctx.moveTo(sx - sz * 2.2, sy);
            ctx.lineTo(sx, sy - sz * 0.65);
            ctx.lineTo(sx + sz * 2.2, sy);
            ctx.lineTo(sx, sy + sz * 0.65);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        };

        drawScreenCut(sim.impactSlashAngle, 1.0, sim.impactAccent);
        if (sim.impactCrossSlash) {
          drawScreenCut(-sim.impactSlashAngle * 1.35 + 0.42, 0.72, sim.impactSecondary);
        }

        // Blinding central clash star-flare at impact point
        const flareR = 78 * sr;
        ctx.save();
        ctx.globalAlpha = Math.min(1, sr * 1.4);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(fx - flareR * 1.35, fy);
        ctx.lineTo(fx - 7 * sr, fy - 7 * sr);
        ctx.lineTo(fx, fy - flareR);
        ctx.lineTo(fx + 7 * sr, fy - 7 * sr);
        ctx.lineTo(fx + flareR * 1.35, fy);
        ctx.lineTo(fx + 7 * sr, fy + 7 * sr);
        ctx.lineTo(fx, fy + flareR);
        ctx.lineTo(fx - 7 * sr, fy + 7 * sr);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      if (sim.whiteFlash > 0.01 && sim.impactFrameTimer <= 0.001) {
        ctx.fillStyle = `rgba(248, 250, 252, ${sim.whiteFlash * 0.34})`;
        ctx.fillRect(0, 0, w, h);
      }

      // Cinematic Letterbox Bars during key moments
      if (sim.letterboxTimer > 0.001) {
        const prog = 1 - sim.letterboxTimer / Math.max(0.1, sim.letterboxMax);
        const envelope =
          prog < 0.14 ? prog / 0.14 : prog > 0.75 ? (1 - prog) / 0.25 : 1;
        const barH = Math.round(24 * Math.max(0, Math.min(1, envelope)));
        if (barH > 0) {
          ctx.fillStyle = 'rgba(4, 7, 12, 0.94)';
          ctx.fillRect(0, 0, w, barH);
          ctx.fillRect(0, h - barH, w, barH);
          ctx.fillStyle = sim.impactAccent;
          ctx.globalAlpha = 0.55 * envelope;
          ctx.fillRect(0, barH - 1, w, 1.5);
          ctx.fillRect(0, h - barH, w, 1.5);
          ctx.globalAlpha = 1;
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const getTileFromPointer = (clientX: number, clientY: number): number | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const { padX, tileW, tileH, groundY } = getTileGeometry(rect.width, rect.height);
    if (y < groundY - 90 || y > groundY + tileH + 16) return null;
    const idx = Math.floor((x - padX) / tileW) + 1;
    const bounds = getTerrainBounds(stateRef.current.terrain);
    if (idx < bounds.minTile || idx > bounds.maxTile) return null;
    return idx;
  };

  return (
    <div
      ref={containerRef}
      data-testid="arena-viewport"
      className="relative w-full h-full overflow-hidden select-none bg-[#080b11]"
      onMouseMove={(e) => {
        hoveredTileRef.current = getTileFromPointer(e.clientX, e.clientY);
      }}
      onMouseLeave={() => {
        hoveredTileRef.current = null;
      }}
      onClick={(e) => {
        if (!aimOverlay || !onTileClick) return;
        const tile = getTileFromPointer(e.clientX, e.clientY);
        if (tile !== null) onTileClick(tile);
      }}
    >
      <img
        src={ARENA_BG_URL}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-colors duration-700"
        style={{
          background:
            bossPhase === 2
              ? 'radial-gradient(ellipse at 50% 45%, rgba(28, 9, 16, 0.14) 38%, rgba(5, 7, 13, 0.72) 100%), linear-gradient(180deg, rgba(28, 9, 16, 0.52) 0%, rgba(12, 14, 22, 0.28) 60%, rgba(7, 10, 16, 0.93) 100%)'
              : 'radial-gradient(ellipse at 50% 45%, rgba(12, 20, 32, 0.08) 40%, rgba(4, 7, 13, 0.68) 100%), linear-gradient(180deg, rgba(8, 12, 19, 0.42) 0%, rgba(9, 13, 21, 0.26) 60%, rgba(7, 10, 16, 0.93) 100%)',
        }}
      />
      <canvas
        ref={canvasRef}
        data-testid="arena-canvas"
        className={`relative z-10 block w-full h-full ${aimOverlay ? 'cursor-crosshair' : 'cursor-default'}`}
      />
      {activeCutIn && (
        <div
          key={cutInSignal}
          data-testid="key-moment-cutin"
          className="pointer-events-none absolute left-2.5 sm:left-6 top-10 sm:top-14 z-20 animate-phase-banner"
        >
          <div
            className="bg-[#080d16]/94 border-l-4 border-y border-r border-y-[#243247] border-r-[#243247] px-3 sm:px-5 py-1.5 sm:py-2.5 shadow-2xl"
            style={{ borderLeftColor: activeCutIn.accentColor }}
          >
            <div
              className="font-display text-sm sm:text-lg md:text-xl font-bold tracking-[0.14em] sm:tracking-[0.18em]"
              style={{ color: activeCutIn.accentColor }}
            >
              {activeCutIn.title}
            </div>
            <div className="text-[10px] sm:text-[11px] tracking-[0.08em] sm:tracking-[0.1em] text-[#cfdbe8] mt-0.5">
              {activeCutIn.subtitle}
            </div>
          </div>
        </div>
      )}
      {aimOverlay && !playback && (
        <div className="pointer-events-none absolute inset-x-0 top-9 sm:top-12 flex justify-center z-20 px-2 sm:px-4">
          <div className="px-2.5 sm:px-3.5 py-1 bg-[#0b1019]/92 border border-[#F8D46B]/60 text-[11px] sm:text-xs text-[#F8D46B] text-center max-w-full truncate">
            {aimOverlay.kind === 'frost_sigil'
              ? '点击高亮战场格指定「凛霜法阵」落点'
              : aimOverlay.kind === 'ember_mine'
                ? '点击高亮战场格埋设「炽炎地雷」'
                : aimOverlay.kind === 'bulwark_stone_sigil'
                  ? '点击高亮战场格升起「磐石壁垒阵」'
                  : aimOverlay.kind === 'sky_thunder_sigil'
                    ? '点击高亮战场格布设「天雷引阵」'
                    : aimOverlay.kind === 'gale_vortex_sigil'
                      ? '点击高亮战场格布设「聚风漩涡」'
                      : aimOverlay.kind === 'cross_place'
                        ? '点击高亮战场格插下「十字架」（光环覆左右1格）'
                        : aimOverlay.kind === 'cross_blink'
                          ? '点击目标十字架所在格发动「圣域瞬步」'
                          : aimOverlay.kind === 'divine_retribution'
                            ? '点击目标十字架所在格降下「神降天罚」圣雷'
                            : `点击战场 ${getTerrainBounds(terrain).minTile}~${getTerrainBounds(terrain).maxTile} 格指定「雷击」落雷点`}
          </div>
        </div>
      )}
    </div>
  );
};
