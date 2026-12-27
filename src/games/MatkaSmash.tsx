import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellOff,
  Compass,
  Droplets,
  Grid2X2,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  UserRoundPen,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { LevelGridEntry, LevelSelectModal } from '../components/LevelSelectModal';
import { ControlsCheatSheet } from '../components/ControlsCheatSheet';
import { ShareScoreButton, StarRating } from '../components/StarRating';
import { isSfxMuted, setSfxMuted, sfxSlingshotCreak } from '../utils/sfx';
import { countGameStars, isLowQuality, LEVEL_CLEAR_DROPS_REWARD } from '../utils/storage';
import { createOrbitCameraRig, OrbitCameraRig } from '../three/cameraRig';
import {
  buildMatkaCourtyard,
  createHangingMatkaPot,
  createPebbleMesh,
  createSlingshotStand,
  HangingPotObject,
  MATKA_LEVELS,
  MatkaBeamRuntime,
} from '../three/matkaSmashAssets';
import { setupThreePointFestivalLights } from '../three/pbrMaterials';
import {
  createCourtyardRenderer,
  createFloatingFireflies,
  createGlowSpriteTexture,
  createTwinklingStars,
} from '../three/sceneUtils';
import {
  playBronzeClang,
  playButtonTap,
  playCaughtSound,
  playMatkaShatter,
  playSlingshotRelease,
  playVictoryCelebration,
} from '../utils/sound';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

interface MatkaSmashProps {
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

type Phase = 'playing' | 'won' | 'lost';

interface RuntimePot {
  id: number;
  kind: 'clay' | 'bronze';
  beamId: number;
  offsetX: number;
  ropeLen: number;
  swayAmp: number;
  swaySpeed: number;
  swayPhase: number;
  intact: boolean;
  obj: HangingPotObject;
  worldCenter: THREE.Vector3;
  hitWobble: number;
  hitWobbleDir: number;
}

interface ShardParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  age: number;
  maxAge: number;
  gravity: number;
  baseScale: number;
}

interface CalloutToast {
  id: number;
  text: string;
  tone: 'gold' | 'combo' | 'bronze' | 'info';
}

const SLING_POS = new THREE.Vector3(0, 0, 5.2);
const ANCHOR_POS = new THREE.Vector3(0, 2.45, 5.2);
const GRAVITY = 14.5;
const PEBBLE_RADIUS = 0.2;
const TRAJ_DOT_COUNT = 18;
const MAX_PULL_PX = 165;

export function MatkaSmash({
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
}: MatkaSmashProps) {
  const [localSfxMuted, setLocalSfxMuted] = useState(() => isSfxMuted());
  const effectiveSfxMuted = sfxMuted !== undefined ? sfxMuted : localSfxMuted;
  const handleToggleSfx = () => {
    if (onToggleSfx) {
      onToggleSfx();
      return;
    }
    const next = !effectiveSfxMuted;
    setSfxMuted(next);
    setLocalSfxMuted(next);
    if (!next) playButtonTap();
  };
  const startIdx = Math.min(MATKA_LEVELS.length - 1, Math.max(0, levelsCleared));
  const [levelIdx, setLevelIdx] = useState(startIdx);
  const [resetTick, setResetTick] = useState(0);
  const [showLevels, setShowLevels] = useState(false);

  const level = MATKA_LEVELS[levelIdx];

  const [phase, setPhase] = useState<Phase>('playing');
  const [modalDismissed, setModalDismissed] = useState(false);
  const [throwsLeft, setThrowsLeft] = useState(level.throws);
  const [smashed, setSmashed] = useState(0);
  const [score, setScore] = useState(0);
  const [lastStars, setLastStars] = useState(1);
  const [combo, setCombo] = useState(0);
  const [aimingUi, setAimingUi] = useState(false);
  const [hasThrownOnce, setHasThrownOnce] = useState(false);
  const [callouts, setCallouts] = useState<CalloutToast[]>([]);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const camRigRef = useRef<OrbitCameraRig | null>(null);
  const calloutIdRef = useRef(0);
  const onRecordResultRef = useRef(onRecordResult);
  onRecordResultRef.current = onRecordResult;

  const pushCallout = useCallback((text: string, tone: CalloutToast['tone']) => {
    const id = ++calloutIdRef.current;
    setCallouts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setCallouts((prev) => prev.filter((c) => c.id !== id));
    }, 1150);
  }, []);

  // Mutable simulation state mirrored inside the Three.js loop
  const simRef = useRef({
    phase: 'playing' as Phase,
    throwsLeft: level.throws,
    smashed: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    bronzeHits: 0,
    streakHitThisThrow: false,
    aiming: false,
    pointerId: -1,
    dragStartX: 0,
    dragStartY: 0,
    pullX: 0, // normalized -1..1 (right drag = positive, shoots left)
    pullY: 0, // normalized 0..1.15 (down drag = positive, higher arc & power)
    pouchWorld: ANCHOR_POS.clone(),
    pebbleActive: false,
    pebblePos: ANCHOR_POS.clone(),
    pebblePrevPos: ANCHOR_POS.clone(),
    pebbleVel: new THREE.Vector3(),
    pebbleAge: 0,
    pebbleBouncedBronze: false,
    reloadingTimer: 0,
    shakeMag: 0,
    levelEndedReported: false,
    runDeltaScore: 0,
    pendingOutcome: null as null | 'won' | 'lost',
    outcomeDelay: 0,
  });

  const levelEntries: LevelGridEntry[] = useMemo(
    () =>
      MATKA_LEVELS.map((lv) => ({
        level: lv.level,
        title: lv.name,
        meta: `${lv.clayTarget} pots · ${lv.throws} throws${lv.decoyCount > 0 ? ` · ${lv.decoyCount} bronze` : ''}`,
      })),
    []
  );

  const launchLevel = useCallback((idx: number) => {
    playButtonTap();
    setShowLevels(false);
    setModalDismissed(false);
    setLevelIdx(idx);
    setResetTick((t) => t + 1);
  }, []);

  const replayLevel = useCallback(() => {
    playButtonTap();
    setModalDismissed(false);
    setResetTick((t) => t + 1);
  }, []);

  const nextLevel = useCallback(() => {
    playButtonTap();
    setModalDismissed(false);
    if (levelIdx < MATKA_LEVELS.length - 1) {
      setLevelIdx((i) => i + 1);
    }
    setResetTick((t) => t + 1);
  }, [levelIdx]);

  const computeLaunchVelocity = useCallback((pullX: number, pullY: number, out: THREE.Vector3) => {
    // Classic slingshot feel: pull down-left -> shoot up-right across the archway
    const clampedX = Math.max(-1.08, Math.min(1.08, pullX));
    const clampedY = Math.max(0.0, Math.min(1.18, pullY));
    const forwardSpeed = 12.6 + clampedY * 8.6;
    const vx = -clampedX * 9.8;
    const vy = 1.9 + clampedY * 10.6;
    out.set(vx, vy, -forwardSpeed);
    return out;
  }, []);

  // Main Three.js scene lifecycle — rebuilds cleanly on levelIdx / resetTick
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const lv = MATKA_LEVELS[levelIdx];
    const sim = simRef.current;
    sim.phase = 'playing';
    sim.throwsLeft = lv.throws;
    sim.smashed = 0;
    sim.score = 0;
    sim.combo = 0;
    sim.maxCombo = 0;
    sim.bronzeHits = 0;
    sim.streakHitThisThrow = false;
    sim.aiming = false;
    sim.pointerId = -1;
    sim.pullX = 0;
    sim.pullY = 0;
    sim.pouchWorld.copy(ANCHOR_POS);
    sim.pebbleActive = false;
    sim.pebblePos.copy(ANCHOR_POS);
    sim.pebblePrevPos.copy(ANCHOR_POS);
    sim.pebbleVel.set(0, 0, 0);
    sim.pebbleAge = 0;
    sim.pebbleBouncedBronze = false;
    sim.reloadingTimer = 0;
    sim.shakeMag = 0;
    sim.levelEndedReported = false;
    sim.runDeltaScore = 0;
    sim.pendingOutcome = null;
    sim.outcomeDelay = 0;

    setPhase('playing');
    setModalDismissed(false);
    setThrowsLeft(lv.throws);
    setSmashed(0);
    setScore(0);
    setCombo(0);
    setAimingUi(false);
    setCallouts([]);

    const studio = createCourtyardRenderer(container, lv.fogColor, lv.fogDensity);
    studio.renderer.toneMappingExposure = lv.exposure;
    const { scene, renderer, isSoftwareGl } = studio;

    const camera = new THREE.PerspectiveCamera(
      48,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      90
    );

    const camRig = createOrbitCameraRig(camera, container, {
      defaultTheta: 0,
      defaultPhi: 1.36,
      defaultRadius: 11.4,
      minRadius: 8.2,
      maxRadius: 16.5,
      minPhi: 0.92,
      maxPhi: 1.5,
    });
    camRigRef.current = camRig;

    // Optional subtle bloom strictly on High quality & real GPU
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl && !isLowQuality()) {
      const w0 = Math.max(1, container.clientWidth);
      const h0 = Math.max(1, container.clientHeight);
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(w0, h0), 0.32, 0.42, 0.82);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    // Three-point festival moonlight + warm courtyard bounce lighting
    setupThreePointFestivalLights(scene, isSoftwareGl, 11);

    const glowTex = createGlowSpriteTexture();
    const stars = createTwinklingStars(scene, isSoftwareGl ? 60 : 140, 18, 36);
    const fireflies = createFloatingFireflies(scene, isSoftwareGl ? 14 : 26, 7.5, 0.8, 5.2, 6.0);

    const courtyard = buildMatkaCourtyard(lv, glowTex);
    scene.add(courtyard.root);
    const beamMap: Map<number, MatkaBeamRuntime> = courtyard.beamMap;

    // Build hanging pots attached cleanly to their respective beams
    const runtimePots: RuntimePot[] = lv.pots.map((spec, idx) => {
      const beam = beamMap.get(spec.beamId);
      const obj = createHangingMatkaPot(spec.kind, spec.ropeLen, spec.scale ?? 1);
      obj.pivot.position.set(spec.offsetX, -0.1, 0);
      if (beam) beam.group.add(obj.pivot);
      else scene.add(obj.pivot);
      return {
        id: idx,
        kind: spec.kind,
        beamId: spec.beamId,
        offsetX: spec.offsetX,
        ropeLen: spec.ropeLen,
        swayAmp: spec.swayAmp,
        swaySpeed: spec.swaySpeed,
        swayPhase: spec.swayPhase,
        intact: true,
        obj,
        worldCenter: new THREE.Vector3(),
        hitWobble: 0,
        hitWobbleDir: 1,
      };
    });

    // Foreground wooden slingshot stand
    const sling = createSlingshotStand();
    sling.group.position.copy(SLING_POS);
    scene.add(sling.group);

    const leftTipWorld = sling.leftTipLocal.clone().add(SLING_POS);
    const rightTipWorld = sling.rightTipLocal.clone().add(SLING_POS);

    // Dynamic elastic band cylinders connecting fork tips to pulled pouch
    const bandGeo = new THREE.CylinderGeometry(0.032, 0.032, 1, 6);
    const bandMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.65,
      metalness: 0.06,
    });
    const leftBand = new THREE.Mesh(bandGeo, bandMat);
    const rightBand = new THREE.Mesh(bandGeo, bandMat);
    scene.add(leftBand, rightBand);

    // Leather pouch cradling the river pebble
    const pouchMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.22, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x5c341a, roughness: 0.88 })
    );
    scene.add(pouchMesh);

    // Smooth river pebble projectile
    const pebble = createPebbleMesh();
    pebble.position.copy(ANCHOR_POS);
    scene.add(pebble);

    // Dotted parabolic trajectory arc preview
    const dotGeo = new THREE.SphereGeometry(0.085, 8, 8);
    const trajDots: THREE.Mesh[] = [];
    for (let i = 0; i < TRAJ_DOT_COUNT; i++) {
      const frac = i / (TRAJ_DOT_COUNT - 1);
      const dMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfde68a : 0xf59e0b,
        transparent: true,
        opacity: Math.max(0.18, 0.92 - frac * 0.68),
        depthWrite: false,
      });
      const dot = new THREE.Mesh(dotGeo, dMat);
      dot.visible = false;
      dot.scale.setScalar(1.15 - frac * 0.55);
      scene.add(dot);
      trajDots.push(dot);
    }

    // Active debris shards & butter/marigold splash bursts
    const shards: ShardParticle[] = [];
    const shardGeo = new THREE.TetrahedronGeometry(0.17, 0);
    const splashGeo = new THREE.DodecahedronGeometry(0.1, 0);
    const sparkGeo = new THREE.OctahedronGeometry(0.085, 0);
    const clayShardMat = new THREE.MeshStandardMaterial({
      color: 0xc2552c,
      roughness: 0.82,
      flatShading: true,
    });
    const darkShardMat = new THREE.MeshStandardMaterial({
      color: 0x8a3418,
      roughness: 0.88,
      flatShading: true,
    });
    const butterMat = new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0x92400e,
      emissiveIntensity: 0.35,
      roughness: 0.45,
    });
    const marigoldMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const spawnClayShatter = (origin: THREE.Vector3) => {
      // 13 tumbling terracotta shards
      for (let i = 0; i < 13; i++) {
        const mesh = new THREE.Mesh(shardGeo, i % 2 === 0 ? clayShardMat : darkShardMat);
        mesh.position.copy(origin);
        const s = 0.7 + Math.random() * 0.95;
        mesh.scale.set(s, s * 0.45, s * 0.9);
        scene.add(mesh);
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.2 + Math.random() * 4.4;
        shards.push({
          mesh,
          vel: new THREE.Vector3(
            Math.cos(ang) * spd,
            1.8 + Math.random() * 4.8,
            Math.sin(ang) * spd * 0.85
          ),
          rotVel: new THREE.Vector3(
            (Math.random() - 0.5) * 14,
            (Math.random() - 0.5) * 14,
            (Math.random() - 0.5) * 14
          ),
          age: 0,
          maxAge: 1.3 + Math.random() * 0.55,
          gravity: 13.5,
          baseScale: s,
        });
      }
      // 18 golden butter & marigold splash droplets
      for (let i = 0; i < 18; i++) {
        const mesh = new THREE.Mesh(splashGeo, i % 3 === 0 ? marigoldMat : butterMat);
        mesh.position.copy(origin);
        const s = 0.65 + Math.random() * 0.95;
        mesh.scale.setScalar(s);
        scene.add(mesh);
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.6 + Math.random() * 5.2;
        shards.push({
          mesh,
          vel: new THREE.Vector3(
            Math.cos(ang) * spd,
            2.4 + Math.random() * 4.2,
            Math.sin(ang) * spd
          ),
          rotVel: new THREE.Vector3(Math.random() * 8, Math.random() * 8, 0),
          age: 0,
          maxAge: 0.78 + Math.random() * 0.42,
          gravity: 9.5,
          baseScale: s,
        });
      }
    };

    const spawnBronzeSparks = (origin: THREE.Vector3) => {
      for (let i = 0; i < 12; i++) {
        const mesh = new THREE.Mesh(sparkGeo, sparkMat);
        mesh.position.copy(origin);
        scene.add(mesh);
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.6 + Math.random() * 4.5;
        shards.push({
          mesh,
          vel: new THREE.Vector3(
            Math.cos(ang) * spd,
            1.4 + Math.random() * 3.8,
            Math.sin(ang) * spd + 2.0
          ),
          rotVel: new THREE.Vector3(10, 10, 10),
          age: 0,
          maxAge: 0.42 + Math.random() * 0.25,
          gravity: 8.5,
          baseScale: 0.95,
        });
      }
    };

    // Helper to stretch a cylinder elastic band between two 3D points
    const upAxis = new THREE.Vector3(0, 1, 0);
    const bandDir = new THREE.Vector3();
    const orientBand = (mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => {
      bandDir.subVectors(b, a);
      const len = Math.max(0.05, bandDir.length());
      mesh.position.copy(a).addScaledVector(bandDir, 0.5);
      mesh.scale.set(1, len, 1);
      mesh.quaternion.setFromUnitVectors(upAxis, bandDir.normalize());
    };

    // Pointer listeners on canvas container: single-finger/left-click aims & releases; right-click / two-finger orbits camera
    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 2 || e.button === 1 || e.shiftKey || camRig.isTwoFingerActive() || camRig.isOrbitDragging()) return;
      if (sim.phase !== 'playing' || sim.pebbleActive || sim.throwsLeft <= 0 || sim.pendingOutcome) return;
      if (sim.aiming) return;
      // Ignore clicks targeting HUD buttons
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button')) return;

      sim.aiming = true;
      sim.pointerId = e.pointerId;
      sim.dragStartX = e.clientX;
      sim.dragStartY = e.clientY;
      sim.pullX = 0;
      sim.pullY = 0.25;
      setAimingUi(true);
      try {
        container.setPointerCapture(e.pointerId);
      } catch {
        // ignore if unavailable
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!sim.aiming || e.pointerId !== sim.pointerId) return;
      if (camRig.isTwoFingerActive() || camRig.isOrbitDragging()) {
        sim.aiming = false;
        sim.pointerId = -1;
        setAimingUi(false);
        return;
      }
      const dx = (e.clientX - sim.dragStartX) / MAX_PULL_PX;
      const dy = (e.clientY - sim.dragStartY) / MAX_PULL_PX;
      sim.pullX = Math.max(-1.08, Math.min(1.08, dx));
      sim.pullY = Math.max(0.0, Math.min(1.18, 0.22 + dy));
      sfxSlingshotCreak(Math.hypot(sim.pullX, sim.pullY) / 1.2);
    };

    const releaseShot = () => {
      if (!sim.aiming) return;
      sim.aiming = false;
      sim.pointerId = -1;
      setAimingUi(false);

      const pullStrength = Math.hypot(sim.pullX, sim.pullY);
      if (pullStrength < 0.08 || sim.throwsLeft <= 0 || sim.phase !== 'playing') {
        sim.pullX = 0;
        sim.pullY = 0;
        return;
      }

      sim.pebbleActive = true;
      sim.pebbleAge = 0;
      sim.pebbleBouncedBronze = false;
      sim.streakHitThisThrow = false;
      sim.pebblePos.copy(sim.pouchWorld);
      sim.pebblePrevPos.copy(sim.pouchWorld);
      computeLaunchVelocity(sim.pullX, sim.pullY, sim.pebbleVel);
      sim.throwsLeft -= 1;
      setThrowsLeft(sim.throwsLeft);
      setHasThrownOnce(true);
      playSlingshotRelease();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId !== sim.pointerId) return;
      releaseShot();
    };

    const onTouchStartGuard = (e: TouchEvent) => {
      if (e.touches.length >= 2 && sim.aiming) {
        sim.aiming = false;
        sim.pointerId = -1;
        setAimingUi(false);
      }
    };

    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerup', onPointerUp);
    container.addEventListener('pointercancel', onPointerUp);
    container.addEventListener('touchstart', onTouchStartGuard, { passive: true });

    // Resize observer keeps canvas sharp across desktop & mobile rotations
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        studio.resize(w, h, camera);
        if (composer) composer.setSize(w, h);
        if (bloomPass) bloomPass.setSize(w, h);
      }
    });
    ro.observe(container);

    // Reusable scratch vectors for zero-GC game loop
    const launchVelScratch = new THREE.Vector3();
    const segAB = new THREE.Vector3();
    const segAP = new THREE.Vector3();
    const closest = new THREE.Vector3();
    const bounceNormal = new THREE.Vector3();
    const worldPosScratch = new THREE.Vector3();

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let hitstopTimer = 0;
    let disposed = false;

    const finishLevel = (outcome: 'won' | 'lost') => {
      if (sim.levelEndedReported) return;
      sim.levelEndedReported = true;
      sim.phase = outcome;
      setPhase(outcome);

      let finalScore = sim.score;
      let cleared = 0;
      let earnedStars = 0;
      if (outcome === 'won') {
        const bonus = sim.throwsLeft * 120;
        finalScore += bonus;
        sim.score = finalScore;
        setScore(finalScore);
        cleared = lv.level;
        earnedStars =
          sim.bronzeHits === 0 && sim.maxCombo >= 2
            ? 3
            : sim.bronzeHits === 0 && sim.throwsLeft >= 1
            ? 2
            : 1;
        setLastStars(earnedStars);
        playVictoryCelebration();
      } else {
        playCaughtSound();
      }
      onRecordResultRef.current(finalScore, finalScore, cleared, earnedStars || undefined);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      if (hitstopTimer > 0) {
        hitstopTimer = Math.max(0, hitstopTimer - dt);
        if (sim.shakeMag > 0.002) {
          camera.position.x += (Math.random() - 0.5) * sim.shakeMag;
          camera.position.y += (Math.random() - 0.5) * sim.shakeMag * 0.8;
        }
        if (composer) composer.render();
        else renderer.render(scene, camera);
        rafId = studio.scheduleNext(tick);
        return;
      }
      elapsed += dt;

      // Update beams (horizontal oscillation on levels 6–10)
      beamMap.forEach((b) => {
        if (b.spec.moveAmp && b.spec.moveSpeed) {
          b.group.position.x =
            Math.sin(elapsed * b.spec.moveSpeed + (b.spec.movePhase ?? 0)) * b.spec.moveAmp;
        }
      });

      // Update hanging pots pendulum physics + compute current world center
      for (let i = 0; i < runtimePots.length; i++) {
        const pot = runtimePots[i];
        const baseSway = Math.sin(elapsed * pot.swaySpeed + pot.swayPhase) * pot.swayAmp;
        if (pot.hitWobble > 0.001) {
          pot.hitWobble = Math.max(0, pot.hitWobble - dt * 1.15);
        }
        const wobble = Math.sin(elapsed * 18) * pot.hitWobble * 0.42 * pot.hitWobbleDir;
        pot.obj.pivot.rotation.z = baseSway + wobble;
        if (pot.intact) {
          pot.obj.potGroup.getWorldPosition(worldPosScratch);
          pot.worldCenter.copy(worldPosScratch);
        }
      }

      // Pouch & elastic bands positioning
      if (sim.aiming) {
        sim.pouchWorld.set(
          ANCHOR_POS.x + sim.pullX * 0.85,
          ANCHOR_POS.y - Math.max(0, sim.pullY - 0.15) * 0.55,
          ANCHOR_POS.z + Math.max(0, sim.pullY) * 1.05
        );
      } else {
        sim.pouchWorld.lerp(ANCHOR_POS, Math.min(1, dt * 18));
      }
      pouchMesh.position.copy(sim.pouchWorld);
      orientBand(leftBand, leftTipWorld, sim.pouchWorld);
      orientBand(rightBand, rightTipWorld, sim.pouchWorld);

      // Update trajectory dots while aiming
      if (sim.aiming && !sim.pebbleActive && sim.phase === 'playing') {
        computeLaunchVelocity(sim.pullX, sim.pullY, launchVelScratch);
        for (let i = 0; i < TRAJ_DOT_COUNT; i++) {
          const t = (i + 1) * 0.042;
          const dot = trajDots[i];
          dot.visible = true;
          dot.position.set(
            sim.pouchWorld.x + launchVelScratch.x * t,
            sim.pouchWorld.y + launchVelScratch.y * t - 0.5 * GRAVITY * t * t,
            sim.pouchWorld.z + launchVelScratch.z * t
          );
        }
      } else {
        for (let i = 0; i < TRAJ_DOT_COUNT; i++) {
          trajDots[i].visible = false;
        }
      }

      // Pebble flight physics & swept collision check against hanging pots
      if (sim.pebbleActive) {
        sim.pebbleAge += dt;
        sim.pebblePrevPos.copy(sim.pebblePos);
        sim.pebbleVel.y -= GRAVITY * dt;
        sim.pebblePos.addScaledVector(sim.pebbleVel, dt);
        pebble.position.copy(sim.pebblePos);
        pebble.rotation.x += dt * 10;
        pebble.rotation.y += dt * 7;

        // Check swept segment vs pot spheres to eliminate tunneling
        segAB.subVectors(sim.pebblePos, sim.pebblePrevPos);
        const segLenSq = Math.max(0.00001, segAB.lengthSq());

        for (let i = 0; i < runtimePots.length; i++) {
          const pot = runtimePots[i];
          if (!pot.intact) continue;
          segAP.subVectors(pot.worldCenter, sim.pebblePrevPos);
          const tProj = Math.max(0, Math.min(1, segAP.dot(segAB) / segLenSq));
          closest.copy(sim.pebblePrevPos).addScaledVector(segAB, tProj);
          const hitDist = pot.obj.potRadius + PEBBLE_RADIUS;
          if (closest.distanceToSquared(pot.worldCenter) <= hitDist * hitDist) {
            if (pot.kind === 'clay') {
              pot.intact = false;
              pot.obj.potGroup.visible = false;
              pot.obj.ropeMesh.scale.y = 0.72;
              pot.obj.ropeMesh.position.y = -(pot.ropeLen * 0.72) / 2;
              pot.hitWobble = 0.9;
              pot.hitWobbleDir = sim.pebbleVel.x >= 0 ? 1 : -1;

              spawnClayShatter(pot.worldCenter);
              sim.shakeMag = Math.min(0.45, sim.shakeMag + 0.24);

              if (!sim.streakHitThisThrow) {
                sim.combo = Math.min(4, sim.combo + 1);
                sim.streakHitThisThrow = true;
              } else {
                sim.combo = Math.min(4, sim.combo + 1);
              }
              sim.maxCombo = Math.max(sim.maxCombo, sim.combo);
              const mult = Math.max(1, sim.combo);
              const pts = 100 * mult;
              sim.score += pts;
              sim.smashed += 1;
              setScore(sim.score);
              setCombo(sim.combo);
              setSmashed(sim.smashed);
              playMatkaShatter(mult);

              if (mult >= 2) {
                hitstopTimer = 0.038;
                sim.shakeMag = Math.max(sim.shakeMag, 0.28);
                pushCallout(`+${pts} COMBO x${mult}!`, 'combo');
              } else {
                pushCallout(`+${pts} SMASH!`, 'gold');
              }

              // Slightly slow pebble after piercing through clay so double-hits are exciting but rare
              sim.pebbleVel.multiplyScalar(0.58);

              if (sim.smashed >= lv.clayTarget && !sim.pendingOutcome) {
                sim.pendingOutcome = 'won';
                sim.outcomeDelay = 0.78;
              }
            } else if (!sim.pebbleBouncedBronze) {
              // Heavy bronze decoy pot deflects the pebble cleanly with metallic clang
              sim.pebbleBouncedBronze = true;
              sim.bronzeHits += 1;
              bounceNormal.subVectors(closest, pot.worldCenter).normalize();
              if (bounceNormal.lengthSq() < 0.01) bounceNormal.set(0, 0.3, 1).normalize();
              const dot = sim.pebbleVel.dot(bounceNormal);
              sim.pebbleVel.addScaledVector(bounceNormal, -1.75 * dot).multiplyScalar(0.72);
              sim.pebblePos.copy(pot.worldCenter).addScaledVector(bounceNormal, hitDist + 0.08);
              pot.hitWobble = 1.0;
              pot.hitWobbleDir = bounceNormal.x >= 0 ? -1 : 1;

              sim.combo = 0;
              setCombo(0);
              sim.shakeMag = Math.min(0.45, sim.shakeMag + 0.28);
              spawnBronzeSparks(closest);
              playBronzeClang();
              pushCallout('BRONZE! -1 Throw', 'bronze');
            }
          }
        }

        // End pebble flight when out of bounds, hitting floor, or timed out
        const outOfBounds =
          sim.pebblePos.y <= 0.16 ||
          sim.pebblePos.z < -12 ||
          sim.pebblePos.z > 12 ||
          Math.abs(sim.pebblePos.x) > 14 ||
          sim.pebbleAge > 2.3;

        if (outOfBounds) {
          sim.pebbleActive = false;
          sim.reloadingTimer = 0.22;
          pebble.position.copy(ANCHOR_POS);
          if (!sim.streakHitThisThrow && sim.combo > 0) {
            sim.combo = 0;
            setCombo(0);
          }
          if (sim.smashed < lv.clayTarget && sim.throwsLeft <= 0 && !sim.pendingOutcome) {
            sim.pendingOutcome = 'lost';
            sim.outcomeDelay = 0.65;
          }
        }
      } else {
        pebble.position.copy(sim.pouchWorld);
        pebble.visible = sim.throwsLeft > 0 || sim.pendingOutcome === null;
        if (sim.reloadingTimer > 0) sim.reloadingTimer = Math.max(0, sim.reloadingTimer - dt);
      }

      // Pending win/loss delay lets shards & sound shine before modal opens
      if (sim.pendingOutcome && sim.phase === 'playing') {
        sim.outcomeDelay -= dt;
        if (sim.outcomeDelay <= 0) {
          const outcome = sim.pendingOutcome;
          sim.pendingOutcome = null;
          finishLevel(outcome);
        }
      }

      // Update tumbling ceramic shards, butter droplets & bronze sparks
      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i];
        s.age += dt;
        if (s.age >= s.maxAge) {
          scene.remove(s.mesh);
          shards.splice(i, 1);
          continue;
        }
        s.vel.y -= s.gravity * dt;
        s.mesh.position.addScaledVector(s.vel, dt);
        if (s.mesh.position.y < 0.08) {
          s.mesh.position.y = 0.08;
          s.vel.y = Math.abs(s.vel.y) * 0.34;
          s.vel.x *= 0.72;
          s.vel.z *= 0.72;
        }
        s.mesh.rotation.x += s.rotVel.x * dt;
        s.mesh.rotation.y += s.rotVel.y * dt;
        s.mesh.rotation.z += s.rotVel.z * dt;
        const fade = Math.max(0, 1 - s.age / s.maxAge);
        if (s.age > s.maxAge * 0.65) {
          const k = fade / 0.35;
          s.mesh.scale.setScalar(s.baseScale * Math.max(0.05, k));
        }
      }

      // Lantern halo gentle flicker
      courtyard.lanternSprites.forEach((sp, i) => {
        const pulse = 0.44 + Math.sin(elapsed * 3.1 + i * 1.4) * 0.09;
        sp.material.opacity = pulse;
      });

      stars.update(elapsed);
      fireflies.update(elapsed, dt);

      // Update damped orbit camera aimed cleanly between slingshot and archway pots
      const leanX = sim.aiming ? -sim.pullX * 0.4 : 0;
      const leanZ = sim.pebbleActive ? -0.35 : 0;
      camRig.update(dt, 0, 2.95, -0.6, leanX, leanZ);

      // Subtle micro screen shake on impact
      if (sim.shakeMag > 0.002) {
        camera.position.x += (Math.random() - 0.5) * sim.shakeMag;
        camera.position.y += (Math.random() - 0.5) * sim.shakeMag * 0.8;
        sim.shakeMag = Math.max(0, sim.shakeMag - dt * 1.65);
      }

      if (composer) composer.render();
      else renderer.render(scene, camera);
      rafId = studio.scheduleNext(tick);
    };

    rafId = studio.scheduleNext(tick);

    return () => {
      disposed = true;
      studio.cancelFrame(rafId);
      ro.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', onPointerUp);
      container.removeEventListener('touchstart', onTouchStartGuard);
      camRig.dispose();
      camRigRef.current = null;
      // Clean temporary shard geometries/materials and scene graph
      shards.forEach((s) => scene.remove(s.mesh));
      shardGeo.dispose();
      splashGeo.dispose();
      sparkGeo.dispose();
      clayShardMat.dispose();
      darkShardMat.dispose();
      butterMat.dispose();
      marigoldMat.dispose();
      sparkMat.dispose();
      dotGeo.dispose();
      trajDots.forEach((d) => (d.material as THREE.Material).dispose());
      bandGeo.dispose();
      bandMat.dispose();
      glowTex.dispose();
      if (composer) composer.dispose();
      if (bloomPass) bloomPass.dispose();
      studio.dispose();
    };
  }, [levelIdx, resetTick, computeLaunchVelocity, pushCallout]);

  const handleResetCamera = useCallback(() => {
    playButtonTap();
    camRigRef.current?.reset();
  }, []);

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#120d26] text-cream select-none">
      {/* Slim consistent top HUD matching all KrishnArcade games */}
      <header className="safe-top-header safe-x z-20 flex shrink-0 items-center justify-between gap-2 border-b border-amber-300/20 bg-[#150d2b]/92 px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              playButtonTap();
              onBack();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-300/25 bg-[#241645] px-2.5 text-xs font-semibold text-cream hover:border-amber-300/60 hover:bg-[#2d1c56] transition-colors shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Hub</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playButtonTap();
              setShowLevels(true);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-300/25 bg-[#241645] px-2.5 text-xs font-semibold text-cream hover:border-amber-300/60 transition-colors shrink-0"
          >
            <Grid2X2 className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span>
              Lv {level.level}
              <span className="hidden md:inline text-cream-muted"> · {level.name}</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              playButtonTap();
              onOpenLeaderboard();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-300/25 bg-[#241645] px-2.5 text-xs font-semibold text-amber-200 hover:border-amber-300/60 transition-colors shrink-0"
            title="View Leaderboard"
          >
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Ranks</span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {makhanDrops !== undefined && (
            <div
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-amber-400/70 bg-gradient-to-r from-amber-500/20 to-yellow-500/15 px-2.5 text-xs font-bold text-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.3)] tabular-nums shrink-0"
              title="Golden Makhan Drops"
            >
              <Droplets className="h-3.5 w-3.5 text-amber-300 fill-amber-400/80 shrink-0" aria-hidden="true" />
              <span>{makhanDrops.toLocaleString()}</span>
            </div>
          )}
          <div className="hidden md:flex items-center gap-1.5 text-xs text-cream-muted">
            <button
              type="button"
              onClick={onSwitchPlayer}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 hover:bg-white/5 text-cream"
              title="Switch Player"
            >
              <UserRoundPen className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span className="max-w-[90px] truncate">{playerName}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Play background music' : 'Mute background music'}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
              muted
                ? 'border-amber-300/25 bg-[#241645] text-cream-muted hover:text-cream'
                : 'border-amber-300/55 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
            }`}
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{muted ? 'Music' : '♪ Flute'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleSfx}
            aria-label={effectiveSfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            title={effectiveSfxMuted ? 'SFX Off — click to enable' : 'SFX On — click to mute'}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
              effectiveSfxMuted
                ? 'border-white/15 bg-[#241645] text-cream-muted/55 hover:text-cream'
                : 'border-teal-300/45 bg-teal-500/15 text-teal-200 hover:bg-teal-500/25'
            }`}
          >
            {effectiveSfxMuted ? (
              <BellOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Bell className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Main 3D WebGL Viewport — touch-action: none so single-finger aiming & two-finger orbit work natively */}
      <div
        ref={mountRef}
        className="relative flex-1 min-h-0 w-full touch-none select-none cursor-grab active:cursor-grabbing"
      >
        {/* Minimal corner HUD counters (solid/translucent RGBA, zero backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2">
          <div className="rounded-xl border border-amber-300/30 bg-[#180f33]/88 px-3 py-1.5 text-xs sm:text-sm font-semibold tabular-nums shadow-lg">
            <span className="text-cream-muted mr-1.5">Pots</span>
            <span className="text-amber-300">{smashed}</span>
            <span className="text-cream-muted">/{level.clayTarget}</span>
          </div>
          <div className="rounded-xl border border-amber-300/30 bg-[#180f33]/88 px-3 py-1.5 text-xs sm:text-sm font-semibold tabular-nums shadow-lg">
            <span className="text-cream-muted mr-1.5">Throws</span>
            <span className={throwsLeft <= 2 ? 'text-orange-300' : 'text-cream'}>{throwsLeft}</span>
          </div>
          <div className="rounded-xl border border-amber-300/30 bg-[#180f33]/88 px-3 py-1.5 text-xs sm:text-sm font-semibold tabular-nums shadow-lg">
            <span className="text-cream-muted mr-1.5">Score</span>
            <span className="text-amber-200">{score}</span>
          </div>
          {combo >= 2 && (
            <div className="rounded-xl border border-yellow-300/55 bg-amber-600/85 px-2.5 py-1.5 text-xs font-bold text-[#1f1204] shadow-lg animate-pop-in">
              {combo}x COMBO
            </div>
          )}
        </div>

        {/* Reset Camera & Controls Cheat-Sheet */}
        <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleResetCamera}
            title="Reset Camera (R)"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-amber-300/30 bg-[#180f33]/88 px-2.5 text-xs font-medium text-cream-muted hover:text-cream hover:border-amber-300/60 transition-colors"
          >
            <Compass className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span className="hidden sm:inline">Reset Camera</span>
          </button>
          <ControlsCheatSheet
            title="Matka Smash"
            hints={[
              { keys: 'Drag & Release', action: 'Aim & throw' },
              { keys: 'Drag / Q·E', action: 'Orbit camera' },
              { keys: 'Scroll / Pinch', action: 'Zoom' },
              { keys: 'R', action: 'Reset camera' },
            ]}
          />
        </div>

        {/* Floating combo / bronze clang callout toasts */}
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5">
          {callouts.map((c) => (
            <div
              key={c.id}
              className={`animate-pop-in rounded-lg border px-3 py-1 text-xs sm:text-sm font-bold tracking-wide shadow-lg ${
                c.tone === 'combo'
                  ? 'border-yellow-200/70 bg-amber-500/92 text-[#221104]'
                  : c.tone === 'bronze'
                  ? 'border-stone-300/50 bg-[#3a2a20]/94 text-amber-100'
                  : 'border-amber-300/50 bg-[#28153e]/92 text-amber-200'
              }`}
            >
              {c.text}
            </div>
          ))}
        </div>

        {/* Subtle bottom aiming hint */}
        {phase === 'playing' && !aimingUi && (
          <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 z-10 rounded-full border border-amber-300/25 bg-[#160e30]/82 px-3.5 py-1.5 text-[11px] sm:text-xs text-cream-muted max-w-[calc(100vw-1.5rem)] truncate" style={{ bottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
            {!hasThrownOnce
              ? 'Drag down & aim, then release to throw · Q/E or right-drag to orbit'
              : level.decoyCount > 0
              ? 'Avoid heavy bronze decoy pots · Two-finger drag orbits camera'
              : 'Drag anywhere to pull & aim · Release to smash Makhan pots'}
          </div>
        )}

        {/* Win / Game Over Modal Overlay (with consistent top-right X close button) */}
        {(phase === 'won' || phase === 'lost') && !modalDismissed && (
          <div className="safe-modal fixed inset-0 z-30 flex items-center justify-center bg-[#09051a]/75">
            <div className="safe-modal-panel relative animate-pop-in w-full max-w-sm rounded-2xl border border-amber-300/40 bg-[#1a103b] p-6 text-center shadow-2xl">
              <button
                type="button"
                aria-label="Close popup"
                onClick={() => setModalDismissed(true)}
                className="absolute top-3.5 right-3.5 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-amber-300/20 bg-white/5 text-cream-muted hover:text-cream hover:border-amber-300/50 transition-colors"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full border border-amber-300/40 bg-amber-500/15">
                {phase === 'won' ? (
                  <Sparkles className="h-6 w-6 text-amber-300" aria-hidden="true" />
                ) : (
                  <RotateCcw className="h-6 w-6 text-orange-300" aria-hidden="true" />
                )}
              </div>

              <h2 className="font-display text-2xl font-bold text-cream">
                {phase === 'won' ? 'Courtyard Smashed!' : 'Out of Throws'}
              </h2>
              {phase === 'won' && (
                <div className="mt-2 flex flex-col items-center gap-2">
                  <StarRating stars={lastStars} size="lg" />
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/65 bg-gradient-to-r from-amber-500/20 to-yellow-500/15 px-3 py-1 text-xs font-bold text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.3)]">
                    <Droplets className="h-3.5 w-3.5 text-amber-300 fill-amber-400/80" aria-hidden="true" />
                    <span>+{LEVEL_CLEAR_DROPS_REWARD} Golden Makhan Drops</span>
                  </div>
                </div>
              )}
              <p className="mt-1 text-xs sm:text-sm text-cream-muted">
                Level {level.level} · {level.name}
              </p>

              <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-amber-300/15 bg-[#120a2c] p-3 tabular-nums">
                <div>
                  <div className="text-[11px] text-cream-muted">Pots</div>
                  <div className="text-base font-bold text-amber-300">
                    {smashed}/{level.clayTarget}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-cream-muted">Score</div>
                  <div className="text-base font-bold text-cream">{score}</div>
                </div>
                <div>
                  <div className="text-[11px] text-cream-muted">Best</div>
                  <div className="text-base font-bold text-amber-200">
                    {Math.max(bestScore, score)}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2">
                {phase === 'won' && levelIdx < MATKA_LEVELS.length - 1 ? (
                  <button
                    type="button"
                    onClick={nextLevel}
                    className="arcade-btn arcade-btn-gold gold-shimmer inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>Next Level</span>
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={replayLevel}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                    phase === 'won' && levelIdx < MATKA_LEVELS.length - 1
                      ? 'border border-amber-300/30 bg-[#251748] text-cream hover:border-amber-300/60'
                      : 'arcade-btn arcade-btn-gold gold-shimmer font-bold'
                  }`}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>{phase === 'won' ? 'Replay Level' : 'Play Again'}</span>
                </button>

                {phase === 'won' && (
                  <ShareScoreButton
                    className="w-full"
                    label="Share on WhatsApp"
                    payload={{
                      kind: 'level',
                      playerName,
                      gameTitle: 'Matka Smash 3D',
                      level: level.level,
                      score,
                      stars: lastStars,
                      totalStars: Math.max(countGameStars(levelStars), lastStars),
                      festivalScore: festivalScore || score,
                      allClear: levelIdx === MATKA_LEVELS.length - 1,
                    }}
                  />
                )}

                <button
                  type="button"
                  onClick={() => {
                    playButtonTap();
                    onOpenLeaderboard();
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300/20 bg-white/5 px-4 py-2 text-xs font-semibold text-amber-200 hover:bg-white/10 transition-colors"
                >
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>View Leaderboard</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom slim action bar when win/loss modal is dismissed so player can inspect 3D scene freely */}
      {(phase === 'won' || phase === 'lost') && modalDismissed && (
        <div className="z-20 flex shrink-0 items-center justify-center gap-3 border-t border-amber-300/20 bg-[#150d2b]/95 px-4 py-2.5">
          {phase === 'won' && levelIdx < MATKA_LEVELS.length - 1 && (
            <button
              type="button"
              onClick={nextLevel}
              className="arcade-btn arcade-btn-gold rounded-lg px-4 py-1.5 text-xs font-bold"
            >
              Next Level
            </button>
          )}
          <button
            type="button"
            onClick={replayLevel}
            className="rounded-lg border border-amber-300/35 bg-[#241645] px-4 py-1.5 text-xs font-semibold text-cream hover:border-amber-300/65"
          >
            {phase === 'won' ? 'Replay Level' : 'Play Again'}
          </button>
        </div>
      )}

      {showLevels && (
        <LevelSelectModal
          gameTitle="Matka Smash 3D"
          entries={levelEntries}
          currentLevelIdx={levelIdx}
          levelsCleared={levelsCleared}
          levelStars={levelStars}
          onSelect={launchLevel}
          onClose={() => setShowLevels(false)}
        />
      )}
    </div>
  );
}
