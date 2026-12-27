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

function addParapet(
  group: THREE.Group,
  wallDist: number,
  boardSpan: number,
  wallMat: THREE.Material,
  capMat: THREE.Material,
  sideH = 0.62,
  backH = 0.72
): void {
  const addWall = (x: number, z: number, w: number, d: number, h: number) => {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    body.position.set(x, h / 2 - 0.02, z);
    body.castShadow = true;
    body.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.1, d + 0.08), capMat);
    cap.position.set(x, h + 0.03, z);
    cap.castShadow = true;
    cap.receiveShadow = true;
    group.add(body, cap);
  };
  addWall(-wallDist, 0, 0.28, boardSpan + 0.56, sideH);
  addWall(wallDist, 0, 0.28, boardSpan + 0.56, sideH);
  addWall(0, -wallDist, boardSpan + 0.56, 0.28, backH);
  addWall(0, wallDist, boardSpan + 0.56, 0.22, 0.14);
}

// ── Main Per-Level Perimeter Environment Builder ───────────────────────────────

export function buildThemeEnvironment(
  level: number,
  boardSpan: number,
  glowTex: THREE.Texture,
  stoneBump: THREE.Texture
): { group: THREE.Group; animItems: ThemeAnimItem[] } {
  const group = new THREE.Group();
  const animItems: ThemeAnimItem[] = [];
  const wallDist = boardSpan / 2 + 0.24;

  // Common perimeter stone materials using shared bump map (never disposed on swap)
  const stoneMat = (hex: number, rough = 0.86, metal = 0.05) =>
    new THREE.MeshStandardMaterial({
      color: hex,
      roughness: rough,
      metalness: metal,
      bumpMap: stoneBump,
      bumpScale: 0.03,
      flatShading: true,
    });

  if (level === 1) {
    // ── 1. VERANDA SNEAK — Carved wooden balustrade, beams, hanging plants ──
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6f3e22, roughness: 0.86, flatShading: true });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x9b5a34, roughness: 0.72, flatShading: true });

    const addBalustrade = (x: number, z: number, len: number, alongX: boolean) => {
      const topRail = new THREE.Mesh(
        new THREE.BoxGeometry(alongX ? len : 0.16, 0.1, alongX ? 0.16 : len),
        railMat
      );
      topRail.position.set(x, 0.72, z);
      topRail.castShadow = true;
      const botRail = new THREE.Mesh(
        new THREE.BoxGeometry(alongX ? len : 0.18, 0.12, alongX ? 0.18 : len),
        woodMat
      );
      botRail.position.set(x, 0.08, z);
      group.add(topRail, botRail);
      const count = Math.floor(len / 0.62);
      for (let i = 0; i <= count; i++) {
        const off = -len / 2 + (i / count) * len;
        const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.06, 0.62, 6), railMat);
        bal.position.set(alongX ? x + off : x, 0.4, alongX ? z : z + off);
        bal.castShadow = true;
        group.add(bal);
      }
    };
    addBalustrade(0, -wallDist, boardSpan + 0.56, true);
    addBalustrade(-wallDist, 0, boardSpan + 0.56, false);
    addBalustrade(wallDist, 0, boardSpan + 0.56, false);

    // Overhead rear wooden beam holding hanging potted plants
    const beam = new THREE.Mesh(new THREE.BoxGeometry(boardSpan + 1.2, 0.22, 0.24), woodMat);
    beam.position.set(0, 2.95, -wallDist);
    beam.castShadow = true;
    group.add(beam);
    [-2.4, 2.4].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.95, 0.26), woodMat);
      col.position.set(px, 1.47, -wallDist);
      col.castShadow = true;
      group.add(col);
    });
    [-1.6, 0, 1.6].forEach((px, i) => {
      addHangingPlanter(group, animItems, px, 2.86, -wallDist + 0.14, i * 1.4);
      addDiya(group, animItems, glowTex, px, 0.8, -wallDist, i * 1.1);
    });
    [-1.5, 1.5].forEach((pz, i) => {
      addDiya(group, animItems, glowTex, -wallDist, 0.8, pz, i + 4);
      addDiya(group, animItems, glowTex, wallDist, 0.8, pz, i + 7);
    });
  } else if (level === 2) {
    // ── 2. GARDEN EDGE — Wooden fence, flowering marigold beds, low-poly trees ──
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.92, flatShading: true });
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x1e5c31, roughness: 0.88, flatShading: true });
    const flowerColors = [0xf97316, 0xfacc15, 0xf43f5e, 0xfb923c];

    // Rustic fence posts & rails along back & sides
    const addFence = (x: number, z: number, len: number, alongX: boolean) => {
      const rail1 = new THREE.Mesh(
        new THREE.BoxGeometry(alongX ? len : 0.08, 0.08, alongX ? 0.08 : len),
        fenceMat
      );
      rail1.position.set(x, 0.56, z);
      const rail2 = rail1.clone();
      rail2.position.y = 0.28;
      group.add(rail1, rail2);
      const posts = 6;
      for (let i = 0; i <= posts; i++) {
        const off = -len / 2 + (i / posts) * len;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.14), fenceMat);
        post.position.set(alongX ? x + off : x, 0.37, alongX ? z : z + off);
        post.castShadow = true;
        group.add(post);
      }
    };
    addFence(0, -wallDist - 0.15, boardSpan + 1.0, true);
    addFence(-wallDist - 0.15, 0, boardSpan + 0.9, false);
    addFence(wallDist + 0.15, 0, boardSpan + 0.9, false);

    // Flowering bushes & marigold beds around perimeter
    const addBush = (bx: number, bz: number, s = 1, fIdx = 0) => {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 * s, 0), bushMat);
      b.position.set(bx, 0.14 * s, bz);
      b.scale.set(1.2, 0.75, 1.1);
      b.castShadow = true;
      group.add(b);
      for (let k = 0; k < 3; k++) {
        const fl = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.09 * s, 0),
          new THREE.MeshStandardMaterial({
            color: flowerColors[(fIdx + k) % flowerColors.length],
            emissive: flowerColors[(fIdx + k) % flowerColors.length],
            emissiveIntensity: 0.22,
            flatShading: true,
          })
        );
        const a = (k / 3) * Math.PI * 2 + fIdx;
        fl.position.set(bx + Math.cos(a) * 0.22 * s, 0.32 * s, bz + Math.sin(a) * 0.2 * s);
        group.add(fl);
      }
    };
    [-2.5, -1.3, 0, 1.3, 2.5].forEach((bx, i) => addBush(bx, -wallDist - 0.65, 1.05, i));
    [-2.1, -0.7, 0.7, 2.1].forEach((bz, i) => {
      addBush(-wallDist - 0.65, bz, 0.95, i + 2);
      addBush(wallDist + 0.65, bz, 0.95, i + 4);
    });

    // Small leafy courtyard trees framing the outer horizon
    addLowPolyTree(group, animItems, -4.6, -4.4, 1.2, 0.2);
    addLowPolyTree(group, animItems, -1.8, -5.2, 1.0, 1.5);
    addLowPolyTree(group, animItems, 1.8, -5.1, 1.05, 2.6);
    addLowPolyTree(group, animItems, 4.7, -4.2, 1.25, 3.8);
    addLowPolyTree(group, animItems, -5.2, -1.2, 0.95, 4.5);
    addLowPolyTree(group, animItems, 5.2, -1.4, 0.95, 5.2);
  } else if (level === 3) {
    // ── 3. YASHODA'S WATCH (Kitchen) — Mud chulha stove w/ ember fire, stacked pots & spice shelves ──
    addParapet(group, wallDist, boardSpan, stoneMat(0x8c4f33), stoneMat(0xb8764c), 0.7, 0.95);
    addSpiceShelf(group, -2.05, -wallDist - 0.35, 0);
    addSpiceShelf(group, 2.05, -wallDist - 0.35, 0);

    // Traditional low-poly mud stove (chulha) glowing in rear-center alcove
    const chulha = new THREE.Group();
    chulha.position.set(0, 0.02, -wallDist - 0.55);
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
    const fireLight = new THREE.PointLight(0xff7722, 6.5, 9.5, 1.5);
    fireLight.position.set(0, 0.55, 0.75);
    // Copper handi simmering atop the chulha
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.82, flatShading: true });
    const topPot = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), copperMat);
    topPot.scale.set(1.1, 0.78, 1.1);
    topPot.position.set(0, 0.86, 0);
    topPot.castShadow = true;
    chulha.add(body, archFire, emberHalo, fireLight, topPot);
    group.add(chulha);
    animItems.push({ kind: 'halo', obj: emberHalo, baseVal: 2.2, phase: 0.3, speed: 7.5, amp: 0.32 });
    animItems.push({ kind: 'emberLight', obj: fireLight, baseVal: 6.5, phase: 0.3, speed: 7.2, amp: 1.4 });

    // Stacked brass & copper pots flanking the sides
    [
      [-wallDist - 0.5, -1.6],
      [-wallDist - 0.5, 1.5],
      [wallDist + 0.5, -1.4],
      [wallDist + 0.5, 1.6],
    ].forEach(([px, pz], i) => {
      const pot = createClayWaterPotProp();
      pot.position.set(px, -0.55, pz);
      pot.scale.setScalar(1.25 + (i % 2) * 0.2);
      group.add(pot);
    });
    [-1.4, -0.45, 0.45, 1.4].forEach((dx, i) => addDiya(group, animItems, glowTex, dx, 1.04, -wallDist, i));
  } else if (level === 4) {
    // ── 4. COURTYARD ARCH — Classic Vrindavan sandstone parapet, grand archway & diyas ──
    const wallStoneMat = stoneMat(0x8f5b38, 0.86, 0.05);
    const wallCapMat = stoneMat(0xb67b4d, 0.74, 0.08);
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.32, metalness: 0.75, flatShading: true });
    addParapet(group, wallDist, boardSpan, wallStoneMat, wallCapMat, 0.62, 0.72);
    for (let i = -2; i <= 2; i++) {
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.22), wallCapMat);
      merlon.position.set(i * 1.18, 0.88, -wallDist);
      merlon.castShadow = true;
      group.add(merlon);
    }
    const arch = new THREE.Group();
    arch.position.set(0, 0.02, -wallDist - 0.08);
    [-2.15, 2.15].forEach((ax) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.3, 0.58), wallCapMat);
      base.position.set(ax, 0.15, 0);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.55, 8), wallStoneMat);
      shaft.position.set(ax, 1.56, 0);
      shaft.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.2, 0.54), brassMat);
      cap.position.set(ax, 2.9, 0);
      arch.add(base, shaft, cap);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.34, 0.44), wallCapMat);
    lintel.position.set(0, 3.16, 0);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(5.26, 0.08, 0.5), brassMat);
    trim.position.set(0, 3.37, 0);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.48, 4), brassMat);
    crest.position.set(0, 3.65, 0);
    crest.rotation.y = Math.PI / 4;
    arch.add(lintel, trim, crest);
    group.add(arch);
    [-1.4, -0.45, 0.45, 1.4].forEach((dx, i) => addDiya(group, animItems, glowTex, dx, 0.84, -wallDist, i));
    [-1.8, 0, 1.8].forEach((dz, i) => {
      addDiya(group, animItems, glowTex, -wallDist, 0.74, dz, i + 4);
      addDiya(group, animItems, glowTex, wallDist, 0.74, dz, i + 8);
    });
    [-1.2, 1.2].forEach((dx, i) => addDiya(group, animItems, glowTex, dx, 3.45, -wallDist - 0.04, i + 12));
  } else if (level === 5) {
    // ── 5. TWIN LANTERNS — Symmetrical marble/sandstone pillars & dual flaming braziers ──
    const marbleMat = stoneMat(0xd4d0de, 0.48, 0.14);
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.86, flatShading: true });
    addParapet(group, wallDist, boardSpan, stoneMat(0x6e6a82, 0.58, 0.14), marbleMat, 0.5, 0.6);

    // Symmetrical flanking grand pillars
    [-wallDist - 0.55, wallDist + 0.55].forEach((px) => {
      [-2.0, 0.4].forEach((pz) => {
        const col = new THREE.Group();
        col.position.set(px, -0.55, pz);
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.35, 0.75), marbleMat);
        base.position.y = 0.175;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.2, 10), marbleMat);
        shaft.position.y = 1.95;
        shaft.castShadow = true;
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 6, 12), goldMat);
        band.rotation.x = Math.PI / 2;
        band.position.y = 2.6;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.72), goldMat);
        cap.position.y = 3.65;
        col.add(base, shaft, band, cap);
        group.add(col);
      });
    });

    // Twin flaming grand braziers casting balanced warm shadows
    addBrazier(group, animItems, glowTex, -2.0, 0.02, -wallDist - 0.55, 1.15, 0xff9f1c, true, 0);
    addBrazier(group, animItems, glowTex, 2.0, 0.02, -wallDist - 0.55, 1.15, 0xff9f1c, true, 1.8);
    // Twin overhead hanging lanterns behind center
    [-1.2, 1.2].forEach((lx, i) => {
      const l = createLanternPillar(2.9, false);
      l.position.set(lx, -0.52, -wallDist - 0.5);
      group.add(l);
      const h = makeSprite(glowTex, 0xffcf70, 2.6, 0.8);
      h.position.set(lx, 2.25, -wallDist - 0.5);
      group.add(h);
      animItems.push({ kind: 'halo', obj: h, baseVal: 2.6, phase: i * 1.6, speed: 5.5, amp: 0.28 });
    });
  } else if (level === 6) {
    // ── 6. SPICE PANTRY — Dark wood racks packed w/ colorful spice jars, chili bundles & burlap sacks ──
    const woodWall = new THREE.MeshStandardMaterial({ color: 0x452614, roughness: 0.9, flatShading: true });
    const woodTrim = new THREE.MeshStandardMaterial({ color: 0x6e4023, roughness: 0.82, flatShading: true });
    addParapet(group, wallDist, boardSpan, woodWall, woodTrim, 0.52, 0.85);

    addSpiceShelf(group, -2.2, -wallDist - 0.3, 0);
    addSpiceShelf(group, 0, -wallDist - 0.3, 0);
    addSpiceShelf(group, 2.2, -wallDist - 0.3, 0);
    addSpiceShelf(group, -wallDist - 0.35, -1.2, Math.PI / 2);
    addSpiceShelf(group, wallDist + 0.35, -1.2, -Math.PI / 2);

    // Burlap grain sacks stacked in corners
    addGrainSack(group, -wallDist - 0.55, -0.52, 1.8, 1.15, 0xc29558);
    addGrainSack(group, -wallDist - 0.5, -0.52, 2.4, 0.95, 0xa87c45);
    addGrainSack(group, wallDist + 0.55, -0.52, 1.8, 1.15, 0xc29558);
    addGrainSack(group, wallDist + 0.5, -0.52, 2.4, 0.95, 0x9c6e3d);

    // Hanging red chili & garlic bundles on rear beam
    const beam = new THREE.Mesh(new THREE.BoxGeometry(boardSpan + 1.4, 0.18, 0.22), woodTrim);
    beam.position.set(0, 2.8, -wallDist);
    group.add(beam);
    [-1.4, 0, 1.4].forEach((cx, i) => {
      const bundle = new THREE.Group();
      bundle.position.set(cx, 2.7, -wallDist + 0.18);
      for (let k = 0; k < 5; k++) {
        const isGarlic = i === 1;
        const item = new THREE.Mesh(
          isGarlic ? new THREE.SphereGeometry(0.08, 6, 6) : new THREE.ConeGeometry(0.055, 0.28, 5),
          new THREE.MeshStandardMaterial({
            color: isGarlic ? 0xfff5e4 : 0xdc2626,
            roughness: 0.58,
            flatShading: true,
          })
        );
        if (!isGarlic) item.rotation.x = Math.PI;
        item.position.set((k - 2) * 0.08, -0.18 - (k % 2) * 0.12, (k % 2) * 0.04);
        bundle.add(item);
      }
      group.add(bundle);
      animItems.push({ kind: 'sway', obj: bundle, baseVal: 0, phase: i * 1.3, speed: 2.1, amp: 0.05 });
    });
    [-2.0, 2.0].forEach((dx, i) => addDiya(group, animItems, glowTex, dx, 0.95, -wallDist, i));
  } else if (level === 7) {
    // ── 7. PILLAR CROSSING — Dark carved stone pillars w/ glowing brass rings & violet-indigo mist ──
    const darkStone = stoneMat(0x4a4063, 0.72, 0.14);
    const capStone = stoneMat(0x6d618a, 0.6, 0.18);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
      roughness: 0.28,
      metalness: 0.85,
    });
    addParapet(group, wallDist, boardSpan, darkStone, capStone, 0.65, 0.85);

    const pillarCoords = [
      [-wallDist - 0.6, -2.5],
      [-1.8, -wallDist - 0.65],
      [0, -wallDist - 0.65],
      [1.8, -wallDist - 0.65],
      [wallDist + 0.6, -2.5],
      [-wallDist - 0.6, 0.6],
      [wallDist + 0.6, 0.6],
    ];
    pillarCoords.forEach(([px, pz], i) => {
      const p = new THREE.Group();
      p.position.set(px, -0.55, pz);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 3.2 + (i % 2) * 0.5, 8), darkStone);
      shaft.position.y = 1.6 + (i % 2) * 0.25;
      shaft.castShadow = true;
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.045, 6, 12), ringMat);
      ringA.rotation.x = Math.PI / 2;
      ringA.position.y = 1.4;
      const ringB = ringA.clone();
      ringB.position.y = 2.55;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.76), capStone);
      cap.position.y = 3.25 + (i % 2) * 0.5;
      p.add(shaft, ringA, ringB, cap);
      group.add(p);
    });
    [-1.2, 1.2].forEach((dx, i) => addDiya(group, animItems, glowTex, dx, 0.95, -wallDist, i, 0xc084fc));
  } else if (level === 8) {
    // ── 8. MIDNIGHT CLOISTER — Silver moonlit slate colonnade & serene cyan-blue lanterns ──
    const slate = stoneMat(0x364761, 0.5, 0.22);
    const silver = stoneMat(0x7c93b5, 0.38, 0.45);
    addParapet(group, wallDist, boardSpan, slate, silver, 0.55, 0.68);

    // Repeating arched colonnade along the rear wall
    for (let i = -2; i <= 2; i++) {
      const ax = i * 1.45;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.85, 8), silver);
      col.position.set(ax, 1.42, -wallDist - 0.35);
      col.castShadow = true;
      group.add(col);
      if (i < 2) {
        const archTop = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.12, 6, 14, Math.PI), silver);
        archTop.position.set(ax + 0.72, 2.78, -wallDist - 0.35);
        group.add(archTop);
      }
    }
    [-2.4, 2.4].forEach((bx, i) => addBrazier(group, animItems, glowTex, bx, 0.02, -wallDist - 0.55, 1.0, 0x38bdf8, true, i * 1.4));
    [-1.45, 0, 1.45].forEach((dx, i) => addDiya(group, animItems, glowTex, dx, 0.78, -wallDist, i, 0x7dd3fc));
  } else if (level === 9) {
    // ── 9. ROYAL STORE — Burgundy/ivory marble treasury, gilded columns, kalash urns & chests ──
    const royalBurg = stoneMat(0x5c1830, 0.42, 0.22);
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.22, metalness: 0.9, flatShading: true });
    addParapet(group, wallDist, boardSpan, royalBurg, goldMat, 0.58, 0.78);

    // Gilded treasury columns & velvet chests around outer edge
    [-2.5, 0, 2.5].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 3.0, 8), goldMat);
      col.position.set(px, 1.5, -wallDist - 0.45);
      col.castShadow = true;
      group.add(col);
    });
    const addChest = (cx: number, cz: number, rotY = 0) => {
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
      const lock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.08), goldMat);
      lock.position.set(0, 0.4, 0.3);
      c.add(box, band, lock);
      group.add(c);
    };
    addChest(-1.25, -wallDist - 0.5, 0);
    addChest(1.25, -wallDist - 0.5, 0);
    addBrazier(group, animItems, glowTex, -wallDist - 0.55, 0.02, -0.6, 1.05, 0xfbbf24, true, 0.5);
    addBrazier(group, animItems, glowTex, wallDist + 0.55, 0.02, -0.6, 1.05, 0xfbbf24, true, 2.0);
    [-1.6, -0.5, 0.5, 1.6].forEach((dx, i) => addDiya(group, animItems, glowTex, dx, 0.9, -wallDist, i));
  } else {
    // ── 10. GRAND DARBAR MAZE — Obsidian/gold palace hall, royal canopy arch, crimson drapes & braziers ──
    const obsidian = stoneMat(0x20152b, 0.32, 0.36);
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfcd34d, roughness: 0.2, metalness: 0.92, emissive: 0xb45309, emissiveIntensity: 0.22, flatShading: true });
    const crimson = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.68, flatShading: true });
    addParapet(group, wallDist, boardSpan, obsidian, goldMat, 0.68, 0.9);

    // Towering royal scalloped arch canopy framing the finale butter pot
    const canopy = new THREE.Group();
    canopy.position.set(0, 0.02, -wallDist - 0.28);
    [-2.75, -1.45, 1.45, 2.75].forEach((ax) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 3.8, 8), obsidian);
      col.position.set(ax, 1.9, 0);
      col.castShadow = true;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 6, 12), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(ax, 2.8, 0);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.24, 0.66), goldMat);
      cap.position.set(ax, 3.85, 0);
      canopy.add(col, ring, cap);
    });
    const header = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.42, 0.56), goldMat);
    header.position.set(0, 4.15, 0);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.95, 4), goldMat);
    spire.position.set(0, 4.82, 0);
    spire.rotation.y = Math.PI / 4;
    // Royal crimson draped banners
    [-2.1, 0, 2.1].forEach((bx) => {
      const drape = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.45, 0.08), crimson);
      drape.position.set(bx, 3.2, 0.28);
      canopy.add(drape);
    });
    canopy.add(header, spire);
    group.add(canopy);

    // 4 Grand Royal Fire Braziers lighting the darbar corners
    addBrazier(group, animItems, glowTex, -wallDist - 0.6, 0.02, -2.0, 1.25, 0xff8c1a, true, 0);
    addBrazier(group, animItems, glowTex, wallDist + 0.6, 0.02, -2.0, 1.25, 0xff8c1a, true, 1.2);
    addBrazier(group, animItems, glowTex, -wallDist - 0.6, 0.02, 1.8, 1.05, 0xffa726, false, 2.4);
    addBrazier(group, animItems, glowTex, wallDist + 0.6, 0.02, 1.8, 1.05, 0xffa726, false, 3.6);
    [-1.8, -0.6, 0.6, 1.8].forEach((dx, i) => addDiya(group, animItems, glowTex, dx, 1.0, -wallDist, i));
  }

  return { group, animItems };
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
