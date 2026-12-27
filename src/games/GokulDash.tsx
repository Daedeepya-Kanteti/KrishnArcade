// Game 4: Gokul Dash 3D — Stylized Low-Poly 3-Lane Midnight Village Runner.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Droplets,
  Play,
  Shield,
  Trophy,
  X,
} from 'lucide-react';
import { GameHeader } from '../components/GameHeader';
import { LevelGridEntry, LevelSelectModal } from '../components/LevelSelectModal';
import { ControlsCheatSheet } from '../components/ControlsCheatSheet';
import { ShareScoreButton, StarRating } from '../components/StarRating';
import { countGameStars, isLowQuality, LEVEL_CLEAR_DROPS_REWARD } from '../utils/storage';
import {
  createCourtyardRenderer,
  createFloatingFireflies,
  createGlowSpriteTexture,
  createTwinklingStars,
} from '../three/sceneUtils';
import { createKrishnaModel } from '../three/models';
import { animateArticulatedCharacter, ArticulatedCharacterRig } from '../three/humanCharacter';
import {
  createBullockCartObstacle,
  createDashMakhanPot,
  createPatrolGuardObstacle,
  createPeacockShieldAura,
  createRoadsideProp,
  createStackedPotsObstacle,
  DASH_THEMES,
  DashThemeId,
} from '../three/gokulDashAssets';
import {
  playButtonTap,
  playCaughtSound,
  playDashJump,
  playPotPickup,
  playShieldActivate,
  playShieldBreak,
  playSoftStep,
  playVictoryCelebration,
} from '../utils/sound';

type Phase = 'IDLE' | 'PLAYING' | 'LEVEL_WIN' | 'GAME_OVER' | 'ALL_CLEAR';
type ObstacleKind = 'cart' | 'pots' | 'guard';

interface DashLevelDef {
  level: number;
  title: string;
  theme: DashThemeId;
  targetPots: number;
  speed: number;
  spawnInterval: number;
  doubleChance: number;
  patrolGuards: boolean;
}

interface ObstacleEntity {
  kind: ObstacleKind;
  mesh: THREE.Group;
  lane: number;
  x: number;
  z: number;
  halfZ: number;
  halfX: number;
  hitHeight: number;
  patrolTargetLane?: number;
  patrolPhase: number;
  patrolSpeed: number;
}

interface PotEntity {
  mesh: THREE.Group;
  lane: number;
  x: number;
  baseY: number;
  z: number;
  phase: number;
}

interface ParticleEntity {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

const LANE_X = [-2.25, 0, 2.25] as const;
const ROAD_WIDTH = 7.6;
const SEG_LEN = 4.0;
const SEG_COUNT = 18;
const PLAYER_Z = 2.6;
const SPAWN_Z = -58;
const DESPAWN_Z = 12;
const GRAVITY = 36;
const JUMP_VEL = 12.6;
const SHIELD_STREAK_TARGET = 10;

const DASH_LEVELS: DashLevelDef[] = [
  { level: 1, title: 'Veranda Lane', theme: 'veranda', targetPots: 12, speed: 12.8, spawnInterval: 1.56, doubleChance: 0.12, patrolGuards: false },
  { level: 2, title: 'Veranda Sprint', theme: 'veranda', targetPots: 15, speed: 14.4, spawnInterval: 1.42, doubleChance: 0.22, patrolGuards: false },
  { level: 3, title: 'Market Street', theme: 'market', targetPots: 18, speed: 16.0, spawnInterval: 1.3, doubleChance: 0.3, patrolGuards: false },
  { level: 4, title: 'Bazaar Rush', theme: 'market', targetPots: 22, speed: 17.6, spawnInterval: 1.18, doubleChance: 0.38, patrolGuards: true },
  { level: 5, title: 'Festival Parade', theme: 'market', targetPots: 26, speed: 19.2, spawnInterval: 1.08, doubleChance: 0.46, patrolGuards: true },
  { level: 6, title: 'Banyan Path', theme: 'banyan', targetPots: 30, speed: 20.8, spawnInterval: 0.99, doubleChance: 0.54, patrolGuards: true },
  { level: 7, title: 'Firefly Grove', theme: 'banyan', targetPots: 34, speed: 22.4, spawnInterval: 0.92, doubleChance: 0.6, patrolGuards: true },
  { level: 8, title: 'Shadow Canopy', theme: 'banyan', targetPots: 38, speed: 24.0, spawnInterval: 0.86, doubleChance: 0.66, patrolGuards: true },
  { level: 9, title: 'Yamuna Bridge', theme: 'yamuna', targetPots: 43, speed: 25.6, spawnInterval: 0.8, doubleChance: 0.72, patrolGuards: true },
  { level: 10, title: 'Midnight Dash', theme: 'yamuna', targetPots: 48, speed: 27.2, spawnInterval: 0.76, doubleChance: 0.76, patrolGuards: true },
];

const DASH_LEVEL_ENTRIES: LevelGridEntry[] = DASH_LEVELS.map((l) => ({
  level: l.level,
  title: l.title,
  meta: `${l.targetPots} pots`,
}));

function getComboMultiplier(streak: number): number {
  if (streak >= 10) return 5;
  if (streak >= 6) return 3;
  if (streak >= 3) return 2;
  return 1;
}

function disposeGroupPreserveTextures(
  root: THREE.Object3D,
  sharedTextures: Set<THREE.Texture>
): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      geometries.add(mesh.geometry);
    }
    const mat = mesh.material;
    if (!mat) return;
    const list = Array.isArray(mat) ? mat : [mat];
    list.forEach((m) => {
      if (!m) return;
      materials.add(m);
      const std = m as THREE.MeshStandardMaterial;
      if (std.map && !sharedTextures.has(std.map)) textures.add(std.map);
      if (std.emissiveMap && !sharedTextures.has(std.emissiveMap)) textures.add(std.emissiveMap);
      if (std.roughnessMap && !sharedTextures.has(std.roughnessMap)) textures.add(std.roughnessMap);
      if (std.bumpMap && !sharedTextures.has(std.bumpMap)) textures.add(std.bumpMap);
      if (std.normalMap && !sharedTextures.has(std.normalMap)) textures.add(std.normalMap);
      const spr = m as THREE.SpriteMaterial;
      if (spr.map && !sharedTextures.has(spr.map)) textures.add(spr.map);
    });
  });

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => {
    if (!t.userData?.sharedCache) t.dispose();
  });
}

interface GokulDashProps {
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

export function GokulDash({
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
}: GokulDashProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [levelIdx, setLevelIdx] = useState<number>(() =>
    Math.min(levelsCleared, DASH_LEVELS.length - 1)
  );
  const [phase, setPhase] = useState<Phase>('IDLE');
  const [resultDismissed, setResultDismissed] = useState(false);

  useEffect(() => {
    setResultDismissed(false);
  }, [phase, levelIdx]);
  const [score, setScore] = useState<number>(0);
  const [lastStars, setLastStars] = useState<number>(1);
  const [localBest, setLocalBest] = useState<number>(bestScore);
  const [potsCollected, setPotsCollected] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [hasShield, setHasShield] = useState<boolean>(false);
  const [levelSelectOpen, setLevelSelectOpen] = useState<boolean>(false);
  const [crashReason, setCrashReason] = useState<string>('');
  const [callout, setCallout] = useState<{ id: number; text: string; tone: 'gold' | 'teal' | 'red' } | null>(null);

  const phaseRef = useRef<Phase>('IDLE');
  const levelIdxRef = useRef<number>(Math.min(levelsCleared, DASH_LEVELS.length - 1));
  const scoreRef = useRef<number>(0);
  const localBestRef = useRef<number>(bestScore);
  const potsRef = useRef<number>(0);
  const streakRef = useRef<number>(0);
  const shieldRef = useRef<boolean>(false);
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
    shiftLane: (dir: -1 | 1) => void;
    jump: () => void;
  } | null>(null);

  const flashCallout = useCallback((text: string, tone: 'gold' | 'teal' | 'red' = 'gold') => {
    if (calloutTimerRef.current !== null) window.clearTimeout(calloutTimerRef.current);
    const id = ++calloutSeqRef.current;
    setCallout({ id, text, tone });
    calloutTimerRef.current = window.setTimeout(() => {
      setCallout((curr) => (curr && curr.id === id ? null : curr));
    }, 920);
  }, []);

  const startLevel = useCallback((idx: number, resetScore = false) => {
    const safeIdx = Math.max(0, Math.min(DASH_LEVELS.length - 1, idx));
    playButtonTap();
    setLevelSelectOpen(false);
    setLevelIdx(safeIdx);
    levelIdxRef.current = safeIdx;
    gameApiRef.current?.loadLevel(safeIdx, true, resetScore);
  }, []);

  const previewLevel = useCallback((idx: number) => {
    const safeIdx = Math.max(0, Math.min(DASH_LEVELS.length - 1, idx));
    setLevelSelectOpen(false);
    setLevelIdx(safeIdx);
    levelIdxRef.current = safeIdx;
    gameApiRef.current?.loadLevel(safeIdx, false, true);
  }, []);

  const handleShiftLane = useCallback((dir: -1 | 1) => {
    if (phaseRef.current !== 'PLAYING' || levelSelectOpenRef.current) return;
    gameApiRef.current?.shiftLane(dir);
  }, []);

  const handleJump = useCallback(() => {
    if (phaseRef.current !== 'PLAYING' || levelSelectOpenRef.current) return;
    gameApiRef.current?.jump();
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const initialTheme = DASH_THEMES[DASH_LEVELS[levelIdxRef.current].theme];
    const studio = createCourtyardRenderer(container, initialTheme.fogColor, initialTheme.fogDensity);
    const { renderer, scene, isSoftwareGl } = studio;
    renderer.toneMappingExposure = initialTheme.exposure;

    const camera = new THREE.PerspectiveCamera(
      58,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      140
    );
    const baseCamPos = new THREE.Vector3(0, 4.45, 8.2);
    const lookTarget = new THREE.Vector3(0, 1.05, -10.5);
    camera.position.copy(baseCamPos);
    camera.lookAt(lookTarget);

    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl && !isLowQuality()) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, container.clientWidth), Math.max(1, container.clientHeight)),
        0.32,
        0.44,
        0.82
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
    const sharedTextures = new Set<THREE.Texture>([glowTex]);

    // Lighting rig (warm lantern contrast against cool moonlight)
    const hemi = new THREE.HemisphereLight(
      initialTheme.hemiSky,
      initialTheme.hemiGround,
      initialTheme.hemiIntensity
    );
    scene.add(hemi);

    const moonLight = new THREE.DirectionalLight(initialTheme.moonColor, initialTheme.moonIntensity);
    moonLight.position.set(7.5, 16, 10);
    if (!isSoftwareGl) {
      moonLight.castShadow = true;
      moonLight.shadow.mapSize.width = 1024;
      moonLight.shadow.mapSize.height = 1024;
      moonLight.shadow.camera.near = 2;
      moonLight.shadow.camera.far = 52;
      moonLight.shadow.camera.left = -9;
      moonLight.shadow.camera.right = 9;
      moonLight.shadow.camera.top = 12;
      moonLight.shadow.camera.bottom = -22;
      moonLight.shadow.bias = -0.0005;
      moonLight.shadow.normalBias = 0.025;
    }
    scene.add(moonLight);

    const rimLight = new THREE.DirectionalLight(initialTheme.rimColor, 0.72);
    rimLight.position.set(-8, 7, -14);
    scene.add(rimLight);

    // Pair of warm moving/ambient lane PointLights for golden glow along the sprint path
    const laneLightL = new THREE.PointLight(initialTheme.lanternColor, 6.2, 22, 1.5);
    laneLightL.position.set(-4.6, 3.2, -3.5);
    const laneLightR = new THREE.PointLight(initialTheme.lanternColor, 6.2, 22, 1.5);
    laneLightR.position.set(4.6, 3.2, -13.5);
    scene.add(laneLightL, laneLightR);

    // Moon backdrop disc in the far sky
    const moonDisc = new THREE.Mesh(
      new THREE.CircleGeometry(4.2, 24),
      new THREE.MeshBasicMaterial({ color: 0xfff8dc, fog: false })
    );
    moonDisc.position.set(0, 15.5, -72);
    scene.add(moonDisc);
    const moonHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xdbeafe,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    moonHalo.position.set(0, 15.5, -73);
    moonHalo.scale.set(22, 22, 1);
    scene.add(moonHalo);

    const stars = createTwinklingStars(scene, 160, 26, 56);
    const fireflies = createFloatingFireflies(scene, 34, 8.5, 0.7, 4.6, 20);

    // Distant side ground / river planes
    const sideGroundMat = new THREE.MeshStandardMaterial({
      color: initialTheme.sideGroundColor,
      roughness: 0.85,
      metalness: 0.08,
    });
    const sideGround = new THREE.Mesh(new THREE.PlaneGeometry(140, 160), sideGroundMat);
    sideGround.rotation.x = -Math.PI / 2;
    sideGround.position.set(0, -0.35, -36);
    sideGround.receiveShadow = true;
    scene.add(sideGround);

    // Scrolling road segments & lane markings
    const roadMatA = new THREE.MeshStandardMaterial({
      color: initialTheme.roadColor,
      roughness: 0.82,
      metalness: 0.05,
      flatShading: true,
    });
    const roadMatB = new THREE.MeshStandardMaterial({
      color: initialTheme.roadAltColor,
      roughness: 0.86,
      metalness: 0.04,
      flatShading: true,
    });
    const curbMat = new THREE.MeshStandardMaterial({
      color: initialTheme.curbColor,
      roughness: 0.72,
      metalness: 0.14,
      flatShading: true,
    });
    const dividerMat = new THREE.MeshBasicMaterial({
      color: initialTheme.dividerColor,
      transparent: true,
      opacity: 0.58,
    });

    const roadGroup = new THREE.Group();
    scene.add(roadGroup);
    const roadSegs: THREE.Group[] = [];
    const segGeo = new THREE.BoxGeometry(ROAD_WIDTH, 0.36, SEG_LEN + 0.04);
    const curbGeo = new THREE.BoxGeometry(0.42, 0.48, SEG_LEN + 0.04);
    const dashGeo = new THREE.BoxGeometry(0.11, 0.03, 1.85);

    for (let i = 0; i < SEG_COUNT; i++) {
      const seg = new THREE.Group();
      const slab = new THREE.Mesh(segGeo, i % 2 === 0 ? roadMatA : roadMatB);
      slab.position.y = -0.18;
      slab.receiveShadow = true;
      seg.add(slab);

      const curbL = new THREE.Mesh(curbGeo, curbMat);
      curbL.position.set(-ROAD_WIDTH / 2 - 0.16, 0.04, 0);
      curbL.receiveShadow = true;
      const curbR = new THREE.Mesh(curbGeo, curbMat);
      curbR.position.set(ROAD_WIDTH / 2 + 0.16, 0.04, 0);
      curbR.receiveShadow = true;
      seg.add(curbL, curbR);

      // Subtle glowing dashed dividers between the 3 lanes
      [-1.125, 1.125].forEach((dx) => {
        const dash = new THREE.Mesh(dashGeo, dividerMat);
        dash.position.set(dx, 0.02, 0);
        seg.add(dash);
      });

      seg.position.z = DESPAWN_Z - i * SEG_LEN;
      roadGroup.add(seg);
      roadSegs.push(seg);
    }

    // Scrolling roadside themed scenery group
    const sceneryGroup = new THREE.Group();
    scene.add(sceneryGroup);
    let sceneryItems: Array<{ group: THREE.Group; side: -1 | 1 }> = [];
    let builtThemeId: DashThemeId | null = null;

    const rebuildScenery = (themeId: DashThemeId) => {
      if (builtThemeId === themeId) return;
      builtThemeId = themeId;
      sceneryItems.forEach((it) => {
        sceneryGroup.remove(it.group);
        disposeGroupPreserveTextures(it.group, sharedTextures);
      });
      sceneryItems = [];

      const countPairs = 14;
      const spacing = 5.4;
      for (let i = 0; i < countPairs; i++) {
        const z = DESPAWN_Z - i * spacing;
        ([-1, 1] as const).forEach((side) => {
          const prop = createRoadsideProp(themeId, side, glowTex, i + (side === 1 ? 1 : 0));
          prop.position.set(side * (ROAD_WIDTH / 2 + 1.05), 0, z);
          sceneryGroup.add(prop);
          sceneryItems.push({ group: prop, side });
        });
      }
    };

    const applyTheme = (themeId: DashThemeId) => {
      const t = DASH_THEMES[themeId];
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(t.fogColor);
        scene.fog.density = t.fogDensity;
      }
      scene.background = new THREE.Color(t.fogColor);
      renderer.setClearColor(t.fogColor, 1);
      renderer.toneMappingExposure = t.exposure;

      hemi.color.setHex(t.hemiSky);
      hemi.groundColor.setHex(t.hemiGround);
      hemi.intensity = t.hemiIntensity;
      moonLight.color.setHex(t.moonColor);
      moonLight.intensity = t.moonIntensity;
      rimLight.color.setHex(t.rimColor);
      laneLightL.color.setHex(t.lanternColor);
      laneLightR.color.setHex(t.lanternColor);

      roadMatA.color.setHex(t.roadColor);
      roadMatB.color.setHex(t.roadAltColor);
      curbMat.color.setHex(t.curbColor);
      dividerMat.color.setHex(t.dividerColor);
      sideGroundMat.color.setHex(t.sideGroundColor);
      sideGroundMat.roughness = t.isRiver ? 0.18 : 0.88;
      sideGroundMat.metalness = t.isRiver ? 0.72 : 0.06;

      rebuildScenery(themeId);
    };

    // Player Krishna + contact shadow + Peacock Shield aura
    const playerPivot = new THREE.Group();
    const krishnaModel = createKrishnaModel();
    krishnaModel.scale.setScalar(1.06);
    playerPivot.add(krishnaModel);

    const shieldAura = createPeacockShieldAura();
    playerPivot.add(shieldAura.group);

    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x05020e,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    const playerShadow = new THREE.Mesh(new THREE.CircleGeometry(0.46, 16), shadowMat);
    playerShadow.rotation.x = -Math.PI / 2;
    playerShadow.position.set(0, 0.025, PLAYER_Z);
    scene.add(playerShadow);

    playerPivot.position.set(0, 0, PLAYER_Z);
    scene.add(playerPivot);

    // Entities containers
    const obstacleGroup = new THREE.Group();
    const potGroup = new THREE.Group();
    const particleGroup = new THREE.Group();
    scene.add(obstacleGroup, potGroup, particleGroup);

    const obstacles: ObstacleEntity[] = [];
    const pots: PotEntity[] = [];
    const particles: ParticleEntity[] = [];
    const particleGeo = new THREE.OctahedronGeometry(0.085, 0);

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
        const speed = 2.0 + Math.random() * 4.8;
        particleGroup.add(mesh);
        particles.push({
          mesh,
          vx: Math.cos(angle) * speed,
          vy: 1.8 + Math.random() * 4.8,
          vz: Math.sin(angle) * speed * 0.8 + 1.5,
          life: 0,
          maxLife: 0.42 + Math.random() * 0.36,
        });
      }
    };

    const clearDynamicEntities = () => {
      while (obstacles.length > 0) {
        const o = obstacles.pop()!;
        obstacleGroup.remove(o.mesh);
        disposeGroupPreserveTextures(o.mesh, sharedTextures);
      }
      while (pots.length > 0) {
        const p = pots.pop()!;
        potGroup.remove(p.mesh);
        disposeGroupPreserveTextures(p.mesh, sharedTextures);
      }
    };

    // Mutable simulation state
    let lane = 1;
    let playerX = 0;
    let playerY = 0;
    let playerVy = 0;
    let spawnTimer = 0.7;
    let invulnTimer = 0;
    let shakeMag = 0;
    let camX = 0;
    let runSpeed = DASH_LEVELS[0].speed;

    const resetPlayer = () => {
      lane = 1;
      playerX = 0;
      playerY = 0;
      playerVy = 0;
      invulnTimer = 0;
      shakeMag = 0;
      playerPivot.position.set(0, 0, PLAYER_Z);
      playerPivot.rotation.set(0, 0, 0);
      playerPivot.scale.set(1, 1, 1);
      krishnaModel.visible = true;
      shieldAura.group.visible = false;
    };

    const spawnWave = () => {
      const lvl = DASH_LEVELS[levelIdxRef.current];

      // Pick 1 or 2 blocked lanes — NEVER all 3!
      const lanes = [0, 1, 2];
      // Shuffle lanes
      for (let i = lanes.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
      }

      const blockCount = Math.random() < lvl.doubleChance ? 2 : 1;
      const blockedLanes = lanes.slice(0, blockCount);
      const freeLanes = lanes.slice(blockCount);

      blockedLanes.forEach((bLane, idx) => {
        const roll = Math.random();
        let kind: ObstacleKind;
        if (roll < 0.38) kind = 'pots';
        else if (roll < 0.72) kind = 'cart';
        else kind = 'guard';

        let mesh: THREE.Group;
        let halfZ = 0.65;
        let halfX = 0.62;
        let hitHeight = 1.25;
        let patrolTargetLane: number | undefined;

        if (kind === 'cart') {
          mesh = createBullockCartObstacle();
          halfZ = 1.05;
          halfX = 0.78;
          hitHeight = 2.05;
        } else if (kind === 'pots') {
          mesh = createStackedPotsObstacle();
          halfZ = 0.56;
          halfX = 0.66;
          hitHeight = 0.76;
        } else {
          mesh = createPatrolGuardObstacle(Math.random() < 0.55 ? 'yashoda' : 'gopi');
          halfZ = 0.55;
          halfX = 0.56;
          hitHeight = 1.38;
          // Only patrol on higher levels when a single obstacle is spawned so 1 lane stays clearly open
          if (lvl.patrolGuards && blockCount === 1 && freeLanes.length >= 1) {
            const candidate = freeLanes.find((fl) => Math.abs(fl - bLane) === 1);
            if (candidate !== undefined) patrolTargetLane = candidate;
          }
        }

        const startX = LANE_X[bLane];
        mesh.position.set(startX, 0, SPAWN_Z - idx * 0.4);
        obstacleGroup.add(mesh);
        obstacles.push({
          kind,
          mesh,
          lane: bLane,
          x: startX,
          z: SPAWN_Z - idx * 0.4,
          halfZ,
          halfX,
          hitHeight,
          patrolTargetLane,
          patrolPhase: Math.random() * Math.PI * 2,
          patrolSpeed: 1.55 + Math.random() * 0.65,
        });

        // Reward jumping over low stacked clay pots with a floating Makhan pot above them!
        if (kind === 'pots' && Math.random() < 0.55) {
          const bonusPot = createDashMakhanPot(glowTex);
          bonusPot.position.set(startX, 1.35, SPAWN_Z - idx * 0.4);
          potGroup.add(bonusPot);
          pots.push({
            mesh: bonusPot,
            lane: bLane,
            x: startX,
            baseY: 1.35,
            z: SPAWN_Z - idx * 0.4,
            phase: Math.random() * Math.PI * 2,
          });
        }
      });

      // Spawn 1–3 golden Makhan pots along a guaranteed safe lane
      const safeLane = freeLanes[0];
      const trailCount = Math.random() < 0.55 ? 2 : Math.random() < 0.45 ? 3 : 1;
      for (let i = 0; i < trailCount; i++) {
        const pz = SPAWN_Z - 2.6 - i * 3.1;
        const px = LANE_X[safeLane];
        const pot = createDashMakhanPot(glowTex);
        pot.position.set(px, 0.35, pz);
        potGroup.add(pot);
        pots.push({
          mesh: pot,
          lane: safeLane,
          x: px,
          baseY: 0.35,
          z: pz,
          phase: i * 0.8 + Math.random(),
        });
      }
    };

    const loadLevel = (idx: number, autoPlay: boolean, resetScoreFlag: boolean) => {
      const safeIdx = Math.max(0, Math.min(DASH_LEVELS.length - 1, idx));
      const lvl = DASH_LEVELS[safeIdx];
      levelIdxRef.current = safeIdx;
      clearDynamicEntities();
      applyTheme(lvl.theme);
      resetPlayer();

      runSpeed = lvl.speed;
      spawnTimer = 0.55;
      potsRef.current = 0;
      setPotsCollected(0);
      setCrashReason('');

      if (resetScoreFlag) {
        scoreRef.current = 0;
        setScore(0);
        streakRef.current = 0;
        setStreak(0);
        shieldRef.current = false;
        setHasShield(false);
        shieldAura.group.visible = false;
      } else {
        shieldAura.group.visible = shieldRef.current;
      }

      if (autoPlay) {
        phaseRef.current = 'PLAYING';
        setPhase('PLAYING');
      } else {
        phaseRef.current = 'IDLE';
        setPhase('IDLE');
      }
    };

    const shiftLane = (dir: -1 | 1) => {
      const next = Math.max(0, Math.min(2, lane + dir));
      if (next !== lane) {
        lane = next;
        playSoftStep();
      }
    };

    const jump = () => {
      if (playerY <= 0.08) {
        playerVy = JUMP_VEL;
        playerPivot.scale.set(0.92, 1.12, 0.92);
        playDashJump();
        spawnBurst(playerX, 0.12, PLAYER_Z, 8, [0xfde68a, 0xfffbeb]);
      }
    };

    gameApiRef.current = { loadLevel, shiftLane, jump };
    loadLevel(levelIdxRef.current, false, true);

    const onResize = () => updateFit();
    window.addEventListener('resize', onResize);

    // Responsive swipe controls (early-fire on pointermove + touch fallback for mobile)
    let swipeStartX = 0;
    let swipeStartY = 0;
    let swipeActive = false;
    let swipeHandled = false;
    const MIN_SWIPE = 22;

    const beginSwipe = (x: number, y: number) => {
      if (levelSelectOpenRef.current || phaseRef.current !== 'PLAYING') return;
      swipeActive = true;
      swipeHandled = false;
      swipeStartX = x;
      swipeStartY = y;
    };
    const moveSwipe = (x: number, y: number) => {
      if (!swipeActive || swipeHandled || phaseRef.current !== 'PLAYING') return;
      const dx = x - swipeStartX;
      const dy = y - swipeStartY;
      if (Math.abs(dx) < MIN_SWIPE && Math.abs(dy) < MIN_SWIPE) return;
      swipeHandled = true;
      if (Math.abs(dx) > Math.abs(dy)) {
        shiftLane(dx > 0 ? 1 : -1);
      } else if (dy < -MIN_SWIPE) {
        jump();
      }
    };
    const endSwipe = (x: number, y: number) => {
      if (swipeActive && !swipeHandled && phaseRef.current === 'PLAYING') {
        moveSwipe(x, y);
      }
      swipeActive = false;
      swipeHandled = false;
    };
    const cancelSwipe = () => {
      swipeActive = false;
      swipeHandled = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as Element | null)?.closest?.('button')) return;
      beginSwipe(e.clientX, e.clientY);
    };
    const onPointerMove = (e: PointerEvent) => moveSwipe(e.clientX, e.clientY);
    const onPointerUp = (e: PointerEvent) => endSwipe(e.clientX, e.clientY);
    const onTouchStart = (e: TouchEvent) => {
      if ((e.target as Element | null)?.closest?.('button')) return;
      const t = e.touches[0];
      if (t) beginSwipe(t.clientX, t.clientY);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!swipeActive) return;
      e.preventDefault();
      const t = e.touches[0];
      if (t) moveSwipe(t.clientX, t.clientY);
    };
    const onTouchEnd = (e: TouchEvent) => {
      const t = e.changedTouches[0];
      if (t) endSwipe(t.clientX, t.clientY);
      else cancelSwipe();
    };

    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', cancelSwipe);
    container.addEventListener('touchstart', onTouchStart, { passive: true });
    container.addEventListener('touchmove', onTouchMove, { passive: false });
    container.addEventListener('touchend', onTouchEnd, { passive: true });
    container.addEventListener('touchcancel', cancelSwipe, { passive: true });

    if (!isSoftwareGl) renderer.compile(scene, camera);

    const clock = new THREE.Clock();
    let frameId = 0;

    const tick = () => {
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();
      const activePlay = phaseRef.current === 'PLAYING';
      const currLvl = DASH_LEVELS[levelIdxRef.current];

      stars.update(elapsed);
      fireflies.update(elapsed, dt);

      // Gentle ambient scrolling even on IDLE screen so the midnight lane feels alive
      const scrollSpeed = activePlay ? runSpeed : 5.0;

      roadSegs.forEach((seg) => {
        seg.position.z += scrollSpeed * dt;
        if (seg.position.z > DESPAWN_Z + SEG_LEN) {
          seg.position.z -= SEG_COUNT * SEG_LEN;
        }
      });

      const pairSpan = 14 * 5.4;
      sceneryItems.forEach((it) => {
        it.group.position.z += scrollSpeed * dt;
        if (it.group.position.z > DESPAWN_Z + 5.4) {
          it.group.position.z -= pairSpan;
        }
      });

      // Flicker lane warm lights gently
      laneLightL.intensity = 5.8 + Math.sin(elapsed * 4.1) * 0.65;
      laneLightR.intensity = 5.8 + Math.cos(elapsed * 3.7) * 0.65;

      // Player lateral damping, jump physics, and running animation
      const targetX = LANE_X[lane];
      const prevX = playerX;
      playerX = THREE.MathUtils.damp(playerX, targetX, 15, dt);
      const vxEst = dt > 0.0001 ? (playerX - prevX) / dt : 0;

      if (playerY > 0 || playerVy > 0) {
        playerVy -= GRAVITY * dt;
        playerY += playerVy * dt;
        if (playerY <= 0) {
          playerY = 0;
          playerVy = 0;
          // Subtle landing squash
          playerPivot.scale.set(1.1, 0.88, 1.1);
        }
      }

      playerPivot.scale.x = THREE.MathUtils.damp(playerPivot.scale.x, 1, 14, dt);
      playerPivot.scale.y = THREE.MathUtils.damp(playerPivot.scale.y, 1, 14, dt);
      playerPivot.scale.z = THREE.MathUtils.damp(playerPivot.scale.z, 1, 14, dt);

      const kRig = krishnaModel.userData.rig as ArticulatedCharacterRig | undefined;
      if (kRig) {
        animateArticulatedCharacter(
          kRig,
          dt,
          activePlay ? (playerY > 0.1 ? 1.35 : 1.15) : 0.42,
          elapsed,
          -vxEst * 0.05,
          false
        );
      }
      playerPivot.position.set(playerX, playerY, PLAYER_Z);
      playerPivot.rotation.z = THREE.MathUtils.clamp(-vxEst * 0.032, -0.32, 0.32);
      playerPivot.rotation.x = activePlay ? 0.08 : 0;

      // Shadow scales slightly softer when jumping high
      playerShadow.position.x = playerX;
      const shadowScale = THREE.MathUtils.clamp(1 - playerY * 0.25, 0.42, 1);
      playerShadow.scale.setScalar(shadowScale);
      shadowMat.opacity = 0.52 * shadowScale;

      // Shield aura spin & invulnerability blink
      if (shieldRef.current) {
        shieldAura.group.visible = true;
        shieldAura.dome.rotation.y += dt * 1.8;
        shieldAura.dome.rotation.x = Math.sin(elapsed * 2.5) * 0.25;
        shieldAura.ring.rotation.z -= dt * 3.1;
        const pulse = 1 + Math.sin(elapsed * 5.2) * 0.05;
        shieldAura.group.scale.setScalar(pulse);
      } else {
        shieldAura.group.visible = false;
      }

      if (invulnTimer > 0) {
        invulnTimer = Math.max(0, invulnTimer - dt);
        krishnaModel.visible = Math.floor(invulnTimer * 18) % 2 === 0;
      } else {
        krishnaModel.visible = true;
      }

      if (activePlay) {
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnWave();
          spawnTimer = currLvl.spawnInterval * (0.86 + Math.random() * 0.26);
        }

        // Update collectibles (golden Makhan pots)
        for (let i = pots.length - 1; i >= 0; i--) {
          const p = pots[i];
          p.z += runSpeed * dt;
          p.mesh.position.z = p.z;
          p.mesh.position.y = p.baseY + Math.sin(elapsed * 3.6 + p.phase) * 0.14;
          p.mesh.rotation.y += dt * 2.2;

          if (p.z > DESPAWN_Z) {
            potGroup.remove(p.mesh);
            disposeGroupPreserveTextures(p.mesh, sharedTextures);
            pots.splice(i, 1);
            continue;
          }

          const dx = Math.abs(playerX - p.x);
          const dz = Math.abs(PLAYER_Z - p.z);
          const dy = Math.abs(playerY + 0.55 - p.mesh.position.y);
          if (dx < 0.94 && dz < 1.16 && dy < 1.48) {
            // Collect golden Makhan pot!
            spawnBurst(p.x, p.mesh.position.y + 0.35, p.z, 18, [0xfcd34d, 0xf59e0b, 0xfffbeb, 0x2dd4bf]);
            potGroup.remove(p.mesh);
            disposeGroupPreserveTextures(p.mesh, sharedTextures);
            pots.splice(i, 1);

            const nextStreak = streakRef.current + 1;
            streakRef.current = nextStreak;
            setStreak(nextStreak);

            const mult = getComboMultiplier(nextStreak);
            let earned = 10 * mult;
            let shieldJustTriggered = false;

            if (nextStreak === SHIELD_STREAK_TARGET && !shieldRef.current) {
              shieldRef.current = true;
              setHasShield(true);
              earned += 50;
              shieldJustTriggered = true;
              playShieldActivate();
              spawnBurst(playerX, playerY + 0.85, PLAYER_Z, 28, [0x2dd4bf, 0xfcd34d, 0x5eead4, 0xffffff]);
              flashCallout('SHIELD! +50', 'teal');
            } else {
              playPotPickup(mult);
              flashCallout(mult > 1 ? `+${earned}  x${mult}` : `+${earned}`, 'gold');
            }

            scoreRef.current += earned;
            setScore(scoreRef.current);
            if (scoreRef.current > localBestRef.current) {
              localBestRef.current = scoreRef.current;
              setLocalBest(scoreRef.current);
            }

            const nextPots = potsRef.current + 1;
            potsRef.current = nextPots;
            setPotsCollected(nextPots);

            // Level complete?
            if (nextPots >= currLvl.targetPots) {
              const isFinale = levelIdxRef.current === DASH_LEVELS.length - 1;
              const clearBonus = 180 + currLvl.level * 30 + (shieldRef.current ? 100 : 0) + (isFinale ? 350 : 0);
              scoreRef.current += clearBonus;
              setScore(scoreRef.current);
              if (scoreRef.current > localBestRef.current) {
                localBestRef.current = scoreRef.current;
                setLocalBest(scoreRef.current);
              }
              playVictoryCelebration();
              spawnBurst(playerX, playerY + 1.0, PLAYER_Z, 48, [0xfcd34d, 0x2dd4bf, 0xf97316, 0xfffbeb]);
              if (!shieldJustTriggered) {
                flashCallout(`LEVEL ${currLvl.level} CLEAR! +${clearBonus}`, 'gold');
              }
              const earnedStars =
                shieldRef.current && streakRef.current >= 5
                  ? 3
                  : shieldRef.current || streakRef.current >= 4
                  ? 2
                  : 1;
              setLastStars(earnedStars);
              onRecordRef.current(
                earned + clearBonus,
                scoreRef.current,
                currLvl.level,
                earnedStars
              );
              const nextPhase: Phase = isFinale ? 'ALL_CLEAR' : 'LEVEL_WIN';
              phaseRef.current = nextPhase;
              setPhase(nextPhase);
              break;
            } else {
              onRecordRef.current(earned, scoreRef.current, 0);
            }
          }
        }

        // Update obstacles
        for (let i = obstacles.length - 1; i >= 0; i--) {
          const o = obstacles[i];
          o.z += runSpeed * dt;
          o.mesh.position.z = o.z;

          if (o.kind === 'guard') {
            const gRig = o.mesh.userData.rig as ArticulatedCharacterRig | undefined;
            if (gRig) {
              animateArticulatedCharacter(
                gRig,
                dt,
                o.patrolTargetLane !== undefined ? 0.72 : 0.18,
                elapsed + o.patrolPhase,
                0,
                false
              );
            }
            if (o.patrolTargetLane !== undefined) {
              const t = 0.5 + 0.5 * Math.sin(elapsed * o.patrolSpeed + o.patrolPhase);
              o.x = THREE.MathUtils.lerp(LANE_X[o.lane], LANE_X[o.patrolTargetLane], t);
              o.mesh.position.x = o.x;
            }
          }

          if (o.z > DESPAWN_Z) {
            obstacleGroup.remove(o.mesh);
            disposeGroupPreserveTextures(o.mesh, sharedTextures);
            obstacles.splice(i, 1);
            continue;
          }

          if (invulnTimer > 0) continue;

          const dx = Math.abs(playerX - o.x);
          const dz = Math.abs(PLAYER_Z - o.z);
          if (dx < o.halfX + 0.28 && dz < o.halfZ + 0.25 && playerY < o.hitHeight - 0.14) {
            if (shieldRef.current) {
              // Peacock Shield absorbs the crash!
              shieldRef.current = false;
              setHasShield(false);
              streakRef.current = 0;
              setStreak(0);
              invulnTimer = 1.05;
              shakeMag = 0.34;
              playShieldBreak();
              spawnBurst(o.x, 0.85, o.z, 34, [0x2dd4bf, 0xfcd34d, 0x5eead4, 0xffffff]);
              flashCallout('SHIELD SAVED YOU!', 'teal');
              obstacleGroup.remove(o.mesh);
              disposeGroupPreserveTextures(o.mesh, sharedTextures);
              obstacles.splice(i, 1);
            } else {
              // Crash! Game Over
              shakeMag = 0.52;
              playCaughtSound();
              spawnBurst(playerX, playerY + 0.7, PLAYER_Z, 30, [0xf87171, 0xfbbf24, 0xfb923c]);
              const label =
                o.kind === 'cart'
                  ? 'You bumped into a bullock cart!'
                  : o.kind === 'pots'
                  ? 'You tripped over stacked clay pots!'
                  : 'Yashoda caught you dashing!';
              setCrashReason(label);
              if (scoreRef.current > localBestRef.current) {
                localBestRef.current = scoreRef.current;
                setLocalBest(scoreRef.current);
              }
              onRecordRef.current(0, scoreRef.current, 0);
              phaseRef.current = 'GAME_OVER';
              setPhase('GAME_OVER');
              break;
            }
          }
        }
      }

      // Update particle bursts
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          particleGroup.remove(pt.mesh);
          (pt.mesh.material as THREE.Material).dispose();
          particles.splice(i, 1);
          continue;
        }
        pt.vy -= 11.5 * dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.mesh.rotation.x += dt * 4.5;
        pt.mesh.rotation.y += dt * 5.2;
        (pt.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - pt.life / pt.maxLife);
      }

      // Smooth camera follow + micro screen shake
      camX = THREE.MathUtils.damp(camX, playerX * 0.34, 6, dt);
      const targetFov = activePlay ? 58 + Math.min(8, (runSpeed - 13) * 0.55) : 56;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 4, dt);
        camera.updateProjectionMatrix();
      }

      if (shakeMag > 0.005) {
        shakeMag *= Math.exp(-10 * dt);
        camera.position.set(
          camX + (Math.random() - 0.5) * shakeMag,
          baseCamPos.y + (Math.random() - 0.5) * shakeMag,
          baseCamPos.z
        );
      } else {
        camera.position.set(camX, baseCamPos.y, baseCamPos.z);
      }
      camera.lookAt(camX * 0.55, lookTarget.y, lookTarget.z);

      if (composer) composer.render();
      else renderer.render(scene, camera);
      frameId = studio.scheduleNext(tick);
    };

    frameId = studio.scheduleNext(tick);

    return () => {
      studio.cancelFrame(frameId);
      if (calloutTimerRef.current !== null) window.clearTimeout(calloutTimerRef.current);
      window.removeEventListener('resize', onResize);
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', cancelSwipe);
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('touchend', onTouchEnd);
      container.removeEventListener('touchcancel', cancelSwipe);
      clearDynamicEntities();
      sceneryItems.forEach((it) => {
        sceneryGroup.remove(it.group);
        disposeGroupPreserveTextures(it.group, sharedTextures);
      });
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
        if (k === 'arrowleft' || k === 'a') {
          e.preventDefault();
          handleShiftLane(-1);
        } else if (k === 'arrowright' || k === 'd') {
          e.preventDefault();
          handleShiftLane(1);
        } else if (k === 'arrowup' || k === 'w' || e.code === 'Space') {
          e.preventDefault();
          handleJump();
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
  }, [handleJump, handleShiftLane, startLevel]);

  const currentLevel = DASH_LEVELS[levelIdx];
  const multiplier = getComboMultiplier(streak);
  const progressPct = Math.min(100, Math.round((potsCollected / currentLevel.targetPots) * 100));

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#0c0926] flex flex-col">
      {/* Slim Non-Overlapping Top Bar */}
      <div className="relative z-20 shrink-0">
        <GameHeader
          compact
          title="Gokul Dash 3D"
          hint={`${currentLevel.title} · Swipe or A/D to dodge · Swipe up/Space to jump`}
          statLabel="Pots"
          statValue={`${potsCollected}/${currentLevel.targetPots}`}
          secondaryLabel="Level"
          secondaryValue={`${currentLevel.level} / ${DASH_LEVELS.length}`}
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

      {/* Unobstructed 3D Runner Viewport */}
      <div className="relative flex-1 min-h-0 touch-none select-none">
        <div ref={mountRef} className="absolute inset-0 z-0" />

        {/* Controls Cheat-Sheet */}
        <div className="absolute top-3 right-3 z-20">
          <ControlsCheatSheet
            title="Gokul Dash"
            hints={[
              { keys: 'A/D · Arrows', action: 'Switch lanes' },
              { keys: 'Swipe L/R', action: 'Switch lanes' },
              { keys: 'Space / W / ↑', action: 'Jump obstacles' },
              { keys: 'Swipe Up', action: 'Jump obstacles' },
            ]}
          />
        </div>

        {/* Subtle Level Progress Line */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-1 bg-white/10">
          <div
            className="h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-teal-300 transition-all duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Floating Feedback Callout */}
        {callout && (
          <div
            key={`callout-${callout.id}`}
            className={`pointer-events-none absolute left-1/2 top-10 z-20 font-display text-2xl sm:text-3xl font-bold whitespace-nowrap drop-shadow-[0_2px_16px_rgba(0,0,0,0.95)] animate-callout ${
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

        {/* Active Peacock Shield / Combo Badge */}
        {(hasShield || multiplier > 1) && phase === 'PLAYING' && (
          <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2">
            {hasShield && (
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300/60 bg-[#0d2d33]/92 px-3 py-1 text-xs font-semibold text-teal-100 shadow-[0_0_16px_rgba(45,212,191,0.35)]">
                <Shield className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
                <span>Peacock Shield</span>
              </div>
            )}
            {multiplier > 1 && (
              <div className="inline-flex items-center gap-1 rounded-lg border border-amber-300/60 bg-[#2d1a0a]/92 px-2.5 py-1 text-xs font-bold text-amber-200 tabular-nums">
                <span>x{multiplier}</span>
                <span className="text-[11px] font-medium text-amber-100/80">
                  ({streak} streak)
                </span>
              </div>
            )}
          </div>
        )}

        {/* Compact Bottom Control Dock */}
        <div className="safe-bottom-bar safe-x absolute inset-x-0 bottom-0 z-10 w-full px-3 flex flex-col items-center gap-2 pointer-events-none">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 sm:gap-4 rounded-xl border border-amber-300/30 bg-[#1a103b]/92 px-4 py-2.5 shadow-2xl">
            <span className="text-xs text-cream-muted tabular-nums">
              Score: <strong className="text-amber-300">{score}</strong>
            </span>

            {phase === 'IDLE' ? (
              <button
                type="button"
                onClick={() => startLevel(levelIdx, true)}
                className="arcade-btn arcade-btn-gold inline-flex items-center gap-2 rounded-lg px-6 py-2 text-sm font-semibold min-h-[42px]"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Run Level {currentLevel.level}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleShiftLane(-1);
                  }}
                  onClick={(e) => {
                    if (e.detail === 0) handleShiftLane(-1);
                  }}
                  aria-label="Move left"
                  className="arcade-btn arcade-btn-ghost flex h-12 w-12 items-center justify-center rounded-xl text-amber-200"
                >
                  <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleJump();
                  }}
                  onClick={(e) => {
                    if (e.detail === 0) handleJump();
                  }}
                  aria-label="Jump"
                  className="arcade-btn arcade-btn-teal inline-flex h-12 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold"
                >
                  <ArrowUp className="h-5 w-5" aria-hidden="true" />
                  <span>Jump</span>
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleShiftLane(1);
                  }}
                  onClick={(e) => {
                    if (e.detail === 0) handleShiftLane(1);
                  }}
                  aria-label="Move right"
                  className="arcade-btn arcade-btn-ghost flex h-12 w-12 items-center justify-center rounded-xl text-amber-200"
                >
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            )}

            <span className="text-xs text-cream-muted tabular-nums">
              Best: <strong className="text-cream">{localBest}</strong>
              {!hasShield && phase === 'PLAYING' && (
                <span className="hidden sm:inline ml-2 text-teal-200/80">
                  · Shield {Math.min(streak, SHIELD_STREAK_TARGET)}/{SHIELD_STREAK_TARGET}
                </span>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Level Win / Finale / Game Over Modal */}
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
                ? 'Caught on the Lane!'
                : phase === 'ALL_CLEAR'
                ? 'Gokul Champion!'
                : 'Dash Complete!'}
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
                ? `${crashReason} Collected ${potsCollected}/${currentLevel.targetPots} pots.`
                : phase === 'ALL_CLEAR'
                ? `All 10 Gokul Dash stages cleared! Total ${score} pts`
                : `${currentLevel.title} cleared (${potsCollected}/${currentLevel.targetPots} pots) · ${score} pts`}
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
                {phase === 'LEVEL_WIN' ? 'Replay Level' : 'Play Again'}
              </button>
              {(phase === 'LEVEL_WIN' || phase === 'ALL_CLEAR') && (
                <ShareScoreButton
                  className="w-full"
                  label="Share on WhatsApp"
                  payload={{
                    kind: 'level',
                    playerName,
                    gameTitle: 'Gokul Dash 3D',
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
          gameTitle="Gokul Dash 3D"
          entries={DASH_LEVEL_ENTRIES}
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
