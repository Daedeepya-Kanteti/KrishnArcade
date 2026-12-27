// Game 2: Kaliya Dodge 3D — Stylized Low-Poly Yamuna River Survival Arena.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Camera, Droplets, Play, Trophy, X } from 'lucide-react';
import { GameHeader } from '../components/GameHeader';
import { LevelGridEntry, LevelSelectModal } from '../components/LevelSelectModal';
import { ControlsCheatSheet } from '../components/ControlsCheatSheet';
import { ShareScoreButton, StarRating } from '../components/StarRating';
import { sfxWaterRippleHop } from '../utils/sfx';
import { countGameStars, isLowQuality, LEVEL_CLEAR_DROPS_REWARD } from '../utils/storage';
import {
  createCourtyardRenderer,
  createFloatingFireflies,
  createGlowSpriteTexture,
  createTwinklingStars,
} from '../three/sceneUtils';
import { createKrishnaModel } from '../three/models';
import { createOrbitCameraRig } from '../three/cameraRig';
import { setupThreePointFestivalLights } from '../three/pbrMaterials';
import { animateArticulatedCharacter, ArticulatedCharacterRig } from '../three/humanCharacter';
import {
  createGoldenFluteNote,
  createKaliyaHeadModel,
  createLotusPadModel,
  createRiverLanternBuoy,
  KaliyaSerpentVisual,
  LotusPadVisual,
} from '../three/kaliyaAssets';
import {
  playButtonTap,
  playCaughtSound,
  playFluteNote,
  playKaliyaSplash,
  playKaliyaWarning,
  playSoftStep,
  playVictoryCelebration,
} from '../utils/sound';

type Phase = 'IDLE' | 'PLAYING' | 'LEVEL_WIN' | 'ALL_CLEAR' | 'GAME_OVER';

interface KaliyaLevelDef {
  level: number;
  title: string;
  duration: number;
  minStrikes: number;
  maxStrikes: number;
  telegraphSec: number;
  cooldownSec: number;
  allowSweep: boolean;
}

interface ActiveTelegraph {
  padIdx: number;
  elapsed: number;
  duration: number;
  serpentIdx: number;
  triggered: boolean;
}

interface RippleEntity {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  startScale: number;
  endScale: number;
}

interface ParticleEntity {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface HopAnim {
  fromPad: number;
  toPad: number;
  elapsed: number;
  duration: number;
}

const OUTER_RADIUS = 2.95;
const PAD_POSITIONS: ReadonlyArray<{ x: number; z: number }> = [
  { x: 0, z: 0 }, // 0: Center
  ...Array.from({ length: 6 }, (_, i) => {
    const a = ((-90 + i * 60) * Math.PI) / 180;
    return { x: Math.cos(a) * OUTER_RADIUS, z: Math.sin(a) * OUTER_RADIUS };
  }),
];

const ADJACENCY: ReadonlyArray<ReadonlyArray<number>> = [
  [1, 2, 3, 4, 5, 6], // 0 connects to all outer pads
  [0, 2, 6],
  [0, 1, 3],
  [0, 2, 4],
  [0, 3, 5],
  [0, 4, 6],
  [0, 5, 1],
];

const KALIYA_LEVELS: KaliyaLevelDef[] = [
  { level: 1, title: 'First Ripple', duration: 18, minStrikes: 1, maxStrikes: 1, telegraphSec: 1.22, cooldownSec: 1.6, allowSweep: false },
  { level: 2, title: 'River Mist', duration: 20, minStrikes: 1, maxStrikes: 1, telegraphSec: 1.12, cooldownSec: 1.44, allowSweep: false },
  { level: 3, title: 'Dual Coils', duration: 22, minStrikes: 1, maxStrikes: 2, telegraphSec: 1.04, cooldownSec: 1.3, allowSweep: false },
  { level: 4, title: 'Amber Gaze', duration: 24, minStrikes: 2, maxStrikes: 2, telegraphSec: 0.96, cooldownSec: 1.16, allowSweep: false },
  { level: 5, title: 'Emerald Surge', duration: 26, minStrikes: 2, maxStrikes: 2, telegraphSec: 0.89, cooldownSec: 1.04, allowSweep: true },
  { level: 6, title: 'Midnight Tide', duration: 28, minStrikes: 2, maxStrikes: 3, telegraphSec: 0.82, cooldownSec: 0.94, allowSweep: true },
  { level: 7, title: 'Serpent Dance', duration: 30, minStrikes: 2, maxStrikes: 3, telegraphSec: 0.76, cooldownSec: 0.84, allowSweep: true },
  { level: 8, title: 'Stormy Yamuna', duration: 32, minStrikes: 3, maxStrikes: 3, telegraphSec: 0.69, cooldownSec: 0.76, allowSweep: true },
  { level: 9, title: "Kaliya's Wrath", duration: 34, minStrikes: 3, maxStrikes: 4, telegraphSec: 0.63, cooldownSec: 0.68, allowSweep: true },
  { level: 10, title: 'Yamuna Master', duration: 36, minStrikes: 3, maxStrikes: 4, telegraphSec: 0.58, cooldownSec: 0.62, allowSweep: true },
];

const KALIYA_LEVEL_ENTRIES: LevelGridEntry[] = KALIYA_LEVELS.map((l) => ({
  level: l.level,
  title: l.title,
  meta: `${l.duration}s`,
}));

function getComboMult(streak: number): number {
  if (streak >= 6) return 5;
  if (streak >= 4) return 3;
  if (streak >= 2) return 2;
  return 1;
}

interface KaliyaDodgeProps {
  playerName: string;
  bestScore: number;
  levelsCleared: number;
  levelStars?: Record<number, number>;
  festivalScore?: number;
  makhanDrops?: number;
  muted: boolean;
  onToggleMute: () => void;
  sfxMuted?: boolean;
  onToggleSfx?: () => void;
  onBack: () => void;
  onSwitchPlayer: () => void;
  onOpenLeaderboard: () => void;
  onRecordResult: (
    deltaScore: number,
    runScore: number,
    levelCleared: number,
    stars?: number
  ) => void;
}

export function KaliyaDodge({
  playerName,
  bestScore,
  levelsCleared,
  levelStars,
  festivalScore = 0,
  makhanDrops,
  muted,
  onToggleMute,
  sfxMuted,
  onToggleSfx,
  onBack,
  onSwitchPlayer,
  onOpenLeaderboard,
  onRecordResult,
}: KaliyaDodgeProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [levelIdx, setLevelIdx] = useState<number>(() =>
    Math.min(levelsCleared, KALIYA_LEVELS.length - 1)
  );
  const [phase, setPhase] = useState<Phase>('IDLE');
  const [resultDismissed, setResultDismissed] = useState(false);
  const [score, setScore] = useState(0);
  const [lastStars, setLastStars] = useState(1);
  const [localBest, setLocalBest] = useState(bestScore);
  const [timeLeft, setTimeLeft] = useState(KALIYA_LEVELS[0].duration);
  const [streak, setStreak] = useState(0);
  const [levelSelectOpen, setLevelSelectOpen] = useState(false);
  const [hitFlashKey, setHitFlashKey] = useState(0);
  const [callout, setCallout] = useState<{
    id: number;
    text: string;
    tone: 'gold' | 'teal' | 'red';
  } | null>(null);

  useEffect(() => {
    setResultDismissed(false);
  }, [phase, levelIdx]);

  const phaseRef = useRef<Phase>('IDLE');
  const levelIdxRef = useRef<number>(Math.min(levelsCleared, KALIYA_LEVELS.length - 1));
  const scoreRef = useRef<number>(0);
  const localBestRef = useRef<number>(bestScore);
  const streakRef = useRef<number>(0);
  const levelSelectOpenRef = useRef<boolean>(false);
  const calloutSeqRef = useRef<number>(0);
  const calloutTimerRef = useRef<number | null>(null);
  const onRecordRef = useRef(onRecordResult);
  onRecordRef.current = onRecordResult;

  useEffect(() => {
    levelSelectOpenRef.current = levelSelectOpen;
  }, [levelSelectOpen]);

  useEffect(() => {
    setLocalBest((prev) => Math.max(prev, bestScore));
    localBestRef.current = Math.max(localBestRef.current, bestScore);
  }, [bestScore]);

  const gameApiRef = useRef<{
    loadLevel: (idx: number, autoPlay: boolean, resetScore: boolean) => void;
    hopDirection: (dx: number, dz: number) => void;
    resetCamera: () => void;
  } | null>(null);

  const flashCallout = useCallback((text: string, tone: 'gold' | 'teal' | 'red' = 'gold') => {
    if (calloutTimerRef.current !== null) window.clearTimeout(calloutTimerRef.current);
    const id = ++calloutSeqRef.current;
    setCallout({ id, text, tone });
    calloutTimerRef.current = window.setTimeout(() => {
      setCallout((curr) => (curr && curr.id === id ? null : curr));
    }, 880);
  }, []);

  const startLevel = useCallback((idx: number, resetScore = false) => {
    const safeIdx = Math.max(0, Math.min(KALIYA_LEVELS.length - 1, idx));
    playButtonTap();
    setLevelSelectOpen(false);
    setLevelIdx(safeIdx);
    levelIdxRef.current = safeIdx;
    gameApiRef.current?.loadLevel(safeIdx, true, resetScore);
  }, []);

  const previewLevel = useCallback((idx: number) => {
    const safeIdx = Math.max(0, Math.min(KALIYA_LEVELS.length - 1, idx));
    setLevelSelectOpen(false);
    setLevelIdx(safeIdx);
    levelIdxRef.current = safeIdx;
    gameApiRef.current?.loadLevel(safeIdx, false, true);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const fogColor = 0x08132e;
    const studio = createCourtyardRenderer(container, fogColor, 0.036);
    const { renderer, scene, isSoftwareGl } = studio;
    renderer.toneMappingExposure = 0.94;

    const camera = new THREE.PerspectiveCamera(
      48,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      90
    );
    const camRig = createOrbitCameraRig(camera, container, {
      defaultTheta: 0,
      defaultPhi: 0.78,
      defaultRadius: 13.5,
      minRadius: 8,
      maxRadius: 21,
    });

    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl && !isLowQuality()) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, container.clientWidth), Math.max(1, container.clientHeight)),
        0.14,
        0.3,
        0.94
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    const updateFit = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      studio.resize(w, h, camera);
      if (composer) composer.setSize(w, h);
      if (bloomPass) bloomPass.setSize(w, h);
    };

    const glowTex = createGlowSpriteTexture();

    // Balanced nocturnal three-point lighting so the golden flute stays sharp and legible
    const { moonKey, rimLight, warmBounce } = setupThreePointFestivalLights(scene, isSoftwareGl, 9);
    warmBounce.intensity = 0.48;
    moonKey.intensity = 1.05;
    rimLight.intensity = 0.55;

    const centerWarm = new THREE.PointLight(0xffb74d, 1.8, 14, 1.8);
    centerWarm.position.set(0, 3.8, 0);
    scene.add(centerWarm);

    const stars = createTwinklingStars(scene, 160, 22, 46);
    const fireflies = createFloatingFireflies(scene, 30, 6.2, 0.6, 3.8, 6.2);

    // Moon backdrop disc over the horizon
    const moonDisc = new THREE.Mesh(
      new THREE.CircleGeometry(2.8, 24),
      new THREE.MeshBasicMaterial({ color: 0xfef9e7, fog: false })
    );
    moonDisc.position.set(-2.5, 7.6, -24);
    scene.add(moonDisc);
    const moonHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xbfdbfe,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    moonHalo.position.set(-2.5, 7.6, -25);
    moonHalo.scale.set(16, 16, 1);
    scene.add(moonHalo);

    // Dark reflective Yamuna water plane with gentle animated vertex ripples
    const waterGeo = new THREE.PlaneGeometry(54, 54, 28, 28);
    waterGeo.rotateX(-Math.PI / 2);
    const waterBaseY = new Float32Array(waterGeo.attributes.position.count);
    for (let i = 0; i < waterBaseY.length; i++) {
      waterBaseY[i] = waterGeo.attributes.position.getY(i);
    }
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0a2142,
      roughness: 0.19,
      metalness: 0.72,
      emissive: 0x041226,
      emissiveIntensity: 0.28,
      flatShading: true,
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.receiveShadow = true;
    waterMesh.position.y = -0.04;
    scene.add(waterMesh);

    // 4 glowing river lantern buoys framing the arena
    const buoyLights: THREE.PointLight[] = [];
    const buoyAngles = [-135, -45, 45, 135].map((d) => (d * Math.PI) / 180);
    buoyAngles.forEach((a, i) => {
      const buoy = createRiverLanternBuoy(glowTex);
      const bx = Math.cos(a) * 5.2;
      const bz = Math.sin(a) * 5.2;
      buoy.position.set(bx, 0, bz);
      scene.add(buoy);
      if (i < 2) {
        const l = new THREE.PointLight(0xffb74d, 1.4, 9, 2.0);
        l.position.set(bx, 0.9, bz);
        scene.add(l);
        buoyLights.push(l);
      }
    });

    // 7 Floating Lotus Pads (center + 6 outer ring)
    const padVisuals: LotusPadVisual[] = [];
    const hitMeshes: THREE.Mesh[] = [];
    PAD_POSITIONS.forEach((pos, idx) => {
      const pad = createLotusPadModel(idx, idx === 0);
      pad.group.position.set(pos.x, 0, pos.z);
      scene.add(pad.group);
      padVisuals.push(pad);
      hitMeshes.push(pad.hitDisc);
    });

    // 3 Rising Kaliya cobra hoods around the arena rim
    const serpentConfigs = [
      { angle: -Math.PI / 2, radius: 5.55, scale: 1.24, phase: 0 }, // hero center-back
      { angle: (-155 * Math.PI) / 180, radius: 5.4, scale: 1.0, phase: 2.1 }, // back-left
      { angle: (-25 * Math.PI) / 180, radius: 5.4, scale: 1.0, phase: 4.2 }, // back-right
    ];
    const serpents: KaliyaSerpentVisual[] = serpentConfigs.map((cfg) => {
      const s = createKaliyaHeadModel(cfg.angle, cfg.radius, cfg.scale, glowTex, cfg.phase);
      scene.add(s.root);
      return s;
    });

    // Krishna player model
    const krishna = createKrishnaModel();
    krishna.scale.setScalar(1.04);
    scene.add(krishna);

    // Golden Flute Note collectible (single active floating bonus item)
    const fluteNoteMesh = createGoldenFluteNote(glowTex);
    fluteNoteMesh.visible = false;
    scene.add(fluteNoteMesh);

    const rippleGeo = new THREE.RingGeometry(0.42, 0.56, 26);
    rippleGeo.rotateX(-Math.PI / 2);
    const particleGeo = new THREE.OctahedronGeometry(0.08, 0);

    const ripples: RippleEntity[] = [];
    const particles: ParticleEntity[] = [];
    const telegraphs: ActiveTelegraph[] = [];

    const spawnRipple = (
      x: number,
      z: number,
      colorHex: number,
      startScale = 0.7,
      endScale = 2.6,
      maxAge = 0.65
    ) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(rippleGeo, mat);
      mesh.position.set(x, 0.06, z);
      mesh.scale.setScalar(startScale);
      scene.add(mesh);
      ripples.push({ mesh, mat, age: 0, maxAge, startScale, endScale });
    };

    const spawnBurst = (
      x: number,
      y: number,
      z: number,
      count: number,
      colors: number[]
    ) => {
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: colors[i % colors.length],
          transparent: true,
          opacity: 1,
        });
        const mesh = new THREE.Mesh(particleGeo, mat);
        mesh.position.set(x, y, z);
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.6 + Math.random() * 4.4;
        scene.add(mesh);
        particles.push({
          mesh,
          vx: Math.cos(angle) * speed,
          vy: 2.0 + Math.random() * 4.6,
          vz: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.42 + Math.random() * 0.35,
        });
      }
    };

    // Simulation state
    let currentPad = 0;
    let hopAnim: HopAnim | null = null;
    let elapsedLevel = 0;
    let waveTimer = 0.8;
    let noteTimer = 2.2;
    let notePadIdx: number | null = null;
    let shakeMag = 0;
    let sweepToggle = false;
    let lastSurvivalTick = 0;

    // Track per-serpent lunge visual intensity
    const serpentLunge = [0, 0, 0];

    const nearestSerpentIdx = (padIdx: number): number => {
      const p = PAD_POSITIONS[padIdx];
      let bestIdx = 0;
      let bestDist = Infinity;
      serpents.forEach((s, i) => {
        const d = Math.hypot(s.root.position.x - p.x, s.root.position.z - p.z);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      });
      return bestIdx;
    };

    const resetTelegraphVisuals = () => {
      telegraphs.length = 0;
      padVisuals.forEach((pv) => {
        pv.telegraphRing.visible = false;
        pv.fillDisc.visible = false;
      });
    };

    const loadLevel = (idx: number, autoPlay: boolean, resetScoreFlag: boolean) => {
      const safeIdx = Math.max(0, Math.min(KALIYA_LEVELS.length - 1, idx));
      const lvl = KALIYA_LEVELS[safeIdx];
      levelIdxRef.current = safeIdx;

      resetTelegraphVisuals();
      currentPad = 0;
      hopAnim = null;
      krishna.position.set(0, 0.14, 0);
      krishna.rotation.set(0, 0, 0);
      krishna.scale.setScalar(1.04);

      elapsedLevel = 0;
      lastSurvivalTick = 0;
      waveTimer = 0.9;
      noteTimer = 2.0;
      notePadIdx = null;
      fluteNoteMesh.visible = false;
      shakeMag = 0;
      serpentLunge.fill(0);

      setTimeLeft(lvl.duration);

      if (resetScoreFlag) {
        scoreRef.current = 0;
        setScore(0);
        streakRef.current = 0;
        setStreak(0);
      }

      if (autoPlay) {
        phaseRef.current = 'PLAYING';
        setPhase('PLAYING');
      } else {
        phaseRef.current = 'IDLE';
        setPhase('IDLE');
      }
    };

    const hopToPad = (targetIdx: number) => {
      if (phaseRef.current !== 'PLAYING' || hopAnim) return;
      if (targetIdx === currentPad) return;
      const neighbors = ADJACENCY[currentPad];
      if (!neighbors.includes(targetIdx)) return;

      const from = PAD_POSITIONS[currentPad];
      const to = PAD_POSITIONS[targetIdx];
      hopAnim = { fromPad: currentPad, toPad: targetIdx, elapsed: 0, duration: 0.18 };
      currentPad = targetIdx;
      krishna.rotation.y = Math.atan2(-(to.x - from.x), -(to.z - from.z));
      sfxWaterRippleHop();
      spawnRipple(to.x, to.z, 0x5eead4, 0.45, 1.9, 0.48);

      // Collect Golden Flute Note if standing on its pad
      if (notePadIdx === targetIdx) {
        notePadIdx = null;
        fluteNoteMesh.visible = false;
        const nextStreak = streakRef.current + 1;
        streakRef.current = nextStreak;
        setStreak(nextStreak);
        const mult = getComboMult(nextStreak);
        const earned = 20 * mult;
        scoreRef.current += earned;
        setScore(scoreRef.current);
        if (scoreRef.current > localBestRef.current) {
          localBestRef.current = scoreRef.current;
          setLocalBest(scoreRef.current);
        }
        playFluteNote(nextStreak % 5, 0.35, 0.18);
        spawnBurst(to.x, 0.75, to.z, 22, [0xfcd34d, 0xf59e0b, 0x5eead4, 0xfffbeb]);
        flashCallout(mult > 1 ? `+${earned}  x${mult}!` : `+${earned}`, 'gold');
        onRecordRef.current(earned, scoreRef.current, 0);
      }
    };

    const hopDirection = (dx: number, dz: number) => {
      if (phaseRef.current !== 'PLAYING' || hopAnim) return;
      const curr = PAD_POSITIONS[currentPad];
      const neighbors = ADJACENCY[currentPad];
      let bestPad = -1;
      let bestDot = 0.25;
      neighbors.forEach((nIdx) => {
        const np = PAD_POSITIONS[nIdx];
        const vx = np.x - curr.x;
        const vz = np.z - curr.z;
        const len = Math.hypot(vx, vz) || 1;
        const dot = (vx * dx + vz * dz) / len;
        if (dot > bestDot) {
          bestDot = dot;
          bestPad = nIdx;
        }
      });
      if (bestPad !== -1) hopToPad(bestPad);
    };

    const spawnStrikeWave = () => {
      const lvl = KALIYA_LEVELS[levelIdxRef.current];
      const busyPads = new Set(telegraphs.map((t) => t.padIdx));

      // Occasionally launch a sweeping ripple wave across 3 outer pads on higher levels
      if (lvl.allowSweep && Math.random() < 0.36 && telegraphs.length === 0) {
        const startOuter = 1 + Math.floor(Math.random() * 6);
        sweepToggle = !sweepToggle;
        const dir = sweepToggle ? 1 : -1;
        playKaliyaWarning();
        for (let k = 0; k < 3; k++) {
          const padIdx = 1 + ((startOuter - 1 + k * dir + 12) % 6);
          telegraphs.push({
            padIdx,
            elapsed: -k * 0.22,
            duration: lvl.telegraphSec,
            serpentIdx: nearestSerpentIdx(padIdx),
            triggered: false,
          });
        }
        return;
      }

      // Standard coordinated lunge targeting 1..maxStrikes pads (always leaving >= 2 safe pads!)
      const desired =
        lvl.minStrikes + Math.floor(Math.random() * (lvl.maxStrikes - lvl.minStrikes + 1));
      const maxAllowed = Math.min(desired, 5 - busyPads.size);
      if (maxAllowed <= 0) return;

      // Bias first target slightly toward Krishna's current pad so the player keeps dancing!
      const chosen: number[] = [];
      const available = [0, 1, 2, 3, 4, 5, 6].filter((p) => !busyPads.has(p));
      if (available.includes(currentPad) && Math.random() < 0.65) {
        chosen.push(currentPad);
      }

      while (chosen.length < maxAllowed) {
        const pool = available.filter((p) => !chosen.includes(p));
        if (pool.length === 0) break;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        chosen.push(pick);
      }

      if (chosen.length > 0) {
        playKaliyaWarning();
        chosen.forEach((padIdx) => {
          telegraphs.push({
            padIdx,
            elapsed: 0,
            duration: lvl.telegraphSec,
            serpentIdx: nearestSerpentIdx(padIdx),
            triggered: false,
          });
          const p = PAD_POSITIONS[padIdx];
          spawnRipple(p.x, p.z, 0xf97316, 0.55, 2.1, lvl.telegraphSec * 0.8);
        });
      }
    };

    const spawnFluteNote = () => {
      const busy = new Set(telegraphs.map((t) => t.padIdx));
      const candidates = [0, 1, 2, 3, 4, 5, 6].filter((p) => p !== currentPad && !busy.has(p));
      if (candidates.length === 0) return;
      const padIdx = candidates[Math.floor(Math.random() * candidates.length)];
      notePadIdx = padIdx;
      const pos = PAD_POSITIONS[padIdx];
      fluteNoteMesh.position.set(pos.x, 0.95, pos.z);
      fluteNoteMesh.visible = true;
      spawnRipple(pos.x, pos.z, 0xfcd34d, 0.4, 1.85, 0.55);
    };

    gameApiRef.current = { loadLevel, hopDirection, resetCamera: () => camRig.reset() };
    loadLevel(levelIdxRef.current, false, true);

    // Swipe anywhere OR quick-tap adjacent lotus pads (early-fire pointermove + touch fallback)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const MIN_SWIPE = 24;
    const MAX_TAP_DIST = 16;
    let gestureActive = false;
    let gestureHandled = false;
    let startX = 0;
    let startY = 0;

    const raycastTap = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const idx = Number(hits[0].object.userData.padIndex);
        if (Number.isFinite(idx)) hopToPad(idx);
      }
    };

    const beginGesture = (x: number, y: number) => {
      if (levelSelectOpenRef.current || phaseRef.current !== 'PLAYING') return;
      gestureActive = true;
      gestureHandled = false;
      startX = x;
      startY = y;
    };
    const moveGesture = (x: number, y: number) => {
      if (!gestureActive || gestureHandled || phaseRef.current !== 'PLAYING') return;
      const dx = x - startX;
      const dy = y - startY;
      if (Math.abs(dx) < MIN_SWIPE && Math.abs(dy) < MIN_SWIPE) return;
      gestureHandled = true;
      hopDirection(dx, dy);
    };
    const endGesture = (x: number, y: number) => {
      if (!gestureActive) return;
      const wasHandled = gestureHandled;
      const dx = x - startX;
      const dy = y - startY;
      gestureActive = false;
      gestureHandled = false;
      if (phaseRef.current !== 'PLAYING' || wasHandled) return;
      if (Math.abs(dx) >= MIN_SWIPE || Math.abs(dy) >= MIN_SWIPE) {
        hopDirection(dx, dy);
      } else if (Math.hypot(dx, dy) < MAX_TAP_DIST) {
        raycastTap(x, y);
      }
    };
    const cancelGesture = () => {
      gestureActive = false;
      gestureHandled = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 2 || e.button === 1 || e.shiftKey || camRig.isTwoFingerActive() || camRig.isOrbitDragging()) return;
      if ((e.target as Element | null)?.closest?.('button')) return;
      if (!gestureActive) beginGesture(e.clientX, e.clientY);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (camRig.isTwoFingerActive() || camRig.isOrbitDragging()) {
        cancelGesture();
        return;
      }
      moveGesture(e.clientX, e.clientY);
    };
    const onPointerUp = (e: PointerEvent) => endGesture(e.clientX, e.clientY);
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length >= 2 || camRig.isTwoFingerActive()) {
        cancelGesture();
        return;
      }
      if ((e.target as Element | null)?.closest?.('button')) return;
      const t = e.touches[0];
      if (t && !gestureActive) beginGesture(t.clientX, t.clientY);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2 || camRig.isTwoFingerActive()) {
        cancelGesture();
        return;
      }
      if (!gestureActive) return;
      e.preventDefault();
      const t = e.touches[0];
      if (t) moveGesture(t.clientX, t.clientY);
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length > 0 || camRig.isTwoFingerActive()) {
        cancelGesture();
        return;
      }
      const t = e.changedTouches[0];
      if (t) endGesture(t.clientX, t.clientY);
      else cancelGesture();
    };

    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', cancelGesture);
    container.addEventListener('touchstart', onTouchStart, { passive: true });
    container.addEventListener('touchmove', onTouchMove, { passive: false });
    container.addEventListener('touchend', onTouchEnd, { passive: true });
    container.addEventListener('touchcancel', cancelGesture, { passive: true });

    const onResize = () => updateFit();
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) renderer.compile(scene, camera);

    const clock = new THREE.Clock();
    let frameId = 0;

    const tick = () => {
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();
      const activePlay = phaseRef.current === 'PLAYING';
      const currLvl = KALIYA_LEVELS[levelIdxRef.current];

      stars.update(elapsed);
      fireflies.update(elapsed, dt);

      // Gentle animated ripples on Yamuna water surface
      const wPos = waterGeo.attributes.position;
      for (let i = 0; i < wPos.count; i++) {
        const wx = wPos.getX(i);
        const wz = wPos.getZ(i);
        const d = Math.hypot(wx, wz);
        wPos.setY(i, waterBaseY[i] + Math.sin(d * 0.9 - elapsed * 2.1) * 0.065 + Math.cos(wx * 0.55 + elapsed * 1.4) * 0.03);
      }
      wPos.needsUpdate = true;

      // Subtle floating motion on lotus pads & highlight Krishna's current pad
      padVisuals.forEach((pv, idx) => {
        pv.group.position.y = Math.sin(elapsed * 2.2 + idx * 0.9) * 0.045;
        if (idx === currentPad) {
          pv.rimMat.color.setHex(0xfcd34d);
          pv.rimMat.opacity = 0.88;
        } else if (ADJACENCY[currentPad].includes(idx) && activePlay) {
          pv.rimMat.color.setHex(0x5eead4);
          pv.rimMat.opacity = 0.52;
        } else {
          pv.rimMat.color.setHex(0x0d9488);
          pv.rimMat.opacity = 0.28;
        }
      });

      buoyLights.forEach((l, i) => {
        l.intensity = 1.35 + Math.sin(elapsed * 4.2 + i * 2) * 0.25;
      });

      // Animate Krishna hop arc or calm articulated breathing idle
      const kRig = krishna.userData.rig as ArticulatedCharacterRig | undefined;
      if (hopAnim) {
        hopAnim.elapsed += dt;
        const t = Math.min(1, hopAnim.elapsed / hopAnim.duration);
        const from = PAD_POSITIONS[hopAnim.fromPad];
        const to = PAD_POSITIONS[hopAnim.toPad];
        const arcY = Math.sin(t * Math.PI) * 1.15;
        krishna.position.set(
          THREE.MathUtils.lerp(from.x, to.x, t),
          0.14 + arcY,
          THREE.MathUtils.lerp(from.z, to.z, t)
        );
        if (kRig) animateArticulatedCharacter(kRig, dt, 1.25, elapsed, 0, false);
        if (t >= 1) hopAnim = null;
      } else {
        const pos = PAD_POSITIONS[currentPad];
        const padY = padVisuals[currentPad]?.group.position.y ?? 0;
        krishna.position.set(pos.x, 0.14 + padY, pos.z);
        if (kRig) animateArticulatedCharacter(kRig, dt, 0, elapsed, 0, false);
      }

      // Spin golden flute note if active
      if (fluteNoteMesh.visible && notePadIdx !== null) {
        fluteNoteMesh.rotation.y += dt * 2.1;
        fluteNoteMesh.position.y = 0.95 + Math.sin(elapsed * 3.6) * 0.12;
      }

      // Animate Kaliya serpent hoods (menacing sway + lunge pullback/strike)
      serpents.forEach((s, i) => {
        serpentLunge[i] = Math.max(0, serpentLunge[i] - dt * 2.6);
        const lunge = serpentLunge[i];
        const sway = Math.sin(elapsed * 1.85 + s.phase) * 0.16;
        const bx = Math.cos(s.baseAngle + sway * 0.12) * (s.baseRadius - lunge * 2.35);
        const bz = Math.sin(s.baseAngle + sway * 0.12) * (s.baseRadius - lunge * 2.35);
        s.root.position.set(bx, -Math.sin(lunge * Math.PI) * 0.45, bz);
        s.root.lookAt(0, 0.3, 0);
        s.headGroup.rotation.x = lunge * 0.45 + Math.sin(elapsed * 2.4 + s.phase) * 0.08;
        s.headGroup.rotation.y = Math.cos(elapsed * 1.5 + s.phase) * 0.18;
        s.eyeMat.emissiveIntensity = 2.4 + lunge * 2.6;
        s.hoodMat.emissive.setHex(lunge > 0.15 ? 0x7f1d1d : 0x042f2e);
      });

      if (activePlay) {
        elapsedLevel += dt;
        const remaining = Math.max(0, currLvl.duration - elapsedLevel);
        setTimeLeft(remaining);

        // Award small steady survival score every second
        const secInt = Math.floor(elapsedLevel);
        if (secInt > lastSurvivalTick) {
          lastSurvivalTick = secInt;
          scoreRef.current += 5;
          setScore(scoreRef.current);
        }

        // Level win!
        if (elapsedLevel >= currLvl.duration) {
          const isFinale = levelIdxRef.current === KALIYA_LEVELS.length - 1;
          const bonus = 200 + currLvl.level * 35 + (isFinale ? 350 : 0);
          scoreRef.current += bonus;
          setScore(scoreRef.current);
          if (scoreRef.current > localBestRef.current) {
            localBestRef.current = scoreRef.current;
            setLocalBest(scoreRef.current);
          }
          resetTelegraphVisuals();
          fluteNoteMesh.visible = false;
          notePadIdx = null;
          playVictoryCelebration();
          const p = PAD_POSITIONS[currentPad];
          spawnBurst(p.x, 1.0, p.z, 44, [0xfcd34d, 0x2dd4bf, 0xf97316, 0xfffbeb]);
          flashCallout(`SURVIVED! +${bonus}`, 'gold');
          const earnedStars = streakRef.current >= 3 ? 3 : streakRef.current >= 1 ? 2 : 1;
          setLastStars(earnedStars);
          onRecordRef.current(bonus, scoreRef.current, currLvl.level, earnedStars);
          const nextPhase: Phase = isFinale ? 'ALL_CLEAR' : 'LEVEL_WIN';
          phaseRef.current = nextPhase;
          setPhase(nextPhase);
        } else {
          // Spawn serpent waves & collectible golden flute notes
          waveTimer -= dt;
          if (waveTimer <= 0) {
            spawnStrikeWave();
            waveTimer = currLvl.cooldownSec * (0.9 + Math.random() * 0.2);
          }

          if (notePadIdx === null) {
            noteTimer -= dt;
            if (noteTimer <= 0) {
              spawnFluteNote();
              noteTimer = 3.8 + Math.random() * 2.2;
            }
          }

          // Advance active telegraph rings & fire strikes
          padVisuals.forEach((pv) => {
            pv.telegraphRing.visible = false;
            pv.fillDisc.visible = false;
          });

          for (let i = telegraphs.length - 1; i >= 0; i--) {
            const tg = telegraphs[i];
            tg.elapsed += dt;
            if (tg.elapsed < 0) continue; // staggered sweep delay

            const pv = padVisuals[tg.padIdx];
            const progress = Math.min(1, tg.elapsed / tg.duration);

            if (!tg.triggered) {
              pv.telegraphRing.visible = true;
              pv.fillDisc.visible = true;
              const pulse = 0.85 + Math.sin(progress * Math.PI * 12) * 0.16;
              pv.telegraphRing.scale.setScalar((1.28 - progress * 0.3) * pulse);
              pv.telegraphMat.color.setHex(progress > 0.72 ? 0xef4444 : 0xf97316);
              pv.telegraphMat.opacity = 0.48 + progress * 0.52;
              pv.fillMat.opacity = 0.14 + progress * 0.42;

              if (tg.elapsed >= tg.duration) {
                tg.triggered = true;
                serpentLunge[tg.serpentIdx] = 1.0;
                const pos = PAD_POSITIONS[tg.padIdx];
                playKaliyaSplash();
                spawnRipple(pos.x, pos.z, 0xef4444, 0.5, 2.8, 0.62);
                spawnBurst(pos.x, 0.28, pos.z, 22, [0x38bdf8, 0xef4444, 0xfb923c, 0x99f6e4]);

                // Hit check!
                if (currentPad === tg.padIdx) {
                  shakeMag = 0.56;
                  setHitFlashKey((k) => k + 1);
                  playCaughtSound();
                  resetTelegraphVisuals();
                  if (scoreRef.current > localBestRef.current) {
                    localBestRef.current = scoreRef.current;
                    setLocalBest(scoreRef.current);
                  }
                  onRecordRef.current(0, scoreRef.current, 0);
                  phaseRef.current = 'GAME_OVER';
                  setPhase('GAME_OVER');
                  break;
                } else {
                  // Near-miss reward if adjacent pad was struck
                  if (ADJACENCY[currentPad].includes(tg.padIdx)) {
                    shakeMag = Math.max(shakeMag, 0.14);
                    scoreRef.current += 10;
                    setScore(scoreRef.current);
                  }
                }
                telegraphs.splice(i, 1);
              }
            }
          }
        }
      }

      // Animate expanding water ripple rings
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.age += dt;
        if (r.age >= r.maxAge) {
          scene.remove(r.mesh);
          r.mat.dispose();
          ripples.splice(i, 1);
          continue;
        }
        const t = r.age / r.maxAge;
        r.mesh.scale.setScalar(THREE.MathUtils.lerp(r.startScale, r.endScale, t));
        r.mat.opacity = Math.max(0, (1 - t) * 0.85);
      }

      // Animate splash/pickup particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          scene.remove(pt.mesh);
          (pt.mesh.material as THREE.Material).dispose();
          particles.splice(i, 1);
          continue;
        }
        pt.vy -= 10.8 * dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.mesh.rotation.x += dt * 4;
        pt.mesh.rotation.y += dt * 4.5;
        (pt.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - pt.life / pt.maxLife);
      }

      // Smooth damped 3D orbit camera gently leaning toward Krishna + micro shake
      camRig.update(dt, 0, 0.25, -0.35, krishna.position.x * 0.18, krishna.position.z * 0.18);
      if (shakeMag > 0.005) {
        shakeMag *= Math.exp(-10 * dt);
        camera.position.x += (Math.random() - 0.5) * shakeMag;
        camera.position.y += (Math.random() - 0.5) * shakeMag;
      }

      if (composer) composer.render();
      else renderer.render(scene, camera);
      frameId = studio.scheduleNext(tick);
    };

    frameId = studio.scheduleNext(tick);

    return () => {
      studio.cancelFrame(frameId);
      if (calloutTimerRef.current !== null) window.clearTimeout(calloutTimerRef.current);
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', cancelGesture);
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('touchend', onTouchEnd);
      container.removeEventListener('touchcancel', cancelGesture);
      window.removeEventListener('resize', onResize);
      camRig.dispose();
      rippleGeo.dispose();
      particleGeo.dispose();
      if (composer) composer.dispose();
      if (bloomPass) bloomPass.dispose();
      glowTex.dispose();
      gameApiRef.current = null;
      studio.dispose();
    };
  }, [flashCallout]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (levelSelectOpenRef.current) return;
      const k = e.key.toLowerCase();
      if (phaseRef.current === 'PLAYING') {
        if (k === 'arrowup' || k === 'w') {
          e.preventDefault();
          gameApiRef.current?.hopDirection(0, -1);
        } else if (k === 'arrowdown' || k === 's') {
          e.preventDefault();
          gameApiRef.current?.hopDirection(0, 1);
        } else if (k === 'arrowleft' || k === 'a') {
          e.preventDefault();
          gameApiRef.current?.hopDirection(-1, 0);
        } else if (k === 'arrowright' || k === 'd') {
          e.preventDefault();
          gameApiRef.current?.hopDirection(1, 0);
        }
      } else if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        if (phaseRef.current === 'IDLE') startLevel(levelIdxRef.current, true);
        else if (phaseRef.current === 'GAME_OVER') startLevel(levelIdxRef.current, true);
        else if (phaseRef.current === 'LEVEL_WIN') startLevel(levelIdxRef.current + 1, false);
        else if (phaseRef.current === 'ALL_CLEAR') startLevel(0, true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [startLevel]);

  const currentLevel = KALIYA_LEVELS[levelIdx];
  const survivalProgress = Math.max(0, Math.min(1, 1 - timeLeft / currentLevel.duration));
  const multiplier = getComboMult(streak);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#08132e] flex flex-col">
      {/* Slim Non-Overlapping Top Bar with integrated Survival Progress Bar */}
      <div className="relative z-20 shrink-0">
        <GameHeader
          compact
          title="Kaliya Dodge 3D"
          hint={`${currentLevel.title} · Tap pad, swipe, or WASD/Arrows`}
          statLabel="Survive"
          statValue={`${timeLeft.toFixed(1)}s`}
          secondaryLabel="Level"
          secondaryValue={`${currentLevel.level} / ${KALIYA_LEVELS.length}`}
          makhanDrops={makhanDrops}
          playerName={playerName}
          muted={muted}
          onToggleMute={onToggleMute}
          sfxMuted={sfxMuted}
          onToggleSfx={onToggleSfx}
          onSwitchPlayer={onSwitchPlayer}
          onOpenLeaderboard={onOpenLeaderboard}
          onOpenLevels={() => setLevelSelectOpen(true)}
          onBack={onBack}
          progress={phase === 'PLAYING' ? survivalProgress : phase === 'LEVEL_WIN' || phase === 'ALL_CLEAR' ? 1 : 0}
        />
      </div>

      {/* Unobstructed 3D Yamuna River Arena */}
      <div className="relative flex-1 min-h-0 touch-none select-none">
        <div ref={mountRef} className="absolute inset-0 z-0" />

        {/* Reset 3D Camera & Controls Cheat-Sheet */}
        <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playButtonTap();
              gameApiRef.current?.resetCamera();
            }}
            title="Reset camera (R)"
            aria-label="Reset camera"
            className="arcade-btn arcade-btn-ghost flex h-8 w-8 items-center justify-center rounded-full bg-[#0d1730]/85 text-amber-200/90 hover:text-amber-100"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
          </button>
          <ControlsCheatSheet
            title="Kaliya Dodge"
            hints={[
              { keys: 'WASD / Arrows', action: 'Hop lotus pad' },
              { keys: 'Tap / Swipe', action: 'Jump pads' },
              { keys: 'Drag / Q·E', action: 'Orbit camera' },
              { keys: 'Scroll / Pinch', action: 'Zoom' },
              { keys: 'R', action: 'Reset camera' },
            ]}
          />
        </div>

        {/* Brief red flash on serpent strike */}
        {hitFlashKey > 0 && (
          <div
            key={`hit-flash-${hitFlashKey}`}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 bg-red-600/45 animate-caught-flash"
          />
        )}

        {/* Floating Feedback Callout */}
        {callout && (
          <div
            key={`callout-${callout.id}`}
            className={`pointer-events-none absolute left-1/2 top-8 z-20 font-display text-2xl sm:text-3xl font-bold whitespace-nowrap drop-shadow-[0_2px_16px_rgba(0,0,0,0.95)] animate-callout ${
              callout.tone === 'gold'
                ? 'text-amber-200'
                : callout.tone === 'teal'
                ? 'text-teal-200'
                : 'text-red-300'
            }`}
          >
            {callout.text}
          </div>
        )}

        {/* Compact Bottom Dock */}
        <div className="safe-bottom-bar safe-x absolute inset-x-0 bottom-0 z-10 w-full px-3 flex flex-col items-center gap-2 pointer-events-none">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 sm:gap-4 rounded-xl border border-amber-300/30 bg-[#131238]/92 px-4 py-2.5 shadow-2xl">
            <span className="text-xs text-cream-muted tabular-nums">
              Score: <strong className="text-amber-300">{score}</strong>
              {multiplier > 1 && (
                <span className="ml-2 text-teal-300 font-semibold">x{multiplier}</span>
              )}
            </span>

            {phase === 'IDLE' ? (
              <button
                type="button"
                onClick={() => startLevel(levelIdx, true)}
                className="arcade-btn arcade-btn-gold inline-flex items-center gap-2 rounded-lg px-6 py-2 text-sm font-semibold min-h-[42px]"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Play Level {currentLevel.level}</span>
              </button>
            ) : (
              <span className="text-xs font-medium text-teal-200/90 tabular-nums">
                {phase === 'PLAYING' ? 'Tap pad, swipe, or WASD / Arrows' : currentLevel.title}
              </span>
            )}

            <span className="text-xs text-cream-muted tabular-nums">
              Best: <strong className="text-cream">{localBest}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Level Win / Finale / Game Over Modal with top-right close "X" */}
      {(phase === 'LEVEL_WIN' || phase === 'ALL_CLEAR' || phase === 'GAME_OVER') && !resultDismissed && (
        <div className="safe-modal fixed inset-0 z-30 flex items-center justify-center bg-[#0c061d]/75">
          <div
            className={`safe-modal-panel relative animate-pop-in w-full max-w-[330px] rounded-2xl border p-6 text-center shadow-2xl ${
              phase === 'GAME_OVER'
                ? 'border-red-400/45 bg-[#2a0f24]'
                : phase === 'ALL_CLEAR'
                ? 'border-teal-300/65 bg-[#122638]'
                : 'border-amber-300/45 bg-[#1e1244]'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                playButtonTap();
                setResultDismissed(true);
              }}
              aria-label="Close result popup"
              title="Close"
              className="arcade-btn arcade-btn-ghost absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-lg text-cream-muted hover:text-cream"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <h2 className="font-display text-2xl font-bold text-cream">
              {phase === 'GAME_OVER'
                ? 'Kaliya Struck!'
                : phase === 'ALL_CLEAR'
                ? 'Yamuna Champion!'
                : 'River Survived!'}
            </h2>
            {(phase === 'LEVEL_WIN' || phase === 'ALL_CLEAR') && (
              <div className="mt-2 flex flex-col items-center gap-2">
                <StarRating stars={lastStars} size="lg" />
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/65 bg-gradient-to-r from-amber-500/20 to-yellow-500/15 px-3 py-1 text-xs font-bold text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.3)]">
                  <Droplets className="h-3.5 w-3.5 text-amber-300 fill-amber-400/80" aria-hidden="true" />
                  <span>+{LEVEL_CLEAR_DROPS_REWARD} Golden Makhan Drops</span>
                </div>
              </div>
            )}
            <p className="mt-1.5 text-sm text-cream-muted tabular-nums">
              {phase === 'GAME_OVER'
                ? `Caught with ${timeLeft.toFixed(1)}s left on Level ${currentLevel.level}.`
                : phase === 'ALL_CLEAR'
                ? `All 10 Yamuna rounds survived! Total ${score} pts`
                : `${currentLevel.title} cleared (${currentLevel.duration}s) · ${score} pts`}
            </p>
            <p className="mt-1 text-xs text-amber-200 tabular-nums">Best: {localBest} pts</p>
            <div className="mt-5 flex flex-col gap-2.5">
              {phase === 'LEVEL_WIN' && (
                <button
                  type="button"
                  onClick={() => startLevel(levelIdx + 1, false)}
                  className="arcade-btn arcade-btn-gold w-full rounded-lg px-4 py-2.5 text-sm font-semibold min-h-[44px]"
                >
                  Next Level
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (phase === 'ALL_CLEAR') startLevel(0, true);
                  else startLevel(levelIdx, true);
                }}
                className={`arcade-btn w-full rounded-lg px-4 py-2.5 text-sm font-semibold min-h-[44px] ${
                  phase === 'LEVEL_WIN' ? 'arcade-btn-ghost' : 'arcade-btn-gold'
                }`}
              >
                {phase === 'GAME_OVER'
                  ? 'Try Again'
                  : phase === 'LEVEL_WIN'
                  ? 'Replay Level'
                  : 'Play Again'}
              </button>
              {(phase === 'LEVEL_WIN' || phase === 'ALL_CLEAR') && (
                <ShareScoreButton
                  className="w-full"
                  label="Share on WhatsApp"
                  payload={{
                    kind: 'level',
                    playerName,
                    gameTitle: 'Kaliya Dodge 3D',
                    level: currentLevel.level,
                    score,
                    stars: lastStars,
                    totalStars: Math.max(countGameStars(levelStars), lastStars),
                    festivalScore: festivalScore || score,
                    allClear: phase === 'ALL_CLEAR',
                  }}
                />
              )}
              <button
                type="button"
                onClick={() => {
                  playButtonTap();
                  onOpenLeaderboard();
                }}
                className="arcade-btn arcade-btn-ghost inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-amber-200 min-h-[38px]"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span>View Leaderboard</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {levelSelectOpen && (
        <LevelSelectModal
          gameTitle="Kaliya Dodge 3D"
          entries={KALIYA_LEVEL_ENTRIES}
          currentLevelIdx={levelIdx}
          levelsCleared={levelsCleared}
          levelStars={levelStars}
          onSelect={(idx) => previewLevel(idx)}
          onClose={() => setLevelSelectOpen(false)}
        />
      )}
    </div>
  );
}
