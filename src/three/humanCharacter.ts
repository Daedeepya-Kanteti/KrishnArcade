// Grounded, realistic human-proportioned (~7.2 head-to-body ratio) articulated 3D character builder
// for KrishnArcade — replaces toy/sphere meshes with sculpted LatheGeometry limbs, draped cloth folds,
// matte woven PBR fabric materials, metallic brass/gold ornaments, and smooth walk/run/idle kinematics.

import * as THREE from 'three';
import { getSurfaceTextures } from './pbrMaterials';
import { getActiveCosmetic, type CosmeticId } from '../utils/cosmetics';

export type HumanCharacterRole =
  | 'krishna'
  | 'radha'
  | 'balaram'
  | 'subhadra'
  | 'sudama'
  | 'madhumangal'
  | 'yashoda'
  | 'gopi';

export interface CharacterPalette {
  skin: number;
  lowerGarment: number;
  upperGarment: number;
  drape: number;
  accent: number;
  hair: number;
  broadBuild?: boolean;
  isSaree?: boolean;
}

const PALETTES: Record<HumanCharacterRole, CharacterPalette> = {
  krishna: {
    skin: 0x3f88c5,
    lowerGarment: 0xd99b26,
    upperGarment: 0x3f88c5,
    drape: 0xb8521f,
    accent: 0xd4a63f,
    hair: 0x161722,
  },
  radha: {
    skin: 0xd7a885,
    lowerGarment: 0xa63c60,
    upperGarment: 0xc29243,
    drape: 0xc45d7b,
    accent: 0xdcb45c,
    hair: 0x1b1520,
    isSaree: true,
  },
  balaram: {
    skin: 0xe0c4a8,
    lowerGarment: 0x2f5f9e,
    upperGarment: 0xe0c4a8,
    drape: 0xd9cfb8,
    accent: 0xd4a63f,
    hair: 0x1e222e,
    broadBuild: true,
  },
  subhadra: {
    skin: 0xd3a37e,
    lowerGarment: 0x1c7570,
    upperGarment: 0xbe8f3c,
    drape: 0x298d84,
    accent: 0xd8b155,
    hair: 0x1c1718,
    isSaree: true,
  },
  sudama: {
    skin: 0xb88964,
    lowerGarment: 0xb0752c,
    upperGarment: 0xb88964,
    drape: 0xd9ccb0,
    accent: 0x8f6736,
    hair: 0x231e1b,
  },
  madhumangal: {
    skin: 0xc99671,
    lowerGarment: 0xc96c24,
    upperGarment: 0xc99671,
    drape: 0xd4a32f,
    accent: 0xe0b649,
    hair: 0x211b17,
  },
  yashoda: {
    skin: 0xcfa07b,
    lowerGarment: 0x8f293f,
    upperGarment: 0xa8384e,
    drape: 0xc99438,
    accent: 0xd4a63f,
    hair: 0x191724,
    isSaree: true,
  },
  gopi: {
    skin: 0xc89572,
    lowerGarment: 0x5c367c,
    upperGarment: 0x704394,
    drape: 0x2c8a85,
    accent: 0xd2a84b,
    hair: 0x1b1626,
    isSaree: true,
  },
};

export interface ArticulatedCharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torsoPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  drapePivot: THREE.Group;
  gaitPhase: number;
  lanternGlow?: THREE.MeshStandardMaterial;
  halo?: THREE.Group;
  cosmeticUpdate?: (elapsed: number, speedNorm: number) => void;
}

/**
 * Builds a grounded human-proportioned character facing +Z (pass faceNegZ=true for -Z games).
 * Total height ≈ 1.72 units (~7.2 head-to-body ratio), pivoted flush at y=0.
 */
export function createArticulatedCharacter(
  role: HumanCharacterRole,
  options?: { scale?: number; faceNegZ?: boolean; withLantern?: boolean }
): ArticulatedCharacterRig {
  const pal = PALETTES[role];
  const scale = options?.scale ?? 1;
  const fabric = getSurfaceTextures('fabric');
  const build = pal.broadBuild ? 1.12 : pal.isSaree ? 0.94 : 1.0;

  // Natural matte PBR materials — zero glossy plastic look
  const skinMat = new THREE.MeshStandardMaterial({
    color: pal.skin,
    roughness: 0.72,
    metalness: 0.0,
  });
  const lowerMat = new THREE.MeshStandardMaterial({
    color: pal.lowerGarment,
    roughness: 0.88,
    metalness: 0.02,
    bumpMap: fabric.bumpMap,
    bumpScale: 0.018,
    roughnessMap: fabric.roughnessMap,
    side: THREE.DoubleSide,
  });
  const upperMat = new THREE.MeshStandardMaterial({
    color: pal.upperGarment,
    roughness: pal.upperGarment === pal.skin ? 0.72 : 0.86,
    metalness: 0.02,
    bumpMap: pal.upperGarment === pal.skin ? null : fabric.bumpMap,
    bumpScale: 0.015,
  });
  const drapeMat = new THREE.MeshStandardMaterial({
    color: pal.drape,
    roughness: 0.84,
    metalness: 0.04,
    bumpMap: fabric.bumpMap,
    bumpScale: 0.02,
    side: THREE.DoubleSide,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: pal.hair,
    roughness: 0.92,
    metalness: 0.02,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: pal.accent,
    roughness: 0.28,
    metalness: 0.82,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x11121a,
    roughness: 0.25,
    metalness: 0.1,
  });

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  // Soft grounded contact shadow decal beneath feet
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.32 * build, 18),
    new THREE.MeshBasicMaterial({
      color: 0x040308,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.012;
  root.add(contactShadow);

  // Facing orientation wrapper (allows -Z forward games without flipping rig math)
  const facing = new THREE.Group();
  if (options?.faceNegZ) facing.rotation.y = Math.PI;
  root.add(facing);

  // Body pivot for breathing/bobbing & crouching
  const bodyPivot = new THREE.Group();
  facing.add(bodyPivot);

  // --- LEGS & FEET (hip at y = 0.86, feet seated flush at y = 0) ---
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.105 * build, 0.86, 0);

    // Sculpted thigh
    const thighPts = [
      new THREE.Vector2(0.056, -0.4),
      new THREE.Vector2(0.072, -0.22),
      new THREE.Vector2(0.088 * build, -0.02),
      new THREE.Vector2(0.074 * build, 0.02),
    ];
    const thigh = new THREE.Mesh(new THREE.LatheGeometry(thighPts, 10), pal.isSaree ? lowerMat : lowerMat);
    thigh.castShadow = true;
    hip.add(thigh);

    // Knee pivot
    const knee = new THREE.Group();
    knee.position.set(0, -0.4, 0);
    hip.add(knee);

    // Tapered calf
    const calfPts = [
      new THREE.Vector2(0.04, -0.4),
      new THREE.Vector2(0.052, -0.26),
      new THREE.Vector2(0.062, -0.14),
      new THREE.Vector2(0.054, 0),
    ];
    const calf = new THREE.Mesh(new THREE.LatheGeometry(calfPts, 10), skinMat);
    calf.castShadow = true;
    knee.add(calf);

    // Draped dhoti fold wrapping upper calf
    if (!pal.isSaree) {
      const cuff = new THREE.Mesh(
        new THREE.CylinderGeometry(0.076, 0.066, 0.22, 10),
        lowerMat
      );
      cuff.position.y = -0.09;
      knee.add(cuff);
    }

    // Subtle ankle ornament (payal/kada)
    if (role === 'krishna' || role === 'radha' || role === 'subhadra') {
      const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.008, 6, 12), goldMat);
      anklet.rotation.x = Math.PI / 2;
      anklet.position.y = -0.37;
      knee.add(anklet);
    }

    // Grounded sculpted foot seated cleanly on y = -0.46 relative to knee (= 0 world)
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.055, 0.19), skinMat);
    foot.position.set(0, -0.432, 0.042);
    foot.castShadow = true;
    foot.receiveShadow = true;
    knee.add(foot);

    return { hip, knee };
  };

  const leftL = buildLeg(-1);
  const rightL = buildLeg(1);
  bodyPivot.add(leftL.hip, rightL.hip);

  // Sculpted draped garment skirt/dhoti overlay (adds silhouette richness & cloth folds)
  if (pal.isSaree) {
    const pleatPts = [
      new THREE.Vector2(0.31, 0.09),
      new THREE.Vector2(0.28, 0.34),
      new THREE.Vector2(0.21, 0.62),
      new THREE.Vector2(0.155, 0.88),
    ];
    const skirt = new THREE.Mesh(new THREE.LatheGeometry(pleatPts, 14), lowerMat);
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    bodyPivot.add(skirt);

    // Gold zari border hem
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.305, 0.018, 6, 18), goldMat);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = 0.11;
    bodyPivot.add(hem);
  } else {
    // Layered dhoti wrap from waist to mid-thigh with front pleats
    const dhotiPts = [
      new THREE.Vector2(0.22 * build, 0.42),
      new THREE.Vector2(0.2 * build, 0.62),
      new THREE.Vector2(0.165 * build, 0.88),
    ];
    const dhoti = new THREE.Mesh(new THREE.LatheGeometry(dhotiPts, 12), lowerMat);
    dhoti.castShadow = true;
    bodyPivot.add(dhoti);

    const frontPleat = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.045), lowerMat);
    frontPleat.position.set(0, 0.62, 0.155 * build);
    frontPleat.castShadow = true;
    bodyPivot.add(frontPleat);
  }

  // Waistband / kamarbandh
  const waistBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.168 * build, 0.022, 6, 14),
    role === 'sudama' ? drapeMat : goldMat
  );
  waistBand.rotation.x = Math.PI / 2;
  waistBand.position.y = 0.89;
  bodyPivot.add(waistBand);

  // --- TORSO & SHOULDERS ---
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.9, 0);
  bodyPivot.add(torsoPivot);

  const torsoPts = pal.isSaree
    ? [
        new THREE.Vector2(0.145, 0.0),
        new THREE.Vector2(0.138, 0.12),
        new THREE.Vector2(0.172, 0.34),
        new THREE.Vector2(0.195, 0.44),
        new THREE.Vector2(0.068, 0.48),
      ]
    : [
        new THREE.Vector2(0.155 * build, 0.0),
        new THREE.Vector2(0.165 * build, 0.14),
        new THREE.Vector2(0.205 * build, 0.34),
        new THREE.Vector2(0.22 * build, 0.44),
        new THREE.Vector2(0.072 * build, 0.48),
      ];
  const torsoMesh = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 12), upperMat);
  torsoMesh.scale.set(1.06, 1, 0.72);
  torsoMesh.castShadow = true;
  torsoPivot.add(torsoMesh);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 0.11, 10), skinMat);
  neck.position.set(0, 0.52, 0.008);
  torsoPivot.add(neck);

  // Layered draped angavastram / dupatta flowing across shoulder
  const drapePivot = new THREE.Group();
  drapePivot.position.set(0, 0.42, 0);
  torsoPivot.add(drapePivot);

  const shoulderSash = new THREE.Mesh(new THREE.BoxGeometry(0.42 * build, 0.065, 0.19), drapeMat);
  shoulderSash.position.set(0, 0.01, -0.02);
  shoulderSash.rotation.z = pal.isSaree ? -0.26 : 0.24;
  shoulderSash.castShadow = true;
  drapePivot.add(shoulderSash);

  const backTail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.032), drapeMat);
  backTail.position.set(pal.isSaree ? 0.12 : -0.15, -0.24, -0.14);
  backTail.rotation.x = 0.18;
  backTail.rotation.z = pal.isSaree ? -0.1 : 0.12;
  backTail.castShadow = true;
  drapePivot.add(backTail);

  // Subtle brass necklace / garland on collar
  if (role !== 'sudama') {
    const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.012, 6, 14), goldMat);
    necklace.rotation.x = Math.PI / 2 + 0.35;
    necklace.position.set(0, 0.42, 0.045);
    torsoPivot.add(necklace);
  }

  // --- ARTICULATED ARMS & FOREARMS ---
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.23 * build, 0.41, 0);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.046 * build, 0.056 * build, 0.28, 8), skinMat);
    upperArm.position.y = -0.13;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.054 * build, 0.062 * build, 0.1, 8),
      pal.upperGarment === pal.skin ? goldMat : upperMat
    );
    sleeve.position.y = -0.05;
    shoulder.add(sleeve);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(0, -0.27, 0);
    shoulder.add(forearmPivot);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.26, 8), skinMat);
    forearm.position.y = -0.12;
    forearm.castShadow = true;
    forearmPivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.075, 0.045), skinMat);
    hand.position.y = -0.27;
    forearmPivot.add(hand);

    return { shoulder, forearmPivot };
  };

  const leftA = buildArm(-1);
  const rightA = buildArm(1);
  torsoPivot.add(leftA.shoulder, rightA.shoulder);

  // --- SCULPTED HEAD (realistic proportion: ~0.23 tall on 1.72 body ≈ 7.4 ratio) ---
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.58, 0.01);
  torsoPivot.add(headPivot);

  const headPts = [
    new THREE.Vector2(0.0, -0.01),
    new THREE.Vector2(0.056, 0.01),
    new THREE.Vector2(0.088, 0.075),
    new THREE.Vector2(0.095, 0.145),
    new THREE.Vector2(0.082, 0.205),
    new THREE.Vector2(0.0, 0.232),
  ];
  const head = new THREE.Mesh(new THREE.LatheGeometry(headPts, 12), skinMat);
  head.scale.set(0.95, 1, 1.06);
  head.castShadow = true;
  headPivot.add(head);

  // Hair cap
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.104, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairCap.position.set(0, 0.135, -0.014);
  hairCap.scale.set(0.98, 1.02, 1.05);
  headPivot.add(hairCap);

  // Subtle sculpted nose ridge & calm eyes facing +Z
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.048, 4), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.105, 0.105);
  headPivot.add(nose);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), eyeMat);
  eyeL.position.set(-0.032, 0.125, 0.09);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), eyeMat);
  eyeR.position.set(0.032, 0.125, 0.09);
  headPivot.add(eyeL, eyeR);

  // --- ROLE-SPECIFIC SILHOUETTES & ORNAMENTS ---
  let lanternGlow: THREE.MeshStandardMaterial | undefined;
  let halo: THREE.Group | undefined;

  if (role === 'krishna') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.092, 0.11, 8), goldMat);
    crown.position.y = 0.25;
    crown.castShadow = true;
    headPivot.add(crown);

    // Metallic peacock feather plume with teal sheen
    const plumeMat = new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      emissive: 0x0d9488,
      emissiveIntensity: 0.42,
      roughness: 0.3,
      metalness: 0.45,
    });
    const featherStem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.22, 5), goldMat);
    featherStem.position.set(0.035, 0.34, -0.01);
    featherStem.rotation.z = -0.25;
    headPivot.add(featherStem);
    const plume = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), plumeMat);
    plume.scale.set(0.75, 1.3, 0.3);
    plume.position.set(0.068, 0.44, -0.01);
    plume.rotation.z = -0.25;
    headPivot.add(plume);

    // Small bamboo flute resting in right hand
    const flute = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 0.34, 6),
      new THREE.MeshStandardMaterial({ color: 0xb9823c, roughness: 0.65, metalness: 0.15 })
    );
    flute.position.set(0.04, -0.26, 0.08);
    flute.rotation.z = Math.PI / 2 - 0.15;
    rightA.forearmPivot.add(flute);
  } else if (role === 'balaram') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.098, 0.115, 8), goldMat);
    crown.position.y = 0.255;
    headPivot.add(crown);
    // Ceremonial mace strapped neatly on back
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.65, 6), goldMat);
    handle.position.set(0.18, 0.22, -0.18);
    handle.rotation.z = -0.28;
    torsoPivot.add(handle);
    const headBall = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 0), goldMat);
    headBall.position.set(0.27, 0.52, -0.18);
    torsoPivot.add(headBall);
  } else if (role === 'radha') {
    const jasmine = new THREE.Mesh(
      new THREE.TorusGeometry(0.084, 0.018, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.85 })
    );
    jasmine.rotation.x = Math.PI / 2 - 0.25;
    jasmine.position.set(0, 0.19, -0.02);
    headPivot.add(jasmine);
    const veil = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.42, 8), drapeMat);
    veil.position.set(0, 0.05, -0.13);
    veil.rotation.x = -0.35;
    headPivot.add(veil);
  } else if (role === 'subhadra') {
    const braid = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.022, 0.46, 6), hairMat);
    braid.position.set(0, -0.06, -0.12);
    braid.rotation.x = 0.15;
    headPivot.add(braid);
    const tie = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), goldMat);
    tie.position.set(0, -0.29, -0.16);
    headPivot.add(tie);
  } else if (role === 'sudama') {
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), hairMat);
    knot.position.set(0, 0.22, -0.05);
    headPivot.add(knot);
    const pouch = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.075, 0),
      new THREE.MeshStandardMaterial({ color: 0xd9ccb0, roughness: 0.92 })
    );
    pouch.position.set(0.21, 0.84, 0.06);
    bodyPivot.add(pouch);
  } else if (role === 'madhumangal') {
    const turban = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.042, 6, 12), drapeMat);
    turban.rotation.x = Math.PI / 2;
    turban.position.set(0, 0.2, 0);
    headPivot.add(turban);
  } else {
    // Yashoda / Gopi bun + jasmine gajra
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), hairMat);
    bun.position.set(0, 0.12, -0.11);
    headPivot.add(bun);
    const gajra = new THREE.Mesh(
      new THREE.TorusGeometry(0.056, 0.012, 6, 10),
      new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.85 })
    );
    gajra.position.set(0, 0.12, -0.095);
    headPivot.add(gajra);
  }

  // Optional handheld brass lantern (for guards / seekers)
  if (options?.withLantern) {
    lanternGlow = new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.1,
      roughness: 0.22,
    });
    const lanternFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.15, 6), goldMat);
    lanternFrame.position.set(0, -0.34, 0.04);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), lanternGlow);
    core.position.set(0, -0.34, 0.04);
    rightA.forearmPivot.add(lanternFrame, core);
    // Raise right arm forward slightly to carry lantern naturally
    rightA.shoulder.rotation.x = -0.68;
    rightA.forearmPivot.rotation.x = -0.45;

    // Distracted halo (used in Makhan Chor 3D)
    halo = new THREE.Group();
    halo.visible = false;
    halo.position.y = 1.92;
    const hRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.02, 6, 16),
      new THREE.MeshStandardMaterial({
        color: 0x5eead4,
        emissive: 0x14b8a6,
        emissiveIntensity: 1.4,
        roughness: 0.3,
      })
    );
    hRing.rotation.x = Math.PI / 2;
    const hPlume = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.08, 0),
      new THREE.MeshStandardMaterial({ color: 0x2dd4bf, emissive: 0x0d9488, emissiveIntensity: 1.2 })
    );
    hPlume.position.set(0.24, 0.04, 0);
    halo.add(hRing, hPlume);
    facing.add(halo);
  }

  return {
    root,
    bodyPivot,
    torsoPivot,
    headPivot,
    leftArm: leftA.shoulder,
    rightArm: rightA.shoulder,
    leftForearm: leftA.forearmPivot,
    rightForearm: rightA.forearmPivot,
    leftLeg: leftL.hip,
    rightLeg: rightL.hip,
    leftKnee: leftL.knee,
    rightKnee: rightL.knee,
    drapePivot,
    gaitPhase: Math.random() * Math.PI * 2,
    lanternGlow,
    halo,
  };
}

/**
 * Smooth frame-rate independent locomotion animator:
 * natural arm/leg swing, knee bend, breathing idle, shoulder twist on turns, and grounded feet.
 */
export function animateArticulatedCharacter(
  rig: ArticulatedCharacterRig,
  dt: number,
  speedNorm: number, // 0 = idle, 0.5 = walk, 1.0+ = run
  elapsed: number,
  turnDelta = 0,
  crouched = false
): void {
  const clamped = Math.max(0, Math.min(1.5, speedNorm));
  const freq = 5.5 + clamped * 5.8;
  rig.gaitPhase += dt * freq * (0.2 + clamped * 0.9);
  const s = Math.sin(rig.gaitPhase);
  const c = Math.cos(rig.gaitPhase);

  const strideAmp = clamped * 0.56;
  const kneeAmp = clamped * 0.48;

  // Opposite-phase leg swing + natural knee bend on lift
  rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, s * strideAmp, 12, dt);
  rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, -s * strideAmp, 12, dt);
  rig.leftKnee.rotation.x = THREE.MathUtils.damp(rig.leftKnee.rotation.x, Math.max(0, -c) * kneeAmp, 12, dt);
  rig.rightKnee.rotation.x = THREE.MathUtils.damp(rig.rightKnee.rotation.x, Math.max(0, c) * kneeAmp, 12, dt);

  // Opposite-phase arm swing (preserve lantern-carrying right arm pose if present)
  rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -s * strideAmp * 0.85, 12, dt);
  rig.leftForearm.rotation.x = THREE.MathUtils.damp(
    rig.leftForearm.rotation.x,
    -0.18 - Math.max(0, s) * clamped * 0.35,
    12,
    dt
  );
  if (!rig.lanternGlow) {
    rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, s * strideAmp * 0.85, 12, dt);
    rig.rightForearm.rotation.x = THREE.MathUtils.damp(
      rig.rightForearm.rotation.x,
      -0.18 - Math.max(0, -s) * clamped * 0.35,
      12,
      dt
    );
  } else {
    rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -0.68 + s * 0.06, 10, dt);
  }

  // Grounded slight vertical bounce during walk/run + gentle breathing idle
  const bob = clamped > 0.08 ? Math.abs(c) * 0.055 * clamped : Math.sin(elapsed * 2.2) * 0.012;
  const crouchDrop = crouched ? -0.18 : 0;
  rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, bob + crouchDrop, 12, dt);

  // Natural forward sprint lean & subtle shoulder twist when turning
  const leanTarget = (crouched ? 0.24 : 0) + clamped * 0.11;
  rig.torsoPivot.rotation.x = THREE.MathUtils.damp(rig.torsoPivot.rotation.x, leanTarget, 10, dt);
  const twistTarget = Math.max(-0.28, Math.min(0.28, turnDelta * 0.65)) - s * clamped * 0.08;
  rig.torsoPivot.rotation.y = THREE.MathUtils.damp(rig.torsoPivot.rotation.y, twistTarget, 10, dt);

  // Gentle breathing chest/head counter-motion
  rig.headPivot.rotation.y = THREE.MathUtils.damp(rig.headPivot.rotation.y, -twistTarget * 0.5, 10, dt);
  rig.headPivot.rotation.x = THREE.MathUtils.damp(
    rig.headPivot.rotation.x,
    -leanTarget * 0.45 + Math.sin(elapsed * 2.2) * 0.02,
    10,
    dt
  );

  // Flowing drape cloth sway
  rig.drapePivot.rotation.x = THREE.MathUtils.damp(
    rig.drapePivot.rotation.x,
    clamped * 0.22 + Math.sin(elapsed * 3.1) * 0.04,
    8,
    dt
  );

  // Subtle cosmetic aura/petal/firefly animations for Bal Krishna Wardrobe
  if (rig.cosmeticUpdate) {
    rig.cosmeticUpdate(elapsed, clamped);
  }
}

/**
 * Builds an adorable small infant/toddler Bal Krishna (~0.52× adult height ≈ 0.88 units tall).
 * Returns the exact ArticulatedCharacterRig interface so locomotion animation works everywhere.
 */
export function createBalKrishnaRig(options?: {
  scale?: number;
  faceNegZ?: boolean;
  cosmetic?: CosmeticId;
}): ArticulatedCharacterRig {
  const scale = options?.scale ?? 1.0;
  const cosmetic: CosmeticId = options?.cosmetic ?? getActiveCosmetic();
  const isMoonlight = cosmetic === 'moonlight';
  const isRoyalCrown = cosmetic === 'royal_crown';
  const isMarigold = cosmetic === 'marigold';
  const isFireflyTrail = cosmetic === 'firefly_trail';
  const fabric = getSurfaceTextures('fabric');

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x4b99da,
    roughness: 0.62,
    metalness: 0.0,
  });
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xe68a98,
    roughness: 0.78,
    transparent: true,
    opacity: 0.58,
  });
  const dhotiMat = new THREE.MeshStandardMaterial({
    color: isMoonlight ? 0xdbeafe : 0xf4be33,
    emissive: isMoonlight ? 0x38bdf8 : 0x000000,
    emissiveIntensity: isMoonlight ? 0.3 : 0,
    roughness: isMoonlight ? 0.42 : 0.82,
    metalness: isMoonlight ? 0.28 : 0.03,
    bumpMap: fabric.bumpMap,
    bumpScale: 0.014,
    roughnessMap: fabric.roughnessMap,
    side: THREE.DoubleSide,
  });
  const drapeMat = new THREE.MeshStandardMaterial({
    color: isMoonlight ? 0x60a5fa : isMarigold ? 0xf97316 : 0xd96b27,
    emissive: isMoonlight ? 0x38bdf8 : isMarigold ? 0xf59e0b : 0x000000,
    emissiveIntensity: isMoonlight ? 0.22 : isMarigold ? 0.14 : 0,
    roughness: isMoonlight ? 0.48 : 0.84,
    bumpMap: fabric.bumpMap,
    bumpScale: 0.016,
    side: THREE.DoubleSide,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x161622,
    roughness: 0.88,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf0c14b,
    roughness: 0.26,
    metalness: 0.86,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x0e0f18,
    roughness: 0.14,
    metalness: 0.18,
  });
  const sparkleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  // Cute compact contact shadow flush on floor
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.26, 16),
    new THREE.MeshBasicMaterial({
      color: 0x040308,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  root.add(shadow);

  const facing = new THREE.Group();
  if (options?.faceNegZ) facing.rotation.y = Math.PI;
  root.add(facing);

  const bodyPivot = new THREE.Group();
  facing.add(bodyPivot);

  // --- CHUBBY LITTLE TODDLER LEGS (hip at y = 0.34, feet flush at y = 0) ---
  const buildBabyLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.105, 0.34, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.1, 6, 10), dhotiMat);
    thigh.position.y = -0.075;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.15, 0);
    hip.add(knee);

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.09, 6, 10), skinMat);
    calf.position.y = -0.08;
    calf.castShadow = true;
    knee.add(calf);

    // Tiny golden anklet (payal)
    const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.012, 6, 12), goldMat);
    anklet.rotation.x = Math.PI / 2;
    anklet.position.y = -0.135;
    knee.add(anklet);

    // Plump little foot seated at y = -0.19 relative to knee (= 0 world)
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.066, 10, 8), skinMat);
    foot.scale.set(0.95, 0.56, 1.32);
    foot.position.set(0, -0.16, 0.045);
    foot.castShadow = true;
    knee.add(foot);

    return { hip, knee };
  };

  const leftL = buildBabyLeg(-1);
  const rightL = buildBabyLeg(1);
  bodyPivot.add(leftL.hip, rightL.hip);

  // Cute puffed yellow silk dhoti wrap & waist belt
  const dhotiWrap = new THREE.Mesh(new THREE.SphereGeometry(0.205, 14, 10), dhotiMat);
  dhotiWrap.scale.set(1.06, 0.72, 0.98);
  dhotiWrap.position.set(0, 0.34, 0);
  dhotiWrap.castShadow = true;
  bodyPivot.add(dhotiWrap);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.022, 6, 16), goldMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.set(0, 0.42, 0.005);
  bodyPivot.add(belt);

  // Tiny decorative waist bell charms
  for (let b = -1; b <= 1; b++) {
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), goldMat);
    bell.position.set(b * 0.075, 0.39, 0.188 - Math.abs(b) * 0.02);
    bodyPivot.add(bell);
  }

  // --- PLUMP TODDLER TORSO ---
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.41, 0);
  bodyPivot.add(torsoPivot);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.195, 14, 12), skinMat);
  belly.scale.set(1.0, 0.94, 0.92);
  belly.position.set(0, 0.1, 0.02);
  belly.castShadow = true;
  torsoPivot.add(belly);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), skinMat);
  chest.scale.set(1.06, 0.78, 0.86);
  chest.position.set(0, 0.2, 0.005);
  chest.castShadow = true;
  torsoPivot.add(chest);

  // Cute tiny butter-pot necklace / pearl haar
  const haar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 14), goldMat);
  haar.rotation.x = Math.PI / 2 + 0.38;
  haar.position.set(0, 0.25, 0.06);
  torsoPivot.add(haar);

  // Tiny flowing sash drape
  const drapePivot = new THREE.Group();
  drapePivot.position.set(0, 0.24, 0);
  torsoPivot.add(drapePivot);

  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.048, 0.12), drapeMat);
  sash.position.set(0, -0.02, -0.04);
  sash.rotation.z = 0.24;
  drapePivot.add(sash);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.26, 0.028), drapeMat);
  tail.position.set(-0.11, -0.14, -0.14);
  tail.rotation.x = 0.22;
  drapePivot.add(tail);

  // --- CHUBBY LITTLE ARMS ---
  const buildBabyArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.205, 0.22, 0.01);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.08, 6, 8), skinMat);
    upper.position.y = -0.075;
    upper.rotation.z = side * 0.24;
    upper.castShadow = true;
    shoulder.add(upper);

    const armlet = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 6, 12), goldMat);
    armlet.rotation.x = Math.PI / 2;
    armlet.position.set(side * 0.016, -0.04, 0);
    shoulder.add(armlet);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(side * 0.032, -0.14, 0.01);
    shoulder.add(forearmPivot);

    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.075, 6, 8), skinMat);
    fore.position.y = -0.068;
    fore.castShadow = true;
    forearmPivot.add(fore);

    const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.01, 6, 10), goldMat);
    bangle.rotation.x = Math.PI / 2;
    bangle.position.y = -0.11;
    forearmPivot.add(bangle);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.054, 8, 8), skinMat);
    hand.position.y = -0.145;
    forearmPivot.add(hand);

    return { shoulder, forearmPivot };
  };

  const leftA = buildBabyArm(-1);
  const rightA = buildBabyArm(1);
  torsoPivot.add(leftA.shoulder, rightA.shoulder);

  // Cute tiny bamboo flute held playfully in right hand
  const flute = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6),
    new THREE.MeshStandardMaterial({ color: 0xd09644, roughness: 0.56, metalness: 0.14 })
  );
  flute.position.set(0.02, -0.15, 0.065);
  flute.rotation.z = Math.PI / 2 - 0.18;
  rightA.forearmPivot.add(flute);

  // --- OVERSIZED ADORABLE BABY HEAD (chibi/toddler ~1:2.6 ratio) ---
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.29, 0.02);
  torsoPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.225, 18, 16), skinMat);
  head.scale.set(1.04, 0.96, 1.0);
  head.position.y = 0.19;
  head.castShadow = true;
  headPivot.add(head);

  // Soft rosy toddler cheeks
  [-1, 1].forEach((s) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), blushMat);
    cheek.scale.set(1.05, 0.72, 0.45);
    cheek.position.set(s * 0.125, 0.145, 0.185);
    headPivot.add(cheek);
  });

  // Large expressive dark infant eyes with crisp white twinkle dots
  [-1, 1].forEach((s) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), eyeMat);
    eye.scale.set(0.95, 1.12, 0.65);
    eye.position.set(s * 0.078, 0.195, 0.205);
    headPivot.add(eye);

    const twinkle = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), sparkleMat);
    twinkle.position.set(s * 0.068, 0.212, 0.226);
    headPivot.add(twinkle);
  });

  // Tiny button nose & golden forehead tilak
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), skinMat);
  nose.position.set(0, 0.165, 0.222);
  headPivot.add(nose);

  const tilak = new THREE.Mesh(
    new THREE.ConeGeometry(0.016, 0.044, 5),
    new THREE.MeshBasicMaterial({ color: 0xfde68a })
  );
  tilak.position.set(0, 0.27, 0.208);
  tilak.rotation.x = 0.25;
  headPivot.add(tilak);

  // Cute sweet little smile (curved torus arc)
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.038, 0.008, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x3a2024 })
  );
  smile.position.set(0, 0.125, 0.212);
  smile.rotation.z = Math.PI;
  headPivot.add(smile);

  // Little drop of white makhan butter playfully near the corner of mouth
  const butterDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.016, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xfff8dc })
  );
  butterDot.position.set(0.046, 0.122, 0.218);
  headPivot.add(butterDot);

  // Soft curly dark baby hair framing forehead, sides, and back + cute top tuft
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.236, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairCap.position.set(0, 0.205, -0.015);
  headPivot.add(hairCap);

  const curlPositions: Array<[number, number, number, number]> = [
    [-0.17, 0.26, 0.12, 0.068],
    [0.17, 0.26, 0.12, 0.068],
    [-0.12, 0.34, 0.14, 0.062],
    [0.12, 0.34, 0.14, 0.062],
    [0.0, 0.35, 0.16, 0.056],
    [-0.2, 0.19, 0.05, 0.066],
    [0.2, 0.19, 0.05, 0.066],
    [-0.18, 0.16, -0.09, 0.072],
    [0.18, 0.16, -0.09, 0.072],
    [0.0, 0.18, -0.2, 0.08],
  ];
  curlPositions.forEach(([x, y, z, r]) => {
    const curl = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 8), hairMat);
    curl.position.set(x, y, z);
    headPivot.add(curl);
  });

  // Top knot tuft tied with golden band + iconic glowing peacock feather tucked on top
  const tuftBand = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.014, 6, 12), goldMat);
  tuftBand.rotation.x = Math.PI / 2;
  tuftBand.position.set(0, 0.43, 0.0);
  headPivot.add(tuftBand);

  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), hairMat);
  tuft.position.set(0, 0.475, 0.0);
  headPivot.add(tuft);

  const plumeMat = new THREE.MeshStandardMaterial({
    color: isRoyalCrown ? 0x14b8a6 : 0x0d9488,
    emissive: isRoyalCrown ? 0xfde047 : 0x14b8a6,
    emissiveIntensity: isRoyalCrown ? 1.15 : 0.65,
    roughness: 0.25,
    metalness: 0.4,
  });
  const featherStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.22, 5), goldMat);
  featherStem.position.set(0.045, 0.54, 0.02);
  featherStem.rotation.z = -0.34;
  headPivot.add(featherStem);

  const plumeOuter = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 1), plumeMat);
  plumeOuter.scale.set(0.82, 1.25, 0.34);
  plumeOuter.position.set(0.09, 0.65, 0.02);
  plumeOuter.rotation.z = -0.34;
  headPivot.add(plumeOuter);

  const plumeEye = new THREE.Mesh(
    new THREE.SphereGeometry(0.026, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  plumeEye.scale.set(1, 1.2, 0.5);
  plumeEye.position.set(0.092, 0.65, 0.042);
  headPivot.add(plumeEye);

  // --- WARDROBE COSMETIC ATTACHMENTS ---
  let cosmeticUpdate: ((elapsed: number, speedNorm: number) => void) | undefined;

  if (isRoyalCrown) {
    const crownBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.145, 0.075, 12, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.35,
        metalness: 0.9,
        roughness: 0.2,
        side: THREE.DoubleSide,
      })
    );
    crownBand.position.set(0, 0.43, 0);
    headPivot.add(crownBand);

    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.032, 0),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    gem.position.set(0, 0.445, 0.16);
    headPivot.add(gem);

    const auraRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.014, 6, 20),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.72,
      })
    );
    auraRing.position.set(0.08, 0.65, 0.02);
    headPivot.add(auraRing);

    cosmeticUpdate = (elapsed: number) => {
      auraRing.rotation.z = elapsed * 1.4;
      const pulse = 0.92 + Math.sin(elapsed * 3.8) * 0.14;
      auraRing.scale.setScalar(pulse);
    };
  } else if (isMarigold) {
    const marigoldMat1 = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.25,
      roughness: 0.65,
    });
    const marigoldMat2 = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.25,
      roughness: 0.62,
    });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.028, 7, 7),
        i % 2 === 0 ? marigoldMat1 : marigoldMat2
      );
      bead.position.set(Math.sin(a) * 0.145, 0.23 - Math.cos(a) * 0.06, Math.cos(a) * 0.13);
      torsoPivot.add(bead);
    }

    const petalsGroup = new THREE.Group();
    const petalItems: Array<{ mesh: THREE.Mesh; angle: number; yBase: number; radius: number }> = [];
    for (let i = 0; i < 7; i++) {
      const petal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.028, 0),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xfb923c : 0xfde047,
          transparent: true,
          opacity: 0.9,
        })
      );
      petal.scale.set(1.2, 0.45, 0.9);
      const angle = (i / 7) * Math.PI * 2;
      const yBase = 0.26 + (i % 3) * 0.18;
      const radius = 0.34 + (i % 2) * 0.08;
      petalsGroup.add(petal);
      petalItems.push({ mesh: petal, angle, yBase, radius });
    }
    facing.add(petalsGroup);

    cosmeticUpdate = (elapsed: number) => {
      petalItems.forEach((p, idx) => {
        const a = p.angle + elapsed * (0.95 + idx * 0.08);
        p.mesh.position.set(
          Math.cos(a) * p.radius,
          p.yBase + Math.sin(elapsed * 2.1 + idx) * 0.09,
          Math.sin(a) * p.radius
        );
        p.mesh.rotation.y = a * 2;
        p.mesh.rotation.x = Math.sin(elapsed * 2.4 + idx) * 0.8;
      });
    };
  } else if (isFireflyTrail) {
    const motes: Array<{ mesh: THREE.Mesh; phase: number; radius: number; height: number }> = [];
    for (let i = 0; i < 9; i++) {
      const mote = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.026, 0),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xfef08a : 0xfbbf24,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const phase = (i / 9) * Math.PI * 2;
      const radius = 0.28 + (i % 3) * 0.12;
      const height = 0.16 + (i % 4) * 0.17;
      facing.add(mote);
      motes.push({ mesh: mote, phase, radius, height });
    }

    cosmeticUpdate = (elapsed: number, speedNorm: number) => {
      const trailing = Math.min(0.45, speedNorm * 0.35);
      motes.forEach((m, i) => {
        const a = elapsed * (1.8 + (i % 3) * 0.4) + m.phase;
        m.mesh.position.set(
          Math.cos(a) * m.radius,
          m.height + Math.sin(a * 1.4) * 0.08,
          Math.sin(a) * m.radius - trailing * ((i % 3) * 0.65)
        );
        const s = 0.55 + Math.sin(elapsed * 4.5 + i) * 0.45;
        m.mesh.scale.setScalar(Math.max(0.2, s));
      });
    };
  } else if (isMoonlight) {
    const moonHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.012, 6, 24),
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.48,
      })
    );
    moonHalo.rotation.x = Math.PI / 2;
    moonHalo.position.y = 0.05;
    root.add(moonHalo);

    cosmeticUpdate = (elapsed: number) => {
      const s = 0.95 + Math.sin(elapsed * 2.4) * 0.08;
      moonHalo.scale.setScalar(s);
    };
  }

  return {
    root,
    bodyPivot,
    torsoPivot,
    headPivot,
    leftArm: leftA.shoulder,
    rightArm: rightA.shoulder,
    leftForearm: leftA.forearmPivot,
    rightForearm: rightA.forearmPivot,
    leftLeg: leftL.hip,
    rightLeg: rightL.hip,
    leftKnee: leftL.knee,
    rightKnee: rightL.knee,
    drapePivot,
    gaitPhase: Math.random() * Math.PI * 2,
    cosmeticUpdate,
  };
}

