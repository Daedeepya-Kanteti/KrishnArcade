// Stylized low-poly 3D procedural models for KrishnArcade 3D.
// Zero external .glb models or image dependencies.

import * as THREE from 'three';

export function createKrishnaModel(): THREE.Group {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.48,
    metalness: 0.04,
    emissive: 0x0369a1,
    emissiveIntensity: 0.18,
    flatShading: true,
  });
  const dhotiMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.68,
    metalness: 0.06,
    flatShading: true,
  });
  const sashMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.62,
    metalness: 0.06,
    flatShading: true,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.85,
    metalness: 0.05,
    flatShading: true,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.25,
    metalness: 0.85,
    emissive: 0xd97706,
    emissiveIntensity: 0.22,
    flatShading: true,
  });
  const featherTealMat = new THREE.MeshStandardMaterial({
    color: 0x0d9488,
    emissive: 0x14b8a6,
    emissiveIntensity: 0.55,
    roughness: 0.35,
    metalness: 0.2,
    flatShading: true,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

  // Yellow silk dhoti base (pivoted at y=0)
  const dhoti = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.29, 0.44, 7), dhotiMat);
  dhoti.position.y = 0.22;
  dhoti.castShadow = true;
  group.add(dhoti);

  // Red waistband sash
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.042, 6, 8), sashMat);
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 0.44;
  group.add(sash);

  // Sky-blue torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.28, 7), skinMat);
  torso.position.y = 0.57;
  torso.castShadow = true;
  group.add(torso);

  // Head
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), skinMat);
  head.position.y = 0.86;
  head.castShadow = true;
  group.add(head);

  // Curly dark hair cap
  const hair = new THREE.Mesh(new THREE.IcosahedronGeometry(0.215, 0), hairMat);
  hair.position.set(0, 0.94, 0.05);
  hair.scale.set(1.06, 0.72, 1.04);
  group.add(hair);

  // Eyes facing -Z (forward)
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeMat);
  eyeL.position.set(-0.075, 0.87, -0.195);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), eyeMat);
  eyeR.position.set(0.075, 0.87, -0.195);
  group.add(eyeL, eyeR);

  // Tilak dot on forehead
  const tilak = new THREE.Mesh(
    new THREE.ConeGeometry(0.026, 0.055, 4),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
  );
  tilak.position.set(0, 0.95, -0.2);
  tilak.rotation.x = -0.3;
  group.add(tilak);

  // Golden crown
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.14, 6), goldMat);
  crown.position.y = 1.08;
  crown.castShadow = true;
  group.add(crown);

  // Glowing peacock feather rising from crown
  const featherGroup = new THREE.Group();
  featherGroup.position.set(0.06, 1.13, 0.02);
  featherGroup.rotation.z = -0.28;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.34, 5), goldMat);
  stem.position.y = 0.16;
  const plume = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), featherTealMat);
  plume.scale.set(0.85, 1.25, 0.38);
  plume.position.y = 0.32;
  const plumeEye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), goldMat);
  plumeEye.position.set(0, 0.32, -0.02);
  featherGroup.add(stem, plume, plumeEye);
  group.add(featherGroup);

  // Tiny golden bamboo flute held horizontally in front
  const flute = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.5, 6), goldMat);
  flute.rotation.z = Math.PI / 2 - 0.18;
  flute.position.set(0.05, 0.64, -0.22);
  group.add(flute);

  return group;
}

export function createGuardModel(role: 'yashoda' | 'gopi'): {
  group: THREE.Group;
  halo: THREE.Group;
  lanternGlow: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  const sariHex = role === 'yashoda' ? 0xbe123c : 0x7e22ce;
  const trimHex = role === 'yashoda' ? 0xfbbf24 : 0x2dd4bf;

  const sariMat = new THREE.MeshStandardMaterial({
    color: sariHex,
    roughness: 0.72,
    metalness: 0.06,
    flatShading: true,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimHex,
    roughness: 0.32,
    metalness: 0.68,
    flatShading: true,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf4c79a,
    roughness: 0.65,
    metalness: 0.02,
    flatShading: true,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    roughness: 0.85,
    flatShading: true,
  });

  // Pleated sari skirt (pivot y=0)
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 0.54, 8), sariMat);
  skirt.position.y = 0.27;
  skirt.castShadow = true;
  group.add(skirt);

  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.305, 0.03, 5, 8), trimMat);
  hem.rotation.x = Math.PI / 2;
  hem.position.y = 0.06;
  group.add(hem);

  // Upper torso / dupatta
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.28, 7), sariMat);
  torso.position.y = 0.66;
  torso.castShadow = true;
  group.add(torso);

  // Head
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.19, 1), skinMat);
  head.position.y = 0.94;
  head.castShadow = true;
  group.add(head);

  // Hair bun + jasmine gajra
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 7), hairMat);
  bun.position.set(0, 0.95, 0.18);
  group.add(bun);

  const gajra = new THREE.Mesh(
    new THREE.TorusGeometry(0.1, 0.024, 5, 8),
    new THREE.MeshBasicMaterial({ color: 0xfffbeb })
  );
  gajra.position.set(0, 0.95, 0.15);
  group.add(gajra);

  // Handheld brass lantern facing forward (-Z) to make direction unmistakable
  const lanternGlow = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xf97316,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), lanternGlow);
  lantern.position.set(0, 0.62, -0.34);
  group.add(lantern);

  const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 4), trimMat);
  pointer.rotation.x = -Math.PI / 2;
  pointer.position.set(0, 0.08, -0.38);
  group.add(pointer);

  // Distracted peacock-feather floating halo (hidden until distracted)
  const halo = new THREE.Group();
  halo.visible = false;
  halo.position.y = 1.24;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.024, 6, 16),
    new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x14b8a6,
      emissiveIntensity: 1.5,
      roughness: 0.3,
    })
  );
  ring.rotation.x = Math.PI / 2;
  const feather = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.09, 0),
    new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x0d9488,
      emissiveIntensity: 1.2,
      flatShading: true,
    })
  );
  feather.position.set(0.24, 0.05, 0);
  feather.scale.set(0.8, 1.3, 0.4);
  halo.add(ring, feather);
  group.add(halo);

  return { group, halo, lanternGlow };
}

export function createMakhanPotModel(): THREE.Group {
  const group = new THREE.Group();

  const clayMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.56,
    metalness: 0.08,
    flatShading: true,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfcd34d,
    roughness: 0.24,
    metalness: 0.85,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.55,
    flatShading: true,
  });
  const butterMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfef3c7,
    emissiveIntensity: 0.45,
    roughness: 0.4,
    flatShading: true,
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
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 10), clayMat);
  body.castShadow = true;
  group.add(body);

  // Decorative brass waist band & rim
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.028, 6, 10), goldMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.29;
  group.add(band);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.032, 6, 10), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.58;
  group.add(rim);

  // Overflowing golden-cream makhan mound
  const butter1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 0), butterMat);
  butter1.position.set(0, 0.62, 0);
  butter1.scale.set(1.2, 0.72, 1.2);
  const butter2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), butterMat);
  butter2.position.set(0.08, 0.7, 0.05);
  group.add(butter1, butter2);

  // Subtle floor aura halo ring
  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.022, 6, 20),
    new THREE.MeshBasicMaterial({
      color: 0xfcd34d,
      transparent: true,
      opacity: 0.72,
    })
  );
  aura.rotation.x = Math.PI / 2;
  aura.position.y = 0.03;
  group.add(aura);

  return group;
}

export function createSandstonePillarProp(): THREE.Group {
  const group = new THREE.Group();
  const sandMat = new THREE.MeshStandardMaterial({
    color: 0xd69a5c,
    roughness: 0.84,
    metalness: 0.05,
    flatShading: true,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    roughness: 0.68,
    metalness: 0.12,
    flatShading: true,
  });
  const marigoldMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.72,
    flatShading: true,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.2, 0.72), accentMat);
  base.position.y = 0.1;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.92, 6), sandMat);
  col.position.y = 0.66;
  col.castShadow = true;
  col.receiveShadow = true;
  group.add(col);

  const garland = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 5, 8), marigoldMat);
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
  const clayMat = new THREE.MeshStandardMaterial({
    color: 0xc2410c,
    roughness: 0.72,
    metalness: 0.06,
    flatShading: true,
  });
  const clayLight = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.64,
    metalness: 0.08,
    flatShading: true,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.3,
    metalness: 0.75,
    flatShading: true,
  });

  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.18, 0.02),
    new THREE.Vector2(0.32, 0.25),
    new THREE.Vector2(0.28, 0.44),
    new THREE.Vector2(0.16, 0.54),
    new THREE.Vector2(0.21, 0.6),
  ];
  const bigPot = new THREE.Mesh(new THREE.LatheGeometry(pts, 9), clayMat);
  bigPot.castShadow = true;
  bigPot.receiveShadow = true;
  group.add(bigPot);

  const bigRim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 5, 9), brassMat);
  bigRim.rotation.x = Math.PI / 2;
  bigRim.position.y = 0.6;
  group.add(bigRim);

  const topPot = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 7), clayLight);
  topPot.position.y = 0.72;
  topPot.scale.set(1, 0.85, 1);
  topPot.castShadow = true;
  group.add(topPot);

  const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 5, 8), brassMat);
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

  const clayMat = new THREE.MeshStandardMaterial({
    color: 0xc2410c,
    roughness: 0.58,
    metalness: 0.08,
    flatShading: true,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfcd34d,
    roughness: 0.26,
    metalness: 0.82,
    emissive: 0xd97706,
    emissiveIntensity: 0.28,
    flatShading: true,
  });
  const marigoldMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    roughness: 0.72,
    flatShading: true,
  });
  const butterMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfef3c7,
    emissiveIntensity: 0.35,
    roughness: 0.4,
    flatShading: true,
  });

  // Braided rope hanging down from ceiling pivot (0, 2.2, 0)
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.9, 6), goldMat);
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
  const lowerMesh = new THREE.Mesh(new THREE.LatheGeometry(lowerPts, 11), clayMat);
  lowerMesh.castShadow = true;
  lowerHalf.add(lowerMesh);

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.045, 6, 11), goldMat);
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
  const upperMesh = new THREE.Mesh(new THREE.LatheGeometry(upperPts, 11), clayMat);
  upperMesh.castShadow = true;
  upperHalf.add(upperMesh);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 11), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.55;
  upperHalf.add(rim);

  const butter = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), butterMat);
  butter.scale.set(1.2, 0.65, 1.2);
  butter.position.y = 0.58;
  upperHalf.add(butter);

  // Marigold garland beads around pot neck
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bead = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.085, 0),
      i % 2 === 0 ? marigoldMat : goldMat
    );
    bead.position.set(Math.cos(a) * 0.48, 0.46, Math.sin(a) * 0.48);
    upperHalf.add(bead);
  }

  root.add(lowerHalf, upperHalf);
  return { root, upperHalf, lowerHalf, rope };
}
