// Game 1: Makhan Chor — Turn-Based 6x6 Courtyard Stealth Puzzle.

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
  const [guards, setGuards] = useState<GuardState[]>(() => initGuards(level));
  const [feathers, setFeathers] = useState(level.feathers);
  const [moves, setMoves] = useState(0);
  const [runScore, setRunScore] = useState(0);
  const [levelEarned, setLevelEarned] = useState(0);
  const [phase, setPhase] = useState<GamePhase>('PLAYING');
  const [footsteps, setFootsteps] = useState<Array<{ x: number; y: number; id: number }>>([]);
  const [featherTargetId, setFeatherTargetId] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string>('Reach the golden butter pot unseen.');
  const [shakeKey, setShakeKey] = useState(0);
  const [stepSeq, setStepSeq] = useState(1);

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
        map.set(k, { distracted: existing ? existing.distracted && g.distractedTurns > 0 : g.distractedTurns > 0 });
      });
    });
    return map;
  }, [guards, pillarSet]);

  const resetLevel = useCallback(
    (idx: number, resetRunScore = false) => {
      const target = LEVELS[idx];
      setLevelIdx(idx);
      setKrishna(target.start);
      setGuards(initGuards(target));
      setFeathers(target.feathers);
      setMoves(0);
      setPhase('PLAYING');
      setFootsteps([]);
      setFeatherTargetId(null);
      setStatusNote('Reach the golden butter pot unseen.');
      if (resetRunScore) {
        setRunScore(0);
      }
    },
    []
  );

  const advanceTurn = useCallback(
    (nextKrishna: Coord, isWait = false) => {
      if (phase !== 'PLAYING') return;

      // Record footstep trail
      if (!isWait) {
        const id = stepSeq;
        setStepSeq((n) => n + 1);
        setFootsteps((prev) => [...prev.slice(-3), { x: krishna.x, y: krishna.y, id }]);
        setKrishna(nextKrishna);
        playSoftStep();
      } else {
        playButtonTap();
      }

      const nextMoves = moves + 1;
      setMoves(nextMoves);

      // Reached Makhan pot!
      if (nextKrishna.x === level.pot.x && nextKrishna.y === level.pot.y) {
        const parBonus = Math.max(0, (level.par - nextMoves) * 15);
        const featherBonus = feathers * 40;
        const earned = 150 + level.level * 50 + parBonus + featherBonus;
        const newRunScore = runScore + earned;
        setLevelEarned(earned);
        setRunScore(newRunScore);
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

      // Advance guards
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

      // Check detection: stepping on a guard tile OR being seen by any non-distracted guard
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
    [feathers, guards, krishna.x, krishna.y, level, levelIdx, moves, onRecordProgress, phase, pillarSet, runScore, stepSeq]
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
    // Choose nearest non-distracted guard (or nearest overall if all distracted)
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
      prev.map((g) =>
        g.id === nearest.id
          ? { ...g, facing: away, distractedTurns: 2 }
          : g
      )
    );
    setFeathers((f) => f - 1);
    setFeatherTargetId(nearest.id);
    setTimeout(() => setFeatherTargetId(null), 700);
    playFeatherChime();
    setStatusNote(`${nearest.name} is distracted by the feather for 2 turns.`);
  }, [feathers, guards, krishna, phase]);

  // Keyboard controls: Arrows, WASD, F for feather, Space to wait, R to reset level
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
        <div className="relative w-full max-w-[440px]">
          <div className="flex items-center justify-between text-xs sm:text-sm text-cream-muted mb-2.5 px-1">
            <span>{level.title}</span>
            <span className="tabular-nums">
              Moves: <strong className="text-cream">{moves}</strong> · Par {level.par}
            </span>
          </div>

          <div
            key={shakeKey}
            className={`relative rounded-2xl border border-amber-300/25 bg-[#1b123b]/90 p-2.5 sm:p-3 shadow-2xl ${
              phase === 'CAUGHT' ? 'animate-caught-shake' : ''
            }`}
          >
            <div className="grid grid-cols-6 gap-1.5 sm:gap-2 aspect-square">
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
                const isFootstep = footsteps.some((f) => f.x === x && f.y === y) && !isKrishna;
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
                    className={`relative rounded-lg flex items-center justify-center transition-transform duration-150 overflow-hidden ${
                      isPillar
                        ? 'bg-[#35265e] border border-amber-200/20 shadow-inner cursor-default'
                        : isInDanger
                        ? 'vision-cone-pattern border border-orange-500/60'
                        : isInDistractedCone
                        ? 'bg-teal-900/35 border border-teal-400/35'
                        : checker
                        ? 'bg-[#2a1d52]/95 border border-amber-200/10'
                        : 'bg-[#231845]/95 border border-amber-200/10'
                    } ${isAdjacent ? 'hover:border-amber-300/60 hover:bg-amber-400/10' : ''}`}
                  >
                    {/* Subtle pillar carving */}
                    {isPillar && (
                      <div className="w-[70%] h-[70%] rounded border border-amber-300/25 bg-[#46337a]/80 flex items-center justify-center">
                        <div className="w-2.5 h-2.5 rotate-45 border border-amber-300/40" />
                      </div>
                    )}

                    {/* Danger vision cone marker for non-hue accessibility */}
                    {isInDanger && !isKrishna && !isPot && (
                      <Eye
                        className="absolute top-1 right-1 h-3 w-3 text-orange-300/80"
                        aria-hidden="true"
                      />
                    )}

                    {/* Fading golden footstep */}
                    {isFootstep && !isPot && (
                      <span
                        className="absolute h-2.5 w-2.5 rounded-full bg-amber-300/55"
                        style={{ animation: 'stepFade 1.8s ease-out forwards' }}
                      />
                    )}

                    {/* Makhan butter pot */}
                    {isPot && (
                      <div className="w-[84%] h-[84%] flex items-center justify-center animate-pot-glow">
                        <MakhanPotIcon className="w-full h-full" />
                      </div>
                    )}

                    {/* Guard (Yashoda / Gopi) */}
                    {guard && (
                      <div className="relative w-[88%] h-[88%] flex items-center justify-center">
                        <GuardIcon
                          role={guard.role}
                          direction={guard.facing}
                          distracted={guard.distractedTurns > 0}
                          className="w-full h-full"
                        />
                        {guard.distractedTurns > 0 && (
                          <span className="absolute -bottom-0.5 right-0 rounded bg-teal-600 px-1 text-[10px] font-bold text-white tabular-nums leading-tight">
                            {guard.distractedTurns}
                          </span>
                        )}
                        {featherTargetId === guard.id && (
                          <div
                            className="pointer-events-none absolute inset-0 flex items-center justify-center"
                            style={{ animation: 'featherSpin 680ms ease-out forwards' }}
                          >
                            <PeacockFeatherIcon className="w-10 h-10" />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Little Krishna */}
                    {isKrishna && (
                      <div className="relative z-10 w-[86%] h-[86%] flex items-center justify-center transition-transform duration-150">
                        <KrishnaIcon className="w-full h-full drop-shadow-[0_0_8px_rgba(56,189,248,0.55)]" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Celebratory burst particles on win */}
            {(phase === 'LEVEL_WIN' || phase === 'ALL_CLEAR') && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden rounded-2xl">
                {Array.from({ length: 14 }).map((_, i) => {
                  const angle = (i / 14) * Math.PI * 2;
                  const dist = 70 + (i % 3) * 35;
                  const colors = ['#F59E0B', '#FCD34D', '#FFFBEB', '#2DD4BF', '#EA580C'];
                  return (
                    <span
                      key={i}
                      className="absolute h-3 w-3 rounded-full"
                      style={{
                        backgroundColor: colors[i % colors.length],
                        ['--tx' as string]: `${Math.cos(angle) * dist}px`,
                        ['--ty' as string]: `${Math.sin(angle) * dist}px`,
                        ['--rot' as string]: `${i * 45}deg`,
                        animation: 'burstParticle 820ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
                      }}
                    />
                  );
                })}
              </div>
            )}

            {/* End-of-round overlay */}
            {phase !== 'PLAYING' && (
              <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-[#100a26]/82 backdrop-blur-sm p-4">
                <div className="animate-pop-in w-full max-w-[290px] rounded-xl border border-amber-300/35 bg-plum/95 p-6 text-center shadow-xl">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center">
                    {phase === 'CAUGHT' ? (
                      <Eye className="h-10 w-10 text-orange-400" aria-hidden="true" />
                    ) : (
                      <MakhanPotIcon className="h-14 w-14" />
                    )}
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-cream">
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
                        className="w-full rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-[#1a1033] transition-colors hover:bg-amber-400 min-h-[44px]"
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
                      className={`w-full rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors min-h-[44px] ${
                        phase === 'LEVEL_WIN'
                          ? 'border border-amber-300/25 bg-midnight/60 text-cream hover:border-amber-300/50'
                          : 'bg-amber-500 text-[#1a1033] hover:bg-amber-400'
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
          <div className="rounded-xl border border-teal-400/25 bg-plum/70 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <PeacockFeatherIcon className="w-6 h-6" />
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
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-500 disabled:opacity-40 disabled:cursor-not-allowed min-h-[44px]"
            >
              <span>Use Feather (F)</span>
            </button>
          </div>

          {/* On-Screen Directional Pad */}
          <div className="rounded-xl border border-amber-300/20 bg-plum/70 p-4">
            <div className="grid grid-cols-3 gap-2 max-w-[210px] mx-auto">
              <div />
              <button
                type="button"
                onClick={() => tryMove('N')}
                disabled={phase !== 'PLAYING'}
                aria-label="Move up"
                className="flex h-12 items-center justify-center rounded-lg border border-amber-300/25 bg-midnight/60 text-cream transition-colors hover:border-amber-300/60 hover:bg-amber-400/15 disabled:opacity-40"
              >
                <ArrowUp className="h-5 w-5" aria-hidden="true" />
              </button>
              <div />

              <button
                type="button"
                onClick={() => tryMove('W')}
                disabled={phase !== 'PLAYING'}
                aria-label="Move left"
                className="flex h-12 items-center justify-center rounded-lg border border-amber-300/25 bg-midnight/60 text-cream transition-colors hover:border-amber-300/60 hover:bg-amber-400/15 disabled:opacity-40"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => advanceTurn(krishna, true)}
                disabled={phase !== 'PLAYING'}
                aria-label="Wait one turn"
                title="Wait 1 turn (Space)"
                className="flex h-12 items-center justify-center rounded-lg border border-amber-300/20 bg-midnight/60 text-amber-200 transition-colors hover:border-amber-300/60 hover:bg-amber-400/15 disabled:opacity-40"
              >
                <Clock className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => tryMove('E')}
                disabled={phase !== 'PLAYING'}
                aria-label="Move right"
                className="flex h-12 items-center justify-center rounded-lg border border-amber-300/25 bg-midnight/60 text-cream transition-colors hover:border-amber-300/60 hover:bg-amber-400/15 disabled:opacity-40"
              >
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>

              <div />
              <button
                type="button"
                onClick={() => tryMove('S')}
                disabled={phase !== 'PLAYING'}
                aria-label="Move down"
                className="flex h-12 items-center justify-center rounded-lg border border-amber-300/25 bg-midnight/60 text-cream transition-colors hover:border-amber-300/60 hover:bg-amber-400/15 disabled:opacity-40"
              >
                <ArrowDown className="h-5 w-5" aria-hidden="true" />
              </button>
              <div />
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-amber-300/10">
              <div className="flex items-center gap-1.5">
                {LEVELS.map((l, idx) => (
                  <button
                    key={l.level}
                    type="button"
                    onClick={() => {
                      playButtonTap();
                      resetLevel(idx);
                    }}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors min-h-[34px] ${
                      idx === levelIdx
                        ? 'bg-amber-500 text-[#1a1033]'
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
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-cream-muted hover:text-cream hover:bg-midnight/60 transition-colors min-h-[34px]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Concise Legend */}
          <div className="flex items-center justify-between text-xs text-cream-muted px-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm vision-cone-pattern border border-orange-500/70" />
              Watched
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-teal-900/50 border border-teal-400/60" />
              Distracted
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-[#35265e] border border-amber-200/30" />
              Pillar
            </span>
          </div>
        </aside>
      </main>
    </div>
  );
}
