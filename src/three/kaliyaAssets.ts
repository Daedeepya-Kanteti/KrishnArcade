// Stylized low-poly 3D procedural assets for Kaliya Dodge 3D (Yamuna River Survival).
// Zero external .glb models or image dependencies.

import * as THREE from 'three';

export interface LotusPadVisual {
  group: THREE.Group;
  rimMat: THREE.MeshBasicMaterial;
  telegraphRing: THREE.Mesh;
  telegraphMat: THREE.MeshBasicMaterial;
  fillMat: THREE.MeshBasicMaterial;
  fillDisc: THREE.Mesh;
  hitDisc: THREE.Mesh;
  padIndex: number;
}

/** Floating low-poly lotus pad with outer rose/gold petals, rim aura, and strike telegraph rings. */
export function createLotusPadModel(padIndex: number, isCenter = false): LotusPadVisual {
  const group = new THREE.Group();

  const leafMat = new THREE.MeshStandardMaterial({
    color: isCenter ? 0x0f766e : 0x15803d,
    roughness: 0.72,
    metalness: 0.06,
    flatShading: true,
  });
  const innerLeafMat = new THREE.MeshStandardMaterial({
    color: isCenter ? 0x14b8a6 : 0x16a34a,
    roughness: 0.62,
    metalness: 0.08,
    flatShading: true,
  });
  const petalOuterMat = new THREE.MeshStandardMaterial({
    color: isCenter ? 0xf59e0b : 0xf472b6,
    emissive: isCenter ? 0xd97706 : 0xbe185d,
    emissiveIntensity: 0.22,
    roughness: 0.52,
    metalness: 0.1,
    flatShading: true,
  });
  const petalInnerMat = new THREE.MeshStandardMaterial({
    color: isCenter ? 0xfef08a : 0xfbcfe8,
    emissive: isCenter ? 0xf59e0b : 0xf472b6,
    emissiveIntensity: 0.18,
    roughness: 0.45,
    flatShading: true,
  });

  // Base lilypad disc resting flush at water y=0
  const baseR = isCenter ? 1.02 : 0.94;
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(baseR, baseR * 0.92, 0.12, 10),
    leafMat
  );
  pad.position.y = 0.02;
  pad.receiveShadow = true;
  pad.castShadow = true;
  group.add(pad);

  // Inner stepped lotus cushion
  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(baseR * 0.72, baseR * 0.8, 0.07, 10),
    innerLeafMat
  );
  inner.position.y = 0.095;
  inner.receiveShadow = true;
  group.add(inner);

  // Ring of 8 curled low-poly lotus petals
  const petalGeo = new THREE.OctahedronGeometry(0.18, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(
      petalGeo,
      i % 2 === 0 ? petalOuterMat : petalInnerMat
    );
    petal.scale.set(1.15, 0.42, 1.85);
    petal.position.set(
      Math.cos(a) * (baseR * 0.82),
      0.16,
      Math.sin(a) * (baseR * 0.82)
    );
    petal.rotation.y = -a + Math.PI / 2;
    petal.rotation.x = -0.38;
    group.add(petal);
  }

  // Subtle glowing outline ring (gold when Krishna stands here, teal otherwise)
  const rimMat = new THREE.MeshBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(baseR + 0.1, 0.032, 5, 24), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.05;
  group.add(rim);

  // Red/amber telegraph strike ring (pulses brightly before Kaliya strikes)
  const telegraphMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const telegraphRing = new THREE.Mesh(
    new THREE.TorusGeometry(baseR + 0.24, 0.068, 6, 26),
    telegraphMat
  );
  telegraphRing.rotation.x = Math.PI / 2;
  telegraphRing.position.y = 0.15;
  telegraphRing.visible = false;
  group.add(telegraphRing);

  // Expanding crimson/amber warning fill disc inside the pad
  const fillMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const fillDisc = new THREE.Mesh(new THREE.CircleGeometry(baseR * 0.94, 24), fillMat);
  fillDisc.rotation.x = -Math.PI / 2;
  fillDisc.position.y = 0.14;
  fillDisc.visible = false;
  group.add(fillDisc);

  // Generous invisible raycast hit disc for snappy tap/click hopping
  const hitDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(baseR + 0.28, baseR + 0.28, 0.42, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitDisc.position.y = 0.18;
  hitDisc.userData = { padIndex };
  group.add(hitDisc);

  return {
    group,
    rimMat,
    telegraphRing,
    telegraphMat,
    fillMat,
    fillDisc,
    hitDisc,
    padIndex,
  };
}

export interface KaliyaSerpentVisual {
  root: THREE.Group;
  headGroup: THREE.Group;
  eyeMat: THREE.MeshStandardMaterial;
  hoodMat: THREE.MeshStandardMaterial;
  baseAngle: number;
  baseRadius: number;
  phase: number;
}

/** Stylized low-poly Kaliya cobra hood rising from the dark Yamuna waters. */
export function createKaliyaHeadModel(
  baseAngle: number,
  baseRadius: number,
  scale: number,
  glowTex: THREE.CanvasTexture,
  phase: number
): KaliyaSerpentVisual {
  const root = new THREE.Group();

  const scaleMat = new THREE.MeshStandardMaterial({
    color: 0x0f2e2b,
    roughness: 0.34,
    metalness: 0.42,
    flatShading: true,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0x1e4d45,
    roughness: 0.56,
    metalness: 0.2,
    flatShading: true,
  });
  const hoodMat = new THREE.MeshStandardMaterial({
    color: 0x134e4a,
    emissive: 0x042f2e,
    emissiveIntensity: 0.35,
    roughness: 0.38,
    metalness: 0.32,
    flatShading: true,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 0.65,
    roughness: 0.45,
    flatShading: true,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.8,
    roughness: 0.15,
  });

  // Curved cobra neck rising from water (facing local +Z inward toward arena center)
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.6, -0.45),
    new THREE.Vector3(0, 0.55, -0.3),
    new THREE.Vector3(0, 1.65, -0.05),
    new THREE.Vector3(0, 2.25, 0.42),
  ]);
  const neck = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.3, 7, false), scaleMat);
  neck.castShadow = true;
  root.add(neck);

  // Subtle belly ridges along front of neck
  for (let i = 0; i < 4; i++) {
    const p = curve.getPoint(0.28 + i * 0.17);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.14), bellyMat);
    seg.position.set(p.x, p.y, p.z + 0.24);
    root.add(seg);
  }

  // Articulated cobra hood + snout + glowing amber eyes
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.28, 0.42);
  root.add(headGroup);

  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.42, 0.96, 8), hoodMat);
  hood.scale.set(1.22, 1.05, 0.32);
  hood.position.set(0, 0.08, -0.14);
  hood.castShadow = true;
  headGroup.add(hood);

  // Crimson spectacle markings on flared hood
  [-0.36, 0.36].forEach((mx) => {
    const mark = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 5, 10), crimsonMat);
    mark.position.set(mx, 0.18, 0.08);
    headGroup.add(mark);
  });

  // Angular serpent snout
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.86, 6), scaleMat);
  snout.rotation.x = Math.PI / 2 + 0.12;
  snout.position.set(0, 0.12, 0.34);
  snout.castShadow = true;
  headGroup.add(snout);

  // Crest crown horn
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), crimsonMat);
  crest.scale.set(0.65, 1.35, 0.8);
  crest.position.set(0, 0.56, 0.02);
  headGroup.add(crest);

  // Glowing amber eyes + additive halo sprites
  [-0.22, 0.22].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 7, 7), eyeMat);
    eye.position.set(ex, 0.26, 0.25);
    headGroup.add(eye);

    const eyeHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xfb923c,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    eyeHalo.scale.set(0.75, 0.75, 1);
    eyeHalo.position.copy(eye.position);
    headGroup.add(eyeHalo);
  });

  // Flickering forked crimson tongue
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.38), crimsonMat);
  tongue.position.set(0, 0.02, 0.82);
  headGroup.add(tongue);

  // Coil ripple collar at waterline
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.58, 0.16, 6, 14),
    scaleMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.02, -0.36);
  root.add(collar);

  root.scale.setScalar(scale);
  root.position.set(Math.cos(baseAngle) * baseRadius, 0, Math.sin(baseAngle) * baseRadius);
  root.lookAt(0, 0, 0);

  return {
    root,
    headGroup,
    eyeMat,
    hoodMat,
    baseAngle,
    baseRadius,
    phase,
  };
}

/** Golden floating Flute Note collectible hovering over a safe lotus pad. */
export function createGoldenFluteNote(glowTex: THREE.CanvasTexture): THREE.Group {
  const group = new THREE.Group();

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x92400e,
    emissiveIntensity: 0.28,
    roughness: 0.34,
    metalness: 0.55,
    flatShading: true,
  });
  const tealMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x0f766e,
    emissiveIntensity: 0.28,
    roughness: 0.35,
    metalness: 0.25,
  });
  const darkDetailMat = new THREE.MeshStandardMaterial({
    color: 0x291a0a,
    roughness: 0.8,
    metalness: 0.1,
  });

  // Crisp, clearly readable golden bamboo bansuri angled playfully
  const fluteGroup = new THREE.Group();
  fluteGroup.rotation.z = -0.32;
  fluteGroup.position.y = 0.06;

  const flute = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.082, 1.38, 10), goldMat);
  flute.rotation.z = Math.PI / 2;
  fluteGroup.add(flute);

  // Contrasting teal silk bands near each end
  [-0.42, 0.42].forEach((bx) => {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.094, 0.024, 6, 12), tealMat);
    band.rotation.y = Math.PI / 2;
    band.position.x = bx;
    fluteGroup.add(band);
  });

  // Dark finger holes along the front and back for instant silhouette clarity
  [-0.24, -0.08, 0.08, 0.24].forEach((hx) => {
    const holeFront = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.04, 8), darkDetailMat);
    holeFront.rotation.x = Math.PI / 2;
    holeFront.position.set(hx, 0, 0.072);
    fluteGroup.add(holeFront);

    const holeBack = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.04, 8), darkDetailMat);
    holeBack.rotation.x = Math.PI / 2;
    holeBack.position.set(hx, 0, -0.072);
    fluteGroup.add(holeBack);
  });

  // Decorative dark-gold end cap & small hanging teal tassel
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.07, 10), darkDetailMat);
  cap.rotation.z = Math.PI / 2;
  cap.position.x = -0.69;
  fluteGroup.add(cap);

  const tasselCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 6), tealMat);
  tasselCord.position.set(0.56, -0.14, 0);
  fluteGroup.add(tasselCord);
  const tasselTip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 6), tealMat);
  tasselTip.position.set(0.56, -0.3, 0);
  fluteGroup.add(tasselTip);

  group.add(fluteGroup);

  // Subtle non-blinding locator ring beneath the flute
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.026, 6, 24),
    new THREE.MeshBasicMaterial({
      color: 0x5eead4,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.26;
  group.add(ring);

  // Very soft subtle glow so the flute stands out without washing out into glare
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  halo.scale.set(1.25, 1.25, 1);
  group.add(halo);

  return group;
}

/** Floating golden river lantern buoy framing the Yamuna arena. */
export function createRiverLanternBuoy(glowTex: THREE.CanvasTexture): THREE.Group {
  const group = new THREE.Group();

  const lotusMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.7,
    flatShading: true,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.1, 8), lotusMat);
  base.position.y = 0.03;
  group.add(base);

  const flame = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffa726,
      emissiveIntensity: 1.15,
      roughness: 0.25,
    })
  );
  flame.position.y = 0.24;
  flame.scale.set(0.9, 1.3, 0.9);
  group.add(flame);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffc86b,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  halo.scale.set(1.35, 1.35, 1);
  halo.position.y = 0.3;
  group.add(halo);

  return group;
}
