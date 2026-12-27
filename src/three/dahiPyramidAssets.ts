// Procedural 3D Govinda pyramid formations, level presets, courtyard archway,
// and human Govinda figure builder for Dahi Handi 3D. Zero external assets.

import * as THREE from 'three';
import { createArticulatedCharacter, ArticulatedCharacterRig } from './humanCharacter';
import { getSurfaceTextures } from './pbrMaterials';
import { createLanternPillar } from './sceneUtils';

export interface PyramidFormationDef {
  id: string;
  name: string;
  shortLabel: string;
  rows: number[]; // bottom -> top count per row
  rowOffsets?: number[]; // optional X shift per row (in spacing units) for lean/asymmetry
  stability: number; // 1-100 visual stability metric
  trait: string;
}

export const TIER_STEP_Y = 0.94;
export const GOVINDA_SPACING_X = 0.88;
export const KRISHNA_REACH_OFFSET = 0.86;

export function getFormationCrownY(formation: PyramidFormationDef): number {
  return formation.rows.length * TIER_STEP_Y;
}

export function getHandiTargetYForFormation(formation: PyramidFormationDef): number {
  return getFormationCrownY(formation) + KRISHNA_REACH_OFFSET;
}

export const PYRAMID_FORMATIONS: PyramidFormationDef[] = [
  {
    id: 'classic',
    name: 'Classic 4-3-2-1',
    shortLabel: '4-3-2-1',
    rows: [4, 3, 2, 1],
    stability: 88,
    trait: 'Balanced 4-tier triangle',
  },
  {
    id: 'wide_base',
    name: 'Wide Base 5-3-2-1',
    shortLabel: '5-3-2-1',
    rows: [5, 3, 2, 1],
    stability: 95,
    trait: 'Broad extra-steady 4-tier',
  },
  {
    id: 'twin_pillar',
    name: 'Twin Pillar',
    shortLabel: '4-2-2-1',
    rows: [4, 2, 2, 1],
    stability: 74,
    trait: 'Narrow mid-waist 4-tier',
  },
  {
    id: 'narrow_spire',
    name: 'Narrow Spire',
    shortLabel: '2-2-1-1-1',
    rows: [2, 2, 1, 1, 1],
    stability: 64,
    trait: 'Slender 5-tier column',
  },
  {
    id: 'staggered_arch',
    name: 'Staggered Arch',
    shortLabel: '5-2-3-1',
    rows: [5, 2, 3, 1],
    stability: 79,
    trait: 'Wide arch-bridged 4-tier',
  },
  {
    id: 'shielded_core',
    name: 'Shielded Core',
    shortLabel: '4-4-2-1',
    rows: [4, 4, 2, 1],
    stability: 92,
    trait: 'Reinforced double-row base',
  },
  {
    id: 'leaning_tower',
    name: 'Leaning Tower',
    shortLabel: '3-3-2-2-1',
    rows: [3, 3, 2, 2, 1],
    rowOffsets: [-0.22, -0.05, 0.14, 0.28, 0.34],
    stability: 68,
    trait: 'Offset swaying 5-tier',
  },
  {
    id: 'balanced_diamond',
    name: 'Balanced Diamond',
    shortLabel: '3-4-3-2-1',
    rows: [3, 4, 3, 2, 1],
    stability: 84,
    trait: 'Wide-center 5-tier',
  },
  {
    id: 'double_guard',
    name: 'Double Guard',
    shortLabel: '5-4-3-2-1',
    rows: [5, 4, 3, 2, 1],
    stability: 96,
    trait: 'Grand solid 5-tier',
  },
  {
    id: 'royal_tier',
    name: 'Royal Tier',
    shortLabel: '6-5-4-3-2-1',
    rows: [6, 5, 4, 3, 2, 1],
    stability: 99,
    trait: 'Towering 6-tier finale',
  },
];

export interface DahiLevelDef {
  level: number;
  title: string;
  correctFormationId: string;
  handiOffsetX: number;
  swayAmp: number;
  swaySpeed: number;
  description: string;
  clue: string;
  fogColor: number;
  groundColor: number;
  plinthColor: number;
  archColor: number;
  trimColor: number;
  lanternColor: number;
  exposure: number;
}

export const DAHI_LEVELS: DahiLevelDef[] = [
  {
    level: 1,
    title: 'Morning Veranda',
    correctFormationId: 'classic',
    handiOffsetX: 0,
    swayAmp: 0.03,
    swaySpeed: 1.0,
    description: 'Calm courtyard morning · a modest hanging pot awaits steady harmony.',
    clue: 'Nothing extreme is needed — pick an even, textbook tapering shape.',
    fogColor: 0x16112d,
    groundColor: 0x5c3c2c,
    plinthColor: 0x7c4a2d,
    archColor: 0x8f5b3f,
    trimColor: 0xd99b3a,
    lanternColor: 0xffb347,
    exposure: 1.16,
  },
  {
    level: 2,
    title: 'Courtyard Breeze',
    correctFormationId: 'wide_base',
    handiOffsetX: 0,
    swayAmp: 0.06,
    swaySpeed: 1.2,
    description: 'A shifting breeze brushes the courtyard · footing matters more than usual.',
    clue: 'Favor a broader footprint at the ground for extra grip in light wind.',
    fogColor: 0x10182f,
    groundColor: 0x4c4036,
    plinthColor: 0x6b513e,
    archColor: 0x7c604e,
    trimColor: 0xe3a84f,
    lanternColor: 0xffc15c,
    exposure: 1.16,
  },
  {
    level: 3,
    title: 'Narrow Alley',
    correctFormationId: 'twin_pillar',
    handiOffsetX: 0,
    swayAmp: 0.04,
    swaySpeed: 1.15,
    description: 'Stone walls crowd the middle air · the climb needs room through the center.',
    clue: 'Look for a design that slims down along its middle section.',
    fogColor: 0x1a1026,
    groundColor: 0x55362c,
    plinthColor: 0x734232,
    archColor: 0x864d3b,
    trimColor: 0xd98236,
    lanternColor: 0xffa63a,
    exposure: 1.15,
  },
  {
    level: 4,
    title: 'Archway Bridge',
    correctFormationId: 'staggered_arch',
    handiOffsetX: 0,
    swayAmp: 0.05,
    swaySpeed: 1.25,
    description: 'A wide courtyard span arches beneath the pot · balance weight across the gap.',
    clue: 'Pick one that starts broad, pinches briefly, then widens again above.',
    fogColor: 0x0f1d28,
    groundColor: 0x3b4d3e,
    plinthColor: 0x56644c,
    archColor: 0x74634e,
    trimColor: 0xc2aa5a,
    lanternColor: 0xfde047,
    exposure: 1.16,
  },
  {
    level: 5,
    title: 'Fortified Core',
    correctFormationId: 'shielded_core',
    handiOffsetX: 0,
    swayAmp: 0.08,
    swaySpeed: 1.4,
    description: 'Strong evening gusts rattle the rope · ordinary tapering may shudder.',
    clue: 'Choose the mid-height structure whose lower half stays thickly reinforced.',
    fogColor: 0x1f1024,
    groundColor: 0x5e3438,
    plinthColor: 0x7a4242,
    archColor: 0x8f524a,
    trimColor: 0xe6ad5c,
    lanternColor: 0xff9f45,
    exposure: 1.16,
  },
  {
    level: 6,
    title: 'High Spire Gap',
    correctFormationId: 'narrow_spire',
    handiOffsetX: 0,
    swayAmp: 0.07,
    swaySpeed: 1.45,
    description: 'The pot hangs high through a tight vertical opening above the plaza.',
    clue: 'Reach high without spreading wide — go for the sleekest column.',
    fogColor: 0x0c1930,
    groundColor: 0x3a4256,
    plinthColor: 0x525d76,
    archColor: 0x67728a,
    trimColor: 0x94c5f8,
    lanternColor: 0xffd066,
    exposure: 1.17,
  },
  {
    level: 7,
    title: 'Swaying Balcony',
    correctFormationId: 'leaning_tower',
    handiOffsetX: 0.3,
    swayAmp: 0.09,
    swaySpeed: 1.55,
    description: 'Suspended off-center near the balcony rail · straight climbs fall short.',
    clue: 'Match the drifted rope with an angled stack that shifts rightward.',
    fogColor: 0x20132e,
    groundColor: 0x573b46,
    plinthColor: 0x754e56,
    archColor: 0x885c62,
    trimColor: 0xf1b65b,
    lanternColor: 0xffb857,
    exposure: 1.17,
  },
  {
    level: 8,
    title: 'Festival Diamond',
    correctFormationId: 'balanced_diamond',
    handiOffsetX: 0,
    swayAmp: 0.08,
    swaySpeed: 1.6,
    description: 'Lanterns ring a high pot where poise at waist height steadies the sway.',
    clue: 'Pick the tall formation that flares outward in the middle instead of the ground.',
    fogColor: 0x10202e,
    groundColor: 0x3d4e55,
    plinthColor: 0x54686f,
    archColor: 0x6b7c80,
    trimColor: 0x5eead4,
    lanternColor: 0xffcb6b,
    exposure: 1.18,
  },
  {
    level: 9,
    title: 'Grand Square',
    correctFormationId: 'double_guard',
    handiOffsetX: 0,
    swayAmp: 0.1,
    swaySpeed: 1.7,
    description: 'Fierce midnight winds lash the grand square beneath a towering pot.',
    clue: 'Go with the steadiest tall buildup that tapers evenly all the way up.',
    fogColor: 0x241226,
    groundColor: 0x5c363e,
    plinthColor: 0x7a4649,
    archColor: 0x905850,
    trimColor: 0xf4c26b,
    lanternColor: 0xffc663,
    exposure: 1.18,
  },
  {
    level: 10,
    title: 'Royal Janmashtami',
    correctFormationId: 'royal_tier',
    handiOffsetX: 0,
    swayAmp: 0.11,
    swaySpeed: 1.8,
    description: 'The festival crown hangs at dizzying height above the cheering crowd.',
    clue: 'Only the tallest, most rock-solid crescendo can ever reach this pot.',
    fogColor: 0x120d2a,
    groundColor: 0x4b3b4e,
    plinthColor: 0x6c4c5d,
    archColor: 0x865b63,
    trimColor: 0xfde047,
    lanternColor: 0xffd67f,
    exposure: 1.2,
  },
];

export function getFormationById(id: string): PyramidFormationDef {
  return PYRAMID_FORMATIONS.find((f) => f.id === id) ?? PYRAMID_FORMATIONS[0];
}

export interface FormationSlot {
  row: number; // 0 = bottom
  col: number;
  x: number;
  y: number;
  z: number;
}

/** Computes exact world positions for every Govinda in a formation. */
export function computeFormationSlots(formation: PyramidFormationDef): FormationSlot[] {
  const slots: FormationSlot[] = [];
  for (let r = 0; r < formation.rows.length; r++) {
    const count = formation.rows[r];
    const rowShift = (formation.rowOffsets?.[r] ?? 0) * GOVINDA_SPACING_X;
    for (let c = 0; c < count; c++) {
      const centered = c - (count - 1) / 2;
      slots.push({
        row: r,
        col: c,
        x: centered * GOVINDA_SPACING_X + rowShift,
        y: r * TIER_STEP_Y,
        z: 0,
      });
    }
  }
  return slots;
}

const GOVINDA_TUNICS = [
  0xd97706, // saffron gold
  0x0d9488, // teal
  0xc2410c, // vermilion
  0x4f46e5, // indigo
  0xb91c1c, // crimson
  0x15803d, // emerald
  0xd946ef, // magenta
  0x0284c7, // cobalt
];

export function createGovindaRig(index: number): ArticulatedCharacterRig {
  const baseRole = index % 3 === 0 ? 'balaram' : index % 3 === 1 ? 'sudama' : 'madhumangal';
  const rig = createArticulatedCharacter(baseRole, {
    scale: 0.68,
    faceNegZ: false, // face camera (+Z) proudly
  });
  const tunicColor = GOVINDA_TUNICS[index % GOVINDA_TUNICS.length];
  // Tint garments cleanly so the human pyramid looks vibrantly festive yet distinct
  rig.root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
      if (obj.position.y > 0.78 && obj.position.y < 1.25 && obj.scale.x <= 1.2) {
        const cloned = obj.material.clone();
        cloned.color.lerp(new THREE.Color(tunicColor), 0.52);
        obj.material = cloned;
      }
    }
  });
  // Slight sturdy braced shoulder pose
  rig.leftArm.rotation.z = -0.35;
  rig.rightArm.rotation.z = 0.35;
  rig.leftArm.rotation.x = -0.25;
  rig.rightArm.rotation.x = -0.25;
  return rig;
}

export interface DahiCourtyardBuild {
  root: THREE.Group;
  beamY: number;
  lanternLights: THREE.PointLight[];
  lanternHalos: THREE.Sprite[];
}

export function buildDahiCourtyard(
  level: DahiLevelDef,
  glowTex: THREE.CanvasTexture
): DahiCourtyardBuild {
  const root = new THREE.Group();
  const stone = getSurfaceTextures('sandstone');
  const wood = getSurfaceTextures('wood');

  const correct = getFormationById(level.correctFormationId);
  const targetY = getHandiTargetYForFormation(correct);
  const beamY = Math.max(6.8, targetY + 2.0);

  const groundMat = new THREE.MeshStandardMaterial({
    color: level.groundColor,
    roughness: 0.9,
    metalness: 0.04,
    bumpMap: stone.bumpMap,
    bumpScale: 0.035,
    roughnessMap: stone.roughnessMap,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    color: level.plinthColor,
    roughness: 0.85,
    bumpMap: stone.bumpMap,
    bumpScale: 0.03,
  });
  const archMat = new THREE.MeshStandardMaterial({
    color: level.archColor,
    roughness: 0.84,
    bumpMap: stone.bumpMap,
    bumpScale: 0.038,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: level.trimColor,
    roughness: 0.32,
    metalness: 0.72,
  });
  const beamMat = new THREE.MeshStandardMaterial({
    color: 0x4b2c1a,
    roughness: 0.88,
    bumpMap: wood.bumpMap,
    bumpScale: 0.04,
  });

  // Main courtyard floor
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(16, 17, 0.3, 36), groundMat);
  floor.position.y = -0.15;
  floor.receiveShadow = true;
  root.add(floor);

  // Raised festive stage mat right beneath the pyramid
  const stage = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.7, 0.16, 28), plinthMat);
  stage.position.y = -0.07;
  stage.receiveShadow = true;
  root.add(stage);

  const stageRim = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.07, 8, 36), trimMat);
  stageRim.rotation.x = Math.PI / 2;
  stageRim.position.y = 0.02;
  root.add(stageRim);

  // Subtle decorative golden rangoli inner ring
  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(1.75, 1.9, 32),
    new THREE.MeshBasicMaterial({ color: level.trimColor, transparent: true, opacity: 0.45 })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.015;
  root.add(innerRing);

  // Left & Right tall carved support pillars holding the overhead Handi beam
  const pillarX = 4.65;
  [-pillarX, pillarX].forEach((px) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 1.15), plinthMat);
    base.position.set(px, 0.275, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    root.add(base);

    const col = new THREE.Mesh(new THREE.BoxGeometry(0.66, beamY, 0.66), archMat);
    col.position.set(px, beamY / 2, 0);
    col.castShadow = true;
    col.receiveShadow = true;
    root.add(col);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.36, 1.05), trimMat);
    cap.position.set(px, beamY - 0.18, 0);
    root.add(cap);

    // Subtle chalk/gold height tick markers along both pillars (tiers 1 to 6!)
    for (let t = 1; t <= 6; t++) {
      const tickY = t * TIER_STEP_Y + KRISHNA_REACH_OFFSET;
      if (tickY > beamY - 0.5) continue;
      const tick = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.06, 0.72),
        new THREE.MeshStandardMaterial({
          color: t === correct.rows.length ? 0xfde047 : 0xd4a373,
          emissive: t === correct.rows.length ? 0xf59e0b : 0x000000,
          emissiveIntensity: t === correct.rows.length ? 0.9 : 0,
          roughness: 0.4,
        })
      );
      tick.position.set(px, tickY, 0);
      root.add(tick);
    }
  });

  // Overhead sturdy wooden beam spanning the two pillars
  const beam = new THREE.Mesh(new THREE.BoxGeometry(pillarX * 2 + 1.4, 0.38, 0.46), beamMat);
  beam.position.set(0, beamY + 0.14, 0);
  beam.castShadow = true;
  root.add(beam);

  // Festive marigold garland bunting draped along the overhead beam
  const marigoldColors = [0xf59e0b, 0xf97316, 0xfde047];
  const flowerGeo = new THREE.SphereGeometry(0.11, 7, 6);
  for (let i = -14; i <= 14; i++) {
    const u = i / 14;
    const fx = u * (pillarX - 0.35);
    const fy = beamY - 0.08 - Math.sin(Math.abs(u) * Math.PI) * 0.28;
    const fMat = new THREE.MeshStandardMaterial({
      color: marigoldColors[Math.abs(i) % marigoldColors.length],
      emissive: 0xb45309,
      emissiveIntensity: 0.2,
      roughness: 0.85,
    });
    const fl = new THREE.Mesh(flowerGeo, fMat);
    fl.position.set(fx, fy, 0.26);
    root.add(fl);
  }

  // Curved low sandstone back wall parapet for depth & framing
  const wallArc = new THREE.Mesh(
    new THREE.CylinderGeometry(8.5, 8.7, 1.35, 24, 1, true, Math.PI * 0.65, Math.PI * 0.7),
    new THREE.MeshStandardMaterial({
      color: level.archColor,
      roughness: 0.88,
      bumpMap: stone.bumpMap,
      bumpScale: 0.03,
      side: THREE.DoubleSide,
    })
  );
  wallArc.position.y = 0.675;
  root.add(wallArc);

  // Corner festive lanterns with warm lighting
  const lanternLights: THREE.PointLight[] = [];
  const lanternHalos: THREE.Sprite[] = [];
  [
    [-5.8, -2.4],
    [5.8, -2.4],
    [-4.8, 3.2],
    [4.8, 3.2],
  ].forEach(([lx, lz]) => {
    const lp = createLanternPillar(2.55, false);
    lp.position.set(lx, 0, lz);
    root.add(lp);

    const pLight = new THREE.PointLight(level.lanternColor, 5.2, 12, 1.6);
    pLight.position.set(lx * 0.9, 2.45, lz * 0.9);
    root.add(pLight);
    lanternLights.push(pLight);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: level.lanternColor,
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.scale.set(2.2, 2.2, 1);
    halo.position.set(lx, 2.42, lz);
    root.add(halo);
    lanternHalos.push(halo);
  });

  // Glowing ground diyas arranged around the stage rim
  const diyaGeo = new THREE.CylinderGeometry(0.11, 0.07, 0.08, 8);
  const flameGeo = new THREE.ConeGeometry(0.04, 0.12, 6);
  const diyaMat = new THREE.MeshStandardMaterial({ color: 0x9a4a24, roughness: 0.72 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const dx = Math.cos(a) * 4.55;
    const dz = Math.sin(a) * 4.55;
    const diya = new THREE.Mesh(diyaGeo, diyaMat);
    diya.position.set(dx, 0.06, dz);
    const fl = new THREE.Mesh(flameGeo, flameMat);
    fl.position.set(dx, 0.15, dz);
    root.add(diya, fl);
  }

  return { root, beamY, lanternLights, lanternHalos };
}
