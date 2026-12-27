// Game 3: Dahi Handi — Vertical Timing Pyramid Stacker with screen shake, trim physics, & canvas confetti burst.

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
  x: number;
  width: number;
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

interface FlashSeam {
  id: number;
  x: number;
  width: number;
  bottomPx: number;
  isPerfect: boolean;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  life: number;
  maxLife: number;
  size: number;
  kind: 'petal' | 'curd' | 'shard' | 'spark';
  color: string;
}

const TARGET_TIERS = 7;
const BASE_WIDTH = 66;
const TIER_HEIGHT = 36;
const TIER_GAP = 4;
const PERFECT_SNAP_PX = 18;
const PERFECT_SNAP_RATIO = 0.1; // 10% of the current tier width
// Fair, responsive horizontal sweep speeds (% stage width per second) by tier 1..7
const TIER_SPEEDS = [0, 24, 29, 35, 43, 52, 62, 72] as const;

const TIER_PALETTE = [
  { color: '#C2410C', trim: '#FCD34D' },
  { color: '#0D9488', trim: '#99F6E4' },
  { color: '#EA580C', trim: '#FDE68A' },
  { color: '#4F46E5', trim: '#C7D2FE' },
  { color: '#D97706', trim: '#FEF3C7' },
  { color: '#BE185D', trim: '#FBCFE8' },
  { color: '#0F766E', trim: '#5EEAD4' },
  { color: '#F59E0B', trim: '#FFFBEB' },
];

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
  const [callout, setCallout] = useState<{ key: number; text: string; perfect: boolean } | null>(null);
  const [slices, setSlices] = useState<FallingSlice[]>([]);
  const [flashSeam, setFlashSeam] = useState<FlashSeam | null>(null);
  const [potCracked, setPotCracked] = useState(false);
  const [shakeState, setShakeState] = useState<{ key: number; heavy: boolean } | null>(null);

  const posRef = useRef(17);
  const dirRef = useRef(1);
  const widthRef = useRef(BASE_WIDTH);
  const phaseRef = useRef<Phase>('IDLE');
  const tiersRef = useRef<StackedTier[]>([makeBaseTier()]);
  const scoreRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const fxSeqRef = useRef(1);
  const calloutTimerRef = useRef<number | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<BurstParticle[]>([]);
  const particleRafRef = useRef<number | null>(null);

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

  // 60fps HTML5 Canvas for explosive confetti / marigold / curd / clay shard bursts
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = 440;
    const h = 460;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let last = performance.now();
    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, w, h);

      const list = particlesRef.current;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          list.splice(i, 1);
          continue;
        }
        p.vy += p.kind === 'spark' ? 140 * dt : 360 * dt;
        p.vx *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;

        const alpha = Math.max(0, 1 - Math.pow(p.life / p.maxLife, 1.5));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;

        if (p.kind === 'curd') {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.85, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'petal') {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 1.2, p.size * 0.58, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'shard') {
          ctx.beginPath();
          ctx.moveTo(-p.size, -p.size * 0.6);
          ctx.lineTo(p.size, -p.size * 0.2);
          ctx.lineTo(p.size * 0.3, p.size);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.shadowBlur = 8;
          ctx.shadowColor = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      particleRafRef.current = requestAnimationFrame(render);
    };

    particleRafRef.current = requestAnimationFrame(render);
    return () => {
      if (particleRafRef.current !== null) cancelAnimationFrame(particleRafRef.current);
    };
  }, []);

  const spawnSmashBurst = useCallback(() => {
    const cx = 220;
    const cy = 62;
    const marigoldColors = ['#F59E0B', '#EA580C', '#FCD34D', '#FB923C'];
    const clayColors = ['#C2410C', '#9A3412', '#EA580C'];

    for (let i = 0; i < 115; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 290;
      const roll = Math.random();
      let kind: BurstParticle['kind'];
      let color: string;
      let size: number;

      if (roll < 0.34) {
        kind = 'curd';
        color = Math.random() < 0.6 ? '#FFFBEB' : '#FEF3C7';
        size = 3.5 + Math.random() * 4.5;
      } else if (roll < 0.68) {
        kind = 'petal';
        color = marigoldColors[i % marigoldColors.length];
        size = 4.5 + Math.random() * 3.5;
      } else if (roll < 0.84) {
        kind = 'shard';
        color = clayColors[i % clayColors.length];
        size = 5 + Math.random() * 4;
      } else {
        kind = 'spark';
        color = Math.random() < 0.5 ? '#FCD34D' : '#5EEAD4';
        size = 2 + Math.random() * 2.5;
      }

      particlesRef.current.push({
        x: cx + (Math.random() - 0.5) * 18,
        y: cy + (Math.random() - 0.5) * 14,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 95,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 11,
        life: 0,
        maxLife: 1.05 + Math.random() * 0.95,
        size,
        kind,
        color,
      });
    }
  }, []);

  const spawnPerfectSparks = useCallback((xPct: number, wPct: number, bottomPx: number) => {
    const cx = ((xPct + wPct / 2) / 100) * 440;
    const cy = 460 - bottomPx - TIER_HEIGHT / 2;
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 140;
      particlesRef.current.push({
        x: cx + (Math.random() - 0.5) * (wPct * 2.6),
        y: cy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 45,
        rot: 0,
        vrot: 0,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.3,
        size: 2.2 + Math.random() * 2,
        kind: 'spark',
        color: i % 2 === 0 ? '#FEF3C7' : '#FCD34D',
      });
    }
  }, []);

  const triggerShake = useCallback((heavy = false) => {
    const key = fxSeqRef.current++;
    setShakeState({ key, heavy });
  }, []);

  const flashCallout = useCallback((text: string, perfect = false) => {
    const key = fxSeqRef.current++;
    setCallout({ key, text, perfect });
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

      const currentLevel = tiersRef.current.length;
      const speed = TIER_SPEEDS[Math.min(currentLevel, TIER_SPEEDS.length - 1)] ?? 60;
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
    particlesRef.current = [];

    setTiers([base]);
    setMoverX(0);
    setMoverWidth(BASE_WIDTH);
    setScore(0);
    setSlices([]);
    setFlashSeam(null);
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
    const bottomPx = nextId * (TIER_HEIGHT + TIER_GAP) + 12;

    const leftOverlap = Math.max(currX, prev.x);
    const rightOverlap = Math.min(currX + currW, prev.x + prev.width);
    const overlapW = rightOverlap - leftOverlap;

    if (overlapW <= 1.2) {
      stopLoop();
      playCaughtSound();
      triggerShake(true);
      const fallId = fxSeqRef.current++;
      setSlices((s) => [
        ...s,
        {
          id: fallId,
          x: currX,
          width: currW,
          bottomPx,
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
    const stagePx = stageRef.current?.clientWidth || 420;
    const pxTolerancePct = (PERFECT_SNAP_PX / stagePx) * 100;
    const snapTolerancePct = Math.max(pxTolerancePct, prev.width * PERFECT_SNAP_RATIO);
    const isPerfect = Math.abs(diff) <= snapTolerancePct;
    const placedX = isPerfect ? prev.x : leftOverlap;
    const placedW = isPerfect ? prev.width : overlapW;

    if (!isPerfect && placedW < currW - 0.5) {
      const fallId = fxSeqRef.current++;
      const trimLeft = diff < 0;
      const sliceX = trimLeft ? currX : prev.x + prev.width;
      const sliceW = trimLeft ? prev.x - currX : currX + currW - (prev.x + prev.width);
      setSlices((s) => [
        ...s.slice(-6),
        {
          id: fallId,
          x: sliceX,
          width: Math.max(2, sliceW),
          bottomPx,
          color: palette.color,
          dir: trimLeft ? -1 : 1,
        },
      ]);
    }

    const seamId = fxSeqRef.current++;
    setFlashSeam({ id: seamId, x: placedX, width: placedW, bottomPx, isPerfect });
    window.setTimeout(() => {
      setFlashSeam((curr) => (curr && curr.id === seamId ? null : curr));
    }, 340);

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

    if (nextId >= TARGET_TIERS) {
      stopLoop();
      const victoryBonus = 300;
      const finalScore = nextScore + victoryBonus;
      scoreRef.current = finalScore;
      setScore(finalScore);
      setPotCracked(true);
      if (finalScore > localBest) setLocalBest(finalScore);
      triggerShake(true);
      spawnSmashBurst();
      playHandiSmash();
      flashCallout('Handi Broken! +300', true);
      onRecordResult(earned + victoryBonus, TARGET_TIERS, finalScore);
      setPhase('WON');
      return;
    }

    triggerShake(false);
    if (isPerfect) {
      spawnPerfectSparks(placedX, placedW, bottomPx);
    }
    playStackPlace(nextId, isPerfect);
    flashCallout(isPerfect ? 'Perfect! +50' : `Tier ${nextId}`, isPerfect);
    onRecordResult(earned, nextId, nextScore);

    const nextDir = nextId % 2 === 0 ? 1 : -1;
    dirRef.current = nextDir;
    posRef.current = nextDir === 1 ? 0 : Math.max(0, 100 - placedW);
    setMoverX(posRef.current);
  }, [flashCallout, localBest, onRecordResult, spawnPerfectSparks, spawnSmashBurst, stopLoop, triggerShake]);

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

  const currentStackedCount = tiers.length - 1;
  const activeBottomPx = tiers.length * (TIER_HEIGHT + TIER_GAP) + 12;
  const activePalette = TIER_PALETTE[tiers.length % TIER_PALETTE.length];

  const renderGovindas = (widthPct: number) => {
    const count = Math.max(1, Math.min(7, Math.round(widthPct / 11)));
    return (
      <div className="flex items-center justify-around w-full h-full px-1.5">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="flex flex-col items-center justify-center">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-200 border border-amber-950/45 shadow-sm" />
            <span className="mt-0.5 h-2 w-3 rounded-t-sm bg-cream/85" />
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
        {/* Interactive Courtyard Tower Stage with subtle tier-lock screen shake */}
        <div
          ref={stageRef}
          key={shakeState ? `shk-${shakeState.key}` : 'shk-idle'}
          role="button"
          tabIndex={0}
          aria-label={phase === 'PLAYING' ? 'Tap to lock current tier' : 'Dahi Handi stage'}
          onClick={() => {
            if (phase === 'PLAYING') {
              lockTier();
            }
          }}
          className={`surface-panel relative w-full max-w-[440px] h-[440px] sm:h-[460px] rounded-2xl border border-amber-300/30 overflow-hidden select-none cursor-pointer ${
            shakeState
              ? shakeState.heavy
                ? 'animate-smash-shake'
                : 'animate-tier-shake'
              : ''
          }`}
        >
          {/* Warm courtyard spotlight beam behind the Handi */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-56"
            style={{
              background:
                'radial-gradient(ellipse 52% 72% at 50% 0%, rgba(252,211,77,0.22) 0%, rgba(234,88,12,0.08) 52%, transparent 78%)',
            }}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-[#100920] border-t border-amber-300/25" />

          {/* Side height ticks */}
          <div className="pointer-events-none absolute left-2.5 top-24 bottom-12 flex flex-col justify-between text-[10px] font-semibold text-amber-200/50 tabular-nums">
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
            <HandiPotIcon
              className="w-24 h-24 sm:w-28 sm:h-28 drop-shadow-[0_6px_18px_rgba(245,158,11,0.5)]"
              cracked={potCracked}
            />
          </div>

          {/* Callout float text */}
          {callout && (
            <div
              key={callout.key}
              className={`pointer-events-none absolute left-1/2 top-[116px] z-20 font-display text-base font-bold tracking-wide drop-shadow animate-callout whitespace-nowrap ${
                callout.perfect ? 'text-amber-200' : 'text-cream'
              }`}
            >
              {callout.text}
            </div>
          )}

          {/* Stacked Govinda Tiers */}
          {tiers.map((tier, idx) => (
            <div
              key={tier.id}
              className="absolute rounded-md border flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.35)]"
              style={{
                left: `${tier.x}%`,
                width: `${tier.width}%`,
                bottom: `${idx * (TIER_HEIGHT + TIER_GAP) + 12}px`,
                height: `${TIER_HEIGHT}px`,
                background: `linear-gradient(180deg, ${tier.color} 0%, rgba(16,10,32,0.45) 140%)`,
                borderColor: tier.perfect ? '#FCD34D' : tier.trim,
              }}
            >
              {renderGovindas(tier.width)}
              {phase === 'WON' && idx === tiers.length - 1 && (
                <div className="absolute -top-11 left-1/2 -translate-x-1/2 w-12 h-12 animate-pop-in">
                  <KrishnaIcon className="w-full h-full drop-shadow-[0_0_16px_rgba(252,211,77,0.85)]" />
                </div>
              )}
            </div>
          ))}

          {/* Impact flash seam on lock */}
          {flashSeam && (
            <div
              key={flashSeam.id}
              className="pointer-events-none absolute z-20 h-2 rounded-full"
              style={{
                left: `${flashSeam.x}%`,
                width: `${flashSeam.width}%`,
                bottom: `${flashSeam.bottomPx + TIER_HEIGHT - 4}px`,
                backgroundColor: flashSeam.isPerfect ? '#FEF3C7' : '#FCD34D',
                boxShadow: flashSeam.isPerfect
                  ? '0 0 22px rgba(252,211,77,0.95)'
                  : '0 0 12px rgba(252,211,77,0.75)',
                animation: 'flashBeam 320ms ease-out forwards',
              }}
            />
          )}

          {/* Currently Sliding Active Tier */}
          {phase === 'PLAYING' && tiers.length <= TARGET_TIERS && (
            <div
              className="absolute rounded-md border-2 border-amber-200 flex items-center justify-center shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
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

          {/* Crisp Falling Trimmed Slices */}
          {slices.map((slice) => (
            <div
              key={slice.id}
              className="pointer-events-none absolute rounded-md border border-amber-200/50 shadow-lg"
              style={{
                left: `${slice.x}%`,
                width: `${slice.width}%`,
                bottom: `${slice.bottomPx}px`,
                height: `${TIER_HEIGHT}px`,
                backgroundColor: slice.color,
                ['--sx' as string]: `${slice.dir * 52}px`,
                ['--srot' as string]: `${slice.dir * 72}deg`,
                animation: 'sliceFall 720ms cubic-bezier(0.32, 0.08, 0.68, 0.96) forwards',
              }}
            />
          ))}

          {/* Explosive 60fps HTML5 Canvas Particle Burst Layer */}
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 z-25 w-full h-full"
            aria-hidden="true"
          />

          {/* Start Prompt Overlay */}
          {phase === 'IDLE' && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0c071e]/55 backdrop-blur-[2px] p-4 text-center"
            >
              <button
                type="button"
                onClick={startGame}
                className="arcade-btn arcade-btn-gold gold-shimmer rounded-lg px-8 py-3 text-base font-semibold min-h-[48px]"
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
              className="absolute inset-0 z-30 flex items-center justify-center bg-[#0c071e]/60 backdrop-blur-[2px] p-4"
            >
              <div className="animate-pop-in surface-panel w-full max-w-[275px] rounded-xl border border-amber-300/40 p-6 text-center">
                <h2 className="font-display text-2xl font-bold text-cream">
                  {phase === 'WON' ? 'Handi Smashed!' : 'Pyramid Toppled'}
                </h2>
                <p className="mt-1.5 text-sm text-cream-muted tabular-nums">
                  {phase === 'WON'
                    ? `7/7 tiers reached · ${score} pts`
                    : `Reached tier ${currentStackedCount}/${TARGET_TIERS} · ${score} pts`}
                </p>
                <p className="mt-1 text-xs text-amber-200/95 tabular-nums">
                  Best: {localBest} pts
                </p>
                <button
                  type="button"
                  onClick={startGame}
                  className="arcade-btn arcade-btn-gold gold-shimmer mt-5 w-full rounded-lg px-4 py-2.5 text-sm font-semibold min-h-[44px]"
                >
                  Play Again
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Action row below stage */}
        <div className="mt-4 w-full max-w-[440px] flex items-center justify-between gap-4">
          <div className="text-xs text-cream-muted tabular-nums">
            Best: <strong className="text-cream">{localBest}</strong> pts
          </div>
          {phase === 'PLAYING' && (
            <button
              type="button"
              onClick={lockTier}
              className="arcade-btn arcade-btn-gold gold-shimmer rounded-lg px-5 py-2.5 text-sm font-semibold min-h-[42px]"
            >
              Lock Tier (Space)
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
