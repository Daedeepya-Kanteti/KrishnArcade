// Game 2: Bansuri Echo 3D — Floating Low-Poly Lotus Mandala over a Reflective Courtyard Pool.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Trophy, X } from 'lucide-react';
import { GameHeader } from '../components/GameHeader';
import { LevelSelectModal } from '../components/LevelSelectModal';
import {
  createCourtyardRenderer,
  createFloatingFireflies,
  createGlowSpriteTexture,
  createLanternPillar,
  createTwinklingStars,
} from '../three/sceneUtils';
import {
  playButtonTap,
  playCaughtSound,
  playFluteNote,
  playVictoryCelebration,
} from '../utils/sound';

type Phase = 'IDLE' | 'PLAYING_SEQ' | 'USER_TURN' | 'LEVEL_WIN' | 'ALL_CLEAR' | 'GAME_OVER';

interface BansuriLevel {
  level: number;
  title: string;
  notes: number[];
  stepMs: number;
}

// 10 soothing Raag Bhupali / Mohanam melodic phrases (2 notes -> 11 notes)
const BANSURI_LEVELS: BansuriLevel[] = [
  { level: 1, title: 'First Breath', notes: [0, 1], stepMs: 760 },
  { level: 2, title: 'Morning Ripple', notes: [0, 1, 2], stepMs: 720 },
  { level: 3, title: 'Flute Call', notes: [0, 1, 2, 3], stepMs: 680 },
  { level: 4, title: 'Lotus Sway', notes: [2, 3, 4, 3, 2], stepMs: 640 },
  { level: 5, title: 'Gokul Breeze', notes: [0, 2, 3, 2, 1, 0], stepMs: 605 },
  { level: 6, title: 'Yamuna Shimmer', notes: [1, 2, 3, 4, 3, 2, 1], stepMs: 570 },
  { level: 7, title: 'Peacock Dance', notes: [0, 1, 2, 3, 4, 3, 2, 0], stepMs: 535 },
  { level: 8, title: 'Moonlit Raag', notes: [4, 3, 2, 3, 4, 3, 2, 1, 0], stepMs: 500 },
  { level: 9, title: 'Starlit Echo', notes: [0, 2, 1, 3, 2, 4, 3, 2, 1, 0], stepMs: 470 },
  { level: 10, title: 'Bhupali Finale', notes: [0, 1, 2, 3, 4, 3, 4, 3, 2, 1, 0], stepMs: 440 },
];

const BANSURI_LEVEL_ENTRIES = BANSURI_LEVELS.map((l) => ({
  level: l.level,
  title: l.title,
  meta: `${l.notes.length} notes`,
}));

interface PetalMeta {
  index: number;
  label: string;
  keyHint: string;
  color: number;
  emissive: number;
  cssColor: string;
}

const PETALS: PetalMeta[] = [
  { index: 0, label: 'Sa', keyHint: '1', color: 0xf59e0b, emissive: 0xfbbf24, cssColor: '#F59E0B' },
  { index: 1, label: 'Re', keyHint: '2', color: 0x0d9488, emissive: 0x2dd4bf, cssColor: '#14B8A6' },
  { index: 2, label: 'Ga', keyHint: '3', color: 0xea580c, emissive: 0xfb923c, cssColor: '#EA580C' },
  { index: 3, label: 'Pa', keyHint: '4', color: 0xdb2777, emissive: 0xf472b6, cssColor: '#DB2777' },
  { index: 4, label: 'Dha', keyHint: '5', color: 0x6366f1, emissive: 0x818cf8, cssColor: '#6366F1' },
];

interface Ripple3D {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  startScale: number;
}

interface Spark3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

function createLotusPetalGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.72, 0.55, 0.58, 1.38);
  shape.quadraticCurveTo(0.24, 1.88, 0, 2.15);
  shape.quadraticCurveTo(-0.24, 1.88, -0.58, 1.38);
  shape.quadraticCurveTo(-0.72, 0.55, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

interface BansuriEchoProps {
  playerName: string;
  bestStreak: number;
  levelsCleared: number;
  muted: boolean;
  onToggleMute: () => void;
  onBack: () => void;
  onSwitchPlayer: () => void;
  onOpenLeaderboard: () => void;
  onRecordRound: (
    deltaScore: number,
    streak: number,
    levelCleared: number,
    runScore: number
  ) => void;
}

export function BansuriEcho({
  playerName,
  bestStreak,
  levelsCleared,
  muted,
  onToggleMute,
  onBack,
  onSwitchPlayer,
  onOpenLeaderboard,
  onRecordRound,
}: BansuriEchoProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [levelIdx, setLevelIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>('IDLE');
  const [resultDismissed, setResultDismissed] = useState(false);

  useEffect(() => {
    setResultDismissed(false);
  }, [phase, levelIdx]);
  const [levelSelectOpen, setLevelSelectOpen] = useState(false);
  const [userStep, setUserStep] = useState(0);
  const [streak, setStreak] = useState(0);
  const [localBest, setLocalBest] = useState(bestStreak);
  const [runScore, setRunScore] = useState(0);
  const [lastEarned, setLastEarned] = useState(0);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [callout, setCallout] = useState<{ id: number; text: string; tone: 'gold' | 'red' } | null>(null);

  const levelIdxRef = useRef(0);
  const phaseRef = useRef<Phase>('IDLE');
  const levelSelectOpenRef = useRef(false);
  const sequenceRef = useRef<number[]>(BANSURI_LEVELS[0].notes);
  const userStepRef = useRef(0);
  const runScoreRef = useRef(0);
  const localBestRef = useRef(bestStreak);
  const timersRef = useRef<number[]>([]);
  const calloutTimerRef = useRef<number | null>(null);
  const activeEnergyRef = useRef<number[]>([0, 0, 0, 0, 0]);
  const hoveredIdxRef = useRef<number | null>(null);
  const shakeMagRef = useRef(0);

  const onRecordRef = useRef(onRecordRound);
  useEffect(() => {
    onRecordRef.current = onRecordRound;
  }, [onRecordRound]);

  useEffect(() => {
    setLocalBest(bestStreak);
    localBestRef.current = bestStreak;
  }, [bestStreak]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    levelSelectOpenRef.current = levelSelectOpen;
  }, [levelSelectOpen]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  const showCallout = useCallback((text: string, tone: 'gold' | 'red' = 'gold') => {
    setCallout({ id: Date.now() + Math.random(), text, tone });
    if (calloutTimerRef.current !== null) window.clearTimeout(calloutTimerRef.current);
    calloutTimerRef.current = window.setTimeout(() => setCallout(null), 960);
  }, []);

  const sceneApiRef = useRef<{
    triggerPetalFx: (idx: number) => void;
    spawnWinBurst: (isFinale?: boolean) => void;
  } | null>(null);

  const playLevel = useCallback(
    (idx: number) => {
      clearTimers();
      const lvl = BANSURI_LEVELS[idx];
      levelIdxRef.current = idx;
      sequenceRef.current = lvl.notes;
      setLevelIdx(idx);
      setLevelSelectOpen(false);
      phaseRef.current = 'PLAYING_SEQ';
      setPhase('PLAYING_SEQ');
      userStepRef.current = 0;
      setUserStep(0);

      const stepMs = lvl.stepMs;
      const noteOnMs = Math.max(260, stepMs - 165);

      lvl.notes.forEach((petalIdx, i) => {
        const startDelay = 420 + i * stepMs;
        schedule(() => {
          setActiveIdx(petalIdx);
          activeEnergyRef.current[petalIdx] = 1.0;
          sceneApiRef.current?.triggerPetalFx(petalIdx);
          playFluteNote(petalIdx, noteOnMs / 1000 + 0.16);
        }, startDelay);
        schedule(() => {
          setActiveIdx((c) => (c === petalIdx ? null : c));
        }, startDelay + noteOnMs);
      });

      schedule(() => {
        setActiveIdx(null);
        phaseRef.current = 'USER_TURN';
        setPhase('USER_TURN');
      }, 420 + lvl.notes.length * stepMs + 140);
    },
    [clearTimers, schedule]
  );

  const startLevel = useCallback(
    (idx: number, resetRunScore = false) => {
      playButtonTap();
      if (resetRunScore) {
        runScoreRef.current = 0;
        setRunScore(0);
        setStreak(0);
      }
      playLevel(idx);
    },
    [playLevel]
  );

  const handlePetalInput = useCallback(
    (petalIdx: number) => {
      if (levelSelectOpenRef.current) return;
      const currPhase = phaseRef.current;
      if (currPhase === 'IDLE') {
        setActiveIdx(petalIdx);
        activeEnergyRef.current[petalIdx] = 1.0;
        sceneApiRef.current?.triggerPetalFx(petalIdx);
        playFluteNote(petalIdx, 0.48);
        schedule(() => setActiveIdx((c) => (c === petalIdx ? null : c)), 250);
        return;
      }
      if (currPhase !== 'USER_TURN') return;

      setActiveIdx(petalIdx);
      activeEnergyRef.current[petalIdx] = 1.0;
      sceneApiRef.current?.triggerPetalFx(petalIdx);
      playFluteNote(petalIdx, 0.44);
      schedule(() => setActiveIdx((c) => (c === petalIdx ? null : c)), 220);

      const seq = sequenceRef.current;
      if (petalIdx !== seq[userStepRef.current]) {
        clearTimers();
        shakeMagRef.current = 0.24;
        playCaughtSound();
        showCallout('Melody broken!', 'red');
        onRecordRef.current(0, streak, levelIdxRef.current, runScoreRef.current);
        phaseRef.current = 'GAME_OVER';
        setPhase('GAME_OVER');
        return;
      }

      const nextStep = userStepRef.current + 1;
      if (nextStep < seq.length) {
        userStepRef.current = nextStep;
        setUserStep(nextStep);
        if (nextStep >= 2) {
          showCallout(`+${nextStep * 5} ${PETALS[petalIdx].label}!`, 'gold');
        }
        return;
      }

      // Completed the level melody!
      const lvl = BANSURI_LEVELS[levelIdxRef.current];
      const isFinale = levelIdxRef.current === BANSURI_LEVELS.length - 1;
      const noteCount = lvl.notes.length;
      const earned = 60 + lvl.level * 25 + noteCount * 15 + (isFinale ? 250 : 0);
      const nextTotal = runScoreRef.current + earned;
      runScoreRef.current = nextTotal;
      setStreak(noteCount);
      setLastEarned(earned);
      setRunScore(nextTotal);
      if (noteCount > localBestRef.current) {
        localBestRef.current = noteCount;
        setLocalBest(noteCount);
      }

      shakeMagRef.current = isFinale ? 0.34 : 0.16;
      showCallout(isFinale ? `RAAG MASTER! +${earned}` : `PERFECT! +${earned}`, 'gold');
      sceneApiRef.current?.spawnWinBurst(isFinale);
      if (isFinale) {
        schedule(() => sceneApiRef.current?.spawnWinBurst(true), 320);
      }
      schedule(() => playVictoryCelebration(), 100);
      onRecordRef.current(earned, noteCount, lvl.level, nextTotal);

      const nextPhase: Phase = isFinale ? 'ALL_CLEAR' : 'LEVEL_WIN';
      phaseRef.current = nextPhase;
      setPhase(nextPhase);
    },
    [clearTimers, schedule, showCallout, streak]
  );

  // Mount isolated Three.js 3D Floating Lotus Mandala over reflective moonlit pool
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const FOG_COLOR = 0x070a20;
    const studio = createCourtyardRenderer(container, FOG_COLOR, 0.044);
    const { renderer, scene, isSoftwareGl } = studio;

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene.environmentIntensity = 0.25;

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    const baseCam = new THREE.Vector3(0, 6.7, 6.6);
    const lookTarget = new THREE.Vector3(0, 0.18, 0.12);

    // Hardware-WebGL bloom pass for glowing lotus petals, flute, lanterns & diyas
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.5, 0.55, 0.78);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    const updateFit = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      studio.resize(w, h, camera);
      if (composer) composer.setSize(w, h);
      if (bloomPass) bloomPass.resolution.set(w, h);
      const aspect = w / h;
      const pull = aspect < 1.15 ? 1.15 / Math.max(0.55, aspect) : 1.0;
      baseCam.set(0, 6.7 * pull, 6.6 * pull);
      camera.position.copy(baseCam);
      camera.lookAt(lookTarget);
    };
    updateFit();

    // Moody midnight-indigo lighting + cool moonlight + warm lantern & flute PointLights
    const hemi = new THREE.HemisphereLight(0x4f68c8, 0x1e1130, 0.28);
    scene.add(hemi);

    const moonKey = new THREE.DirectionalLight(0xa5bfff, 0.92);
    moonKey.position.set(-7, 13, 6);
    if (!isSoftwareGl) {
      moonKey.castShadow = true;
      moonKey.shadow.mapSize.width = 2048;
      moonKey.shadow.mapSize.height = 2048;
      moonKey.shadow.camera.near = 1;
      moonKey.shadow.camera.far = 36;
      moonKey.shadow.camera.left = -9;
      moonKey.shadow.camera.right = 9;
      moonKey.shadow.camera.top = 9;
      moonKey.shadow.camera.bottom = -9;
      moonKey.shadow.bias = -0.0005;
      moonKey.shadow.normalBias = 0.02;
    }
    scene.add(moonKey);

    const rimLight = new THREE.DirectionalLight(0x2dd4bf, 0.48);
    rimLight.position.set(7, 5, -7);
    scene.add(rimLight);

    const stars = createTwinklingStars(scene, 180, 15, 36);
    const fireflies = createFloatingFireflies(scene, 34, 7.2, 0.4, 3.8, 7.2);
    const glowTex = createGlowSpriteTexture();

    // Dark reflective courtyard pool water surface
    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(6.9, 40),
      new THREE.MeshStandardMaterial({
        color: 0x071b2d,
        roughness: 0.1,
        metalness: 0.72,
        emissive: 0x041524,
        emissiveIntensity: 0.35,
      })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = -0.55;
    pool.receiveShadow = true;
    scene.add(pool);

    // Stepped circular sandstone pool rim
    const rimStone = new THREE.Mesh(
      new THREE.TorusGeometry(6.95, 0.36, 8, 40),
      new THREE.MeshStandardMaterial({
        color: 0x7c4e2f,
        roughness: 0.85,
        metalness: 0.08,
        flatShading: true,
      })
    );
    rimStone.rotation.x = Math.PI / 2;
    rimStone.position.y = -0.42;
    rimStone.receiveShadow = true;
    scene.add(rimStone);

    // Outer twilight terrace fading smoothly into deep fog
    const outerFloor = new THREE.Mesh(
      new THREE.RingGeometry(7.0, 42, 36),
      new THREE.MeshStandardMaterial({ color: 0x090b22, roughness: 0.95 })
    );
    outerFloor.rotation.x = -Math.PI / 2;
    outerFloor.position.y = -0.58;
    scene.add(outerFloor);

    // 4 Glowing lantern pillars with warm PointLights & additive halo sprites
    const lanternLights: Array<{ light: THREE.PointLight; sprite: THREE.Sprite; phase: number }> = [];
    [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach((a, i) => {
      const lx = Math.cos(a + Math.PI / 4) * 7.15;
      const lz = Math.sin(a + Math.PI / 4) * 7.15;
      const p = createLanternPillar(2.35, false);
      p.position.set(lx, -0.55, lz);
      scene.add(p);

      const light = new THREE.PointLight(0xffb454, 4.6, 13, 1.8);
      light.position.set(lx, 1.7, lz);
      scene.add(light);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xffc66b,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.position.set(lx, 1.7, lz);
      halo.scale.set(2.3, 2.3, 1);
      scene.add(halo);
      lanternLights.push({ light, sprite: halo, phase: i * 1.7 });
    });

    // 8 floating oil diyas ringing the pool rim
    const diyaHaloSprites: Array<{ sprite: THREE.Sprite; phase: number }> = [];
    const diyaGeo = new THREE.CylinderGeometry(0.14, 0.08, 0.09, 7);
    const diyaMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.78, flatShading: true });
    const flameGeo = new THREE.ConeGeometry(0.055, 0.14, 5);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const dx = Math.cos(a) * 6.95;
      const dz = Math.sin(a) * 6.95;
      const bowl = new THREE.Mesh(diyaGeo, diyaMat);
      bowl.position.set(dx, -0.1, dz);
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(dx, 0.02, dz);
      scene.add(bowl, flame);

      const hs = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xfb923c,
          transparent: true,
          opacity: 0.7,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      hs.position.set(dx, 0.08, dz);
      hs.scale.set(0.88, 0.88, 1);
      scene.add(hs);
      diyaHaloSprites.push({ sprite: hs, phase: i * 0.9 });
    }

    // Floating golden lotus ring base
    const mandalaGroup = new THREE.Group();
    scene.add(mandalaGroup);

    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.25,
      metalness: 0.85,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      flatShading: true,
    });
    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.09, 8, 28), ringMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.02;
    mandalaGroup.add(baseRing);

    const outerHaloRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.45, 0.048, 6, 36),
      new THREE.MeshStandardMaterial({
        color: 0x2dd4bf,
        emissive: 0x14b8a6,
        emissiveIntensity: 0.9,
        roughness: 0.28,
      })
    );
    outerHaloRing.rotation.x = Math.PI / 2;
    outerHaloRing.position.y = -0.45;
    scene.add(outerHaloRing);

    // Central golden lotus medallion + hovering low-poly Bansuri flute with warm halo
    const centerPod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 0.72, 0.26, 10),
      new THREE.MeshStandardMaterial({
        color: 0x1e1442,
        roughness: 0.42,
        metalness: 0.45,
        flatShading: true,
      })
    );
    centerPod.position.y = 0.04;
    mandalaGroup.add(centerPod);

    const centerRim = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.06, 6, 16), ringMat);
    centerRim.rotation.x = Math.PI / 2;
    centerRim.position.y = 0.16;
    mandalaGroup.add(centerRim);

    const fluteLight = new THREE.PointLight(0xfcd34d, 4.2, 10, 1.8);
    fluteLight.position.set(0, 1.25, 0);
    mandalaGroup.add(fluteLight);

    const fluteHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xfcd34d,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    fluteHalo.position.set(0, 0.66, 0);
    fluteHalo.scale.set(2.4, 2.4, 1);
    mandalaGroup.add(fluteHalo);

    const fluteGroup = new THREE.Group();
    fluteGroup.position.y = 0.66;
    const bambooMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.52,
      roughness: 0.3,
      metalness: 0.4,
      flatShading: true,
    });
    const fluteShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 1.5, 8), bambooMat);
    fluteShaft.rotation.z = Math.PI / 2;
    fluteGroup.add(fluteShaft);
    const bandA = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 5, 8), ringMat);
    bandA.rotation.y = Math.PI / 2;
    bandA.position.x = -0.46;
    const bandB = bandA.clone();
    bandB.position.x = 0.46;
    fluteGroup.add(bandA, bandB);
    fluteGroup.rotation.z = 0.22;
    mandalaGroup.add(fluteGroup);

    // 5 Sculpted Low-Poly Interactive Lotus Petals with additive glow halos
    const petalGeo = createLotusPetalGeometry();
    const petalMeshes: THREE.Mesh[] = [];
    const petalPivots: THREE.Group[] = [];
    const petalMats: THREE.MeshStandardMaterial[] = [];
    const petalHalos: THREE.Sprite[] = [];

    PETALS.forEach((p, i) => {
      const angle = (i / 5) * Math.PI * 2;
      const pivot = new THREE.Group();
      pivot.position.set(Math.sin(angle) * 0.96, 0.06, -Math.cos(angle) * 0.96);
      pivot.rotation.y = -angle;

      const mat = new THREE.MeshStandardMaterial({
        color: p.color,
        emissive: p.emissive,
        emissiveIntensity: 0.3,
        roughness: 0.34,
        metalness: 0.22,
        flatShading: true,
      });

      const mesh = new THREE.Mesh(petalGeo, mat);
      mesh.rotation.y = Math.PI;
      mesh.castShadow = true;
      mesh.userData = { petalIndex: i };
      pivot.add(mesh);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: p.emissive,
          transparent: true,
          opacity: 0.32,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.position.set(0, 0.35, -1.15);
      halo.scale.set(2.2, 2.2, 1);
      pivot.add(halo);

      mandalaGroup.add(pivot);
      petalPivots.push(pivot);
      petalMeshes.push(mesh);
      petalMats.push(mat);
      petalHalos.push(halo);
    });

    // Dynamic ripple rings & golden spark particles
    const ripples: Ripple3D[] = [];
    const sparks: Spark3D[] = [];
    const rippleGeo = new THREE.RingGeometry(0.85, 1.0, 28);
    rippleGeo.rotateX(-Math.PI / 2);
    const sparkGeo = new THREE.OctahedronGeometry(0.08, 0);

    const spawnRipple = (x: number, z: number, colorHex: number, startScale = 0.55) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const r = new THREE.Mesh(rippleGeo, mat);
      r.position.set(x, -0.49, z);
      r.scale.setScalar(startScale);
      scene.add(r);
      ripples.push({ mesh: r, life: 0, maxLife: 0.9, startScale });
    };

    const spawnSparks = (x: number, y: number, z: number, count: number, colorHex: number) => {
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xfffbeb : colorHex,
          transparent: true,
          opacity: 1,
        });
        const m = new THREE.Mesh(sparkGeo, mat);
        m.position.set(x, y, z);
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const sp = 1.0 + Math.random() * 2.2;
        scene.add(m);
        sparks.push({
          mesh: m,
          vx: Math.cos(a) * sp,
          vy: 1.5 + Math.random() * 2.4,
          vz: Math.sin(a) * sp,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.4,
        });
      }
    };

    sceneApiRef.current = {
      triggerPetalFx: (idx: number) => {
        const a = (idx / 5) * Math.PI * 2;
        const px = Math.sin(a) * 2.0;
        const pz = -Math.cos(a) * 2.0;
        spawnRipple(px, pz, 0xfcd34d, 0.5);
        spawnRipple(px, pz, PETALS[idx].emissive, 0.35);
        spawnSparks(px, 0.6, pz, 12, PETALS[idx].emissive);
      },
      spawnWinBurst: (isFinale = false) => {
        spawnRipple(0, 0, 0xfcd34d, 1.4);
        if (isFinale) {
          spawnRipple(0, 0, 0x2dd4bf, 0.9);
          spawnRipple(0, 0, 0xf472b6, 0.6);
          spawnSparks(0, 0.8, 0, 62, 0xfcd34d);
          spawnSparks(0, 1.1, 0, 32, 0x2dd4bf);
        } else {
          spawnSparks(0, 0.7, 0, 40, 0xfcd34d);
          spawnSparks(0, 0.9, 0, 16, 0xfb923c);
        }
      },
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const getHitPetal = (clientX: number, clientY: number): number | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(petalMeshes, false);
      if (hits.length === 0) return null;
      return hits[0].object.userData.petalIndex as number;
    };

    const onPointerDown = (e: PointerEvent) => {
      const idx = getHitPetal(e.clientX, e.clientY);
      if (idx !== null) handlePetalInput(idx);
    };

    const onPointerMove = (e: PointerEvent) => {
      const idx = getHitPetal(e.clientX, e.clientY);
      hoveredIdxRef.current = idx;
      renderer.domElement.style.cursor = idx !== null ? 'pointer' : 'default';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    const onResize = () => updateFit();
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) renderer.compile(scene, camera);

    const clock = new THREE.Clock();
    let frameId = 0;

    const tick = () => {
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      stars.update(elapsed);
      fireflies.update(elapsed, dt);

      mandalaGroup.position.y = Math.sin(elapsed * 1.4) * 0.08;
      fluteGroup.rotation.y = elapsed * 0.8;
      fluteGroup.position.y = 0.66 + Math.sin(elapsed * 2.1) * 0.09;
      fluteLight.intensity = 3.9 + Math.sin(elapsed * 2.6) * 0.7;
      const fhScale = 2.25 + Math.sin(elapsed * 2.2) * 0.25;
      fluteHalo.scale.set(fhScale, fhScale, 1);

      lanternLights.forEach((l) => {
        const flick = 1 + Math.sin(elapsed * 3.8 + l.phase) * 0.1 + Math.cos(elapsed * 7.1 + l.phase) * 0.04;
        l.light.intensity = 4.6 * flick;
        l.sprite.scale.setScalar(2.3 * flick);
      });
      diyaHaloSprites.forEach((d) => {
        const f = 0.84 + Math.sin(elapsed * 5.2 + d.phase) * 0.14;
        d.sprite.scale.setScalar(f);
      });

      for (let i = 0; i < 5; i++) {
        activeEnergyRef.current[i] = Math.max(0, activeEnergyRef.current[i] - dt * 2.2);
        const e = activeEnergyRef.current[i];
        const hoverLift = hoveredIdxRef.current === i && phaseRef.current !== 'PLAYING_SEQ' ? 0.14 : 0;

        petalPivots[i].position.y = THREE.MathUtils.damp(
          petalPivots[i].position.y,
          0.06 + e * 0.56 + hoverLift,
          14,
          dt
        );
        petalMeshes[i].rotation.x = THREE.MathUtils.damp(
          petalMeshes[i].rotation.x,
          -e * 0.28 - (hoverLift > 0 ? 0.08 : 0),
          12,
          dt
        );
        petalMats[i].emissiveIntensity = 0.3 + e * 2.2 + (hoverLift > 0 ? 0.45 : 0);
        const hs = 1.9 + e * 1.45 + (hoverLift > 0 ? 0.45 : 0);
        petalHalos[i].scale.set(hs, hs, 1);
        (petalHalos[i].material as THREE.SpriteMaterial).opacity = Math.min(
          0.95,
          0.26 + e * 0.65 + (hoverLift > 0 ? 0.16 : 0)
        );
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.life += dt;
        if (r.life >= r.maxLife) {
          scene.remove(r.mesh);
          (r.mesh.material as THREE.Material).dispose();
          ripples.splice(i, 1);
          continue;
        }
        const t = r.life / r.maxLife;
        r.mesh.scale.setScalar(r.startScale + t * 2.6);
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.88;
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          scene.remove(s.mesh);
          (s.mesh.material as THREE.Material).dispose();
          sparks.splice(i, 1);
          continue;
        }
        s.vy -= 1.8 * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += s.vy * dt;
        s.mesh.position.z += s.vz * dt;
        const t = 1 - s.life / s.maxLife;
        s.mesh.scale.setScalar(t);
        (s.mesh.material as THREE.MeshBasicMaterial).opacity = t;
      }

      if (shakeMagRef.current > 0.004) {
        shakeMagRef.current *= Math.exp(-10 * dt);
        camera.position.set(
          baseCam.x + (Math.random() - 0.5) * shakeMagRef.current,
          baseCam.y + (Math.random() - 0.5) * shakeMagRef.current,
          baseCam.z
        );
      } else {
        camera.position.copy(baseCam);
      }
      camera.lookAt(lookTarget);

      if (composer) composer.render();
      else renderer.render(scene, camera);
      frameId = studio.scheduleNext(tick);
    };

    frameId = studio.scheduleNext(tick);

    return () => {
      studio.cancelFrame(frameId);
      clearTimers();
      if (calloutTimerRef.current !== null) window.clearTimeout(calloutTimerRef.current);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      ripples.forEach((r) => {
        scene.remove(r.mesh);
        (r.mesh.material as THREE.Material).dispose();
      });
      sparks.forEach((s) => {
        scene.remove(s.mesh);
        (s.mesh.material as THREE.Material).dispose();
      });
      rippleGeo.dispose();
      sparkGeo.dispose();
      if (composer) composer.dispose();
      if (bloomPass) bloomPass.dispose();
      glowTex.dispose();
      sceneApiRef.current = null;
      studio.dispose();
    };
  }, [clearTimers, handlePetalInput]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (levelSelectOpenRef.current) return;
      if (e.key >= '1' && e.key <= '5') {
        e.preventDefault();
        handlePetalInput(Number(e.key) - 1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (phaseRef.current === 'IDLE' || phaseRef.current === 'GAME_OVER') {
          e.preventDefault();
          startLevel(levelIdxRef.current);
        } else if (phaseRef.current === 'LEVEL_WIN') {
          e.preventDefault();
          startLevel(levelIdxRef.current + 1);
        } else if (phaseRef.current === 'ALL_CLEAR') {
          e.preventDefault();
          startLevel(0, true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePetalInput, startLevel]);

  const currentLevel = BANSURI_LEVELS[levelIdx];
  const noteTotal = currentLevel.notes.length;

  const statusText =
    phase === 'IDLE'
      ? `Level ${currentLevel.level}: ${currentLevel.title} (${noteTotal} notes) · Tap petals or press Start`
      : phase === 'PLAYING_SEQ'
      ? `Listen closely to "${currentLevel.title}"...`
      : phase === 'USER_TURN'
      ? `Your turn · Note ${userStep + 1} of ${noteTotal}`
      : phase === 'LEVEL_WIN'
      ? `Lotus blossomed! Level ${currentLevel.level} complete`
      : phase === 'ALL_CLEAR'
      ? 'Grand Finale! All 10 Raag Bhupali melodies echoed'
      : `Melody broken on note ${userStep + 1} of ${noteTotal}`;

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#070a20] flex flex-col">
      {/* Slim Non-Overlapping Top Bar */}
      <div className="relative z-20 shrink-0">
        <GameHeader
          compact
          title="Bansuri Echo 3D"
          hint={`${currentLevel.title} · Echo ${noteTotal} lotus notes (click petals or keys 1–5)`}
          statLabel="Best"
          statValue={localBest}
          secondaryLabel="Level"
          secondaryValue={`${currentLevel.level} / ${BANSURI_LEVELS.length}`}
          playerName={playerName}
          muted={muted}
          onToggleMute={onToggleMute}
          onSwitchPlayer={() => {
            clearTimers();
            onSwitchPlayer();
          }}
          onOpenLeaderboard={() => {
            clearTimers();
            onOpenLeaderboard();
          }}
          onOpenLevels={() => {
            clearTimers();
            setLevelSelectOpen(true);
          }}
          onBack={() => {
            clearTimers();
            onBack();
          }}
        />
      </div>

      {/* Dedicated Unobstructed 3D Lotus Pool Viewport */}
      <div className="relative flex-1 min-h-0">
        <div ref={mountRef} className="absolute inset-0 z-0" />

        {/* Floating Feedback Callout */}
        {callout && (
          <div
            key={callout.id}
            className={`pointer-events-none absolute left-1/2 top-8 z-20 font-display text-xl sm:text-2xl font-bold whitespace-nowrap drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] animate-callout ${
              callout.tone === 'red' ? 'text-red-300' : 'text-amber-200'
            }`}
          >
            {callout.text}
          </div>
        )}

        {/* Compact Bottom Control Dock */}
        <div className="absolute inset-x-0 bottom-0 z-10 w-full px-3 pb-3 sm:pb-4 flex flex-col items-center gap-1.5 pointer-events-none">
          <p className="text-xs font-medium text-amber-100/95 bg-[#100b2a]/88 border border-teal-300/25 rounded-md px-3 py-1">
            {statusText}
          </p>

          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-xl border border-amber-300/30 bg-[#181038]/92 px-3 py-2 shadow-2xl">
            {phase === 'IDLE' ? (
              <button
                type="button"
                onClick={() => startLevel(levelIdx)}
                className="arcade-btn arcade-btn-gold rounded-lg px-6 py-2 text-sm font-semibold min-h-[42px]"
              >
                Play Level {currentLevel.level}
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                {PETALS.map((p) => (
                  <button
                    key={p.index}
                    type="button"
                    onClick={() => handlePetalInput(p.index)}
                    disabled={phase !== 'USER_TURN'}
                    className="arcade-btn flex flex-col items-center justify-center rounded-lg border px-3 py-1.5 min-w-[46px] min-h-[44px] text-xs font-semibold text-white transition-transform disabled:opacity-60"
                    style={{
                      backgroundColor: activeIdx === p.index ? p.cssColor : 'rgba(26,18,58,0.9)',
                      borderColor: p.cssColor,
                    }}
                  >
                    <span>{p.label}</span>
                    <span className="text-[10px] opacity-80">{p.keyHint}</span>
                  </button>
                ))}
              </div>
            )}
            <span className="text-xs text-cream-muted tabular-nums px-2">
              Score: <strong className="text-amber-300">{runScore}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Level Win / Finale / Game Over Modal */}
      {(phase === 'LEVEL_WIN' || phase === 'ALL_CLEAR' || phase === 'GAME_OVER') && !resultDismissed && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0c061d]/75 p-4">
          <div
            className={`relative animate-pop-in w-full max-w-[320px] rounded-2xl border p-6 text-center shadow-2xl ${
              phase === 'GAME_OVER'
                ? 'border-red-400/45 bg-[#2a0f24]'
                : phase === 'ALL_CLEAR'
                ? 'border-teal-300/60 bg-[#14253e]'
                : 'border-amber-300/40 bg-[#1e1244]'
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
                ? 'Note Missed'
                : phase === 'ALL_CLEAR'
                ? 'Raag Master!'
                : 'Lotus Harmony!'}
            </h2>
            <p className="mt-1.5 text-sm text-cream-muted tabular-nums">
              {phase === 'GAME_OVER'
                ? `Level ${currentLevel.level} · Reached note ${userStep + 1}/${noteTotal}`
                : phase === 'ALL_CLEAR'
                ? `All 10 melodies echoed! +${lastEarned} pts · Total ${runScore} pts`
                : `Level ${currentLevel.level} cleared · +${lastEarned} pts (${noteTotal} notes)`}
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              {phase === 'LEVEL_WIN' && (
                <button
                  type="button"
                  onClick={() => startLevel(levelIdx + 1)}
                  className="arcade-btn arcade-btn-gold w-full rounded-lg px-4 py-2.5 text-sm font-semibold min-h-[44px]"
                >
                  Next Level
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (phase === 'ALL_CLEAR') startLevel(0, true);
                  else startLevel(levelIdx);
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
          gameTitle="Bansuri Echo 3D"
          entries={BANSURI_LEVEL_ENTRIES}
          currentLevelIdx={levelIdx}
          levelsCleared={levelsCleared}
          onSelect={(idx) => {
            setLevelIdx(idx);
            startLevel(idx);
          }}
          onClose={() => setLevelSelectOpen(false)}
        />
      )}
    </div>
  );
}
