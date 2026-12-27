// Shared Web Audio API sound engine for KrishnArcade.
// Synthesizes gentle flute notes (Raga Bhupali pentatonic), soothing ambient background music,
// chimes, and celebratory bursts — zero external audio dependencies.

const MUTE_KEY = 'krishnarcade_muted_v1';

// Pentatonic frequencies: Sa (C5), Re (D5), Ga (E5), Pa (G5), Dha (A5)
export const BANSURI_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0] as const;

// Soothing looping Raga Bhupali ambient phrase: [freqHz, durationSec, pauseAfterSec, isChime]
const AMBIENT_PHRASE: ReadonlyArray<[number, number, number, boolean]> = [
  [523.25, 1.35, 0.35, false], // Sa
  [587.33, 1.1, 0.28, false],  // Re
  [659.25, 1.5, 0.45, false],  // Ga
  [783.99, 1.8, 0.55, true],   // Pa + soft chime
  [659.25, 1.25, 0.32, false], // Ga
  [587.33, 1.3, 0.4, false],   // Re
  [523.25, 1.9, 0.8, false],   // Sa rest
  [440.0, 1.3, 0.35, false],   // low Dha
  [523.25, 1.4, 0.35, false],  // Sa
  [659.25, 1.25, 0.3, false],  // Ga
  [880.0, 1.65, 0.55, true],   // Dha + soft chime
  [783.99, 1.35, 0.35, false], // Pa
  [659.25, 1.4, 0.4, false],   // Ga
  [523.25, 2.2, 1.1, false],   // Sa long exhale
];

let audioCtx: AudioContext | null = null;
let musicGain: GainNode | null = null;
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
    musicGain.gain.setValueAtTime(isMutedState() ? 0 : 0.055, ctx.currentTime);
    musicGain.connect(ctx.destination);
  }
  return musicGain;
}

function playAmbientNote(ctx: AudioContext, dest: GainNode, freq: number, dur: number, withChime: boolean): void {
  const now = ctx.currentTime;

  // Soft low-volume bansuri breath tone
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.setValueAtTime(4.6, now);
  lfoGain.gain.setValueAtTime(freq * 0.006, now);
  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.exponentialRampToValueAtTime(0.55, now + 0.24);
  env.gain.exponentialRampToValueAtTime(0.32, now + dur * 0.6);
  env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  osc.connect(env);
  env.connect(dest);
  osc.start(now);
  lfo.start(now);
  osc.stop(now + dur + 0.05);
  lfo.stop(now + dur + 0.05);

  // Subtle warm temple drone fifth underneath
  if (musicStep % 2 === 0) {
    const drone = ctx.createOscillator();
    const droneEnv = ctx.createGain();
    drone.type = 'sine';
    drone.frequency.setValueAtTime(musicStep % 4 === 0 ? 130.81 : 196.0, now); // C3 / G3
    droneEnv.gain.setValueAtTime(0.0001, now);
    droneEnv.gain.exponentialRampToValueAtTime(0.18, now + 0.45);
    droneEnv.gain.exponentialRampToValueAtTime(0.0001, now + dur + 1.1);
    drone.connect(droneEnv);
    droneEnv.connect(dest);
    drone.start(now);
    drone.stop(now + dur + 1.2);
  }

  // Delicate high festival chime accent
  if (withChime) {
    const chime = ctx.createOscillator();
    const chimeEnv = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(freq * 2, now + 0.12);
    chimeEnv.gain.setValueAtTime(0.0001, now + 0.12);
    chimeEnv.gain.exponentialRampToValueAtTime(0.16, now + 0.16);
    chimeEnv.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);
    chime.connect(chimeEnv);
    chimeEnv.connect(dest);
    chime.start(now + 0.12);
    chime.stop(now + 1.7);
  }
}

function scheduleNextAmbient(): void {
  if (!musicRunning || isMutedState()) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  const dest = ensureMusicGain(ctx);

  const [freq, dur, pause, withChime] = AMBIENT_PHRASE[musicStep % AMBIENT_PHRASE.length];
  playAmbientNote(ctx, dest, freq, dur, withChime);
  musicStep = (musicStep + 1) % AMBIENT_PHRASE.length;

  musicTimer = window.setTimeout(scheduleNextAmbient, (dur + pause) * 1000);
}

export function startAmbientMusic(): void {
  if (isMutedState() || musicRunning) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  const dest = ensureMusicGain(ctx);
  dest.gain.cancelScheduledValues(ctx.currentTime);
  dest.gain.setValueAtTime(dest.gain.value || 0.001, ctx.currentTime);
  dest.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.35);

  musicRunning = true;
  scheduleNextAmbient();
}

export function stopAmbientMusic(): void {
  musicRunning = false;
  if (musicTimer !== null) {
    window.clearTimeout(musicTimer);
    musicTimer = null;
  }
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

export function setMutedState(muted: boolean): void {
  cachedMuted = muted;
  try {
    localStorage.setItem(MUTE_KEY, String(muted));
  } catch {
    // ignore storage errors
  }

  if (muted) {
    stopAmbientMusic();
  } else {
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
