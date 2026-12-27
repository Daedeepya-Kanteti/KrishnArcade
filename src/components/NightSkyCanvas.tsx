// Softly animated 3D night sky backdrop used behind the Player Name entry modal.
// Features ACESFilmicToneMapping, FogExp2 horizon fade, twinkling stars, floating
// fireflies, drifting warm lanterns, and subtle glowing halos.

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  createCourtyardRenderer,
  createFloatingFireflies,
  createGlowSpriteTexture,
  createLanternPillar,
  createTwinklingStars,
} from '../three/sceneUtils';

interface LanternFloat {
  sprite: THREE.Sprite;
  core: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  speed: number;
  phase: number;
}

export function NightSkyCanvas() {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let studio: ReturnType<typeof createCourtyardRenderer> | null = null;
    let glowTex: THREE.CanvasTexture | null = null;
    let frameId = 0;
    let onResize: (() => void) | null = null;

    try {
      const SKY_FOG = 0x07091e;
      studio = createCourtyardRenderer(container, SKY_FOG, 0.042);
      const { renderer, scene, isSoftwareGl } = studio;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      scene.environmentIntensity = 0.28;

      const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 100);
      camera.position.set(0, 2.8, 12.5);
      camera.lookAt(0, 2.2, 0);

      onResize = () => {
        studio?.resize(container.clientWidth, container.clientHeight, camera);
      };
      onResize();
      window.addEventListener('resize', onResize);

      // Moody midnight-indigo lighting
      const hemi = new THREE.HemisphereLight(0x4b63c8, 0x241432, 0.34);
      scene.add(hemi);
      const moon = new THREE.DirectionalLight(0x9fb8ff, 0.65);
      moon.position.set(-8, 12, 6);
      scene.add(moon);
      const warmCenter = new THREE.PointLight(0xffb74d, 4.5, 24, 1.5);
      warmCenter.position.set(0, 3.2, 1);
      scene.add(warmCenter);

      const stars = createTwinklingStars(scene, 240, 14, 42);
      const fireflies = createFloatingFireflies(scene, 42, 11, 0.2, 7.2, 8);
      glowTex = createGlowSpriteTexture();

      // Subtle dark reflective courtyard terrace fading into deep fog
      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(28, 36),
        new THREE.MeshStandardMaterial({
          color: 0x0d102a,
          roughness: 0.28,
          metalness: 0.45,
        })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.4;
      scene.add(floor);

      // Distant glowing temple arch silhouette flanked by 2 warm lanterns
      const pillarLeft = createLanternPillar(2.8, true);
      pillarLeft.position.set(-4.8, -0.4, -3.5);
      const pillarRight = createLanternPillar(2.8, true);
      pillarRight.position.set(4.8, -0.4, -3.5);
      scene.add(pillarLeft, pillarRight);

      const haloPositions = [
        [-4.8, 2.25, -3.5],
        [4.8, 2.25, -3.5],
      ];
      haloPositions.forEach(([x, y, z]) => {
        const h = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: glowTex!,
            color: 0xffc66b,
            transparent: true,
            opacity: 0.72,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        h.position.set(x, y, z);
        h.scale.set(2.8, 2.8, 1);
        scene.add(h);
      });

      // Floating festival sky lanterns gently drifting upward
      const lanternGeo = new THREE.OctahedronGeometry(0.16, 0);
      const lanternFloats: LanternFloat[] = [];
      for (let i = 0; i < 12; i++) {
        const baseX = (Math.random() - 0.5) * 16;
        const baseY = 0.6 + Math.random() * 5.8;
        const baseZ = -1.5 - Math.random() * 11;
        const core = new THREE.Mesh(
          lanternGeo,
          new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xfef3c7 : 0xfbbf24 })
        );
        core.scale.set(0.85, 1.25, 0.85);
        core.position.set(baseX, baseY, baseZ);
        scene.add(core);

        const sprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: glowTex,
            color: i % 4 === 0 ? 0xfb923c : 0xfcd34d,
            transparent: true,
            opacity: 0.65,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        sprite.position.copy(core.position);
        sprite.scale.set(1.5, 1.5, 1);
        scene.add(sprite);

        lanternFloats.push({
          sprite,
          core,
          baseX,
          baseY,
          baseZ,
          speed: 0.35 + Math.random() * 0.45,
          phase: Math.random() * Math.PI * 2,
        });
      }

      // Soft distant moon halo behind the sky
      const moonCore = new THREE.Mesh(
        new THREE.CircleGeometry(1.15, 32),
        new THREE.MeshBasicMaterial({ color: 0xfff8e1 })
      );
      moonCore.position.set(0, 5.2, -14);
      scene.add(moonCore);
      const moonHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xc7d2fe,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      moonHalo.position.set(0, 5.2, -14.2);
      moonHalo.scale.set(8.5, 8.5, 1);
      scene.add(moonHalo);

      if (!isSoftwareGl) renderer.compile(scene, camera);

      const clock = new THREE.Clock();

      const tick = () => {
        if (!studio) return;
        const dt = Math.min(0.05, clock.getDelta());
        const elapsed = clock.getElapsedTime();

        stars.update(elapsed);
        fireflies.update(elapsed, dt);

        camera.position.x = Math.sin(elapsed * 0.14) * 1.1;
        camera.position.y = 2.8 + Math.sin(elapsed * 0.18) * 0.25;
        camera.lookAt(0, 2.2, 0);

        warmCenter.intensity = 4.2 + Math.sin(elapsed * 2.1) * 0.5;

        lanternFloats.forEach((l) => {
          const y = l.baseY + Math.sin(elapsed * l.speed + l.phase) * 0.55;
          const x = l.baseX + Math.cos(elapsed * l.speed * 0.6 + l.phase) * 0.35;
          l.core.position.set(x, y, l.baseZ);
          l.sprite.position.set(x, y, l.baseZ);
          const pulse = 1.38 + Math.sin(elapsed * 2.5 + l.phase) * 0.2;
          l.sprite.scale.set(pulse, pulse, 1);
        });

        renderer.render(scene, camera);
        frameId = studio.scheduleNext(tick);
      };

      frameId = studio.scheduleNext(tick);
    } catch {
      // Fallback gracefully to the CSS midnight gradient if WebGL is unavailable
      if (studio) {
        try {
          studio.dispose();
        } catch {
          // ignore
        }
        studio = null;
      }
      if (glowTex) {
        glowTex.dispose();
        glowTex = null;
      }
    }

    return () => {
      if (studio) studio.cancelFrame(frameId);
      if (onResize) window.removeEventListener('resize', onResize);
      if (glowTex) glowTex.dispose();
      if (studio) {
        try {
          studio.dispose();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="courtyard-bg fixed inset-0 z-0"
      aria-hidden="true"
    />
  );
}
