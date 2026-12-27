// Game 2: Bansuri Echo — Musical Memory Raas Mandala with concentric ripples & glowing ember trails.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GameHeader } from '../components/GameHeader';
import { BansuriIcon } from '../components/FestiveArtwork';
import {
  playButtonTap,
  playCaughtSound,
  playFluteNote,
  playVictoryCelebration,
} from '../utils/sound';

type Phase = 'IDLE' | 'PLAYING_SEQ' | 'USER_TURN' | 'ROUND_WIN' | 'GAME_OVER';

interface PetalMeta {
  index: number;
  label: string;
  keyHint: string;
  base: string;
  glow: string;
  stroke: string;
  angle: number;
}

interface RippleEvent {
  id: number;
  xPct: number;
  yPct: number;
  color: string;
}

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const PETALS: PetalMeta[] = [
  { index: 0, label: 'Sa', keyHint: '1', base: '#D97706', glow: '#FCD34D', stroke: '#FEF3C7', angle: 0 },
  { index: 1, label: 'Re', keyHint: '2', base: '#0D9488', glow: '#5EEAD4', stroke: '#CCFBF1', angle: 72 },
  { index: 2, label: 'Ga', keyHint: '3', base: '#EA580C', glow: '#FDBA74', stroke: '#FFEDD5', angle: 144 },
  { index: 3, label: 'Pa', keyHint: '4', base: '#BE185D', glow: '#F9A8D4', stroke: '#FCE7F3', angle: 216 },
  { index: 4, label: 'Dha', keyHint: '5', base: '#4F46E5', glow: '#A5B4FC', stroke: '#E0E7FF', angle: 288 },
];

function getPetalCenter(petalIdx: number): { svgX: number; svgY: number; xPct: number; yPct: number } {
  const angle = PETALS[petalIdx].angle;
  const rad = ((angle - 90) * Math.PI) / 180;
  const svgX = 210 + Math.cos(rad) * 114;
  const svgY = 210 + Math.sin(rad) * 114;
  return {
    svgX,
    svgY,
    xPct: (svgX / 420) * 100,
    yPct: (svgY / 420) * 100,
  };
}

interface BansuriEchoProps {
  bestStreak: number;
  muted: boolean;
  onToggleMute: () => void;
  onBack: () => void;
  onRecordRound: (deltaScore: number, streak: number) => void;
}

export function BansuriEcho({
  bestStreak,
  muted,
  onToggleMute,
  onBack,
  onRecordRound,
}: BansuriEchoProps) {
  const [phase, setPhase] = useState<Phase>('IDLE');
  const [sequence, setSequence] = useState<number[]>([]);
  const [userStep, setUserStep] = useState(0);
  const [activePetal, setActivePetal] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const [localBest, setLocalBest] = useState(bestStreak);
  const [runScore, setRunScore] = useState(0);
  const [sparkleKey, setSparkleKey] = useState(0);
  const [ripples, setRipples] = useState<RippleEvent[]>([]);

  const timersRef = useRef<number[]>([]);
  const rippleSeqRef = useRef(1);
  const prevPetalRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const embersRef = useRef<EmberParticle[]>([]);
  const trailsRef = useRef<
    Array<{
      x0: number;
      y0: number;
      cx: number;
      cy: number;
      x1: number;
      y1: number;
      t: number;
      color: string;
    }>
  >([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    setLocalBest(bestStreak);
  }, [bestStreak]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  // 60fps HTML5 Canvas for glowing ember trails between notes & celebration embers
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = 420;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      ctx.clearRect(0, 0, size, size);

      // Update & draw glowing curved ember trails
      const trails = trailsRef.current;
      for (let i = trails.length - 1; i >= 0; i--) {
        const tr = trails[i];
        tr.t += dt * 1.9;
        if (tr.t >= 1.25) {
          trails.splice(i, 1);
          continue;
        }

        const headT = Math.min(1, tr.t);
        const tailT = Math.max(0, tr.t - 0.55);
        const steps = 16;

        ctx.save();
        ctx.beginPath();
        for (let s = 0; s <= steps; s++) {
          const u = tailT + ((headT - tailT) * s) / steps;
          const inv = 1 - u;
          const px = inv * inv * tr.x0 + 2 * inv * u * tr.cx + u * u * tr.x1;
          const py = inv * inv * tr.y0 + 2 * inv * u * tr.cy + u * u * tr.y1;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        const fade = Math.max(0, 1 - Math.max(0, tr.t - 0.7) / 0.55);
        ctx.strokeStyle = tr.color;
        ctx.globalAlpha = 0.75 * fade;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.shadowBlur = 14;
        ctx.shadowColor = tr.color;
        ctx.stroke();

        // Bright comet head
        if (tr.t < 1.05) {
          const inv = 1 - headT;
          const hx = inv * inv * tr.x0 + 2 * inv * headT * tr.cx + headT * headT * tr.x1;
          const hy = inv * inv * tr.y0 + 2 * inv * headT * tr.cy + headT * headT * tr.y1;
          ctx.beginPath();
          ctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFBEB';
          ctx.globalAlpha = 0.95;
          ctx.fill();

          // Shed tiny ember sparks along the arc
          if (Math.random() < 0.65) {
            embersRef.current.push({
              x: hx,
              y: hy,
              vx: (Math.random() - 0.5) * 32,
              vy: (Math.random() - 0.5) * 32 - 12,
              life: 0,
              maxLife: 0.45 + Math.random() * 0.25,
              size: 1.8 + Math.random() * 2.2,
              color: Math.random() < 0.5 ? '#FEF3C7' : tr.color,
            });
          }
        }
        ctx.restore();
      }

      // Update & draw ember sparks
      const embers = embersRef.current;
      for (let i = embers.length - 1; i >= 0; i--) {
        const em = embers[i];
        em.life += dt;
        if (em.life >= em.maxLife) {
          embers.splice(i, 1);
          continue;
        }
        em.x += em.vx * dt;
        em.y += em.vy * dt;
        em.vx *= 0.96;
        em.vy *= 0.96;
        const alpha = 1 - em.life / em.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = em.color;
        ctx.shadowBlur = 8;
        ctx.shadowColor = em.color;
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.size * alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      clearTimers();
    };
  }, [clearTimers]);

  const schedule = useCallback((fn: () => void, delayMs: number) => {
    const id = window.setTimeout(fn, delayMs);
    timersRef.current.push(id);
  }, []);

  const triggerNoteVfx = useCallback(
    (petalIdx: number) => {
      const center = getPetalCenter(petalIdx);
      const color = PETALS[petalIdx].glow;

      // Expanding concentric ripple rings
      const id = rippleSeqRef.current++;
      setRipples((prev) => [...prev.slice(-6), { id, xPct: center.xPct, yPct: center.yPct, color }]);
      schedule(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 860);

      // Curved glowing ember trail from previous note to this note
      if (prevPetalRef.current !== null && prevPetalRef.current !== petalIdx) {
        const from = getPetalCenter(prevPetalRef.current);
        const mx = (from.svgX + center.svgX) / 2;
        const my = (from.svgY + center.svgY) / 2;
        // Gently bow toward center mandala
        const cx = mx + (210 - mx) * 0.45;
        const cy = my + (210 - my) * 0.45;
        trailsRef.current.push({
          x0: from.svgX,
          y0: from.svgY,
          cx,
          cy,
          x1: center.svgX,
          y1: center.svgY,
          t: 0,
          color,
        });
      }

      // Small petal glow spark burst
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.random() * 0.4;
        const sp = 35 + Math.random() * 55;
        embersRef.current.push({
          x: center.svgX,
          y: center.svgY,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.25,
          size: 2.2 + Math.random() * 2,
          color: i % 2 === 0 ? '#FFFBEB' : color,
        });
      }

      prevPetalRef.current = petalIdx;
    },
    [schedule]
  );

  const spawnVictoryEmbers = useCallback(() => {
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 + Math.random() * 0.2;
      const sp = 75 + Math.random() * 125;
      embersRef.current.push({
        x: 210,
        y: 210,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.4,
        size: 2.6 + Math.random() * 2.8,
        color: i % 3 === 0 ? '#FFFBEB' : i % 3 === 1 ? '#FCD34D' : '#5EEAD4',
      });
    }
  }, []);

  const playSequence = useCallback(
    (seq: number[]) => {
      clearTimers();
      prevPetalRef.current = null;
      setPhase('PLAYING_SEQ');
      setUserStep(0);
      setActivePetal(null);

      const stepMs = Math.max(410, 660 - seq.length * 22);
      const noteOnMs = Math.max(270, stepMs - 160);

      seq.forEach((petalIdx, i) => {
        const startDelay = 450 + i * stepMs;
        schedule(() => {
          setActivePetal(petalIdx);
          triggerNoteVfx(petalIdx);
          playFluteNote(petalIdx, noteOnMs / 1000 + 0.14);
        }, startDelay);
        schedule(() => {
          setActivePetal((curr) => (curr === petalIdx ? null : curr));
        }, startDelay + noteOnMs);
      });

      const finishDelay = 450 + seq.length * stepMs + 140;
      schedule(() => {
        setActivePetal(null);
        prevPetalRef.current = null;
        setPhase('USER_TURN');
      }, finishDelay);
    },
    [clearTimers, schedule, triggerNoteVfx]
  );

  const startGame = useCallback(() => {
    clearTimers();
    playButtonTap();
    setStreak(0);
    setRunScore(0);
    setUserStep(0);
    prevPetalRef.current = null;
    const firstNote = Math.floor(Math.random() * 5);
    const seq = [firstNote];
    setSequence(seq);
    playSequence(seq);
  }, [clearTimers, playSequence]);

  const handlePetalPress = useCallback(
    (petalIdx: number) => {
      if (phase === 'IDLE') {
        setActivePetal(petalIdx);
        triggerNoteVfx(petalIdx);
        playFluteNote(petalIdx, 0.45);
        schedule(() => setActivePetal((curr) => (curr === petalIdx ? null : curr)), 240);
        return;
      }

      if (phase !== 'USER_TURN') return;

      setActivePetal(petalIdx);
      triggerNoteVfx(petalIdx);
      playFluteNote(petalIdx, 0.42);
      schedule(() => setActivePetal((curr) => (curr === petalIdx ? null : curr)), 220);

      if (petalIdx !== sequence[userStep]) {
        clearTimers();
        playCaughtSound();
        setPhase('GAME_OVER');
        return;
      }

      const nextStep = userStep + 1;
      if (nextStep < sequence.length) {
        setUserStep(nextStep);
        return;
      }

      const newStreak = sequence.length;
      const earned = 40 + newStreak * 20;
      setStreak(newStreak);
      setRunScore((s) => s + earned);
      if (newStreak > localBest) {
        setLocalBest(newStreak);
      }
      setSparkleKey((k) => k + 1);
      spawnVictoryEmbers();
      setPhase('ROUND_WIN');
      onRecordRound(earned, newStreak);

      schedule(() => {
        playVictoryCelebration();
      }, 120);

      schedule(() => {
        const nextNote = Math.floor(Math.random() * 5);
        const nextSeq = [...sequence, nextNote];
        setSequence(nextSeq);
        playSequence(nextSeq);
      }, 1100);
    },
    [
      clearTimers,
      localBest,
      onRecordRound,
      phase,
      playSequence,
      schedule,
      sequence,
      spawnVictoryEmbers,
      triggerNoteVfx,
      userStep,
    ]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '5') {
        e.preventDefault();
        handlePetalPress(Number(e.key) - 1);
      } else if ((e.key === 'Enter' || e.key === ' ') && (phase === 'IDLE' || phase === 'GAME_OVER')) {
        e.preventDefault();
        startGame();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePetalPress, phase, startGame]);

  const statusText =
    phase === 'IDLE'
      ? 'Tap petals to test notes, then press Start Game.'
      : phase === 'PLAYING_SEQ'
      ? 'Listen closely to the Bansuri melody...'
      : phase === 'USER_TURN'
      ? `Your turn · Note ${userStep + 1} of ${sequence.length}`
      : phase === 'ROUND_WIN'
      ? `Beautiful harmony! Streak ${streak}`
      : `Melody broken at round ${sequence.length}.`;

  return (
    <div className="relative z-10 min-h-screen flex flex-col">
      <GameHeader
        title="Bansuri Echo"
        hint="Repeat the glowing lotus sequence by tapping petals or pressing keys 1–5."
        statLabel="Best"
        statValue={localBest}
        secondaryLabel="Streak"
        secondaryValue={streak}
        muted={muted}
        onToggleMute={onToggleMute}
        onBack={() => {
          clearTimers();
          onBack();
        }}
      />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 pb-10 flex flex-col items-center justify-center">
        {/* Progress note dots */}
        <div className="mb-3 flex items-center justify-center gap-2 min-h-[20px]">
          {sequence.length > 0 &&
            sequence.map((_, idx) => {
              const filled = phase === 'ROUND_WIN' || (phase === 'USER_TURN' && idx < userStep);
              return (
                <span
                  key={idx}
                  className={`h-2.5 w-2.5 rounded-full transition-all duration-200 ${
                    filled
                      ? 'bg-amber-300 scale-125 shadow-[0_0_10px_rgba(252,211,77,0.95)]'
                      : 'bg-cream/25'
                  }`}
                />
              );
            })}
        </div>

        {/* Circular Raas Mandala */}
        <div className="relative w-full max-w-[420px] aspect-square flex items-center justify-center select-none">
          {/* Ambient radial glow beneath mandala */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[6%] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(13,148,136,0.22) 0%, rgba(245,158,11,0.12) 48%, transparent 74%)',
            }}
          />

          {/* Concentric Expanding Ripple Rings when each petal plays */}
          <div className="pointer-events-none absolute inset-0 z-10 overflow-visible" aria-hidden="true">
            {ripples.map((r) => (
              <div
                key={r.id}
                className="absolute"
                style={{
                  left: `${r.xPct}%`,
                  top: `${r.yPct}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                <span
                  className="block h-24 w-24 rounded-full border-2"
                  style={{
                    borderColor: r.color,
                    boxShadow: `0 0 18px ${r.color}88`,
                    animation: 'rippleExpand 740ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
                  }}
                />
                <span
                  className="absolute inset-0 block h-24 w-24 rounded-full border"
                  style={{
                    borderColor: '#FFFBEB',
                    animation: 'rippleExpand 780ms cubic-bezier(0.16, 1, 0.3, 1) 120ms forwards',
                  }}
                />
              </div>
            ))}
          </div>

          {/* Outer glowing sparkle ring on round win */}
          {sparkleKey > 0 && phase === 'ROUND_WIN' && (
            <div key={sparkleKey} className="pointer-events-none absolute inset-0 flex items-center justify-center z-10">
              <div
                className="h-[74%] w-[74%] rounded-full border-2 border-amber-300 shadow-[0_0_24px_rgba(252,211,77,0.7)]"
                style={{ animation: 'sparkleRing 850ms ease-out forwards' }}
              />
            </div>
          )}

          {/* Mandala SVG */}
          <svg viewBox="0 0 420 420" className="relative z-[5] w-full h-full drop-shadow-[0_18px_36px_rgba(0,0,0,0.5)]">
            <defs>
              {PETALS.map((p) => (
                <radialGradient key={p.index} id={`petalGrad-${p.index}`} cx="50%" cy="32%" r="72%">
                  <stop offset="0%" stopColor={p.glow} stopOpacity="1" />
                  <stop offset="58%" stopColor={p.base} stopOpacity="0.96" />
                  <stop offset="100%" stopColor="#1A103D" stopOpacity="0.96" />
                </radialGradient>
              ))}
              <filter id="petalGlowFilter" x="-35%" y="-35%" width="170%" height="170%">
                <feGaussianBlur stdDeviation="10" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Sacred concentric rings */}
            <circle cx="210" cy="210" r="198" fill="none" stroke="#FCD34D" strokeOpacity="0.2" strokeWidth="1.5" strokeDasharray="4 9" />
            <circle cx="210" cy="210" r="184" fill="#150d31" fillOpacity="0.72" stroke="#2DD4BF" strokeOpacity="0.28" strokeWidth="1.5" />
            <circle cx="210" cy="210" r="170" fill="none" stroke="#F59E0B" strokeOpacity="0.16" strokeWidth="1" />

            {/* 5 Interactive Lotus Petals */}
            {PETALS.map((p) => {
              const isLit = activePetal === p.index;
              const isDisabled = phase === 'PLAYING_SEQ' || phase === 'ROUND_WIN';
              const rad = ((p.angle - 90) * Math.PI) / 180;
              const lx = 210 + Math.cos(rad) * 116;
              const ly = 210 + Math.sin(rad) * 116;

              return (
                <g
                  key={p.index}
                  role="button"
                  tabIndex={0}
                  aria-label={`Lotus petal ${p.keyHint}, note ${p.label}`}
                  onClick={() => handlePetalPress(p.index)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handlePetalPress(p.index);
                    }
                  }}
                  style={{
                    cursor: isDisabled ? 'default' : 'pointer',
                    transformOrigin: '210px 210px',
                    transform: isLit ? 'scale(1.06)' : 'scale(1)',
                    transition: 'transform 140ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                  filter={isLit ? 'url(#petalGlowFilter)' : undefined}
                >
                  <g transform={`rotate(${p.angle} 210 210)`}>
                    <path
                      d="M210 34C254 78 264 132 210 164C156 132 166 78 210 34Z"
                      fill={isLit ? p.glow : `url(#petalGrad-${p.index})`}
                      fillOpacity={isLit ? 1 : 0.88}
                      stroke={isLit ? '#FFFFFF' : p.stroke}
                      strokeOpacity={isLit ? 1 : 0.52}
                      strokeWidth={isLit ? 3.5 : 1.8}
                    />
                    <path
                      d="M210 56V148"
                      stroke={isLit ? '#FFFFFF' : p.glow}
                      strokeOpacity={isLit ? 0.72 : 0.28}
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </g>
                  <text
                    x={lx}
                    y={ly - 5}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={isLit ? '#1a1033' : '#FFF8E7'}
                    fontSize="20"
                    fontWeight="700"
                    style={{ fontFamily: 'var(--font-display)', pointerEvents: 'none' }}
                  >
                    {p.label}
                  </text>
                  <text
                    x={lx}
                    y={ly + 16}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={isLit ? '#1a1033' : '#FDE68A'}
                    fillOpacity={isLit ? 0.88 : 0.85}
                    fontSize="12"
                    fontWeight="600"
                    style={{ pointerEvents: 'none' }}
                  >
                    {p.keyHint}
                  </text>
                </g>
              );
            })}

            {/* Central golden mandala medallion */}
            <circle
              cx="210"
              cy="210"
              r="60"
              fill="#1b113d"
              stroke={phase === 'ROUND_WIN' ? '#FCD34D' : phase === 'USER_TURN' ? '#2DD4BF' : '#F59E0B'}
              strokeWidth="3.2"
            />
            <circle
              cx="210"
              cy="210"
              r="52"
              fill="none"
              stroke="#FEF3C7"
              strokeOpacity="0.16"
              strokeWidth="1"
            />
            <foreignObject x="180" y="168" width="60" height="44" style={{ pointerEvents: 'none' }}>
              <div className="w-full h-full flex items-center justify-center">
                <BansuriIcon className="w-11 h-11 drop-shadow-[0_0_8px_rgba(252,211,77,0.45)]" />
              </div>
            </foreignObject>
            <text
              x="210"
              y="229"
              textAnchor="middle"
              fill="#FFF8E7"
              fontSize="13"
              fontWeight="600"
              style={{ pointerEvents: 'none' }}
            >
              {phase === 'PLAYING_SEQ'
                ? 'Listen'
                : phase === 'USER_TURN'
                ? 'Your Turn'
                : phase === 'ROUND_WIN'
                ? 'Harmony!'
                : phase === 'GAME_OVER'
                ? 'Ended'
                : 'Ready'}
            </text>
          </svg>

          {/* 60fps HTML5 Canvas Overlay for Glowing Ember Trails between Notes */}
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 z-20 w-full h-full"
            aria-hidden="true"
          />

          {/* Game Over overlay */}
          {phase === 'GAME_OVER' && (
            <div className="absolute inset-0 z-30 flex items-center justify-center rounded-full bg-[#0d0720]/82 backdrop-blur-sm p-6">
              <div className="animate-pop-in surface-panel w-full max-w-[265px] rounded-xl border border-amber-300/40 p-6 text-center">
                <h2 className="font-display text-2xl font-bold text-cream">Note Missed</h2>
                <p className="mt-1.5 text-sm text-cream-muted tabular-nums">
                  Streak: <strong className="text-cream">{streak}</strong> · Earned{' '}
                  <strong className="text-amber-300">+{runScore}</strong> pts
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

        <p className="mt-3 text-sm text-cream-muted text-center min-h-[22px]">{statusText}</p>

        <div className="mt-4 flex items-center gap-3">
          {phase === 'IDLE' && (
            <button
              type="button"
              onClick={startGame}
              className="arcade-btn arcade-btn-gold gold-shimmer rounded-lg px-8 py-3 text-sm font-semibold min-h-[46px]"
            >
              Start Game
            </button>
          )}
          {phase !== 'IDLE' && phase !== 'GAME_OVER' && (
            <div className="text-xs text-cream-muted tabular-nums">
              Run Score: <strong className="text-amber-300">{runScore}</strong>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
