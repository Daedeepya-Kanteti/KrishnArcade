/**
 * Procedural Web Audio API sound effects engine for KrishnArcade.
 * Zero external audio files. Uses its own mute state independent of Flute music.
 */

const SFX_MUTED_KEY = 'krishnarcade_sfx_muted_v1';

let sfxCtx: AudioContext | null = null;
let sfxMutedCache: boolean | null = null;
let listenersAttached = false;
let lastCreakTime = 0;

function readInitialSfxMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(SFX_MUTED_KEY);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // ignore storage errors
  }
  return false; // default SFX ON (Flute music has its own toggle)
}

export function isSfxMuted(): boolean {
  if (sfxMutedCache === null) {
    sfxMutedCache = readInitialSfxMuted();
  }
  return sfxMutedCache;
}

export function setSfxMuted(muted: boolean): void {
  sfxMutedCache = muted;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(SFX_MUTED_KEY, muted ? 'true' : 'false');
    }
  } catch {
    // ignore storage errors
  }
}

export function getSfxContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sfxCtx) {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      sfxCtx = new AudioCtor();
    } catch {
      return null;
    }
  }
  return sfxCtx;
}

export function unlockSfx(): void {
  const ctx = getSfxContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

export function initSfxUnlockListeners(): void {
  if (typeof window === 'undefined' || listenersAttached) return;
  listenersAttached = true;
  const handler = () => {
    unlockSfx();
  };
  window.addEventListener('pointerdown', handler, { passive: true, once: false });
  window.addEventListener('keydown', handler, { passive: true, once: false });
}

function getReadyCtx(): AudioContext | null {
  if (isSfxMuted()) return null;
  const ctx = getSfxContext();
  if (!ctx) return null;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function tone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  duration: number,
  gainPeak: number,
  type: OscillatorType = 'sine',
  delay = 0
): void {
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
  if (Math.abs(freqEnd - freqStart) > 1) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.015, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

// ---------------------------------------------------------------------------
// UI & HUB SFX
// ---------------------------------------------------------------------------

/** Soft wooden tap for UI buttons */
export function sfxButtonTap(): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  tone(ctx, 390, 210, 0.055, 0.06, 'triangle');
  tone(ctx, 780, 520, 0.028, 0.025, 'sine');
}

/** Subtle wooden chime for opening/closing modals */
export function sfxModalToggle(opening = true): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  if (opening) {
    tone(ctx, 310, 440, 0.08, 0.045, 'triangle');
    tone(ctx, 520, 620, 0.09, 0.025, 'sine', 0.02);
  } else {
    tone(ctx, 420, 280, 0.07, 0.04, 'triangle');
  }
}

/** Sparkle sound when unlocking or equipping a wardrobe item */
export function sfxWardrobeEquip(): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    tone(ctx, f, f * 1.01, 0.18, 0.045, 'triangle', i * 0.045);
  });
}

// ---------------------------------------------------------------------------
// MAKHAN CHOR 3D
// ---------------------------------------------------------------------------

/** Gentle clay-courtyard footstep tap */
export function sfxFootstep(): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  tone(ctx, 210, 95, 0.06, 0.05, 'triangle');
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.035);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 850;
  filter.Q.value = 1.4;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.028, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.035);
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start();
}

/** Warm golden chime for collecting butter / pot pickup / flute note */
export function sfxPickupChime(): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  tone(ctx, 659.25, 665, 0.16, 0.075, 'triangle', 0);
  tone(ctx, 880, 886, 0.2, 0.065, 'sine', 0.055);
  tone(ctx, 1318.5, 1325, 0.28, 0.045, 'sine', 0.11);
}

/** Low dholak drum thud when spotted or hit */
export function sfxDrumThud(): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  tone(ctx, 175, 58, 0.26, 0.15, 'sine', 0);
  tone(ctx, 240, 95, 0.14, 0.08, 'triangle', 0.01);
  tone(ctx, 138, 52, 0.28, 0.11, 'sine', 0.15);
}

// ---------------------------------------------------------------------------
// DAHI HANDI 3D
// ---------------------------------------------------------------------------

/** Cheerful brass temple bell + ceramic matka shatter on successful climb */
export function sfxBrassBellAndShatter(): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  // Brass bell harmonics
  tone(ctx, 1046.5, 1042, 0.55, 0.08, 'sine', 0);
  tone(ctx, 2093, 2080, 0.35, 0.04, 'sine', 0);
  tone(ctx, 1568, 1560, 0.42, 0.035, 'triangle', 0.02);
  // Crisp ceramic shatter
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.28);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 1800;
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.11, ctx.currentTime + 0.03);
  nGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
  noise.connect(hp);
  hp.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(ctx.currentTime + 0.03);

  [1450, 2100, 1750, 2550, 1250].forEach((f, i) => {
    tone(ctx, f, f * 0.72, 0.09, 0.032, 'triangle', 0.035 + i * 0.022);
  });
}

/** Comical descending slide + cushioned tumble thud on wrong pyramid formation */
export function sfxPyramidTopple(): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  // Playful slide-whistle downward sweep
  tone(ctx, 640, 150, 0.42, 0.065, 'sine', 0);
  tone(ctx, 480, 120, 0.38, 0.03, 'triangle', 0.02);
  // Three little bounce/tumble thuds
  tone(ctx, 145, 58, 0.14, 0.11, 'sine', 0.34);
  tone(ctx, 122, 52, 0.11, 0.085, 'sine', 0.48);
  tone(ctx, 98, 45, 0.14, 0.06, 'sine', 0.59);
}

// ---------------------------------------------------------------------------
// MATKA SMASH 3D
// ---------------------------------------------------------------------------

/** Subtle rope/wood slingshot draw creak (throttled so dragging sounds natural) */
export function sfxSlingshotCreak(tension01 = 0.5): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  const nowMs = performance.now();
  if (nowMs - lastCreakTime < 140) return;
  lastCreakTime = nowMs;
  const base = 165 + Math.min(1, Math.max(0, tension01)) * 120;
  tone(ctx, base, base * 1.18, 0.055, 0.028, 'sawtooth', 0);
}

/** Crisp slingshot release twang */
export function sfxSlingshotRelease(): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  tone(ctx, 220, 480, 0.09, 0.075, 'triangle', 0);
  tone(ctx, 145, 88, 0.14, 0.06, 'sine', 0.01);
}

/** Ceramic crunch + bright ascending chime scaled by combo */
export function sfxMatkaShatter(combo = 1): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.22);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(2400 + Math.min(combo, 5) * 280, ctx.currentTime);
  filter.Q.value = 1.6;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.11, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.22);
  noise.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  noise.start();

  // Ascending pentatonic chime per combo
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  const note = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
  tone(ctx, note, note * 1.02, 0.24, 0.08, 'triangle', 0.02);
  tone(ctx, note * 1.5, note * 1.52, 0.22, 0.045, 'sine', 0.06);
}

/** Metallic ringing clang on bronze decoy pots */
export function sfxBronzeClang(): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  tone(ctx, 320, 295, 0.34, 0.085, 'square', 0);
  tone(ctx, 690, 665, 0.3, 0.055, 'triangle', 0);
  tone(ctx, 1110, 1080, 0.22, 0.032, 'sine', 0.01);
}

// ---------------------------------------------------------------------------
// KALIYA DODGE 3D & GOKUL DASH 3D
// ---------------------------------------------------------------------------

/** Water ripple hop sound */
export function sfxWaterRippleHop(): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  tone(ctx, 290, 560, 0.09, 0.06, 'sine', 0);
  tone(ctx, 510, 340, 0.11, 0.035, 'sine', 0.045);
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.09);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1400, ctx.currentTime + 0.02);
  bp.Q.value = 1.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.03, ctx.currentTime + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.11);
  noise.connect(bp);
  bp.connect(g);
  g.connect(ctx.destination);
  noise.start(ctx.currentTime + 0.02);
}

/** Kaliya hiss warning cue */
export function sfxKaliyaWarning(): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.18);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(2800, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(1600, ctx.currentTime + 0.18);
  filter.Q.value = 3.2;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.055, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start();
  tone(ctx, 210, 145, 0.18, 0.05, 'triangle', 0);
}

/** Big water splash when Kaliya lunges */
export function sfxKaliyaSplash(): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.25);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1900, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(340, ctx.currentTime + 0.24);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.11, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start();
  tone(ctx, 130, 58, 0.16, 0.07, 'sine', 0);
}

/** Light upward whoosh for Gokul Dash jumps */
export function sfxDashJump(): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  tone(ctx, 260, 540, 0.13, 0.06, 'sine', 0);
  tone(ctx, 420, 740, 0.09, 0.025, 'triangle', 0.02);
}

/** Radiant shimmer on shield pickup */
export function sfxShieldActivate(): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  [440, 554.37, 659.25, 880].forEach((f, i) => {
    tone(ctx, f, f * 1.03, 0.22, 0.05, 'sine', i * 0.045);
  });
}

/** Shattering deflection when shield absorbs a hit */
export function sfxShieldBreak(): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  tone(ctx, 920, 320, 0.2, 0.08, 'triangle', 0);
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.16);
  const bp = ctx.createBiquadFilter();
  bp.type = 'highpass';
  bp.frequency.value = 1400;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.065, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.16);
  noise.connect(bp);
  bp.connect(g);
  g.connect(ctx.destination);
  noise.start();
}

// ---------------------------------------------------------------------------
// GOVARDHAN LIFT 3D (ready helper) & SHARED WIN / FAIL STINGERS
// ---------------------------------------------------------------------------

/** Atmospheric wind whoosh + deep thunder rumble */
export function sfxWindThunderRumble(): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.85);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(420, ctx.currentTime);
  lp.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.82);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, ctx.currentTime);
  g.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 0.1);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.85);
  noise.connect(lp);
  lp.connect(g);
  g.connect(ctx.destination);
  noise.start();
  tone(ctx, 88, 42, 0.65, 0.11, 'sine', 0.05);
}

/** Bright celebratory victory arpeggio */
export function sfxVictoryStinger(): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  notes.forEach((f, idx) => {
    tone(ctx, f, f * 1.005, 0.42, 0.075, 'triangle', idx * 0.08);
    tone(ctx, f * 0.5, f * 0.5, 0.36, 0.03, 'sine', idx * 0.08);
  });
}

/** Gentle fail stinger */
export function sfxFailStinger(): void {
  const ctx = getReadyCtx();
  if (!ctx) return;
  [330, 293.66, 246.94].forEach((f, idx) => {
    tone(ctx, f, f * 0.96, 0.24, 0.065, 'triangle', idx * 0.1);
  });
}
