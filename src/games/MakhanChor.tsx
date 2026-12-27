// Game 1: Makhan Chor — Turn-Based 6x6 Courtyard Stealth Puzzle with Indie VFX.

import React, { useCallback, useEffect, useMemo, useState } from 'react';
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

interface Coord {
  x: number;
  y: number;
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
  pillars: Coord[];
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

const LEVELS: LevelDef[] = [
  {
    level: 1,
    title: 'Veranda Sneak',
    start: { x: 0, y: 5 },
    pot: { x: 5, y: 0 },
    pillars: [
      { x: 1, y: 3 },
      { x: 2, y: 3 },
      { x: 4, y: 2 },
      { x: 4, y: 3 },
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
    pillars: [
      { x: 2, y: 4 },
      { x: 2, y: 2 },
      { x: 3, y: 2 },
      { x: 4, y: 1 },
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
    pillars: [
      { x: 1, y: 4 },
      { x: 3, y: 4 },
      { x: 2, y: 2 },
      { x: 4, y: 2 },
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

function getVisionTiles(guard: GuardState, pillarSet: Set<string>): Coord[] {
  const tiles: Coord[] = [];
  const d = DIR_DELTA[guard.facing];
  const px = -d.y;
  const py = d.x;

  const t1x = guard.x + d.x;
  const t1y = guard.y + d.y;
  if (!inBounds(t1x, t1y) || pillarSet.has(coordKey(t1x, t1y))) {
    return tiles;
  }
  tiles.push({ x: t1x, y: t1y });

  const t2x = guard.x + d.x * 2;
  const t2y = guard.y + d.y * 2;
  if (!inBounds(t2x, t2y) || pillarSet.has(coordKey(t2x, t2y))) {
    return tiles;
  }
  tiles.push({ x: t2x, y: t2y });

  if (guard.cone) {
    const lx = t2x + px;
    const ly = t2y + py;
    if (inBounds(lx, ly) && !pillarSet.has(coordKey(lx, ly))) {
      tiles.push({ x: lx, y: ly });
    }
    const rx = t2x - px;
    const ry = t2y - py;
    if (inBounds(rx, ry) && !pillarSet.has(coordKey(rx, ry))) {
      tiles.push({ x: rx, y: ry });
    }
  }

  return tiles;
}

function buildConePolygon(guard: GuardState, pillarSet: Set<string>): string | null {
  const tiles = getVisionTiles(guard, pillarSet);
  if (tiles.length === 0) return null;

  const d = DIR_DELTA[guard.facing];
  const px = -d.y;
  const py = d.x;

  // Origin slightly forward from guard center (SVG coordinate space 0..600, cell=100)
  const ox = guard.x * 100 + 50 + d.x * 22;
  const oy = guard.y * 100 + 50 + d.y * 22;

  const depth = tiles.some((t) => Math.abs(t.x - guard.x) === 2 || Math.abs(t.y - guard.y) === 2)
    ? 2
    : 1;
  const halfSpread = guard.cone && depth === 2 ? 142 : depth === 2 ? 84 : 58;
  const endDist = depth * 100 + 42;

  const ex1 = guard.x * 100 + 50 + d.x * endDist + px * halfSpread;
  const ey1 = guard.y * 100 + 50 + d.y * endDist + py * halfSpread;
  const ex2 = guard.x * 100 + 50 + d.x * endDist - px * halfSpread;
  const ey2 = guard.y * 100 + 50 + d.y * endDist - py * halfSpread;

  return `${ox},${oy} ${ex1},${ey1} ${ex2},${ey2}`;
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
  const [fxSeq, setFxSeq] = useState(1);

  const pillarSet = useMemo(() => {
    const s = new Set<string>();
    level.pillars.forEach((p) => s.add(coordKey(p.x, p.y)));
    return s;
  }, [level]);

  const visionMap = useMemo(() => {
    const map = new Map<string, { distracted: boolean }>();
    guards.forEach((g) => {
      const tiles = getVisionTiles(g, pillarSet);
      tiles.forEach((t) => {
        const k = coordKey(t.x, t.y);
        const existing = map.get(k);
        map.set(k, {
          distracted: existing ? existing.distracted && g.distractedTurns > 0 : g.distractedTurns > 0,
        });
      });
    });
    return map;
  }, [guards, pillarSet]);

  const spawnPuff = useCallback(
    (x: number, y: number) => {
      const id = fxSeq + Math.floor(Math.random() * 10000);
      setFxSeq((n) => n + 1);
      setPuffs((prev) => [...prev.slice(-4), { id, x, y }]);
      window.setTimeout(() => {
        setPuffs((prev) => prev.filter((p) => p.id !== id));
      }, 650);
    },
    [fxSeq]
  );

  const spawnSparkleBurst = useCallback(
    (x: number, y: number, palette: 'feather' | 'win') => {
      const id = fxSeq + 1000 + Math.floor(Math.random() * 10000);
      setFxSeq((n) => n + 1);
      setBursts((prev) => [...prev.slice(-3), { id, x, y, palette }]);
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 950);
    },
    [fxSeq]
  );

  const resetLevel = useCallback((idx: number, resetRunScore = false) => {
    const target = LEVELS[idx];
    setLevelIdx(idx);
    setKrishna(target.start);
    setGuards(initGuards(target));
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
  }, []);

  const advanceTurn = useCallback(
    (nextKrishna: Coord, isWait = false) => {
      if (phase !== 'PLAYING') return;

      if (!isWait) {
        spawnPuff(krishna.x, krishna.y);
        setKrishna(nextKrishna);
        setHopKey((k) => k + 1);
        playSoftStep();
      } else {
        playButtonTap();
      }

      const nextMoves = moves + 1;
      setMoves(nextMoves);

      if (nextKrishna.x === level.pot.x && nextKrishna.y === level.pot.y) {
        const parBonus = Math.max(0, (level.par - nextMoves) * 15);
        const featherBonus = feathers * 40;
        const earned = 150 + level.level * 50 + parBonus + featherBonus;
        const newRunScore = runScore + earned;
        setLevelEarned(earned);
        setRunScore(newRunScore);
        spawnSparkleBurst(level.pot.x, level.pot.y, 'win');
        playVictoryCelebration();
        onRecordProgress(earned, level.level, newRunScore);

        if (levelIdx === LEVELS.length - 1) {
          setPhase('ALL_CLEAR');
          setStatusNote('All three butter pots claimed!');
        } else {
          setPhase('LEVEL_WIN');
          setStatusNote('Sweet victory! Makhan pot reached.');
        }
        return;
      }

      const nextGuards = guards.map((g) => {
        if (g.distractedTurns > 0) {
          const remaining = g.distractedTurns - 1;
          if (remaining === 0) {
            return {
              ...g,
              distractedTurns: 0,
              facing: g.cycle[g.cycleIndex],
            };
          }
          return { ...g, distractedTurns: remaining };
        }
        const nextIdx = (g.cycleIndex + 1) % g.cycle.length;
        return {
          ...g,
          cycleIndex: nextIdx,
          facing: g.cycle[nextIdx],
        };
      });

      setGuards(nextGuards);

      const steppedOnGuard = nextGuards.some((g) => g.x === nextKrishna.x && g.y === nextKrishna.y);
      const spotted = nextGuards.some((g) => {
        if (g.distractedTurns > 0) return false;
        return getVisionTiles(g, pillarSet).some((t) => t.x === nextKrishna.x && t.y === nextKrishna.y);
      });

      if (steppedOnGuard || spotted) {
        playCaughtSound();
        setPhase('CAUGHT');
        setShakeKey((k) => k + 1);
        setStatusNote('Spotted! Try timing a wait or tossing a peacock feather.');
      } else {
        setStatusNote(isWait ? 'Waited a turn in the shadows.' : 'Stealthy step! Keep going.');
      }
    },
    [
      feathers,
      guards,
      krishna.x,
      krishna.y,
      level,
      levelIdx,
      moves,
      onRecordProgress,
      phase,
      pillarSet,
      runScore,
      spawnPuff,
      spawnSparkleBurst,
    ]
  );

  const tryMove = useCallback(
    (dir: Direction) => {
      if (phase !== 'PLAYING') return;
      const d = DIR_DELTA[dir];
      const nx = krishna.x + d.x;
      const ny = krishna.y + d.y;
      if (!inBounds(nx, ny)) return;
      if (pillarSet.has(coordKey(nx, ny))) return;
      if (guards.some((g) => g.x === nx && g.y === ny)) return;
      advanceTurn({ x: nx, y: ny }, false);
    },
    [advanceTurn, guards, krishna, phase, pillarSet]
  );

  const useFeather = useCallback(() => {
    if (phase !== 'PLAYING' || feathers <= 0) return;
    const candidates = guards.filter((g) => g.distractedTurns === 0);
    const pool = candidates.length > 0 ? candidates : guards;
    let nearest = pool[0];
    let bestDist = Infinity;
    pool.forEach((g) => {
      const dist = Math.abs(g.x - krishna.x) + Math.abs(g.y - krishna.y);
      if (dist < bestDist) {
        bestDist = dist;
        nearest = g;
      }
    });

    const away = pickAwayDirection(nearest, krishna);
    setGuards((prev) =>
      prev.map((g) => (g.id === nearest.id ? { ...g, facing: away, distractedTurns: 2 } : g))
    );
    setFeathers((f) => f - 1);
    setFeatherTargetId(nearest.id);
    spawnSparkleBurst(nearest.x, nearest.y, 'feather');
    window.setTimeout(() => setFeatherTargetId(null), 700);
    playFeatherChime();
    setStatusNote(`${nearest.name} is distracted by the feather for 2 turns.`);
  }, [feathers, guards, krishna, phase, spawnSparkleBurst]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase !== 'PLAYING') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (phase === 'LEVEL_WIN') {
            resetLevel(levelIdx + 1);
          } else if (phase === 'CAUGHT') {
            resetLevel(levelIdx);
          } else if (phase === 'ALL_CLEAR') {
            resetLevel(0, true);
          }
        }
        return;
      }
      const key = e.key.toLowerCase();
      if (key === 'arrowup' || key === 'w') {
        e.preventDefault();
        tryMove('N');
      } else if (key === 'arrowdown' || key === 's') {
        e.preventDefault();
        tryMove('S');
      } else if (key === 'arrowleft' || key === 'a') {
        e.preventDefault();
        tryMove('W');
      } else if (key === 'arrowright' || key === 'd') {
        e.preventDefault();
        tryMove('E');
      } else if (key === 'f') {
        e.preventDefault();
        useFeather();
      } else if (key === ' ' || key === '.') {
        e.preventDefault();
        advanceTurn(krishna, true);
      } else if (key === 'r') {
        e.preventDefault();
        resetLevel(levelIdx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [advanceTurn, krishna, levelIdx, phase, resetLevel, tryMove, useFeather]);

  const handleTileClick = (x: number, y: number) => {
    if (phase !== 'PLAYING') return;
    const dx = x - krishna.x;
    const dy = y - krishna.y;
    if (dx === 0 && dy === 0) {
      advanceTurn(krishna, true);
    } else if (dx === 1 && dy === 0) {
      tryMove('E');
    } else if (dx === -1 && dy === 0) {
      tryMove('W');
    } else if (dx === 0 && dy === 1) {
      tryMove('S');
    } else if (dx === 0 && dy === -1) {
      tryMove('N');
    }
  };

  return (
    <div className="relative z-10 min-h-screen flex flex-col">
      <GameHeader
        title="Makhan Chor"
        hint="Move with Arrows, WASD, or tap adjacent tiles. Press F to distract a guard."
        statLabel="Score"
        statValue={runScore}
        secondaryLabel="Level"
        secondaryValue={`${level.level}/${LEVELS.length}`}
        muted={muted}
        onToggleMute={onToggleMute}
        onBack={onBack}
      />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 pb-10 pt-2 flex flex-col lg:flex-row items-center lg:items-start justify-center gap-8">
        {/* 6x6 Courtyard Board */}
        <div className="relative w-full max-w-[448px]">
          <div className="flex items-center justify-between text-xs sm:text-sm text-cream-muted mb-2.5 px-1">
            <span className="font-medium text-amber-200/90">{level.title}</span>
            <span className="tabular-nums">
              Moves: <strong className="text-cream">{moves}</strong> · Par {level.par}
            </span>
          </div>

          <div
            key={shakeKey}
            className={`surface-panel relative rounded-2xl border border-amber-300/30 p-2.5 sm:p-3 ${
              phase === 'CAUGHT' ? 'animate-caught-shake' : ''
            }`}
          >
            <div className="relative grid grid-cols-6 gap-1.5 sm:gap-2 aspect-square">
              {/* Translucent sweeping guard vision cones SVG overlay */}
              <svg
                viewBox="0 0 600 600"
                className="pointer-events-none absolute inset-0 z-[5] w-full h-full rounded-lg overflow-hidden"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="coneDangerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.46" />
                    <stop offset="55%" stopColor="#EA580C" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="#DC2626" stopOpacity="0.06" />
                  </linearGradient>
                  <linearGradient id="coneCalmGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#5EEAD4" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#0D9488" stopOpacity="0.06" />
                  </linearGradient>
                </defs>
                {guards.map((g) => {
                  const pts = buildConePolygon(g, pillarSet);
                  if (!pts) return null;
                  const distracted = g.distractedTurns > 0;
                  return (
                    <polygon
                      key={g.id}
                      points={pts}
                      fill={distracted ? 'url(#coneCalmGrad)' : 'url(#coneDangerGrad)'}
                      style={{
                        transition: 'points 200ms ease',
                        animation: distracted ? undefined : 'coneShimmer 2.1s ease-in-out infinite',
                      }}
                    />
                  );
                })}
              </svg>

              {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, idx) => {
                const x = idx % GRID_SIZE;
                const y = Math.floor(idx / GRID_SIZE);
                const key = coordKey(x, y);
                const isPillar = pillarSet.has(key);
                const isKrishna = krishna.x === x && krishna.y === y;
                const isPot = level.pot.x === x && level.pot.y === y;
                const guard = guards.find((g) => g.x === x && g.y === y);
                const vision = visionMap.get(key);
                const isInDanger = Boolean(vision && !vision.distracted && !isPillar);
                const isInDistractedCone = Boolean(vision && vision.distracted && !isPillar);
                const isAdjacent =
                  phase === 'PLAYING' &&
                  !isPillar &&
                  !guard &&
                  Math.abs(x - krishna.x) + Math.abs(y - krishna.y) === 1;
                const checker = (x + y) % 2 === 0;

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleTileClick(x, y)}
                    disabled={isPillar || Boolean(guard) || phase !== 'PLAYING'}
                    aria-label={
                      isPot
                        ? 'Golden butter pot'
                        : isKrishna
                        ? 'Krishna position'
                        : guard
                        ? `${guard.name} guard facing ${guard.facing}`
                        : isPillar
                        ? 'Courtyard pillar'
                        : `Tile ${x + 1}, ${y + 1}${isInDanger ? ' watched' : ''}`
                    }
                    className={`relative rounded-lg flex items-center justify-center transition-all duration-150 overflow-hidden ${
                      isPillar
                        ? 'bg-gradient-to-br from-[#423073] to-[#281b4d] border border-amber-200/25 shadow-inner cursor-default'
                        : isInDanger
                        ? 'vision-cone-pattern border border-orange-400/70'
                        : isInDistractedCone
                        ? 'bg-teal-900/38 border border-teal-300/40'
                        : checker
                        ? 'bg-[#2a1c54]/92 border border-amber-200/12'
                        : 'bg-[#211643]/92 border border-amber-200/10'
                    } ${
                      isAdjacent
                        ? 'hover:border-amber-300/70 hover:bg-amber-400/15 hover:shadow-[inset_0_0_12px_rgba(252,211,77,0.2)]'
                        : ''
                    }`}
                  >
                    {/* Pillar carving */}
                    {isPillar && (
                      <div className="w-[70%] h-[70%] rounded border border-amber-300/30 bg-[#4e3886]/75 flex items-center justify-center shadow-inner">
                        <div className="w-2.5 h-2.5 rotate-45 border border-amber-300/50 bg-amber-300/10" />
                      </div>
                    )}

                    {/* Danger eye cue */}
                    {isInDanger && !isKrishna && !isPot && (
                      <Eye
                        className="absolute top-1 right-1 z-10 h-3 w-3 text-amber-200/90"
                        aria-hidden="true"
                      />
                    )}

                    {/* Soft glowing butter-pot pulse */}
                    {isPot && (
                      <>
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-full animate-butter-pulse"
                          style={{
                            background:
                              'radial-gradient(circle, rgba(252,211,77,0.52) 0%, rgba(245,158,11,0.18) 50%, transparent 72%)',
                          }}
                        />
                        <div className="relative z-10 w-[86%] h-[86%] flex items-center justify-center animate-pot-glow">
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
                          <span className="absolute -bottom-0.5 right-0 rounded bg-teal-500 px-1 text-[10px] font-bold text-[#0c1a1d] tabular-nums leading-tight shadow">
                            {guard.distractedTurns}
                          </span>
                        )}
                        {featherTargetId === guard.id && (
                          <div
                            className="pointer-events-none absolute inset-0 flex items-center justify-center"
                            style={{ animation: 'featherSpin 680ms ease-out forwards' }}
                          >
                            <PeacockFeatherIcon className="w-11 h-11 drop-shadow-[0_0_10px_rgba(45,212,191,0.85)]" />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Little Krishna with playful landing hop */}
                    {isKrishna && (
                      <div
                        key={`k-${hopKey}`}
                        className="relative z-20 w-[88%] h-[88%] flex items-center justify-center animate-krishna-hop"
                      >
                        <KrishnaIcon className="w-full h-full drop-shadow-[0_0_12px_rgba(56,189,248,0.65)]" />
                      </div>
                    )}
                  </button>
                );
              })}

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
                <div className="animate-pop-in surface-panel w-full max-w-[295px] rounded-xl border border-amber-300/40 p-6 text-center">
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
                      {phase === 'CAUGHT' ? 'Play Again' : phase === 'ALL_CLEAR' ? 'Play Again' : 'Replay Level'}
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
                onClick={() => tryMove('N')}
                disabled={phase !== 'PLAYING'}
                aria-label="Move up"
                className="arcade-btn arcade-btn-ghost flex h-12 items-center justify-center rounded-lg disabled:opacity-40"
              >
                <ArrowUp className="h-5 w-5" aria-hidden="true" />
              </button>
              <div />

              <button
                type="button"
                onClick={() => tryMove('W')}
                disabled={phase !== 'PLAYING'}
                aria-label="Move left"
                className="arcade-btn arcade-btn-ghost flex h-12 items-center justify-center rounded-lg disabled:opacity-40"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => advanceTurn(krishna, true)}
                disabled={phase !== 'PLAYING'}
                aria-label="Wait one turn"
                title="Wait 1 turn (Space)"
                className="arcade-btn arcade-btn-ghost flex h-12 items-center justify-center rounded-lg text-amber-200 disabled:opacity-40"
              >
                <Clock className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => tryMove('E')}
                disabled={phase !== 'PLAYING'}
                aria-label="Move right"
                className="arcade-btn arcade-btn-ghost flex h-12 items-center justify-center rounded-lg disabled:opacity-40"
              >
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>

              <div />
              <button
                type="button"
                onClick={() => tryMove('S')}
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
              <span className="h-3 w-3 rounded-sm bg-[#423073] border border-amber-200/35" />
              Pillar
            </span>
          </div>
        </aside>
      </main>
    </div>
  );
}
