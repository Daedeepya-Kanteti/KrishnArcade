// Shared Web Audio API sound engine for KrishnArcade.
// Synthesizes gentle flute notes (Raga Bhupali pentatonic), soothing ambient background music,
// chimes, and celebratory bursts — zero external audio dependencies.

const MUTE_KEY = 'krishnarcade_muted_v1';

// Pentatonic frequencies: Sa (C5), Re (D5), Ga (E5), Pa (G5), Dha (A5)
export const BANSURI_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0] as const;

// Exact slow, flowing Raag Bhupali / Mohanam bansuri looping melody:
// [freqHz, sustainSec, pauseAfterSec]
// Note: each note also uses a 0.18s attack and 0.35s release envelope.
const AMBIENT_MELODY: ReadonlyArray<[number, number, number]> = [
  // Phrase 1: C5 -> D5 -> E5 -> G5 (hold longer) -> brief pause
  [523.25, 0.85, 0.08],
  [587.33, 0.85, 0.08],
  [659.25, 0.9, 0.08],
  [783.99, 1.85, 0.72],

  // Phrase 2: A5 -> G5 -> E5 -> D5 (hold longer) -> brief pause
  [880.0, 0.9, 0.08],
  [783.99, 0.85, 0.08],
  [659.25, 0.9, 0.08],
  [587.33, 1.9, 0.72],

  // Phrase 3: E5 -> G5 -> A5 -> G5 -> E5 -> D5 -> C5 (hold longer) -> 1.5s pause before looping
  [659.25, 0.78, 0.07],
  [783.99, 0.78, 0.07],
  [880.0, 0.92, 0.08],
  [783.99, 0.78, 0.07],
  [659.25, 0.82, 0.07],
  [587.33, 0.86, 0.08],
  [523.25, 2.25, 1.5],
];

const FLUTE_ATTACK = 0.18;
const FLUTE_RELEASE = 0.35;
const FLUTE_MASTER_VOL = 0.1;
const DRONE_MASTER_VOL = 0.02;

let audioCtx: AudioContext | null = null;
let musicGain: GainNode | null = null;
let droneGain: GainNode | null = null;
let droneOscC3: OscillatorNode | null = null;
let droneOscG3: OscillatorNode | null = null;
let musicRunning = false;
let musicTimer: number | null = null;
let musicStep = 0;
let cachedMuted: boolean | null = null;

export function isMutedState(): boolean {
  if (cachedMuted !== null) return cachedMuted;
  try {
    cachedMuted = localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    cachedMuted = false;
  }
  return cachedMuted;
}

function ensureCtx(allowWhenMuted = false): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!allowWhenMuted && isMutedState()) return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended' && !isMutedState()) {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function ensureMusicGain(ctx: AudioContext): GainNode {
  if (!musicGain) {
    musicGain = ctx.createGain();
    musicGain.gain.setValueAtTime(isMutedState() ? 0 : FLUTE_MASTER_VOL, ctx.currentTime);
    musicGain.connect(ctx.destination);
  }
  return musicGain;
}

function startTanpuraDrone(ctx: AudioContext): void {
  if (droneOscC3 || droneOscG3) return;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(600, ctx.currentTime);
  filter.Q.setValueAtTime(0.6, ctx.currentTime);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(DRONE_MASTER_VOL, ctx.currentTime + 0.9);

  const oscC = ctx.createOscillator();
  oscC.type = 'sine';
  oscC.frequency.setValueAtTime(130.81, ctx.currentTime); // C3

  const oscG = ctx.createOscillator();
  oscG.type = 'sine';
  oscG.frequency.setValueAtTime(196.0, ctx.currentTime); // G3

  const gGain = ctx.createGain();
  gGain.gain.setValueAtTime(0.65, ctx.currentTime); // keep fifth slightly softer than root

  oscC.connect(filter);
  oscG.connect(gGain);
  gGain.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);

  oscC.start(ctx.currentTime);
  oscG.start(ctx.currentTime);

  droneGain = g;
  droneOscC3 = oscC;
  droneOscG3 = oscG;
}

function stopTanpuraDrone(): void {
  const ctx = audioCtx;
  const g = droneGain;
  const oscC = droneOscC3;
  const oscG = droneOscG3;

  droneGain = null;
  droneOscC3 = null;
  droneOscG3 = null;

  if (!ctx || !g) {
    try {
      oscC?.stop();
      oscG?.stop();
    } catch {
      // ignore already stopped
    }
    return;
  }

  try {
    const now = ctx.currentTime;
    g.gain.cancelScheduledValues(now);
    g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    oscC?.stop(now + 0.1);
    oscG?.stop(now + 0.1);
  } catch {
    // ignore stop errors
  }
}

function playBansuriMelodyNote(ctx: AudioContext, dest: GainNode, freq: number, sustainSec: number): void {
  const now = ctx.currentTime;
  const totalDur = FLUTE_ATTACK + sustainSec + FLUTE_RELEASE;

  // Warm wooden bamboo low-pass filter (~1400Hz)
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400, now);
  filter.Q.setValueAtTime(0.7, now);

  // Fundamental warm sine wave
  const sineOsc = ctx.createOscillator();
  sineOsc.type = 'sine';
  sineOsc.frequency.setValueAtTime(freq, now);

  // Very quiet same-pitch triangle wave for soft woody breath color
  const triOsc = ctx.createOscillator();
  triOsc.type = 'triangle';
  triOsc.frequency.setValueAtTime(freq, now);
  const triMix = ctx.createGain();
  triMix.gain.setValueAtTime(0.11, now);

  // Subtle slow vibrato (5Hz, very gentle pitch depth)
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(5.0, now);
  lfoGain.gain.setValueAtTime(freq * 0.0045, now);
  lfo.connect(lfoGain);
  lfoGain.connect(sineOsc.frequency);
  lfoGain.connect(triOsc.frequency);

  // Smooth attack (0.18s) -> gentle sustain -> soft release (0.35s)
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.exponentialRampToValueAtTime(1.0, now + FLUTE_ATTACK);
  env.gain.setValueAtTime(0.92, now + FLUTE_ATTACK + sustainSec);
  env.gain.exponentialRampToValueAtTime(0.0001, now + totalDur);

  sineOsc.connect(filter);
  triOsc.connect(triMix);
  triMix.connect(filter);
  filter.connect(env);
  env.connect(dest);

  sineOsc.start(now);
  triOsc.start(now);
  lfo.start(now);

  sineOsc.stop(now + totalDur + 0.04);
  triOsc.stop(now + totalDur + 0.04);
  lfo.stop(now + totalDur + 0.04);
}

function scheduleNextAmbient(): void {
  if (!musicRunning || isMutedState()) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  const dest = ensureMusicGain(ctx);

  const [freq, sustainSec, pauseAfterSec] = AMBIENT_MELODY[musicStep % AMBIENT_MELODY.length];
  playBansuriMelodyNote(ctx, dest, freq, sustainSec);
  musicStep = (musicStep + 1) % AMBIENT_MELODY.length;

  const waitMs = (FLUTE_ATTACK + sustainSec + FLUTE_RELEASE * 0.45 + pauseAfterSec) * 1000;
  musicTimer = window.setTimeout(scheduleNextAmbient, waitMs);
}

export function startAmbientMusic(): void {
  if (isMutedState() || musicRunning) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  const dest = ensureMusicGain(ctx);
  const now = ctx.currentTime;
  dest.gain.cancelScheduledValues(now);
  dest.gain.setValueAtTime(Math.max(0.0001, dest.gain.value), now);
  dest.gain.exponentialRampToValueAtTime(FLUTE_MASTER_VOL, now + 0.25);

  startTanpuraDrone(ctx);
  musicRunning = true;
  scheduleNextAmbient();
}

export function stopAmbientMusic(): void {
  musicRunning = false;
  if (musicTimer !== null) {
    window.clearTimeout(musicTimer);
    musicTimer = null;
  }
  stopTanpuraDrone();
  if (audioCtx && musicGain) {
    try {
      const now = audioCtx.currentTime;
      musicGain.gain.cancelScheduledValues(now);
      musicGain.gain.setValueAtTime(Math.max(0.0001, musicGain.gain.value), now);
      musicGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    } catch {
      // ignore gain transition errors
    }
  }
}

export function setMutedState(muted: boolean, startSynth = false): void {
  cachedMuted = muted;
  try {
    localStorage.setItem(MUTE_KEY, String(muted));
  } catch {
    // ignore storage errors
  }

  if (muted) {
    stopAmbientMusic();
  } else if (startSynth) {
    startAmbientMusic();
  }
}

export function playFluteNote(petalIndex: number, duration = 0.52, volume = 0.2): void {
  const ctx = ensureCtx();
  if (!ctx) return;

  const freq = BANSURI_NOTES[petalIndex % BANSURI_NOTES.length];
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  const harmonic = ctx.createOscillator();
  harmonic.type = 'triangle';
  harmonic.frequency.setValueAtTime(freq * 2, now);

  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.setValueAtTime(5.2, now);
  lfoGain.gain.setValueAtTime(freq * 0.008, now);
  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);

  const master = ctx.createGain();
  const harmGain = ctx.createGain();
  harmGain.gain.setValueAtTime(0.08, now);

  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(volume, now + 0.06);
  master.gain.exponentialRampToValueAtTime(volume * 0.72, now + duration * 0.55);
  master.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(master);
  harmonic.connect(harmGain);
  harmGain.connect(master);
  master.connect(ctx.destination);

  osc.start(now);
  harmonic.start(now);
  lfo.start(now);

  osc.stop(now + duration + 0.03);
  harmonic.stop(now + duration + 0.03);
  lfo.stop(now + duration + 0.03);
}

export function playSoftStep(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.exponentialRampToValueAtTime(110, now + 0.06);

  gain.gain.setValueAtTime(0.075, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.08);
}

export function playFeatherChime(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  const notes = [659.25, 880, 1046.5];
  const now = ctx.currentTime;
  notes.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const start = now + idx * 0.07;
    osc.frequency.setValueAtTime(f, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.13, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.36);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.38);
  });
}

export function playCaughtSound(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [293.66, 261.63, 220];
  notes.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const start = now + idx * 0.09;
    osc.frequency.setValueAtTime(f, start);
    osc.frequency.exponentialRampToValueAtTime(f * 0.92, start + 0.18);
    gain.gain.setValueAtTime(0.13, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.24);
  });
}

export function playStackPlace(tierIndex: number, isPerfect: boolean): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const baseFreq = 260 + tierIndex * 45;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(baseFreq, now);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.15, now + 0.09);

  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.16);

  if (isPerfect) {
    [baseFreq * 2, baseFreq * 2.5].forEach((freq, idx) => {
      const bell = ctx.createOscillator();
      const bellGain = ctx.createGain();
      bell.type = 'sine';
      const start = now + 0.03 + idx * 0.055;
      bell.frequency.setValueAtTime(freq, start);
      bellGain.gain.setValueAtTime(0.0001, start);
      bellGain.gain.exponentialRampToValueAtTime(0.14, start + 0.025);
      bellGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.44);
      bell.connect(bellGain);
      bellGain.connect(ctx.destination);
      bell.start(start);
      bell.stop(start + 0.46);
    });
  }
}

export function playVictoryCelebration(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const melody = [523.25, 659.25, 783.99, 1046.5];
  melody.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = idx === melody.length - 1 ? 'triangle' : 'sine';
    const start = now + idx * 0.095;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.16, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.48);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.5);
  });
}

export function playButtonTap(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(587.33, now);
  gain.gain.setValueAtTime(0.06, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.08);
}

export function playHandiSmash(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const bufferSize = Math.floor(ctx.sampleRate * 0.16);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(900, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.22, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noise.start(now);

  playVictoryCelebration();
}

export function playPotPickup(multiplier = 1): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const baseIdx = Math.min(BANSURI_NOTES.length - 1, Math.max(0, multiplier - 1));
  const freq = BANSURI_NOTES[baseIdx] * 1.15;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(freq * 1.32, now + 0.08);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.13, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.24);
}

export function playDashJump(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(290, now);
  osc.frequency.exponentialRampToValueAtTime(590, now + 0.12);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.09, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.15);
}

export function playShieldActivate(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const start = now + idx * 0.045;
    osc.frequency.setValueAtTime(f, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.11, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.36);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.38);
  });
}

export function playShieldBreak(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [880, 659.25, 440].forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const start = now + idx * 0.04;
    osc.frequency.setValueAtTime(f, start);
    osc.frequency.exponentialRampToValueAtTime(f * 0.72, start + 0.16);
    gain.gain.setValueAtTime(0.12, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.24);
  });
}

export function playKaliyaWarning(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(165, now);
  osc.frequency.exponentialRampToValueAtTime(118, now + 0.14);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.075, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.2);
}

export function playKaliyaSplash(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const bufferSize = Math.floor(ctx.sampleRate * 0.2);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.32));
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(620, now);
  filter.Q.setValueAtTime(1.1, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
}

export function playTagFoundSound(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [587.33, 783.99, 1046.5].forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const start = now + idx * 0.055;
    osc.frequency.setValueAtTime(f, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.32);
  });
}

export function playPebbleRipple(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(220, now + 0.14);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.11, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.21);
}

export function playAbilitySound(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 987.77].forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const start = now + idx * 0.04;
    osc.frequency.setValueAtTime(f, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.1, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.26);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.28);
  });
}

export function playAlertPing(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(340, now + 0.12);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.08, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.15);
}

