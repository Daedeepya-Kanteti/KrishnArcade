// Game 1: Makhan Chor — Turn-Based 6x6 Courtyard Stealth Puzzle.
// Features strict square 6x6 layout, exact tile-bound vision cones, courtyard pillar/pot props,
// click-any-tile pathing, hold-to-step keyboard movement, and Peacock Feather distractions.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Clock,
  Eye,
  RotateCcw,
} from 'lucide-react';
import { GameHeader } from '../components/GameHeader';
import {
  ClayWaterPotIcon,
  CourtyardPillarIcon,
  GuardIcon,
  KrishnaIcon,
  MakhanPotIcon,
  PeacockFeatherIcon,
} from '../components/FestiveArtwork';
import {
  playButtonTap,
  playCaughtSound,
  playFeatherChime,
  playSoftStep,
  playVictoryCelebration,
} from '../utils/sound';

type Direction = 'N' | 'E' | 'S' | 'W';
type GamePhase = 'PLAYING' | 'LEVEL_WIN' | 'CAUGHT' | 'ALL_CLEAR';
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
  guards: GuardDef[];
}

interface FootstepPuff {
  id: number;
  x: number;
  y: number;
}

interface SparkleBurst {
  id: number;
  x: number;
  y: number;
  palette: 'feather' | 'win';
}

const GRID_SIZE = 6;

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

const FACING_GRADIENT: Record<Direction, string> = {
  N: 'linear-gradient(to top, rgba(251, 146, 60, 0.34), rgba(220, 38, 38, 0.14))',
  S: 'linear-gradient(to bottom, rgba(251, 146, 60, 0.34), rgba(220, 38, 38, 0.14))',
  E: 'linear-gradient(to right, rgba(251, 146, 60, 0.34), rgba(220, 38, 38, 0.14))',
  W: 'linear-gradient(to left, rgba(251, 146, 60, 0.34), rgba(220, 38, 38, 0.14))',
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
      { x: 4, y: 3, kind: 'pillar' },
    ],
    feathers: 2,
    par: 10,
    guards: [
      {
        id: 'g1',
        role: 'gopi',
        name: 'Gopi',
        x: 3,
        y: 1,
        cycle: ['W', 'S', 'E', 'S'],
        cone: false,
      },
    ],
  },
  {
    level: 2,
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
    guards: [
      {
        id: 'g1',
        role: 'gopi',
        name: 'Gopi',
        x: 1,
        y: 1,
        cycle: ['S', 'E', 'S', 'W'],
        cone: false,
      },
      {
        id: 'y1',
        role: 'yashoda',
        name: 'Yashoda',
        x: 4,
        y: 4,
        cycle: ['W', 'N', 'N', 'W'],
        cone: true,
      },
    ],
  },
  {
    level: 3,
    title: 'Midnight Pantry',
    start: { x: 0, y: 5 },
    pot: { x: 5, y: 0 },
    obstacles: [
      { x: 1, y: 4, kind: 'pots' },
      { x: 3, y: 4, kind: 'pillar' },
      { x: 2, y: 2, kind: 'pillar' },
      { x: 4, y: 2, kind: 'pots' },
    ],
    feathers: 2,
    par: 14,
    guards: [
      {
        id: 'g1',
        role: 'gopi',
        name: 'Gopi',
        x: 1,
        y: 1,
        cycle: ['E', 'S', 'W', 'S'],
        cone: false,
      },
      {
        id: 'y1',
        role: 'yashoda',
        name: 'Yashoda',
        x: 3,
        y: 1,
        cycle: ['S', 'E', 'N', 'W'],
        cone: true,
      },
      {
        id: 'g2',
        role: 'gopi',
        name: 'Gopi',
        x: 4,
        y: 3,
        cycle: ['N', 'W', 'S', 'W'],
        cone: false,
      },
    ],
  },
];

function coordKey(x: number, y: number): string {
  return `${x},${y}`;
}

function inBounds(x: number, y: number): boolean {
  return x >= 0 && x < GRID_SIZE && y >= 0 && y < GRID_SIZE;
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

function findPath(
  start: Coord,
  goal: Coord,
  blocked: Set<string>
): Direction[] {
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
  let toward: Direction;
  if (Math.abs(dx) >= Math.abs(dy)) {
    toward = dx >= 0 ? 'E' : 'W';
  } else {
    toward = dy >= 0 ? 'S' : 'N';
  }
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
  muted: boolean;
  onToggleMute: () => void;
  onBack: () => void;
  onRecordProgress: (deltaScore: number, levelCleared: number, runScore: number) => void;
}

export function MakhanChor({
  muted,
  onToggleMute,
  onBack,
  onRecordProgress,
}: MakhanChorProps) {
  const [levelIdx, setLevelIdx] = useState(0);
  const level = LEVELS[levelIdx];

  const [krishna, setKrishna] = useState<Coord>(level.start);
  const [hopKey, setHopKey] = useState(0);
  const [guards, setGuards] = useState<GuardState[]>(() => initGuards(level));
  const [feathers, setFeathers] = useState(level.feathers);
  const [moves, setMoves] = useState(0);
  const [runScore, setRunScore] = useState(0);
  const [levelEarned, setLevelEarned] = useState(0);
  const [phase, setPhase] = useState<GamePhase>('PLAYING');
  const [puffs, setPuffs] = useState<FootstepPuff[]>([]);
  const [bursts, setBursts] = useState<SparkleBurst[]>([]);
  const [featherTargetId, setFeatherTargetId] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string>('Reach the golden butter pot unseen.');
  const [shakeKey, setShakeKey] = useState(0);

  const fxSeqRef = useRef(1);
  const pathTimerRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const heldDirRef = useRef<Direction | null>(null);
  const autoPathRef = useRef<Direction[]>([]);

  // Latest-state refs so intervals/timers always read fresh values cleanly
  const phaseRef = useRef<GamePhase>('PLAYING');
  const krishnaRef = useRef<Coord>(level.start);
  const guardsRef = useRef<GuardState[]>(guards);
  const movesRef = useRef(0);
  const feathersRef = useRef(level.feathers);
  const runScoreRef = useRef(0);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    krishnaRef.current = krishna;
  }, [krishna]);
  useEffect(() => {
    guardsRef.current = guards;
  }, [guards]);
  useEffect(() => {
    movesRef.current = moves;
  }, [moves]);
  useEffect(() => {
    feathersRef.current = feathers;
  }, [feathers]);
  useEffect(() => {
    runScoreRef.current = runScore;
  }, [runScore]);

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

  useEffect(() => {
    return () => clearAutoTimers();
  }, [clearAutoTimers]);

  const obstacleMap = useMemo(() => {
    const map = new Map<string, PropKind>();
    level.obstacles.forEach((o) => map.set(coordKey(o.x, o.y), o.kind));
    return map;
  }, [level]);

  const obstacleSet = useMemo(() => new Set<string>(obstacleMap.keys()), [obstacleMap]);

  const visionMap = useMemo(() => {
    const map = new Map<string, { distracted: boolean; facing: Direction }>();
    guards.forEach((g) => {
      const tiles = getVisionTiles(g, obstacleSet);
      tiles.forEach((t) => {
        const k = coordKey(t.x, t.y);
        const existing = map.get(k);
        if (!existing || (existing.distracted && g.distractedTurns === 0)) {
          map.set(k, { distracted: g.distractedTurns > 0, facing: g.facing });
        }
      });
    });
    return map;
  }, [guards, obstacleSet]);

  const spawnPuff = useCallback((x: number, y: number) => {
    const id = fxSeqRef.current++;
    setPuffs((prev) => [...prev.slice(-4), { id, x, y }]);
    window.setTimeout(() => {
      setPuffs((prev) => prev.filter((p) => p.id !== id));
    }, 560);
  }, []);

  const spawnSparkleBurst = useCallback((x: number, y: number, palette: 'feather' | 'win') => {
    const id = fxSeqRef.current++;
    setBursts((prev) => [...prev.slice(-3), { id, x, y, palette }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 950);
  }, []);

  const resetLevel = useCallback(
    (idx: number, resetRunScore = false) => {
      clearAutoTimers();
      const target = LEVELS[idx];
      const nextGuards = initGuards(target);

      phaseRef.current = 'PLAYING';
      krishnaRef.current = target.start;
      guardsRef.current = nextGuards;
      movesRef.current = 0;
      feathersRef.current = target.feathers;
      if (resetRunScore) runScoreRef.current = 0;

      setLevelIdx(idx);
      setKrishna(target.start);
      setGuards(nextGuards);
      setFeathers(target.feathers);
      setMoves(0);
      setPhase('PLAYING');
      setPuffs([]);
      setBursts([]);
      setFeatherTargetId(null);
      setStatusNote('Reach the golden butter pot unseen.');
      if (resetRunScore) {
        setRunScore(0);
      }
    },
    [clearAutoTimers]
  );

  const advanceTurn = useCallback(
    (nextKrishna: Coord, isWait = false): GamePhase => {
      if (phaseRef.current !== 'PLAYING') return phaseRef.current;

      const prevK = krishnaRef.current;
      if (!isWait) {
        spawnPuff(prevK.x, prevK.y);
        krishnaRef.current = nextKrishna;
        setKrishna(nextKrishna);
        setHopKey((k) => k + 1);
        playSoftStep();
      } else {
        playButtonTap();
      }

      const nextMoves = movesRef.current + 1;
      movesRef.current = nextMoves;
      setMoves(nextMoves);

      // Reached Makhan pot!
      if (nextKrishna.x === level.pot.x && nextKrishna.y === level.pot.y) {
        clearAutoTimers();
        const parBonus = Math.max(0, (level.par - nextMoves) * 15);
        const featherBonus = feathersRef.current * 40;
        const earned = 150 + level.level * 50 + parBonus + featherBonus;
        const newRunScore = runScoreRef.current + earned;
        runScoreRef.current = newRunScore;
        setLevelEarned(earned);
        setRunScore(newRunScore);
        spawnSparkleBurst(level.pot.x, level.pot.y, 'win');
        playVictoryCelebration();
        onRecordProgress(earned, level.level, newRunScore);

        const nextPhase: GamePhase = levelIdx === LEVELS.length - 1 ? 'ALL_CLEAR' : 'LEVEL_WIN';
        phaseRef.current = nextPhase;
        setPhase(nextPhase);
        setStatusNote(
          nextPhase === 'ALL_CLEAR'
            ? 'All three butter pots claimed!'
            : 'Sweet victory! Makhan pot reached.'
        );
        return nextPhase;
      }

      // Advance guard patrol states
      const nextGuards = guardsRef.current.map((g) => {
        if (g.distractedTurns > 0) {
          const remaining = g.distractedTurns - 1;
          if (remaining === 0) {
            return { ...g, distractedTurns: 0, facing: g.cycle[g.cycleIndex] };
          }
          return { ...g, distractedTurns: remaining };
        }
        const nextIdx = (g.cycleIndex + 1) % g.cycle.length;
        return { ...g, cycleIndex: nextIdx, facing: g.cycle[nextIdx] };
      });
      guardsRef.current = nextGuards;
      setGuards(nextGuards);

      const steppedOnGuard = nextGuards.some((g) => g.x === nextKrishna.x && g.y === nextKrishna.y);
      const spotted = nextGuards.some((g) => {
        if (g.distractedTurns > 0) return false;
        return getVisionTiles(g, obstacleSet).some(
          (t) => t.x === nextKrishna.x && t.y === nextKrishna.y
        );
      });

      if (steppedOnGuard || spotted) {
        clearAutoTimers();
        playCaughtSound();
        phaseRef.current = 'CAUGHT';
        setPhase('CAUGHT');
        setShakeKey((k) => k + 1);
        setStatusNote('Spotted! Try timing a wait or tossing a peacock feather.');
        return 'CAUGHT';
      }

      setStatusNote(isWait ? 'Waited a turn in the shadows.' : 'Stealthy step! Keep going.');
      return 'PLAYING';
    },
    [clearAutoTimers, level, levelIdx, obstacleSet, onRecordProgress, spawnPuff, spawnSparkleBurst]
  );

  const tryMove = useCallback(
    (dir: Direction): GamePhase => {
      if (phaseRef.current !== 'PLAYING') return phaseRef.current;
      const curr = krishnaRef.current;
      const d = DIR_DELTA[dir];
      const nx = curr.x + d.x;
      const ny = curr.y + d.y;
      if (!inBounds(nx, ny)) return phaseRef.current;
      if (obstacleSet.has(coordKey(nx, ny))) return phaseRef.current;
      if (guardsRef.current.some((g) => g.x === nx && g.y === ny)) return phaseRef.current;
      return advanceTurn({ x: nx, y: ny }, false);
    },
    [advanceTurn, obstacleSet]
  );

  const stepQueuedPath = useCallback(() => {
    if (phaseRef.current !== 'PLAYING') {
      clearAutoTimers();
      return;
    }
    const nextDir = autoPathRef.current.shift();
    if (!nextDir) {
      pathTimerRef.current = null;
      return;
    }
    const result = tryMove(nextDir);
    if (result === 'PLAYING' && autoPathRef.current.length > 0) {
      pathTimerRef.current = window.setTimeout(stepQueuedPath, 175);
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
    const currK = krishnaRef.current;

    let nearest = pool[0];
    let bestDist = Infinity;
    pool.forEach((g) => {
      const dist = Math.abs(g.x - currK.x) + Math.abs(g.y - currK.y);
      if (dist < bestDist) {
        bestDist = dist;
        nearest = g;
      }
    });

    const away = pickAwayDirection(nearest, currK);
    const nextGuards = currGuards.map((g) =>
      g.id === nearest.id ? { ...g, facing: away, distractedTurns: 2 } : g
    );
    guardsRef.current = nextGuards;
    feathersRef.current -= 1;

    setGuards(nextGuards);
    setFeathers(feathersRef.current);
    setFeatherTargetId(nearest.id);
    spawnSparkleBurst(nearest.x, nearest.y, 'feather');
    window.setTimeout(() => setFeatherTargetId(null), 700);
    playFeatherChime();
    setStatusNote(`${nearest.name} is distracted by the feather for 2 turns.`);
  }, [clearAutoTimers, spawnSparkleBurst]);

  // Smooth keyboard controls with hold-to-move continuous stepping
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'PLAYING') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (phaseRef.current === 'LEVEL_WIN') {
            resetLevel(levelIdx + 1);
          } else if (phaseRef.current === 'CAUGHT') {
            resetLevel(levelIdx);
          } else if (phaseRef.current === 'ALL_CLEAR') {
            resetLevel(0, true);
          }
        }
        return;
      }

      const dir = mapKeyToDir(e.key);
      if (dir) {
        e.preventDefault();
        if (e.repeat) return; // handled smoothly by our hold interval
        autoPathRef.current = [];
        if (pathTimerRef.current !== null) {
          window.clearTimeout(pathTimerRef.current);
          pathTimerRef.current = null;
        }
        heldDirRef.current = dir;
        tryMove(dir);
        if (holdTimerRef.current !== null) {
          window.clearInterval(holdTimerRef.current);
        }
        holdTimerRef.current = window.setInterval(() => {
          if (heldDirRef.current && phaseRef.current === 'PLAYING') {
            tryMove(heldDirRef.current);
          }
        }, 185);
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'f') {
        e.preventDefault();
        useFeather();
      } else if (key === ' ' || key === '.') {
        e.preventDefault();
        clearAutoTimers();
        advanceTurn(krishnaRef.current, true);
      } else if (key === 'r') {
        e.preventDefault();
        resetLevel(levelIdx);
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
  }, [advanceTurn, clearAutoTimers, levelIdx, resetLevel, tryMove, useFeather]);

  const handleTileClick = (x: number, y: number) => {
    if (phaseRef.current !== 'PLAYING') return;
    clearAutoTimers();

    const curr = krishnaRef.current;
    if (curr.x === x && curr.y === y) {
      advanceTurn(curr, true);
      return;
    }

    const blocked = new Set<string>(obstacleSet);
    guardsRef.current.forEach((g) => blocked.add(coordKey(g.x, g.y)));

    const path = findPath(curr, { x, y }, blocked);
    if (path.length === 0) return;

    autoPathRef.current = path;
    stepQueuedPath();
  };

  return (
    <div className="relative z-10 min-h-screen flex flex-col">
      <GameHeader
        title="Makhan Chor"
        hint="Hold Arrows/WASD or click any tile to move Krishna. Press F to distract a guard."
        statLabel="Score"
        statValue={runScore}
        secondaryLabel="Level"
        secondaryValue={`${level.level}/${LEVELS.length}`}
        muted={muted}
        onToggleMute={onToggleMute}
        onBack={() => {
          clearAutoTimers();
          onBack();
        }}
      />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 pb-10 pt-2 flex flex-col lg:flex-row items-center lg:items-start justify-center gap-8">
        {/* Strictly square 6x6 Courtyard Board container */}
        <div className="w-full max-w-[420px] mx-auto lg:mx-0">
          <div className="flex items-center justify-between text-xs sm:text-sm text-cream-muted mb-2.5 px-1">
            <span className="font-medium text-amber-200/90">{level.title}</span>
            <span className="tabular-nums">
              Moves: <strong className="text-cream">{moves}</strong> · Par {level.par}
            </span>
          </div>

          <div
            key={shakeKey}
            className={`surface-panel relative w-full rounded-2xl border border-amber-300/30 p-2.5 sm:p-3 ${
              phase === 'CAUGHT' ? 'animate-caught-shake' : ''
            }`}
          >
            {/* Relative wrapper holds the 6x6 grid + smooth sliding Krishna sprite */}
            <div className="relative w-full">
              <div className="grid grid-cols-6 gap-1.5 sm:gap-2 w-full">
                {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, idx) => {
                  const x = idx % GRID_SIZE;
                  const y = Math.floor(idx / GRID_SIZE);
                  const key = coordKey(x, y);
                  const propKind = obstacleMap.get(key);
                  const isObstacle = Boolean(propKind);
                  const isPot = level.pot.x === x && level.pot.y === y;
                  const guard = guards.find((g) => g.x === x && g.y === y);
                  const vision = visionMap.get(key);
                  const isInDanger = Boolean(vision && !vision.distracted && !isObstacle);
                  const isInDistractedCone = Boolean(vision && vision.distracted && !isObstacle);
                  const checker = (x + y) % 2 === 0;

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleTileClick(x, y)}
                      disabled={isObstacle || Boolean(guard) || phase !== 'PLAYING'}
                      aria-label={
                        isPot
                          ? 'Golden butter pot'
                          : guard
                          ? `${guard.name} guard facing ${guard.facing}`
                          : isObstacle
                          ? propKind === 'pillar'
                            ? 'Sandstone pillar'
                            : 'Clay water pots'
                          : `Tile ${x + 1}, ${y + 1}${isInDanger ? ' watched' : ''}`
                      }
                      style={
                        isInDanger && vision
                          ? { backgroundImage: `${FACING_GRADIENT[vision.facing]}` }
                          : undefined
                      }
                      className={`relative aspect-square w-full rounded-lg flex items-center justify-center transition-colors duration-150 overflow-hidden ${
                        isObstacle
                          ? 'bg-[#2c1f50]/95 border border-amber-200/20 shadow-inner cursor-default'
                          : isInDanger
                          ? 'vision-cone-pattern border border-orange-400/75 shadow-[inset_0_0_12px_rgba(234,88,12,0.28)]'
                          : isInDistractedCone
                          ? 'bg-teal-900/42 border border-teal-300/45 shadow-[inset_0_0_10px_rgba(45,212,191,0.2)]'
                          : checker
                          ? 'bg-[#2a1c54]/92 border border-amber-200/12 hover:border-amber-300/55 hover:bg-amber-400/12'
                          : 'bg-[#211643]/92 border border-amber-200/10 hover:border-amber-300/55 hover:bg-amber-400/12'
                      }`}
                    >
                      {/* Recognizable courtyard props */}
                      {propKind === 'pillar' && (
                        <CourtyardPillarIcon className="w-[82%] h-[82%]" />
                      )}
                      {propKind === 'pots' && (
                        <ClayWaterPotIcon className="w-[82%] h-[82%]" />
                      )}

                      {/* Crisp Eye icon strictly inside each watched tile */}
                      {isInDanger && !isPot && (
                        <Eye
                          className="h-3.5 w-3.5 text-amber-200/80 drop-shadow"
                          aria-hidden="true"
                        />
                      )}

                      {/* Glowing Golden Butter Pot */}
                      {isPot && (
                        <>
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 rounded-full animate-butter-pulse"
                            style={{
                              background:
                                'radial-gradient(circle, rgba(252,211,77,0.55) 0%, rgba(245,158,11,0.18) 52%, transparent 74%)',
                            }}
                          />
                          <div className="relative z-10 w-[84%] h-[84%] flex items-center justify-center animate-pot-glow">
                            <MakhanPotIcon className="w-full h-full" />
                          </div>
                        </>
                      )}

                      {/* Guard (Yashoda / Gopi) */}
                      {guard && (
                        <div className="relative z-10 w-[88%] h-[88%] flex items-center justify-center">
                          <GuardIcon
                            role={guard.role}
                            direction={guard.facing}
                            distracted={guard.distractedTurns > 0}
                            className="w-full h-full drop-shadow-[0_4px_8px_rgba(0,0,0,0.45)]"
                          />
                          {guard.distractedTurns > 0 && (
                            <span className="absolute -bottom-0.5 right-0 rounded bg-teal-400 px-1 text-[10px] font-bold text-[#0b181b] tabular-nums leading-tight shadow">
                              {guard.distractedTurns}
                            </span>
                          )}
                          {featherTargetId === guard.id && (
                            <div
                              className="pointer-events-none absolute inset-0 flex items-center justify-center"
                              style={{ animation: 'featherSpin 680ms ease-out forwards' }}
                            >
                              <PeacockFeatherIcon className="w-10 h-10 drop-shadow-[0_0_10px_rgba(45,212,191,0.85)]" />
                            </div>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Smoothly gliding Krishna sprite overlay aligned precisely with the 6x6 cells */}
              <div
                className="pointer-events-none absolute z-20 flex items-center justify-center"
                style={{
                  width: `${100 / GRID_SIZE}%`,
                  height: `${100 / GRID_SIZE}%`,
                  left: 0,
                  top: 0,
                  transform: `translate3d(${krishna.x * 100}%, ${krishna.y * 100}%, 0)`,
                  transition: 'transform 165ms cubic-bezier(0.22, 1, 0.36, 1)',
                  willChange: 'transform',
                }}
              >
                <div
                  key={`k-${hopKey}`}
                  className="w-[82%] h-[82%] flex items-center justify-center animate-krishna-hop"
                >
                  <KrishnaIcon className="w-full h-full drop-shadow-[0_4px_10px_rgba(56,189,248,0.62)]" />
                </div>
              </div>

              {/* Animated Footstep Puffs */}
              {puffs.map((puff) => (
                <div
                  key={puff.id}
                  className="pointer-events-none absolute z-10 flex items-center justify-center"
                  style={{
                    left: `${(puff.x + 0.5) * (100 / GRID_SIZE)}%`,
                    top: `${(puff.y + 0.5) * (100 / GRID_SIZE)}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  aria-hidden="true"
                >
                  <span
                    className="absolute h-8 w-8 rounded-full border-2 border-amber-200/75"
                    style={{ animation: 'footstepPuffRing 520ms cubic-bezier(0.16, 1, 0.3, 1) forwards' }}
                  />
                  {[
                    { px: '-12px', py: '-10px' },
                    { px: '13px', py: '-8px' },
                    { px: '-9px', py: '11px' },
                    { px: '10px', py: '10px' },
                  ].map((s, i) => (
                    <span
                      key={i}
                      className="absolute h-1.5 w-1.5 rounded-full bg-amber-200"
                      style={{
                        ['--px' as string]: s.px,
                        ['--py' as string]: s.py,
                        animation: 'footstepPuffSpeck 480ms ease-out forwards',
                      }}
                    />
                  ))}
                </div>
              ))}

              {/* Golden Sparkle Bursts (Feather distraction & Win) */}
              {bursts.map((burst) => {
                const count = burst.palette === 'win' ? 18 : 12;
                const colors =
                  burst.palette === 'win'
                    ? ['#FCD34D', '#F59E0B', '#FFFBEB', '#EA580C', '#5EEAD4']
                    : ['#5EEAD4', '#2DD4BF', '#FCD34D', '#FFFBEB'];
                return (
                  <div
                    key={burst.id}
                    className="pointer-events-none absolute z-30 flex items-center justify-center"
                    style={{
                      left: `${(burst.x + 0.5) * (100 / GRID_SIZE)}%`,
                      top: `${(burst.y + 0.5) * (100 / GRID_SIZE)}%`,
                    }}
                    aria-hidden="true"
                  >
                    {Array.from({ length: count }).map((_, i) => {
                      const angle = (i / count) * Math.PI * 2;
                      const dist = burst.palette === 'win' ? 56 + (i % 3) * 32 : 34 + (i % 2) * 18;
                      return (
                        <span
                          key={i}
                          className="absolute h-2.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor: colors[i % colors.length],
                            boxShadow: `0 0 8px ${colors[i % colors.length]}`,
                            ['--tx' as string]: `${Math.cos(angle) * dist}px`,
                            ['--ty' as string]: `${Math.sin(angle) * dist}px`,
                            ['--rot' as string]: `${i * 45}deg`,
                            animation: 'burstParticle 820ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
                          }}
                        />
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {/* End-of-round overlay */}
            {phase !== 'PLAYING' && (
              <div className="absolute inset-0 z-30 flex items-center justify-center rounded-2xl bg-[#0d0720]/82 backdrop-blur-sm p-4">
                <div className="animate-pop-in surface-panel w-full max-w-[290px] rounded-xl border border-amber-300/40 p-6 text-center">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center">
                    {phase === 'CAUGHT' ? (
                      <Eye className="h-10 w-10 text-orange-400" aria-hidden="true" />
                    ) : (
                      <MakhanPotIcon className="h-14 w-14 drop-shadow-[0_0_16px_rgba(252,211,77,0.65)]" />
                    )}
                  </div>
                  <h2 className="font-display text-2xl font-bold text-cream">
                    {phase === 'CAUGHT'
                      ? 'Spotted!'
                      : phase === 'ALL_CLEAR'
                      ? 'Courtyard Master!'
                      : 'Makhan Claimed!'}
                  </h2>
                  <p className="mt-1.5 text-sm text-cream-muted">
                    {phase === 'CAUGHT'
                      ? 'A guard spotted Krishna. Try a feather or wait a turn.'
                      : phase === 'ALL_CLEAR'
                      ? `All 3 levels cleared · Total ${runScore} pts`
                      : `+${levelEarned} pts · Completed in ${moves} moves`}
                  </p>
                  <div className="mt-5 flex flex-col gap-2.5">
                    {phase === 'LEVEL_WIN' && (
                      <button
                        type="button"
                        onClick={() => {
                          playButtonTap();
                          resetLevel(levelIdx + 1);
                        }}
                        className="arcade-btn arcade-btn-gold gold-shimmer w-full rounded-lg px-4 py-2.5 text-sm font-semibold min-h-[44px]"
                      >
                        Next Level
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        playButtonTap();
                        if (phase === 'ALL_CLEAR') {
                          resetLevel(0, true);
                        } else {
                          resetLevel(levelIdx);
                        }
                      }}
                      className={`arcade-btn gold-shimmer w-full rounded-lg px-4 py-2.5 text-sm font-semibold min-h-[44px] ${
                        phase === 'LEVEL_WIN' ? 'arcade-btn-ghost' : 'arcade-btn-gold'
                      }`}
                    >
                      {phase === 'CAUGHT'
                        ? 'Play Again'
                        : phase === 'ALL_CLEAR'
                        ? 'Play Again'
                        : 'Replay Level'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <p className="mt-2.5 text-center text-xs text-cream-muted min-h-[18px]">
            {statusNote}
          </p>
        </div>

        {/* Side Controls Panel */}
        <aside className="w-full max-w-[300px] flex flex-col gap-5">
          {/* Peacock Feather Power */}
          <div className="surface-panel rounded-xl border border-teal-300/30 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <PeacockFeatherIcon className="w-6 h-6 drop-shadow-[0_0_8px_rgba(45,212,191,0.5)]" />
                <span className="text-sm font-semibold text-cream">Peacock Feather</span>
              </div>
              <span className="text-sm font-semibold text-teal-300 tabular-nums">
                {feathers} left
              </span>
            </div>
            <p className="text-xs text-cream-muted mb-3">
              Distracts the nearest guard so they face away for 2 turns.
            </p>
            <button
              type="button"
              onClick={useFeather}
              disabled={feathers <= 0 || phase !== 'PLAYING'}
              className="arcade-btn arcade-btn-teal gold-shimmer w-full inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed min-h-[44px]"
            >
              <span>Use Feather (F)</span>
            </button>
          </div>

          {/* On-Screen Directional Pad */}
          <div className="surface-panel rounded-xl border border-amber-300/25 p-4">
            <div className="grid grid-cols-3 gap-2 max-w-[210px] mx-auto">
              <div />
              <button
                type="button"
                onClick={() => {
                  clearAutoTimers();
                  tryMove('N');
                }}
                disabled={phase !== 'PLAYING'}
                aria-label="Move up"
                className="arcade-btn arcade-btn-ghost flex h-12 items-center justify-center rounded-lg disabled:opacity-40"
              >
                <ArrowUp className="h-5 w-5" aria-hidden="true" />
              </button>
              <div />

              <button
                type="button"
                onClick={() => {
                  clearAutoTimers();
                  tryMove('W');
                }}
                disabled={phase !== 'PLAYING'}
                aria-label="Move left"
                className="arcade-btn arcade-btn-ghost flex h-12 items-center justify-center rounded-lg disabled:opacity-40"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  clearAutoTimers();
                  advanceTurn(krishnaRef.current, true);
                }}
                disabled={phase !== 'PLAYING'}
                aria-label="Wait one turn"
                title="Wait 1 turn (Space)"
                className="arcade-btn arcade-btn-ghost flex h-12 items-center justify-center rounded-lg text-amber-200 disabled:opacity-40"
              >
                <Clock className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  clearAutoTimers();
                  tryMove('E');
                }}
                disabled={phase !== 'PLAYING'}
                aria-label="Move right"
                className="arcade-btn arcade-btn-ghost flex h-12 items-center justify-center rounded-lg disabled:opacity-40"
              >
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>

              <div />
              <button
                type="button"
                onClick={() => {
                  clearAutoTimers();
                  tryMove('S');
                }}
                disabled={phase !== 'PLAYING'}
                aria-label="Move down"
                className="arcade-btn arcade-btn-ghost flex h-12 items-center justify-center rounded-lg disabled:opacity-40"
              >
                <ArrowDown className="h-5 w-5" aria-hidden="true" />
              </button>
              <div />
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-amber-300/15">
              <div className="flex items-center gap-1.5">
                {LEVELS.map((l, idx) => (
                  <button
                    key={l.level}
                    type="button"
                    onClick={() => {
                      playButtonTap();
                      resetLevel(idx);
                    }}
                    className={`arcade-btn px-2.5 py-1.5 rounded-md text-xs font-semibold min-h-[34px] ${
                      idx === levelIdx
                        ? 'arcade-btn-gold'
                        : 'text-cream-muted hover:text-cream hover:bg-midnight/60'
                    }`}
                  >
                    L{l.level}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  playButtonTap();
                  resetLevel(levelIdx);
                }}
                className="arcade-btn inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-cream-muted hover:text-cream hover:bg-midnight/60 min-h-[34px]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Concise Legend */}
          <div className="flex items-center justify-between text-xs text-cream-muted px-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm vision-cone-pattern border border-orange-400/75" />
              Watched
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-teal-900/55 border border-teal-300/65" />
              Distracted
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-amber-600/80 border border-amber-200/50" />
              Prop
            </span>
          </div>
        </aside>
      </main>
    </div>
  );
}
