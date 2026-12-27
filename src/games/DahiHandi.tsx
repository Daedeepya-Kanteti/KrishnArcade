// Game 3: Dahi Handi 3D (Matka Phod) — Stylized Human Govinda Pyramid Formation Builder.
// Pick the right pyramid formation for each level's hanging Handi pot height & wind stability,
// watch the Govindas assemble live, then watch Baby Krishna climb tier by tier — smash the pot
// on the right pick, or watch the entire pyramid wobble and dramatically topple on a wrong pick!

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Camera, CheckCircle2, Droplets, Lightbulb, Play, RotateCcw, Sparkles, Trophy, X } from 'lucide-react';
import { GameHeader } from '../components/GameHeader';
import { LevelSelectModal, LevelGridEntry } from '../components/LevelSelectModal';
import { ControlsCheatSheet } from '../components/ControlsCheatSheet';
import { ShareScoreButton, StarRating } from '../components/StarRating';
import { sfxPyramidTopple } from '../utils/sfx';
import { countGameStars, isLowQuality, LEVEL_CLEAR_DROPS_REWARD } from '../utils/storage';
import { createOrbitCameraRig, OrbitCameraRig } from '../three/cameraRig';
import {
  buildDahiCourtyard,
  computeFormationSlots,
  createGovindaRig,
  DAHI_LEVELS,
  getFormationById,
  getHandiTargetYForFormation,
  PYRAMID_FORMATIONS,
  PyramidFormationDef,
} from '../three/dahiPyramidAssets';
import { animateArticulatedCharacter, ArticulatedCharacterRig } from '../three/humanCharacter';
import { createHandiPotModel, createKrishnaModel } from '../three/models';
import {
  createCourtyardRenderer,
  createFloatingFireflies,
  createGlowSpriteTexture,
  createTwinklingStars,
  disposeObject3D,
} from '../three/sceneUtils';
import {
  playButtonTap,
  playFluteNote,
  playHandiSmash,
  playSoftStep,
  playStackPlace,
  playVictoryCelebration,
} from '../utils/sound';

type Phase =
  | 'SELECT'
  | 'ASSEMBLING'
  | 'CLIMBING'
  | 'REACH_MISS'
  | 'TOPPLE'
  | 'LEVEL_WIN'
  | 'WRONG_FAIL'
  | 'ALL_CLEAR';

interface DahiHandiProps {
  playerName: string;
  bestScore: number;
  levelsCleared: number;
  levelStars?: Record<number, number>;
  festivalScore?: number;
  makhanDrops?: number;
  hintsLeft: number;
  hintUnlockedLevels: number[];
  onUseHint: (levelNumber: number) => void;
  muted: boolean;
  onToggleMute: () => void;
  sfxMuted?: boolean;
  onToggleSfx?: () => void;
  onBack: () => void;
  onSwitchPlayer: () => void;
  onOpenLeaderboard: () => void;
  onRecordResult: (
    deltaScore: number,
    tiersReached: number,
    runScore: number,
    levelCleared: number,
    stars?: number
  ) => void;
}

interface ActiveGovinda {
  rig: ArticulatedCharacterRig;
  startX: number;
  startY: number;
  startZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  row: number;
  delay: number;
  placed: boolean;
  // Topple physics
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
}

interface BurstPiece {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  life: number;
  maxLife: number;
}

const DAHI_LEVEL_ENTRIES: LevelGridEntry[] = DAHI_LEVELS.map((l) => {
  const f = getFormationById(l.correctFormationId);
  return {
    level: l.level,
    title: l.title,
    meta: `${f.rows.length} tiers`,
  };
});

/** Crisp inline SVG silhouette badge showing a formation's exact human pyramid rows. */
function FormationGlyph({ formation, active }: { formation: PyramidFormationDef; active: boolean }) {
  const maxCols = Math.max(...formation.rows);
  const totalRows = formation.rows.length;
  const w = 64;
  const h = 44;
  const cellW = Math.min(8.5, (w - 8) / maxCols);
  const cellH = Math.min(6.2, (h - 6) / totalRows);
  const gap = 1.6;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="h-10 w-14 shrink-0"
      aria-hidden="true"
    >
      {formation.rows.map((count, rIdx) => {
        const shift = (formation.rowOffsets?.[rIdx] ?? 0) * cellW * 0.9;
        const rowW = count * cellW + (count - 1) * gap;
        const startX = (w - rowW) / 2 + shift;
        const y = h - 4 - (rIdx + 1) * cellH - rIdx * 1.1;
        return Array.from({ length: count }).map((_, cIdx) => {
          const x = startX + cIdx * (cellW + gap);
          const isTop = rIdx === totalRows - 1;
          return (
            <rect
              key={`${formation.id}-${rIdx}-${cIdx}`}
              x={x}
              y={y}
              width={cellW}
              height={cellH}
              rx={2}
              fill={
                isTop
                  ? active
                    ? '#fde047'
                    : '#f59e0b'
                  : active
                  ? '#5eead4'
                  : '#c88d55'
              }
              opacity={isTop ? 1 : 0.88}
            />
          );
        });
      })}
    </svg>
  );
}

export function DahiHandi({
  playerName,
  bestScore,
  levelsCleared,
  levelStars,
  festivalScore = 0,
  makhanDrops,
  hintsLeft,
  hintUnlockedLevels,
  onUseHint,
  muted,
  onToggleMute,
  sfxMuted,
  onToggleSfx,
  onBack,
  onSwitchPlayer,
  onOpenLeaderboard,
  onRecordResult,
}: DahiHandiProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const camRigRef = useRef<OrbitCameraRig | null>(null);

  const [levelIdx, setLevelIdx] = useState<number>(() =>
    Math.min(levelsCleared, DAHI_LEVELS.length - 1)
  );
  const [phase, setPhase] = useState<Phase>('SELECT');
  const [selectedId, setSelectedId] = useState<string>(PYRAMID_FORMATIONS[0].id);
  const [runScore, setRunScore] = useState<number>(0);
  const [lastStars, setLastStars] = useState<number>(1);
  const [attempts, setAttempts] = useState<number>(0);
  const [levelSelectOpen, setLevelSelectOpen] = useState<boolean>(false);
  const [modalDismissed, setModalDismissed] = useState<boolean>(false);
  const [failReason, setFailReason] = useState<string>('');
  const [callout, setCallout] = useState<{ id: number; text: string; tone: 'gold' | 'red' | 'teal' } | null>(null);
  const [shakeClass, setShakeClass] = useState<boolean>(false);
  const [hiddenHintLevels, setHiddenHintLevels] = useState<number[]>([]);

  useEffect(() => {
    setHiddenHintLevels([]);
  }, [playerName]);

  const levelIdxRef = useRef(levelIdx);
  const phaseRef = useRef(phase);
  const runScoreRef = useRef(runScore);
  const attemptsRef = useRef(attempts);
  const hintUnlockedRef = useRef(hintUnlockedLevels);
  const calloutSeqRef = useRef(0);
  const calloutTimerRef = useRef<number | null>(null);

  levelIdxRef.current = levelIdx;
  phaseRef.current = phase;
  runScoreRef.current = runScore;
  attemptsRef.current = attempts;
  hintUnlockedRef.current = hintUnlockedLevels;

  const sceneApiRef = useRef<{
    loadLevel: (idx: number) => void;
    launchFormation: (formationId: string) => void;
    resetCamera: () => void;
  } | null>(null);

  const flashCallout = useCallback((text: string, tone: 'gold' | 'red' | 'teal' = 'gold') => {
    calloutSeqRef.current += 1;
    setCallout({ id: calloutSeqRef.current, text, tone });
    if (calloutTimerRef.current !== null) window.clearTimeout(calloutTimerRef.current);
    calloutTimerRef.current = window.setTimeout(() => setCallout(null), 1600);
  }, []);

  const triggerShake = useCallback(() => {
    setShakeClass(true);
    window.setTimeout(() => setShakeClass(false), 520);
  }, []);

  const goToLevel = useCallback((idx: number, resetTotal = false) => {
    const safeIdx = Math.max(0, Math.min(DAHI_LEVELS.length - 1, idx));
    setLevelIdx(safeIdx);
    setAttempts(0);
    attemptsRef.current = 0;
    if (resetTotal) {
      setRunScore(0);
      runScoreRef.current = 0;
    }
    setModalDismissed(false);
    setFailReason('');
    setPhase('SELECT');
    phaseRef.current = 'SELECT';
    sceneApiRef.current?.loadLevel(safeIdx);
  }, []);

  const handleAssembleAndClimb = useCallback(() => {
    if (phaseRef.current !== 'SELECT') return;
    playButtonTap();
    setModalDismissed(false);
    sceneApiRef.current?.launchFormation(selectedId);
  }, [selectedId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createCourtyardRenderer(container, 0x16112d, 0.022);
    const { scene, renderer } = studio;
    renderer.toneMappingExposure = 1.16;

    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      90
    );

    const camRig = createOrbitCameraRig(camera, container, {
      defaultTheta: 0.16,
      defaultPhi: 1.06,
      defaultRadius: 11.4,
      minRadius: 6.2,
      maxRadius: 17.5,
      minPhi: 0.42,
      maxPhi: 1.32,
    });
    camRigRef.current = camRig;

    // Optional subtle bloom strictly on High quality & real GPU
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!studio.isSoftwareGl && !isLowQuality()) {
      const w0 = Math.max(1, container.clientWidth);
      const h0 = Math.max(1, container.clientHeight);
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(w0, h0), 0.34, 0.45, 0.82);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    // Atmosphere & lighting
    const hemi = new THREE.HemisphereLight(0x6f86d6, 0x3b2416, 0.55);
    scene.add(hemi);
    const moonKey = new THREE.DirectionalLight(0xffe1b8, 1.35);
    moonKey.position.set(7, 13, 9);
    moonKey.castShadow = true;
    moonKey.shadow.mapSize.set(1024, 1024);
    moonKey.shadow.camera.near = 2;
    moonKey.shadow.camera.far = 36;
    moonKey.shadow.camera.left = -8;
    moonKey.shadow.camera.right = 8;
    moonKey.shadow.camera.top = 12;
    moonKey.shadow.camera.bottom = -3;
    scene.add(moonKey);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.5);
    rim.position.set(-8, 6, -7);
    scene.add(rim);

    const glowTex = createGlowSpriteTexture();
    const stars = createTwinklingStars(scene, 200, 32, 46);
    const fireflies = createFloatingFireflies(scene, 28, 11, 0.6, 5.2, 7.5);

    // Dynamic courtyard & pyramid groups
    const envGroup = new THREE.Group();
    scene.add(envGroup);
    const pyramidGroup = new THREE.Group();
    scene.add(pyramidGroup);
    const handiAnchor = new THREE.Group();
    scene.add(handiAnchor);

    // Baby Krishna character (tiny cute Bal Krishna!)
    const krishnaObj = createKrishnaModel();
    const krishnaRig = krishnaObj.userData.rig as ArticulatedCharacterRig;
    const krishnaBasePos = new THREE.Vector3(0, 0, 2.55);
    krishnaObj.position.copy(krishnaBasePos);
    scene.add(krishnaObj);

    const handiModel = createHandiPotModel();
    handiAnchor.add(handiModel.root);

    // Burst debris pool
    const bursts: BurstPiece[] = [];
    const shardGeo = new THREE.TetrahedronGeometry(0.14, 0);
    const splashGeo = new THREE.SphereGeometry(0.11, 7, 6);

    const spawnSplashBurst = (origin: THREE.Vector3, count: number) => {
      const palette = [0xfef3c7, 0xfde047, 0xf59e0b, 0xf97316, 0xc2410c, 0xffffff];
      for (let i = 0; i < count; i++) {
        const isButter = i % 3 === 0;
        const mat = new THREE.MeshBasicMaterial({
          color: palette[i % palette.length],
          transparent: true,
          opacity: 1,
        });
        const m = new THREE.Mesh(isButter ? splashGeo : shardGeo, mat);
        m.position.copy(origin);
        const a = Math.random() * Math.PI * 2;
        const sp = 1.6 + Math.random() * 4.4;
        scene.add(m);
        bursts.push({
          mesh: m,
          vx: Math.cos(a) * sp,
          vy: 1.5 + Math.random() * 4.8,
          vz: Math.sin(a) * sp,
          rx: (Math.random() - 0.5) * 9,
          ry: (Math.random() - 0.5) * 9,
          life: 0,
          maxLife: 1.1 + Math.random() * 0.7,
        });
      }
    };

    const spawnDustBurst = (origin: THREE.Vector3, count: number) => {
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: 0xd6b58f,
          transparent: true,
          opacity: 0.72,
        });
        const m = new THREE.Mesh(splashGeo, mat);
        m.position.set(
          origin.x + (Math.random() - 0.5) * 2.8,
          origin.y + 0.12,
          origin.z + (Math.random() - 0.5) * 1.4
        );
        const a = Math.random() * Math.PI * 2;
        scene.add(m);
        bursts.push({
          mesh: m,
          vx: Math.cos(a) * (1.2 + Math.random() * 2.2),
          vy: 0.8 + Math.random() * 1.8,
          vz: Math.sin(a) * (1.0 + Math.random() * 2.0),
          rx: 0,
          ry: 0,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.35,
        });
      }
    };

    // Runtime state for sequences
    let govindas: ActiveGovinda[] = [];
    let currentFormation: PyramidFormationDef = PYRAMID_FORMATIONS[0];
    let currentLevel = DAHI_LEVELS[0];
    let beamY = 7.2;
    let handiTargetY = 4.6;
    let isCorrectPick = false;
    let seqTimer = 0;
    let climbRowIdx = -1;
    let climbHopT = 0;
    let climbStartPos = new THREE.Vector3();
    let climbEndPos = new THREE.Vector3();
    let krishnaFallVel = new THREE.Vector3();
    let krishnaSpin = new THREE.Vector3();
    let potSmashed = false;
    let shakeMag = 0;
    let hitstopTimer = 0;
    let failShown = false;
    let winShown = false;
    let lanternLights: THREE.PointLight[] = [];
    let lanternHalos: THREE.Sprite[] = [];

    const clearPyramid = () => {
      govindas.forEach((gv) => {
        pyramidGroup.remove(gv.rig.root);
        disposeObject3D(gv.rig.root);
      });
      govindas = [];
      pyramidGroup.rotation.set(0, 0, 0);
      pyramidGroup.position.set(0, 0, 0);
    };

    const resetHandi = () => {
      potSmashed = false;
      handiModel.root.visible = true;
      handiModel.upperHalf.position.set(0, 0, 0);
      handiModel.upperHalf.rotation.set(0, 0, 0);
      handiModel.lowerHalf.position.set(0, -0.35, 0);
      handiModel.lowerHalf.rotation.set(0, 0, 0);
      handiModel.rope.visible = true;
    };

    const resetKrishna = () => {
      krishnaObj.position.copy(krishnaBasePos);
      krishnaObj.rotation.set(0, Math.PI, 0); // face pyramid (-Z) during idle anticipation
      krishnaFallVel.set(0, 0, 0);
      krishnaSpin.set(0, 0, 0);
    };

    const loadLevel = (idx: number) => {
      currentLevel = DAHI_LEVELS[Math.max(0, Math.min(DAHI_LEVELS.length - 1, idx))];
      clearPyramid();
      resetHandi();
      resetKrishna();

      // Clear old courtyard
      while (envGroup.children.length > 0) {
        const ch = envGroup.children.pop()!;
        disposeObject3D(ch);
      }

      const built = buildDahiCourtyard(currentLevel, glowTex);
      envGroup.add(built.root);
      beamY = built.beamY;
      lanternLights = built.lanternLights;
      lanternHalos = built.lanternHalos;

      const correct = getFormationById(currentLevel.correctFormationId);
      handiTargetY = getHandiTargetYForFormation(correct);

      // Update atmosphere & exposure
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(currentLevel.fogColor);
      }
      renderer.toneMappingExposure = currentLevel.exposure;

      // Anchor Handi from the overhead beam down to exact target height
      handiAnchor.position.set(currentLevel.handiOffsetX, beamY, 0);
      handiAnchor.rotation.set(0, 0, 0);
      const ropeLen = Math.max(0.8, beamY - handiTargetY);
      handiModel.rope.scale.set(1, ropeLen / 1.9, 1);
      handiModel.rope.position.y = -ropeLen / 2;
      handiModel.root.position.y = -ropeLen + 0.15;

      // Adjust default camera framing comfortably for 4-tier vs 5/6-tier pots
      const radius = correct.rows.length >= 6 ? 13.8 : correct.rows.length >= 5 ? 12.6 : 11.2;
      camRig.setDefaults(radius, 1.04, 0.16);
      camRig.reset();

      // Show a cheerful semicircle of waiting Govindas in the background
      const waitCount = 6;
      for (let i = 0; i < waitCount; i++) {
        const rig = createGovindaRig(i);
        const a = Math.PI * 0.18 + (i / (waitCount - 1)) * Math.PI * 0.64;
        const wx = Math.cos(a) * 3.8;
        const wz = -Math.sin(a) * 2.2 - 0.6;
        rig.root.position.set(wx, 0, wz);
        pyramidGroup.add(rig.root);
        govindas.push({
          rig,
          startX: wx,
          startY: 0,
          startZ: wz,
          targetX: wx,
          targetY: 0,
          targetZ: wz,
          row: 0,
          delay: 0,
          placed: true,
          vx: 0,
          vy: 0,
          vz: 0,
          rx: 0,
          ry: 0,
          rz: 0,
        });
      }
    };

    const launchFormation = (formationId: string) => {
      clearPyramid();
      resetHandi();
      resetKrishna();
      currentFormation = getFormationById(formationId);
      isCorrectPick = formationId === currentLevel.correctFormationId;
      const slots = computeFormationSlots(currentFormation);

      seqTimer = 0;
      climbRowIdx = -1;
      climbHopT = 0;
      failShown = false;
      winShown = false;

      slots.forEach((s, i) => {
        const rig = createGovindaRig(i);
        const side = i % 2 === 0 ? -1 : 1;
        const startX = side * (4.2 + Math.random() * 1.6);
        const startZ = 2.0 + Math.random() * 1.8;
        rig.root.position.set(startX, 0, startZ);
        pyramidGroup.add(rig.root);

        govindas.push({
          rig,
          startX,
          startY: 0,
          startZ,
          targetX: s.x,
          targetY: s.y,
          targetZ: s.z,
          row: s.row,
          delay: s.row * 0.28 + s.col * 0.08,
          placed: false,
          vx: 0,
          vy: 0,
          vz: 0,
          rx: 0,
          ry: 0,
          rz: 0,
        });
      });

      phaseRef.current = 'ASSEMBLING';
      setPhase('ASSEMBLING');
      flashCallout(`Assembling ${currentFormation.name}!`, 'teal');
    };

    const startTopple = (reason: string) => {
      setFailReason(reason);
      phaseRef.current = 'TOPPLE';
      setPhase('TOPPLE');
      seqTimer = 0;
      shakeMag = 0.28;
      sfxPyramidTopple();
      triggerShake();
      flashCallout('TIMBERRR!', 'red');

      // Launch every Govinda outward dramatically with spin & gravity
      govindas.forEach((gv, i) => {
        const signX = gv.targetX === 0 ? (i % 2 === 0 ? -1 : 1) : Math.sign(gv.targetX);
        gv.vx = signX * (2.2 + Math.random() * 2.8) + (Math.random() - 0.5) * 1.1;
        gv.vy = 1.6 + gv.row * 0.65 + Math.random() * 1.4;
        gv.vz = (Math.random() - 0.5) * 3.8 + 0.8;
        gv.rx = (Math.random() - 0.5) * 7.5;
        gv.ry = (Math.random() - 0.5) * 5.0;
        gv.rz = -signX * (3.2 + Math.random() * 4.5);
      });

      krishnaFallVel.set((Math.random() > 0.5 ? 1 : -1) * 2.4, 3.8, 2.2);
      krishnaSpin.set(3.2, 1.5, 4.2);
      spawnDustBurst(new THREE.Vector3(0, 0.2, 0), 14);
    };

    loadLevel(levelIdxRef.current);

    sceneApiRef.current = {
      loadLevel,
      launchFormation,
      resetCamera: () => camRig.reset(),
    };

    const onResize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      studio.resize(w, h, camera);
      if (composer) composer.setSize(w, h);
      if (bloomPass) bloomPass.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let time = 0;
    let frameId = 0;
    let lastTs = performance.now();

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      if (hitstopTimer > 0) {
        hitstopTimer = Math.max(0, hitstopTimer - dt);
        if (shakeMag > 0.004) {
          camera.position.x += (Math.random() - 0.5) * shakeMag;
          camera.position.y += (Math.random() - 0.5) * shakeMag;
        }
        if (composer) composer.render();
        else renderer.render(scene, camera);
        frameId = studio.scheduleNext(tick);
        return;
      }
      time += dt;

      // Ambient sky, fireflies, lantern flicker
      stars.update(time);
      fireflies.update(time, dt);
      lanternLights.forEach((l, i) => {
        l.intensity = 5.0 + Math.sin(time * 5.2 + i * 1.7) * 0.45;
      });
      lanternHalos.forEach((h, i) => {
        const s = 2.15 + Math.sin(time * 4.4 + i * 1.3) * 0.14;
        h.scale.set(s, s, 1);
      });

      // Gentle swinging Handi pendulum from overhead beam
      handiAnchor.rotation.z =
        Math.sin(time * currentLevel.swaySpeed) * currentLevel.swayAmp;

      // Sequence state machine
      const p = phaseRef.current;

      if (p === 'SELECT') {
        govindas.forEach((gv, i) => {
          animateArticulatedCharacter(gv.rig, dt, 0, time + i * 0.45);
        });
        krishnaObj.position.y = Math.abs(Math.sin(time * 3.8)) * 0.14;
        krishnaObj.rotation.y = Math.PI + Math.sin(time * 1.4) * 0.25;
        animateArticulatedCharacter(krishnaRig, dt, 0, time * 1.2);
      } else if (p === 'ASSEMBLING') {
        seqTimer += dt;
        let allPlaced = true;
        govindas.forEach((gv) => {
          const localT = (seqTimer - gv.delay) / 0.56;
          if (localT < 0) {
            allPlaced = false;
            animateArticulatedCharacter(gv.rig, dt, 0, time);
            return;
          }
          if (localT < 1) {
            allPlaced = false;
            const e = 1 - Math.pow(1 - localT, 3);
            const arcY = Math.sin(localT * Math.PI) * (1.2 + gv.row * 0.42);
            gv.rig.root.position.set(
              THREE.MathUtils.lerp(gv.startX, gv.targetX, e),
              THREE.MathUtils.lerp(gv.startY, gv.targetY, e) + arcY,
              THREE.MathUtils.lerp(gv.startZ, gv.targetZ, e)
            );
            animateArticulatedCharacter(gv.rig, dt, 1.0, time * 2);
          } else if (!gv.placed) {
            gv.placed = true;
            gv.rig.root.position.set(gv.targetX, gv.targetY, gv.targetZ);
            playStackPlace(gv.row, true);
            animateArticulatedCharacter(gv.rig, dt, 0, time);
          }
        });

        // Krishna eagerly watches & hops in place
        krishnaObj.position.y = Math.abs(Math.sin(time * 6.5)) * 0.22;
        animateArticulatedCharacter(krishnaRig, dt, 0, time * 1.6);

        if (allPlaced && seqTimer > 0.6) {
          phaseRef.current = 'CLIMBING';
          setPhase('CLIMBING');
          seqTimer = 0;
          climbRowIdx = -1;
          climbHopT = 1;
          flashCallout('Baby Krishna climbs!', 'gold');
        }
      } else if (p === 'CLIMBING') {
        seqTimer += dt;
        const maxRows = currentFormation.rows.length;

        // Slight nervous wobble if wrong formation
        if (!isCorrectPick) {
          const wobbleAmt = Math.min(0.14, seqTimer * 0.035);
          pyramidGroup.rotation.z = Math.sin(time * 9.5) * wobbleAmt;
        }

        if (climbHopT >= 1) {
          climbRowIdx += 1;
          if (climbRowIdx < maxRows) {
            climbHopT = 0;
            climbStartPos.copy(krishnaObj.position);
            // Pick center-most slot in that row
            const shift = (currentFormation.rowOffsets?.[climbRowIdx] ?? 0) * 0.88;
            climbEndPos.set(shift, (climbRowIdx + 1) * 0.94 + 0.02, 0.26);
            playSoftStep();
            playFluteNote(climbRowIdx % 5, 0.25, 0.14);
          } else {
            // Reached the very top of this formation!
            if (isCorrectPick) {
              // SMASH THE HANDI!
              potSmashed = true;
              handiModel.upperHalf.position.set(-0.35, 0.55, 0.25);
              handiModel.upperHalf.rotation.set(0.7, 0.4, -0.65);
              handiModel.lowerHalf.position.set(0.32, -0.85, -0.2);
              handiModel.lowerHalf.rotation.set(-0.85, 0.2, 0.72);
              handiModel.rope.visible = false;
              const potWorld = new THREE.Vector3();
              handiAnchor.getWorldPosition(potWorld);
              potWorld.y += handiModel.root.position.y;
              spawnSplashBurst(potWorld, 36);
              playHandiSmash();
              playVictoryCelebration();
              shakeMag = 0.34;
              hitstopTimer = 0.042;
              triggerShake();
              flashCallout('HANDI SMASHED!', 'gold');

              const bonus = Math.max(0, 150 - attemptsRef.current * 40);
              const earned = 260 + currentLevel.level * 55 + bonus;
              const nextScore = runScoreRef.current + earned;
              const usedHintOnLevel = hintUnlockedRef.current.includes(currentLevel.level);
              const earnedStars =
                attemptsRef.current === 0 ? (!usedHintOnLevel ? 3 : 2) : 1;
              runScoreRef.current = nextScore;
              setLastStars(earnedStars);
              setRunScore(nextScore);
              onRecordResult(
                earned,
                currentFormation.rows.length,
                nextScore,
                currentLevel.level,
                earnedStars
              );

              winShown = true;
              const nextPhase: Phase =
                currentLevel.level >= DAHI_LEVELS.length ? 'ALL_CLEAR' : 'LEVEL_WIN';
              phaseRef.current = nextPhase;
              setPhase(nextPhase);
            } else {
              // Wrong formation! Enter brief comedic reach/wobble moment before topple
              phaseRef.current = 'REACH_MISS';
              setPhase('REACH_MISS');
              seqTimer = 0;
              const diff = currentFormation.rows.length - getFormationById(currentLevel.correctFormationId).rows.length;
              if (diff < 0) {
                flashCallout('Too short to reach!', 'red');
              } else if (diff > 0) {
                flashCallout('Too tall & unsteady!', 'red');
              } else {
                flashCallout('Unsteady formation!', 'red');
              }
            }
          }
        } else {
          climbHopT = Math.min(1, climbHopT + dt * 2.15);
          const e = 1 - Math.pow(1 - climbHopT, 2);
          krishnaObj.position.set(
            THREE.MathUtils.lerp(climbStartPos.x, climbEndPos.x, e),
            THREE.MathUtils.lerp(climbStartPos.y, climbEndPos.y, e) + Math.sin(climbHopT * Math.PI) * 0.72,
            THREE.MathUtils.lerp(climbStartPos.z, climbEndPos.z, e)
          );
          krishnaObj.rotation.y = Math.PI * 0.92;
          animateArticulatedCharacter(krishnaRig, dt, 1.0, time * 2.4);
        }
      } else if (p === 'REACH_MISS') {
        seqTimer += dt;
        // Dramatic wobble grows stronger until collapse!
        const lean = Math.sin(time * 13.5) * (0.1 + seqTimer * 0.34);
        pyramidGroup.rotation.z = lean;
        krishnaObj.position.y =
          currentFormation.rows.length * 0.94 + Math.abs(Math.sin(time * 9)) * 0.24;
        krishnaObj.position.x = Math.sin(time * 13.5) * (0.15 + seqTimer * 0.3);
        krishnaRig.leftArm.rotation.x = -2.4;
        krishnaRig.rightArm.rotation.x = -2.4;

        if (seqTimer >= 1.15) {
          const correct = getFormationById(currentLevel.correctFormationId);
          const diff = currentFormation.rows.length - correct.rows.length;
          let reason = `Wrong formation — ${currentFormation.name} wobbled and collapsed!`;
          if (diff < 0) {
            reason = `Too short! Baby Krishna couldn't reach the Tier ${correct.rows.length} Handi pot with ${currentFormation.name}.`;
          } else if (diff > 0) {
            reason = `Too tall! ${currentFormation.name} lost balance next to the Tier ${correct.rows.length} pot and toppled.`;
          } else {
            reason = `Wrong balance! ${currentFormation.name} couldn't stay steady for this level's wind and angle.`;
          }
          startTopple(reason);
        }
      } else if (p === 'TOPPLE') {
        seqTimer += dt;
        pyramidGroup.rotation.z = THREE.MathUtils.damp(pyramidGroup.rotation.z, 0, 5, dt);

        govindas.forEach((gv) => {
          gv.vy -= 14.5 * dt;
          gv.rig.root.position.x += gv.vx * dt;
          gv.rig.root.position.y += gv.vy * dt;
          gv.rig.root.position.z += gv.vz * dt;
          if (gv.rig.root.position.y < 0.14) {
            gv.rig.root.position.y = 0.14;
            gv.vy = Math.abs(gv.vy) * 0.28;
            gv.vx *= 0.72;
            gv.vz *= 0.72;
            gv.rx *= 0.78;
            gv.ry *= 0.78;
            gv.rz *= 0.78;
          }
          gv.rig.root.rotation.x += gv.rx * dt;
          gv.rig.root.rotation.y += gv.ry * dt;
          gv.rig.root.rotation.z += gv.rz * dt;
        });

        krishnaFallVel.y -= 13.5 * dt;
        krishnaObj.position.addScaledVector(krishnaFallVel, dt);
        if (krishnaObj.position.y < 0.15) {
          krishnaObj.position.y = 0.15;
          krishnaFallVel.y = Math.abs(krishnaFallVel.y) * 0.32;
          krishnaFallVel.x *= 0.72;
          krishnaFallVel.z *= 0.72;
          krishnaSpin.multiplyScalar(0.76);
        }
        krishnaObj.rotation.x += krishnaSpin.x * dt;
        krishnaObj.rotation.z += krishnaSpin.z * dt;

        if (seqTimer >= 1.55 && !failShown) {
          failShown = true;
          const nextAtt = attemptsRef.current + 1;
          attemptsRef.current = nextAtt;
          setAttempts(nextAtt);
          phaseRef.current = 'WRONG_FAIL';
          setPhase('WRONG_FAIL');
        }
      } else if ((p === 'LEVEL_WIN' || p === 'ALL_CLEAR') && winShown) {
        // Baby Krishna celebrates atop the steady pyramid!
        krishnaObj.position.y =
          currentFormation.rows.length * 0.94 + Math.abs(Math.sin(time * 7.2)) * 0.24;
        krishnaObj.rotation.y = Math.sin(time * 2.1) * 0.4;
        krishnaRig.leftArm.rotation.x = -2.6 + Math.sin(time * 10) * 0.25;
        krishnaRig.rightArm.rotation.x = -2.6 - Math.sin(time * 10) * 0.25;
        if (potSmashed) {
          handiModel.upperHalf.position.y += dt * -0.4;
          handiModel.lowerHalf.position.y += dt * -0.85;
          handiModel.upperHalf.rotation.x += dt * 1.4;
          handiModel.lowerHalf.rotation.z -= dt * 1.8;
          if (handiModel.lowerHalf.position.y < -8) handiModel.root.visible = false;
        }
      }

      // Burst debris update
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          scene.remove(b.mesh);
          (b.mesh.material as THREE.Material).dispose();
          bursts.splice(i, 1);
          continue;
        }
        b.vy -= 10.5 * dt;
        b.mesh.position.x += b.vx * dt;
        b.mesh.position.y += b.vy * dt;
        b.mesh.position.z += b.vz * dt;
        b.mesh.rotation.x += b.rx * dt;
        b.mesh.rotation.y += b.ry * dt;
        (b.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - b.life / b.maxLife);
      }

      // Smooth orbit camera centered on pyramid + hanging Handi height
      const focusY = Math.min(3.8, handiTargetY * 0.5);
      camRig.update(dt, 0, focusY, 0, 0, 0);
      if (shakeMag > 0.004) {
        shakeMag *= Math.exp(-8.5 * dt);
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
      window.removeEventListener('resize', onResize);
      camRig.dispose();
      bursts.forEach((b) => {
        scene.remove(b.mesh);
        (b.mesh.material as THREE.Material).dispose();
      });
      shardGeo.dispose();
      splashGeo.dispose();
      clearPyramid();
      while (envGroup.children.length > 0) {
        disposeObject3D(envGroup.children.pop()!);
      }
      disposeObject3D(handiAnchor);
      disposeObject3D(krishnaObj);
      glowTex.dispose();
      if (composer) composer.dispose();
      if (bloomPass) bloomPass.dispose();
      sceneApiRef.current = null;
      studio.dispose();
    };
  }, [flashCallout, onRecordResult, triggerShake]);

  const currentLevel = DAHI_LEVELS[levelIdx];
  const selectedFormation = getFormationById(selectedId);
  const targetFormation = getFormationById(currentLevel.correctFormationId);
  const isHintUnlocked = hintUnlockedLevels.includes(currentLevel.level);
  const isHintRevealed = isHintUnlocked && !hiddenHintLevels.includes(currentLevel.level);
  const hintButtonDisabled = !isHintUnlocked && hintsLeft <= 0;

  const handleHintClick = useCallback(() => {
    if (isHintUnlocked) {
      playButtonTap();
      setHiddenHintLevels((prev) =>
        prev.includes(currentLevel.level)
          ? prev.filter((lvl) => lvl !== currentLevel.level)
          : [...prev, currentLevel.level]
      );
      return;
    }
    if (hintsLeft <= 0) return;
    playButtonTap();
    onUseHint(currentLevel.level);
    setHiddenHintLevels((prev) => prev.filter((lvl) => lvl !== currentLevel.level));
  }, [currentLevel.level, hintsLeft, isHintUnlocked, onUseHint]);

  return (
    <div className={`relative w-full h-screen overflow-hidden bg-[#0e0b22] flex flex-col ${shakeClass ? 'animate-caught-shake' : ''}`}>
      {/* Slim consistent top header */}
      <div className="relative z-20 shrink-0">
        <GameHeader
          compact
          title="Dahi Handi 3D"
          hint={`${currentLevel.title} · Pick the right Govinda pyramid!`}
          statLabel="Target"
          statValue={`Tier ${targetFormation.rows.length}`}
          secondaryLabel="Level"
          secondaryValue={`${currentLevel.level} / ${DAHI_LEVELS.length}`}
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
        />
      </div>

      {/* Unobstructed 3D Courtyard Viewport */}
      <div className="relative flex-1 min-h-0 touch-none select-none">
        <div ref={mountRef} className="absolute inset-0 z-0" />

        {/* Reset Camera & Controls Cheat-Sheet */}
        <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playButtonTap();
              sceneApiRef.current?.resetCamera();
            }}
            title="Reset camera (R)"
            aria-label="Reset camera"
            className="arcade-btn arcade-btn-ghost flex h-8 w-8 items-center justify-center rounded-full bg-[#160f32]/85 text-amber-200/90 hover:text-amber-100"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
          </button>
          <ControlsCheatSheet
            title="Dahi Handi"
            hints={[
              { keys: 'Click Card', action: 'Select pyramid' },
              { keys: 'Build & Climb', action: 'Test formation' },
              { keys: 'Lightbulb', action: 'Shared 3 hints' },
              { keys: 'Drag / Q·E', action: 'Orbit camera' },
              { keys: 'Scroll / Pinch', action: 'Zoom' },
              { keys: 'R', action: 'Reset camera' },
            ]}
          />
        </div>

        {/* Level Description & Shared 3-Hint Card */}
        <div className="pointer-events-auto absolute top-3 left-3 z-10 max-w-[min(80vw,460px)] rounded-xl border border-amber-300/30 bg-[#150e2e]/90 px-3.5 py-2 shadow-xl">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-amber-300 min-w-0">
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Lv {currentLevel.level}: {currentLevel.title}</span>
            </div>
            <button
              type="button"
              disabled={hintButtonDisabled}
              onClick={handleHintClick}
              title={
                hintButtonDisabled
                  ? 'No hints left across all 10 levels'
                  : isHintUnlocked
                  ? isHintRevealed
                    ? 'Hide this level’s hint (no hint spent)'
                    : 'Show this level’s hint (no hint spent)'
                  : 'Spend 1 of your 3 shared hints to reveal a clue'
              }
              className={`shrink-0 inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                hintButtonDisabled
                  ? 'cursor-not-allowed border-white/10 bg-white/5 text-cream-muted/50'
                  : isHintRevealed
                  ? 'border-amber-300/70 bg-amber-400/20 text-amber-100 hover:bg-amber-400/30'
                  : 'border-amber-300/40 bg-amber-500/10 text-amber-200 hover:border-amber-300/70 hover:bg-amber-400/20'
              }`}
            >
              <Lightbulb className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Hint ({hintsLeft} left)</span>
            </button>
          </div>
          <p className="mt-1 text-xs text-cream/92 leading-snug">
            {currentLevel.description}
          </p>
          {isHintRevealed && (
            <p className="mt-1.5 border-t border-amber-300/20 pt-1 text-xs text-amber-200 leading-snug">
              <span className="font-semibold text-amber-300">Hint: </span>
              {currentLevel.clue}
            </p>
          )}
        </div>

        {/* Floating Callout Toast */}
        {callout && (
          <div
            key={`dh-callout-${callout.id}`}
            className={`pointer-events-none absolute left-1/2 top-20 z-20 font-display text-2xl sm:text-3xl font-bold whitespace-nowrap drop-shadow-[0_2px_16px_rgba(0,0,0,0.95)] animate-callout ${
              callout.tone === 'red'
                ? 'text-red-300'
                : callout.tone === 'teal'
                ? 'text-teal-200'
                : 'text-amber-200'
            }`}
          >
            {callout.text}
          </div>
        )}

        {/* Formation Selector Dock (only during SELECT phase) */}
        {phase === 'SELECT' && (
          <div className="safe-bottom-bar safe-x absolute inset-x-0 bottom-0 z-10 w-full px-3 flex flex-col items-center gap-2 pointer-events-none">
            <div className="pointer-events-auto w-full max-w-5xl rounded-2xl border border-amber-300/32 bg-[#140d2d]/92 p-2.5 sm:p-3 shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2 px-1">
                <div className="flex items-center gap-2 text-xs text-cream-muted">
                  <span>Selected:</span>
                  <strong className="text-amber-200">{selectedFormation.name}</strong>
                  <span className="hidden sm:inline text-cream-muted/80">
                    · {selectedFormation.rows.length} tiers · {selectedFormation.stability}% steady
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="hidden md:inline text-[11px] text-cream-muted tabular-nums">
                    Score: <strong className="text-amber-300">{runScore}</strong> · Best: {bestScore}
                  </span>
                  <button
                    type="button"
                    onClick={handleAssembleAndClimb}
                    className="arcade-btn arcade-btn-gold gold-shimmer inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs sm:text-sm font-semibold min-h-[36px]"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Build &amp; Climb!</span>
                  </button>
                </div>
              </div>

              {/* Scrollable / Grid list of all 10 distinct pyramid formations */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 max-h-[152px] overflow-y-auto pr-0.5">
                {PYRAMID_FORMATIONS.map((f) => {
                  const active = f.id === selectedId;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        playButtonTap();
                        setSelectedId(f.id);
                      }}
                      className={`group flex flex-col items-center rounded-xl border px-2 py-1.5 text-center transition-all ${
                        active
                          ? 'border-amber-300 bg-amber-500/20 shadow-[0_0_14px_rgba(251,191,36,0.28)]'
                          : 'border-white/12 bg-[#1e1542]/80 hover:border-amber-300/45 hover:bg-[#271b54]'
                      }`}
                    >
                      <FormationGlyph formation={f} active={active} />
                      <span
                        className={`mt-0.5 text-[11px] font-semibold leading-tight truncate w-full ${
                          active ? 'text-amber-100' : 'text-cream'
                        }`}
                      >
                        {f.name}
                      </span>
                      <span className="text-[10px] text-cream-muted/85 leading-tight">
                        {f.rows.length}T · {f.stability}% steady
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Wrong Formation / Topple Retry Modal (with top-right X close button) */}
        {phase === 'WRONG_FAIL' && !modalDismissed && (
          <div className="safe-modal fixed inset-0 z-30 flex items-center justify-center bg-[#070516]/60">
            <div className="safe-modal-panel animate-pop-in relative w-full max-w-[400px] rounded-2xl border border-red-400/45 bg-[linear-gradient(165deg,rgba(48,18,36,0.96)_0%,rgba(20,10,28,0.97)_100%)] p-6 text-center shadow-2xl">
              <button
                type="button"
                onClick={() => {
                  playButtonTap();
                  setModalDismissed(true);
                }}
                aria-label="Close modal"
                className="arcade-btn arcade-btn-ghost absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-lg text-cream-muted hover:text-cream"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>

              <h2 className="font-display text-2xl font-bold text-orange-200">
                Wrong formation — Krishna couldn&apos;t reach!
              </h2>
              <p className="mt-2 text-sm text-cream-muted leading-relaxed">
                {failReason}
              </p>
              <p className="mt-2 text-xs text-amber-200/90">
                {isHintUnlocked ? `Hint: ${currentLevel.clue}` : currentLevel.description}
              </p>

              <div className="mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playButtonTap();
                    setModalDismissed(false);
                    setPhase('SELECT');
                    phaseRef.current = 'SELECT';
                    sceneApiRef.current?.loadLevel(levelIdx);
                  }}
                  className="arcade-btn arcade-btn-gold gold-shimmer inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold min-h-[44px]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Try Another Formation</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Level Win / All Clear Modal (with top-right X close button) */}
        {(phase === 'LEVEL_WIN' || phase === 'ALL_CLEAR') && !modalDismissed && (
          <div className="safe-modal fixed inset-0 z-30 flex items-center justify-center bg-[#070516]/60">
            <div className="safe-modal-panel animate-pop-in relative w-full max-w-[400px] rounded-2xl border border-amber-300/50 bg-[linear-gradient(165deg,rgba(38,24,72,0.96)_0%,rgba(16,12,38,0.97)_100%)] p-6 text-center shadow-2xl">
              <button
                type="button"
                onClick={() => {
                  playButtonTap();
                  setModalDismissed(true);
                }}
                aria-label="Close modal"
                className="arcade-btn arcade-btn-ghost absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-lg text-cream-muted hover:text-cream"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full border border-amber-300/45 bg-amber-400/15">
                <CheckCircle2 className="h-7 w-7 text-amber-300" aria-hidden="true" />
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-bold text-amber-200">
                {phase === 'ALL_CLEAR' ? 'Royal Handi Champion!' : 'Handi Smashed!'}
              </h2>
              <div className="mt-2 flex flex-col items-center gap-2">
                <StarRating stars={lastStars} size="lg" />
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/65 bg-gradient-to-r from-amber-500/20 to-yellow-500/15 px-3 py-1 text-xs font-bold text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.3)]">
                  <Droplets className="h-3.5 w-3.5 text-amber-300 fill-amber-400/80" aria-hidden="true" />
                  <span>+{LEVEL_CLEAR_DROPS_REWARD} Golden Makhan Drops</span>
                </div>
              </div>
              <p className="mt-1.5 text-sm text-cream-muted">
                {phase === 'ALL_CLEAR'
                  ? `Baby Krishna conquered all 10 human pyramids with ${playerName}!`
                  : `${targetFormation.name} stood rock steady for Level ${currentLevel.level}!`}
              </p>

              <div className="mt-4 flex items-center justify-center gap-4 text-sm tabular-nums">
                <span className="text-cream-muted">
                  Run Score: <strong className="text-amber-300">{runScore}</strong>
                </span>
                <span className="text-cream-muted">
                  Best: <strong className="text-teal-200">{Math.max(bestScore, runScore)}</strong>
                </span>
              </div>

              <div className="mt-5 flex flex-col gap-2">
                {phase === 'LEVEL_WIN' ? (
                  <button
                    type="button"
                    onClick={() => {
                      playButtonTap();
                      goToLevel(levelIdx + 1, false);
                    }}
                    className="arcade-btn arcade-btn-gold gold-shimmer inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold min-h-[44px]"
                  >
                    <span>Next Level</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      playButtonTap();
                      goToLevel(0, true);
                    }}
                    className="arcade-btn arcade-btn-gold gold-shimmer inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold min-h-[44px]"
                  >
                    <span>Play Again</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    playButtonTap();
                    goToLevel(levelIdx, false);
                  }}
                  className="arcade-btn arcade-btn-ghost inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium min-h-[42px]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Replay Level</span>
                </button>

                <ShareScoreButton
                  className="w-full"
                  label="Share on WhatsApp"
                  payload={{
                    kind: 'level',
                    playerName,
                    gameTitle: 'Dahi Handi 3D',
                    level: currentLevel.level,
                    score: runScore,
                    stars: lastStars,
                    totalStars: Math.max(countGameStars(levelStars), lastStars),
                    festivalScore: festivalScore || runScore,
                    allClear: phase === 'ALL_CLEAR',
                  }}
                />

                <button
                  type="button"
                  onClick={() => {
                    playButtonTap();
                    onOpenLeaderboard();
                  }}
                  className="arcade-btn arcade-btn-ghost inline-flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-semibold text-amber-200 min-h-[38px]"
                >
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>View Leaderboard</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Level Select Modal */}
      {levelSelectOpen && (
        <LevelSelectModal
          gameTitle="Dahi Handi 3D"
          entries={DAHI_LEVEL_ENTRIES}
          currentLevelIdx={levelIdx}
          levelsCleared={levelsCleared}
          levelStars={levelStars}
          onSelect={(idx) => {
            setLevelSelectOpen(false);
            goToLevel(idx, false);
          }}
          onClose={() => setLevelSelectOpen(false)}
        />
      )}
    </div>
  );
}
