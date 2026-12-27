// Game 2: Bansuri Echo — Musical Memory Raas Mandala with 5 Pentatonic Lotus Petals.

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

const PETALS: PetalMeta[] = [
  { index: 0, label: 'Sa', keyHint: '1', base: '#D97706', glow: '#FCD34D', stroke: '#FEF3C7', angle: 0 },
  { index: 1, label: 'Re', keyHint: '2', base: '#0D9488', glow: '#5EEAD4', stroke: '#CCFBF1', angle: 72 },
  { index: 2, label: 'Ga', keyHint: '3', base: '#EA580C', glow: '#FDBA74', stroke: '#FFEDD5', angle: 144 },
  { index: 3, label: 'Pa', keyHint: '4', base: '#BE185D', glow: '#F9A8D4', stroke: '#FCE7F3', angle: 216 },
  { index: 4, label: 'Dha', keyHint: '5', base: '#4F46E5', glow: '#A5B4FC', stroke: '#E0E7FF', angle: 288 },
];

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

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    setLocalBest(bestStreak);
  }, [bestStreak]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const schedule = useCallback((fn: () => void, delayMs: number) => {
    const id = window.setTimeout(fn, delayMs);
    timersRef.current.push(id);
  }, []);

  const playSequence = useCallback(
    (seq: number[]) => {
      clearTimers();
      setPhase('PLAYING_SEQ');
      setUserStep(0);
      setActivePetal(null);

      // Gentle tempo ramp as sequence grows
      const stepMs = Math.max(410, 660 - seq.length * 22);
      const noteOnMs = Math.max(270, stepMs - 160);

      seq.forEach((petalIdx, i) => {
        const startDelay = 450 + i * stepMs;
        schedule(() => {
          setActivePetal(petalIdx);
          playFluteNote(petalIdx, noteOnMs / 1000 + 0.14);
        }, startDelay);
        schedule(() => {
          setActivePetal((curr) => (curr === petalIdx ? null : curr));
        }, startDelay + noteOnMs);
      });

      const finishDelay = 450 + seq.length * stepMs + 120;
      schedule(() => {
        setActivePetal(null);
        setPhase('USER_TURN');
      }, finishDelay);
    },
    [clearTimers, schedule]
  );

  const startGame = useCallback(() => {
    clearTimers();
    playButtonTap();
    setStreak(0);
    setRunScore(0);
    setUserStep(0);
    const firstNote = Math.floor(Math.random() * 5);
    const seq = [firstNote];
    setSequence(seq);
    playSequence(seq);
  }, [clearTimers, playSequence]);

  const handlePetalPress = useCallback(
    (petalIdx: number) => {
      // Allow playful auditioning while on IDLE screen
      if (phase === 'IDLE') {
        setActivePetal(petalIdx);
        playFluteNote(petalIdx, 0.45);
        schedule(() => setActivePetal((curr) => (curr === petalIdx ? null : curr)), 240);
        return;
      }

      if (phase !== 'USER_TURN') return;

      setActivePetal(petalIdx);
      playFluteNote(petalIdx, 0.42);
      schedule(() => setActivePetal((curr) => (curr === petalIdx ? null : curr)), 220);

      if (petalIdx !== sequence[userStep]) {
        // Incorrect note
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

      // Completed entire round!
      const newStreak = sequence.length;
      const earned = 40 + newStreak * 20;
      setStreak(newStreak);
      setRunScore((s) => s + earned);
      if (newStreak > localBest) {
        setLocalBest(newStreak);
      }
      setSparkleKey((k) => k + 1);
      setPhase('ROUND_WIN');
      onRecordRound(earned, newStreak);

      schedule(() => {
        playVictoryCelebration();
      }, 120);

      // Advance automatically to next longer sequence
      schedule(() => {
        const nextNote = Math.floor(Math.random() * 5);
        const nextSeq = [...sequence, nextNote];
        setSequence(nextSeq);
        playSequence(nextSeq);
      }, 1050);
    },
    [clearTimers, localBest, onRecordRound, phase, playSequence, schedule, sequence, userStep]
  );

  // Keyboard shortcuts 1–5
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
              const filled =
                phase === 'ROUND_WIN' || (phase === 'USER_TURN' && idx < userStep);
              return (
                <span
                  key={idx}
                  className={`h-2.5 w-2.5 rounded-full transition-all duration-200 ${
                    filled
                      ? 'bg-amber-300 scale-110 shadow-[0_0_8px_rgba(252,211,77,0.8)]'
                      : 'bg-cream/20'
                  }`}
                />
              );
            })}
        </div>

        {/* Circular Raas Mandala */}
        <div className="relative w-full max-w-[400px] aspect-square flex items-center justify-center select-none">
          {/* Outer glowing sparkle burst on correct round */}
          {sparkleKey > 0 && phase === 'ROUND_WIN' && (
            <div key={sparkleKey} className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div
                className="h-[72%] w-[72%] rounded-full border-2 border-amber-300"
                style={{ animation: 'sparkleRing 820ms ease-out forwards' }}
              />
              {Array.from({ length: 12 }).map((_, i) => {
                const angle = (i / 12) * Math.PI * 2;
                const dist = 155;
                return (
                  <span
                    key={i}
                    className="absolute h-2.5 w-2.5 rounded-full bg-amber-300"
                    style={{
                      ['--tx' as string]: `${Math.cos(angle) * dist}px`,
                      ['--ty' as string]: `${Math.sin(angle) * dist}px`,
                      ['--rot' as string]: `${i * 30}deg`,
                      animation: 'burstParticle 780ms ease-out forwards',
                    }}
                  />
                );
              })}
            </div>
          )}

          <svg viewBox="0 0 420 420" className="w-full h-full drop-shadow-2xl">
            <defs>
              {PETALS.map((p) => (
                <radialGradient key={p.index} id={`petalGrad-${p.index}`} cx="50%" cy="35%" r="70%">
                  <stop offset="0%" stopColor={p.glow} stopOpacity="1" />
                  <stop offset="65%" stopColor={p.base} stopOpacity="0.96" />
                  <stop offset="100%" stopColor="#1E1442" stopOpacity="0.95" />
                </radialGradient>
              ))}
              <filter id="petalGlowFilter" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="8" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Ambient rangoli rings */}
            <circle cx="210" cy="210" r="196" fill="none" stroke="#FCD34D" strokeOpacity="0.16" strokeWidth="1.5" strokeDasharray="5 8" />
            <circle cx="210" cy="210" r="182" fill="#181036" fillOpacity="0.65" stroke="#2DD4BF" strokeOpacity="0.22" strokeWidth="1.5" />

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
                    transform: isLit ? 'scale(1.045)' : 'scale(1)',
                    transition: 'transform 140ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                  filter={isLit ? 'url(#petalGlowFilter)' : undefined}
                >
                  <g transform={`rotate(${p.angle} 210 210)`}>
                    <path
                      d="M210 34C254 78 264 132 210 164C156 132 166 78 210 34Z"
                      fill={isLit ? p.glow : `url(#petalGrad-${p.index})`}
                      fillOpacity={isLit ? 1 : 0.84}
                      stroke={isLit ? '#FFFFFF' : p.stroke}
                      strokeOpacity={isLit ? 0.95 : 0.45}
                      strokeWidth={isLit ? 3.5 : 1.8}
                    />
                    {/* Inner lotus vein accent */}
                    <path
                      d="M210 58V148"
                      stroke={isLit ? '#FFFFFF' : p.glow}
                      strokeOpacity={isLit ? 0.65 : 0.25}
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </g>
                  {/* Upright Swara label & key hint */}
                  <text
                    x={lx}
                    y={ly - 4}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={isLit ? '#1a1033' : '#FDF6E3'}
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
                    fillOpacity={isLit ? 0.85 : 0.8}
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
              r="58"
              fill="#1E1442"
              stroke={phase === 'ROUND_WIN' ? '#FCD34D' : phase === 'USER_TURN' ? '#2DD4BF' : '#F59E0B'}
              strokeWidth="3"
            />
            <foreignObject x="180" y="168" width="60" height="44" style={{ pointerEvents: 'none' }}>
              <div className="w-full h-full flex items-center justify-center">
                <BansuriIcon className="w-11 h-11" />
              </div>
            </foreignObject>
            <text
              x="210"
              y="229"
              textAnchor="middle"
              fill="#FDF6E3"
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

          {/* Game Over overlay */}
          {phase === 'GAME_OVER' && (
            <div className="absolute inset-0 z-20 flex items-center justify-center rounded-full bg-[#100a26]/82 backdrop-blur-sm p-6">
              <div className="animate-pop-in w-full max-w-[260px] rounded-xl border border-amber-300/35 bg-plum/95 p-6 text-center shadow-xl">
                <h2 className="font-display text-2xl font-semibold text-cream">Note Missed</h2>
                <p className="mt-1.5 text-sm text-cream-muted tabular-nums">
                  Streak: <strong className="text-cream">{streak}</strong> · Earned{' '}
                  <strong className="text-amber-300">+{runScore}</strong> pts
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

        <p className="mt-3 text-sm text-cream-muted text-center min-h-[22px]">{statusText}</p>

        {/* Primary Action Button */}
        <div className="mt-4 flex items-center gap-3">
          {phase === 'IDLE' && (
            <button
              type="button"
              onClick={startGame}
              className="rounded-lg bg-amber-500 px-7 py-3 text-sm font-semibold text-[#1a1033] shadow-lg shadow-amber-500/20 transition-colors hover:bg-amber-400 min-h-[46px]"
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
