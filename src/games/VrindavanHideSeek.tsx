// Vrindavan Hide & Seek 3D — 10-level stylized low-poly hide-and-seek across moonlit Vrindavan.
// Features 6 playable characters with distinct 3D models & active abilities, Hide & Seek roles,
// themed 3D environments, floor-projected lantern vision cones, clue rustles/sparkles,
// full desktop + mobile virtual-drag/tap controls, and clean GPU disposal.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Eye, EyeOff, Play, RotateCcw, Shield, Sparkles, Trophy, X } from 'lucide-react';
import { GameHeader } from '../components/GameHeader';
import { LevelSelectModal } from '../components/LevelSelectModal';
import {
  buildCharacterMesh,
  buildHideSpotMesh,
  buildSeekerMesh,
  buildThemedPerimeter,
  CHARACTERS,
  CharacterId,
  createGiggleSpriteTexture,
  createThemedFloorTexture,
  GameRole,
  HIDE_SEEK_LEVELS,
  HideSeekLevel,
} from '../three/hideSeekAssets';
import {
  createCourtyardRenderer,
  createFloatingFireflies,
  createGlowSpriteTexture,
  createTwinklingStars,
  disposeObject3D,
} from '../three/sceneUtils';
import { createOrbitCameraRig } from '../three/cameraRig';
import { setupThreePointFestivalLights } from '../three/pbrMaterials';
import { animateArticulatedCharacter, ArticulatedCharacterRig } from '../three/humanCharacter';
import {
  playAbilitySound,
  playAlertPing,
  playButtonTap,
  playCaughtSound,
  playDashJump,
  playPebbleRipple,
  playShieldBreak,
  playTagFoundSound,
  playVictoryCelebration,
} from '../utils/sound';
import * as THREE from 'three';

type Phase = 'SETUP' | 'PLAYING' | 'LEVEL_WIN' | 'ALL_CLEAR' | 'GAME_OVER';

interface VrindavanHideSeekProps {
  playerName: string;
  bestScore: number;
  levelsCleared: number;
  muted: boolean;
  onToggleMute: () => void;
  onBack: () => void;
  onSwitchPlayer: () => void;
  onOpenLeaderboard: () => void;
  onRecordResult: (deltaScore: number, runScore: number, levelCleared: number) => void;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface RippleFx {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  endScale: number;
}

interface SeekerState {
  group: THREE.Group;
  coneMat: THREE.MeshBasicMaterial;
  lanternLight: THREE.PointLight;
  x: number;
  z: number;
  yaw: number;
  wpIdx: number;
  dirSign: 1 | -1;
  pauseTimer: number;
  scanPhase: number;
  lurePos: { x: number; z: number; timer: number } | null;
}

interface HiddenFriendState {
  spotIdx: number;
  group: THREE.Group;
  hemGlow: THREE.Mesh;
  giggleSprite: THREE.Sprite;
  found: boolean;
  baseX: number;
  baseZ: number;
  revealBoost: number;
  hopAge: number;
  phase: number;
}

interface JoyVisual {
  active: boolean;
  cx: number;
  cy: number;
  dx: number;
  dy: number;
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function segmentCircleHit(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  r: number
): boolean {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return false;
  const t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / lenSq));
  const px = ax + dx * t;
  const pz = az + dz * t;
  return (px - cx) * (px - cx) + (pz - cz) * (pz - cz) < r * r;
}

export function VrindavanHideSeek({
  playerName,
  bestScore,
  levelsCleared,
  muted,
  onToggleMute,
  onBack,
  onSwitchPlayer,
  onOpenLeaderboard,
  onRecordResult,
}: VrindavanHideSeekProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const [levelIdx, setLevelIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>('SETUP');
  const [selectedChar, setSelectedChar] = useState<CharacterId>('krishna');
  const [role, setRole] = useState<GameRole>('hide');
  const [score, setScore] = useState(0);
  const [localBest, setLocalBest] = useState(bestScore);
  const [timeLeft, setTimeLeft] = useState(HIDE_SEEK_LEVELS[0].hideDuration);
  const [foundCount, setFoundCount] = useState(0);
  const [totalFriends, setTotalFriends] = useState(HIDE_SEEK_LEVELS[0].friendCount);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [shieldReady, setShieldReady] = useState(false);
  const [inCover, setInCover] = useState(false);
  const [levelSelectOpen, setLevelSelectOpen] = useState(false);
  const [resultDismissed, setResultDismissed] = useState(false);
  const [failReason, setFailReason] = useState<'found' | 'timeout'>('found');
  const [foundFlashKey, setFoundFlashKey] = useState(0);
  const [callout, setCallout] = useState<{
    id: number;
    text: string;
    tone: 'gold' | 'teal' | 'red';
  } | null>(null);
  const [joyVisual, setJoyVisual] = useState<JoyVisual>({
    active: false,
    cx: 0,
    cy: 0,
    dx: 0,
    dy: 0,
  });

  // Reset result dismissal on every new outcome or level change
  useEffect(() => {
    setResultDismissed(false);
  }, [phase, levelIdx]);

  // Refs synced for the stable Three.js render loop
  const phaseRef = useRef<Phase>('SETUP');
  const levelIdxRef = useRef(0);
  const charRef = useRef<CharacterId>('krishna');
  const roleRef = useRef<GameRole>('hide');
  const scoreRef = useRef(0);
  const localBestRef = useRef(bestScore);
  const levelSelectOpenRef = useRef(false);
  const onRecordRef = useRef(onRecordResult);
  const calloutSeqRef = useRef(0);
  const calloutTimerRef = useRef<number | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const joyVecRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const gameApiRef = useRef<{
    loadLevel: (idx: number, charId: CharacterId, gameRole: GameRole) => void;
    triggerAbility: () => void;
    resetCamera: () => void;
  } | null>(null);

  phaseRef.current = phase;
  levelIdxRef.current = levelIdx;
  charRef.current = selectedChar;
  roleRef.current = role;
  localBestRef.current = Math.max(localBestRef.current, bestScore);
  levelSelectOpenRef.current = levelSelectOpen;
  onRecordRef.current = onRecordResult;

  const flashCallout = useCallback(
    (text: string, tone: 'gold' | 'teal' | 'red' = 'gold') => {
      calloutSeqRef.current += 1;
      setCallout({ id: calloutSeqRef.current, text, tone });
      if (calloutTimerRef.current !== null) window.clearTimeout(calloutTimerRef.current);
      calloutTimerRef.current = window.setTimeout(() => {
        setCallout(null);
      }, 1350);
    },
    []
  );

  const launchLevel = useCallback(
    (
      idx: number,
      startNow: boolean,
      resetScore = false,
      charOverride?: CharacterId,
      roleOverride?: GameRole
    ) => {
      const clamped = Math.max(0, Math.min(HIDE_SEEK_LEVELS.length - 1, idx));
      const c = charOverride ?? charRef.current;
      const r = roleOverride ?? roleRef.current;
      if (resetScore) {
        scoreRef.current = 0;
        setScore(0);
      }
      setLevelIdx(clamped);
      levelIdxRef.current = clamped;
      setSelectedChar(c);
      charRef.current = c;
      setRole(r);
      roleRef.current = r;
      setLevelSelectOpen(false);
      setResultDismissed(false);
      setCooldownLeft(0);
      setInCover(false);
      setShieldReady(c === 'balaram' && r === 'hide');
      const lvl = HIDE_SEEK_LEVELS[clamped];
      setTimeLeft(r === 'hide' ? lvl.hideDuration : lvl.seekDuration);
      setFoundCount(0);
      setTotalFriends(lvl.friendCount);
      joyVecRef.current = { x: 0, z: 0 };
      setJoyVisual({ active: false, cx: 0, cy: 0, dx: 0, dy: 0 });
      const nextPhase: Phase = startNow ? 'PLAYING' : 'SETUP';
      phaseRef.current = nextPhase;
      setPhase(nextPhase);
      gameApiRef.current?.loadLevel(clamped, c, r);
    },
    []
  );

  const triggerAbility = useCallback(() => {
    if (phaseRef.current !== 'PLAYING') return;
    gameApiRef.current?.triggerAbility();
  }, []);

  // Mount isolated Three.js 3D scene once
  useEffect(() => {
    const container = mountRef.current;
    const viewport = viewportRef.current;
    if (!container || !viewport) return;

    const studio = createCourtyardRenderer(container, 0x0b1a28, 0.026);
    const { renderer, scene, isSoftwareGl } = studio;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const camera = new THREE.PerspectiveCamera(
      46,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.5,
      110
    );

    // Dramatic three-point festival lighting (cool moonlight key + warm bounce + amber back-rim)
    setupThreePointFestivalLights(scene, isSoftwareGl, 12);

    // Damped spherical 3D orbit/pinch-zoom camera rig (right-click drag / Q-E / scroll / 2-finger touch)
    const camRig = createOrbitCameraRig(camera, viewport, {
      defaultTheta: 0,
      defaultPhi: 0.78,
      defaultRadius: 14,
      minRadius: 7.5,
      maxRadius: 24,
    });

    const stars = createTwinklingStars(scene, 140, 20, 44);
    const fireflies = createFloatingFireflies(scene, 26, 9, 0.5, 4.2, 9);
    const glowTex = createGlowSpriteTexture();
    const giggleTex = createGiggleSpriteTexture();

    // Dynamic world root swapped cleanly on level/role changes
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const actorGroup = new THREE.Group();
    scene.add(actorGroup);

    const fxGroup = new THREE.Group();
    scene.add(fxGroup);

    // Reusable FX geometries
    const particleGeo = new THREE.OctahedronGeometry(0.11, 0);
    const rippleGeo = new THREE.RingGeometry(0.55, 0.72, 24);
    rippleGeo.rotateX(-Math.PI / 2);

    // Player warning ring (grows & turns crimson inside seeker lantern cone)
    const warnRingMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const warnRing = new THREE.Mesh(rippleGeo, warnRingMat);
    warnRing.position.y = 0.08;
    warnRing.scale.setScalar(1.3);
    scene.add(warnRing);

    // Balaram / Stealth aura ring around player
    const auraMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const auraRing = new THREE.Mesh(rippleGeo, auraMat);
    auraRing.position.y = 0.09;
    scene.add(auraRing);

    // Tap-to-move destination indicator
    const destMat = new THREE.MeshBasicMaterial({
      color: 0x5eead4,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const destRing = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.42, 18), destMat);
    destRing.rotation.x = -Math.PI / 2;
    destRing.position.y = 0.07;
    scene.add(destRing);

    // Mutable simulation state
    let currentLvl: HideSeekLevel = HIDE_SEEK_LEVELS[0];
    let playerMesh: THREE.Group | null = null;
    let playerX = 0;
    let playerZ = 4.6;
    let playerYaw = Math.PI;
    let moveTarget: { x: number; z: number } | null = null;
    let flickerLights: THREE.PointLight[] = [];
    let spotMeshes: THREE.Group[] = [];
    let spotHitMeshes: THREE.Mesh[] = [];
    let seekers: SeekerState[] = [];
    let friends: HiddenFriendState[] = [];
    let particles: BurstParticle[] = [];
    let ripples: RippleFx[] = [];

    let decoyMesh: THREE.Group | null = null;
    let decoyTimer = 0;
    let timeRemaining = currentLvl.hideDuration;
    let suspicion = 0; // 0..1 before Caught in Hide mode
    let alertedPinged = false;
    let abilityCd = 0;
    let softStepTimer = 0;
    let stillnessTimer = 0;
    let dashTimer = 0;
    let dashDirX = 0;
    let dashDirZ = -1;
    let shieldActive = false;
    let shakeMag = 0;
    let foundSoFar = 0;
    let lastSecSent = -1;
    let lastCdSent = -1;
    let lastCoverSent = false;

    let prevPlayerX = 0;
    let prevPlayerZ = 4.6;
    let prevPlayerYaw = Math.PI;

    const updateFit = () => {
      studio.resize(container.clientWidth, container.clientHeight, camera);
    };

    const spawnBurst = (x: number, y: number, z: number, count: number, palette: number[]) => {
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: palette[i % palette.length],
          transparent: true,
          opacity: 1,
        });
        const mesh = new THREE.Mesh(particleGeo, mat);
        mesh.position.set(x, y, z);
        const a = Math.random() * Math.PI * 2;
        const spd = 1.6 + Math.random() * 3.8;
        fxGroup.add(mesh);
        particles.push({
          mesh,
          vx: Math.cos(a) * spd,
          vy: 2.2 + Math.random() * 4.2,
          vz: Math.sin(a) * spd,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.4,
        });
      }
    };

    const spawnRipple = (x: number, z: number, color: number, endScale = 3.2, maxAge = 0.85) => {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(rippleGeo, mat);
      mesh.position.set(x, 0.08, z);
      mesh.scale.setScalar(0.35);
      fxGroup.add(mesh);
      ripples.push({ mesh, mat, age: 0, maxAge, endScale });
    };

    const clearDynamicGroups = () => {
      disposeObject3D(worldGroup);
      worldGroup.clear();
      disposeObject3D(actorGroup);
      actorGroup.clear();
      particles.forEach((p) => {
        fxGroup.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
      });
      particles = [];
      ripples.forEach((r) => {
        fxGroup.remove(r.mesh);
        r.mat.dispose();
      });
      ripples = [];
      if (decoyMesh) {
        disposeObject3D(decoyMesh);
        fxGroup.remove(decoyMesh);
        decoyMesh = null;
      }
      flickerLights = [];
      spotMeshes = [];
      spotHitMeshes = [];
      seekers = [];
      friends = [];
      playerMesh = null;
    };

    const rebuildDecoyMesh = (x: number, z: number) => {
      if (decoyMesh) {
        disposeObject3D(decoyMesh);
        fxGroup.remove(decoyMesh);
      }
      const g = new THREE.Group();
      const feather = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.56, 5),
        new THREE.MeshStandardMaterial({
          color: 0x2dd4bf,
          emissive: 0x14b8a6,
          emissiveIntensity: 1.9,
          roughness: 0.25,
          flatShading: true,
        })
      );
      feather.position.y = 0.55;
      g.add(feather);
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0x5eead4,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.position.y = 0.58;
      halo.scale.setScalar(1.5);
      g.add(halo);
      g.position.set(x, 0, z);
      fxGroup.add(g);
      decoyMesh = g;
    };

    const loadLevel = (idx: number, charId: CharacterId, gameRole: GameRole) => {
      clearDynamicGroups();
      currentLvl = HIDE_SEEK_LEVELS[Math.max(0, Math.min(HIDE_SEEK_LEVELS.length - 1, idx))];

      // Update atmosphere to match named Vrindavan environment
      scene.background = new THREE.Color(currentLvl.fogHex);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(currentLvl.fogHex);
        scene.fog.density = currentLvl.fogDensity;
      }
      renderer.setClearColor(currentLvl.fogHex, 1);

      // Floor with crisp procedural themed tile texture
      const floorTex = createThemedFloorTexture(currentLvl);
      floorTex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      const floorSize = currentLvl.halfSize * 2;
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(floorSize, 0.28, floorSize),
        new THREE.MeshStandardMaterial({
          map: floorTex,
          roughness: 0.86,
          metalness: 0.04,
        })
      );
      floor.position.y = -0.14;
      floor.receiveShadow = true;
      worldGroup.add(floor);

      // Themed perimeter walls, arches/trees & warm corner lanterns
      const perim = buildThemedPerimeter(currentLvl, glowTex);
      worldGroup.add(perim.group);
      flickerLights = perim.flickerLights;

      // Hiding spot props + generous invisible tap hitboxes
      const hitGeo = new THREE.CylinderGeometry(1.15, 1.15, 2.0, 8);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      currentLvl.hideSpots.forEach((spot, spotIdx) => {
        const mesh = buildHideSpotMesh(spot, currentLvl.accentHex);
        worldGroup.add(mesh);
        spotMeshes.push(mesh);

        const hit = new THREE.Mesh(hitGeo, hitMat);
        hit.position.set(spot.x, 1.0, spot.z);
        hit.userData = { spotIdx };
        worldGroup.add(hit);
        spotHitMeshes.push(hit);
      });

      // Spawn playable character
      playerX = currentLvl.playerSpawn[0];
      playerZ = currentLvl.playerSpawn[1];
      prevPlayerX = playerX;
      prevPlayerZ = playerZ;
      playerYaw = Math.PI;
      prevPlayerYaw = playerYaw;
      moveTarget = null;
      playerMesh = buildCharacterMesh(charId);
      playerMesh.position.set(playerX, 0, playerZ);
      playerMesh.rotation.y = playerYaw;
      actorGroup.add(playerMesh);
      camRig.setDefaults(currentLvl.halfSize * 1.85, 0.76, 0);

      // Reset role timers & abilities
      timeRemaining = gameRole === 'hide' ? currentLvl.hideDuration : currentLvl.seekDuration;
      suspicion = 0;
      alertedPinged = false;
      abilityCd = 0;
      softStepTimer = 0;
      stillnessTimer = 0;
      dashTimer = 0;
      decoyTimer = 0;
      shieldActive = charId === 'balaram' && gameRole === 'hide';
      foundSoFar = 0;
      lastSecSent = -1;
      lastCdSent = -1;
      lastCoverSent = false;
      warnRingMat.opacity = 0;
      destMat.opacity = 0;
      setFoundCount(0);
      setTotalFriends(currentLvl.friendCount);
      setShieldReady(shieldActive);
      setCooldownLeft(0);
      setTimeLeft(timeRemaining);

      if (gameRole === 'hide') {
        // Spawn patrolling seeker(s) with floor-projected lantern vision cones
        for (let s = 0; s < currentLvl.seekerCount; s++) {
          const wpStart = s === 0 ? 0 : Math.floor(currentLvl.waypoints.length / 2);
          const wp = currentLvl.waypoints[wpStart];
          const built = buildSeekerMesh(s, currentLvl.seekerRange, currentLvl.seekerHalfAngle);
          built.group.position.set(wp[0], 0, wp[1]);
          actorGroup.add(built.group);
          seekers.push({
            ...built,
            x: wp[0],
            z: wp[1],
            yaw: 0,
            wpIdx: (wpStart + 1) % currentLvl.waypoints.length,
            dirSign: 1,
            pauseTimer: 0.4 + s * 0.5,
            scanPhase: s * 1.9,
            lurePos: null,
          });
        }
      } else {
        // Seek mode: hide N friends cleverly behind/inside distinct hiding spots
        const pool = currentLvl.hideSpots
          .map((_, i) => i)
          .sort(() => Math.random() - 0.5)
          .slice(0, currentLvl.friendCount);
        const friendChars = CHARACTERS.map((c) => c.id).filter((id) => id !== charId);

        pool.forEach((spotIdx, i) => {
          const spot = currentLvl.hideSpots[spotIdx];
          const fChar = friendChars[i % friendChars.length];
          const fDef = CHARACTERS.find((c) => c.id === fChar) ?? CHARACTERS[0];
          const group = buildCharacterMesh(fChar);
          // Tuck slightly behind/inside cover so only a hint peeks out
          const bx = spot.x;
          const bz = spot.walkable ? spot.z : spot.z - 0.25;
          group.position.set(bx, 0, bz);
          group.scale.setScalar(0.84);
          group.visible = false; // popped out when tagged!
          actorGroup.add(group);

          // Tiny glowing outfit hem peek right beside cover edge
          const hemGlow = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.14, 0),
            new THREE.MeshBasicMaterial({
              color: fDef.accentHex,
              transparent: true,
              opacity: 0.72,
            })
          );
          const angle = i * 1.7 + 0.6;
          hemGlow.position.set(
            spot.x + Math.cos(angle) * (spot.radius * 0.78),
            0.22,
            spot.z + Math.sin(angle) * (spot.radius * 0.78)
          );
          actorGroup.add(hemGlow);

          // Periodic floating golden giggle sparkle clue
          const giggleSprite = new THREE.Sprite(
            new THREE.SpriteMaterial({
              map: giggleTex,
              color: 0xfef08a,
              transparent: true,
              opacity: 0,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          );
          giggleSprite.position.set(spot.x, 1.55, spot.z);
          giggleSprite.scale.setScalar(0.68);
          actorGroup.add(giggleSprite);

          friends.push({
            spotIdx,
            group,
            hemGlow,
            giggleSprite,
            found: false,
            baseX: bx,
            baseZ: bz,
            revealBoost: 0,
            hopAge: -1,
            phase: Math.random() * Math.PI * 2,
          });
        });
      }

      updateFit();
    };

    const tagFriend = (fr: HiddenFriendState) => {
      if (fr.found || phaseRef.current !== 'PLAYING') return;
      fr.found = true;
      fr.hopAge = 0;
      fr.group.visible = true;
      fr.hemGlow.visible = false;
      fr.giggleSprite.visible = false;
      foundSoFar += 1;
      setFoundCount(foundSoFar);
      playTagFoundSound();
      spawnBurst(fr.baseX, 0.9, fr.baseZ, 26, [0xfcd34d, 0x2dd4bf, 0xf472b6, 0xfffbeb]);
      spawnRipple(fr.baseX, fr.baseZ, 0xfcd34d, 2.8, 0.7);
      const pts = 110 + currentLvl.level * 15;
      scoreRef.current += pts;
      setScore(scoreRef.current);
      flashCallout(`Found! +${pts}`, 'gold');

      if (foundSoFar >= friends.length) {
        const isFinale = levelIdxRef.current === HIDE_SEEK_LEVELS.length - 1;
        const timeBonus = Math.round(timeRemaining * 8);
        const levelBonus = 180 + currentLvl.level * 30 + timeBonus + (isFinale ? 350 : 0);
        scoreRef.current += levelBonus;
        setScore(scoreRef.current);
        if (scoreRef.current > localBestRef.current) {
          localBestRef.current = scoreRef.current;
          setLocalBest(scoreRef.current);
        }
        playVictoryCelebration();
        onRecordRef.current(levelBonus, scoreRef.current, currentLvl.level);
        const nextP: Phase = isFinale ? 'ALL_CLEAR' : 'LEVEL_WIN';
        phaseRef.current = nextP;
        setPhase(nextP);
      }
    };

    const triggerAbilityImpl = () => {
      if (phaseRef.current !== 'PLAYING' || abilityCd > 0) return;
      const def = CHARACTERS.find((c) => c.id === charRef.current) ?? CHARACTERS[0];
      abilityCd = def.cooldownSec;
      setCooldownLeft(Math.ceil(abilityCd));

      const fx = Math.sin(playerYaw);
      const fz = Math.cos(playerYaw);

      if (roleRef.current === 'hide') {
        if (def.id === 'krishna') {
          const lx = Math.max(-currentLvl.halfSize + 1.1, Math.min(currentLvl.halfSize - 1.1, playerX + fx * 3.0));
          const lz = Math.max(-currentLvl.halfSize + 1.1, Math.min(currentLvl.halfSize - 1.1, playerZ + fz * 3.0));
          rebuildDecoyMesh(lx, lz);
          decoyTimer = 4.4;
          seekers.forEach((s) => {
            s.lurePos = { x: lx, z: lz, timer: 4.4 };
          });
          spawnRipple(lx, lz, 0x2dd4bf, 3.6, 0.9);
          playAbilitySound();
          flashCallout('Feather Decoy!', 'teal');
        } else if (def.id === 'radha') {
          softStepTimer = 5.2;
          spawnBurst(playerX, 0.9, playerZ, 20, [0xf472b6, 0xfde68a, 0xfffbeb]);
          playAbilitySound();
          flashCallout('Soft Step!', 'teal');
        } else if (def.id === 'balaram') {
          shieldActive = true;
          setShieldReady(true);
          spawnRipple(playerX, playerZ, 0xfcd34d, 2.8, 0.7);
          playAbilitySound();
          flashCallout('Shield Ready!', 'gold');
        } else if (def.id === 'subhadra') {
          dashTimer = 0.28;
          dashDirX = fx;
          dashDirZ = fz;
          moveTarget = null;
          spawnBurst(playerX, 0.6, playerZ, 18, [0x2dd4bf, 0xfcd34d]);
          playDashJump();
          flashCallout('Quick Dash!', 'teal');
        } else if (def.id === 'sudama') {
          stillnessTimer = 5.0;
          suspicion = Math.max(0, suspicion - 0.55);
          spawnRipple(playerX, playerZ, 0xfde68a, 2.6, 0.8);
          playAbilitySound();
          flashCallout('Stillness!', 'gold');
        } else {
          // Madhumangal pebble toss
          const tx = Math.max(-currentLvl.halfSize + 1.0, Math.min(currentLvl.halfSize - 1.0, playerX + fx * 4.2));
          const tz = Math.max(-currentLvl.halfSize + 1.0, Math.min(currentLvl.halfSize - 1.0, playerZ + fz * 4.2));
          seekers.forEach((s) => {
            s.lurePos = { x: tx, z: tz, timer: 4.5 };
          });
          spawnRipple(tx, tz, 0xf59e0b, 4.0, 1.0);
          spawnRipple(tx, tz, 0xfcd34d, 2.5, 0.7);
          playPebbleRipple();
          flashCallout('Pebble Toss!', 'gold');
        }
      } else {
        // Seek mode abilities help spot or chase hidden friends
        if (def.id === 'subhadra') {
          dashTimer = 0.3;
          dashDirX = fx;
          dashDirZ = fz;
          moveTarget = null;
          spawnBurst(playerX, 0.6, playerZ, 18, [0x2dd4bf, 0xfcd34d]);
          playDashJump();
          flashCallout('Quick Dash!', 'teal');
        } else if (def.id === 'balaram') {
          timeRemaining += 5;
          setTimeLeft(timeRemaining);
          friends.forEach((f) => {
            if (!f.found) f.revealBoost = 4.0;
          });
          spawnRipple(playerX, playerZ, 0xfcd34d, 3.6, 0.9);
          playAbilitySound();
          flashCallout('+5s & Clue Pulse!', 'gold');
        } else {
          friends.forEach((f) => {
            if (!f.found) {
              f.revealBoost = 4.2;
              spawnRipple(f.baseX, f.baseZ, 0xfcd34d, 3.0, 0.95);
            }
          });
          if (def.id === 'madhumangal') playPebbleRipple();
          else playAbilitySound();
          flashCallout(`${def.abilityName}!`, 'teal');
        }
      }
    };

    gameApiRef.current = {
      loadLevel: (idx, charId, gameRole) => loadLevel(idx, charId, gameRole),
      triggerAbility: triggerAbilityImpl,
      resetCamera: () => camRig.reset(),
    };

    loadLevel(levelIdxRef.current, charRef.current, roleRef.current);

    // Unified touch + mouse controls: drag/swipe = virtual joystick, quick tap = tag/move
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPt = new THREE.Vector3();
    const MAX_JOY_PX = 52;
    const DRAG_THRESHOLD = 16;

    let activeGesture = false;
    let dragged = false;
    let startX = 0;
    let startY = 0;

    const handleQuickTap = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      if (roleRef.current === 'seek') {
        const spotHits = raycaster.intersectObjects(spotHitMeshes, false);
        if (spotHits.length > 0) {
          const spotIdx = Number(spotHits[0].object.userData.spotIdx);
          const friend = friends.find((f) => !f.found && f.spotIdx === spotIdx);
          const sp = currentLvl.hideSpots[spotIdx];
          if (friend && Math.hypot(playerX - sp.x, playerZ - sp.z) <= 3.6) {
            tagFriend(friend);
            return;
          }
          if (sp) {
            moveTarget = { x: sp.x, z: sp.z + (sp.walkable ? 0 : 1.0) };
            destRing.position.set(moveTarget.x, 0.07, moveTarget.z);
            destMat.opacity = 0.72;
            return;
          }
        }
      }

      if (raycaster.ray.intersectPlane(groundPlane, hitPt)) {
        const bound = currentLvl.halfSize - 0.65;
        moveTarget = {
          x: Math.max(-bound, Math.min(bound, hitPt.x)),
          z: Math.max(-bound, Math.min(bound, hitPt.z)),
        };
        destRing.position.set(moveTarget.x, 0.07, moveTarget.z);
        destMat.opacity = 0.68;
      }
    };

    const beginInput = (x: number, y: number) => {
      if (levelSelectOpenRef.current || phaseRef.current !== 'PLAYING') return;
      activeGesture = true;
      dragged = false;
      startX = x;
      startY = y;
    };
    const moveInput = (x: number, y: number) => {
      if (!activeGesture || phaseRef.current !== 'PLAYING') return;
      const dx = x - startX;
      const dy = y - startY;
      const dist = Math.hypot(dx, dy);
      if (dist >= DRAG_THRESHOLD) dragged = true;
      if (!dragged) return;
      moveTarget = null;
      destMat.opacity = 0;
      const clamped = Math.min(MAX_JOY_PX, dist);
      const nx = dist > 0.001 ? dx / dist : 0;
      const ny = dist > 0.001 ? dy / dist : 0;
      joyVecRef.current = {
        x: nx * (clamped / MAX_JOY_PX),
        z: ny * (clamped / MAX_JOY_PX),
      };
      const vRect = viewport.getBoundingClientRect();
      setJoyVisual({
        active: true,
        cx: startX - vRect.left,
        cy: startY - vRect.top,
        dx: nx * clamped,
        dy: ny * clamped,
      });
    };
    const endInput = (x: number, y: number) => {
      if (!activeGesture) return;
      const wasDragged = dragged;
      activeGesture = false;
      dragged = false;
      joyVecRef.current = { x: 0, z: 0 };
      setJoyVisual((prev) => (prev.active ? { ...prev, active: false } : prev));
      if (!wasDragged && phaseRef.current === 'PLAYING') {
        handleQuickTap(x, y);
      }
    };
    const cancelInput = () => {
      activeGesture = false;
      dragged = false;
      joyVecRef.current = { x: 0, z: 0 };
      setJoyVisual((prev) => (prev.active ? { ...prev, active: false } : prev));
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 2 || camRig.isTwoFingerActive()) return;
      if ((e.target as Element | null)?.closest?.('button')) return;
      if (!activeGesture) beginInput(e.clientX, e.clientY);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (camRig.isTwoFingerActive()) {
        cancelInput();
        return;
      }
      moveInput(e.clientX, e.clientY);
    };
    const onPointerUp = (e: PointerEvent) => endInput(e.clientX, e.clientY);
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length >= 2 || camRig.isTwoFingerActive()) {
        cancelInput();
        return;
      }
      if ((e.target as Element | null)?.closest?.('button')) return;
      const t = e.touches[0];
      if (t && !activeGesture) beginInput(t.clientX, t.clientY);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2 || camRig.isTwoFingerActive()) {
        cancelInput();
        return;
      }
      if (!activeGesture) return;
      e.preventDefault();
      const t = e.touches[0];
      if (t) moveInput(t.clientX, t.clientY);
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length > 0 || camRig.isTwoFingerActive()) {
        cancelInput();
        return;
      }
      const t = e.changedTouches[0];
      if (t) endInput(t.clientX, t.clientY);
      else cancelInput();
    };

    viewport.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', cancelInput);
    viewport.addEventListener('touchstart', onTouchStart, { passive: true });
    viewport.addEventListener('touchmove', onTouchMove, { passive: false });
    viewport.addEventListener('touchend', onTouchEnd, { passive: true });
    viewport.addEventListener('touchcancel', cancelInput, { passive: true });

    const onResize = () => updateFit();
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) renderer.compile(scene, camera);

    const clock = new THREE.Clock();
    let frameId = 0;

    const tick = () => {
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();
      const activePlay = phaseRef.current === 'PLAYING';

      stars.update(elapsed);
      fireflies.update(elapsed, dt);

      // Gentle lantern flicker
      flickerLights.forEach((pl, i) => {
        pl.intensity = 4.4 + Math.sin(elapsed * 4.5 + i * 2.1) * 0.65;
      });

      // Animate decoy feather if active
      if (decoyMesh && decoyTimer > 0) {
        decoyTimer -= dt;
        decoyMesh.rotation.y += dt * 3.8;
        decoyMesh.position.y = Math.sin(elapsed * 5) * 0.14;
        if (decoyTimer <= 0) {
          disposeObject3D(decoyMesh);
          fxGroup.remove(decoyMesh);
          decoyMesh = null;
        }
      }

      if (activePlay) {
        // Cooldowns & buffs
        if (abilityCd > 0) abilityCd = Math.max(0, abilityCd - dt);
        if (softStepTimer > 0) softStepTimer = Math.max(0, softStepTimer - dt);
        if (stillnessTimer > 0) stillnessTimer = Math.max(0, stillnessTimer - dt);
        const cdRound = Math.ceil(abilityCd);
        if (cdRound !== lastCdSent) {
          lastCdSent = cdRound;
          setCooldownLeft(cdRound);
        }

        // Countdown timer
        timeRemaining = Math.max(0, timeRemaining - dt);
        const secShow = Math.ceil(timeRemaining * 10);
        if (secShow !== lastSecSent) {
          lastSecSent = secShow;
          setTimeLeft(timeRemaining);
        }

        // Player movement vector from keyboard, virtual drag, or tap destination
        const keys = keysRef.current;
        let mx = 0;
        let mz = 0;
        if (keys['arrowleft'] || keys['a']) mx -= 1;
        if (keys['arrowright'] || keys['d']) mx += 1;
        if (keys['arrowup'] || keys['w']) mz -= 1;
        if (keys['arrowdown'] || keys['s']) mz += 1;

        if (mx !== 0 || mz !== 0) {
          moveTarget = null;
          destMat.opacity = 0;
        } else if (Math.abs(joyVecRef.current.x) > 0.08 || Math.abs(joyVecRef.current.z) > 0.08) {
          mx = joyVecRef.current.x;
          mz = joyVecRef.current.z;
        } else if (moveTarget) {
          const dx = moveTarget.x - playerX;
          const dz = moveTarget.z - playerZ;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.25) {
            moveTarget = null;
            destMat.opacity = 0;
          } else {
            mx = dx / dist;
            mz = dz / dist;
          }
        }

        const mag = Math.hypot(mx, mz);
        if (mag > 1) {
          mx /= mag;
          mz /= mag;
        }

        const baseSpeed = roleRef.current === 'seek' ? 5.15 : 4.55;
        let stepX = mx * baseSpeed * dt;
        let stepZ = mz * baseSpeed * dt;
        if (dashTimer > 0) {
          dashTimer = Math.max(0, dashTimer - dt);
          stepX = dashDirX * 11.4 * dt;
          stepZ = dashDirZ * 11.4 * dt;
        }

        if (Math.hypot(stepX, stepZ) > 0.0005) {
          playerX += stepX;
          playerZ += stepZ;
          const targetYaw = Math.atan2(stepX, stepZ);
          playerYaw += normalizeAngle(targetYaw - playerYaw) * (1 - Math.exp(-14 * dt));
        }

        // Arena bounds & solid hiding spot collision resolution
        const bound = currentLvl.halfSize - 0.58;
        playerX = Math.max(-bound, Math.min(bound, playerX));
        playerZ = Math.max(-bound, Math.min(bound, playerZ));

        let nowInBush = false;
        currentLvl.hideSpots.forEach((sp) => {
          const dx = playerX - sp.x;
          const dz = playerZ - sp.z;
          const dist = Math.hypot(dx, dz);
          if (sp.walkable) {
            if (dist < sp.radius * 0.92) nowInBush = true;
          } else {
            const minDist = sp.radius + 0.36;
            if (dist < minDist && dist > 0.001) {
              playerX = sp.x + (dx / dist) * minDist;
              playerZ = sp.z + (dz / dist) * minDist;
            }
          }
        });
        if (nowInBush !== lastCoverSent) {
          lastCoverSent = nowInBush;
          setInCover(nowInBush);
        }

        // Fade tap destination marker gently
        if (destMat.opacity > 0) {
          destMat.opacity = Math.max(0, destMat.opacity - dt * 0.65);
        }

        // Update player mesh + grounded articulated walk/run/crouch locomotion
        const stepDist = Math.hypot(playerX - prevPlayerX, playerZ - prevPlayerZ);
        const speedNorm = dt > 0.0001 ? Math.min(1.4, stepDist / (dt * 4.8)) : 0;
        const turnDelta = normalizeAngle(playerYaw - prevPlayerYaw);
        prevPlayerX = playerX;
        prevPlayerZ = playerZ;
        prevPlayerYaw = playerYaw;

        if (playerMesh) {
          playerMesh.position.set(playerX, 0, playerZ);
          playerMesh.rotation.y = playerYaw;
          playerMesh.scale.setScalar(nowInBush && roleRef.current === 'hide' ? 0.92 : 1.0);
          const pRig = playerMesh.userData.rig as ArticulatedCharacterRig | undefined;
          if (pRig) {
            animateArticulatedCharacter(
              pRig,
              dt,
              dashTimer > 0 ? 1.3 : speedNorm,
              elapsed,
              turnDelta,
              nowInBush && roleRef.current === 'hide'
            );
          }
        }

        // Aura ring for shield / soft step / stillness
        auraRing.position.set(playerX, 0.09, playerZ);
        if (shieldActive) {
          auraMat.color.setHex(0xfcd34d);
          auraMat.opacity = 0.42 + Math.sin(elapsed * 4) * 0.14;
          auraRing.scale.setScalar(1.38 + Math.sin(elapsed * 3) * 0.06);
        } else if (softStepTimer > 0) {
          auraMat.color.setHex(0xf472b6);
          auraMat.opacity = 0.52;
          auraRing.scale.setScalar(1.5 + Math.sin(elapsed * 5) * 0.08);
        } else if (stillnessTimer > 0) {
          auraMat.color.setHex(0x5eead4);
          auraMat.opacity = 0.5;
          auraRing.scale.setScalar(1.3 + Math.sin(elapsed * 3) * 0.05);
        } else {
          auraMat.opacity = 0;
        }

        if (roleRef.current === 'hide') {
          // Win check: survived timer!
          if (timeRemaining <= 0) {
            const isFinale = levelIdxRef.current === HIDE_SEEK_LEVELS.length - 1;
            const bonus = 220 + currentLvl.level * 35 + (isFinale ? 350 : 0);
            scoreRef.current += bonus;
            setScore(scoreRef.current);
            if (scoreRef.current > localBestRef.current) {
              localBestRef.current = scoreRef.current;
              setLocalBest(scoreRef.current);
            }
            playVictoryCelebration();
            spawnBurst(playerX, 1.0, playerZ, 40, [0xfcd34d, 0x2dd4bf, 0xf472b6, 0xfffbeb]);
            flashCallout(`Unseen! +${bonus}`, 'gold');
            onRecordRef.current(bonus, scoreRef.current, currentLvl.level);
            const nextP: Phase = isFinale ? 'ALL_CLEAR' : 'LEVEL_WIN';
            phaseRef.current = nextP;
            setPhase(nextP);
          } else {
            // Update seeker patrol AI & line-of-sight vision cones
            let spottedThisFrame = false;

            seekers.forEach((sk) => {
              let targetX: number;
              let targetZ: number;
              let speed = currentLvl.seekerSpeed;

              if (sk.lurePos && sk.lurePos.timer > 0) {
                sk.lurePos.timer -= dt;
                targetX = sk.lurePos.x;
                targetZ = sk.lurePos.z;
                speed *= 1.15;
                if (sk.lurePos.timer <= 0) sk.lurePos = null;
              } else {
                const wp = currentLvl.waypoints[sk.wpIdx];
                targetX = wp[0];
                targetZ = wp[1];
              }

              const dx = targetX - sk.x;
              const dz = targetZ - sk.z;
              const dist = Math.hypot(dx, dz);

              if (sk.pauseTimer > 0 && !sk.lurePos) {
                sk.pauseTimer -= dt;
                sk.scanPhase += dt * 1.9;
                sk.yaw += Math.sin(sk.scanPhase) * dt * 1.15;
              } else if (dist < 0.35) {
                if (sk.lurePos) {
                  sk.lurePos.timer = Math.max(0, sk.lurePos.timer - dt * 0.5);
                } else {
                  sk.wpIdx = (sk.wpIdx + sk.dirSign + currentLvl.waypoints.length) % currentLvl.waypoints.length;
                  sk.pauseTimer = 0.65 + Math.random() * 0.45;
                }
              } else {
                const moveStep = Math.min(dist, speed * dt);
                sk.x += (dx / dist) * moveStep;
                sk.z += (dz / dist) * moveStep;
                const wantYaw = Math.atan2(dx, dz);
                sk.yaw += normalizeAngle(wantYaw - sk.yaw) * (1 - Math.exp(-5.5 * dt));
              }

              const skMoving = !(sk.pauseTimer > 0 && !sk.lurePos) && dist >= 0.35;
              sk.group.position.set(sk.x, 0, sk.z);
              sk.group.rotation.y = sk.yaw;
              const sRig = sk.group.userData.rig as ArticulatedCharacterRig | undefined;
              if (sRig) {
                animateArticulatedCharacter(sRig, dt, skMoving ? 0.56 : 0, elapsed, 0, false);
              }

              // Cone detection check
              const px = playerX - sk.x;
              const pz = playerZ - sk.z;
              const pDist = Math.hypot(px, pz);

              let effRange = currentLvl.seekerRange;
              if (nowInBush) effRange *= softStepTimer > 0 ? 0.4 : 0.68;

              let inCone = false;
              if (pDist < effRange && !sk.lurePos) {
                const angToPlayer = Math.atan2(px, pz);
                const diff = Math.abs(normalizeAngle(angToPlayer - sk.yaw));
                if (diff <= currentLvl.seekerHalfAngle) {
                  // Occlude vision behind solid cover (pillars, clay pots, wooden crates)
                  let blocked = false;
                  for (const sp of currentLvl.hideSpots) {
                    if (sp.walkable) continue;
                    if (segmentCircleHit(sk.x, sk.z, playerX, playerZ, sp.x, sp.z, sp.radius * 0.85)) {
                      blocked = true;
                      break;
                    }
                  }
                  if (!blocked) inCone = true;
                }
              }

              if (inCone && stillnessTimer <= 0) {
                spottedThisFrame = true;
                sk.coneMat.color.setHex(0xef4444);
                sk.coneMat.opacity = 0.42;
                sk.lanternLight.color.setHex(0xf87171);
              } else if (sk.lurePos) {
                sk.coneMat.color.setHex(0x2dd4bf);
                sk.coneMat.opacity = 0.25;
                sk.lanternLight.color.setHex(0x5eead4);
              } else {
                sk.coneMat.color.setHex(0xf59e0b);
                sk.coneMat.opacity = 0.22;
                sk.lanternLight.color.setHex(0xffb74d);
              }
            });

            if (spottedThisFrame) {
              if (!alertedPinged) {
                alertedPinged = true;
                playAlertPing();
              }
              suspicion = Math.min(1, suspicion + dt * 1.15);
            } else {
              suspicion = Math.max(0, suspicion - dt * 0.85);
              if (suspicion < 0.15) alertedPinged = false;
            }

            warnRing.position.set(playerX, 0.1, playerZ);
            if (suspicion > 0.04) {
              warnRingMat.opacity = Math.min(0.95, suspicion * 1.2);
              warnRingMat.color.setHex(suspicion > 0.6 ? 0xef4444 : 0xf97316);
              warnRing.scale.setScalar(1.0 + (1 - suspicion) * 1.25);
            } else {
              warnRingMat.opacity = 0;
            }

            if (suspicion >= 1) {
              if (shieldActive) {
                shieldActive = false;
                setShieldReady(false);
                suspicion = 0;
                alertedPinged = false;
                shakeMag = 0.35;
                playShieldBreak();
                spawnBurst(playerX, 1.0, playerZ, 28, [0xfcd34d, 0xfffbeb, 0x38bdf8]);
                flashCallout('Shield Saved You!', 'gold');
                // Push seeker briefly away on shatter
                seekers.forEach((sk) => {
                  sk.pauseTimer = 1.6;
                  sk.yaw += Math.PI * 0.75;
                });
              } else {
                shakeMag = 0.55;
                setFailReason('found');
                setFoundFlashKey((k) => k + 1);
                playCaughtSound();
                if (scoreRef.current > localBestRef.current) {
                  localBestRef.current = scoreRef.current;
                  setLocalBest(scoreRef.current);
                }
                onRecordRef.current(0, scoreRef.current, 0);
                phaseRef.current = 'GAME_OVER';
                setPhase('GAME_OVER');
              }
            }
          }
        } else {
          // Seek mode: auto-tag hidden friends when player steps close
          if (timeRemaining <= 0) {
            setFailReason('timeout');
            playCaughtSound();
            if (scoreRef.current > localBestRef.current) {
              localBestRef.current = scoreRef.current;
              setLocalBest(scoreRef.current);
            }
            onRecordRef.current(0, scoreRef.current, 0);
            phaseRef.current = 'GAME_OVER';
            setPhase('GAME_OVER');
          } else {
            friends.forEach((fr) => {
              if (fr.found) {
                if (fr.hopAge >= 0 && fr.hopAge < 0.85) {
                  fr.hopAge += dt;
                  const t = fr.hopAge / 0.85;
                  fr.group.position.y = Math.sin(t * Math.PI * 2) * 0.25 * (1 - t);
                } else {
                  fr.group.position.y = 0;
                }
                const fRig = fr.group.userData.rig as ArticulatedCharacterRig | undefined;
                if (fRig) {
                  animateArticulatedCharacter(fRig, dt, fr.hopAge < 0.85 ? 0.45 : 0, elapsed + fr.phase, 0, false);
                }
                return;
              }
              const sp = currentLvl.hideSpots[fr.spotIdx];
              const spotMesh = spotMeshes[fr.spotIdx];
              if (spotMesh) {
                // Subtle rustle wobble clue!
                const rustle = Math.sin(elapsed * 2.8 + fr.phase) > 0.72 || fr.revealBoost > 0;
                spotMesh.rotation.z = rustle ? Math.sin(elapsed * 18 + fr.phase) * 0.065 : 0;
              }
              if (fr.revealBoost > 0) fr.revealBoost = Math.max(0, fr.revealBoost - dt);
              const giggleAlpha =
                fr.revealBoost > 0
                  ? 0.92
                  : Math.max(0, Math.sin(elapsed * 1.45 + fr.phase) * 0.92 - 0.35);
              (fr.giggleSprite.material as THREE.SpriteMaterial).opacity = giggleAlpha;
              fr.giggleSprite.position.y = 1.5 + Math.sin(elapsed * 3.5 + fr.phase) * 0.14;

              if (Math.hypot(playerX - sp.x, playerZ - sp.z) < sp.radius + 0.95) {
                tagFriend(fr);
              }
            });
          }
        }
      } else {
        // Gentle articulated breathing idle during preview/result screen
        if (playerMesh) {
          playerMesh.position.set(playerX, 0, playerZ);
          playerMesh.rotation.y = Math.PI + Math.sin(elapsed * 0.55) * 0.18;
          const pRig = playerMesh.userData.rig as ArticulatedCharacterRig | undefined;
          if (pRig) {
            animateArticulatedCharacter(pRig, dt, 0, elapsed, 0, false);
          }
        }
      }

      // Particles update
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          fxGroup.remove(pt.mesh);
          (pt.mesh.material as THREE.Material).dispose();
          particles.splice(i, 1);
          continue;
        }
        pt.vy -= 9.5 * dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.mesh.rotation.x += dt * 4;
        pt.mesh.rotation.y += dt * 4;
        (pt.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - pt.life / pt.maxLife);
      }

      // Ripples update
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.age += dt;
        if (r.age >= r.maxAge) {
          fxGroup.remove(r.mesh);
          r.mat.dispose();
          ripples.splice(i, 1);
          continue;
        }
        const t = r.age / r.maxAge;
        r.mesh.scale.setScalar(THREE.MathUtils.lerp(0.35, r.endScale, t));
        r.mat.opacity = Math.max(0, (1 - t) * 0.85);
      }

      // Smooth damped 3D orbit camera with subtle dynamic follow lean + screen shake
      const leanX = phaseRef.current === 'SETUP' ? Math.sin(elapsed * 0.35) * 0.8 : playerX * 0.18;
      const leanZ = phaseRef.current === 'SETUP' ? 0 : playerZ * 0.16;
      camRig.update(dt, playerX * 0.25, 0.55, playerZ * 0.2, leanX, leanZ);
      if (shakeMag > 0.005) {
        shakeMag *= Math.exp(-10 * dt);
        camera.position.x += (Math.random() - 0.5) * shakeMag;
        camera.position.y += (Math.random() - 0.5) * shakeMag;
      }

      renderer.render(scene, camera);
      frameId = studio.scheduleNext(tick);
    };

    frameId = studio.scheduleNext(tick);

    return () => {
      studio.cancelFrame(frameId);
      if (calloutTimerRef.current !== null) window.clearTimeout(calloutTimerRef.current);
      viewport.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', cancelInput);
      viewport.removeEventListener('touchstart', onTouchStart);
      viewport.removeEventListener('touchmove', onTouchMove);
      viewport.removeEventListener('touchend', onTouchEnd);
      viewport.removeEventListener('touchcancel', cancelInput);
      window.removeEventListener('resize', onResize);
      camRig.dispose();
      clearDynamicGroups();
      particleGeo.dispose();
      rippleGeo.dispose();
      warnRingMat.dispose();
      auraMat.dispose();
      destMat.dispose();
      glowTex.dispose();
      giggleTex.dispose();
      gameApiRef.current = null;
      studio.dispose();
    };
  }, [flashCallout]);

  // Keyboard controls (WASD / Arrow keys, F / Space for ability)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (levelSelectOpenRef.current) return;
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault();
      }
      if (phaseRef.current === 'PLAYING' && (k === 'f' || e.code === 'Space')) {
        gameApiRef.current?.triggerAbility();
      } else if (phaseRef.current !== 'SETUP' && phaseRef.current !== 'PLAYING' && (e.code === 'Space' || e.key === 'Enter')) {
        if (phaseRef.current === 'LEVEL_WIN') launchLevel(levelIdxRef.current + 1, true, false);
        else if (phaseRef.current === 'GAME_OVER') launchLevel(levelIdxRef.current, true, false);
        else if (phaseRef.current === 'ALL_CLEAR') launchLevel(0, false, true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    const onBlur = () => {
      keysRef.current = {};
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [launchLevel]);

  const currentLevel = HIDE_SEEK_LEVELS[levelIdx];
  const activeChar = CHARACTERS.find((c) => c.id === selectedChar) ?? CHARACTERS[0];
  const maxDuration = role === 'hide' ? currentLevel.hideDuration : currentLevel.seekDuration;
  const progress =
    role === 'hide'
      ? Math.max(0, Math.min(1, 1 - timeLeft / maxDuration))
      : totalFriends > 0
      ? foundCount / totalFriends
      : 0;

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#0a1426] flex flex-col">
      {/* Slim shared non-overlapping top HUD */}
      <div className="relative z-20 shrink-0">
        <GameHeader
          compact
          title="Vrindavan Hide & Seek 3D"
          hint={`${currentLevel.title} · ${role === 'hide' ? 'Evade lantern cones' : 'Spot hidden friends'} · F ability`}
          statLabel={role === 'hide' ? 'Survive' : 'Found'}
          statValue={role === 'hide' ? `${timeLeft.toFixed(1)}s` : `${foundCount}/${totalFriends}`}
          secondaryLabel="Level"
          secondaryValue={`${currentLevel.level} / ${HIDE_SEEK_LEVELS.length}`}
          playerName={playerName}
          muted={muted}
          onToggleMute={onToggleMute}
          onSwitchPlayer={onSwitchPlayer}
          onOpenLeaderboard={onOpenLeaderboard}
          onOpenLevels={() => setLevelSelectOpen(true)}
          onBack={onBack}
          progress={phase === 'PLAYING' ? progress : phase === 'LEVEL_WIN' || phase === 'ALL_CLEAR' ? 1 : 0}
        />
      </div>

      {/* Dedicated Unobstructed 3D Arena Viewport with touch-none & select-none */}
      <div ref={viewportRef} className="relative flex-1 min-h-0 touch-none select-none">
        <div ref={mountRef} className="absolute inset-0 z-0" />

        {/* Reset 3D Camera button */}
        <button
          type="button"
          onClick={() => {
            playButtonTap();
            gameApiRef.current?.resetCamera();
          }}
          title="Reset camera (right-drag / Q·E / two-finger twist to orbit)"
          aria-label="Reset camera"
          className="arcade-btn arcade-btn-ghost absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-lg bg-[#120b2c]/82 text-amber-200/90 hover:text-amber-100"
        >
          <Camera className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Subtle virtual thumb-drag joystick ring */}
        {joyVisual.active && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-10 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-teal-300/50 bg-[#0d192b]/35"
            style={{ left: joyVisual.cx, top: joyVisual.cy }}
          >
            <div
              className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-300/75 shadow-[0_0_14px_rgba(252,211,77,0.55)]"
              style={{
                transform: `translate(calc(-50% + ${joyVisual.dx}px), calc(-50% + ${joyVisual.dy}px))`,
              }}
            />
          </div>
        )}

        {/* Brief red flash on Found! */}
        {foundFlashKey > 0 && (
          <div
            key={`found-flash-${foundFlashKey}`}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 bg-red-600/45 animate-caught-flash"
          />
        )}

        {/* Floating Feedback Callout */}
        {callout && (
          <div
            key={`callout-${callout.id}`}
            className={`pointer-events-none absolute left-1/2 top-6 z-20 font-display text-2xl sm:text-3xl font-bold whitespace-nowrap drop-shadow-[0_2px_14px_rgba(0,0,0,0.95)] animate-callout ${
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

        {/* Compact Pre-Start Character & Role Selector */}
        {phase === 'SETUP' && (
          <div className="fixed inset-x-0 bottom-0 top-[56px] z-20 flex items-center justify-center p-3 sm:p-4 pointer-events-none">
            <div className="pointer-events-auto animate-pop-in w-full max-w-[600px] rounded-2xl border border-amber-300/38 bg-[#120b2c]/95 p-4 sm:p-5 shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-cream leading-tight">
                    Level {currentLevel.level}: {currentLevel.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-cream-muted">
                    Choose your character and role before stepping into the moonlit grove
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playButtonTap();
                    setLevelSelectOpen(true);
                  }}
                  className="arcade-btn arcade-btn-ghost rounded-lg px-2.5 py-1.5 text-xs font-medium text-amber-200 whitespace-nowrap shrink-0"
                >
                  Change Level
                </button>
              </div>

              {/* Role Segmented Toggle */}
              <div className="mt-3.5 grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0a061b] border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    playButtonTap();
                    setRole('hide');
                    gameApiRef.current?.loadLevel(levelIdx, selectedChar, 'hide');
                  }}
                  className={`arcade-btn inline-flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold min-h-[42px] transition-all ${
                    role === 'hide'
                      ? 'bg-gradient-to-b from-amber-400/30 to-amber-600/25 border border-amber-300 text-amber-100'
                      : 'text-cream-muted hover:text-cream border border-transparent'
                  }`}
                >
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                  <span>Hide ({currentLevel.hideDuration}s)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playButtonTap();
                    setRole('seek');
                    gameApiRef.current?.loadLevel(levelIdx, selectedChar, 'seek');
                  }}
                  className={`arcade-btn inline-flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold min-h-[42px] transition-all ${
                    role === 'seek'
                      ? 'bg-gradient-to-b from-teal-400/30 to-teal-600/25 border border-teal-300 text-teal-100'
                      : 'text-cream-muted hover:text-cream border border-transparent'
                  }`}
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  <span>Seek ({currentLevel.friendCount} Friends)</span>
                </button>
              </div>

              {/* 6 Character Selection Grid */}
              <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CHARACTERS.map((c) => {
                  const active = c.id === selectedChar;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        playButtonTap();
                        setSelectedChar(c.id);
                        gameApiRef.current?.loadLevel(levelIdx, c.id, role);
                      }}
                      className={`arcade-btn flex flex-col items-start rounded-xl border p-2.5 text-left transition-all min-h-[68px] ${
                        active
                          ? 'border-amber-300 bg-[#25184f] shadow-[0_0_16px_rgba(245,158,11,0.22)]'
                          : 'border-white/10 bg-[#181036]/90 hover:border-amber-300/45'
                      }`}
                    >
                      <div className="flex items-center gap-2 w-full">
                        <span
                          aria-hidden="true"
                          className="h-4 w-4 rounded-full border border-white/40 shrink-0"
                          style={{ background: `linear-gradient(135deg, ${c.swatchHex}, ${c.accentHex})` }}
                        />
                        <span className="text-xs sm:text-sm font-bold text-cream truncate">
                          {c.name}
                        </span>
                      </div>
                      <span className="mt-1 text-[11px] font-medium text-amber-200/90 leading-tight">
                        {c.abilityName}
                      </span>
                      <span className="text-[10px] text-cream-muted/85 leading-tight truncate w-full">
                        {c.outfit}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Ability Summary + Start Button */}
              <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-white/10">
                <p className="text-xs text-cream-muted leading-snug">
                  <strong className="text-teal-200">{activeChar.abilityName}:</strong>{' '}
                  {role === 'hide' ? activeChar.abilityDescHide : activeChar.abilityDescSeek}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playButtonTap();
                    launchLevel(levelIdx, true, false, selectedChar, role);
                  }}
                  className="arcade-btn arcade-btn-gold inline-flex items-center justify-center gap-2 rounded-lg px-6 py-2.5 text-sm font-semibold min-h-[44px] whitespace-nowrap shrink-0"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>Start Level {currentLevel.level}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Compact Bottom Control Dock during active play */}
        {phase !== 'SETUP' && (
          <div className="absolute inset-x-0 bottom-0 z-10 w-full px-3 pb-3 sm:pb-4 flex items-end justify-between gap-3 pointer-events-none">
            <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 rounded-xl border border-amber-300/28 bg-[#120b2c]/92 px-3.5 py-2 shadow-2xl">
              <span className="text-xs text-cream-muted tabular-nums">
                Score: <strong className="text-amber-300">{score}</strong>
              </span>
              {role === 'hide' && (
                <span className="text-xs text-teal-200 tabular-nums">
                  {inCover ? 'In Cover' : `${timeLeft.toFixed(0)}s left`}
                </span>
              )}
              {role === 'seek' && (
                <span className="text-xs text-teal-200 tabular-nums">
                  {timeLeft.toFixed(0)}s left · {foundCount}/{totalFriends}
                </span>
              )}
              {shieldReady && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-200">
                  <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                  Shield
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  playButtonTap();
                  launchLevel(levelIdx, false, false);
                }}
                className="arcade-btn arcade-btn-ghost rounded-md px-2.5 py-1 text-[11px] font-medium text-cream-muted hover:text-cream whitespace-nowrap"
              >
                Hero / Role
              </button>
            </div>

            {/* Large thumb-friendly Ability button */}
            {phase === 'PLAYING' && (
              <button
                type="button"
                disabled={cooldownLeft > 0}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  triggerAbility();
                }}
                onClick={(e) => {
                  if (e.detail === 0) triggerAbility();
                }}
                className={`pointer-events-auto arcade-btn inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-xs sm:text-sm font-semibold min-h-[48px] shadow-2xl whitespace-nowrap transition-all ${
                  cooldownLeft > 0
                    ? 'border-white/15 bg-[#191233]/90 text-cream-muted/70 cursor-not-allowed'
                    : 'arcade-btn-teal border-teal-300/75 text-teal-50'
                }`}
              >
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {cooldownLeft > 0 ? `${cooldownLeft}s` : activeChar.abilityName}
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Win / All Clear / Game Over Modal with consistent top-right X button */}
      {(phase === 'LEVEL_WIN' || phase === 'ALL_CLEAR' || phase === 'GAME_OVER') && !resultDismissed && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0c061d]/78 p-4">
          <div
            className={`relative animate-pop-in w-full max-w-[330px] rounded-2xl border p-6 text-center shadow-2xl ${
              phase === 'GAME_OVER'
                ? 'border-red-400/45 bg-[#2a0f24]'
                : phase === 'ALL_CLEAR'
                ? 'border-orange-300/65 bg-[#28153d]'
                : 'border-amber-300/42 bg-[#1e1244]'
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
                ? failReason === 'found'
                  ? 'Found!'
                  : "Time's Up!"
                : phase === 'ALL_CLEAR'
                ? 'Vrindavan Champion!'
                : role === 'hide'
                ? 'Well Hidden!'
                : 'All Found!'}
            </h2>
            <p className="mt-1.5 text-sm text-cream-muted tabular-nums">
              Level {currentLevel.level} ({currentLevel.title}) · Score{' '}
              <strong className="text-amber-300">{score}</strong>
            </p>
            <p className="mt-1 text-xs text-cream-muted tabular-nums">
              Best: <strong className="text-cream">{Math.max(localBest, score)}</strong> ·{' '}
              {activeChar.name} ({role === 'hide' ? 'Hide' : 'Seek'})
            </p>

            <div className="mt-5 flex flex-col gap-2">
              {phase === 'LEVEL_WIN' && (
                <button
                  type="button"
                  onClick={() => {
                    playButtonTap();
                    launchLevel(levelIdx + 1, true, false);
                  }}
                  className="arcade-btn arcade-btn-gold rounded-lg px-5 py-2.5 text-sm font-semibold min-h-[42px]"
                >
                  Next Level ({currentLevel.level + 1})
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  playButtonTap();
                  launchLevel(phase === 'ALL_CLEAR' ? 0 : levelIdx, true, phase === 'ALL_CLEAR');
                }}
                className={`arcade-btn inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold min-h-[42px] ${
                  phase === 'LEVEL_WIN' ? 'arcade-btn-ghost text-cream' : 'arcade-btn-gold'
                }`}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{phase === 'ALL_CLEAR' ? 'Play Again' : 'Replay Level'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playButtonTap();
                  launchLevel(levelIdx, false, false);
                }}
                className="arcade-btn arcade-btn-ghost rounded-lg px-5 py-2 text-xs font-medium text-teal-200 min-h-[38px]"
              >
                Change Character / Role
              </button>
              <button
                type="button"
                onClick={() => {
                  playButtonTap();
                  onOpenLeaderboard();
                }}
                className="arcade-btn arcade-btn-ghost inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2 text-xs font-semibold text-amber-200 min-h-[38px]"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span>View Leaderboard</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 10-Level Select Modal (includes consistent top-right X close button) */}
      {levelSelectOpen && (
        <LevelSelectModal
          gameTitle="Vrindavan Hide & Seek 3D"
          entries={HIDE_SEEK_LEVELS.map((l) => ({
            level: l.level,
            title: l.title,
            meta: `${l.seekerCount} Skr · ${l.friendCount} Frnd`,
          }))}
          currentLevelIdx={levelIdx}
          levelsCleared={levelsCleared}
          onSelect={(idx) => launchLevel(idx, false, false)}
          onClose={() => setLevelSelectOpen(false)}
        />
      )}
    </div>
  );
}
