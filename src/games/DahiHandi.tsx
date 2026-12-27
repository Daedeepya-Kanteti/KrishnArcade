// Game 3: Dahi Handi 3D — Stylized Low-Poly Vertical Pyramid Timing Stacker.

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
  disposeObject3D,
} from '../three/sceneUtils';
import { createHandiPotModel, createKrishnaModel } from '../three/models';
import { getSurfaceTextures } from '../three/pbrMaterials';
import { animateArticulatedCharacter, ArticulatedCharacterRig } from '../three/humanCharacter';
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
  { level: 1, title: 'Courtyard Warmup', targetTiers: 5, baseSpeed: 2.1, maxSpeed: 2.95, perfectRatio: 0.12, swayAmp: 0.055, swaySpeed: 1.5, skyColor: 0x0c0926, groundColor: 0x1a1236, lanternCount: 2 },
  { level: 2, title: 'Evening Lamps', targetTiers: 6, baseSpeed: 2.3, maxSpeed: 3.3, perfectRatio: 0.115, swayAmp: 0.075, swaySpeed: 1.65, skyColor: 0x0b0824, groundColor: 0x181034, lanternCount: 2 },
  { level: 3, title: 'Marigold Street', targetTiers: 6, baseSpeed: 2.5, maxSpeed: 3.6, perfectRatio: 0.11, swayAmp: 0.09, swaySpeed: 1.8, skyColor: 0x100824, groundColor: 0x201032, lanternCount: 2 },
  { level: 4, title: 'Temple Square', targetTiers: 7, baseSpeed: 2.65, maxSpeed: 3.9, perfectRatio: 0.105, swayAmp: 0.11, swaySpeed: 1.9, skyColor: 0x0a0924, groundColor: 0x161134, lanternCount: 4 },
  { level: 5, title: 'Govinda Chorus', targetTiers: 7, baseSpeed: 2.8, maxSpeed: 4.2, perfectRatio: 0.10, swayAmp: 0.125, swaySpeed: 2.0, skyColor: 0x080a22, groundColor: 0x131330, lanternCount: 4 },
  { level: 6, title: 'Lantern Procession', targetTiers: 8, baseSpeed: 2.95, maxSpeed: 4.45, perfectRatio: 0.095, swayAmp: 0.14, swaySpeed: 2.1, skyColor: 0x071022, groundColor: 0x101c32, lanternCount: 4 },
  { level: 7, title: 'Peacock Plaza', targetTiers: 9, baseSpeed: 3.1, maxSpeed: 4.7, perfectRatio: 0.09, swayAmp: 0.16, swaySpeed: 2.2, skyColor: 0x070f20, groundColor: 0x0f1a2f, lanternCount: 4 },
  { level: 8, title: 'Starlit Climb', targetTiers: 10, baseSpeed: 3.25, maxSpeed: 4.95, perfectRatio: 0.085, swayAmp: 0.18, swaySpeed: 2.35, skyColor: 0x08081f, groundColor: 0x130f2e, lanternCount: 6 },
  { level: 9, title: 'Midnight Revel', targetTiers: 11, baseSpeed: 3.4, maxSpeed: 5.2, perfectRatio: 0.078, swayAmp: 0.205, swaySpeed: 2.45, skyColor: 0x07061c, groundColor: 0x110b2a, lanternCount: 6 },
  { level: 10, title: 'Janmashtami Peak', targetTiers: 12, baseSpeed: 3.55, maxSpeed: 5.45, perfectRatio: 0.072, swayAmp: 0.23, swaySpeed: 2.6, skyColor: 0x060518, groundColor: 0x0f0924, lanternCount: 6 },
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
  const fabric = getSurfaceTextures('fabric');

  const blockMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.88,
    metalness: 0.04,
    bumpMap: fabric.bumpMap,
    bumpScale: 0.022,
    roughnessMap: fabric.roughnessMap,
    emissive: isPerfect ? 0xf59e0b : 0x000000,
    emissiveIntensity: isPerfect ? 0.42 : 0,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xd9a845,
    roughness: 0.28,
    metalness: 0.82,
    emissive: isPerfect ? 0xd97706 : 0x000000,
    emissiveIntensity: isPerfect ? 0.32 : 0,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc99671,
    roughness: 0.72,
    metalness: 0.0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1a1722,
    roughness: 0.92,
  });

  const block = new THREE.Mesh(new THREE.BoxGeometry(width, height * 0.72, TIER_D), blockMat);
  block.position.y = height * 0.36;
  block.castShadow = true;
  block.receiveShadow = true;
  g.add(block);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.07, TIER_D + 0.04), trimMat);
  trim.position.y = height * 0.72;
  g.add(trim);

  const headCount = Math.max(1, Math.min(7, Math.floor(width / 0.68)));
  for (let i = 0; i < headCount; i++) {
    const frac = headCount === 1 ? 0 : (i / (headCount - 1) - 0.5) * (width - 0.52);
    // Subtle shoulder collar + neck + sculpted head silhouette
    const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 0.14, 10), blockMat);
    shoulder.position.set(frac, height * 0.78, 0.08);
    g.add(shoulder);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.08, 8), skinMat);
    neck.position.set(frac, height * 0.85, 0.1);
    g.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), skinMat);
    head.scale.set(0.92, 1.08, 1.0);
    head.position.set(frac, height * 0.97, 0.11);
    head.castShadow = true;
    g.add(head);

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.118, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.54),
      hairMat
    );
    cap.position.set(frac, height * 0.98, 0.095);
    g.add(cap);
  }

  return g;
}

interface DahiHandiProps {
  playerName: string;
  bestScore: number;
  levelsCleared: number;
  muted: boolean;
  onToggleMute: () => void;
  onBack: () => void;
  onSwitchPlayer: () => void;
  onOpenLeaderboard: () => void;
  onRecordResult: (
    deltaScore: number,
    tiersReached: number,
    runScore: number,
    levelCleared: number
  ) => void;
}

export function DahiHandi({
  playerName,
  bestScore,
  levelsCleared,
  muted,
  onToggleMute,
  onBack,
  onSwitchPlayer,
  onOpenLeaderboard,
  onRecordResult,
}: DahiHandiProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [levelIdx, setLevelIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>('IDLE');
  const [resultDismissed, setResultDismissed] = useState(false);

  useEffect(() => {
    setResultDismissed(false);
  }, [phase, levelIdx]);
  const [levelSelectOpen, setLevelSelectOpen] = useState(false);
  const [tierCount, setTierCount] = useState(0);
  const [score, setScore] = useState(0);
  const [perfectStreak, setPerfectStreak] = useState(0);
  const [localBest, setLocalBest] = useState(bestScore);
  const [callout, setCallout] = useState<{ id: number; text: string; tone: 'gold' | 'teal' } | null>(null);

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

  const flashCallout = useCallback((text: string, tone: 'gold' | 'teal' = 'gold') => {
    setCallout({ id: Date.now() + Math.random(), text, tone });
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

    const studio = createCourtyardRenderer(container, DH_LEVELS[0].skyColor, 0.036);
    const { renderer, scene, isSoftwareGl } = studio;

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene.environmentIntensity = 0.25;

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    const baseCamPos = new THREE.Vector3(0, 4.4, 11.4);
    const lookAt = new THREE.Vector3(0, 2.7, 0);

    // Hardware-WebGL bloom pass for glowing lanterns, diyas, Handi pot & gold bursts
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.48, 0.52, 0.8);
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
      const lvl = DH_LEVELS[levelIdxRef.current];
      const topY = lvl.targetTiers * TIER_H + 2.4;
      const heightScale = Math.max(1.0, topY / 6.3);
      const pull = (aspect < 1.1 ? 1.1 / Math.max(0.55, aspect) : 1.0) * heightScale;
      lookAt.set(0, Math.max(2.4, topY * 0.44), 0);
      baseCamPos.set(0, Math.max(3.8, topY * 0.62), 11.2 * pull);
      camera.position.copy(baseCamPos);
      camera.lookAt(lookAt);
    };

    // Moody midnight-indigo lighting + moonlight shadow caster + cool teal rim
    const hemi = new THREE.HemisphereLight(0x4f68c8, 0x221030, 0.28);
    scene.add(hemi);

    const moonKey = new THREE.DirectionalLight(0xaac2ff, 1.05);
    moonKey.position.set(7.5, 14, 7.5);
    if (!isSoftwareGl) {
      moonKey.castShadow = true;
      moonKey.shadow.mapSize.width = 2048;
      moonKey.shadow.mapSize.height = 2048;
      moonKey.shadow.camera.near = 1;
      moonKey.shadow.camera.far = 40;
      moonKey.shadow.camera.left = -10;
      moonKey.shadow.camera.right = 10;
      moonKey.shadow.camera.top = 12;
      moonKey.shadow.camera.bottom = -4;
      moonKey.shadow.bias = -0.0005;
      moonKey.shadow.normalBias = 0.02;
    }
    scene.add(moonKey);

    const rimLight = new THREE.DirectionalLight(0x2dd4bf, 0.46);
    rimLight.position.set(-7, 6, -8);
    scene.add(rimLight);

    const stars = createTwinklingStars(scene, 180, 16, 42);
    const fireflies = createFloatingFireflies(scene, 34, 8.5, 0.6, 8.4, 6);
    const glowTex = createGlowSpriteTexture();

    // Courtyard ground plaza fading into deep fog
    const floorMat = new THREE.MeshStandardMaterial({
      color: DH_LEVELS[0].groundColor,
      roughness: 0.9,
      metalness: 0.08,
      flatShading: true,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(72, 72), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);

    // Circular carved sandstone pedestal stage
    const stageDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(3.85, 4.3, 0.25, 16),
      new THREE.MeshStandardMaterial({
        color: 0x7c3e18,
        roughness: 0.78,
        metalness: 0.08,
        flatShading: true,
      })
    );
    stageDisc.position.y = 0.125;
    stageDisc.receiveShadow = true;
    scene.add(stageDisc);

    // 8 flickering oil diyas ringing the pedestal stage
    const diyaHaloSprites: Array<{ sprite: THREE.Sprite; phase: number }> = [];
    const diyaGeo = new THREE.CylinderGeometry(0.14, 0.08, 0.09, 7);
    const diyaMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.78, flatShading: true });
    const flameGeo = new THREE.ConeGeometry(0.055, 0.14, 5);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const dx = Math.cos(a) * 3.72;
      const dz = Math.sin(a) * 3.72;
      const bowl = new THREE.Mesh(diyaGeo, diyaMat);
      bowl.position.set(dx, 0.29, dz);
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(dx, 0.4, dz);
      scene.add(bowl, flame);

      const hs = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xfb923c,
          transparent: true,
          opacity: 0.68,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      hs.position.set(dx, 0.45, dz);
      hs.scale.set(0.86, 0.86, 1);
      scene.add(hs);
      diyaHaloSprites.push({ sprite: hs, phase: i * 0.8 });
    }

    // 6 Flanking glowing lantern pillars with warm PointLights & additive halos
    const lanternPositions: Array<[number, number, number]> = [
      [-5.2, -2.1, 3.6],
      [5.2, -2.1, 3.6],
      [-7.1, -3.4, 4.4],
      [7.1, -3.4, 4.4],
      [-3.9, -4.6, 5.2],
      [3.9, -4.6, 5.2],
    ];
    const lanternItems = lanternPositions.map(([lx, lz, h], i) => {
      const p = createLanternPillar(h, false);
      p.position.set(lx, 0, lz);
      scene.add(p);

      const lanternY = Math.max(0.8, h - 0.95) + 0.84;
      const light = new THREE.PointLight(0xffb454, 4.8, 15, 1.7);
      light.position.set(lx, lanternY, lz);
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
      halo.position.set(lx, lanternY, lz);
      halo.scale.set(2.4, 2.4, 1);
      scene.add(halo);

      return { pillar: p, light, halo, phase: i * 1.35 };
    });

    // Hanging 3D clay Handi pot with warm golden spotlight PointLight & halo
    const handi = createHandiPotModel();
    let handiRestY = DH_LEVELS[0].targetTiers * TIER_H + 1.95;
    handi.root.position.set(0, handiRestY, 0);
    scene.add(handi.root);

    const handiLight = new THREE.PointLight(0xfcd34d, 5.2, 12, 1.6);
    handiLight.position.set(0, -0.1, 0.9);
    handi.root.add(handiLight);

    const handiHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xfcd34d,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    handiHalo.position.set(0, -0.25, 0);
    handiHalo.scale.set(3.2, 3.2, 1);
    handi.root.add(handiHalo);

    const stackGroup = new THREE.Group();
    scene.add(stackGroup);

    const applyStageTheme = (idx: number) => {
      const lvl = DH_LEVELS[idx];
      scene.background = new THREE.Color(lvl.skyColor);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(lvl.skyColor);
      }
      floorMat.color.setHex(lvl.groundColor);
      lanternItems.forEach((item, i) => {
        const visible = i < lvl.lanternCount;
        item.pillar.visible = visible;
        item.light.visible = visible;
        item.halo.visible = visible;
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
      handiHalo.visible = true;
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
      const level = stacked.length;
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
        shakeMag = 0.38;
        playCaughtSound();
        const reached = stacked.length - 1;
        if (scoreRef.current > localBestRef.current) {
          localBestRef.current = scoreRef.current;
          setLocalBest(scoreRef.current);
        }
        onRecordRef.current(0, reached, scoreRef.current, Math.max(0, lvl.level - 1));
        phaseRef.current = 'GAME_OVER';
        setPhase('GAME_OVER');
        return;
      }

      const diff = activeX - prev.x;
      const isPerfect = Math.abs(diff) <= prev.width * lvl.perfectRatio;
      const placedX = isPerfect ? prev.x : (overlapLeft + overlapRight) / 2;
      const placedW = isPerfect ? prev.width : overlapW;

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
        spawnBurst(placedX, tierY + TIER_H, 0, 26, false);
      }

      if (nextLevel >= lvl.targetTiers) {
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
        handiHalo.visible = false;
        shakeMag = isFinale ? 0.62 : 0.48;
        spawnBurst(0, handiRestY - 0.3, 0, isFinale ? 135 : 96, true);
        playHandiSmash();
        flashCallout(`HANDI SMASHED! +${bonus}`, 'gold');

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

      shakeMag = isPerfect ? 0.18 : 0.11;
      playStackPlace(nextLevel, isPerfect);
      flashCallout(
        isPerfect
          ? nextStreak > 1
            ? `+${streakBonus} PERFECT! x${nextStreak}`
            : `+${streakBonus} PERFECT!`
          : `Tier ${nextLevel}/${lvl.targetTiers}`,
        isPerfect ? 'gold' : 'teal'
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

      lanternItems.forEach((item) => {
        if (!item.pillar.visible) return;
        const flick = 1 + Math.sin(elapsed * 3.9 + item.phase) * 0.1 + Math.cos(elapsed * 7.2 + item.phase) * 0.04;
        item.light.intensity = 4.8 * flick;
        item.halo.scale.setScalar(2.4 * flick);
      });
      diyaHaloSprites.forEach((d) => {
        const f = 0.82 + Math.sin(elapsed * 5.4 + d.phase) * 0.15;
        d.sprite.scale.setScalar(f);
      });

      const currLvl = DH_LEVELS[levelIdxRef.current];
      if (!potSmashed) {
        handi.root.rotation.z = Math.sin(elapsed * currLvl.swaySpeed) * currLvl.swayAmp;
        const hp = 3.0 + Math.sin(elapsed * 2.8) * 0.35;
        handiHalo.scale.set(hp, hp, 1);
        handiLight.intensity = 4.8 + Math.sin(elapsed * 2.8) * 0.7;
      } else {
        smashTimer += dt;
        handi.upperHalf.position.x -= dt * 2.2;
        handi.upperHalf.position.y += (1.8 - smashTimer * 5.2) * dt;
        handi.upperHalf.rotation.z += dt * 3.4;

        handi.lowerHalf.position.x += dt * 2.1;
        handi.lowerHalf.position.y += (1.2 - smashTimer * 5.6) * dt;
        handi.lowerHalf.rotation.z -= dt * 3.8;
      }

      if (krishnaVictoryObj) {
        const vRig = krishnaVictoryObj.userData.rig as ArticulatedCharacterRig | undefined;
        if (vRig) {
          animateArticulatedCharacter(vRig, dt, 0.38, elapsed, 0, false);
        }
      }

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

      if (glowRingLife > 0) {
        glowRingLife = Math.max(0, glowRingLife - dt);
        const t = 1 - glowRingLife / 0.55;
        glowRing.scale.setScalar(0.8 + t * 2.4);
        glowRingMat.opacity = (1 - t) * 0.85;
      }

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

      if (composer) composer.render();
      else renderer.render(scene, camera);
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
    <div className="relative w-full h-screen overflow-hidden bg-[#0c0926] flex flex-col">
      {/* Slim Non-Overlapping Top Bar */}
      <div className="relative z-20 shrink-0">
        <GameHeader
          compact
          title="Dahi Handi 3D"
          hint={`${currentLevel.title} · Stack ${currentLevel.targetTiers} tiers to smash the Handi!`}
          statLabel="Tier"
          statValue={`${tierCount}/${currentLevel.targetTiers}`}
          secondaryLabel="Level"
          secondaryValue={`${currentLevel.level} / ${DH_LEVELS.length}`}
          playerName={playerName}
          muted={muted}
          onToggleMute={onToggleMute}
          onSwitchPlayer={onSwitchPlayer}
          onOpenLeaderboard={onOpenLeaderboard}
          onOpenLevels={() => setLevelSelectOpen(true)}
          onBack={onBack}
        />
      </div>

      {/* Dedicated Unobstructed 3D Pyramid Viewport */}
      <div className="relative flex-1 min-h-0 touch-none select-none">
        <div ref={mountRef} className="absolute inset-0 z-0" />

        {/* Floating Feedback Callout */}
        {callout && (
          <div
            key={`callout-${callout.id}`}
            className={`pointer-events-none absolute left-1/2 top-8 z-20 font-display text-2xl sm:text-3xl font-bold whitespace-nowrap drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)] animate-callout ${
              callout.tone === 'gold' ? 'text-amber-200' : 'text-teal-200'
            }`}
          >
            {callout.text}
          </div>
        )}

        {/* Compact Bottom Dock */}
        <div className="absolute inset-x-0 bottom-0 z-10 w-full px-3 pb-4 flex flex-col items-center gap-2 pointer-events-none">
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
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleLock();
                }}
                onClick={(e) => {
                  if (e.detail === 0) handleLock();
                }}
                className="arcade-btn arcade-btn-gold rounded-lg px-6 py-2 text-sm font-semibold min-h-[44px]"
              >
                Tap / Lock Tier
              </button>
            )}
            <span className="text-xs text-cream-muted tabular-nums">
              Best: <strong className="text-cream">{localBest}</strong>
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
                ? 'border-orange-300/65 bg-[#28153d]'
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
