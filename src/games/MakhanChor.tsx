// Game 1: Makhan Chor 3D — Stylized Low-Poly Isometric Courtyard Stealth Puzzle.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Clock,
  RotateCcw,
} from 'lucide-react';
import { GameHeader } from '../components/GameHeader';
import { LevelSelectModal } from '../components/LevelSelectModal';
import { PeacockFeatherIcon, MakhanPotIcon } from '../components/FestiveArtwork';
import {
  createCourtyardRenderer,
  createFloatingFireflies,
  createLanternPillar,
  createTwinklingStars,
  disposeObject3D,
  setupCourtyardLights,
} from '../three/sceneUtils';
import {
  createClayWaterPotProp,
  createGuardModel,
  createKrishnaModel,
  createMakhanPotModel,
  createSandstonePillarProp,
} from '../three/models';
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
      { x: 1, y: 3, kind: 'pillar' },
      { x: 2, y: 3, kind: 'pots' },
      { x: 4, y: 2, kind: 'pots' },
    ],
    feathers: 2,
    par: 10,
    maxMoves: 16,
    guards: [
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 3, y: 1, cycle: ['S', 'S', 'S', 'S'], cone: false },
    ],
  },
  {
    level: 2,
    title: 'Garden Edge',
    start: { x: 0, y: 5 },
    pot: { x: 5, y: 0 },
    obstacles: [
      { x: 1, y: 3, kind: 'pillar' },
      { x: 2, y: 3, kind: 'pots' },
      { x: 4, y: 2, kind: 'pots' },
      { x: 4, y: 3, kind: 'pillar' },
    ],
    feathers: 2,
    par: 10,
    maxMoves: 15,
    guards: [
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 3, y: 1, cycle: ['W', 'S', 'E', 'S'], cone: false },
    ],
  },
  {
    level: 3,
    title: "Yashoda's Watch",
    start: { x: 0, y: 5 },
    pot: { x: 5, y: 0 },
    obstacles: [
      { x: 2, y: 4, kind: 'pillar' },
      { x: 2, y: 2, kind: 'pots' },
      { x: 3, y: 2, kind: 'pillar' },
      { x: 4, y: 1, kind: 'pots' },
    ],
    feathers: 2,
    par: 12,
    maxMoves: 15,
    guards: [
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 1, y: 1, cycle: ['S', 'E', 'S', 'W'], cone: false },
      { id: 'y1', role: 'yashoda', name: 'Yashoda', x: 4, y: 4, cycle: ['W', 'N', 'N', 'W'], cone: true },
    ],
  },
  {
    level: 4,
    title: 'Courtyard Arch',
    start: { x: 0, y: 5 },
    pot: { x: 5, y: 0 },
    obstacles: [
      { x: 1, y: 4, kind: 'pots' },
      { x: 3, y: 4, kind: 'pillar' },
      { x: 2, y: 2, kind: 'pillar' },
      { x: 4, y: 2, kind: 'pots' },
      { x: 1, y: 2, kind: 'pillar' },
    ],
    feathers: 2,
    par: 12,
    maxMoves: 16,
    guards: [
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 1, y: 1, cycle: ['E', 'S', 'W', 'S'], cone: false },
      { id: 'y1', role: 'yashoda', name: 'Yashoda', x: 3, y: 1, cycle: ['S', 'E', 'N', 'W'], cone: true },
      { id: 'g2', role: 'gopi', name: 'Gopi', x: 4, y: 3, cycle: ['N', 'W', 'S', 'W'], cone: false },
    ],
  },
  {
    level: 5,
    title: 'Twin Lanterns',
    start: { x: 0, y: 5 },
    pot: { x: 5, y: 0 },
    obstacles: [
      { x: 0, y: 3, kind: 'pots' },
      { x: 2, y: 4, kind: 'pillar' },
      { x: 3, y: 2, kind: 'pillar' },
      { x: 4, y: 1, kind: 'pots' },
      { x: 4, y: 4, kind: 'pillar' },
    ],
    feathers: 2,
    par: 12,
    maxMoves: 16,
    guards: [
      { id: 'y1', role: 'yashoda', name: 'Yashoda', x: 2, y: 2, cycle: ['W', 'S', 'E', 'N'], cone: true },
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 1, y: 1, cycle: ['E', 'S', 'E', 'N'], cone: false },
      { id: 'g2', role: 'gopi', name: 'Gopi', x: 3, y: 4, cycle: ['N', 'W', 'S', 'W'], cone: false },
    ],
  },
  {
    level: 6,
    title: 'Spice Pantry',
    start: { x: 0, y: 5 },
    pot: { x: 5, y: 0 },
    obstacles: [
      { x: 0, y: 2, kind: 'pots' },
      { x: 1, y: 3, kind: 'pillar' },
      { x: 2, y: 1, kind: 'pillar' },
      { x: 3, y: 3, kind: 'pots' },
      { x: 4, y: 2, kind: 'pillar' },
      { x: 4, y: 4, kind: 'pots' },
    ],
    feathers: 2,
    par: 16,
    maxMoves: 20,
    guards: [
      { id: 'y1', role: 'yashoda', name: 'Yashoda', x: 2, y: 3, cycle: ['W', 'N', 'E', 'S'], cone: true },
      { id: 'y2', role: 'yashoda', name: 'Yashoda', x: 4, y: 3, cycle: ['S', 'W', 'N', 'W'], cone: true },
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 1, y: 0, cycle: ['S', 'E', 'S', 'S'], cone: false },
    ],
  },
  {
    level: 7,
    title: 'Pillar Crossing',
    start: { x: 0, y: 5 },
    pot: { x: 5, y: 0 },
    obstacles: [
      { x: 1, y: 4, kind: 'pillar' },
      { x: 1, y: 2, kind: 'pots' },
      { x: 2, y: 2, kind: 'pillar' },
      { x: 3, y: 4, kind: 'pillar' },
      { x: 4, y: 2, kind: 'pots' },
      { x: 4, y: 4, kind: 'pillar' },
      { x: 2, y: 0, kind: 'pots' },
    ],
    feathers: 2,
    par: 12,
    maxMoves: 16,
    guards: [
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 2, y: 3, cycle: ['S', 'E', 'N', 'W'], cone: false },
      { id: 'y1', role: 'yashoda', name: 'Yashoda', x: 3, y: 1, cycle: ['W', 'S', 'E', 'N'], cone: true },
      { id: 'g2', role: 'gopi', name: 'Gopi', x: 4, y: 1, cycle: ['S', 'S', 'W', 'S'], cone: false },
    ],
  },
  {
    level: 8,
    title: 'Midnight Cloister',
    start: { x: 0, y: 5 },
    pot: { x: 5, y: 0 },
    obstacles: [
      { x: 1, y: 4, kind: 'pillar' },
      { x: 2, y: 2, kind: 'pillar' },
      { x: 3, y: 4, kind: 'pots' },
      { x: 4, y: 2, kind: 'pillar' },
      { x: 1, y: 1, kind: 'pots' },
      { x: 3, y: 1, kind: 'pillar' },
      { x: 4, y: 4, kind: 'pots' },
    ],
    feathers: 2,
    par: 12,
    maxMoves: 16,
    guards: [
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 2, y: 4, cycle: ['N', 'E', 'N', 'W'], cone: false },
      { id: 'y1', role: 'yashoda', name: 'Yashoda', x: 2, y: 1, cycle: ['S', 'W', 'N', 'E'], cone: true },
      { id: 'y2', role: 'yashoda', name: 'Yashoda', x: 4, y: 3, cycle: ['N', 'W', 'S', 'W'], cone: true },
      { id: 'g2', role: 'gopi', name: 'Gopi', x: 0, y: 2, cycle: ['E', 'S', 'E', 'E'], cone: false },
    ],
  },
  {
    level: 9,
    title: 'Royal Store',
    start: { x: 0, y: 5 },
    pot: { x: 5, y: 0 },
    obstacles: [
      { x: 1, y: 4, kind: 'pillar' },
      { x: 2, y: 3, kind: 'pots' },
      { x: 2, y: 1, kind: 'pillar' },
      { x: 3, y: 4, kind: 'pillar' },
      { x: 3, y: 2, kind: 'pots' },
      { x: 4, y: 1, kind: 'pillar' },
      { x: 0, y: 2, kind: 'pots' },
      { x: 4, y: 4, kind: 'pillar' },
    ],
    feathers: 3,
    par: 12,
    maxMoves: 16,
    guards: [
      { id: 'y1', role: 'yashoda', name: 'Yashoda', x: 1, y: 2, cycle: ['N', 'E', 'S', 'E'], cone: true },
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 3, y: 3, cycle: ['S', 'E', 'N', 'W'], cone: false },
      { id: 'y2', role: 'yashoda', name: 'Yashoda', x: 4, y: 2, cycle: ['N', 'W', 'S', 'W'], cone: true },
      { id: 'g2', role: 'gopi', name: 'Gopi', x: 2, y: 0, cycle: ['E', 'S', 'S', 'S'], cone: false },
    ],
  },
  {
    level: 10,
    title: 'Grand Darbar Maze',
    start: { x: 0, y: 5 },
    pot: { x: 5, y: 0 },
    obstacles: [
      { x: 1, y: 4, kind: 'pillar' },
      { x: 1, y: 2, kind: 'pillar' },
      { x: 2, y: 4, kind: 'pots' },
      { x: 2, y: 1, kind: 'pillar' },
      { x: 3, y: 3, kind: 'pillar' },
      { x: 3, y: 1, kind: 'pots' },
      { x: 4, y: 3, kind: 'pillar' },
      { x: 4, y: 1, kind: 'pillar' },
      { x: 0, y: 1, kind: 'pots' },
    ],
    feathers: 3,
    par: 12,
    maxMoves: 16,
    guards: [
      { id: 'y1', role: 'yashoda', name: 'Yashoda', x: 2, y: 2, cycle: ['S', 'E', 'N', 'W'], cone: true },
      { id: 'g1', role: 'gopi', name: 'Gopi', x: 3, y: 4, cycle: ['N', 'E', 'W', 'N'], cone: false },
      { id: 'y2', role: 'yashoda', name: 'Yashoda', x: 4, y: 2, cycle: ['S', 'W', 'S', 'N'], cone: true },
      { id: 'g2', role: 'gopi', name: 'Gopi', x: 1, y: 0, cycle: ['E', 'S', 'E', 'E'], cone: false },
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

function mapKeyToDir(key: string): Direction | null {
  const k = key.toLowerCase();
  if (k === 'arrowup' || k === 'w') return 'N';
  if (k === 'arrowdown' || k === 's') return 'S';
  if (k === 'arrowleft' || k === 'a') return 'W';
  if (k === 'arrowright' || k === 'd') return 'E';
  return null;
}

interface MakhanChorProps {
  levelsCleared: number;
  muted: boolean;
  onToggleMute: () => void;
  onBack: () => void;
  onRecordProgress: (deltaScore: number, levelCleared: number, runScore: number) => void;
}

export function MakhanChor({
  levelsCleared,
  muted,
  onToggleMute,
  onBack,
  onRecordProgress,
}: MakhanChorProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [levelIdx, setLevelIdx] = useState(0);
  const [moves, setMoves] = useState(0);
  const [feathers, setFeathers] = useState(LEVELS[0].feathers);
  const [runScore, setRunScore] = useState(0);
  const [levelEarned, setLevelEarned] = useState(0);
  const [lastMovesBonus, setLastMovesBonus] = useState(0);
  const [phase, setPhase] = useState<GamePhase>('PLAYING');
  const [levelSelectOpen, setLevelSelectOpen] = useState(false);
  const [catcherName, setCatcherName] = useState('Yashoda');
  const [caughtFlashKey, setCaughtFlashKey] = useState(0);
  const [showCaughtFlash, setShowCaughtFlash] = useState(false);
  const [statusNote, setStatusNote] = useState('Reach the golden butter pot unseen.');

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

  useEffect(() => {
    return () => {
      clearFlashTimer();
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
      krishnaTargetYawRef.current = DIR_YAW.N;
      hopTimerRef.current = 0;
      recoilRef.current = null;
      shakeRef.current = 0;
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
      setStatusNote(
        catcher.role === 'yashoda' ? 'Yashoda caught you!' : `${name} caught you!`
      );
    },
    [clearAutoTimers, clearFlashTimer]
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
        runScoreRef.current = nextTotal;
        setLevelEarned(earned);
        setLastMovesBonus(movesBonus);
        setRunScore(nextTotal);
        sceneApiRef.current?.spawnBurst(lvl.pot.x, lvl.pot.y, levelIdxRef.current === LEVELS.length - 1 ? 64 : 36, 0xfcd34d);
        playVictoryCelebration();
        onRecordRef.current(earned, lvl.level, nextTotal);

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
    [clearAutoTimers, triggerCaught]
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
    setStatusNote(`${nearest.name} is distracted by the feather for 2 turns.`);
  }, [clearAutoTimers]);

  // Mount isolated Three.js 3D courtyard scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createCourtyardRenderer(container, 0x150d32, 0.028);
    const { renderer, scene, isSoftwareGl } = studio;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    const baseCamPos = new THREE.Vector3(0, 9.4, 9.6);
    const lookTarget = new THREE.Vector3(0, 0.15, 0.2);

    const updateCameraFit = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      studio.resize(w, h, camera);
      const aspect = w / h;
      // Pull back gracefully on narrower viewports so the full 6x6 board is 100% visible
      const pull = aspect < 1.15 ? 1.15 / Math.max(0.55, aspect) : 1.0;
      baseCamPos.set(0, 8.6 * pull, 9.2 * pull);
      camera.position.copy(baseCamPos);
      camera.lookAt(lookTarget);
    };
    updateCameraFit();

    setupCourtyardLights(scene, isSoftwareGl, 6);
    const stars = createTwinklingStars(scene, 130, 16, 32);
    const fireflies = createFloatingFireflies(scene, 24, 6.2, 0.6, 3.8, 6.2);

    // Extended twilight courtyard ground plane faded by horizon fog
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x1a113b,
      roughness: 0.92,
      metalness: 0.04,
      flatShading: true,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(54, 54), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.58;
    ground.receiveShadow = true;
    scene.add(ground);

    // Elevated sandstone courtyard platform
    const boardSpan = GRID_SIZE * CELL + 0.55;
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(boardSpan, 0.55, boardSpan),
      new THREE.MeshStandardMaterial({
        color: 0x8b4d2e,
        roughness: 0.85,
        metalness: 0.06,
        flatShading: true,
      })
    );
    plinth.position.y = -0.28;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    scene.add(plinth);

    // Carved gold rim around the elevated platform
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.36,
      metalness: 0.65,
      flatShading: true,
    });
    const rimEdges: Array<[number, number, number, number]> = [
      [0, -boardSpan / 2 - 0.06, boardSpan + 0.24, 0.14],
      [0, boardSpan / 2 + 0.06, boardSpan + 0.24, 0.14],
      [-boardSpan / 2 - 0.06, 0, 0.14, boardSpan],
      [boardSpan / 2 + 0.06, 0, 0.14, boardSpan],
    ];
    rimEdges.forEach(([x, z, rw, rd]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.14, rd), rimMat);
      m.position.set(x, -0.02, z);
      scene.add(m);
    });

    // Four corner glowing lantern pillars
    const halfP = boardSpan / 2 + 0.42;
    [
      [-halfP, -halfP],
      [halfP, -halfP],
      [-halfP, halfP],
      [halfP, halfP],
    ].forEach(([lx, lz], i) => {
      const pillar = createLanternPillar(2.2, i < 2);
      pillar.position.set(lx, -0.58, lz);
      scene.add(pillar);
    });

    // 6x6 clickable tile meshes + exact floor-bound vision highlight slabs
    const tileClickables: THREE.Mesh[] = [];
    const visionOverlays = new Map<string, THREE.MeshStandardMaterial>();
    const tileGeo = new THREE.BoxGeometry(CELL - 0.06, 0.12, CELL - 0.06);
    const overlayGeo = new THREE.PlaneGeometry(CELL - 0.14, CELL - 0.14);

    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const { x, z } = gridToWorld(gx, gy);
        const checker = (gx + gy) % 2 === 0;
        const tileMat = new THREE.MeshStandardMaterial({
          color: checker ? 0xc28a58 : 0xa97246,
          roughness: 0.78,
          metalness: 0.04,
          flatShading: true,
        });
        const tile = new THREE.Mesh(tileGeo, tileMat);
        tile.position.set(x, -0.04, z);
        tile.receiveShadow = true;
        tile.userData = { gx, gy };
        scene.add(tile);
        tileClickables.push(tile);

        // Exact tile-bound vision highlight slab (hidden when safe)
        const vMat = new THREE.MeshStandardMaterial({
          color: 0xea580c,
          emissive: 0xdc2626,
          emissiveIntensity: 0.9,
          transparent: true,
          opacity: 0,
          roughness: 0.4,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        const vMesh = new THREE.Mesh(overlayGeo, vMat);
        vMesh.rotation.x = -Math.PI / 2;
        vMesh.position.set(x, 0.028, z);
        scene.add(vMesh);
        visionOverlays.set(coordKey(gx, gy), vMat);
      }
    }

    // Hero Krishna model
    const krishnaObj = createKrishnaModel();
    scene.add(krishnaObj);

    // Dynamic level group (obstacles, butter pot, guards)
    const levelGroup = new THREE.Group();
    scene.add(levelGroup);

    let potObj: THREE.Group | null = null;
    const guardModels = new Map<
      string,
      { group: THREE.Group; halo: THREE.Group; lanternGlow: THREE.MeshStandardMaterial; targetYaw: number }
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

      visionOverlays.forEach((mat, key) => {
        if (dangerKeys.has(key)) {
          mat.color.setHex(0xf97316);
          mat.emissive.setHex(0xdc2626);
          mat.emissiveIntensity = 1.15;
          mat.opacity = 0.62;
        } else if (calmKeys.has(key)) {
          mat.color.setHex(0x2dd4bf);
          mat.emissive.setHex(0x0d9488);
          mat.emissiveIntensity = 0.7;
          mat.opacity = 0.34;
        } else {
          mat.opacity = 0;
        }
      });
    };

    const syncGuards = () => {
      guardsRef.current.forEach((g) => {
        const entry = guardModels.get(g.id);
        if (!entry) return;
        entry.targetYaw = DIR_YAW[g.facing];
        entry.halo.visible = g.distractedTurns > 0;
        entry.lanternGlow.emissive.setHex(g.distractedTurns > 0 ? 0x2dd4bf : 0xf97316);
      });
    };

    const loadLevel = (idx: number) => {
      // Properly dispose previous level props before rebuilding
      disposeObject3D(levelGroup);
      levelGroup.clear();
      guardModels.clear();

      const lvl = LEVELS[idx];

      // Courtyard props (sandstone pillars & clay water pots)
      lvl.obstacles.forEach((o) => {
        const prop = o.kind === 'pillar' ? createSandstonePillarProp() : createClayWaterPotProp();
        const { x, z } = gridToWorld(o.x, o.y);
        prop.position.set(x, 0.02, z);
        levelGroup.add(prop);
      });

      // Golden glowing butter pot
      potObj = createMakhanPotModel();
      const potW = gridToWorld(lvl.pot.x, lvl.pot.y);
      potObj.position.set(potW.x, 0.02, potW.z);
      levelGroup.add(potObj);

      // Guards
      guardsRef.current.forEach((g) => {
        const gm = createGuardModel(g.role);
        const gw = gridToWorld(g.x, g.y);
        gm.group.position.set(gw.x, 0.02, gw.z);
        gm.group.rotation.y = DIR_YAW[g.facing];
        levelGroup.add(gm.group);
        guardModels.set(g.id, { ...gm, targetYaw: DIR_YAW[g.facing] });
      });

      // Place Krishna flush at start
      const sw = gridToWorld(lvl.start.x, lvl.start.y);
      krishnaObj.position.set(sw.x, 0.02, sw.z);
      krishnaObj.rotation.y = DIR_YAW.N;

      syncGuards();
      syncVision();
    };

    loadLevel(0);

    sceneApiRef.current = {
      loadLevel,
      syncVision,
      spawnBurst,
      syncGuards,
    };

    // Raycasting for click/tap directly on 3D tiles
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const onPointerDown = (e: PointerEvent) => {
      if (phaseRef.current !== 'PLAYING' || levelSelectOpenRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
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

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    const onResize = () => updateCameraFit();
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;

    const tick = () => {
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      stars.update(elapsed);
      fireflies.update(elapsed, dt);

      // Gentle butter-pot pulse & spin
      if (potObj) {
        potObj.rotation.y = elapsed * 0.7;
        potObj.position.y = 0.04 + Math.sin(elapsed * 2.6) * 0.06;
      }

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

      // Smooth guard turning & distracted halo spin
      guardModels.forEach((gm) => {
        let gd = gm.targetYaw - gm.group.rotation.y;
        while (gd > Math.PI) gd -= Math.PI * 2;
        while (gd < -Math.PI) gd += Math.PI * 2;
        gm.group.rotation.y += gd * (1 - Math.exp(-10 * dt));
        if (gm.halo.visible) {
          gm.halo.rotation.y = elapsed * 3.2;
        }
      });

      // Subtle pulse on active danger tiles
      const pulse = 0.52 + Math.sin(elapsed * 4.2) * 0.14;
      visionOverlays.forEach((mat) => {
        if (mat.opacity > 0.4) {
          mat.opacity = pulse;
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

      // Subtle camera shake when caught
      if (shakeRef.current > 0) {
        shakeRef.current = Math.max(0, shakeRef.current - dt);
        const s = shakeRef.current * 0.45;
        camera.position.set(
          baseCamPos.x + (Math.random() - 0.5) * s,
          baseCamPos.y + (Math.random() - 0.5) * s,
          baseCamPos.z
        );
      } else {
        camera.position.copy(baseCamPos);
      }
      camera.lookAt(lookTarget);

      renderer.render(scene, camera);
      frameId = studio.scheduleNext(tick);
    };

    frameId = studio.scheduleNext(tick);

    return () => {
      studio.cancelFrame(frameId);
      clearAutoTimers();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);
      particles.forEach((p) => {
        scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
      });
      pGeo.dispose();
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
      className={`relative w-full h-screen overflow-hidden bg-[#150d32] flex flex-col ${
        showCaughtFlash ? 'animate-caught-shake' : ''
      }`}
    >
      {/* Isolated Full-Viewport 3D WebGL Mount */}
      <div ref={mountRef} className="absolute inset-0 z-0" />

      {/* Brief Red Flash on Caught */}
      {showCaughtFlash && (
        <div
          key={caughtFlashKey}
          aria-hidden="true"
          className="fixed inset-0 z-20 pointer-events-none animate-caught-flash bg-[radial-gradient(ellipse_at_center,rgba(239,68,68,0.18)_0%,rgba(220,38,38,0.56)_100%)]"
        />
      )}

      {/* Top HUD */}
      <div className="relative z-10 pointer-events-none">
        <div className="pointer-events-auto">
          <GameHeader
            title="Makhan Chor 3D"
            hint={`${currentLevel.title} · Arrows/WASD or click tiles · F distracts a guard`}
            statLabel="Moves Left"
            statValue={`${movesLeft}/${currentLevel.maxMoves}`}
            secondaryLabel="Level"
            secondaryValue={`${currentLevel.level} / ${LEVELS.length}`}
            muted={muted}
            onToggleMute={onToggleMute}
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
      </div>

      {/* Unobstructed center 3D scene */}
      <div className="flex-1 pointer-events-none" />

      {/* Compact Bottom Control Dock (no backdrop-blur over WebGL) */}
      <div className="relative z-10 w-full px-3 pb-4 flex flex-col items-center gap-2 pointer-events-none">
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
              onClick={() => {
                clearAutoTimers();
                tryMove('W');
              }}
              aria-label="Move left"
              className="arcade-btn arcade-btn-ghost flex h-10 w-10 items-center justify-center rounded-lg"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                clearAutoTimers();
                tryMove('N');
              }}
              aria-label="Move up"
              className="arcade-btn arcade-btn-ghost flex h-10 w-10 items-center justify-center rounded-lg"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                clearAutoTimers();
                tryMove('S');
              }}
              aria-label="Move down"
              className="arcade-btn arcade-btn-ghost flex h-10 w-10 items-center justify-center rounded-lg"
            >
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                clearAutoTimers();
                tryMove('E');
              }}
              aria-label="Move right"
              className="arcade-btn arcade-btn-ghost flex h-10 w-10 items-center justify-center rounded-lg"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                clearAutoTimers();
                advanceTurn(krishnaCoordRef.current, null, true);
              }}
              title="Wait 1 turn (Space)"
              aria-label="Wait one turn"
              className="arcade-btn arcade-btn-ghost flex h-10 w-10 items-center justify-center rounded-lg text-amber-200"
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

      {/* Win / Caught / Time's Up Modal Overlay */}
      {phase !== 'PLAYING' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0c061d]/75 p-4">
          <div
            className={`${
              phase === 'CAUGHT' ? 'animate-pop-in-delayed' : 'animate-pop-in'
            } w-full max-w-[310px] rounded-2xl border p-6 text-center shadow-2xl ${
              phase === 'CAUGHT'
                ? 'border-red-400/50 bg-[#2a0f24]'
                : phase === 'TIMES_UP'
                ? 'border-orange-400/50 bg-[#241338]'
                : 'border-amber-300/40 bg-[#1e1244]'
            }`}
          >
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
            <p className="mt-1.5 text-sm text-cream-muted">
              {phase === 'CAUGHT'
                ? catcherName === 'Yashoda'
                  ? 'Yashoda caught you! Try sneaking past the glowing tiles or tossing a feather.'
                  : `${catcherName} caught you! Try waiting a turn or tossing a feather.`
                : phase === 'TIMES_UP'
                ? `Out of moves! Reach the Makhan pot within ${currentLevel.maxMoves} moves.`
                : phase === 'ALL_CLEAR'
                ? `All 10 levels cleared! +${levelEarned} pts · Total ${runScore} pts`
                : `+${levelEarned} pts (${moves}/${currentLevel.maxMoves} moves${
                    lastMovesBonus > 0 ? ` · +${lastMovesBonus} speed bonus` : ''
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
          onSelect={(idx) => resetLevel(idx)}
          onClose={() => setLevelSelectOpen(false)}
        />
      )}
    </div>
  );
}
