// Game 3: Dahi Handi — Vertical Timing Pyramid Stacker.
// Stack 7 Govinda tiers to smash the hanging clay Handi pot!

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GameHeader } from '../components/GameHeader';
import { HandiPotIcon, KrishnaIcon } from '../components/FestiveArtwork';
import {
  playButtonTap,
  playCaughtSound,
  playHandiSmash,
  playStackPlace,
} from '../utils/sound';

type Phase = 'IDLE' | 'PLAYING' | 'WON' | 'GAME_OVER';

interface StackedTier {
  id: number;
  x: number; // percentage 0..100
  width: number; // percentage 0..100
  color: string;
  trim: string;
  perfect: boolean;
}

interface FallingSlice {
  id: number;
  x: number;
  width: number;
  bottomPx: number;
  color: string;
  dir: number;
}

const TARGET_TIERS = 7;
const BASE_WIDTH = 66; // % of stage width
const TIER_HEIGHT = 36; // px
const TIER_GAP = 4; // px
const PERFECT_TOLERANCE = 2.6; // % width

const TIER_PALETTE = [
  { color: '#C2410C', trim: '#FCD34D' }, // foundation saffron-terracotta
  { color: '#0D9488', trim: '#99F6E4' },
  { color: '#EA580C', trim: '#FDE68A' },
  { color: '#4F46E5', trim: '#C7D2FE' },
  { color: '#D97706', trim: '#FEF3C7' },
  { color: '#BE185D', trim: '#FBCFE8' },
  { color: '#0F766E', trim: '#5EEAD4' },
  { color: '#F59E0B', trim: '#FFFBEB' },
];

const CONFETTI_COLORS = ['#F59E0B', '#EA580C', '#FFFBEB', '#FEF3C7', '#2DD4BF', '#FB923C'];

function makeBaseTier(): StackedTier {
  return {
    id: 0,
    x: (100 - BASE_WIDTH) / 2,
    width: BASE_WIDTH,
    color: TIER_PALETTE[0].color,
    trim: TIER_PALETTE[0].trim,
    perfect: true,
  };
}

interface DahiHandiProps {
  bestScore: number;
  muted: boolean;
  onToggleMute: () => void;
  onBack: () => void;
  onRecordResult: (deltaScore: number, tiersReached: number, runScore: number) => void;
}

export function DahiHandi({
  bestScore,
  muted,
  onToggleMute,
  onBack,
  onRecordResult,
}: DahiHandiProps) {
  const [phase, setPhase] = useState<Phase>('IDLE');
  const [tiers, setTiers] = useState<StackedTier[]>(() => [makeBaseTier()]);
  const [moverX, setMoverX] = useState(17);
  const [moverWidth, setMoverWidth] = useState(BASE_WIDTH);
  const [score, setScore] = useState(0);
  const [localBest, setLocalBest] = useState(bestScore);
  const [callout, setCallout] = useState<string | null>(null);
  const [slices, setSlices] = useState<FallingSlice[]>([]);
  const [potCracked, setPotCracked] = useState(false);

  const posRef = useRef(17);
  const dirRef = useRef(1);
  const widthRef = useRef(BASE_WIDTH);
  const phaseRef = useRef<Phase>('IDLE');
  const tiersRef = useRef<StackedTier[]>([makeBaseTier()]);
  const scoreRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const sliceSeqRef = useRef(1);
  const calloutTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setLocalBest(bestScore);
  }, [bestScore]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    tiersRef.current = tiers;
  }, [tiers]);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastTimeRef.current = null;
  }, []);

  const flashCallout = useCallback((text: string) => {
    setCallout(text);
    if (calloutTimerRef.current !== null) {
      window.clearTimeout(calloutTimerRef.current);
    }
    calloutTimerRef.current = window.setTimeout(() => setCallout(null), 900);
  }, []);

  useEffect(() => {
    return () => {
      stopLoop();
      if (calloutTimerRef.current !== null) {
        window.clearTimeout(calloutTimerRef.current);
      }
    };
  }, [stopLoop]);

  // Smooth RAF horizontal sliding loop
  useEffect(() => {
    if (phase !== 'PLAYING') {
      stopLoop();
      return;
    }

    const tick = (now: number) => {
      if (phaseRef.current !== 'PLAYING') return;
      if (lastTimeRef.current === null) {
        lastTimeRef.current = now;
      }
      const dt = Math.min(0.05, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;

      const currentLevel = tiersRef.current.length; // 1..7
      // Comfortable base speed ramping nicely per tier (% per second)
      const speed = 38 + currentLevel * 9.5;
      const maxX = Math.max(0, 100 - widthRef.current);

      let nextX = posRef.current + dirRef.current * speed * dt;
      if (nextX <= 0) {
        nextX = 0;
        dirRef.current = 1;
      } else if (nextX >= maxX) {
        nextX = maxX;
        dirRef.current = -1;
      }

      posRef.current = nextX;
      setMoverX(nextX);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return stopLoop;
  }, [phase, stopLoop]);

  const startGame = useCallback(() => {
    playButtonTap();
    const base = makeBaseTier();
    posRef.current = 0;
    dirRef.current = 1;
    widthRef.current = BASE_WIDTH;
    tiersRef.current = [base];
    scoreRef.current = 0;

    setTiers([base]);
    setMoverX(0);
    setMoverWidth(BASE_WIDTH);
    setScore(0);
    setSlices([]);
    setPotCracked(false);
    setCallout(null);
    setPhase('PLAYING');
  }, []);

  const lockTier = useCallback(() => {
    if (phaseRef.current !== 'PLAYING') return;

    const currentTiers = tiersRef.current;
    const prev = currentTiers[currentTiers.length - 1];
    const currX = posRef.current;
    const currW = widthRef.current;
    const nextId = currentTiers.length;
    const palette = TIER_PALETTE[nextId % TIER_PALETTE.length];

    const leftOverlap = Math.max(currX, prev.x);
    const rightOverlap = Math.min(currX + currW, prev.x + prev.width);
    const overlapW = rightOverlap - leftOverlap;

    if (overlapW <= 1.2) {
      // Missed completely!
      stopLoop();
      playCaughtSound();
      const fallId = sliceSeqRef.current++;
      setSlices((s) => [
        ...s,
        {
          id: fallId,
          x: currX,
          width: currW,
          bottomPx: nextId * (TIER_HEIGHT + TIER_GAP) + 12,
          color: palette.color,
          dir: currX < prev.x ? -1 : 1,
        },
      ]);
      const reached = currentTiers.length - 1;
      const finalScore = scoreRef.current;
      if (finalScore > localBest) setLocalBest(finalScore);
      onRecordResult(0, reached, finalScore);
      setPhase('GAME_OVER');
      return;
    }

    const diff = currX - prev.x;
    const isPerfect = Math.abs(diff) <= PERFECT_TOLERANCE;

    const placedX = isPerfect ? prev.x : leftOverlap;
    const placedW = isPerfect ? prev.width : overlapW;

    // Spawn falling trimmed piece if not perfect
    if (!isPerfect && placedW < currW - 0.5) {
      const fallId = sliceSeqRef.current++;
      const trimLeft = diff < 0;
      const sliceX = trimLeft ? currX : prev.x + prev.width;
      const sliceW = trimLeft ? prev.x - currX : currX + currW - (prev.x + prev.width);
      setSlices((s) => [
        ...s.slice(-6),
        {
          id: fallId,
          x: sliceX,
          width: Math.max(2, sliceW),
          bottomPx: nextId * (TIER_HEIGHT + TIER_GAP) + 12,
          color: palette.color,
          dir: trimLeft ? -1 : 1,
        },
      ]);
    }

    const newTier: StackedTier = {
      id: nextId,
      x: placedX,
      width: placedW,
      color: palette.color,
      trim: palette.trim,
      perfect: isPerfect,
    };

    const nextTiers = [...currentTiers, newTier];
    const earned = 50 + nextId * 15 + (isPerfect ? 50 : 0);
    const nextScore = scoreRef.current + earned;

    tiersRef.current = nextTiers;
    scoreRef.current = nextScore;
    widthRef.current = placedW;

    setTiers(nextTiers);
    setScore(nextScore);
    setMoverWidth(placedW);

    // Check Handi smash victory!
    if (nextId >= TARGET_TIERS) {
      stopLoop();
      const victoryBonus = 300;
      const finalScore = nextScore + victoryBonus;
      scoreRef.current = finalScore;
      setScore(finalScore);
      setPotCracked(true);
      if (finalScore > localBest) setLocalBest(finalScore);
      playHandiSmash();
      flashCallout('Handi Broken! +300');
      onRecordResult(earned + victoryBonus, TARGET_TIERS, finalScore);
      setPhase('WON');
      return;
    }

    playStackPlace(nextId, isPerfect);
    flashCallout(isPerfect ? 'Perfect! +50' : `Tier ${nextId}`);
    onRecordResult(earned, nextId, nextScore);

    // Start next tier smoothly from alternating edge
    const nextDir = nextId % 2 === 0 ? 1 : -1;
    dirRef.current = nextDir;
    posRef.current = nextDir === 1 ? 0 : Math.max(0, 100 - placedW);
    setMoverX(posRef.current);
  }, [flashCallout, localBest, onRecordResult, stopLoop]);

  // Keyboard Space / Enter
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        if (phaseRef.current === 'PLAYING') {
          lockTier();
        } else {
          startGame();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lockTier, startGame]);

  const currentStackedCount = tiers.length - 1; // 0..7
  const activeBottomPx = tiers.length * (TIER_HEIGHT + TIER_GAP) + 12;
  const activePalette = TIER_PALETTE[tiers.length % TIER_PALETTE.length];

  const renderGovindas = (widthPct: number) => {
    const count = Math.max(1, Math.min(7, Math.round(widthPct / 11)));
    return (
      <div className="flex items-center justify-around w-full h-full px-1.5">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="flex flex-col items-center justify-center">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-200 border border-amber-900/40" />
            <span className="mt-0.5 h-2 w-3 rounded-t-sm bg-cream/80" />
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="relative z-10 min-h-screen flex flex-col">
      <GameHeader
        title="Dahi Handi"
        hint="Tap anywhere or press Space to stack Govindas. Reach 7 tiers to break the Handi."
        statLabel="Score"
        statValue={score}
        secondaryLabel="Tier"
        secondaryValue={`${currentStackedCount}/${TARGET_TIERS}`}
        muted={muted}
        onToggleMute={onToggleMute}
        onBack={() => {
          stopLoop();
          onBack();
        }}
      />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 pb-8 pt-2 flex flex-col items-center justify-center">
        {/* Interactive Courtyard Tower Stage */}
        <div
          role="button"
          tabIndex={0}
          aria-label={phase === 'PLAYING' ? 'Tap to lock current tier' : 'Dahi Handi stage'}
          onClick={() => {
            if (phase === 'PLAYING') {
              lockTier();
            }
          }}
          className="relative w-full max-w-[440px] h-[440px] sm:h-[460px] rounded-2xl border border-amber-300/25 bg-gradient-to-b from-[#1e1240]/95 via-[#211548]/95 to-[#2d1a3d]/95 overflow-hidden shadow-2xl select-none cursor-pointer"
        >
          {/* Decorative archway lines */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-3 bg-gradient-to-b from-amber-500/20 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-[#120b24] border-t border-amber-300/20" />

          {/* Side height ticks */}
          <div className="pointer-events-none absolute left-2 top-24 bottom-12 flex flex-col justify-between text-[10px] font-semibold text-amber-200/45 tabular-nums">
            <span>7</span>
            <span>5</span>
            <span>3</span>
            <span>1</span>
          </div>

          {/* Hanging Clay Handi Pot */}
          <div
            className={`pointer-events-none absolute left-1/2 -translate-x-1/2 top-0 z-10 flex flex-col items-center ${
              potCracked ? '' : 'animate-handi-swing'
            }`}
          >
            <HandiPotIcon className="w-24 h-24 sm:w-28 sm:h-28 drop-shadow-[0_4px_14px_rgba(245,158,11,0.4)]" cracked={potCracked} />
          </div>

          {/* Burst of marigold petals & curd confetti on Handi smash! */}
          {phase === 'WON' && (
            <div className="pointer-events-none absolute left-1/2 top-14 z-30">
              {Array.from({ length: 28 }).map((_, i) => {
                const angle = (i / 28) * Math.PI * 2;
                const dist = 60 + (i % 4) * 42;
                const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
                const isCurd = i % 3 === 0;
                return (
                  <span
                    key={i}
                    className={`absolute ${isCurd ? 'h-3 w-3 rounded-full' : 'h-2.5 w-4 rounded-sm'}`}
                    style={{
                      backgroundColor: color,
                      ['--tx' as string]: `${Math.cos(angle) * dist}px`,
                      ['--ty' as string]: `${Math.sin(angle) * dist + 40}px`,
                      ['--rot' as string]: `${i * 55}deg`,
                      animation: 'burstParticle 1100ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
                    }}
                  />
                );
              })}
            </div>
          )}

          {/* Callout text */}
          {callout && (
            <div className="pointer-events-none absolute left-1/2 top-[112px] z-20 -translate-x-1/2 text-sm font-semibold text-amber-200 drop-shadow">
              {callout}
            </div>
          )}

          {/* Stacked Govinda Tiers */}
          {tiers.map((tier, idx) => (
            <div
              key={tier.id}
              className="absolute rounded-md border flex items-center justify-center shadow-md"
              style={{
                left: `${tier.x}%`,
                width: `${tier.width}%`,
                bottom: `${idx * (TIER_HEIGHT + TIER_GAP) + 12}px`,
                height: `${TIER_HEIGHT}px`,
                backgroundColor: tier.color,
                borderColor: tier.perfect ? '#FCD34D' : tier.trim,
              }}
            >
              {renderGovindas(tier.width)}
              {/* Little Krishna climbs to the peak on victory! */}
              {phase === 'WON' && idx === tiers.length - 1 && (
                <div className="absolute -top-11 left-1/2 -translate-x-1/2 w-12 h-12 animate-pop-in">
                  <KrishnaIcon className="w-full h-full drop-shadow-[0_0_12px_rgba(252,211,77,0.7)]" />
                </div>
              )}
            </div>
          ))}

          {/* Currently Sliding Active Tier */}
          {phase === 'PLAYING' && tiers.length <= TARGET_TIERS && (
            <div
              className="absolute rounded-md border-2 border-amber-200 flex items-center justify-center shadow-lg"
              style={{
                left: `${moverX}%`,
                width: `${moverWidth}%`,
                bottom: `${activeBottomPx}px`,
                height: `${TIER_HEIGHT}px`,
                backgroundColor: activePalette.color,
                willChange: 'left',
              }}
            >
              {renderGovindas(moverWidth)}
            </div>
          )}

          {/* Falling Trimmed Slices */}
          {slices.map((slice) => (
            <div
              key={slice.id}
              className="pointer-events-none absolute rounded-md border border-amber-200/40"
              style={{
                left: `${slice.x}%`,
                width: `${slice.width}%`,
                bottom: `${slice.bottomPx}px`,
                height: `${TIER_HEIGHT}px`,
                backgroundColor: slice.color,
                ['--sx' as string]: `${slice.dir * 38}px`,
                ['--srot' as string]: `${slice.dir * 48}deg`,
                animation: 'sliceFall 650ms ease-in forwards',
              }}
            />
          ))}

          {/* Start Prompt Overlay */}
          {phase === 'IDLE' && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#100a26]/55 backdrop-blur-[2px] p-4 text-center"
            >
              <button
                type="button"
                onClick={startGame}
                className="rounded-lg bg-amber-500 px-8 py-3 text-base font-semibold text-[#1a1033] shadow-xl shadow-amber-500/25 transition-colors hover:bg-amber-400 min-h-[48px]"
              >
                Start Stacking
              </button>
              <p className="mt-3 text-xs text-cream-muted">
                Best score: <strong className="text-cream tabular-nums">{localBest}</strong>
              </p>
            </div>
          )}

          {/* Win / Game Over Overlay */}
          {(phase === 'WON' || phase === 'GAME_OVER') && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-0 z-20 flex items-center justify-center bg-[#100a26]/65 backdrop-blur-[2px] p-4"
            >
              <div className="animate-pop-in w-full max-w-[270px] rounded-xl border border-amber-300/35 bg-plum/95 p-6 text-center shadow-xl">
                <h2 className="font-display text-2xl font-semibold text-cream">
                  {phase === 'WON' ? 'Handi Smashed!' : 'Pyramid Toppled'}
                </h2>
                <p className="mt-1.5 text-sm text-cream-muted tabular-nums">
                  {phase === 'WON'
                    ? `7/7 tiers reached · ${score} pts`
                    : `Reached tier ${currentStackedCount}/${TARGET_TIERS} · ${score} pts`}
                </p>
                <p className="mt-1 text-xs text-amber-200/90 tabular-nums">
                  Best: {localBest} pts
                </p>
                <button
                  type="button"
                  onClick={startGame}
                  className="mt-5 w-full rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-[#1a1033] transition-colors hover:bg-amber-400 min-h-[44px]"
                >
                  Play Again
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Convenient mobile tap / Space action button below stage */}
        <div className="mt-4 w-full max-w-[440px] flex items-center justify-between gap-4">
          <div className="text-xs text-cream-muted tabular-nums">
            Best: <strong className="text-cream">{localBest}</strong> pts
          </div>
          {phase === 'PLAYING' && (
            <button
              type="button"
              onClick={lockTier}
              className="rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-[#1a1033] transition-colors hover:bg-amber-400 min-h-[42px]"
            >
              Lock Tier (Space)
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
