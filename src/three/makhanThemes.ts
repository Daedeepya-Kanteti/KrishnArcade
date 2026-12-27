// Dedicated low-poly 3D environment themes & matching playable obstacles for all 10 levels
// of Makhan Chor 3D. Zero external assets — 100% procedural Three.js geometry & lighting.

import * as THREE from 'three';
import {
  createClayWaterPotProp,
  createSandstonePillarProp,
} from './models';
import { createLanternPillar } from './sceneUtils';

export interface ThemeAnimItem {
  kind: 'flame' | 'halo' | 'sway' | 'emberLight';
  obj: THREE.Object3D;
  baseVal: number;
  phase: number;
  speed: number;
  amp: number;
}

export interface LevelThemeConfig {
  level: number;
  name: string;
  fogColor: number;
  fogDensity: number;
  exposure: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  moonColor: number;
  moonIntensity: number;
  rimColor: number;
  rimIntensity: number;
  groundColor: number;
  plinthColor: number;
  rimTrimColor: number;
  tileA: number;
  tileB: number;
  tileRoughness: number;
  tileMetalness: number;
  lanternColor: number;
  lanternHaloColor: number;
  lanternIntensity: number;
  potLightColor: number;
  potHaloColor: number;
}

export const LEVEL_THEMES: Record<number, LevelThemeConfig> = {
  // 1. Veranda Sneak — warm terracotta veranda, wooden balustrade, hanging planters
  1: {
    level: 1,
    name: 'Veranda Sneak',
    fogColor: 0x130d29,
    fogDensity: 0.04,
    exposure: 1.24,
    hemiSky: 0x5d72c2,
    hemiGround: 0x452414,
    hemiIntensity: 0.34,
    moonColor: 0xffd7a8,
    moonIntensity: 0.78,
    rimColor: 0x2dd4bf,
    rimIntensity: 0.32,
    groundColor: 0x1c1428,
    plinthColor: 0x6e3a20,
    rimTrimColor: 0xd97706,
    tileA: 0xc98a5b,
    tileB: 0x9b5d36,
    tileRoughness: 0.84,
    tileMetalness: 0.05,
    lanternColor: 0xffb347,
    lanternHaloColor: 0xffc870,
    lanternIntensity: 6.4,
    potLightColor: 0xffd166,
    potHaloColor: 0xfcd34d,
  },
  // 2. Garden Edge — mossy stone paths, dark green grass, flowering bushes, trees & fireflies
  2: {
    level: 2,
    name: 'Garden Edge',
    fogColor: 0x09161b,
    fogDensity: 0.042,
    exposure: 1.22,
    hemiSky: 0x4a7b8c,
    hemiGround: 0x18301c,
    hemiIntensity: 0.34,
    moonColor: 0xb7e4dc,
    moonIntensity: 0.76,
    rimColor: 0x34d399,
    rimIntensity: 0.42,
    groundColor: 0x122b18,
    plinthColor: 0x1e3c24,
    rimTrimColor: 0x5b4428,
    tileA: 0x7c8f78,
    tileB: 0x4f684e,
    tileRoughness: 0.9,
    tileMetalness: 0.03,
    lanternColor: 0xffc857,
    lanternHaloColor: 0xfde047,
    lanternIntensity: 5.8,
    potLightColor: 0xfde047,
    potHaloColor: 0xfef08a,
  },
  // 3. Yashoda's Watch — warm cozy kitchen hearth, cream/terracotta checker, mud chulha & copper pots
  3: {
    level: 3,
    name: "Yashoda's Watch",
    fogColor: 0x180b18,
    fogDensity: 0.044,
    exposure: 1.26,
    hemiSky: 0x7c5048,
    hemiGround: 0x4a210f,
    hemiIntensity: 0.36,
    moonColor: 0xffc085,
    moonIntensity: 0.7,
    rimColor: 0xf97316,
    rimIntensity: 0.4,
    groundColor: 0x241214,
    plinthColor: 0x5c2c18,
    rimTrimColor: 0xb45309,
    tileA: 0xdcc5a0,
    tileB: 0x9c4c2f,
    tileRoughness: 0.76,
    tileMetalness: 0.08,
    lanternColor: 0xff9436,
    lanternHaloColor: 0xffb366,
    lanternIntensity: 6.8,
    potLightColor: 0xffd166,
    potHaloColor: 0xfbbf24,
  },
  // 4. Courtyard Arch — classic Vrindavan sandstone, carved archway, glowing diyas, indigo sky
  4: {
    level: 4,
    name: 'Courtyard Arch',
    fogColor: 0x080a22,
    fogDensity: 0.044,
    exposure: 1.22,
    hemiSky: 0x3a54a8,
    hemiGround: 0x2a140d,
    hemiIntensity: 0.28,
    moonColor: 0x8ab4ff,
    moonIntensity: 0.72,
    rimColor: 0x2dd4bf,
    rimIntensity: 0.34,
    groundColor: 0x10132e,
    plinthColor: 0x5c3622,
    rimTrimColor: 0xd97706,
    tileA: 0xb88152,
    tileB: 0x8e5d38,
    tileRoughness: 0.88,
    tileMetalness: 0.06,
    lanternColor: 0xffa63a,
    lanternHaloColor: 0xffbd59,
    lanternIntensity: 6.2,
    potLightColor: 0xffcf5c,
    potHaloColor: 0xfcd34d,
  },
  // 5. Twin Lanterns — symmetrical marble & sandstone pillars, dual braziers, twilight blue
  5: {
    level: 5,
    name: 'Twin Lanterns',
    fogColor: 0x0a0d26,
    fogDensity: 0.042,
    exposure: 1.25,
    hemiSky: 0x4e67ba,
    hemiGround: 0x282138,
    hemiIntensity: 0.3,
    moonColor: 0xc2d4ff,
    moonIntensity: 0.8,
    rimColor: 0x38bdf8,
    rimIntensity: 0.38,
    groundColor: 0x101532,
    plinthColor: 0x4b465e,
    rimTrimColor: 0xeab308,
    tileA: 0xc4c0ce,
    tileB: 0x7c788e,
    tileRoughness: 0.56,
    tileMetalness: 0.14,
    lanternColor: 0xffae42,
    lanternHaloColor: 0xffcf70,
    lanternIntensity: 7.0,
    potLightColor: 0xfde047,
    potHaloColor: 0xfcd34d,
  },
  // 6. Spice Pantry — warm dark wood planks, spice shelves, colorful jars, grain sacks, amber light
  6: {
    level: 6,
    name: 'Spice Pantry',
    fogColor: 0x170d0c,
    fogDensity: 0.046,
    exposure: 1.28,
    hemiSky: 0x6b4730,
    hemiGround: 0x2d180c,
    hemiIntensity: 0.34,
    moonColor: 0xffc88a,
    moonIntensity: 0.65,
    rimColor: 0xea580c,
    rimIntensity: 0.38,
    groundColor: 0x221410,
    plinthColor: 0x3b2214,
    rimTrimColor: 0x92400e,
    tileA: 0x6f4326,
    tileB: 0x4e2d18,
    tileRoughness: 0.82,
    tileMetalness: 0.06,
    lanternColor: 0xff9f33,
    lanternHaloColor: 0xffbf66,
    lanternIntensity: 6.6,
    potLightColor: 0xfbbf24,
    potHaloColor: 0xfcd34d,
  },
  // 7. Pillar Crossing — dense temple pillars w/ glowing brass rings, dark stone, violet-indigo fog
  7: {
    level: 7,
    name: 'Pillar Crossing',
    fogColor: 0x110a28,
    fogDensity: 0.048,
    exposure: 1.24,
    hemiSky: 0x5c469e,
    hemiGround: 0x241430,
    hemiIntensity: 0.28,
    moonColor: 0xc4b5fd,
    moonIntensity: 0.74,
    rimColor: 0xa855f7,
    rimIntensity: 0.42,
    groundColor: 0x130d2a,
    plinthColor: 0x31234a,
    rimTrimColor: 0xd97706,
    tileA: 0x625a7a,
    tileB: 0x423a59,
    tileRoughness: 0.72,
    tileMetalness: 0.14,
    lanternColor: 0xffb74d,
    lanternHaloColor: 0xfcd34d,
    lanternIntensity: 6.2,
    potLightColor: 0xfde68a,
    potHaloColor: 0xfbbf24,
  },
  // 8. Midnight Cloister — moonlit silver slate colonnade, serene cyan-indigo light, cool mist
  8: {
    level: 8,
    name: 'Midnight Cloister',
    fogColor: 0x061024,
    fogDensity: 0.048,
    exposure: 1.26,
    hemiSky: 0x4e79b8,
    hemiGround: 0x142038,
    hemiIntensity: 0.3,
    moonColor: 0xd0e8ff,
    moonIntensity: 0.92,
    rimColor: 0x22d3ee,
    rimIntensity: 0.46,
    groundColor: 0x0b152a,
    plinthColor: 0x24344d,
    rimTrimColor: 0x94a3b8,
    tileA: 0x6c809e,
    tileB: 0x3e4f6b,
    tileRoughness: 0.46,
    tileMetalness: 0.22,
    lanternColor: 0x93c5fd,
    lanternHaloColor: 0x7dd3fc,
    lanternIntensity: 6.0,
    potLightColor: 0xfef08a,
    potHaloColor: 0xfcd34d,
  },
  // 9. Royal Store — burgundy & ivory marble treasury, gilded columns, kalash urns, rose-gold light
  9: {
    level: 9,
    name: 'Royal Store',
    fogColor: 0x19091e,
    fogDensity: 0.045,
    exposure: 1.28,
    hemiSky: 0x7a3f68,
    hemiGround: 0x3b1524,
    hemiIntensity: 0.32,
    moonColor: 0xffd1b3,
    moonIntensity: 0.78,
    rimColor: 0xf472b6,
    rimIntensity: 0.36,
    groundColor: 0x200c24,
    plinthColor: 0x4c172b,
    rimTrimColor: 0xfbbf24,
    tileA: 0xe6d6c3,
    tileB: 0x7c223c,
    tileRoughness: 0.34,
    tileMetalness: 0.24,
    lanternColor: 0xffb36b,
    lanternHaloColor: 0xfcd34d,
    lanternIntensity: 6.8,
    potLightColor: 0xfde047,
    potHaloColor: 0xfbbf24,
  },
  // 10. Grand Darbar Maze — obsidian & gold inlaid marble, royal crimson drapes, grand arch & braziers
  10: {
    level: 10,
    name: 'Grand Darbar Maze',
    fogColor: 0x0b0518,
    fogDensity: 0.044,
    exposure: 1.32,
    hemiSky: 0x58368a,
    hemiGround: 0x3a1414,
    hemiIntensity: 0.32,
    moonColor: 0xffe0a3,
    moonIntensity: 0.85,
    rimColor: 0xf59e0b,
    rimIntensity: 0.45,
    groundColor: 0x11081c,
    plinthColor: 0x261224,
    rimTrimColor: 0xfcd34d,
    tileA: 0x3a314c,
    tileB: 0x231b30,
    tileRoughness: 0.28,
    tileMetalness: 0.4,
    lanternColor: 0xffa733,
    lanternHaloColor: 0xfde047,
    lanternIntensity: 7.4,
    potLightColor: 0xfef08a,
    potHaloColor: 0xf59e0b,
  },
};

export function getLevelTheme(level: number): LevelThemeConfig {
  return LEVEL_THEMES[level] ?? LEVEL_THEMES[4];
}

/** Dispose all geometries, materials, and non-shared textures inside a theme group. */
export function disposeThemeGroup(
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
      if (std.bumpMap && !sharedTextures.has(std.bumpMap)) textures.add(std.bumpMap);
      if (std.roughnessMap && !sharedTextures.has(std.roughnessMap)) textures.add(std.roughnessMap);
      if (std.emissiveMap && !sharedTextures.has(std.emissiveMap)) textures.add(std.emissiveMap);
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

// ── Shared micro-helpers for building perimeter props ──────────────────────────

function makeSprite(glowTex: THREE.Texture, color: number, scale: number, opacity: number): THREE.Sprite {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  s.scale.set(scale, scale, 1);
  return s;
}

function addDiya(
  group: THREE.Group,
  animItems: ThemeAnimItem[],
  glowTex: THREE.Texture,
  x: number,
  y: number,
  z: number,
  phase: number,
  haloColor = 0xffb74d
): void {
  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.065, 0.065, 7),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72, flatShading: true })
  );
  bowl.position.set(x, y, z);
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.048, 0.13, 5),
    new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffa726,
      emissiveIntensity: 3.1,
      roughness: 0.2,
    })
  );
  flame.position.set(x, y + 0.085, z);
  const halo = makeSprite(glowTex, haloColor, 0.9, 0.62);
  halo.position.set(x, y + 0.09, z);
  group.add(bowl, flame, halo);
  animItems.push({ kind: 'flame', obj: flame, baseVal: 1, phase, speed: 8.2, amp: 0.16 });
  animItems.push({ kind: 'halo', obj: halo, baseVal: 0.88, phase, speed: 7.4, amp: 0.14 });
}

function addBrazier(
  group: THREE.Group,
  animItems: ThemeAnimItem[],
  glowTex: THREE.Texture,
  x: number,
  y: number,
  z: number,
  scale = 1,
  flameColor = 0xff7a1a,
  withLight = false,
  phase = 0
): void {
  const b = new THREE.Group();
  b.position.set(x, y, z);
  b.scale.setScalar(scale);

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.82, flatShading: true });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x2c1b12, roughness: 0.78, metalness: 0.25, flatShading: true });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.22, 8), darkMat);
  base.position.y = 0.11;
  base.castShadow = true;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.92, 6), brassMat);
  stem.position.y = 0.68;
  stem.castShadow = true;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.22, 0.28, 8), brassMat);
  bowl.position.y = 1.24;
  bowl.castShadow = true;
  const coals = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.24, 0.1, 7),
    new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0xea580c, emissiveIntensity: 1.5, roughness: 0.9 })
  );
  coals.position.y = 1.36;
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.56, 6),
    new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: flameColor, emissiveIntensity: 2.8, roughness: 0.2 })
  );
  flame.position.y = 1.62;
  const halo = makeSprite(glowTex, flameColor, 2.1, 0.76);
  halo.position.y = 1.62;

  b.add(base, stem, bowl, coals, flame, halo);
  if (withLight) {
    const l = new THREE.PointLight(flameColor, 5.5, 9.5, 1.6);
    l.position.y = 1.9;
    b.add(l);
    animItems.push({ kind: 'emberLight', obj: l, baseVal: 5.5, phase, speed: 6.2, amp: 1.1 });
  }
  group.add(b);
  animItems.push({ kind: 'flame', obj: flame, baseVal: 1, phase, speed: 9.0, amp: 0.2 });
  animItems.push({ kind: 'halo', obj: halo, baseVal: 2.1, phase, speed: 6.8, amp: 0.28 });
}

function addLowPolyTree(group: THREE.Group, animItems: ThemeAnimItem[], x: number, z: number, scale = 1, phase = 0): void {
  const tree = new THREE.Group();
  tree.position.set(x, -0.56, z);
  tree.scale.setScalar(scale);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5b3a24, roughness: 0.92, flatShading: true });
  const leafA = new THREE.MeshStandardMaterial({ color: 0x1b5e36, roughness: 0.85, flatShading: true });
  const leafB = new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.82, flatShading: true });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.4, 6), trunkMat);
  trunk.position.y = 0.7;
  trunk.castShadow = true;
  const crown = new THREE.Group();
  crown.position.y = 1.4;
  const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.88, 0), leafA);
  c1.position.set(0, 0.35, 0);
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 0), leafB);
  c2.position.set(0.45, 0.75, -0.2);
  c2.castShadow = true;
  const c3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), leafB);
  c3.position.set(-0.42, 0.6, 0.25);
  c3.castShadow = true;
  crown.add(c1, c2, c3);
  tree.add(trunk, crown);
  group.add(tree);
  animItems.push({ kind: 'sway', obj: crown, baseVal: 0, phase, speed: 1.4, amp: 0.045 });
}

function addHangingPlanter(group: THREE.Group, animItems: ThemeAnimItem[], x: number, y: number, z: number, phase = 0): void {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, z);
  const rope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.48, 5),
    new THREE.MeshStandardMaterial({ color: 0xc28a52, roughness: 0.9 })
  );
  rope.position.y = -0.24;
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.12, 0.22, 7),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.74, flatShading: true })
  );
  pot.position.y = -0.56;
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78, flatShading: true });
  const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), leafMat);
  bush.scale.set(1.2, 0.78, 1.2);
  bush.position.y = -0.4;
  const vine1 = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 4), leafMat);
  vine1.rotation.x = Math.PI;
  vine1.position.set(0.16, -0.62, 0);
  const vine2 = vine1.clone();
  vine2.position.set(-0.15, -0.58, 0.08);
  const blossom = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.065, 0),
    new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.25, flatShading: true })
  );
  blossom.position.set(0.04, -0.26, 0.12);
  pivot.add(rope, pot, bush, vine1, vine2, blossom);
  group.add(pivot);
  animItems.push({ kind: 'sway', obj: pivot, baseVal: 0, phase, speed: 1.8, amp: 0.06 });
}

function addSpiceShelf(group: THREE.Group, x: number, z: number, rotY = 0): void {
  const shelf = new THREE.Group();
  shelf.position.set(x, 0.02, z);
  shelf.rotation.y = rotY;
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4b2a16, roughness: 0.88, flatShading: true });
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.35, 0.36), woodMat);
  postL.position.set(-0.9, 1.175, 0);
  postL.castShadow = true;
  const postR = postL.clone();
  postR.position.x = 0.9;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.88, 2.3, 0.06), woodMat);
  back.position.set(0, 1.15, -0.15);
  shelf.add(postL, postR, back);

  const jarPalette = [0xfacc15, 0xef4444, 0xf97316, 0x16a34a, 0xfde047, 0xd97706, 0xfffbeb];
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65, flatShading: true });
  [0.45, 1.05, 1.65, 2.22].forEach((sy, rowIdx) => {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.42), woodMat);
    plank.position.set(0, sy, 0);
    plank.castShadow = true;
    plank.receiveShadow = true;
    shelf.add(plank);
    if (rowIdx < 3) {
      for (let j = 0; j < 5; j++) {
        const jx = -0.68 + j * 0.34;
        const jarColor = jarPalette[(rowIdx * 3 + j) % jarPalette.length];
        const jar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.095, 0.105, 0.28 + ((j + rowIdx) % 2) * 0.08, 7),
          new THREE.MeshStandardMaterial({
            color: jarColor,
            roughness: 0.38,
            metalness: 0.12,
            emissive: jarColor,
            emissiveIntensity: 0.08,
            flatShading: true,
          })
        );
        jar.position.set(jx, sy + 0.18, 0.04);
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.055, 7), lidMat);
        lid.position.set(jx, sy + 0.34 + ((j + rowIdx) % 2) * 0.08, 0.04);
        shelf.add(jar, lid);
      }
    }
  });
  group.add(shelf);
}

function addGrainSack(group: THREE.Group, x: number, y: number, z: number, scale = 1, tint = 0xb58952): void {
  const s = new THREE.Group();
  s.position.set(x, y, z);
  s.scale.setScalar(scale);
  const sackMat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.94, flatShading: true });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x6b3e1f, roughness: 0.9, flatShading: true });
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), sackMat);
  body.scale.set(1.05, 1.25, 0.95);
  body.position.y = 0.28;
  body.castShadow = true;
  const knot = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 5, 8), ropeMat);
  knot.rotation.x = Math.PI / 2;
  knot.position.y = 0.54;
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.18, 6), sackMat);
  top.rotation.x = Math.PI;
  top.position.y = 0.61;
  s.add(body, knot, top);
  group.add(s);
}

export type WallEdge = 'N' | 'S' | 'E' | 'W';

export interface WallFadeEntry {
  edge: WallEdge;
  normalX: number;
  normalZ: number;
  materials: Array<{ mat: THREE.MeshStandardMaterial; baseOpacity: number }>;
  curOpacity: number;
}

const EDGE_NORMALS: Record<WallEdge, [number, number]> = {
  N: [0, -1],
  S: [0, 1],
  E: [1, 0],
  W: [-1, 0],
};

function makeFadeEdgeGroup(parent: THREE.Group, edge: WallEdge, list: WallFadeEntry[]): THREE.Group {
  const g = new THREE.Group();
  g.userData.wallEdge = edge;
  parent.add(g);
  const [nx, nz] = EDGE_NORMALS[edge];
  list.push({ edge, normalX: nx, normalZ: nz, materials: [], curOpacity: 1 });
  return g;
}

function collectFadeMaterials(edgeGroup: THREE.Group, entry: WallFadeEntry): void {
  const seen = new Set<THREE.Material>();
  edgeGroup.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((m) => {
      if (m instanceof THREE.MeshStandardMaterial && !seen.has(m)) {
        seen.add(m);
        // Clone shared edge materials once if needed so fading one edge never fades another
        entry.materials.push({ mat: m, baseOpacity: m.opacity ?? 1 });
      }
    });
  });
}

/** Smoothly fades any perimeter wall/tall prop sitting between camera and the 6x6 board. */
export function updateThemeWallFade(
  fadeEntries: WallFadeEntry[],
  cameraPos: THREE.Vector3,
  dt: number
): void {
  const len = Math.hypot(cameraPos.x, cameraPos.z) || 1;
  const cx = cameraPos.x / len;
  const cz = cameraPos.z / len;

  for (let i = 0; i < fadeEntries.length; i++) {
    const e = fadeEntries[i];
    const dot = cx * e.normalX + cz * e.normalZ;
    // Fade down smoothly whenever this edge faces the camera between camera and board
    const target = dot > 0.42 ? 0.16 : dot > 0.25 ? THREE.MathUtils.lerp(1, 0.16, (dot - 0.25) / 0.17) : 1;
    e.curOpacity = THREE.MathUtils.damp(e.curOpacity, target, 8.5, dt);
    const needTransparent = e.curOpacity < 0.985;
    for (let m = 0; m < e.materials.length; m++) {
      const ref = e.materials[m];
      const finalOp = ref.baseOpacity * e.curOpacity;
      if (ref.mat.transparent !== needTransparent) {
        ref.mat.transparent = needTransparent;
        ref.mat.depthWrite = !needTransparent;
        ref.mat.needsUpdate = true;
      }
      ref.mat.opacity = finalOp;
    }
  }
}

type WallLayoutKind = 'openCorners' | 'sideAlleys' | 'archBorder' | 'recessedPillars';

function addEdgeWallSegment(
  edgeGroup: THREE.Group,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  wallMat: THREE.Material,
  capMat: THREE.Material
): void {
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.set(x, h / 2 - 0.02, z);
  body.castShadow = true;
  body.receiveShadow = true;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.1, d + 0.08), capMat);
  cap.position.set(x, h + 0.03, z);
  cap.castShadow = true;
  cap.receiveShadow = true;
  edgeGroup.add(body, cap);
}

/** Builds one of 4 varied architectural wall layouts across all 4 edges with unique fadeable materials. */
function buildVariedPerimeterWalls(
  layout: WallLayoutKind,
  edges: Record<WallEdge, THREE.Group>,
  wallDist: number,
  boardSpan: number,
  wallColor: number,
  capColor: number,
  stoneBump: THREE.Texture,
  rough = 0.86,
  metal = 0.05
): void {
  const makePair = () => ({
    wall: new THREE.MeshStandardMaterial({
      color: wallColor,
      roughness: rough,
      metalness: metal,
      bumpMap: stoneBump,
      bumpScale: 0.03,
      flatShading: true,
    }),
    cap: new THREE.MeshStandardMaterial({
      color: capColor,
      roughness: Math.max(0.28, rough - 0.14),
      metalness: Math.min(0.85, metal + 0.06),
      bumpMap: stoneBump,
      bumpScale: 0.025,
      flatShading: true,
    }),
  });

  const fullLen = boardSpan + 0.6;
  const halfSeg = (fullLen - 1.9) * 0.5;
  const segOffset = halfSeg * 0.5 + 0.95;

  if (layout === 'archBorder') {
    // Low border on ALL 4 edges with central arched doorway openings
    (['N', 'S', 'E', 'W'] as WallEdge[]).forEach((edge) => {
      const { wall, cap } = makePair();
      const g = edges[edge];
      const isNS = edge === 'N' || edge === 'S';
      const sign = edge === 'N' || edge === 'W' ? -1 : 1;
      const h = edge === 'N' ? 0.68 : 0.56;
      if (isNS) {
        addEdgeWallSegment(g, -segOffset, sign * wallDist, halfSeg, 0.28, h, wall, cap);
        addEdgeWallSegment(g, segOffset, sign * wallDist, halfSeg, 0.28, h, wall, cap);
        // Gateposts framing doorway opening
        [-0.95, 0.95].forEach((gx) => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.38, h + 0.42, 0.38), cap);
          post.position.set(gx, (h + 0.42) / 2 - 0.02, sign * wallDist);
          post.castShadow = true;
          g.add(post);
        });
      } else {
        addEdgeWallSegment(g, sign * wallDist, -segOffset, 0.28, halfSeg, h, wall, cap);
        addEdgeWallSegment(g, sign * wallDist, segOffset, 0.28, halfSeg, h, wall, cap);
        [-0.95, 0.95].forEach((gz) => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.38, h + 0.42, 0.38), cap);
          post.position.set(sign * wallDist, (h + 0.42) / 2 - 0.02, gz);
          post.castShadow = true;
          g.add(post);
        });
      }
    });
  } else if (layout === 'sideAlleys') {
    // Opposing taller East/West alley walls with breezy open North/South sightlines
    (['E', 'W'] as WallEdge[]).forEach((edge) => {
      const { wall, cap } = makePair();
      const sign = edge === 'W' ? -1 : 1;
      addEdgeWallSegment(edges[edge], sign * wallDist, 0, 0.32, fullLen, 0.92, wall, cap);
      // Small decorative buttresses along each side alley
      [-1.9, 1.9].forEach((pz) => {
        const butt = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.15, 0.48), cap);
        butt.position.set(sign * (wallDist + 0.12), 0.56, pz);
        butt.castShadow = true;
        edges[edge].add(butt);
      });
    });
    // Low stone step curbs on N/S corners only so alleys feel connected
    (['N', 'S'] as WallEdge[]).forEach((edge) => {
      const { wall, cap } = makePair();
      const sign = edge === 'N' ? -1 : 1;
      addEdgeWallSegment(edges[edge], -wallDist + 0.85, sign * wallDist, 1.4, 0.24, 0.34, wall, cap);
      addEdgeWallSegment(edges[edge], wallDist - 0.85, sign * wallDist, 1.4, 0.24, 0.34, wall, cap);
    });
  } else if (layout === 'recessedPillars') {
    // Recessed North pavilion back wall + freestanding colonnade pillars around all other edges
    const { wall: nw, cap: nc } = makePair();
    addEdgeWallSegment(edges.N, 0, -wallDist - 0.55, fullLen + 0.8, 0.32, 0.82, nw, nc);
    (['S', 'E', 'W'] as WallEdge[]).forEach((edge) => {
      const { wall, cap } = makePair();
      const isNS = edge === 'S';
      const sign = edge === 'W' ? -1 : 1;
      [-2.35, -0.78, 0.78, 2.35].forEach((off) => {
        const px = isNS ? off : sign * (wallDist + 0.28);
        const pz = isNS ? wallDist + 0.28 : off;
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 0.5), cap);
        base.position.set(px, 0.09, pz);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.35, 8), wall);
        shaft.position.set(px, 0.86, pz);
        shaft.castShadow = true;
        const top = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.46), cap);
        top.position.set(px, 1.6, pz);
        edges[edge].add(base, shaft, top);
      });
    });
  } else {
    // 'openCorners' — open airy courtyard with corner posts only (no continuous walls!)
    (['N', 'S', 'E', 'W'] as WallEdge[]).forEach((edge) => {
      const { wall, cap } = makePair();
      const isNS = edge === 'N' || edge === 'S';
      const sign = edge === 'N' || edge === 'W' ? -1 : 1;
      if (isNS) {
        [-wallDist, wallDist].forEach((cx) => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.92, 0.46), wall);
          post.position.set(cx, 0.44, sign * wallDist);
          post.castShadow = true;
          const capMesh = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.58), cap);
          capMesh.position.set(cx, 0.96, sign * wallDist);
          edges[edge].add(post, capMesh);
        });
      } else {
        // Low short mid-edge plinth markers
        const marker = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.44, 1.2), wall);
        marker.position.set(sign * wallDist, 0.2, 0);
        marker.castShadow = true;
        const mCap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 1.3), cap);
        mCap.position.set(sign * wallDist, 0.46, 0);
        edges[edge].add(marker, mCap);
      }
    });
  }
}

// ── Main Per-Level Perimeter Environment Builder ───────────────────────────────

export function buildThemeEnvironment(
  level: number,
  boardSpan: number,
  glowTex: THREE.Texture,
  stoneBump: THREE.Texture
): { group: THREE.Group; animItems: ThemeAnimItem[]; fadeEntries: WallFadeEntry[] } {
  const group = new THREE.Group();
  const animItems: ThemeAnimItem[] = [];
  const fadeEntries: WallFadeEntry[] = [];
  const wallDist = boardSpan / 2 + 0.24;

  const edges: Record<WallEdge, THREE.Group> = {
    N: makeFadeEdgeGroup(group, 'N', fadeEntries),
    S: makeFadeEdgeGroup(group, 'S', fadeEntries),
    E: makeFadeEdgeGroup(group, 'E', fadeEntries),
    W: makeFadeEdgeGroup(group, 'W', fadeEntries),
  };

  if (level === 1) {
    // ── 1. VERANDA SNEAK — Open corner timber veranda posts, sparse low balustrades & hanging planters on all sides ──
    buildVariedPerimeterWalls('openCorners', edges, wallDist, boardSpan, 0x6f3e22, 0x9b5a34, stoneBump, 0.84, 0.04);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6f3e22, roughness: 0.86, flatShading: true });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x9b5a34, roughness: 0.72, flatShading: true });

    const addShortBalustrade = (edge: WallEdge, x: number, z: number, len: number, alongX: boolean) => {
      const topRail = new THREE.Mesh(
        new THREE.BoxGeometry(alongX ? len : 0.14, 0.09, alongX ? 0.14 : len),
        railMat
      );
      topRail.position.set(x, 0.62, z);
      edges[edge].add(topRail);
      const count = Math.max(2, Math.floor(len / 0.68));
      for (let i = 0; i <= count; i++) {
        const off = -len / 2 + (i / count) * len;
        const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.54, 6), woodMat);
        bal.position.set(alongX ? x + off : x, 0.32, alongX ? z : z + off);
        bal.castShadow = true;
        edges[edge].add(bal);
      }
    };
    addShortBalustrade('N', -1.8, -wallDist, 2.0, true);
    addShortBalustrade('N', 1.8, -wallDist, 2.0, true);
    addShortBalustrade('S', 1.8, wallDist, 1.8, true);
    addShortBalustrade('W', -wallDist, 1.4, 2.1, false);
    addShortBalustrade('E', wallDist, -1.4, 2.1, false);

    // Overhead pergola hanging planters on North & East corners
    const beam = new THREE.Mesh(new THREE.BoxGeometry(boardSpan + 0.8, 0.18, 0.2), woodMat);
    beam.position.set(0, 2.95, -wallDist);
    edges.N.add(beam);
    [-2.2, 2.2].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.95, 0.22), woodMat);
      col.position.set(px, 1.47, -wallDist);
      col.castShadow = true;
      edges.N.add(col);
    });
    [-1.4, 1.4].forEach((px, i) => addHangingPlanter(edges.N, animItems, px, 2.86, -wallDist + 0.12, i * 1.4));
    [-1.8, 1.8].forEach((dx, i) => {
      addDiya(edges.N, animItems, glowTex, dx, 0.68, -wallDist, i);
      addDiya(edges.S, animItems, glowTex, -dx * 0.8, 0.28, wallDist, i + 3);
    });
    addDiya(edges.W, animItems, glowTex, -wallDist, 0.56, 0, 6);
    addDiya(edges.E, animItems, glowTex, wallDist, 0.56, 0, 7);
  } else if (level === 2) {
    // ── 2. GARDEN EDGE — Open corner posts, mossy beds & leafy trees framing all 4 edges ──
    buildVariedPerimeterWalls('openCorners', edges, wallDist, boardSpan, 0x5c4228, 0x7c8f78, stoneBump, 0.9, 0.02);
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x1e5c31, roughness: 0.88, flatShading: true });
    const flowerColors = [0xf97316, 0xfacc15, 0xf43f5e, 0xfb923c];

    const addBush = (edge: WallEdge, bx: number, bz: number, s = 1, fIdx = 0) => {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 * s, 0), bushMat);
      b.position.set(bx, 0.14 * s, bz);
      b.scale.set(1.2, 0.75, 1.1);
      b.castShadow = true;
      edges[edge].add(b);
      for (let k = 0; k < 3; k++) {
        const fl = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.085 * s, 0),
          new THREE.MeshStandardMaterial({
            color: flowerColors[(fIdx + k) % flowerColors.length],
            emissive: flowerColors[(fIdx + k) % flowerColors.length],
            emissiveIntensity: 0.24,
            flatShading: true,
          })
        );
        const a = (k / 3) * Math.PI * 2 + fIdx;
        fl.position.set(bx + Math.cos(a) * 0.22 * s, 0.32 * s, bz + Math.sin(a) * 0.2 * s);
        edges[edge].add(fl);
      }
    };
    [-2.4, 0, 2.4].forEach((bx, i) => addBush('N', bx, -wallDist - 0.65, 1.05, i));
    [-1.6, 1.6].forEach((bx, i) => addBush('S', bx, wallDist + 0.65, 0.92, i + 2));
    [-1.7, 1.7].forEach((bz, i) => {
      addBush('W', -wallDist - 0.68, bz, 0.98, i + 1);
      addBush('E', wallDist + 0.68, bz, 0.98, i + 3);
    });

    // Trees spread naturally around all 4 quadrants
    addLowPolyTree(edges.N, animItems, -4.6, -4.4, 1.18, 0.2);
    addLowPolyTree(edges.N, animItems, 4.7, -4.2, 1.22, 1.8);
    addLowPolyTree(edges.W, animItems, -5.2, 0.9, 0.98, 2.9);
    addLowPolyTree(edges.E, animItems, 5.2, 0.5, 1.02, 4.1);
    addLowPolyTree(edges.S, animItems, -4.2, 4.6, 0.92, 5.0);
  } else if (level === 3) {
    // ── 3. YASHODA'S WATCH (Kitchen) — Side alley walls with chulha stove on West, spice shelves on East & North ──
    buildVariedPerimeterWalls('sideAlleys', edges, wallDist, boardSpan, 0x8c4f33, 0xb8764c, stoneBump, 0.84, 0.06);
    addSpiceShelf(edges.N, 1.9, -wallDist - 0.45, 0);
    addSpiceShelf(edges.E, wallDist + 0.45, 0.0, -Math.PI / 2);

    // Traditional glowing mud stove (chulha) nestled on the West kitchen wall
    const chulha = new THREE.Group();
    chulha.position.set(-wallDist - 0.6, 0.02, -0.4);
    chulha.rotation.y = Math.PI / 2;
    const mudMat = new THREE.MeshStandardMaterial({ color: 0x9c5a3c, roughness: 0.92, flatShading: true });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.65, 0.85), mudMat);
    body.position.y = 0.325;
    body.castShadow = true;
    const archFire = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.34, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xff5a1f, emissiveIntensity: 3.0 })
    );
    archFire.position.set(0, 0.18, 0.42);
    const emberHalo = makeSprite(glowTex, 0xff7722, 2.2, 0.82);
    emberHalo.position.set(0, 0.25, 0.52);
    const fireLight = new THREE.PointLight(0xff7722, 6.2, 9.5, 1.5);
    fireLight.position.set(0, 0.55, 0.75);
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.82, flatShading: true });
    const topPot = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), copperMat);
    topPot.scale.set(1.1, 0.78, 1.1);
    topPot.position.set(0, 0.86, 0);
    chulha.add(body, archFire, emberHalo, fireLight, topPot);
    edges.W.add(chulha);
    animItems.push({ kind: 'halo', obj: emberHalo, baseVal: 2.2, phase: 0.3, speed: 7.5, amp: 0.32 });
    animItems.push({ kind: 'emberLight', obj: fireLight, baseVal: 6.2, phase: 0.3, speed: 7.2, amp: 1.4 });

    // Stacked brass & copper pots distributed across all 4 corners
    [
      { edge: 'N' as WallEdge, x: -2.2, z: -wallDist - 0.52 },
      { edge: 'S' as WallEdge, x: 2.2, z: wallDist + 0.5 },
      { edge: 'W' as WallEdge, x: -wallDist - 0.55, z: 2.0 },
      { edge: 'E' as WallEdge, x: wallDist + 0.55, z: -2.1 },
    ].forEach(({ edge, x, z }, i) => {
      const pot = createClayWaterPotProp();
      pot.position.set(x, -0.52, z);
      pot.scale.setScalar(1.22 + (i % 2) * 0.16);
      edges[edge].add(pot);
    });
    addDiya(edges.W, animItems, glowTex, -wallDist, 1.0, -1.6, 0);
    addDiya(edges.E, animItems, glowTex, wallDist, 1.0, 1.6, 1.5);
    addDiya(edges.N, animItems, glowTex, -1.5, 0.42, -wallDist, 2.8);
    addDiya(edges.S, animItems, glowTex, 1.5, 0.42, wallDist, 4.0);
  } else if (level === 4) {
    // ── 4. COURTYARD ARCH — Arched border on ALL 4 edges with grand central gateway & diyas everywhere ──
    const wallStoneMat = new THREE.MeshStandardMaterial({ color: 0x8f5b38, roughness: 0.86, bumpMap: stoneBump, bumpScale: 0.03, flatShading: true });
    const wallCapMat = new THREE.MeshStandardMaterial({ color: 0xb67b4d, roughness: 0.72, bumpMap: stoneBump, bumpScale: 0.025, flatShading: true });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.32, metalness: 0.75, flatShading: true });
    buildVariedPerimeterWalls('archBorder', edges, wallDist, boardSpan, 0x8f5b38, 0xb67b4d, stoneBump, 0.86, 0.05);

    // Grand archway crowning the North opening
    const arch = new THREE.Group();
    arch.position.set(0, 0.02, -wallDist - 0.08);
    [-1.12, 1.12].forEach((ax) => {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.55, 8), wallStoneMat);
      shaft.position.set(ax, 1.28, 0);
      shaft.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.5), brassMat);
      cap.position.set(ax, 2.6, 0);
      arch.add(shaft, cap);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.34, 0.44), wallCapMat);
    lintel.position.set(0, 2.86, 0);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 4), brassMat);
    crest.position.set(0, 3.24, 0);
    crest.rotation.y = Math.PI / 4;
    arch.add(lintel, crest);
    edges.N.add(arch);

    // Diyas spread along all 4 archway edges
    [-2.0, 2.0].forEach((dx, i) => {
      addDiya(edges.N, animItems, glowTex, dx, 0.78, -wallDist, i);
      addDiya(edges.S, animItems, glowTex, dx, 0.66, wallDist, i + 4);
    });
    [-2.0, 2.0].forEach((dz, i) => {
      addDiya(edges.W, animItems, glowTex, -wallDist, 0.66, dz, i + 8);
      addDiya(edges.E, animItems, glowTex, wallDist, 0.66, dz, i + 12);
    });
  } else if (level === 5) {
    // ── 5. TWIN LANTERNS — Recessed pavilion wall + freestanding marble pillars & balanced braziers on all sides ──
    buildVariedPerimeterWalls('recessedPillars', edges, wallDist, boardSpan, 0x7b7690, 0xd4d0de, stoneBump, 0.54, 0.16);
    addBrazier(edges.N, animItems, glowTex, -2.0, 0.02, -wallDist - 0.1, 1.12, 0xff9f1c, true, 0);
    addBrazier(edges.N, animItems, glowTex, 2.0, 0.02, -wallDist - 0.1, 1.12, 0xff9f1c, true, 1.8);
    addBrazier(edges.S, animItems, glowTex, 0, 0.02, wallDist + 0.55, 0.92, 0xffb347, false, 3.1);
    [-1.6, 1.6].forEach((lx, i) => {
      const l = createLanternPillar(2.6, false);
      l.position.set(i === 0 ? -wallDist - 0.65 : wallDist + 0.65, -0.52, 0);
      edges[i === 0 ? 'W' : 'E'].add(l);
      const h = makeSprite(glowTex, 0xffcf70, 2.2, 0.72);
      h.position.set(i === 0 ? -wallDist - 0.65 : wallDist + 0.65, 2.15, 0);
      edges[i === 0 ? 'W' : 'E'].add(h);
      animItems.push({ kind: 'halo', obj: h, baseVal: 2.2, phase: i * 1.6, speed: 5.5, amp: 0.24 });
    });
  } else if (level === 6) {
    // ── 6. SPICE PANTRY — Side alley pantry walls w/ spice shelves on West/East/North & burlap sacks on South corners ──
    buildVariedPerimeterWalls('sideAlleys', edges, wallDist, boardSpan, 0x452614, 0x6e4023, stoneBump, 0.88, 0.04);
    addSpiceShelf(edges.N, 0, -wallDist - 0.35, 0);
    addSpiceShelf(edges.W, -wallDist - 0.4, -0.9, Math.PI / 2);
    addSpiceShelf(edges.E, wallDist + 0.4, 0.9, -Math.PI / 2);

    addGrainSack(edges.S, -2.5, -0.52, wallDist + 0.45, 1.1, 0xc29558);
    addGrainSack(edges.S, 2.5, -0.52, wallDist + 0.45, 1.05, 0xa87c45);
    addGrainSack(edges.N, -2.4, -0.52, -wallDist - 0.4, 0.95, 0x9c6e3d);
    addGrainSack(edges.E, wallDist + 0.52, -0.52, -1.7, 1.05, 0xc29558);
    [-1.8, 1.8].forEach((dx, i) => addDiya(edges.N, animItems, glowTex, dx, 0.42, -wallDist, i));
    addDiya(edges.W, animItems, glowTex, -wallDist, 1.02, 1.5, 2.4);
    addDiya(edges.E, animItems, glowTex, wallDist, 1.02, -1.5, 3.6);
  } else if (level === 7) {
    // ── 7. PILLAR CROSSING — Recessed north wall + glowing ringed pillars encircling all 4 edges ──
    buildVariedPerimeterWalls('recessedPillars', edges, wallDist, boardSpan, 0x4a4063, 0x6d618a, stoneBump, 0.68, 0.14);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
      roughness: 0.28,
      metalness: 0.85,
    });
    (['N', 'S', 'E', 'W'] as WallEdge[]).forEach((edge) => {
      const sign = edge === 'N' || edge === 'W' ? -1 : 1;
      const isNS = edge === 'N' || edge === 'S';
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.042, 6, 12), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(isNS ? 0.78 : sign * (wallDist + 0.28), 1.15, isNS ? sign * (wallDist + 0.28) : -0.78);
      edges[edge].add(ring);
    });
    [-1.5, 1.5].forEach((dx, i) => addDiya(edges.N, animItems, glowTex, dx, 0.92, -wallDist - 0.55, i, 0xc084fc));
    addDiya(edges.S, animItems, glowTex, 0, 1.72, wallDist + 0.28, 2.2, 0xc084fc);
  } else if (level === 8) {
    // ── 8. MIDNIGHT CLOISTER — Arched moonlit slate openings on all 4 edges & cool cyan braziers ──
    buildVariedPerimeterWalls('archBorder', edges, wallDist, boardSpan, 0x364761, 0x7c93b5, stoneBump, 0.48, 0.24);
    addBrazier(edges.W, animItems, glowTex, -wallDist - 0.55, 0.02, -1.8, 0.95, 0x38bdf8, true, 0);
    addBrazier(edges.E, animItems, glowTex, wallDist + 0.55, 0.02, 1.8, 0.95, 0x38bdf8, true, 1.6);
    addDiya(edges.N, animItems, glowTex, 0, 0.78, -wallDist - 0.35, 0.8, 0x7dd3fc);
    addDiya(edges.S, animItems, glowTex, -1.9, 0.66, wallDist, 2.0, 0x7dd3fc);
    addDiya(edges.S, animItems, glowTex, 1.9, 0.66, wallDist, 3.1, 0x7dd3fc);
  } else if (level === 9) {
    // ── 9. ROYAL STORE — Recessed treasury wall + gilded freestanding pillars & velvet chests on all 4 edges ──
    buildVariedPerimeterWalls('recessedPillars', edges, wallDist, boardSpan, 0x5c1830, 0xfbbf24, stoneBump, 0.42, 0.28);
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.22, metalness: 0.9, flatShading: true });
    const addChest = (edge: WallEdge, cx: number, cz: number, rotY = 0) => {
      const c = new THREE.Group();
      c.position.set(cx, 0.02, cz);
      c.rotation.y = rotY;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.55, 0.58),
        new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.52, metalness: 0.25, flatShading: true })
      );
      box.position.y = 0.275;
      box.castShadow = true;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.1, 0.62), goldMat);
      band.position.y = 0.48;
      c.add(box, band);
      edges[edge].add(c);
    };
    addChest('N', -1.5, -wallDist - 0.1, 0);
    addChest('E', wallDist + 0.85, -1.2, -Math.PI / 2);
    addChest('W', -wallDist - 0.85, 1.2, Math.PI / 2);
    addBrazier(edges.N, animItems, glowTex, 1.8, 0.02, -wallDist - 0.05, 1.0, 0xfbbf24, true, 0.5);
    addBrazier(edges.S, animItems, glowTex, -1.8, 0.02, wallDist + 0.6, 0.95, 0xfbbf24, false, 2.0);
  } else {
    // ── 10. GRAND DARBAR MAZE — Full arched gold-trimmed hall with grand North canopy & corner braziers on all 4 sides ──
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfcd34d, roughness: 0.2, metalness: 0.92, emissive: 0xb45309, emissiveIntensity: 0.22, flatShading: true });
    const crimson = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.68, flatShading: true });
    buildVariedPerimeterWalls('archBorder', edges, wallDist, boardSpan, 0x20152b, 0xfcd34d, stoneBump, 0.34, 0.36);

    const canopy = new THREE.Group();
    canopy.position.set(0, 0.02, -wallDist - 0.25);
    [-2.1, 2.1].forEach((ax) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.6, 8), goldMat);
      col.position.set(ax, 1.8, 0);
      col.castShadow = true;
      canopy.add(col);
    });
    const header = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.38, 0.52), goldMat);
    header.position.set(0, 3.85, 0);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.8, 4), goldMat);
    spire.position.set(0, 4.4, 0);
    spire.rotation.y = Math.PI / 4;
    [-1.4, 0, 1.4].forEach((bx) => {
      const drape = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.15, 0.08), crimson);
      drape.position.set(bx, 3.12, 0.26);
      canopy.add(drape);
    });
    canopy.add(header, spire);
    edges.N.add(canopy);

    addBrazier(edges.W, animItems, glowTex, -wallDist - 0.6, 0.02, -1.8, 1.15, 0xff8c1a, true, 0);
    addBrazier(edges.E, animItems, glowTex, wallDist + 0.6, 0.02, -1.8, 1.15, 0xff8c1a, true, 1.2);
    addBrazier(edges.S, animItems, glowTex, -2.1, 0.02, wallDist + 0.55, 0.95, 0xffa726, false, 2.4);
    addBrazier(edges.S, animItems, glowTex, 2.1, 0.02, wallDist + 0.55, 0.95, 0xffa726, false, 3.6);
  }

  // Register unique material refs per edge for smooth camera-aware fading
  fadeEntries.forEach((entry) => {
    collectFadeMaterials(edges[entry.edge], entry);
  });

  return { group, animItems, fadeEntries };
}

// ── Playable Tile Obstacles Matched to Each Room's Theme ──────────────────────

export function createThemedObstacle(level: number, kind: 'pillar' | 'pots'): THREE.Group {
  if (level === 4) {
    return kind === 'pillar' ? createSandstonePillarProp() : createClayWaterPotProp();
  }

  const g = new THREE.Group();

  if (level === 1) {
    // Veranda: carved timber post / terracotta fern planter
    if (kind === 'pillar') {
      const wood = new THREE.MeshStandardMaterial({ color: 0x7c4424, roughness: 0.82, flatShading: true });
      const brass = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.34, metalness: 0.72, flatShading: true });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.2, 0.68), brass);
      base.position.y = 0.1;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.96, 0.42), wood);
      post.position.y = 0.68;
      post.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.62), brass);
      cap.position.y = 1.22;
      g.add(base, post, cap);
    } else {
      const terra = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.72, flatShading: true });
      const leaf = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.76, flatShading: true });
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.2, 0.46, 8), terra);
      pot.position.y = 0.23;
      pot.castShadow = true;
      const foliage = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 0), leaf);
      foliage.position.y = 0.62;
      foliage.scale.set(1.15, 0.82, 1.15);
      foliage.castShadow = true;
      g.add(pot, foliage);
    }
    return g;
  }

  if (level === 2) {
    // Garden: mossy rock cairn / flowering marigold shrub
    if (kind === 'pillar') {
      const rock = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.92, flatShading: true });
      const moss = new THREE.MeshStandardMaterial({ color: 0x3f7a44, roughness: 0.9, flatShading: true });
      const r1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), rock);
      r1.scale.set(1.1, 0.75, 1.05);
      r1.position.y = 0.28;
      r1.castShadow = true;
      const r2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), moss);
      r2.position.set(0.05, 0.64, -0.04);
      r2.castShadow = true;
      g.add(r1, r2);
    } else {
      const bush = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.38, 0),
        new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.86, flatShading: true })
      );
      bush.position.y = 0.32;
      bush.scale.set(1.12, 0.85, 1.12);
      bush.castShadow = true;
      g.add(bush);
      const bloomMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.25, flatShading: true });
      [[0.22, 0.48, 0.16], [-0.2, 0.52, -0.1], [0.02, 0.66, 0.08]].forEach(([x, y, z]) => {
        const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.085, 0), bloomMat);
        b.position.set(x, y, z);
        g.add(b);
      });
    }
    return g;
  }

  if (level === 3) {
    // Yashoda's Kitchen: timber kitchen pillar / shiny stacked copper handi pots
    if (kind === 'pillar') {
      const wood = new THREE.MeshStandardMaterial({ color: 0x6b3a1e, roughness: 0.85, flatShading: true });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.68), new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.78, flatShading: true }));
      base.position.y = 0.11;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.94, 6), wood);
      shaft.position.y = 0.68;
      shaft.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.62), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.32, metalness: 0.72, flatShading: true }));
      cap.position.y = 1.22;
      g.add(base, shaft, cap);
    } else {
      const copper = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.26, metalness: 0.85, flatShading: true });
      const brass = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.24, metalness: 0.88, flatShading: true });
      const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.32, 9, 8), copper);
      p1.position.y = 0.27;
      p1.scale.set(1.08, 0.85, 1.08);
      p1.castShadow = true;
      const rim1 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 5, 10), brass);
      rim1.rotation.x = Math.PI / 2;
      rim1.position.y = 0.52;
      const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.21, 8, 7), brass);
      p2.position.y = 0.7;
      p2.castShadow = true;
      g.add(p1, rim1, p2);
    }
    return g;
  }

  if (level === 5) {
    // Twin Lanterns: fluted marble pillar / glowing brass urn brazier
    if (kind === 'pillar') {
      const marble = new THREE.MeshStandardMaterial({ color: 0xd4d0de, roughness: 0.45, metalness: 0.16, flatShading: true });
      const gold = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.26, metalness: 0.84, flatShading: true });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.7), marble);
      base.position.y = 0.1;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.26, 0.94, 8), marble);
      col.position.y = 0.67;
      col.castShadow = true;
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 5, 10), gold);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.72;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.68), gold);
      cap.position.y = 1.2;
      g.add(base, col, band, cap);
    } else {
      const brass = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.82, flatShading: true });
      const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.16, 0.56, 8), brass);
      urn.position.y = 0.28;
      urn.castShadow = true;
      const ember = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 0),
        new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffa726, emissiveIntensity: 2.2 })
      );
      ember.position.y = 0.68;
      g.add(urn, ember);
    }
    return g;
  }

  if (level === 6) {
    // Spice Pantry: wooden crate stack / burlap grain sack & colorful spice jar
    if (kind === 'pillar') {
      const crateMat = new THREE.MeshStandardMaterial({ color: 0x7a4826, roughness: 0.88, flatShading: true });
      const trimMat = new THREE.MeshStandardMaterial({ color: 0x45230f, roughness: 0.9, flatShading: true });
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.56, 0.7), crateMat);
      c1.position.y = 0.28;
      c1.castShadow = true;
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.54), crateMat);
      c2.position.y = 0.8;
      c2.rotation.y = 0.25;
      c2.castShadow = true;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.73, 0.08, 0.73), trimMat);
      band.position.y = 0.28;
      g.add(c1, c2, band);
    } else {
      addGrainSack(g, -0.06, 0, 0, 1.05, 0xc29558);
      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.14, 0.4, 7),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4, flatShading: true })
      );
      jar.position.set(0.24, 0.2, 0.12);
      jar.castShadow = true;
      g.add(jar);
    }
    return g;
  }

  if (level === 7) {
    // Pillar Crossing: dark carved temple pillar w/ glowing brass rings / weathered urn
    if (kind === 'pillar') {
      const stone = new THREE.MeshStandardMaterial({ color: 0x4b4168, roughness: 0.72, flatShading: true });
      const glowRing = new THREE.MeshStandardMaterial({ color: 0xfcd34d, emissive: 0xf59e0b, emissiveIntensity: 1.5, roughness: 0.25, metalness: 0.85 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.72), stone);
      base.position.y = 0.11;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.0, 8), stone);
      shaft.position.y = 0.72;
      shaft.castShadow = true;
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.036, 5, 10), glowRing);
      r1.rotation.x = Math.PI / 2;
      r1.position.y = 0.56;
      const r2 = r1.clone();
      r2.position.y = 0.96;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.68), stone);
      cap.position.y = 1.28;
      g.add(base, shaft, r1, r2, cap);
    } else {
      const urn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.16, 0.62, 8),
        new THREE.MeshStandardMaterial({ color: 0x6d5f8c, roughness: 0.68, flatShading: true })
      );
      urn.position.y = 0.31;
      urn.castShadow = true;
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.23, 0.03, 5, 10),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.82, roughness: 0.28 })
      );
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.52;
      g.add(urn, band);
    }
    return g;
  }

  if (level === 8) {
    // Midnight Cloister: silver slate column / glowing cyan crystal stand
    if (kind === 'pillar') {
      const slate = new THREE.MeshStandardMaterial({ color: 0x566985, roughness: 0.44, metalness: 0.3, flatShading: true });
      const silver = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.65, flatShading: true });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.2, 0.68), slate);
      base.position.y = 0.1;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.0, 8), silver);
      shaft.position.y = 0.7;
      shaft.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.68), slate);
      cap.position.y = 1.26;
      g.add(base, shaft, cap);
    } else {
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.28, 0.34, 6),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.35, flatShading: true })
      );
      ped.position.y = 0.17;
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 1.8, roughness: 0.18 })
      );
      crystal.scale.set(0.85, 1.35, 0.85);
      crystal.position.y = 0.62;
      g.add(ped, crystal);
    }
    return g;
  }

  if (level === 9) {
    // Royal Store: gilded marble column / ornate golden kalash & jeweled chest
    const gold = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.22, metalness: 0.88, flatShading: true });
    const burg = new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.45, metalness: 0.2, flatShading: true });
    if (kind === 'pillar') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.7), burg);
      base.position.y = 0.11;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.98, 8), gold);
      shaft.position.y = 0.7;
      shaft.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.68), burg);
      cap.position.y = 1.26;
      g.add(base, shaft, cap);
    } else {
      const pot = new THREE.Mesh(new THREE.SphereGeometry(0.28, 9, 8), gold);
      pot.position.y = 0.28;
      pot.castShadow = true;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.18, 8), gold);
      neck.position.y = 0.56;
      const jewel = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.1, 0),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 1.5 })
      );
      jewel.position.y = 0.72;
      g.add(pot, neck, jewel);
    }
    return g;
  }

  // Level 10: Grand Darbar Maze — obsidian & gold ceremonial pillar / crimson-gold incense urn
  const obsidian = new THREE.MeshStandardMaterial({ color: 0x261733, roughness: 0.3, metalness: 0.38, flatShading: true });
  const gold = new THREE.MeshStandardMaterial({ color: 0xfcd34d, roughness: 0.2, metalness: 0.92, emissive: 0xb45309, emissiveIntensity: 0.28, flatShading: true });
  const crimson = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.62, flatShading: true });
  if (kind === 'pillar') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.22, 0.74), gold);
    base.position.y = 0.11;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.06, 8), obsidian);
    shaft.position.y = 0.74;
    shaft.castShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 5, 10), gold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.85;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.18, 0.72), gold);
    cap.position.y = 1.34;
    g.add(base, shaft, ring, cap);
  } else {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.26, 8), crimson);
    base.position.y = 0.13;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.18, 0.32, 8), gold);
    bowl.position.y = 0.42;
    bowl.castShadow = true;
    const glow = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xf59e0b, emissiveIntensity: 2.5 })
    );
    glow.position.y = 0.7;
    g.add(base, bowl, glow);
  }
  return g;
}
