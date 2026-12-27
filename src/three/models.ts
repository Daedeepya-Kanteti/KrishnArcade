// Grounded PBR 3D procedural models for KrishnArcade 3D.
// Characters use realistic human-proportioned articulated rigs with woven matte fabric;
// props use procedural CanvasTexture terracotta/sandstone/wood bump & roughness maps.

import * as THREE from 'three';
import { createArticulatedCharacter, createBalKrishnaRig } from './humanCharacter';
import { getSurfaceTextures } from './pbrMaterials';
import { getActiveCosmetic } from '../utils/cosmetics';

export function createKrishnaModel(): THREE.Group {
  const rig = createBalKrishnaRig({
    scale: 0.92,
    faceNegZ: true,
    cosmetic: getActiveCosmetic(),
  });
  rig.root.userData.rig = rig;
  return rig.root;
}

export function createGuardModel(role: 'yashoda' | 'gopi'): {
  group: THREE.Group;
  halo: THREE.Group;
  lanternGlow: THREE.MeshStandardMaterial;
} {
  const rig = createArticulatedCharacter(role, {
    scale: 0.84,
    faceNegZ: true,
    withLantern: true,
  });
  rig.root.userData.rig = rig;
  const fallbackHalo = new THREE.Group();
  fallbackHalo.visible = false;
  const fallbackGlow = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.0,
    roughness: 0.22,
  });
  return {
    group: rig.root,
    halo: rig.halo ?? fallbackHalo,
    lanternGlow: rig.lanternGlow ?? fallbackGlow,
  };
}

export function createMakhanPotModel(): THREE.Group {
  const group = new THREE.Group();
  const clay = getSurfaceTextures('terracotta');

  const clayMat = new THREE.MeshStandardMaterial({
    color: 0xb54b1f,
    roughness: 0.74,
    metalness: 0.04,
    bumpMap: clay.bumpMap,
    bumpScale: 0.025,
    roughnessMap: clay.roughnessMap,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9a83e,
    roughness: 0.28,
    metalness: 0.84,
    emissive: 0xb47812,
    emissiveIntensity: 0.28,
  });
  const butterMat = new THREE.MeshStandardMaterial({
    color: 0xf8f0dc,
    emissive: 0xf5e2b5,
    emissiveIntensity: 0.26,
    roughness: 0.56,
  });

  // Lathe pot silhouette (pivot y=0)
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.2, 0.02),
    new THREE.Vector2(0.35, 0.24),
    new THREE.Vector2(0.33, 0.42),
    new THREE.Vector2(0.21, 0.52),
    new THREE.Vector2(0.26, 0.58),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), clayMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Decorative hammered brass waist band & rim
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.026, 8, 18), goldMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.29;
  group.add(band);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.03, 8, 18), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.58;
  group.add(rim);

  // Overflowing fresh makhan mound
  const butter1 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), butterMat);
  butter1.position.set(0, 0.62, 0);
  butter1.scale.set(1.2, 0.68, 1.2);
  const butter2 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), butterMat);
  butter2.position.set(0.08, 0.69, 0.05);
  group.add(butter1, butter2);

  // Subtle floor aura halo ring
  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.018, 6, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfcd34d,
      transparent: true,
      opacity: 0.6,
    })
  );
  aura.rotation.x = Math.PI / 2;
  aura.position.y = 0.03;
  group.add(aura);

  return group;
}

export function createSandstonePillarProp(): THREE.Group {
  const group = new THREE.Group();
  const sand = getSurfaceTextures('sandstone');
  const stone = getSurfaceTextures('stone');

  const sandMat = new THREE.MeshStandardMaterial({
    color: 0xb5865a,
    roughness: 0.88,
    metalness: 0.02,
    bumpMap: sand.bumpMap,
    bumpScale: 0.032,
    roughnessMap: sand.roughnessMap,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x8f5b34,
    roughness: 0.84,
    metalness: 0.06,
    bumpMap: stone.bumpMap,
    bumpScale: 0.028,
    roughnessMap: stone.roughnessMap,
  });
  const marigoldMat = new THREE.MeshStandardMaterial({
    color: 0xd96b21,
    roughness: 0.88,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.2, 0.72), accentMat);
  base.position.y = 0.1;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.92, 12), sandMat);
  col.position.y = 0.66;
  col.castShadow = true;
  col.receiveShadow = true;
  group.add(col);

  const garland = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.038, 6, 14), marigoldMat);
  garland.rotation.x = Math.PI / 2;
  garland.position.y = 0.98;
  group.add(garland);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.16, 0.7), accentMat);
  cap.position.y = 1.18;
  cap.castShadow = true;
  group.add(cap);

  return group;
}

export function createClayWaterPotProp(): THREE.Group {
  const group = new THREE.Group();
  const clay = getSurfaceTextures('terracotta');

  const clayMat = new THREE.MeshStandardMaterial({
    color: 0x9c3e1b,
    roughness: 0.82,
    metalness: 0.03,
    bumpMap: clay.bumpMap,
    bumpScale: 0.03,
    roughnessMap: clay.roughnessMap,
  });
  const clayLight = new THREE.MeshStandardMaterial({
    color: 0xb85226,
    roughness: 0.78,
    metalness: 0.04,
    bumpMap: clay.bumpMap,
    bumpScale: 0.024,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xcf9b38,
    roughness: 0.3,
    metalness: 0.82,
  });

  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.18, 0.02),
    new THREE.Vector2(0.32, 0.25),
    new THREE.Vector2(0.28, 0.44),
    new THREE.Vector2(0.16, 0.54),
    new THREE.Vector2(0.21, 0.6),
  ];
  const bigPot = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), clayMat);
  bigPot.castShadow = true;
  bigPot.receiveShadow = true;
  group.add(bigPot);

  const bigRim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 16), brassMat);
  bigRim.rotation.x = Math.PI / 2;
  bigRim.position.y = 0.6;
  group.add(bigRim);

  const topPot = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10), clayLight);
  topPot.position.y = 0.72;
  topPot.scale.set(1, 0.85, 1);
  topPot.castShadow = true;
  group.add(topPot);

  const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 6, 14), brassMat);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = 0.86;
  group.add(topRim);

  return group;
}

export function createHandiPotModel(): {
  root: THREE.Group;
  upperHalf: THREE.Group;
  lowerHalf: THREE.Group;
  rope: THREE.Mesh;
} {
  const root = new THREE.Group();
  const clay = getSurfaceTextures('terracotta');
  const wood = getSurfaceTextures('wood');

  const clayMat = new THREE.MeshStandardMaterial({
    color: 0xa6441f,
    roughness: 0.76,
    metalness: 0.04,
    bumpMap: clay.bumpMap,
    bumpScale: 0.032,
    roughnessMap: clay.roughnessMap,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9a83e,
    roughness: 0.28,
    metalness: 0.84,
    emissive: 0x9c6712,
    emissiveIntensity: 0.18,
  });
  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0xb58f55,
    roughness: 0.92,
    bumpMap: wood.bumpMap,
    bumpScale: 0.025,
  });
  const marigoldMat = new THREE.MeshStandardMaterial({
    color: 0xd97324,
    roughness: 0.88,
  });
  const butterMat = new THREE.MeshStandardMaterial({
    color: 0xf7eed8,
    emissive: 0xede0be,
    emissiveIntensity: 0.18,
    roughness: 0.56,
  });

  // Braided rope hanging down from ceiling pivot
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.9, 8), ropeMat);
  rope.position.y = 0.95;
  root.add(rope);

  const lowerHalf = new THREE.Group();
  lowerHalf.position.y = -0.35;
  const lowerPts = [
    new THREE.Vector2(0, -0.45),
    new THREE.Vector2(0.42, -0.38),
    new THREE.Vector2(0.68, -0.05),
    new THREE.Vector2(0.66, 0.08),
  ];
  const lowerMesh = new THREE.Mesh(new THREE.LatheGeometry(lowerPts, 20), clayMat);
  lowerMesh.castShadow = true;
  lowerHalf.add(lowerMesh);

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.04, 8, 20), goldMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = -0.02;
  lowerHalf.add(band);

  const upperHalf = new THREE.Group();
  upperHalf.position.y = -0.35;
  const upperPts = [
    new THREE.Vector2(0.65, 0.08),
    new THREE.Vector2(0.54, 0.34),
    new THREE.Vector2(0.36, 0.48),
    new THREE.Vector2(0.44, 0.56),
  ];
  const upperMesh = new THREE.Mesh(new THREE.LatheGeometry(upperPts, 20), clayMat);
  upperMesh.castShadow = true;
  upperHalf.add(upperMesh);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.046, 8, 18), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.55;
  upperHalf.add(rim);

  const butter = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), butterMat);
  butter.scale.set(1.2, 0.62, 1.2);
  butter.position.y = 0.58;
  upperHalf.add(butter);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const bead = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 8, 6),
      i % 2 === 0 ? marigoldMat : goldMat
    );
    bead.position.set(Math.cos(a) * 0.48, 0.46, Math.sin(a) * 0.48);
    upperHalf.add(bead);
  }

  root.add(lowerHalf, upperHalf);
  return { root, upperHalf, lowerHalf, rope };
}
