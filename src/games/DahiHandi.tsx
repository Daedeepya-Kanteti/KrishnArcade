// Game 3: Dahi Handi 3D — Stylized Low-Poly Vertical Pyramid Timing Stacker.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GameHeader } from '../components/GameHeader';
import { LevelSelectModal } from '../components/LevelSelectModal';
import {
  createCourtyardRenderer,
  createFloatingFireflies,
  createLanternPillar,
  createTwinklingStars,
  disposeObject3D,
  setupCourtyardLights,
} from '../three/sceneUtils';
import { createHandiPotModel, createKrishnaModel } from '../three/models';
import {
  playButtonTap,
  playCaughtSound,
  playHandiSmash,
  playStackPlace,
} from '../utils/sound';

type Phase = 'IDLE' | 'PLAYING' | 'LEVEL_WIN' | 'ALL_CLEAR' | 'GAME_OVER';

interface DahiLevelDef {
  level: number;
  title: string;
  targetTiers: number;
  baseSpeed: number;
  maxSpeed: number;
  perfectRatio: number; // Never below 0.07 (7%) so snapping always feels fair
  swayAmp: number;
  swaySpeed: number;
  skyColor: number;
  groundColor: number;
  lanternCount: 2 | 4 | 6;
}

const DH_LEVELS: DahiLevelDef[] = [
  { level: 1, title: 'Courtyard Warmup', targetTiers: 5, baseSpeed: 2.1, maxSpeed: 2.95, perfectRatio: 0.12, swayAmp: 0.055, swaySpeed: 1.5, skyColor: 0x261547, groundColor: 0x311a4f, lanternCount: 2 },
  { level: 2, title: 'Evening Lamps', targetTiers: 6, baseSpeed: 2.3, maxSpeed: 3.3, perfectRatio: 0.115, swayAmp: 0.075, swaySpeed: 1.65, skyColor: 0x221443, groundColor: 0x2b1749, lanternCount: 2 },
  { level: 3, title: 'Marigold Street', targetTiers: 6, baseSpeed: 2.5, maxSpeed: 3.6, perfectRatio: 0.11, swayAmp: 0.09, swaySpeed: 1.8, skyColor: 0x29143d, groundColor: 0x341946, lanternCount: 2 },
  { level: 4, title: 'Temple Square', targetTiers: 7, baseSpeed: 2.65, maxSpeed: 3.9, perfectRatio: 0.105, swayAmp: 0.11, swaySpeed: 1.9, skyColor: 0x1d123e, groundColor: 0x251646, lanternCount: 4 },
  { level: 5, title: 'Govinda Chorus', targetTiers: 7, baseSpeed: 2.8, maxSpeed: 4.2, perfectRatio: 0.10, swayAmp: 0.125, swaySpeed: 2.0, skyColor: 0x16123a, groundColor: 0x1f1942, lanternCount: 4 },
  { level: 6, title: 'Lantern Procession', targetTiers: 8, baseSpeed: 2.95, maxSpeed: 4.45, perfectRatio: 0.095, swayAmp: 0.14, swaySpeed: 2.1, skyColor: 0x121d38, groundColor: 0x182644, lanternCount: 4 },
  { level: 7, title: 'Peacock Plaza', targetTiers: 9, baseSpeed: 3.1, maxSpeed: 4.7, perfectRatio: 0.09, swayAmp: 0.16, swaySpeed: 2.2, skyColor: 0x101c34, groundColor: 0x16243d, lanternCount: 4 },
  { level: 8, title: 'Starlit Climb', targetTiers: 10, baseSpeed: 3.25, maxSpeed: 4.95, perfectRatio: 0.085, swayAmp: 0.18, swaySpeed: 2.35, skyColor: 0x120f31, groundColor: 0x1a153a, lanternCount: 6 },
  { level: 9, title: 'Midnight Revel', targetTiers: 11, baseSpeed: 3.4, maxSpeed: 5.2, perfectRatio: 0.078, swayAmp: 0.205, swaySpeed: 2.45, skyColor: 0x110a29, groundColor: 0x191035, lanternCount: 6 },
  { level: 10, title: 'Janmashtami Peak', targetTiers: 12, baseSpeed: 3.55, maxSpeed: 5.45, perfectRatio: 0.072, swayAmp: 0.23, swaySpeed: 2.6, skyColor: 0x0d0824, groundColor: 0x160d30, lanternCount: 6 },
];

const DAHI_LEVEL_ENTRIES = DH_LEVELS.map((l) => ({
  level: l.level,
  title: l.title,
  meta: `${l.targetTiers} tiers`,
}));

const BASE_WIDTH = 4.6;
const TIER_H = 0.54;
const TIER_D = 1.15;

const TIER_COLORS = [
  0xc2410c,
  0x0d9488,
  0xea580c,
  0x4f46e5,
  0xd97706,
  0xbe185d,
  0x0f766e,
  0xf59e0b,
];

interface StackedData {
  x: number;
  width: number;
  group: THREE.Group;
}

interface FallingChunk {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vrotZ: number;
  life: number;
}

interface BurstPiece {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  vrot: number;
  life: number;
  maxLife: number;
}

function buildGovindaTierGroup(width: number, height: number, colorHex: number, isPerfect = false): THREE.Group {
  const g = new THREE.Group();

  const blockMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.62,
    metalness: 0.1,
    emissive: isPerfect ? 0xf59e0b : 0x000000,
    emissiveIntensity: isPerfect ? 0.35 : 0,
    flatShading: true,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xfcd34d,
    roughness: 0.3,
    metalness: 0.72,
    flatShading: true,
  });

  const block = new THREE.Mesh(new THREE.BoxGeometry(width, height * 0.72, TIER_D), blockMat);
  block.position.y = height * 0.36;
  block.castShadow = true;
  block.receiveShadow = true;
  g.add(block);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.07, TIER_D + 0.04), trimMat);
  trim.position.y = height * 0.72;
  g.add(trim);

  // Cute stylized low-poly Govinda heads standing along the tier
  const headCount = Math.max(1, Math.min(7, Math.floor(width / 0.68)));
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    roughness: 0.65,
    flatShading: true,
  });
  for (let i = 0; i < headCount; i++) {
    const frac = headCount === 1 ? 0 : (i / (headCount - 1) - 0.5) * (width - 0.52);
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.145, 0), headMat);
    head.position.set(frac, height * 0.88, 0.12);
    head.castShadow = true;
    g.add(head);
  }

  return g;
}

interface DahiHandiProps {
  bestScore: number;
  levelsCleared: number;
  muted: boolean;
  onToggleMute: () => void;
  onBack: () => void;
  onRecordResult: (
    deltaScore: number,
    tiersReached: number,
    runScore: number,
    levelCleared: number
  ) => void;
}

export function DahiHandi({
  bestScore,
  levelsCleared,
  muted,
  onToggleMute,
  onBack,
  onRecordResult,
}: DahiHandiProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [levelIdx, setLevelIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>('IDLE');
  const [levelSelectOpen, setLevelSelectOpen] = useState(false);
  const [tierCount, setTierCount] = useState(0);
  const [score, setScore] = useState(0);
  const [perfectStreak, setPerfectStreak] = useState(0);
  const [localBest, setLocalBest] = useState(bestScore);
  const [callout, setCallout] = useState<string | null>(null);

  const levelIdxRef = useRef(0);
  const phaseRef = useRef<Phase>('IDLE');
  const levelSelectOpenRef = useRef(false);
  const localBestRef = useRef(bestScore);
  const scoreRef = useRef(0);
  const perfectStreakRef = useRef(0);
  const calloutTimerRef = useRef<number | null>(null);

  const onRecordRef = useRef(onRecordResult);
  useEffect(() => {
    onRecordRef.current = onRecordResult;
  }, [onRecordResult]);

  useEffect(() => {
    setLocalBest(bestScore);
    localBestRef.current = bestScore;
  }, [bestScore]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    levelSelectOpenRef.current = levelSelectOpen;
  }, [levelSelectOpen]);

  const flashCallout = useCallback((msg: string) => {
    setCallout(msg);
    if (calloutTimerRef.current !== null) window.clearTimeout(calloutTimerRef.current);
    calloutTimerRef.current = window.setTimeout(() => setCallout(null), 980);
  }, []);

  const gameApiRef = useRef<{
    loadLevel: (idx: number, autoStart: boolean) => void;
    lock: () => void;
  } | null>(null);

  const startLevel = useCallback((idx: number, resetScore = false) => {
    playButtonTap();
    levelIdxRef.current = idx;
    setLevelIdx(idx);
    setLevelSelectOpen(false);
    setTierCount(0);
    setCallout(null);
    setPerfectStreak(0);
    perfectStreakRef.current = 0;
    if (resetScore) {
      setScore(0);
      scoreRef.current = 0;
    }
    phaseRef.current = 'PLAYING';
    setPhase('PLAYING');
    gameApiRef.current?.loadLevel(idx, true);
  }, []);

  const previewLevel = useCallback((idx: number) => {
    levelIdxRef.current = idx;
    setLevelIdx(idx);
    setLevelSelectOpen(false);
    setTierCount(0);
    setCallout(null);
    setPerfectStreak(0);
    perfectStreakRef.current = 0;
    phaseRef.current = 'IDLE';
    setPhase('IDLE');
    gameApiRef.current?.loadLevel(idx, false);
  }, []);

  const handleLock = useCallback(() => {
    if (phaseRef.current === 'PLAYING' && !levelSelectOpenRef.current) {
      gameApiRef.current?.lock();
    }
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createCourtyardRenderer(container, DH_LEVELS[0].skyColor, 0.025);
    const { renderer, scene, isSoftwareGl } = studio;

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    const baseCamPos = new THREE.Vector3(0, 4.4, 11.4);
    const lookAt = new THREE.Vector3(0, 2.7, 0);

    const updateFit = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      studio.resize(w, h, camera);
      const aspect = w / h;
      const lvl = DH_LEVELS[levelIdxRef.current];
      const topY = lvl.targetTiers * TIER_H + 2.4;
      const heightScale = Math.max(1.0, topY / 6.3);
      const pull = (aspect < 1.1 ? 1.1 / Math.max(0.55, aspect) : 1.0) * heightScale;
      lookAt.set(0, Math.max(2.4, topY * 0.44), 0);
      baseCamPos.set(0, Math.max(3.8, topY * 0.62), 11.0 * pull);
      camera.position.copy(baseCamPos);
      camera.lookAt(lookAt);
    };

    setupCourtyardLights(scene, isSoftwareGl, 9);
    const stars = createTwinklingStars(scene, 145, 16, 40);
    const fireflies = createFloatingFireflies(scene, 28, 8.2, 0.6, 8.2, 6);

    // Courtyard ground plaza
    const floorMat = new THREE.MeshStandardMaterial({
      color: DH_LEVELS[0].groundColor,
      roughness: 0.9,
      metalness: 0.05,
      flatShading: true,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);

    // Circular stone pedestal stage
    const stageDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 4.2, 0.25, 12),
      new THREE.MeshStandardMaterial({
        color: 0x92400e,
        roughness: 0.82,
        flatShading: true,
      })
    );
    stageDisc.position.y = 0.125;
    stageDisc.receiveShadow = true;
    scene.add(stageDisc);

    // 6 Flanking glowing lantern pillars (2 on L1-3, 4 on L4-7, 6 on L8-10)
    const lanternPositions: Array<[number, number, number, boolean]> = [
      [-5.2, -2.1, 3.6, true],
      [5.2, -2.1, 3.6, true],
      [-7.2, -3.4, 4.4, false],
      [7.2, -3.4, 4.4, false],
      [-3.9, -4.6, 5.2, true],
      [3.9, -4.6, 5.2, true],
    ];
    const lanternPillars = lanternPositions.map(([lx, lz, h, warm]) => {
      const p = createLanternPillar(h, warm);
      p.position.set(lx, 0, lz);
      scene.add(p);
      return p;
    });

    // Hanging 3D clay Handi pot at top (height updates per level)
    const handi = createHandiPotModel();
    let handiRestY = DH_LEVELS[0].targetTiers * TIER_H + 1.95;
    handi.root.position.set(0, handiRestY, 0);
    scene.add(handi.root);

    // Dynamic stack containers
    const stackGroup = new THREE.Group();
    scene.add(stackGroup);

    const applyStageTheme = (idx: number) => {
      const lvl = DH_LEVELS[idx];
      scene.background = new THREE.Color(lvl.skyColor);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(lvl.skyColor);
      }
      floorMat.color.setHex(lvl.groundColor);
      lanternPillars.forEach((p, i) => {
        p.visible = i < lvl.lanternCount;
      });
      handiRestY = lvl.targetTiers * TIER_H + 1.95;
      handi.root.position.set(0, handiRestY, 0);
      updateFit();
    };
    applyStageTheme(0);

    const stacked: StackedData[] = [];
    let activeGroup: THREE.Group | null = null;
    let activeX = 0;
    let activeW = BASE_WIDTH;
    let activeDir = 1;
    let potSmashed = false;
    let smashTimer = 0;
    let shakeMag = 0;
    let krishnaVictoryObj: THREE.Group | null = null;

    const fallingChunks: FallingChunk[] = [];
    const burstPieces: BurstPiece[] = [];
    const chunkGeo = new THREE.BoxGeometry(1, 1, 1);
    const petalGeo = new THREE.OctahedronGeometry(0.11, 0);

    // Expanding golden glow ring on PERFECT snap
    const glowRingMat = new THREE.MeshBasicMaterial({
      color: 0xfcd34d,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const glowRing = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.15, 28), glowRingMat);
    glowRing.rotation.x = -Math.PI / 2;
    scene.add(glowRing);
    let glowRingLife = 0;

    const clearDynamic = () => {
      disposeObject3D(stackGroup);
      stackGroup.clear();
      stacked.length = 0;
      if (activeGroup) {
        disposeObject3D(activeGroup);
        scene.remove(activeGroup);
        activeGroup = null;
      }
      if (krishnaVictoryObj) {
        disposeObject3D(krishnaVictoryObj);
        scene.remove(krishnaVictoryObj);
        krishnaVictoryObj = null;
      }
      fallingChunks.forEach((f) => {
        scene.remove(f.mesh);
        (f.mesh.material as THREE.Material).dispose();
      });
      fallingChunks.length = 0;
      burstPieces.forEach((b) => {
        scene.remove(b.mesh);
        (b.mesh.material as THREE.Material).dispose();
      });
      burstPieces.length = 0;
      potSmashed = false;
      smashTimer = 0;
      handi.upperHalf.position.set(0, -0.35, 0);
      handi.upperHalf.rotation.set(0, 0, 0);
      handi.lowerHalf.position.set(0, -0.35, 0);
      handi.lowerHalf.rotation.set(0, 0, 0);
      handi.rope.visible = true;
    };

    const spawnBurst = (cx: number, cy: number, cz: number, count: number, isSmash: boolean) => {
      const palette = isSmash
        ? [0xfffbeb, 0xfef3c7, 0xf59e0b, 0xea580c, 0xfcd34d, 0xc2410c, 0x2dd4bf]
        : [0xfef3c7, 0xfcd34d, 0xf59e0b];
      for (let i = 0; i < count; i++) {
        const isCurd = isSmash && i % 3 === 0;
        const mat = new THREE.MeshBasicMaterial({
          color: isCurd ? 0xfffbeb : palette[i % palette.length],
          transparent: true,
          opacity: 1,
        });
        const m = new THREE.Mesh(petalGeo, mat);
        m.position.set(cx + (Math.random() - 0.5) * 0.4, cy, cz + (Math.random() - 0.5) * 0.4);
        if (!isCurd) m.scale.set(1.3, 0.55, 1.0);
        scene.add(m);
        const angle = Math.random() * Math.PI * 2;
        const speed = (isSmash ? 2.2 : 1.1) + Math.random() * (isSmash ? 4.8 : 2.2);
        burstPieces.push({
          mesh: m,
          vx: Math.cos(angle) * speed,
          vy: (isSmash ? 2.6 : 1.5) + Math.random() * (isSmash ? 4.2 : 2.2),
          vz: Math.sin(angle) * speed,
          vrot: (Math.random() - 0.5) * 10,
          life: 0,
          maxLife: isSmash ? 1.2 + Math.random() * 0.8 : 0.65 + Math.random() * 0.35,
        });
      }
    };

    const addBaseTier = () => {
      const baseG = buildGovindaTierGroup(BASE_WIDTH, TIER_H, TIER_COLORS[0], true);
      baseG.position.set(0, 0.25, 0);
      stackGroup.add(baseG);
      stacked.push({ x: 0, width: BASE_WIDTH, group: baseG });
    };

    const spawnActiveMover = () => {
      const level = stacked.length; // 1..7
      activeDir = level % 2 === 0 ? 1 : -1;
      activeX = activeDir === 1 ? -4.2 : 4.2;
      activeGroup = buildGovindaTierGroup(
        activeW,
        TIER_H,
        TIER_COLORS[level % TIER_COLORS.length],
        false
      );
      activeGroup.position.set(activeX, 0.25 + level * TIER_H, 0);
      scene.add(activeGroup);
    };

    addBaseTier();

    const loadLevel = (idx: number, autoStart: boolean) => {
      clearDynamic();
      applyStageTheme(idx);
      activeW = BASE_WIDTH;
      addBaseTier();
      if (autoStart) {
        spawnActiveMover();
      }
    };

    const lock = () => {
      if (phaseRef.current !== 'PLAYING' || !activeGroup) return;
      const lvl = DH_LEVELS[levelIdxRef.current];

      const prev = stacked[stacked.length - 1];
      const nextLevel = stacked.length;
      const tierY = 0.25 + nextLevel * TIER_H;

      const currLeft = activeX - activeW / 2;
      const currRight = activeX + activeW / 2;
      const prevLeft = prev.x - prev.width / 2;
      const prevRight = prev.x + prev.width / 2;

      const overlapLeft = Math.max(currLeft, prevLeft);
      const overlapRight = Math.min(currRight, prevRight);
      const overlapW = overlapRight - overlapLeft;

      if (overlapW <= 0.14) {
        // Missed completely
        const mat = new THREE.MeshStandardMaterial({
          color: TIER_COLORS[nextLevel % TIER_COLORS.length],
          flatShading: true,
        });
        const chunk = new THREE.Mesh(chunkGeo, mat);
        chunk.scale.set(activeW, TIER_H * 0.72, TIER_D);
        chunk.position.set(activeX, tierY + TIER_H * 0.36, 0);
        scene.add(chunk);
        fallingChunks.push({
          mesh: chunk,
          vx: activeX < prev.x ? -1.8 : 1.8,
          vy: 1.5,
          vrotZ: activeX < prev.x ? 3.5 : -3.5,
          life: 0,
        });
        scene.remove(activeGroup);
        activeGroup = null;
        shakeMag = 0.35;
        playCaughtSound();
        const reached = stacked.length - 1;
        if (scoreRef.current > localBestRef.current) {
          localBestRef.current = scoreRef.current;
          setLocalBest(scoreRef.current);
        }
        onRecordRef.current(0, reached, scoreRef.current, 0);
        phaseRef.current = 'GAME_OVER';
        setPhase('GAME_OVER');
        return;
      }

      const diff = activeX - prev.x;
      const isPerfect = Math.abs(diff) <= prev.width * lvl.perfectRatio;
      const placedX = isPerfect ? prev.x : (overlapLeft + overlapRight) / 2;
      const placedW = isPerfect ? prev.width : overlapW;

      // Spawn falling trimmed overhang chunk if misaligned beyond PERFECT window
      if (!isPerfect && placedW < activeW - 0.05) {
        const trimLeft = diff < 0;
        const cutW = activeW - placedW;
        const cutX = trimLeft ? currLeft + cutW / 2 : currRight - cutW / 2;
        const mat = new THREE.MeshStandardMaterial({
          color: TIER_COLORS[nextLevel % TIER_COLORS.length],
          flatShading: true,
        });
        const chunk = new THREE.Mesh(chunkGeo, mat);
        chunk.scale.set(Math.max(0.14, cutW), TIER_H * 0.72, TIER_D);
        chunk.position.set(cutX, tierY + TIER_H * 0.36, 0);
        scene.add(chunk);
        fallingChunks.push({
          mesh: chunk,
          vx: trimLeft ? -2.2 : 2.2,
          vy: 1.2,
          vrotZ: trimLeft ? 3.8 : -3.8,
          life: 0,
        });
      }

      scene.remove(activeGroup);
      activeGroup = null;

      const placedGroup = buildGovindaTierGroup(
        placedW,
        TIER_H,
        TIER_COLORS[nextLevel % TIER_COLORS.length],
        isPerfect
      );
      placedGroup.position.set(placedX, tierY, 0);
      stackGroup.add(placedGroup);
      stacked.push({ x: placedX, width: placedW, group: placedGroup });
      activeW = placedW;

      const nextStreak = isPerfect ? perfectStreakRef.current + 1 : 0;
      perfectStreakRef.current = nextStreak;
      setPerfectStreak(nextStreak);
      const streakBonus = isPerfect ? 50 + Math.max(0, nextStreak - 1) * 25 : 0;
      const earned = 45 + lvl.level * 10 + nextLevel * 15 + streakBonus;
      scoreRef.current += earned;
      setScore(scoreRef.current);
      setTierCount(nextLevel);

      if (isPerfect) {
        glowRing.position.set(placedX, tierY + 0.04, 0);
        glowRing.scale.setScalar(0.8);
        glowRingLife = 0.55;
        spawnBurst(placedX, tierY + TIER_H, 0, 22, false);
      }

      if (nextLevel >= lvl.targetTiers) {
        // Smash the hanging 3D clay Handi pot!
        const isFinale = levelIdxRef.current === DH_LEVELS.length - 1;
        const bonus = 220 + lvl.level * 30 + (isFinale ? 300 : 0);
        scoreRef.current += bonus;
        setScore(scoreRef.current);
        if (scoreRef.current > localBestRef.current) {
          localBestRef.current = scoreRef.current;
          setLocalBest(scoreRef.current);
        }
        potSmashed = true;
        smashTimer = 0;
        handi.rope.visible = false;
        shakeMag = isFinale ? 0.6 : 0.48;
        spawnBurst(0, handiRestY - 0.3, 0, isFinale ? 130 : 92, true);
        playHandiSmash();
        flashCallout(`Handi Smashed! +${bonus}`);

        // Victory Krishna standing atop the peak!
        krishnaVictoryObj = createKrishnaModel();
        krishnaVictoryObj.scale.setScalar(0.92);
        krishnaVictoryObj.position.set(placedX, tierY + TIER_H * 0.72, 0);
        scene.add(krishnaVictoryObj);

        onRecordRef.current(earned + bonus, nextLevel, scoreRef.current, lvl.level);
        const nextPhase: Phase = isFinale ? 'ALL_CLEAR' : 'LEVEL_WIN';
        phaseRef.current = nextPhase;
        setPhase(nextPhase);
        return;
      }

      shakeMag = isPerfect ? 0.16 : 0.11;
      playStackPlace(nextLevel, isPerfect);
      flashCallout(
        isPerfect
          ? nextStreak > 1
            ? `PERFECT! x${nextStreak} +${streakBonus}`
            : `PERFECT! +${streakBonus}`
          : `Tier ${nextLevel}/${lvl.targetTiers}`
      );
      onRecordRef.current(earned, nextLevel, scoreRef.current, 0);
      spawnActiveMover();
    };

    gameApiRef.current = { loadLevel, lock };

    const onPointerDown = (e: PointerEvent) => {
      if (levelSelectOpenRef.current) return;
      if ((e.target as Element | null)?.closest?.('button')) return;
      if (phaseRef.current === 'PLAYING') lock();
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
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

      // Gentle sway of hanging Handi pot scaling with level
      const currLvl = DH_LEVELS[levelIdxRef.current];
      if (!potSmashed) {
        handi.root.rotation.z = Math.sin(elapsed * currLvl.swaySpeed) * currLvl.swayAmp;
      } else {
        smashTimer += dt;
        handi.upperHalf.position.x -= dt * 2.2;
        handi.upperHalf.position.y += (1.8 - smashTimer * 5.2) * dt;
        handi.upperHalf.rotation.z += dt * 3.4;

        handi.lowerHalf.position.x += dt * 2.1;
        handi.lowerHalf.position.y += (1.2 - smashTimer * 5.6) * dt;
        handi.lowerHalf.rotation.z -= dt * 3.8;
      }

      // Slide active Govinda tier smoothly left & right with level-scaled speed
      if (phaseRef.current === 'PLAYING' && activeGroup) {
        const progress =
          currLvl.targetTiers <= 1 ? 0 : Math.min(1, (stacked.length - 1) / (currLvl.targetTiers - 1));
        const speed = THREE.MathUtils.lerp(currLvl.baseSpeed, currLvl.maxSpeed, progress);
        activeX += activeDir * speed * dt;
        const limit = 4.2;
        if (activeX > limit) {
          activeX = limit;
          activeDir = -1;
        } else if (activeX < -limit) {
          activeX = -limit;
          activeDir = 1;
        }
        activeGroup.position.x = activeX;
      }

      // Falling trimmed overhang chunks
      for (let i = fallingChunks.length - 1; i >= 0; i--) {
        const c = fallingChunks[i];
        c.life += dt;
        if (c.life > 1.8) {
          scene.remove(c.mesh);
          (c.mesh.material as THREE.Material).dispose();
          fallingChunks.splice(i, 1);
          continue;
        }
        c.vy -= 11.5 * dt;
        c.mesh.position.x += c.vx * dt;
        c.mesh.position.y += c.vy * dt;
        c.mesh.rotation.z += c.vrotZ * dt;
      }

      // Explosive marigold / curd / spark bursts
      for (let i = burstPieces.length - 1; i >= 0; i--) {
        const b = burstPieces[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          scene.remove(b.mesh);
          (b.mesh.material as THREE.Material).dispose();
          burstPieces.splice(i, 1);
          continue;
        }
        b.vy -= 7.8 * dt;
        b.mesh.position.x += b.vx * dt;
        b.mesh.position.y += b.vy * dt;
        b.mesh.position.z += b.vz * dt;
        b.mesh.rotation.x += b.vrot * dt;
        b.mesh.rotation.y += b.vrot * 0.7 * dt;
        (b.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - b.life / b.maxLife);
      }

      // PERFECT glow ring pulse
      if (glowRingLife > 0) {
        glowRingLife = Math.max(0, glowRingLife - dt);
        const t = 1 - glowRingLife / 0.55;
        glowRing.scale.setScalar(0.8 + t * 2.4);
        glowRingMat.opacity = (1 - t) * 0.85;
      }

      // Subtle camera shake on lock / Handi smash
      if (shakeMag > 0.005) {
        shakeMag *= Math.exp(-10 * dt);
        camera.position.set(
          baseCamPos.x + (Math.random() - 0.5) * shakeMag,
          baseCamPos.y + (Math.random() - 0.5) * shakeMag,
          baseCamPos.z
        );
      } else {
        camera.position.copy(baseCamPos);
      }
      camera.lookAt(lookAt);

      renderer.render(scene, camera);
      frameId = studio.scheduleNext(tick);
    };

    frameId = studio.scheduleNext(tick);

    return () => {
      studio.cancelFrame(frameId);
      if (calloutTimerRef.current !== null) window.clearTimeout(calloutTimerRef.current);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);
      chunkGeo.dispose();
      petalGeo.dispose();
      gameApiRef.current = null;
      studio.dispose();
    };
  }, [flashCallout]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (levelSelectOpenRef.current) return;
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        if (phaseRef.current === 'PLAYING') handleLock();
        else if (phaseRef.current === 'IDLE') startLevel(levelIdxRef.current);
        else if (phaseRef.current === 'GAME_OVER') startLevel(levelIdxRef.current);
        else if (phaseRef.current === 'LEVEL_WIN') startLevel(levelIdxRef.current + 1);
        else if (phaseRef.current === 'ALL_CLEAR') startLevel(0, true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleLock, startLevel]);

  const currentLevel = DH_LEVELS[levelIdx];

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#1a1036] flex flex-col">
      <div ref={mountRef} className="absolute inset-0 z-0" />

      <div className="relative z-10 pointer-events-none">
        <div className="pointer-events-auto">
          <GameHeader
            title="Dahi Handi 3D"
            hint={`${currentLevel.title} · Stack ${currentLevel.targetTiers} tiers to smash the Handi!`}
            statLabel="Tier"
            statValue={`${tierCount}/${currentLevel.targetTiers}`}
            secondaryLabel="Level"
            secondaryValue={`${currentLevel.level} / ${DH_LEVELS.length}`}
            muted={muted}
            onToggleMute={onToggleMute}
            onOpenLevels={() => setLevelSelectOpen(true)}
            onBack={onBack}
          />
        </div>
      </div>

      {/* Floating callout */}
      {callout && (
        <div className="pointer-events-none fixed left-1/2 top-28 z-20 -translate-x-1/2 font-display text-xl font-bold text-amber-200 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] animate-pop-in">
          {callout}
        </div>
      )}

      <div className="flex-1 pointer-events-none" />

      {/* Bottom Dock */}
      <div className="relative z-10 w-full px-3 pb-5 flex flex-col items-center gap-2 pointer-events-none">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 sm:gap-4 rounded-xl border border-amber-300/30 bg-[#1a103b]/92 px-4 py-2.5 shadow-2xl">
          <span className="text-xs text-cream-muted tabular-nums">
            Score: <strong className="text-amber-300">{score}</strong>
            {perfectStreak > 1 && (
              <span className="ml-2 text-teal-300 font-semibold">x{perfectStreak} Streak</span>
            )}
          </span>
          {phase === 'IDLE' && (
            <button
              type="button"
              onClick={() => startLevel(levelIdx)}
              className="arcade-btn arcade-btn-gold rounded-lg px-6 py-2 text-sm font-semibold min-h-[42px]"
            >
              Play Level {currentLevel.level}
            </button>
          )}
          {phase === 'PLAYING' && (
            <button
              type="button"
              onClick={handleLock}
              className="arcade-btn arcade-btn-gold rounded-lg px-6 py-2 text-sm font-semibold min-h-[42px]"
            >
              Lock Tier (Space)
            </button>
          )}
          <span className="text-xs text-cream-muted tabular-nums">
            Best: <strong className="text-cream">{localBest}</strong>
          </span>
        </div>
      </div>

      {/* Level Win / Finale / Game Over Modal */}
      {(phase === 'LEVEL_WIN' || phase === 'ALL_CLEAR' || phase === 'GAME_OVER') && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0c061d]/72 p-4">
          <div
            className={`animate-pop-in w-full max-w-[310px] rounded-2xl border p-6 text-center shadow-2xl ${
              phase === 'GAME_OVER'
                ? 'border-red-400/45 bg-[#2a0f24]'
                : phase === 'ALL_CLEAR'
                ? 'border-orange-300/65 bg-[#28153d]'
                : 'border-amber-300/40 bg-[#1e1244]'
            }`}
          >
            <h2 className="font-display text-2xl font-bold text-cream">
              {phase === 'GAME_OVER'
                ? 'Pyramid Toppled'
                : phase === 'ALL_CLEAR'
                ? 'Janmashtami Champion!'
                : 'Handi Smashed!'}
            </h2>
            <p className="mt-1.5 text-sm text-cream-muted tabular-nums">
              {phase === 'GAME_OVER'
                ? `Level ${currentLevel.level} · Reached tier ${tierCount}/${currentLevel.targetTiers}`
                : phase === 'ALL_CLEAR'
                ? `All 10 Handis smashed! Total ${score} pts`
                : `Level ${currentLevel.level} cleared (${currentLevel.targetTiers}/${currentLevel.targetTiers} tiers) · ${score} pts`}
            </p>
            <p className="mt-1 text-xs text-amber-200 tabular-nums">Best: {localBest} pts</p>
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
            </div>
          </div>
        </div>
      )}

      {levelSelectOpen && (
        <LevelSelectModal
          gameTitle="Dahi Handi 3D"
          entries={DAHI_LEVEL_ENTRIES}
          currentLevelIdx={levelIdx}
          levelsCleared={levelsCleared}
          onSelect={(idx) => previewLevel(idx)}
          onClose={() => setLevelSelectOpen(false)}
        />
      )}
    </div>
  );
}
