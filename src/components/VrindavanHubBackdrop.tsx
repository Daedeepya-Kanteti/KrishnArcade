import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  createCourtyardRenderer,
  createFloatingFireflies,
  createGlowSpriteTexture,
  createLanternPillar,
  createStoneTileTextures,
  createTwinklingStars,
} from '../three/sceneUtils';
import { createBalKrishnaRig } from '../three/humanCharacter';
import type { CosmeticId } from '../utils/cosmetics';
import type { QualityMode } from '../utils/storage';

interface VrindavanHubBackdropProps {
  quality: QualityMode;
  cosmetic: CosmeticId;
}

/**
 * Live nocturnal Vrindavan 3D courtyard backdrop for the Hub.
 * - Pointer-events disabled so every Hub button and card stays effortlessly clickable.
 * - Mounts only while on the Hub; unmounts & disposes GPU resources when any mini-game starts.
 * - Falls back to a crisp lightweight gradient on Low quality mode.
 */
export function VrindavanHubBackdrop({ quality, cosmetic }: VrindavanHubBackdropProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (quality === 'low') return;
    const container = mountRef.current;
    if (!container) return;

    const studio = createCourtyardRenderer(container, 0x0b0720, 0.036);
    const { renderer, scene, isSoftwareGl } = studio;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.pointerEvents = 'none';

    const w0 = Math.max(1, container.clientWidth);
    const h0 = Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(42, w0 / h0, 0.1, 100);
    camera.position.set(0, 2.9, 8.6);
    camera.lookAt(0, 1.0, 0);

    // Optional subtle bloom strictly on High quality & real GPU
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.setSize(w0, h0);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(w0, h0), 0.30, 0.45, 0.82);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    // --- LIGHTING (calm midnight-indigo + warm diya glow) ---
    const hemi = new THREE.HemisphereLight(0x7c97ff, 0x3b1f1a, 0.56);
    scene.add(hemi);

    const moonLight = new THREE.DirectionalLight(0xa5c4ff, 1.18);
    moonLight.position.set(-6, 11, -8);
    scene.add(moonLight);

    const warmKey = new THREE.DirectionalLight(0xffcb80, 1.15);
    warmKey.position.set(5, 7, 6);
    if (!isSoftwareGl) {
      warmKey.castShadow = true;
      warmKey.shadow.mapSize.width = 1024;
      warmKey.shadow.mapSize.height = 1024;
      warmKey.shadow.camera.near = 1;
      warmKey.shadow.camera.far = 28;
      warmKey.shadow.camera.left = -8;
      warmKey.shadow.camera.right = 8;
      warmKey.shadow.camera.top = 8;
      warmKey.shadow.camera.bottom = -8;
      warmKey.shadow.bias = -0.0005;
    }
    scene.add(warmKey);

    const diyaGlowLight = new THREE.PointLight(0xffb454, 2.4, 15, 1.5);
    diyaGlowLight.position.set(0, 1.35, 1.8);
    scene.add(diyaGlowLight);

    // Subtle peacock-teal rim behind Krishna
    const tealRim = new THREE.PointLight(0x2dd4bf, 1.6, 10, 1.6);
    tealRim.position.set(0, 2.2, -2.2);
    scene.add(tealRim);

    // --- MOON DISC ---
    const moonDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.9, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfef3c7,
        fog: false,
      })
    );
    moonDisc.position.set(-7.5, 9.2, -26);
    scene.add(moonDisc);

    const glowTex = createGlowSpriteTexture();
    const moonHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xdbeafe,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    moonHalo.position.set(-7.5, 9.2, -26.2);
    moonHalo.scale.set(11, 11, 1);
    scene.add(moonHalo);

    // --- SANDSTONE COURTYARD GHAT ---
    const { bumpMap, roughnessMap } = createStoneTileTextures();
    bumpMap.repeat.set(3, 3);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(3, 3);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x3b2c4e,
      roughness: 0.78,
      metalness: 0.08,
      bumpMap,
      bumpScale: 0.03,
      roughnessMap,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x6b4752,
      roughness: 0.72,
      metalness: 0.14,
      flatShading: true,
    });
    const lotusMat = new THREE.MeshStandardMaterial({
      color: 0x9b5374,
      emissive: 0x3f1228,
      emissiveIntensity: 0.25,
      roughness: 0.56,
      metalness: 0.1,
      flatShading: true,
    });

    // Main circular stone terrace (top at y = 0)
    const terrace = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.75, 0.55, 24),
      stoneMat
    );
    terrace.position.y = -0.275;
    terrace.receiveShadow = true;
    scene.add(terrace);

    const rimRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.42, 0.09, 8, 36),
      trimMat
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = -0.02;
    scene.add(rimRing);

    // Subtle brass inlay ring on floor
    const goldInlay = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 1.84, 32),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.35,
        metalness: 0.85,
        roughness: 0.28,
        side: THREE.DoubleSide,
      })
    );
    goldInlay.rotation.x = -Math.PI / 2;
    goldInlay.position.y = 0.008;
    scene.add(goldInlay);

    // Center lotus pedestal for Bal Krishna
    const pedBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 1.08, 0.16, 16),
      trimMat
    );
    pedBase.position.y = 0.08;
    pedBase.receiveShadow = true;
    pedBase.castShadow = true;
    scene.add(pedBase);

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 4), lotusMat);
      petal.position.set(Math.cos(a) * 0.88, 0.12, Math.sin(a) * 0.88);
      petal.rotation.z = -Math.cos(a) * 1.1;
      petal.rotation.x = Math.sin(a) * 1.1;
      scene.add(petal);
    }

    // --- BAL KRISHNA WITH ACTIVE WARDROBE COSMETIC ---
    const krishnaRig = createBalKrishnaRig({
      scale: 1.08,
      faceNegZ: false,
      cosmetic,
    });
    krishnaRig.root.position.set(0, 0.16, 0);
    scene.add(krishnaRig.root);

    // --- RIPPLING YAMUNA WATER AROUND TERRACE ---
    const waterGeo = new THREE.PlaneGeometry(52, 52, 28, 28);
    waterGeo.rotateX(-Math.PI / 2);
    const waterPos = waterGeo.attributes.position as THREE.BufferAttribute;
    const baseWaterY = new Float32Array(waterPos.count);
    for (let i = 0; i < waterPos.count; i++) {
      baseWaterY[i] = waterPos.getY(i);
    }
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0b2242,
      emissive: 0x07142b,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.65,
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.y = -0.34;
    water.receiveShadow = true;
    scene.add(water);

    // --- RING OF GLOWING EARTHEN DIYAS ---
    const diyaSaucerMat = new THREE.MeshStandardMaterial({
      color: 0xb4532a,
      roughness: 0.72,
      metalness: 0.08,
      flatShading: true,
    });
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0xffd56a,
    });
    const diyaFlames: Array<{ flame: THREE.Mesh; halo: THREE.Sprite; phase: number }> = [];
    const diyaCount = 12;
    for (let i = 0; i < diyaCount; i++) {
      const angle = (i / diyaCount) * Math.PI * 2 + 0.15;
      const r = 4.02;
      const dx = Math.cos(angle) * r;
      const dz = Math.sin(angle) * r;

      const saucer = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.11, 0.06, 8),
        diyaSaucerMat
      );
      saucer.position.set(dx, 0.03, dz);
      scene.add(saucer);

      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 6), flameMat);
      flame.position.set(dx, 0.14, dz);
      scene.add(flame);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xffaa33,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.position.set(dx, 0.18, dz);
      halo.scale.set(0.95, 0.95, 1);
      scene.add(halo);

      diyaFlames.push({ flame, halo, phase: i * 1.13 });
    }

    // Floating river diyas on the Yamuna water
    const floatDiyas: Array<{ group: THREE.Group; angle: number; radius: number; speed: number; phase: number }> = [];
    for (let i = 0; i < 8; i++) {
      const g = new THREE.Group();
      const boat = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.05, 6), diyaSaucerMat);
      g.add(boat);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.13, 5), flameMat);
      fl.position.y = 0.09;
      g.add(fl);
      const hl = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xffb347,
          transparent: true,
          opacity: 0.56,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      hl.position.y = 0.13;
      hl.scale.set(0.7, 0.7, 1);
      g.add(hl);
      const angle = (i / 8) * Math.PI * 2;
      const radius = 6.2 + (i % 3) * 1.7;
      scene.add(g);
      floatDiyas.push({ group: g, angle, radius, speed: 0.04 + (i % 3) * 0.015, phase: i * 1.7 });
    }

    // Two courtyard lantern pillars in the back framing Krishna
    const leftLantern = createLanternPillar(2.8, false);
    leftLantern.position.set(-3.15, 0, -2.55);
    scene.add(leftLantern);
    const rightLantern = createLanternPillar(2.8, false);
    rightLantern.position.set(3.15, 0, -2.55);
    scene.add(rightLantern);

    // Subtle distant ghat archway silhouettes
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x20153a,
      roughness: 0.85,
      metalness: 0.1,
    });
    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      const px = i * 4.4;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 4.6, 8), pillarMat);
      col.position.set(px, 1.9, -11.5 - Math.abs(i) * 1.2);
      scene.add(col);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.36, 1.1), pillarMat);
      cap.position.set(px, 4.25, -11.5 - Math.abs(i) * 1.2);
      scene.add(cap);
    }

    // --- STARS & FIREFLIES ---
    const stars = createTwinklingStars(scene, 130, 18, 38);
    const fireflies = createFloatingFireflies(scene, 28, 7.2, 0.4, 3.8, 7.2);

    // --- DRIFTING MARIGOLD PETALS (InstancedMesh) ---
    const petalCount = 34;
    const petalGeo = new THREE.OctahedronGeometry(0.065, 0);
    petalGeo.scale(1.25, 0.35, 0.85);
    const petalMat = new THREE.MeshBasicMaterial({
      color: 0xfb923c,
      transparent: true,
      opacity: 0.86,
    });
    const petals = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
    petals.frustumCulled = false;
    scene.add(petals);

    const petalData = Array.from({ length: petalCount }, (_, i) => ({
      angle: Math.random() * Math.PI * 2,
      radius: 1.6 + Math.random() * 5.8,
      yOffset: Math.random() * 4.8,
      fallSpeed: 0.24 + Math.random() * 0.26,
      spin: 0.8 + Math.random() * 1.8,
      swirl: 0.14 + Math.random() * 0.16,
      isGold: i % 3 === 0,
    }));
    const goldColor = new THREE.Color(0xfde047);
    const orangeColor = new THREE.Color(0xf97316);
    for (let i = 0; i < petalCount; i++) {
      petals.setColorAt(i, petalData[i].isGold ? goldColor : orangeColor);
    }
    if (petals.instanceColor) petals.instanceColor.needsUpdate = true;

    const dummy = new THREE.Object3D();

    // --- RESIZE OBSERVER ---
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      const rw = Math.max(1, Math.floor(rect.width));
      const rh = Math.max(1, Math.floor(rect.height));
      studio.resize(rw, rh, camera);
      if (composer) composer.setSize(rw, rh);
      if (bloomPass) bloomPass.setSize(rw, rh);
    });
    ro.observe(container);

    // --- ANIMATION LOOP ---
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      // Slow cinematic orbit framing Bal Krishna gracefully behind the Hub cards
      const orbitAngle = Math.sin(elapsed * 0.11) * 0.65;
      const radius = 8.4 + Math.sin(elapsed * 0.08) * 0.5;
      const camY = 2.7 + Math.sin(elapsed * 0.17) * 0.28;
      camera.position.set(
        Math.sin(orbitAngle) * radius,
        camY,
        Math.cos(orbitAngle) * radius
      );
      camera.lookAt(0, 1.05, 0);

      // Gentle idle bounce + welcoming wave for Bal Krishna
      krishnaRig.bodyPivot.position.y = Math.abs(Math.sin(elapsed * 2.2)) * 0.075;
      krishnaRig.bodyPivot.rotation.y = Math.sin(elapsed * 0.7) * 0.22;
      krishnaRig.torsoPivot.rotation.z = Math.sin(elapsed * 1.4) * 0.04;
      krishnaRig.headPivot.rotation.y = Math.sin(elapsed * 0.9) * 0.12;
      krishnaRig.headPivot.rotation.z = Math.sin(elapsed * 1.6) * 0.045;
      // Right arm raised in a playful wave
      krishnaRig.rightArm.rotation.x = -0.35;
      krishnaRig.rightArm.rotation.z = -2.2 + Math.sin(elapsed * 4.2) * 0.28;
      krishnaRig.rightForearm.rotation.z = -0.25 + Math.sin(elapsed * 4.2 - 0.5) * 0.18;
      // Left arm gently relaxed
      krishnaRig.leftArm.rotation.z = 0.2 + Math.sin(elapsed * 1.8) * 0.06;
      krishnaRig.leftArm.rotation.x = Math.sin(elapsed * 1.3) * 0.08;
      krishnaRig.cosmeticUpdate?.(elapsed, 0.12);

      // Rippling water vertices (zero GC)
      for (let i = 0; i < waterPos.count; i++) {
        const vx = waterPos.getX(i);
        const vz = waterPos.getZ(i);
        const dist = Math.hypot(vx, vz);
        const ripple =
          Math.sin(dist * 0.75 - elapsed * 1.6) * 0.065 +
          Math.cos(vx * 0.35 + elapsed * 0.9) * 0.03;
        waterPos.setY(i, baseWaterY[i] + ripple);
      }
      waterPos.needsUpdate = true;

      // Flickering diyas along terrace
      for (let i = 0; i < diyaFlames.length; i++) {
        const d = diyaFlames[i];
        const flick = 0.88 + Math.sin(elapsed * 8.5 + d.phase) * 0.12 + Math.cos(elapsed * 13.1 + d.phase) * 0.06;
        d.flame.scale.set(1, flick, 1);
        d.halo.scale.set(0.92 * flick, 0.92 * flick, 1);
        (d.halo.material as THREE.SpriteMaterial).opacity = 0.62 + (flick - 0.88) * 0.9;
      }
      diyaGlowLight.intensity = 2.25 + Math.sin(elapsed * 4.8) * 0.25;

      // Drifting floating river diyas
      for (let i = 0; i < floatDiyas.length; i++) {
        const fd = floatDiyas[i];
        const a = fd.angle + elapsed * fd.speed;
        fd.group.position.set(
          Math.cos(a) * fd.radius,
          -0.31 + Math.sin(elapsed * 1.8 + fd.phase) * 0.04,
          Math.sin(a) * fd.radius
        );
      }

      // Drifting marigold petals
      for (let i = 0; i < petalCount; i++) {
        const p = petalData[i];
        const a = p.angle + elapsed * p.swirl;
        const y = 4.6 - ((p.yOffset + elapsed * p.fallSpeed) % 4.9);
        dummy.position.set(
          Math.cos(a) * (p.radius + Math.sin(elapsed * 0.8 + i) * 0.35),
          y,
          Math.sin(a) * (p.radius + Math.cos(elapsed * 0.7 + i) * 0.35)
        );
        dummy.rotation.set(elapsed * p.spin, a * 1.5, Math.sin(elapsed * 1.3 + i) * 0.8);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        petals.setMatrixAt(i, dummy.matrix);
      }
      petals.instanceMatrix.needsUpdate = true;

      stars.update(elapsed);
      fireflies.update(elapsed, dt);

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
      frameId = studio.scheduleNext(tick);
    };

    frameId = studio.scheduleNext(tick);

    return () => {
      disposed = true;
      studio.cancelFrame(frameId);
      ro.disconnect();
      if (composer) composer.dispose();
      if (bloomPass) bloomPass.dispose();
      studio.dispose();
    };
  }, [quality, cosmetic]);

  if (quality === 'low') {
    // Crisp lightweight gradient fallback for Low quality mode (zero WebGL overhead)
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 68% 44% at 50% 62%, rgba(245, 158, 11, 0.20) 0%, transparent 66%), radial-gradient(ellipse 52% 42% at 22% 18%, rgba(165, 196, 255, 0.16) 0%, transparent 62%), radial-gradient(ellipse 58% 44% at 88% 28%, rgba(45, 212, 191, 0.14) 0%, transparent 60%), linear-gradient(180deg, #07051a 0%, #120c32 52%, #0a142d 100%)',
        }}
      />
    );
  }

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div ref={mountRef} className="w-full h-full" />
      {/* Gentle top/bottom readability scrim so Hub hero & cards stay razor crisp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(8,5,24,0.52) 0%, rgba(10,6,28,0.18) 38%, rgba(8,5,24,0.44) 100%)',
        }}
      />
    </div>
  );
}
