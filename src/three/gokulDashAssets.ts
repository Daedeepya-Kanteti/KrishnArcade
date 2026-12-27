// Stylized low-poly 3D assets, environment themes, and composite props
// for Gokul Dash 3D. Zero external models or textures.

import * as THREE from 'three';
import { createGuardModel, createMakhanPotModel } from './models';
import { getSurfaceTextures } from './pbrMaterials';

export type DashThemeId = 'veranda' | 'market' | 'banyan' | 'yamuna';

export interface DashThemeSpec {
  id: DashThemeId;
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
  roadColor: number;
  roadAltColor: number;
  curbColor: number;
  dividerColor: number;
  sideGroundColor: number;
  lanternColor: number;
  lanternHaloColor: number;
  isRiver: boolean;
}

export const DASH_THEMES: Record<DashThemeId, DashThemeSpec> = {
  veranda: {
    id: 'veranda',
    name: 'Veranda Lane',
    fogColor: 0x160e33,
    fogDensity: 0.021,
    exposure: 1.15,
    hemiSky: 0x7c8ff8,
    hemiGround: 0x5c2f1a,
    hemiIntensity: 0.56,
    moonColor: 0xffe0b2,
    moonIntensity: 1.55,
    rimColor: 0x2dd4bf,
    roadColor: 0x8f5634,
    roadAltColor: 0x7a4629,
    curbColor: 0xd99b52,
    dividerColor: 0xfcd34d,
    sideGroundColor: 0x261533,
    lanternColor: 0xffb74d,
    lanternHaloColor: 0xffc86b,
    isRiver: false,
  },
  market: {
    id: 'market',
    name: 'Market Street',
    fogColor: 0x1c1038,
    fogDensity: 0.02,
    exposure: 1.18,
    hemiSky: 0x9aa0ff,
    hemiGround: 0x6e311a,
    hemiIntensity: 0.55,
    moonColor: 0xffd28a,
    moonIntensity: 1.6,
    rimColor: 0xf97316,
    roadColor: 0x7d4c3b,
    roadAltColor: 0x683c2e,
    curbColor: 0xe6a145,
    dividerColor: 0xfde047,
    sideGroundColor: 0x2b1636,
    lanternColor: 0xff9f40,
    lanternHaloColor: 0xffbe63,
    isRiver: false,
  },
  banyan: {
    id: 'banyan',
    name: 'Banyan Path',
    fogColor: 0x0d182d,
    fogDensity: 0.022,
    exposure: 1.14,
    hemiSky: 0x6ba8ff,
    hemiGround: 0x1c3a2c,
    hemiIntensity: 0.52,
    moonColor: 0xdceeff,
    moonIntensity: 1.5,
    rimColor: 0x34d399,
    roadColor: 0x52594a,
    roadAltColor: 0x454c3f,
    curbColor: 0x8f8a6e,
    dividerColor: 0x5eead4,
    sideGroundColor: 0x132b22,
    lanternColor: 0xffc15e,
    lanternHaloColor: 0xfde68a,
    isRiver: false,
  },
  yamuna: {
    id: 'yamuna',
    name: 'Yamuna Bridge',
    fogColor: 0x0a1333,
    fogDensity: 0.019,
    exposure: 1.2,
    hemiSky: 0x8cc2ff,
    hemiGround: 0x183459,
    hemiIntensity: 0.58,
    moonColor: 0xe4f1ff,
    moonIntensity: 1.75,
    rimColor: 0x38bdf8,
    roadColor: 0x4b5b7a,
    roadAltColor: 0x3f4e6b,
    curbColor: 0xe0b458,
    dividerColor: 0x7dd3fc,
    sideGroundColor: 0x0b2952,
    lanternColor: 0x7dd3fc,
    lanternHaloColor: 0x93c5fd,
    isRiver: true,
  },
};

export function createBullockCartObstacle(): THREE.Group {
  const group = new THREE.Group();

  const woodTex = getSurfaceTextures('wood');
  const woodDark = new THREE.MeshStandardMaterial({
    color: 0x5c3317,
    roughness: 0.9,
    metalness: 0.04,
    bumpMap: woodTex.bumpMap,
    bumpScale: 0.032,
    roughnessMap: woodTex.roughnessMap,
  });
  const woodLight = new THREE.MeshStandardMaterial({
    color: 0x9a5b25,
    roughness: 0.84,
    metalness: 0.04,
    bumpMap: woodTex.bumpMap,
    bumpScale: 0.028,
    roughnessMap: woodTex.roughnessMap,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.38,
    metalness: 0.72,
    flatShading: true,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.82,
    metalness: 0.02,
    flatShading: true,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xd9462f,
    roughness: 0.72,
    flatShading: true,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.0,
    roughness: 0.25,
  });

  // Two spoked wheels (pivot y = 0)
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.14, 10);
  const rimGeo = new THREE.TorusGeometry(0.42, 0.045, 5, 10);
  [-0.78, 0.78].forEach((wx) => {
    const wheel = new THREE.Mesh(wheelGeo, woodDark);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.44, 0.05);
    wheel.castShadow = true;
    group.add(wheel);

    const rim = new THREE.Mesh(rimGeo, ironMat);
    rim.rotation.y = Math.PI / 2;
    rim.position.set(wx, 0.44, 0.05);
    group.add(rim);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 6), ironMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wx, 0.44, 0.05);
    group.add(hub);
  });

  // Axle & slatted cart bed
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.72, 6), ironMat);
  axle.rotation.z = Math.PI / 2;
  axle.position.set(0, 0.44, 0.05);
  group.add(axle);

  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.18, 1.78), woodLight);
  bed.position.set(0, 0.62, 0);
  bed.castShadow = true;
  bed.receiveShadow = true;
  group.add(bed);

  // Side rails
  [-0.64, 0.64].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 1.72), woodDark);
    rail.position.set(rx, 0.86, 0);
    rail.castShadow = true;
    group.add(rail);
  });

  // Arched festival cloth canopy (signals non-jumpable high obstacle)
  const canopy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.76, 1.66, 8, 1, false, 0, Math.PI),
    canopyMat
  );
  canopy.rotation.z = Math.PI / 2;
  canopy.rotation.y = Math.PI / 2;
  canopy.position.set(0, 1.0, 0.02);
  canopy.scale.set(1.0, 1.0, 0.96);
  canopy.castShadow = true;
  group.add(canopy);

  // Decorative saffron/crimson band across canopy
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.775, 0.775, 0.28, 8, 1, false, 0, Math.PI),
    stripeMat
  );
  band.rotation.z = Math.PI / 2;
  band.rotation.y = Math.PI / 2;
  band.position.set(0, 1.0, 0.02);
  band.scale.set(1.0, 1.0, 0.96);
  group.add(band);

  // Bamboo yoke poles facing +Z toward approaching Krishna
  [-0.28, 0.28].forEach((px) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.95, 5), woodDark);
    pole.rotation.x = Math.PI / 2 + 0.14;
    pole.position.set(px, 0.56, 1.15);
    group.add(pole);
  });

  // Front brass warning lantern facing player
  const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), lanternMat);
  lamp.position.set(0, 1.56, 0.86);
  group.add(lamp);

  return group;
}

export function createStackedPotsObstacle(): THREE.Group {
  const group = new THREE.Group();

  const clayTex = getSurfaceTextures('terracotta');
  const clayDark = new THREE.MeshStandardMaterial({
    color: 0xb83c0c,
    roughness: 0.82,
    metalness: 0.04,
    bumpMap: clayTex.bumpMap,
    bumpScale: 0.028,
    roughnessMap: clayTex.roughnessMap,
  });
  const clayBright = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.76,
    metalness: 0.06,
    bumpMap: clayTex.bumpMap,
    bumpScale: 0.026,
    roughnessMap: clayTex.roughnessMap,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfcd34d,
    roughness: 0.28,
    metalness: 0.78,
    emissive: 0xd97706,
    emissiveIntensity: 0.25,
    flatShading: true,
  });
  const marigoldMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    roughness: 0.72,
    flatShading: true,
  });

  const potPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.18, 0.02),
    new THREE.Vector2(0.32, 0.22),
    new THREE.Vector2(0.28, 0.4),
    new THREE.Vector2(0.16, 0.48),
    new THREE.Vector2(0.22, 0.55),
  ];
  const potGeo = new THREE.LatheGeometry(potPts, 9);

  // Two side base pots (low profile — clearly jumpable!)
  [-0.36, 0.36].forEach((px, idx) => {
    const p = new THREE.Mesh(potGeo, idx === 0 ? clayDark : clayBright);
    p.position.set(px, 0, 0);
    p.castShadow = true;
    p.receiveShadow = true;
    group.add(p);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.028, 5, 9), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(px, 0.55, 0);
    group.add(rim);
  });

  // Center taller balanced pot
  const topPot = new THREE.Mesh(potGeo, clayBright);
  topPot.scale.set(0.88, 0.85, 0.88);
  topPot.position.set(0, 0.28, -0.02);
  topPot.castShadow = true;
  group.add(topPot);

  const topBand = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.032, 5, 9), marigoldMat);
  topBand.rotation.x = Math.PI / 2;
  topBand.position.set(0, 0.56, -0.02);
  group.add(topBand);

  const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.026, 5, 9), goldMat);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.set(0, 0.75, -0.02);
  group.add(topRim);

  // Low cyan/amber jump-hint chevron bar resting lightly at base
  const hint = new THREE.Mesh(
    new THREE.TorusGeometry(0.58, 0.022, 5, 16),
    new THREE.MeshBasicMaterial({
      color: 0xfcd34d,
      transparent: true,
      opacity: 0.48,
    })
  );
  hint.rotation.x = Math.PI / 2;
  hint.position.y = 0.03;
  group.add(hint);

  return group;
}

export function createPatrolGuardObstacle(role: 'yashoda' | 'gopi'): THREE.Group {
  const { group, lanternGlow } = createGuardModel(role);
  // Orient facing +Z toward approaching Krishna
  group.rotation.y = Math.PI;
  lanternGlow.emissive.setHex(0xef4444);
  lanternGlow.emissiveIntensity = 2.6;

  // Crimson danger floor ring so guards read clearly against dark stone
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.035, 6, 18),
    new THREE.MeshBasicMaterial({
      color: 0xf87171,
      transparent: true,
      opacity: 0.78,
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.04;
  group.add(ring);

  return group;
}

export function createDashMakhanPot(glowTex: THREE.CanvasTexture): THREE.Group {
  const group = createMakhanPotModel();
  group.scale.setScalar(1.08);

  const haloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xfcd34d,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(1.75, 1.75, 1);
  halo.position.y = 0.42;
  group.add(halo);

  return group;
}

/** Creates one roadside scenery prop tailored to the active level theme. */
export function createRoadsideProp(
  themeId: DashThemeId,
  side: -1 | 1,
  glowTex: THREE.CanvasTexture,
  variant: number
): THREE.Group {
  const group = new THREE.Group();
  const theme = DASH_THEMES[themeId];

  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: theme.lanternColor,
    emissiveIntensity: 2.3,
    roughness: 0.2,
  });
  const haloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: theme.lanternHaloColor,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  if (themeId === 'veranda') {
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xc2854d, roughness: 0.82, flatShading: true });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3819, roughness: 0.78, flatShading: true });
    const tileRoof = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.84, flatShading: true });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 1.1), sandMat);
    base.position.y = 0.175;
    group.add(base);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.9, 6), woodMat);
    pillar.position.y = 1.65;
    pillar.castShadow = true;
    group.add(pillar);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.58, 3.6), woodMat);
    rail.position.set(side * 0.38, 0.62, 0);
    group.add(rail);

    if (variant % 2 === 0) {
      const eave = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.26, 3.2), tileRoof);
      eave.position.set(side * 0.85, 3.1, 0);
      eave.rotation.z = side * -0.18;
      group.add(eave);

      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), lanternMat);
      lamp.position.set(side * -0.25, 2.48, 0);
      group.add(lamp);

      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(2.2, 2.2, 1);
      halo.position.copy(lamp.position);
      group.add(halo);
    } else {
      const pot = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.32, 0),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78, flatShading: true })
      );
      pot.position.set(side * 0.32, 1.12, 0);
      group.add(pot);
    }
  } else if (themeId === 'market') {
    const canopyHex = [0xd97706, 0x0f766e, 0xbe123c][variant % 3];
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5b3117, roughness: 0.82, flatShading: true });
    const awningMat = new THREE.MeshStandardMaterial({ color: canopyHex, roughness: 0.72, flatShading: true });
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.85, flatShading: true });

    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 2.6), crateMat);
    counter.position.set(side * 0.85, 0.45, 0);
    counter.castShadow = true;
    group.add(counter);

    [-1.1, 1.1].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.8, 5), woodMat);
      post.position.set(side * 0.1, 1.4, pz);
      group.add(post);
    });

    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 2.95), awningMat);
    awning.position.set(side * 0.88, 2.75, 0);
    awning.rotation.z = side * -0.22;
    group.add(awning);

    // Spice baskets or hanging lantern
    const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), lanternMat);
    lamp.position.set(side * -0.1, 2.38, 0);
    group.add(lamp);

    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(2.1, 2.1, 1);
    halo.position.copy(lamp.position);
    group.add(halo);
  } else if (themeId === 'banyan') {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a321f, roughness: 0.9, flatShading: true });
    const leafDark = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.82, flatShading: true });
    const leafLight = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78, flatShading: true });

    if (variant % 2 === 0) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 3.6, 6), trunkMat);
      trunk.position.set(side * 0.65, 1.8, 0);
      trunk.castShadow = true;
      group.add(trunk);

      const canopy1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.55, 0), leafDark);
      canopy1.position.set(side * 0.65, 3.85, 0);
      canopy1.scale.set(1.25, 0.82, 1.2);
      canopy1.castShadow = true;
      group.add(canopy1);

      const canopy2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 0), leafLight);
      canopy2.position.set(side * 0.15, 4.35, 0.35);
      group.add(canopy2);

      // Aerial banyan root strand
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.8, 5), trunkMat);
      root.position.set(side * 0.05, 1.4, -0.35);
      group.add(root);
    } else {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 2.3, 6), trunkMat);
      post.position.set(0, 1.15, 0);
      group.add(post);

      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), lanternMat);
      lamp.position.set(0, 2.48, 0);
      group.add(lamp);

      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(2.0, 2.0, 1);
      halo.position.copy(lamp.position);
      group.add(halo);
    }
  } else {
    // Yamuna Bridge: gilded stone balustrade & glowing moonlit river lanterns
    const slateMat = new THREE.MeshStandardMaterial({ color: 0x3b4d6e, roughness: 0.72, metalness: 0.15, flatShading: true });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf0c15a,
      roughness: 0.28,
      metalness: 0.78,
      flatShading: true,
    });

    const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.88, 3.8), slateMat);
    parapet.position.set(0, 0.44, 0);
    group.add(parapet);

    const railCap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 3.85), goldMat);
    railCap.position.set(0, 0.92, 0);
    group.add(railCap);

    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 2.3, 6), slateMat);
    column.position.set(0, 1.9, 0);
    group.add(column);

    const finial = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 5, 8), goldMat);
    finial.rotation.x = Math.PI / 2;
    finial.position.set(0, 2.95, 0);
    group.add(finial);

    const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), lanternMat);
    lamp.position.set(0, 3.25, 0);
    group.add(lamp);

    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(2.5, 2.5, 1);
    halo.position.copy(lamp.position);
    group.add(halo);
  }

  return group;
}

/** Peacock Shield translucent aura attached around Krishna while active. */
export function createPeacockShieldAura(): {
  group: THREE.Group;
  ring: THREE.Mesh;
  dome: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.visible = false;

  const domeMat = new THREE.MeshBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.24,
    wireframe: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92, 1), domeMat);
  dome.position.y = 0.68;
  group.add(dome);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xfcd34d,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.045, 6, 24), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.62;
  group.add(ring);

  return { group, ring, dome };
}
