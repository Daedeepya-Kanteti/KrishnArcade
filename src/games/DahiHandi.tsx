// Game 3: Dahi Handi 3D — Stylized Low-Poly Vertical Pyramid Timing Stacker.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GameHeader } from '../components/GameHeader';
import {
  createCourtyardRenderer,
  createFloatingFireflies,
  createLanternPillar,
  createTwinklingStars,
  setupCourtyardLights,
} from '../three/sceneUtils';
import { createHandiPotModel, createKrishnaModel } from '../three/models';
import {
  playButtonTap,
  playCaughtSound,
  playHandiSmash,
  playStackPlace,
} from '../utils/sound';

type Phase = 'IDLE' | 'PLAYING' | 'WON' | 'GAME_OVER';

const TARGET_TIERS = 7;
const BASE_WIDTH = 4.6;
const TIER_H = 0.56;
const TIER_D = 1.15;
const PERFECT_RATIO = 0.1; // Generous ±10% of current tier width snap window!
const TIER_SPEEDS = [0, 2.35, 2.8, 3.3, 3.9, 4.55, 5.2, 5.9] as const;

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
  muted: boolean;
  onToggleMute: () => void;
  onBack: () => void;
  onRecordResult: (deltaScore: number, tiersReached: number, runScore: number) => void;
}

export function DahiHandi({
  bestScore,
  muted,
  onToggleMute,
  onBack,
  onRecordResult,
}: DahiHandiProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [phase, setPhase] = useState<Phase>('IDLE');
  const [tierCount, setTierCount] = useState(0);
  const [score, setScore] = useState(0);
  const [localBest, setLocalBest] = useState(bestScore);
  const [callout, setCallout] = useState<string | null>(null);

  const phaseRef = useRef<Phase>('IDLE');
  const localBestRef = useRef(bestScore);
  const scoreRef = useRef(0);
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

  const flashCallout = useCallback((msg: string) => {
    setCallout(msg);
    if (calloutTimerRef.current !== null) window.clearTimeout(calloutTimerRef.current);
    calloutTimerRef.current = window.setTimeout(() => setCallout(null), 950);
  }, []);

  const gameApiRef = useRef<{
    start: () => void;
    lock: () => void;
  } | null>(null);

  const handleStart = useCallback(() => {
    playButtonTap();
    setScore(0);
    setTierCount(0);
    setCallout(null);
    scoreRef.current = 0;
    phaseRef.current = 'PLAYING';
    setPhase('PLAYING');
    gameApiRef.current?.start();
  }, []);

  const handleLock = useCallback(() => {
    if (phaseRef.current === 'PLAYING') {
      gameApiRef.current?.lock();
    }
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createCourtyardRenderer(container, 0x1a1036, 0.025);
    const { renderer, scene, isSoftwareGl } = studio;

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    const baseCamPos = new THREE.Vector3(0, 4.4, 11.4);
    const lookAt = new THREE.Vector3(0, 2.7, 0);

    const updateFit = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      studio.resize(w, h, camera);
      const aspect = w / h;
      const pull = aspect < 1.1 ? 1.1 / Math.max(0.55, aspect) : 1.0;
      baseCamPos.set(0, 4.35, 11.4 * pull);
      camera.position.copy(baseCamPos);
      camera.lookAt(lookAt);
    };
    updateFit();

    setupCourtyardLights(scene, isSoftwareGl, 9);
    const stars = createTwinklingStars(scene, 140, 16, 36);
    const fireflies = createFloatingFireflies(scene, 26, 7.5, 0.6, 6.2, 6);

    // Courtyard ground plaza
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 54),
      new THREE.MeshStandardMaterial({
        color: 0x26153f,
        roughness: 0.9,
        metalness: 0.05,
        flatShading: true,
      })
    );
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

    // Flanking glowing lantern pillars
    [-5.2, 5.2].forEach((lx) => {
      const p = createLanternPillar(3.6, true);
      p.position.set(lx, 0, -2.1);
      scene.add(p);
    });

    // Hanging 3D clay Handi pot at top (above Tier 7)
    const handi = createHandiPotModel();
    const handiRestY = TARGET_TIERS * TIER_H + 2.15;
    handi.root.position.set(0, handiRestY, 0);
    scene.add(handi.root);

    // Dynamic stack containers
    const stackGroup = new THREE.Group();
    scene.add(stackGroup);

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
      while (stackGroup.children.length > 0) {
        const c = stackGroup.children.pop()!;
        stackGroup.remove(c);
      }
      stacked.length = 0;
      if (activeGroup) {
        scene.remove(activeGroup);
        activeGroup = null;
      }
      if (krishnaVictoryObj) {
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

    const start = () => {
      clearDynamic();
      activeW = BASE_WIDTH;
      addBaseTier();
      spawnActiveMover();
    };

    const lock = () => {
      if (phaseRef.current !== 'PLAYING' || !activeGroup) return;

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
        onRecordRef.current(0, reached, scoreRef.current);
        phaseRef.current = 'GAME_OVER';
        setPhase('GAME_OVER');
        return;
      }

      const diff = activeX - prev.x;
      const isPerfect = Math.abs(diff) <= prev.width * PERFECT_RATIO;
      const placedX = isPerfect ? prev.x : (overlapLeft + overlapRight) / 2;
      const placedW = isPerfect ? prev.width : overlapW;

      // Spawn falling trimmed overhang chunk if misaligned beyond generous PERFECT window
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

      const earned = 50 + nextLevel * 15 + (isPerfect ? 50 : 0);
      scoreRef.current += earned;
      setScore(scoreRef.current);
      setTierCount(nextLevel);

      if (isPerfect) {
        glowRing.position.set(placedX, tierY + 0.04, 0);
        glowRing.scale.setScalar(0.8);
        glowRingLife = 0.55;
        spawnBurst(placedX, tierY + TIER_H, 0, 22, false);
      }

      if (nextLevel >= TARGET_TIERS) {
        // Smash the hanging 3D clay Handi pot!
        const bonus = 300;
        scoreRef.current += bonus;
        setScore(scoreRef.current);
        if (scoreRef.current > localBestRef.current) {
          localBestRef.current = scoreRef.current;
          setLocalBest(scoreRef.current);
        }
        potSmashed = true;
        smashTimer = 0;
        handi.rope.visible = false;
        shakeMag = 0.5;
        spawnBurst(0, handiRestY - 0.3, 0, 92, true);
        playHandiSmash();
        flashCallout('Handi Smashed! +300');

        // Victory Krishna standing atop the peak!
        krishnaVictoryObj = createKrishnaModel();
        krishnaVictoryObj.scale.setScalar(0.9);
        krishnaVictoryObj.position.set(placedX, tierY + TIER_H * 0.72, 0);
        scene.add(krishnaVictoryObj);

        onRecordRef.current(earned + bonus, TARGET_TIERS, scoreRef.current);
        phaseRef.current = 'WON';
        setPhase('WON');
        return;
      }

      shakeMag = isPerfect ? 0.16 : 0.11;
      playStackPlace(nextLevel, isPerfect);
      flashCallout(isPerfect ? 'PERFECT! +50' : `Tier ${nextLevel}`);
      onRecordRef.current(earned, nextLevel, scoreRef.current);
      spawnActiveMover();
    };

    gameApiRef.current = { start, lock };

    const onPointerDown = (e: PointerEvent) => {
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

      // Gentle swing of hanging Handi pot before smash
      if (!potSmashed) {
        handi.root.rotation.z = Math.sin(elapsed * 1.9) * 0.085;
      } else {
        smashTimer += dt;
        handi.upperHalf.position.x -= dt * 2.2;
        handi.upperHalf.position.y += (1.8 - smashTimer * 5.2) * dt;
        handi.upperHalf.rotation.z += dt * 3.4;

        handi.lowerHalf.position.x += dt * 2.1;
        handi.lowerHalf.position.y += (1.2 - smashTimer * 5.6) * dt;
        handi.lowerHalf.rotation.z -= dt * 3.8;
      }

      // Slide active Govinda tier smoothly left & right
      if (phaseRef.current === 'PLAYING' && activeGroup) {
        const speed = TIER_SPEEDS[Math.min(stacked.length, TIER_SPEEDS.length - 1)] ?? 5.5;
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
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        if (phaseRef.current === 'PLAYING') handleLock();
        else handleStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleLock, handleStart]);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#1a1036] flex flex-col">
      <div ref={mountRef} className="absolute inset-0 z-0" />

      <div className="relative z-10 pointer-events-none">
        <div className="pointer-events-auto">
          <GameHeader
            title="Dahi Handi 3D"
            hint="Tap or press Space to lock each Govinda tier. Reach 7 tiers to smash the Handi!"
            statLabel="Score"
            statValue={score}
            secondaryLabel="Tier"
            secondaryValue={`${tierCount}/${TARGET_TIERS}`}
            muted={muted}
            onToggleMute={onToggleMute}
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
        <div className="pointer-events-auto flex items-center gap-4 rounded-xl border border-amber-300/30 bg-[#1a103b]/92 px-4 py-2.5 shadow-2xl">
          <span className="text-xs text-cream-muted tabular-nums">
            Best: <strong className="text-cream">{localBest}</strong> pts
          </span>
          {phase === 'IDLE' && (
            <button
              type="button"
              onClick={handleStart}
              className="arcade-btn arcade-btn-gold rounded-lg px-6 py-2 text-sm font-semibold min-h-[42px]"
            >
              Start Stacking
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
        </div>
      </div>

      {/* Win / Game Over Modal */}
      {(phase === 'WON' || phase === 'GAME_OVER') && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0c061d]/70 p-4">
          <div className="animate-pop-in w-full max-w-[290px] rounded-2xl border border-amber-300/40 bg-[#1e1244] p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-cream">
              {phase === 'WON' ? 'Handi Smashed!' : 'Pyramid Toppled'}
            </h2>
            <p className="mt-1.5 text-sm text-cream-muted tabular-nums">
              {phase === 'WON'
                ? `7/7 tiers reached · ${score} pts`
                : `Reached tier ${tierCount}/${TARGET_TIERS} · ${score} pts`}
            </p>
            <p className="mt-1 text-xs text-amber-200 tabular-nums">Best: {localBest} pts</p>
            <button
              type="button"
              onClick={handleStart}
              className="arcade-btn arcade-btn-gold mt-5 w-full rounded-lg px-4 py-2.5 text-sm font-semibold min-h-[44px]"
            >
              Play Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
