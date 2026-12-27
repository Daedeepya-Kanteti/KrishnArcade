// Game 1: Makhan Chor 3D — Stylized Low-Poly Isometric Courtyard Stealth Puzzle.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Clock,
  Droplets,
  RotateCcw,
  Trophy,
  X,
} from 'lucide-react';
import { GameHeader } from '../components/GameHeader';
import { LevelSelectModal } from '../components/LevelSelectModal';
import { PeacockFeatherIcon, MakhanPotIcon } from '../components/FestiveArtwork';
import { ControlsCheatSheet } from '../components/ControlsCheatSheet';
import { ShareScoreButton, StarRating } from '../components/StarRating';
import { countGameStars, isLowQuality, LEVEL_CLEAR_DROPS_REWARD } from '../utils/storage';
import {
  createCourtyardRenderer,
  createFloatingFireflies,
  createGlowSpriteTexture,
  createLanternPillar,
  createStoneTileTextures,
  createTwinklingStars,
  disposeObject3D,
} from '../three/sceneUtils';
import {
  createGuardModel,
  createKrishnaModel,
  createMakhanPotModel,
} from '../three/models';
import {
  buildThemeEnvironment,
  createThemedObstacle,
  disposeThemeGroup,
  getLevelTheme,
  ThemeAnimItem,
  updateThemeWallFade,
  WallFadeEntry,
} from '../three/makhanThemes';
import { createOrbitCameraRig } from '../three/cameraRig';
import { animateArticulatedCharacter, ArticulatedCharacterRig } from '../three/humanCharacter';
import {
  playButtonTap,
  playCaughtSound,
  playFeatherChime,
  playSoftStep,
  playVictoryCelebration,
} from '../utils/sound';

type Direction = 'N' | 'E' | 'S' | 'W';
type GamePhase = 'PLAYING' | 'LEVEL_WIN' | 'CAUGHT' | 'TIMES_UP' | 'ALL_CLEAR';
type PropKind = 'pillar' | 'pots';

interface Coord {
  x: number;
  y: number;
}

interface ObstacleDef extends Coord {
  kind: PropKind;
}

interface GuardDef {
  id: string;
  role: 'yashoda' | 'gopi';
  name: string;
  x: number;
  y: number;
  cycle: Direction[];
  cone: boolean;
}

interface GuardState extends GuardDef {
  cycleIndex: number;
  facing: Direction;
  distractedTurns: number;
}

interface LevelDef {
  level: number;
  title: string;
  start: Coord;
  pot: Coord;
  obstacles: ObstacleDef[];
  feathers: number;
  par: number;
  maxMoves: number;
  guards: GuardDef[];
}

interface Particle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface RecoilAnim {
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  elapsed: number;
  duration: number;
}

const GRID_SIZE = 6;
const CELL = 1.05;

const DIR_DELTA: Record<Direction, Coord> = {
  N: { x: 0, y: -1 },
  E: { x: 1, y: 0 },
  S: { x: 0, y: 1 },
  W: { x: -1, y: 0 },
};

const OPPOSITE_DIR: Record<Direction, Direction> = {
  N: 'S',
  E: 'W',
  S: 'N',
  W: 'E',
};

const DIR_YAW: Record<Direction, number> = {
  N: 0, // faces -Z
  W: Math.PI / 2, // faces -X
  S: Math.PI, // faces +Z
  E: -Math.PI / 2, // faces +X
};

const LEVELS: LevelDef[] = [
  {
    level: 1,
    title: 'Veranda Sneak',
    start: { x: 0, y: 5 },
    pot: { x: 5, y: 0 },
    obstacles: [
      { x: 2, y: 5, kind: 'pots' },
      { x: 5, y: 3, kind: 'pillar' },
      { x: 0, y: 2, kind: 'pots' },
      { x: 2, y: 2, kind: 'pillar' },
      { x: 3, y: 3, kind: 'pots' },
    ],
    feathers: 2,
    par: 10,
    maxMoves: 16,
    guards: [
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 3, y: 1, cycle: ['E', 'S', 'E', 'S'], cone: false },
    ],
  },
  {
    level: 2,
    title: 'Garden Edge',
    start: { x: 5, y: 5 },
    pot: { x: 0, y: 0 },
    obstacles: [
      { x: 3, y: 5, kind: 'pillar' },
      { x: 5, y: 2, kind: 'pots' },
      { x: 0, y: 3, kind: 'pots' },
      { x: 2, y: 0, kind: 'pillar' },
      { x: 2, y: 3, kind: 'pillar' },
    ],
    feathers: 2,
    par: 12,
    maxMoves: 17,
    guards: [
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 3, y: 1, cycle: ['W', 'S', 'N', 'W'], cone: false },
      { id: 'g2', role: 'gopi', name: 'Gopi', x: 1, y: 4, cycle: ['S', 'E', 'E', 'S'], cone: false },
    ],
  },
  {
    level: 3,
    title: "Yashoda's Watch",
    start: { x: 2, y: 5 },
    pot: { x: 3, y: 0 },
    obstacles: [
      { x: 2, y: 3, kind: 'pillar' },
      { x: 0, y: 3, kind: 'pots' },
      { x: 5, y: 2, kind: 'pillar' },
      { x: 4, y: 4, kind: 'pots' },
      { x: 3, y: 1, kind: 'pots' },
    ],
    feathers: 2,
    par: 9,
    maxMoves: 14,
    guards: [
      { id: 'y1', role: 'yashoda', name: 'Yashoda', x: 4, y: 2, cycle: ['E', 'S', 'N', 'E'], cone: true },
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 1, y: 2, cycle: ['W', 'N', 'W', 'S'], cone: false },
    ],
  },
  {
    level: 4,
    title: 'Courtyard Arch',
    start: { x: 0, y: 0 },
    pot: { x: 5, y: 5 },
    obstacles: [
      { x: 2, y: 0, kind: 'pots' },
      { x: 5, y: 2, kind: 'pillar' },
      { x: 0, y: 3, kind: 'pillar' },
      { x: 2, y: 5, kind: 'pots' },
      { x: 2, y: 2, kind: 'pillar' },
      { x: 3, y: 3, kind: 'pots' },
    ],
    feathers: 2,
    par: 11,
    maxMoves: 16,
    guards: [
      { id: 'y1', role: 'yashoda', name: 'Yashoda', x: 4, y: 1, cycle: ['E', 'S', 'W', 'N'], cone: true },
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 1, y: 4, cycle: ['S', 'E', 'N', 'W'], cone: false },
      { id: 'g2', role: 'gopi', name: 'Gopi', x: 3, y: 1, cycle: ['W', 'S', 'S', 'W'], cone: false },
    ],
  },
  {
    level: 5,
    title: 'Twin Lanterns',
    start: { x: 0, y: 2 },
    pot: { x: 5, y: 3 },
    obstacles: [
      { x: 1, y: 2, kind: 'pillar' },
      { x: 3, y: 0, kind: 'pillar' },
      { x: 3, y: 5, kind: 'pots' },
      { x: 4, y: 3, kind: 'pots' },
      { x: 2, y: 4, kind: 'pillar' },
    ],
    feathers: 2,
    par: 13,
    maxMoves: 18,
    guards: [
      { id: 'y1', role: 'yashoda', name: 'Yashoda', x: 3, y: 2, cycle: ['N', 'E', 'S', 'W'], cone: true },
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 1, y: 0, cycle: ['S', 'E', 'S', 'E'], cone: false },
      { id: 'g2', role: 'gopi', name: 'Gopi', x: 4, y: 5, cycle: ['N', 'W', 'N', 'E'], cone: false },
    ],
  },
  {
    level: 6,
    title: 'Spice Pantry',
    start: { x: 5, y: 2 },
    pot: { x: 0, y: 3 },
    obstacles: [
      { x: 4, y: 2, kind: 'pillar' },
      { x: 2, y: 0, kind: 'pots' },
      { x: 2, y: 5, kind: 'pillar' },
      { x: 1, y: 3, kind: 'pillar' },
      { x: 3, y: 4, kind: 'pots' },
      { x: 2, y: 1, kind: 'pots' },
    ],
    feathers: 2,
    par: 9,
    maxMoves: 14,
    guards: [
      { id: 'y1', role: 'yashoda', name: 'Yashoda', x: 2, y: 3, cycle: ['E', 'S', 'W', 'N'], cone: true },
      { id: 'y2', role: 'yashoda', name: 'Yashoda', x: 4, y: 0, cycle: ['S', 'W', 'S', 'E'], cone: true },
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 0, y: 1, cycle: ['E', 'S', 'E', 'N'], cone: false },
    ],
  },
  {
    level: 7,
    title: 'Pillar Crossing',
    start: { x: 3, y: 0 },
    pot: { x: 2, y: 5 },
    obstacles: [
      { x: 3, y: 1, kind: 'pillar' },
      { x: 0, y: 2, kind: 'pillar' },
      { x: 5, y: 3, kind: 'pots' },
      { x: 2, y: 4, kind: 'pots' },
      { x: 4, y: 3, kind: 'pillar' },
      { x: 1, y: 3, kind: 'pots' },
    ],
    feathers: 2,
    par: 13,
    maxMoves: 18,
    guards: [
      { id: 'y1', role: 'yashoda', name: 'Yashoda', x: 1, y: 1, cycle: ['N', 'E', 'S', 'W'], cone: true },
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 4, y: 1, cycle: ['E', 'S', 'W', 'N'], cone: false },
      { id: 'g2', role: 'gopi', name: 'Gopi', x: 2, y: 2, cycle: ['W', 'N', 'E', 'S'], cone: true },
    ],
  },
  {
    level: 8,
    title: 'Midnight Cloister',
    start: { x: 5, y: 0 },
    pot: { x: 0, y: 5 },
    obstacles: [
      { x: 3, y: 0, kind: 'pillar' },
      { x: 5, y: 3, kind: 'pots' },
      { x: 0, y: 2, kind: 'pillar' },
      { x: 3, y: 5, kind: 'pots' },
      { x: 2, y: 2, kind: 'pillar' },
      { x: 4, y: 4, kind: 'pots' },
    ],
    feathers: 2,
    par: 12,
    maxMoves: 17,
    guards: [
      { id: 'y1', role: 'yashoda', name: 'Yashoda', x: 2, y: 1, cycle: ['N', 'E', 'W', 'N'], cone: true },
      { id: 'y2', role: 'yashoda', name: 'Yashoda', x: 3, y: 4, cycle: ['S', 'W', 'S', 'E'], cone: true },
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 4, y: 2, cycle: ['E', 'N', 'E', 'S'], cone: false },
      { id: 'g2', role: 'gopi', name: 'Gopi', x: 1, y: 3, cycle: ['W', 'S', 'W', 'N'], cone: false },
    ],
  },
  {
    level: 9,
    title: 'Royal Store',
    start: { x: 0, y: 4 },
    pot: { x: 5, y: 1 },
    obstacles: [
      { x: 2, y: 5, kind: 'pillar' },
      { x: 5, y: 3, kind: 'pots' },
      { x: 0, y: 1, kind: 'pots' },
      { x: 3, y: 0, kind: 'pillar' },
      { x: 2, y: 3, kind: 'pillar' },
      { x: 4, y: 4, kind: 'pots' },
    ],
    feathers: 3,
    par: 9,
    maxMoves: 14,
    guards: [
      { id: 'y1', role: 'yashoda', name: 'Yashoda', x: 2, y: 1, cycle: ['N', 'W', 'N', 'W'], cone: true },
      { id: 'y2', role: 'yashoda', name: 'Yashoda', x: 4, y: 2, cycle: ['S', 'E', 'S', 'E'], cone: true },
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 3, y: 4, cycle: ['S', 'E', 'S', 'W'], cone: false },
      { id: 'g2', role: 'gopi', name: 'Gopi', x: 1, y: 0, cycle: ['N', 'E', 'W', 'N'], cone: false },
    ],
  },
  {
    level: 10,
    title: 'Grand Darbar Maze',
    start: { x: 4, y: 5 },
    pot: { x: 1, y: 0 },
    obstacles: [
      { x: 2, y: 5, kind: 'pillar' },
      { x: 5, y: 3, kind: 'pots' },
      { x: 0, y: 2, kind: 'pillar' },
      { x: 3, y: 0, kind: 'pots' },
      { x: 4, y: 3, kind: 'pillar' },
      { x: 1, y: 2, kind: 'pots' },
      { x: 3, y: 1, kind: 'pots' },
    ],
    feathers: 3,
    par: 9,
    maxMoves: 14,
    guards: [
      { id: 'y1', role: 'yashoda', name: 'Yashoda', x: 1, y: 4, cycle: ['W', 'S', 'W', 'N'], cone: true },
      { id: 'y2', role: 'yashoda', name: 'Yashoda', x: 4, y: 1, cycle: ['E', 'N', 'E', 'S'], cone: true },
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 2, y: 3, cycle: ['W', 'S', 'W', 'N'], cone: false },
      { id: 'g2', role: 'gopi', name: 'Gopi', x: 0, y: 0, cycle: ['E', 'S', 'E', 'N'], cone: false },
    ],
  },
];

const MAKHAN_LEVEL_ENTRIES = LEVELS.map((l) => ({
  level: l.level,
  title: l.title,
  meta: `${l.maxMoves} moves`,
}));

function coordKey(x: number, y: number): string {
  return `${x},${y}`;
}

function inBounds(x: number, y: number): boolean {
  return x >= 0 && x < GRID_SIZE && y >= 0 && y < GRID_SIZE;
}

function gridToWorld(gx: number, gy: number): { x: number; z: number } {
  return {
    x: (gx - (GRID_SIZE - 1) / 2) * CELL,
    z: (gy - (GRID_SIZE - 1) / 2) * CELL,
  };
}

function getVisionTiles(guard: GuardState, obstacleSet: Set<string>): Coord[] {
  const tiles: Coord[] = [];
  const d = DIR_DELTA[guard.facing];
  const px = -d.y;
  const py = d.x;

  const t1x = guard.x + d.x;
  const t1y = guard.y + d.y;
  if (!inBounds(t1x, t1y) || obstacleSet.has(coordKey(t1x, t1y))) {
    return tiles;
  }
  tiles.push({ x: t1x, y: t1y });

  const t2x = guard.x + d.x * 2;
  const t2y = guard.y + d.y * 2;
  if (!inBounds(t2x, t2y) || obstacleSet.has(coordKey(t2x, t2y))) {
    return tiles;
  }
  tiles.push({ x: t2x, y: t2y });

  if (guard.cone) {
    const lx = t2x + px;
    const ly = t2y + py;
    if (inBounds(lx, ly) && !obstacleSet.has(coordKey(lx, ly))) {
      tiles.push({ x: lx, y: ly });
    }
    const rx = t2x - px;
    const ry = t2y - py;
    if (inBounds(rx, ry) && !obstacleSet.has(coordKey(rx, ry))) {
      tiles.push({ x: rx, y: ry });
    }
  }

  return tiles;
}

function findCatcher(
  pos: Coord,
  guards: GuardState[],
  obstacleSet: Set<string>
): GuardState | null {
  let found: GuardState | null = null;
  for (const g of guards) {
    const onSameTile = g.x === pos.x && g.y === pos.y;
    const inVision =
      g.distractedTurns === 0 &&
      getVisionTiles(g, obstacleSet).some((t) => t.x === pos.x && t.y === pos.y);
    if (onSameTile || inVision) {
      if (g.role === 'yashoda') return g;
      if (!found) found = g;
    }
  }
  return found;
}

function findPath(start: Coord, goal: Coord, blocked: Set<string>): Direction[] {
  if (start.x === goal.x && start.y === goal.y) return [];
  const queue: Array<{ x: number; y: number; path: Direction[] }> = [
    { x: start.x, y: start.y, path: [] },
  ];
  const visited = new Set<string>([coordKey(start.x, start.y)]);
  const dirs: Direction[] = ['N', 'E', 'S', 'W'];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const dir of dirs) {
      const nx = curr.x + DIR_DELTA[dir].x;
      const ny = curr.y + DIR_DELTA[dir].y;
      const key = coordKey(nx, ny);
      if (!inBounds(nx, ny) || visited.has(key) || blocked.has(key)) continue;
      const nextPath = [...curr.path, dir];
      if (nx === goal.x && ny === goal.y) return nextPath;
      visited.add(key);
      queue.push({ x: nx, y: ny, path: nextPath });
    }
  }
  return [];
}

function initGuards(def: LevelDef): GuardState[] {
  return def.guards.map((g) => ({
    ...g,
    cycleIndex: 0,
    facing: g.cycle[0],
    distractedTurns: 0,
  }));
}

function pickAwayDirection(guard: GuardState, krishna: Coord): Direction {
  const dx = krishna.x - guard.x;
  const dy = krishna.y - guard.y;
  const toward: Direction =
    Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'E' : 'W') : dy >= 0 ? 'S' : 'N';
  return OPPOSITE_DIR[toward];
}

function pickTowardDirection(from: Coord, to: Coord): Direction {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'E' : 'W';
  return dy >= 0 ? 'S' : 'N';
}

function checkLevelReachability(def: LevelDef): { reachable: boolean; minMoves: number; pureBorderOpen: boolean } {
  const obstacleSet = new Set(def.obstacles.map((o) => coordKey(o.x, o.y)));
  const guardSet = new Set(def.guards.map((g) => coordKey(g.x, g.y)));
  const isBorderTile = (x: number, y: number) =>
    x === 0 || x === GRID_SIZE - 1 || y === 0 || y === GRID_SIZE - 1;

  // Check whether any outer-border-only path exists ignoring guards
  const bq: Coord[] = [{ ...def.start }];
  const bv = new Set<string>([coordKey(def.start.x, def.start.y)]);
  let pureBorderOpen = false;
  const dirs: Direction[] = ['N', 'E', 'S', 'W'];
  while (bq.length > 0) {
    const curr = bq.shift()!;
    if (curr.x === def.pot.x && curr.y === def.pot.y) {
      pureBorderOpen = true;
      break;
    }
    for (const dir of dirs) {
      const nx = curr.x + DIR_DELTA[dir].x;
      const ny = curr.y + DIR_DELTA[dir].y;
      const key = coordKey(nx, ny);
      if (!inBounds(nx, ny) || !isBorderTile(nx, ny) || obstacleSet.has(key) || bv.has(key)) continue;
      bv.add(key);
      bq.push({ x: nx, y: ny });
    }
  }

  // Time-expanded BFS checking zero-feather solvability within maxMoves
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const period = def.guards.reduce((acc, g) => (acc * g.cycle.length) / gcd(acc, g.cycle.length), 1);
  const dangerByTurn: Set<string>[] = Array.from({ length: period }, (_, t) => {
    const set = new Set<string>();
    for (const g of def.guards) {
      const state: GuardState = { ...g, cycleIndex: t % g.cycle.length, facing: g.cycle[t % g.cycle.length], distractedTurns: 0 };
      for (const tile of getVisionTiles(state, obstacleSet)) {
        set.add(coordKey(tile.x, tile.y));
      }
    }
    return set;
  });

  if (dangerByTurn[0].has(coordKey(def.start.x, def.start.y))) {
    return { reachable: false, minMoves: -1, pureBorderOpen };
  }

  const queue: Array<{ x: number; y: number; t: number }> = [{ x: def.start.x, y: def.start.y, t: 0 }];
  const visited = new Set<string>([`${def.start.x},${def.start.y},0`]);
  const actions: Array<Direction | 'WAIT'> = ['N', 'E', 'S', 'W', 'WAIT'];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr.t >= def.maxMoves) continue;
    const nt = curr.t + 1;
    const nm = nt % period;
    for (const act of actions) {
      const nx = act === 'WAIT' ? curr.x : curr.x + DIR_DELTA[act].x;
      const ny = act === 'WAIT' ? curr.y : curr.y + DIR_DELTA[act].y;
      const nk = coordKey(nx, ny);
      if (!inBounds(nx, ny) || obstacleSet.has(nk) || guardSet.has(nk)) continue;
      if (dangerByTurn[curr.t % period].has(nk)) continue;
      if (nx === def.pot.x && ny === def.pot.y) {
        return { reachable: true, minMoves: nt, pureBorderOpen };
      }
      if (dangerByTurn[nm].has(nk)) continue;
      const sk = `${nx},${ny},${nm}`;
      if (visited.has(sk)) continue;
      visited.add(sk);
      queue.push({ x: nx, y: ny, t: nt });
    }
  }
  return { reachable: false, minMoves: -1, pureBorderOpen };
}

export { checkLevelReachability };

function mapKeyToDir(key: string): Direction | null {
  const k = key.toLowerCase();
  if (k === 'arrowup' || k === 'w') return 'N';
  if (k === 'arrowdown' || k === 's') return 'S';
  if (k === 'arrowleft' || k === 'a') return 'W';
  if (k === 'arrowright' || k === 'd') return 'E';
  return null;
}

interface MakhanChorProps {
  playerName: string;
  levelsCleared: number;
  levelStars?: Record<number, number>;
  festivalScore?: number;
  makhanDrops?: number;
  muted: boolean;
  onToggleMute: () => void;
  sfxMuted?: boolean;
  onToggleSfx?: () => void;
  onBack: () => void;
  onSwitchPlayer: () => void;
  onOpenLeaderboard: () => void;
  onRecordProgress: (
    deltaScore: number,
    levelCleared: number,
    runScore: number,
    stars?: number
  ) => void;
}

export function MakhanChor({
  playerName,
  levelsCleared,
  levelStars,
  festivalScore = 0,
  makhanDrops,
  muted,
  onToggleMute,
  sfxMuted,
  onToggleSfx,
  onBack,
  onSwitchPlayer,
  onOpenLeaderboard,
  onRecordProgress,
}: MakhanChorProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [levelIdx, setLevelIdx] = useState(0);
  const [moves, setMoves] = useState(0);
  const [feathers, setFeathers] = useState(LEVELS[0].feathers);
  const [runScore, setRunScore] = useState(0);
  const [levelEarned, setLevelEarned] = useState(0);
  const [lastStars, setLastStars] = useState(1);
  const [lastMovesBonus, setLastMovesBonus] = useState(0);
  const [phase, setPhase] = useState<GamePhase>('PLAYING');
  const [resultDismissed, setResultDismissed] = useState(false);

  useEffect(() => {
    setResultDismissed(false);
  }, [phase, levelIdx]);
  const [levelSelectOpen, setLevelSelectOpen] = useState(false);
  const [catcherName, setCatcherName] = useState('Yashoda');
  const [caughtFlashKey, setCaughtFlashKey] = useState(0);
  const [showCaughtFlash, setShowCaughtFlash] = useState(false);
  const [statusNote, setStatusNote] = useState('Reach the golden butter pot unseen.');
  const [callout, setCallout] = useState<{ id: number; text: string; tone: 'gold' | 'teal' | 'red' } | null>(null);
  const calloutTimerRef = useRef<number | null>(null);

  // Mutable simulation refs so Three.js runs without React re-mounts
  const levelIdxRef = useRef(0);
  const phaseRef = useRef<GamePhase>('PLAYING');
  const levelSelectOpenRef = useRef(false);
  const krishnaCoordRef = useRef<Coord>(LEVELS[0].start);
  const krishnaTargetYawRef = useRef<number>(DIR_YAW.N);
  const hopTimerRef = useRef(0);
  const recoilRef = useRef<RecoilAnim | null>(null);
  const guardsRef = useRef<GuardState[]>(initGuards(LEVELS[0]));
  const movesRef = useRef(0);
  const feathersRef = useRef(LEVELS[0].feathers);
  const runScoreRef = useRef(0);
  const shakeRef = useRef(0);
  const hitstopTimerRef = useRef(0);

  const autoPathRef = useRef<Direction[]>([]);
  const pathTimerRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const heldDirRef = useRef<Direction | null>(null);

  useEffect(() => {
    levelSelectOpenRef.current = levelSelectOpen;
  }, [levelSelectOpen]);

  const onRecordRef = useRef(onRecordProgress);
  useEffect(() => {
    onRecordRef.current = onRecordProgress;
  }, [onRecordProgress]);

  // Hooks into the active 3D scene
  const sceneApiRef = useRef<{
    loadLevel: (idx: number) => void;
    syncVision: () => void;
    spawnBurst: (gx: number, gy: number, count: number, colorHex: number) => void;
    syncGuards: () => void;
    resetCamera: () => void;
  } | null>(null);

  const clearAutoTimers = useCallback(() => {
    autoPathRef.current = [];
    if (pathTimerRef.current !== null) {
      window.clearTimeout(pathTimerRef.current);
      pathTimerRef.current = null;
    }
    if (holdTimerRef.current !== null) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    heldDirRef.current = null;
  }, []);

  const clearFlashTimer = useCallback(() => {
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = null;
    }
  }, []);

  const showCallout = useCallback((text: string, tone: 'gold' | 'teal' | 'red' = 'gold') => {
    setCallout({ id: Date.now() + Math.random(), text, tone });
    if (calloutTimerRef.current !== null) window.clearTimeout(calloutTimerRef.current);
    calloutTimerRef.current = window.setTimeout(() => setCallout(null), 980);
  }, []);

  useEffect(() => {
    return () => {
      clearFlashTimer();
      if (calloutTimerRef.current !== null) window.clearTimeout(calloutTimerRef.current);
    };
  }, [clearFlashTimer]);

  const resetLevel = useCallback(
    (idx: number, resetScore = false) => {
      clearAutoTimers();
      clearFlashTimer();
      const target = LEVELS[idx];
      levelIdxRef.current = idx;
      phaseRef.current = 'PLAYING';
      krishnaCoordRef.current = { ...target.start };
      krishnaTargetYawRef.current = DIR_YAW[pickTowardDirection(target.start, target.pot)];
      hopTimerRef.current = 0;
      recoilRef.current = null;
      shakeRef.current = 0;
      hitstopTimerRef.current = 0;
      guardsRef.current = initGuards(target);
      movesRef.current = 0;
      feathersRef.current = target.feathers;
      if (resetScore) runScoreRef.current = 0;

      setLevelIdx(idx);
      setMoves(0);
      setFeathers(target.feathers);
      setPhase('PLAYING');
      setLevelSelectOpen(false);
      setShowCaughtFlash(false);
      setCatcherName('Yashoda');
      setStatusNote('Reach the golden butter pot unseen.');
      if (resetScore) setRunScore(0);

      sceneApiRef.current?.loadLevel(idx);
    },
    [clearAutoTimers, clearFlashTimer]
  );

  const triggerCaught = useCallback(
    (catcher: GuardState, prevK: Coord, caughtAt: Coord) => {
      clearAutoTimers();
      clearFlashTimer();

      const fromW = gridToWorld(caughtAt.x, caughtAt.y);
      let toW: { x: number; z: number };
      if (prevK.x !== caughtAt.x || prevK.y !== caughtAt.y) {
        krishnaCoordRef.current = { ...prevK };
        toW = gridToWorld(prevK.x, prevK.y);
      } else {
        const dx = caughtAt.x - catcher.x;
        const dy = caughtAt.y - catcher.y;
        const len = Math.hypot(dx, dy) || 1;
        toW = {
          x: fromW.x + (dx / len) * 0.42,
          z: fromW.z + (dy / len) * 0.42,
        };
      }
      hopTimerRef.current = 0;
      recoilRef.current = {
        fromX: fromW.x,
        fromZ: fromW.z,
        toX: toW.x,
        toZ: toW.z,
        elapsed: 0,
        duration: 0.34,
      };
      shakeRef.current = 0.45;
      sceneApiRef.current?.spawnBurst(caughtAt.x, caughtAt.y, 18, 0xef4444);
      playCaughtSound();

      const name = catcher.role === 'yashoda' ? 'Yashoda' : catcher.name;
      setCatcherName(name);
      setCaughtFlashKey((k) => k + 1);
      setShowCaughtFlash(true);
      flashTimerRef.current = window.setTimeout(() => {
        setShowCaughtFlash(false);
        flashTimerRef.current = null;
      }, 460);

      phaseRef.current = 'CAUGHT';
      setPhase('CAUGHT');
      showCallout('Caught!', 'red');
      onRecordRef.current(0, Math.max(0, levelIdxRef.current), runScoreRef.current);
      setStatusNote(
        catcher.role === 'yashoda' ? 'Yashoda caught you!' : `${name} caught you!`
      );
    },
    [clearAutoTimers, clearFlashTimer, showCallout]
  );

  const advanceTurn = useCallback(
    (nextK: Coord, dir: Direction | null, isWait = false): GamePhase => {
      if (phaseRef.current !== 'PLAYING') return phaseRef.current;

      const lvl = LEVELS[levelIdxRef.current];
      const obstacleSet = new Set(lvl.obstacles.map((o) => coordKey(o.x, o.y)));
      const prevK = { ...krishnaCoordRef.current };

      if (!isWait && dir) {
        sceneApiRef.current?.spawnBurst(prevK.x, prevK.y, 7, 0xfde68a);
        krishnaCoordRef.current = nextK;
        krishnaTargetYawRef.current = DIR_YAW[dir];
        hopTimerRef.current = 0.22;
        playSoftStep();
      } else {
        playButtonTap();
      }

      const nextMoves = movesRef.current + 1;
      movesRef.current = nextMoves;
      setMoves(nextMoves);

      // 1. Strict caught check immediately after Krishna's move
      const immediateCatcher = findCatcher(nextK, guardsRef.current, obstacleSet);
      if (immediateCatcher) {
        triggerCaught(immediateCatcher, prevK, nextK);
        return 'CAUGHT';
      }

      // 2. Reached Makhan pot unseen!
      if (nextK.x === lvl.pot.x && nextK.y === lvl.pot.y) {
        clearAutoTimers();
        const extraMoves = Math.max(0, lvl.maxMoves - nextMoves);
        const movesBonus = extraMoves * 20;
        const featherBonus = feathersRef.current * 40;
        const earned = 120 + lvl.level * 30 + movesBonus + featherBonus;
        const nextTotal = runScoreRef.current + earned;
        const earnedStars =
          nextMoves <= lvl.par ? (feathersRef.current >= lvl.feathers ? 3 : 2) : 1;
        runScoreRef.current = nextTotal;
        setLevelEarned(earned);
        setLastMovesBonus(movesBonus);
        setLastStars(earnedStars);
        setRunScore(nextTotal);
        shakeRef.current = 0.34;
        hitstopTimerRef.current = 0.042;
        showCallout(
          levelIdxRef.current === LEVELS.length - 1 ? `MASTER! +${earned}` : `+${earned} MAKHAN!`,
          'gold'
        );
        sceneApiRef.current?.spawnBurst(lvl.pot.x, lvl.pot.y, levelIdxRef.current === LEVELS.length - 1 ? 64 : 36, 0xfcd34d);
        playVictoryCelebration();
        onRecordRef.current(earned, lvl.level, nextTotal, earnedStars);

        const nextPhase: GamePhase =
          levelIdxRef.current === LEVELS.length - 1 ? 'ALL_CLEAR' : 'LEVEL_WIN';
        phaseRef.current = nextPhase;
        setPhase(nextPhase);
        setStatusNote(
          nextPhase === 'ALL_CLEAR'
            ? 'All 10 butter pots claimed!'
            : 'Sweet victory! Makhan pot reached.'
        );
        return nextPhase;
      }

      // 3. Advance guard patrol states & rotations
      const nextGuards = guardsRef.current.map((g) => {
        if (g.distractedTurns > 0) {
          const rem = g.distractedTurns - 1;
          if (rem === 0) return { ...g, distractedTurns: 0, facing: g.cycle[g.cycleIndex] };
          return { ...g, distractedTurns: rem };
        }
        const nextCycle = (g.cycleIndex + 1) % g.cycle.length;
        return { ...g, cycleIndex: nextCycle, facing: g.cycle[nextCycle] };
      });
      guardsRef.current = nextGuards;
      sceneApiRef.current?.syncGuards();
      sceneApiRef.current?.syncVision();

      // 4. Strict caught check immediately after guards turn/rotate
      const turnCatcher = findCatcher(nextK, nextGuards, obstacleSet);
      if (turnCatcher) {
        triggerCaught(turnCatcher, prevK, nextK);
        return 'CAUGHT';
      }

      // 5. Move limit check so players cannot stall forever
      if (nextMoves >= lvl.maxMoves) {
        clearAutoTimers();
        shakeRef.current = 0.25;
        playCaughtSound();
        showCallout("Time's Up!", 'red');
        onRecordRef.current(0, Math.max(0, levelIdxRef.current), runScoreRef.current);
        phaseRef.current = 'TIMES_UP';
        setPhase('TIMES_UP');
        setStatusNote("Time's up! You ran out of moves.");
        return 'TIMES_UP';
      }

      const movesLeft = lvl.maxMoves - nextMoves;
      if (movesLeft <= 3) {
        setStatusNote(`Hurry! Only ${movesLeft} ${movesLeft === 1 ? 'move' : 'moves'} left.`);
      } else {
        setStatusNote(isWait ? 'Waited a turn in the shadows.' : 'Stealthy step! Keep going.');
      }
      return 'PLAYING';
    },
    [clearAutoTimers, showCallout, triggerCaught]
  );

  const tryMove = useCallback(
    (dir: Direction): GamePhase => {
      if (phaseRef.current !== 'PLAYING') return phaseRef.current;
      const lvl = LEVELS[levelIdxRef.current];
      const obstacleSet = new Set(lvl.obstacles.map((o) => coordKey(o.x, o.y)));
      const curr = krishnaCoordRef.current;
      const nx = curr.x + DIR_DELTA[dir].x;
      const ny = curr.y + DIR_DELTA[dir].y;
      if (!inBounds(nx, ny)) return phaseRef.current;
      if (obstacleSet.has(coordKey(nx, ny))) return phaseRef.current;
      if (guardsRef.current.some((g) => g.x === nx && g.y === ny)) return phaseRef.current;
      return advanceTurn({ x: nx, y: ny }, dir, false);
    },
    [advanceTurn]
  );
  const tryMoveRef = useRef(tryMove);
  tryMoveRef.current = tryMove;

  const stepQueuedPath = useCallback(() => {
    if (phaseRef.current !== 'PLAYING') {
      clearAutoTimers();
      return;
    }
    const dir = autoPathRef.current.shift();
    if (!dir) {
      pathTimerRef.current = null;
      return;
    }
    const res = tryMove(dir);
    if (res === 'PLAYING' && autoPathRef.current.length > 0) {
      pathTimerRef.current = window.setTimeout(stepQueuedPath, 195);
    } else {
      pathTimerRef.current = null;
    }
  }, [clearAutoTimers, tryMove]);

  const useFeather = useCallback(() => {
    if (phaseRef.current !== 'PLAYING' || feathersRef.current <= 0) return;
    clearAutoTimers();

    const currGuards = guardsRef.current;
    const candidates = currGuards.filter((g) => g.distractedTurns === 0);
    const pool = candidates.length > 0 ? candidates : currGuards;
    const currK = krishnaCoordRef.current;

    let nearest = pool[0];
    let bestDist = Infinity;
    pool.forEach((g) => {
      const d = Math.abs(g.x - currK.x) + Math.abs(g.y - currK.y);
      if (d < bestDist) {
        bestDist = d;
        nearest = g;
      }
    });

    const away = pickAwayDirection(nearest, currK);
    guardsRef.current = currGuards.map((g) =>
      g.id === nearest.id ? { ...g, facing: away, distractedTurns: 2 } : g
    );
    feathersRef.current -= 1;
    setFeathers(feathersRef.current);
    sceneApiRef.current?.syncGuards();
    sceneApiRef.current?.syncVision();
    sceneApiRef.current?.spawnBurst(nearest.x, nearest.y, 18, 0x2dd4bf);
    playFeatherChime();
    showCallout('Distracted!', 'teal');
    setStatusNote(`${nearest.name} is distracted by the feather for 2 turns.`);
  }, [clearAutoTimers, showCallout]);

  // Mount isolated Three.js 3D courtyard scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const FOG_COLOR = 0x080a22;
    const studio = createCourtyardRenderer(container, FOG_COLOR, 0.044);
    const { renderer, scene, isSoftwareGl } = studio;

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Subtle IBL reflections on gold/brass without washing out night shadows
    scene.environmentIntensity = 0.24;

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    const initAspect = Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight);
    const initPull = initAspect < 1.2 ? 1.2 / Math.max(0.58, initAspect) : 1.0;

    // Damped spherical 3D orbit/pinch-zoom camera (right-click drag / Q-E / scroll / 2-finger twist)
    const camRig = createOrbitCameraRig(camera, container, {
      defaultTheta: 0.36,
      defaultPhi: 0.84,
      defaultRadius: 11.4 * initPull,
      minRadius: 6.8,
      maxRadius: 21,
    });

    // Optional High-quality bloom pass for radiant lanterns, diyas, feather & butter pot
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl && !isLowQuality()) {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.34, 0.45, 0.82);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    const updateCameraFit = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      studio.resize(w, h, camera);
      if (composer) {
        composer.setSize(w, h);
        composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      }
      if (bloomPass) {
        bloomPass.resolution.set(w, h);
      }
    };
    updateCameraFit();

    // Moody midnight-blue night lighting rig (low ambient + soft cool moonlight)
    const hemi = new THREE.HemisphereLight(0x3a54a8, 0x2a140d, 0.28);
    scene.add(hemi);

    const moonLight = new THREE.DirectionalLight(0x8ab4ff, 0.72);
    moonLight.position.set(-7.5, 11.5, 6.0);
    if (!isSoftwareGl) {
      moonLight.castShadow = true;
      moonLight.shadow.mapSize.width = 2048;
      moonLight.shadow.mapSize.height = 2048;
      moonLight.shadow.camera.near = 1;
      moonLight.shadow.camera.far = 36;
      moonLight.shadow.camera.left = -7.5;
      moonLight.shadow.camera.right = 7.5;
      moonLight.shadow.camera.top = 7.5;
      moonLight.shadow.camera.bottom = -7.5;
      moonLight.shadow.bias = -0.0004;
      moonLight.shadow.normalBias = 0.025;
      moonLight.shadow.radius = 2.5;
    }
    scene.add(moonLight);

    const coolRim = new THREE.DirectionalLight(0x2dd4bf, 0.34);
    coolRim.position.set(8, 5, -9);
    scene.add(coolRim);

    const stars = createTwinklingStars(scene, 175, 15, 34);
    const fireflies = createFloatingFireflies(scene, 32, 6.8, 0.5, 4.2, 6.8);

    // Procedural radial glow texture & stone tile bump/roughness maps (shared across level swaps)
    const glowTex = createGlowSpriteTexture();
    const { bumpMap: stoneBump, roughnessMap: stoneRough } = createStoneTileTextures();
    const sharedTextures = new Set<THREE.Texture>([glowTex, stoneBump, stoneRough]);

    const makeGlowSprite = (colorHex: number, scale: number, opacity: number): THREE.Sprite => {
      const mat = new THREE.SpriteMaterial({
        map: glowTex,
        color: colorHex,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const spr = new THREE.Sprite(mat);
      spr.scale.set(scale, scale, 1);
      return spr;
    };

    // Extended deep-night courtyard ground plane fading seamlessly into FogExp2
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x10132e,
      roughness: 0.96,
      metalness: 0.04,
      flatShading: true,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.58;
    ground.receiveShadow = true;
    scene.add(ground);

    // Elevated room plinth (recolored per level theme)
    const boardSpan = GRID_SIZE * CELL + 0.55;
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x5c3622,
      roughness: 0.88,
      metalness: 0.06,
      bumpMap: stoneBump,
      bumpScale: 0.025,
      flatShading: true,
    });
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(boardSpan + 0.75, 0.56, boardSpan + 0.75),
      plinthMat
    );
    plinth.position.y = -0.285;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    scene.add(plinth);

    // Carved rim inlay around the 6x6 playing grid (recolored per level theme)
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.32,
      metalness: 0.75,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.14,
      flatShading: true,
    });
    const rimEdges: Array<[number, number, number, number]> = [
      [0, -boardSpan / 2 - 0.04, boardSpan + 0.22, 0.1],
      [0, boardSpan / 2 + 0.04, boardSpan + 0.22, 0.1],
      [-boardSpan / 2 - 0.04, 0, 0.1, boardSpan],
      [boardSpan / 2 + 0.04, 0, 0.1, boardSpan],
    ];
    rimEdges.forEach(([x, z, rw, rd]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.12, rd), brassMat);
      m.position.set(x, -0.02, z);
      scene.add(m);
    });

    // Dynamic themed outer environment container (rebuilt & disposed on every level change)
    const themeGroup = new THREE.Group();
    scene.add(themeGroup);
    let themeAnimItems: ThemeAnimItem[] = [];
    let themeFadeEntries: WallFadeEntry[] = [];

    // Four corner glowing lantern pillars with real PointLights & additive halo sprites
    const lanternLights: Array<{ light: THREE.PointLight; halo: THREE.Sprite; baseInt: number; phase: number }> = [];
    const cornerPos = boardSpan / 2 + 0.28;
    [
      [-cornerPos, -cornerPos],
      [cornerPos, -cornerPos],
      [-cornerPos, cornerPos],
      [cornerPos, cornerPos],
    ].forEach(([lx, lz], i) => {
      const pillar = createLanternPillar(2.35, false);
      pillar.position.set(lx, -0.02, lz);
      scene.add(pillar);

      const lanternY = 2.22;
      const pLight = new THREE.PointLight(0xffa63a, 6.2, 9.5, 1.65);
      pLight.position.set(lx * 0.94, lanternY, lz * 0.94);
      scene.add(pLight);

      const halo = makeGlowSprite(0xffbd59, 2.35, 0.78);
      halo.position.set(lx, lanternY, lz);
      scene.add(halo);
      lanternLights.push({ light: pLight, halo, baseInt: 6.2, phase: i * 1.7 });
    });

    // 6x6 clickable tile meshes with procedural stone bump & roughness maps (tinted per level)
    const tileClickables: THREE.Mesh[] = [];
    const tileMats: Array<{ mat: THREE.MeshStandardMaterial; checker: boolean }> = [];
    const visionOverlays = new Map<string, { fill: THREE.MeshStandardMaterial; border: THREE.LineBasicMaterial }>();
    const tileGeo = new THREE.BoxGeometry(CELL - 0.06, 0.12, CELL - 0.06);
    const overlayGeo = new THREE.PlaneGeometry(CELL - 0.14, CELL - 0.14);
    const hHalf = (CELL - 0.13) / 2;
    const borderGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-hHalf, 0, -hHalf),
      new THREE.Vector3(hHalf, 0, -hHalf),
      new THREE.Vector3(hHalf, 0, hHalf),
      new THREE.Vector3(-hHalf, 0, hHalf),
      new THREE.Vector3(-hHalf, 0, -hHalf),
    ]);

    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const { x, z } = gridToWorld(gx, gy);
        const checker = (gx + gy) % 2 === 0;
        const tileMat = new THREE.MeshStandardMaterial({
          color: checker ? 0xb88152 : 0x8e5d38,
          roughness: 0.88,
          roughnessMap: stoneRough,
          bumpMap: stoneBump,
          bumpScale: 0.036,
          metalness: 0.06,
          flatShading: false,
        });
        const tile = new THREE.Mesh(tileGeo, tileMat);
        tile.position.set(x, -0.04, z);
        tile.receiveShadow = true;
        tile.userData = { gx, gy };
        scene.add(tile);
        tileClickables.push(tile);
        tileMats.push({ mat: tileMat, checker });

        // Exact tile-bound radiant vision highlight slab + crisp glowing border
        const vMat = new THREE.MeshStandardMaterial({
          color: 0xff6b1a,
          emissive: 0xef4444,
          emissiveIntensity: 1.9,
          transparent: true,
          opacity: 0,
          roughness: 0.35,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        const vMesh = new THREE.Mesh(overlayGeo, vMat);
        vMesh.rotation.x = -Math.PI / 2;
        vMesh.position.set(x, 0.028, z);
        scene.add(vMesh);

        const bMat = new THREE.LineBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0,
        });
        const borderLine = new THREE.Line(borderGeo, bMat);
        borderLine.position.set(x, 0.036, z);
        scene.add(borderLine);

        visionOverlays.set(coordKey(gx, gy), { fill: vMat, border: bMat });
      }
    }

    // Hero Krishna model + glowing peacock-feather halo sprite
    const krishnaObj = createKrishnaModel();
    const featherHalo = makeGlowSprite(0x2dd4bf, 0.85, 0.62);
    featherHalo.position.set(0.14, 1.46, 0.02);
    krishnaObj.add(featherHalo);
    scene.add(krishnaObj);

    // Dynamic level group (obstacles, butter pot, guards)
    const levelGroup = new THREE.Group();
    scene.add(levelGroup);

    // Dedicated golden hovering PointLight & halo above the Makhan butter pot
    const potLight = new THREE.PointLight(0xffcf5c, 7.2, 8.2, 1.55);
    scene.add(potLight);
    const potHalo = makeGlowSprite(0xfcd34d, 2.15, 0.72);
    scene.add(potHalo);

    let potObj: THREE.Group | null = null;
    const guardModels = new Map<
      string,
      {
        group: THREE.Group;
        halo: THREE.Group;
        lanternGlow: THREE.MeshStandardMaterial;
        lanternHalo: THREE.Sprite;
        targetYaw: number;
      }
    >();

    // Particle burst pool
    const particles: Particle3D[] = [];
    const pGeo = new THREE.OctahedronGeometry(0.085, 0);

    const spawnBurst = (gx: number, gy: number, count: number, colorHex: number) => {
      const { x, z } = gridToWorld(gx, gy);
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: i % 3 === 0 ? 0xfffbeb : colorHex,
          transparent: true,
          opacity: 1,
        });
        const m = new THREE.Mesh(pGeo, mat);
        m.position.set(x, 0.5, z);
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.2 + Math.random() * 2.8;
        scene.add(m);
        particles.push({
          mesh: m,
          vx: Math.cos(angle) * speed,
          vy: 1.8 + Math.random() * 2.8,
          vz: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.4,
        });
      }
    };

    const syncVision = () => {
      const lvl = LEVELS[levelIdxRef.current];
      const obstacleSet = new Set(lvl.obstacles.map((o) => coordKey(o.x, o.y)));
      const dangerKeys = new Set<string>();
      const calmKeys = new Set<string>();

      guardsRef.current.forEach((g) => {
        const tiles = getVisionTiles(g, obstacleSet);
        tiles.forEach((t) => {
          const k = coordKey(t.x, t.y);
          if (g.distractedTurns > 0) calmKeys.add(k);
          else dangerKeys.add(k);
        });
      });

      visionOverlays.forEach(({ fill, border }, key) => {
        if (dangerKeys.has(key)) {
          fill.color.setHex(0xf97316);
          fill.emissive.setHex(0xdc2626);
          fill.emissiveIntensity = 1.85;
          fill.opacity = 0.56;
          border.color.setHex(0xfef08a);
          border.opacity = 0.85;
        } else if (calmKeys.has(key)) {
          fill.color.setHex(0x2dd4bf);
          fill.emissive.setHex(0x0d9488);
          fill.emissiveIntensity = 1.25;
          fill.opacity = 0.34;
          border.color.setHex(0x99f6e4);
          border.opacity = 0.65;
        } else {
          fill.opacity = 0;
          border.opacity = 0;
        }
      });
    };

    const syncGuards = () => {
      guardsRef.current.forEach((g) => {
        const entry = guardModels.get(g.id);
        if (!entry) return;
        entry.targetYaw = DIR_YAW[g.facing];
        entry.halo.visible = g.distractedTurns > 0;
        const distracted = g.distractedTurns > 0;
        entry.lanternGlow.emissive.setHex(distracted ? 0x2dd4bf : 0xff7a1a);
        entry.lanternGlow.emissiveIntensity = distracted ? 2.4 : 2.9;
        (entry.lanternHalo.material as THREE.SpriteMaterial).color.setHex(
          distracted ? 0x2dd4bf : 0xff8c2b
        );
      });
    };

    const loadLevel = (idx: number) => {
      // Properly dispose previous level obstacles & outer perimeter theme props
      disposeObject3D(levelGroup);
      levelGroup.clear();
      guardModels.clear();

      disposeThemeGroup(themeGroup, sharedTextures);
      themeGroup.clear();

      const lvl = LEVELS[idx];
      const theme = getLevelTheme(lvl.level);

      // Apply full room atmosphere: fog, sky, exposure, lights, ground, plinth, rim & tiles
      scene.background = new THREE.Color(theme.fogColor);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(theme.fogColor);
        scene.fog.density = theme.fogDensity;
      }
      renderer.toneMappingExposure = theme.exposure;
      hemi.color.setHex(theme.hemiSky);
      hemi.groundColor.setHex(theme.hemiGround);
      hemi.intensity = theme.hemiIntensity;
      moonLight.color.setHex(theme.moonColor);
      moonLight.intensity = theme.moonIntensity;
      coolRim.color.setHex(theme.rimColor);
      coolRim.intensity = theme.rimIntensity;

      groundMat.color.setHex(theme.groundColor);
      plinthMat.color.setHex(theme.plinthColor);
      brassMat.color.setHex(theme.rimTrimColor);

      tileMats.forEach(({ mat, checker }) => {
        mat.color.setHex(checker ? theme.tileA : theme.tileB);
        mat.roughness = theme.tileRoughness;
        mat.metalness = theme.tileMetalness;
      });

      lanternLights.forEach((l) => {
        l.light.color.setHex(theme.lanternColor);
        l.baseInt = theme.lanternIntensity;
        l.light.intensity = theme.lanternIntensity;
        (l.halo.material as THREE.SpriteMaterial).color.setHex(theme.lanternHaloColor);
      });
      potLight.color.setHex(theme.potLightColor);
      (potHalo.material as THREE.SpriteMaterial).color.setHex(theme.potHaloColor);

      // Build matching perimeter environment (balustrade, garden trees, kitchen chulha, shelves, arches, braziers)
      const built = buildThemeEnvironment(lvl.level, boardSpan, glowTex, stoneBump);
      themeGroup.add(built.group);
      themeAnimItems = built.animItems;
      themeFadeEntries = built.fadeEntries;

      // Playable tile obstacles themed to match this room
      lvl.obstacles.forEach((o) => {
        const prop = createThemedObstacle(lvl.level, o.kind);
        const { x, z } = gridToWorld(o.x, o.y);
        prop.position.set(x, 0.02, z);
        levelGroup.add(prop);
      });

      // Golden glowing butter pot + hovering golden PointLight & halo
      potObj = createMakhanPotModel();
      const potW = gridToWorld(lvl.pot.x, lvl.pot.y);
      potObj.position.set(potW.x, 0.02, potW.z);
      levelGroup.add(potObj);
      potLight.position.set(potW.x, 1.35, potW.z);
      potHalo.position.set(potW.x, 0.68, potW.z);

      // Guards with glowing handheld lantern halos
      guardsRef.current.forEach((g) => {
        const gm = createGuardModel(g.role);
        const gw = gridToWorld(g.x, g.y);
        gm.group.position.set(gw.x, 0.02, gw.z);
        gm.group.rotation.y = DIR_YAW[g.facing];
        const lHalo = makeGlowSprite(0xff8c2b, 0.88, 0.65);
        lHalo.position.set(0, 0.62, -0.34);
        gm.group.add(lHalo);
        levelGroup.add(gm.group);
        guardModels.set(g.id, { ...gm, lanternHalo: lHalo, targetYaw: DIR_YAW[g.facing] });
      });

      // Place Krishna flush at start facing toward the Makhan pot
      const sw = gridToWorld(lvl.start.x, lvl.start.y);
      const startYaw = DIR_YAW[pickTowardDirection(lvl.start, lvl.pot)];
      krishnaObj.position.set(sw.x, 0.02, sw.z);
      krishnaObj.rotation.y = startYaw;
      krishnaTargetYawRef.current = startYaw;

      syncGuards();
      syncVision();
    };

    loadLevel(0);

    sceneApiRef.current = {
      loadLevel,
      syncVision,
      spawnBurst,
      syncGuards,
      resetCamera: () => camRig.reset(),
    };

    // Swipe anywhere on courtyard OR quick-tap directly on 3D tiles (early-fire pointermove + touch fallback)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const MIN_SWIPE = 26;
    const MAX_TAP_DIST = 16;
    let gestureActive = false;
    let gestureHandled = false;
    let startX = 0;
    let startY = 0;

    const swipeDir = (dx: number, dy: number): Direction =>
      Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'S' : 'N';

    const raycastTileTap = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(tileClickables, false);
      if (hits.length === 0) return;

      const { gx, gy } = hits[0].object.userData as { gx: number; gy: number };
      clearAutoTimers();
      const curr = krishnaCoordRef.current;
      if (curr.x === gx && curr.y === gy) {
        advanceTurn(curr, null, true);
        return;
      }
      const lvl = LEVELS[levelIdxRef.current];
      const blocked = new Set(lvl.obstacles.map((o) => coordKey(o.x, o.y)));
      guardsRef.current.forEach((g) => blocked.add(coordKey(g.x, g.y)));
      const path = findPath(curr, { x: gx, y: gy }, blocked);
      if (path.length === 0) return;
      autoPathRef.current = path;
      stepQueuedPath();
    };

    const beginGesture = (x: number, y: number) => {
      if (phaseRef.current !== 'PLAYING' || levelSelectOpenRef.current) return;
      gestureActive = true;
      gestureHandled = false;
      startX = x;
      startY = y;
    };
    const moveGesture = (x: number, y: number) => {
      if (!gestureActive || gestureHandled || phaseRef.current !== 'PLAYING') return;
      const dx = x - startX;
      const dy = y - startY;
      if (Math.abs(dx) < MIN_SWIPE && Math.abs(dy) < MIN_SWIPE) return;
      gestureHandled = true;
      clearAutoTimers();
      tryMoveRef.current(swipeDir(dx, dy));
    };
    const endGesture = (x: number, y: number) => {
      if (!gestureActive) return;
      const wasHandled = gestureHandled;
      const dx = x - startX;
      const dy = y - startY;
      gestureActive = false;
      gestureHandled = false;
      if (phaseRef.current !== 'PLAYING' || wasHandled) return;
      if (Math.abs(dx) >= MIN_SWIPE || Math.abs(dy) >= MIN_SWIPE) {
        clearAutoTimers();
        tryMoveRef.current(swipeDir(dx, dy));
      } else if (Math.hypot(dx, dy) < MAX_TAP_DIST) {
        raycastTileTap(x, y);
      }
    };
    const cancelGesture = () => {
      gestureActive = false;
      gestureHandled = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 2 || e.button === 1 || e.shiftKey || camRig.isTwoFingerActive() || camRig.isOrbitDragging()) return;
      if ((e.target as Element | null)?.closest?.('button')) return;
      if (!gestureActive) beginGesture(e.clientX, e.clientY);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (camRig.isTwoFingerActive() || camRig.isOrbitDragging()) {
        cancelGesture();
        return;
      }
      moveGesture(e.clientX, e.clientY);
    };
    const onPointerUp = (e: PointerEvent) => endGesture(e.clientX, e.clientY);
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length >= 2 || camRig.isTwoFingerActive()) {
        cancelGesture();
        return;
      }
      if ((e.target as Element | null)?.closest?.('button')) return;
      const t = e.touches[0];
      if (t && !gestureActive) beginGesture(t.clientX, t.clientY);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2 || camRig.isTwoFingerActive()) {
        cancelGesture();
        return;
      }
      if (!gestureActive) return;
      e.preventDefault();
      const t = e.touches[0];
      if (t) moveGesture(t.clientX, t.clientY);
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length > 0 || camRig.isTwoFingerActive()) {
        cancelGesture();
        return;
      }
      const t = e.changedTouches[0];
      if (t) endGesture(t.clientX, t.clientY);
      else cancelGesture();
    };

    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', cancelGesture);
    container.addEventListener('touchstart', onTouchStart, { passive: true });
    container.addEventListener('touchmove', onTouchMove, { passive: false });
    container.addEventListener('touchend', onTouchEnd, { passive: true });
    container.addEventListener('touchcancel', cancelGesture, { passive: true });
    const onResize = () => updateCameraFit();
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;

    const tick = () => {
      const dt = Math.min(0.05, clock.getDelta());
      if (hitstopTimerRef.current > 0) {
        hitstopTimerRef.current = Math.max(0, hitstopTimerRef.current - dt);
        if (shakeRef.current > 0) {
          const s = shakeRef.current * 0.42;
          camera.position.x += (Math.random() - 0.5) * s;
          camera.position.y += (Math.random() - 0.5) * s;
        }
        if (composer) composer.render();
        else renderer.render(scene, camera);
        frameId = studio.scheduleNext(tick);
        return;
      }
      const elapsed = clock.getElapsedTime();

      stars.update(elapsed);
      fireflies.update(elapsed, dt);

      // Flickering courtyard lantern PointLights & halos
      lanternLights.forEach((l) => {
        const flick = 1 + Math.sin(elapsed * 5.2 + l.phase) * 0.09 + Math.sin(elapsed * 11.7 + l.phase) * 0.04;
        l.light.intensity = l.baseInt * flick;
        l.halo.scale.setScalar(2.3 * (0.94 + flick * 0.06));
      });

      // Animate themed perimeter props (diya flames, braziers, hearth embers, swaying plants/trees)
      themeAnimItems.forEach((item) => {
        if (item.kind === 'flame') {
          const f = item.baseVal + Math.sin(elapsed * item.speed + item.phase) * item.amp + Math.cos(elapsed * (item.speed * 1.6) + item.phase) * (item.amp * 0.35);
          item.obj.scale.set(1, Math.max(0.45, f), 1);
        } else if (item.kind === 'halo') {
          const s = item.baseVal + Math.sin(elapsed * item.speed + item.phase) * item.amp;
          item.obj.scale.setScalar(Math.max(0.2, s));
        } else if (item.kind === 'emberLight') {
          const l = item.obj as THREE.PointLight;
          l.intensity = item.baseVal + Math.sin(elapsed * item.speed + item.phase) * item.amp;
        } else if (item.kind === 'sway') {
          item.obj.rotation.z = Math.sin(elapsed * item.speed + item.phase) * item.amp;
        }
      });

      // Gentle butter-pot pulse, spin & radiant golden PointLight breathing
      if (potObj) {
        const bob = Math.sin(elapsed * 2.6) * 0.065;
        potObj.rotation.y = elapsed * 0.72;
        potObj.position.y = 0.04 + bob;
        potLight.intensity = 7.0 + Math.sin(elapsed * 3.2) * 1.4;
        potHalo.position.y = 0.66 + bob;
        const ps = 2.05 + Math.sin(elapsed * 2.8) * 0.28;
        potHalo.scale.set(ps, ps, 1);
      }

      // Peacock feather crown gentle shimmer
      const fPulse = 0.78 + Math.sin(elapsed * 3.8) * 0.14;
      featherHalo.scale.set(fPulse, fPulse, 1);

      // Smooth Krishna gliding, parabolic hop & startled hop-back recoil
      if (recoilRef.current) {
        const r = recoilRef.current;
        r.elapsed += dt;
        const t = Math.min(1, r.elapsed / r.duration);
        const eased = 1 - Math.pow(1 - t, 3);
        krishnaObj.position.x = THREE.MathUtils.lerp(r.fromX, r.toX, eased);
        krishnaObj.position.z = THREE.MathUtils.lerp(r.fromZ, r.toZ, eased);
        krishnaObj.position.y = 0.02 + Math.sin(t * Math.PI) * 0.56;
        krishnaObj.rotation.x = Math.sin(t * Math.PI) * -0.28;
        if (t >= 1) {
          recoilRef.current = null;
          krishnaObj.rotation.x = 0;
        }
      } else {
        const kTarget = gridToWorld(krishnaCoordRef.current.x, krishnaCoordRef.current.y);
        krishnaObj.position.x = THREE.MathUtils.damp(krishnaObj.position.x, kTarget.x, 12, dt);
        krishnaObj.position.z = THREE.MathUtils.damp(krishnaObj.position.z, kTarget.z, 12, dt);
        krishnaObj.rotation.x = THREE.MathUtils.damp(krishnaObj.rotation.x, 0, 14, dt);
        if (hopTimerRef.current > 0) {
          hopTimerRef.current = Math.max(0, hopTimerRef.current - dt);
          const u = 1 - hopTimerRef.current / 0.22;
          krishnaObj.position.y = 0.02 + Math.sin(u * Math.PI) * 0.36;
        } else {
          krishnaObj.position.y = 0.02 + Math.sin(elapsed * 3.1) * 0.02;
        }
      }
      // Shortest-angle yaw damping
      let dyaw = krishnaTargetYawRef.current - krishnaObj.rotation.y;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      while (dyaw < -Math.PI) dyaw += Math.PI * 2;
      krishnaObj.rotation.y += dyaw * (1 - Math.exp(-14 * dt));

      // Grounded articulated walk/idle animation for Krishna
      const kTargetPos = gridToWorld(krishnaCoordRef.current.x, krishnaCoordRef.current.y);
      const kGlideDist = Math.hypot(
        kTargetPos.x - krishnaObj.position.x,
        kTargetPos.z - krishnaObj.position.z
      );
      const kSpeedNorm =
        recoilRef.current ? 0.9 : hopTimerRef.current > 0 ? 1.0 : Math.min(0.95, kGlideDist * 2.1);
      const kRig = krishnaObj.userData.rig as ArticulatedCharacterRig | undefined;
      if (kRig) {
        animateArticulatedCharacter(kRig, dt, kSpeedNorm, elapsed, dyaw, false);
      }

      // Smooth guard turning, distracted halo spin & articulated idle breathing
      guardModels.forEach((gm) => {
        let gd = gm.targetYaw - gm.group.rotation.y;
        while (gd > Math.PI) gd -= Math.PI * 2;
        while (gd < -Math.PI) gd += Math.PI * 2;
        gm.group.rotation.y += gd * (1 - Math.exp(-10 * dt));
        if (gm.halo.visible) {
          gm.halo.rotation.y = elapsed * 3.2;
        }
        const gRig = gm.group.userData.rig as ArticulatedCharacterRig | undefined;
        if (gRig) {
          animateArticulatedCharacter(gRig, dt, Math.abs(gd) > 0.08 ? 0.25 : 0, elapsed, gd, false);
        }
      });

      // Radiant pulse on active guard vision floor tiles
      const pulse = 0.46 + Math.sin(elapsed * 4.2) * 0.14;
      visionOverlays.forEach(({ fill }) => {
        if (fill.opacity > 0.4) {
          fill.opacity = pulse;
        }
      });

      // Particles update
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          scene.remove(p.mesh);
          (p.mesh.material as THREE.Material).dispose();
          particles.splice(i, 1);
          continue;
        }
        p.vy -= 5.8 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += dt * 4;
        p.mesh.rotation.y += dt * 3;
        const t = 1 - p.life / p.maxLife;
        p.mesh.scale.setScalar(t);
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = t;
      }

      // Smooth damped 3D orbit camera gently following Krishna + impact shake
      camRig.update(
        dt,
        0,
        0.22,
        -0.25,
        krishnaObj.position.x * 0.24,
        krishnaObj.position.z * 0.18
      );
      updateThemeWallFade(themeFadeEntries, camera.position, dt);
      if (shakeRef.current > 0) {
        shakeRef.current = Math.max(0, shakeRef.current - dt);
        const s = shakeRef.current * 0.42;
        camera.position.x += (Math.random() - 0.5) * s;
        camera.position.y += (Math.random() - 0.5) * s;
      }

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
      frameId = studio.scheduleNext(tick);
    };

    frameId = studio.scheduleNext(tick);

    return () => {
      studio.cancelFrame(frameId);
      clearAutoTimers();
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', cancelGesture);
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('touchend', onTouchEnd);
      container.removeEventListener('touchcancel', cancelGesture);
      window.removeEventListener('resize', onResize);
      camRig.dispose();
      particles.forEach((p) => {
        scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
      });
      pGeo.dispose();
      borderGeo.dispose();
      if (composer) {
        composer.dispose();
      }
      if (bloomPass) {
        bloomPass.dispose();
      }
      disposeThemeGroup(themeGroup, sharedTextures);
      themeGroup.clear();
      glowTex.dispose();
      stoneBump.dispose();
      stoneRough.dispose();
      sceneApiRef.current = null;
      studio.dispose();
    };
  }, [advanceTurn, clearAutoTimers, stepQueuedPath]);

  // Keyboard controls (Arrows / WASD hold-to-step, F feather, Space wait, R reset)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (levelSelectOpenRef.current) return;
      if (phaseRef.current !== 'PLAYING') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (phaseRef.current === 'LEVEL_WIN') resetLevel(levelIdxRef.current + 1);
          else if (phaseRef.current === 'CAUGHT' || phaseRef.current === 'TIMES_UP')
            resetLevel(levelIdxRef.current);
          else if (phaseRef.current === 'ALL_CLEAR') resetLevel(0, true);
        }
        return;
      }
      const dir = mapKeyToDir(e.key);
      if (dir) {
        e.preventDefault();
        if (e.repeat) return;
        clearAutoTimers();
        heldDirRef.current = dir;
        tryMove(dir);
        holdTimerRef.current = window.setInterval(() => {
          if (heldDirRef.current && phaseRef.current === 'PLAYING') {
            tryMove(heldDirRef.current);
          }
        }, 205);
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'f') {
        e.preventDefault();
        useFeather();
      } else if (k === ' ' || k === '.') {
        e.preventDefault();
        clearAutoTimers();
        advanceTurn(krishnaCoordRef.current, null, true);
      } else if (k === 'r') {
        e.preventDefault();
        resetLevel(levelIdxRef.current);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const dir = mapKeyToDir(e.key);
      if (dir && heldDirRef.current === dir) {
        heldDirRef.current = null;
        if (holdTimerRef.current !== null) {
          window.clearInterval(holdTimerRef.current);
          holdTimerRef.current = null;
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearAutoTimers);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearAutoTimers);
    };
  }, [advanceTurn, clearAutoTimers, resetLevel, tryMove, useFeather]);

  const currentLevel = LEVELS[levelIdx];
  const movesLeft = Math.max(0, currentLevel.maxMoves - moves);
  const lowMoves = movesLeft <= 3;

  return (
    <div
      className={`relative w-full h-screen overflow-hidden bg-[#080a22] flex flex-col ${
        showCaughtFlash ? 'animate-caught-shake' : ''
      }`}
    >
      {/* Slim Non-Overlapping Top Bar */}
      <div className="relative z-20 shrink-0">
        <GameHeader
          compact
          title="Makhan Chor 3D"
          hint={`${currentLevel.title} · Swipe, tap tiles, or WASD · F distracts`}
          statLabel="Moves"
          statValue={`${movesLeft}/${currentLevel.maxMoves}`}
          secondaryLabel="Level"
          secondaryValue={`${currentLevel.level} / ${LEVELS.length}`}
          makhanDrops={makhanDrops}
          playerName={playerName}
          muted={muted}
          onToggleMute={onToggleMute}
          sfxMuted={sfxMuted}
          onToggleSfx={onToggleSfx}
          onSwitchPlayer={() => {
            clearAutoTimers();
            onSwitchPlayer();
          }}
          onOpenLeaderboard={() => {
            clearAutoTimers();
            onOpenLeaderboard();
          }}
          onOpenLevels={() => {
            clearAutoTimers();
            setLevelSelectOpen(true);
          }}
          onBack={() => {
            clearAutoTimers();
            onBack();
          }}
        />
      </div>

      {/* Dedicated Unobstructed 3D Courtyard Viewport (zero header overlap) */}
      <div className="relative flex-1 min-h-0 touch-none select-none">
        <div ref={mountRef} className="absolute inset-0 z-0" />

        {/* Reset 3D Camera & Controls Cheat-Sheet */}
        <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playButtonTap();
              sceneApiRef.current?.resetCamera();
            }}
            title="Reset camera (R)"
            aria-label="Reset camera"
            className="arcade-btn arcade-btn-ghost flex h-8 w-8 items-center justify-center rounded-full bg-[#120a2c]/85 text-amber-200/90 hover:text-amber-100"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
          </button>
          <ControlsCheatSheet
            title="Makhan Chor"
            hints={[
              { keys: 'WASD / Arrows', action: 'Sneak tile' },
              { keys: 'Tap / Swipe', action: 'Move Krishna' },
              { keys: 'F', action: 'Distract feather' },
              { keys: 'Drag / Q·E', action: 'Orbit camera' },
              { keys: 'Scroll / Pinch', action: 'Zoom' },
              { keys: 'R', action: 'Reset camera' },
            ]}
          />
        </div>

        {/* Floating Feedback Callout */}
        {callout && (
          <div
            key={`callout-${callout.id}`}
            className={`pointer-events-none absolute left-1/2 top-8 z-20 font-display text-2xl sm:text-3xl font-bold whitespace-nowrap drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] animate-callout ${
              callout.tone === 'red'
                ? 'text-red-300'
                : callout.tone === 'teal'
                ? 'text-teal-200'
                : 'text-amber-200'
            }`}
          >
            {callout.text}
          </div>
        )}

        {/* Brief Red Flash on Caught */}
        {showCaughtFlash && (
          <div
            key={`caught-flash-${caughtFlashKey}`}
            aria-hidden="true"
            className="fixed inset-0 z-30 pointer-events-none animate-caught-flash bg-[radial-gradient(ellipse_at_center,rgba(239,68,68,0.18)_0%,rgba(220,38,38,0.56)_100%)]"
          />
        )}

        {/* Compact Bottom Control Dock overlaid strictly at bottom edge */}
        <div className="safe-bottom-bar safe-x absolute inset-x-0 bottom-0 z-10 w-full px-3 flex flex-col items-center gap-1.5 pointer-events-none">
        <p
          className={`text-xs font-medium rounded-md px-3 py-1 border ${
            lowMoves && phase === 'PLAYING'
              ? 'text-red-100 bg-[#3b0f1f]/90 border-red-400/50'
              : 'text-amber-100/95 bg-[#120a2c]/85 border-amber-300/20'
          }`}
        >
          {statusNote} · Moves: <strong className="tabular-nums">{moves}</strong>/{currentLevel.maxMoves} · Score:{' '}
          <strong className="tabular-nums">{runScore}</strong>
        </p>

        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-xl border border-amber-300/30 bg-[#1a103b]/92 px-3 py-2 shadow-2xl">
          {/* Compact D-Pad row */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                clearAutoTimers();
                tryMove('W');
              }}
              onClick={(e) => {
                if (e.detail === 0) {
                  clearAutoTimers();
                  tryMove('W');
                }
              }}
              aria-label="Move left"
              className="arcade-btn arcade-btn-ghost flex h-11 w-11 items-center justify-center rounded-lg"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                clearAutoTimers();
                tryMove('N');
              }}
              onClick={(e) => {
                if (e.detail === 0) {
                  clearAutoTimers();
                  tryMove('N');
                }
              }}
              aria-label="Move up"
              className="arcade-btn arcade-btn-ghost flex h-11 w-11 items-center justify-center rounded-lg"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                clearAutoTimers();
                tryMove('S');
              }}
              onClick={(e) => {
                if (e.detail === 0) {
                  clearAutoTimers();
                  tryMove('S');
                }
              }}
              aria-label="Move down"
              className="arcade-btn arcade-btn-ghost flex h-11 w-11 items-center justify-center rounded-lg"
            >
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                clearAutoTimers();
                tryMove('E');
              }}
              onClick={(e) => {
                if (e.detail === 0) {
                  clearAutoTimers();
                  tryMove('E');
                }
              }}
              aria-label="Move right"
              className="arcade-btn arcade-btn-ghost flex h-11 w-11 items-center justify-center rounded-lg"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                clearAutoTimers();
                advanceTurn(krishnaCoordRef.current, null, true);
              }}
              onClick={(e) => {
                if (e.detail === 0) {
                  clearAutoTimers();
                  advanceTurn(krishnaCoordRef.current, null, true);
                }
              }}
              title="Wait 1 turn (Space)"
              aria-label="Wait one turn"
              className="arcade-btn arcade-btn-ghost flex h-11 w-11 items-center justify-center rounded-lg text-amber-200"
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <span className="hidden sm:block h-6 w-px bg-amber-300/20" aria-hidden="true" />

          {/* Peacock Feather Power */}
          <button
            type="button"
            onClick={useFeather}
            disabled={feathers <= 0 || phase !== 'PLAYING'}
            className="arcade-btn arcade-btn-teal inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed min-h-[40px] whitespace-nowrap"
          >
            <PeacockFeatherIcon className="h-4 w-4" />
            <span>Feather ({feathers})</span>
          </button>

          {/* Level Select & Reset */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playButtonTap();
                clearAutoTimers();
                setLevelSelectOpen(true);
              }}
              className="arcade-btn arcade-btn-ghost px-3 py-1.5 rounded-md text-xs font-semibold text-amber-200 min-h-[38px] tabular-nums whitespace-nowrap"
            >
              L{currentLevel.level}/{LEVELS.length}
            </button>
            <button
              type="button"
              onClick={() => {
                playButtonTap();
                resetLevel(levelIdx);
              }}
              aria-label="Reset level"
              className="arcade-btn arcade-btn-ghost flex h-9 w-9 items-center justify-center rounded-md"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
        </div>
      </div>

      {/* Win / Caught / Time's Up Modal Overlay */}
      {phase !== 'PLAYING' && !resultDismissed && (
        <div className="safe-modal fixed inset-0 z-30 flex items-center justify-center bg-[#0c061d]/75">
          <div
            className={`safe-modal-panel relative ${
              phase === 'CAUGHT' ? 'animate-pop-in-delayed' : 'animate-pop-in'
            } w-full max-w-[310px] rounded-2xl border p-6 text-center shadow-2xl ${
              phase === 'CAUGHT'
                ? 'border-red-400/50 bg-[#2a0f24]'
                : phase === 'TIMES_UP'
                ? 'border-orange-400/50 bg-[#241338]'
                : 'border-amber-300/40 bg-[#1e1244]'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                playButtonTap();
                setResultDismissed(true);
              }}
              aria-label="Close result popup"
              title="Close"
              className="arcade-btn arcade-btn-ghost absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-lg text-cream-muted hover:text-cream"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center">
              {phase === 'TIMES_UP' ? (
                <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-orange-400/60 bg-orange-500/15 text-orange-300">
                  <Clock className="h-7 w-7" aria-hidden="true" />
                </div>
              ) : (
                <MakhanPotIcon className="h-14 w-14" />
              )}
            </div>
            <h2 className="font-display text-2xl font-bold text-cream">
              {phase === 'CAUGHT'
                ? 'Caught!'
                : phase === 'TIMES_UP'
                ? "Time's Up!"
                : phase === 'ALL_CLEAR'
                ? 'Courtyard Master!'
                : 'Makhan Claimed!'}
            </h2>
            {(phase === 'LEVEL_WIN' || phase === 'ALL_CLEAR') && (
              <div className="mt-2 flex flex-col items-center gap-2">
                <StarRating stars={lastStars} size="lg" />
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/65 bg-gradient-to-r from-amber-500/20 to-yellow-500/15 px-3 py-1 text-xs font-bold text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.3)]">
                  <Droplets className="h-3.5 w-3.5 text-amber-300 fill-amber-400/80" aria-hidden="true" />
                  <span>+{LEVEL_CLEAR_DROPS_REWARD} Golden Makhan Drops</span>
                </div>
              </div>
            )}
            <p className="mt-1.5 text-sm text-cream-muted">
              {phase === 'CAUGHT'
                ? catcherName === 'Yashoda'
                  ? 'Yashoda caught you! Try sneaking past the glowing tiles or tossing a feather.'
                  : `${catcherName} caught you! Try waiting a turn or tossing a feather.`
                : phase === 'TIMES_UP'
                ? `Out of moves! Reach the Makhan pot within ${currentLevel.maxMoves} moves.`
                : phase === 'ALL_CLEAR'
                ? `All 10 levels cleared! +${levelEarned} pts · Total ${runScore} pts`
                : `+${levelEarned} pts (${moves}/${currentLevel.maxMoves} moves · par ${currentLevel.par}${
                    lastMovesBonus > 0 ? ` · +${lastMovesBonus} bonus` : ''
                  })`}
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              {phase === 'LEVEL_WIN' && (
                <button
                  type="button"
                  onClick={() => {
                    playButtonTap();
                    resetLevel(levelIdx + 1);
                  }}
                  className="arcade-btn arcade-btn-gold w-full rounded-lg px-4 py-2.5 text-sm font-semibold min-h-[44px]"
                >
                  Next Level
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  playButtonTap();
                  if (phase === 'ALL_CLEAR') resetLevel(0, true);
                  else resetLevel(levelIdx);
                }}
                className={`arcade-btn w-full rounded-lg px-4 py-2.5 text-sm font-semibold min-h-[44px] ${
                  phase === 'LEVEL_WIN' ? 'arcade-btn-ghost' : 'arcade-btn-gold'
                }`}
              >
                {phase === 'CAUGHT' || phase === 'TIMES_UP'
                  ? 'Try Again'
                  : phase === 'LEVEL_WIN'
                  ? 'Replay Level'
                  : 'Play Again'}
              </button>
              {(phase === 'LEVEL_WIN' || phase === 'ALL_CLEAR') && (
                <ShareScoreButton
                  className="w-full"
                  label="Share on WhatsApp"
                  payload={{
                    kind: 'level',
                    playerName,
                    gameTitle: 'Makhan Chor 3D',
                    level: currentLevel.level,
                    score: runScore,
                    stars: lastStars,
                    totalStars: Math.max(countGameStars(levelStars), lastStars),
                    festivalScore: festivalScore || runScore,
                    allClear: phase === 'ALL_CLEAR',
                  }}
                />
              )}
              <button
                type="button"
                onClick={() => {
                  playButtonTap();
                  onOpenLeaderboard();
                }}
                className="arcade-btn arcade-btn-ghost inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-amber-200 min-h-[38px]"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span>View Leaderboard</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {levelSelectOpen && (
        <LevelSelectModal
          gameTitle="Makhan Chor 3D"
          entries={MAKHAN_LEVEL_ENTRIES}
          currentLevelIdx={levelIdx}
          levelsCleared={levelsCleared}
          levelStars={levelStars}
          onSelect={(idx) => resetLevel(idx)}
          onClose={() => setLevelSelectOpen(false)}
        />
      )}
    </div>
  );
}
