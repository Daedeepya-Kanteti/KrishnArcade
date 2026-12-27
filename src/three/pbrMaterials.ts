// Lightweight procedural PBR CanvasTexture bump & roughness library for KrishnArcade 3D.
// Gives sandstone tiles, aged wood, woven cotton/silk fabric, terracotta clay, and carved stone
// realistic surface micro-detail under festival lighting with zero external asset dependencies.

import * as THREE from 'three';

export type SurfaceKind = 'sandstone' | 'wood' | 'fabric' | 'terracotta' | 'stone' | 'rope';

export interface SurfaceTexturePair {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

const cache = new Map<SurfaceKind, SurfaceTexturePair>();

function makeSeededRand(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.userData.sharedCache = true;
  tex.needsUpdate = true;
  return tex;
}

function generateSandstone(): SurfaceTexturePair {
  const size = 256;
  const bC = document.createElement('canvas');
  const rC = document.createElement('canvas');
  bC.width = rC.width = size;
  bC.height = rC.height = size;
  const b = bC.getContext('2d')!;
  const r = rC.getContext('2d')!;
  const rand = makeSeededRand(411);

  b.fillStyle = '#888888';
  b.fillRect(0, 0, size, size);
  r.fillStyle = '#cfcfcf';
  r.fillRect(0, 0, size, size);

  // Fine sandy strata & pores
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 5;
    const h = 1 + rand() * 2.5;
    const v = Math.floor(105 + rand() * 82);
    b.fillStyle = `rgba(${v},${v},${v},0.3)`;
    b.fillRect(x, y, w, h);

    const rv = Math.floor(175 + rand() * 68);
    r.fillStyle = `rgba(${rv},${rv},${rv},0.28)`;
    r.fillRect(x, y, w, h);
  }

  // Carved block seams
  b.strokeStyle = 'rgba(35,35,35,0.72)';
  b.lineWidth = 4;
  for (let row = 0; row < 4; row++) {
    const y = row * 64;
    b.beginPath();
    b.moveTo(0, y);
    b.lineTo(size, y);
    b.stroke();
    const offset = row % 2 === 0 ? 0 : 64;
    for (let col = 0; col < 2; col++) {
      const x = (col * 128 + offset) % size;
      b.beginPath();
      b.moveTo(x, y);
      b.lineTo(x, y + 64);
      b.stroke();
    }
  }

  return {
    bumpMap: finalizeTexture(bC, 2, 2),
    roughnessMap: finalizeTexture(rC, 2, 2),
  };
}

function generateWood(): SurfaceTexturePair {
  const size = 256;
  const bC = document.createElement('canvas');
  const rC = document.createElement('canvas');
  bC.width = rC.width = size;
  bC.height = rC.height = size;
  const b = bC.getContext('2d')!;
  const r = rC.getContext('2d')!;
  const rand = makeSeededRand(823);

  b.fillStyle = '#808080';
  b.fillRect(0, 0, size, size);
  r.fillStyle = '#c8c8c8';
  r.fillRect(0, 0, size, size);

  // Horizontal aged wood grain fibers
  for (let y = 0; y < size; y += 2) {
    const v = Math.floor(90 + Math.sin(y * 0.22) * 28 + rand() * 34);
    b.fillStyle = `rgba(${v},${v},${v},0.48)`;
    b.fillRect(0, y, size, 2);

    const rv = Math.floor(170 + rand() * 60);
    r.fillStyle = `rgba(${rv},${rv},${rv},0.35)`;
    r.fillRect(0, y, size, 2);
  }

  // Subtle plank splits
  b.strokeStyle = 'rgba(28,28,28,0.65)';
  b.lineWidth = 3;
  for (let p = 1; p < 4; p++) {
    b.beginPath();
    b.moveTo(0, p * 64);
    b.lineTo(size, p * 64);
    b.stroke();
  }

  return {
    bumpMap: finalizeTexture(bC, 1, 1),
    roughnessMap: finalizeTexture(rC, 1, 1),
  };
}

function generateFabric(): SurfaceTexturePair {
  const size = 128;
  const bC = document.createElement('canvas');
  const rC = document.createElement('canvas');
  bC.width = rC.width = size;
  bC.height = rC.height = size;
  const b = bC.getContext('2d')!;
  const r = rC.getContext('2d')!;

  b.fillStyle = '#7e7e7e';
  b.fillRect(0, 0, size, size);
  r.fillStyle = '#e2e2e2'; // naturally matte woven cloth
  r.fillRect(0, 0, size, size);

  // Crisp fine warp & weft cotton/silk weave
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const over = ((x + y) / 4) % 2 === 0;
      b.fillStyle = over ? '#a8a8a8' : '#646464';
      b.fillRect(x, y, 3, 2);
      b.fillStyle = over ? '#666666' : '#a4a4a4';
      b.fillRect(x, y + 2, 2, 2);

      r.fillStyle = over ? '#dcdcdc' : '#ededed';
      r.fillRect(x, y, 4, 4);
    }
  }

  return {
    bumpMap: finalizeTexture(bC, 3, 3),
    roughnessMap: finalizeTexture(rC, 3, 3),
  };
}

function generateTerracotta(): SurfaceTexturePair {
  const size = 256;
  const bC = document.createElement('canvas');
  const rC = document.createElement('canvas');
  bC.width = rC.width = size;
  bC.height = rC.height = size;
  const b = bC.getContext('2d')!;
  const r = rC.getContext('2d')!;
  const rand = makeSeededRand(1291);

  b.fillStyle = '#848484';
  b.fillRect(0, 0, size, size);
  r.fillStyle = '#c4c4c4';
  r.fillRect(0, 0, size, size);

  // Subtle lathe wheel rings
  for (let y = 0; y < size; y += 3) {
    const shade = Math.floor(116 + Math.sin(y * 0.45) * 20);
    b.fillStyle = `rgba(${shade},${shade},${shade},0.35)`;
    b.fillRect(0, y, size, 2);
  }

  // Hand-thrown porous clay speckles
  for (let i = 0; i < 1800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 0.8 + rand() * 2.2;
    const v = rand() > 0.5 ? 168 : 78;
    b.fillStyle = `rgba(${v},${v},${v},0.25)`;
    b.beginPath();
    b.arc(x, y, rad, 0, Math.PI * 2);
    b.fill();

    const rv = Math.floor(165 + rand() * 72);
    r.fillStyle = `rgba(${rv},${rv},${rv},0.24)`;
    r.fillRect(x, y, rad * 1.4, rad * 1.4);
  }

  return {
    bumpMap: finalizeTexture(bC, 1, 1),
    roughnessMap: finalizeTexture(rC, 1, 1),
  };
}

function generateStone(): SurfaceTexturePair {
  const size = 256;
  const bC = document.createElement('canvas');
  const rC = document.createElement('canvas');
  bC.width = rC.width = size;
  bC.height = rC.height = size;
  const b = bC.getContext('2d')!;
  const r = rC.getContext('2d')!;
  const rand = makeSeededRand(2049);

  b.fillStyle = '#858585';
  b.fillRect(0, 0, size, size);
  r.fillStyle = '#cbcbcb';
  r.fillRect(0, 0, size, size);

  for (let i = 0; i < 2000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1.5 + rand() * 6;
    const v = Math.floor(86 + rand() * 96);
    b.fillStyle = `rgba(${v},${v},${v},0.28)`;
    b.fillRect(x, y, s, s * 0.75);

    const rv = Math.floor(165 + rand() * 70);
    r.fillStyle = `rgba(${rv},${rv},${rv},0.26)`;
    r.fillRect(x, y, s, s);
  }

  // Subtle chiseled fissures
  b.strokeStyle = 'rgba(40,40,40,0.45)';
  b.lineWidth = 1.6;
  for (let c = 0; c < 6; c++) {
    b.beginPath();
    let cx = rand() * size;
    let cy = rand() * size;
    b.moveTo(cx, cy);
    for (let s = 0; s < 4; s++) {
      cx += (rand() - 0.5) * 44;
      cy += (rand() - 0.5) * 44;
      b.lineTo(cx, cy);
    }
    b.stroke();
  }

  return {
    bumpMap: finalizeTexture(bC, 1, 1),
    roughnessMap: finalizeTexture(rC, 1, 1),
  };
}

function generateRope(): SurfaceTexturePair {
  const size = 128;
  const bC = document.createElement('canvas');
  const rC = document.createElement('canvas');
  bC.width = rC.width = size;
  bC.height = rC.height = size;
  const b = bC.getContext('2d')!;
  const r = rC.getContext('2d')!;
  const rand = makeSeededRand(3371);

  b.fillStyle = '#5e5e5e';
  b.fillRect(0, 0, size, size);
  r.fillStyle = '#dfdfdf'; // naturally fibrous matte hemp
  r.fillRect(0, 0, size, size);

  // Diagonal braided strands wrapping seamlessly
  for (let i = -size; i < size * 2; i += 14) {
    const grad = b.createLinearGradient(i, 0, i + 12, 12);
    grad.addColorStop(0, '#363636');
    grad.addColorStop(0.5, '#d6d6d6');
    grad.addColorStop(1, '#383838');
    b.strokeStyle = grad;
    b.lineWidth = 8;
    b.beginPath();
    b.moveTo(i, 0);
    b.lineTo(i + size, size);
    b.stroke();

    r.strokeStyle = 'rgba(205,205,205,0.45)';
    r.lineWidth = 6;
    r.beginPath();
    r.moveTo(i + 2, 0);
    r.lineTo(i + size + 2, size);
    r.stroke();
  }

  // Fine hemp fiber grain
  for (let k = 0; k < 600; k++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = Math.floor(80 + rand() * 120);
    b.fillStyle = `rgba(${v},${v},${v},0.3)`;
    b.fillRect(x, y, 2, 2);
  }

  return {
    bumpMap: finalizeTexture(bC, 1, 6),
    roughnessMap: finalizeTexture(rC, 1, 6),
  };
}

/** Returns a shared cached procedural bump/roughness map pair for the given surface. */
export function getSurfaceTextures(kind: SurfaceKind): SurfaceTexturePair {
  const existing = cache.get(kind);
  if (existing) return existing;

  let pair: SurfaceTexturePair;
  switch (kind) {
    case 'sandstone':
      pair = generateSandstone();
      break;
    case 'wood':
      pair = generateWood();
      break;
    case 'fabric':
      pair = generateFabric();
      break;
    case 'terracotta':
      pair = generateTerracotta();
      break;
    case 'rope':
      pair = generateRope();
      break;
    case 'stone':
    default:
      pair = generateStone();
      break;
  }
  cache.set(kind, pair);
  return pair;
}

/** Applies cool moonlight key light, warm festival fill, and crisp rim separation. */
export function setupThreePointFestivalLights(
  scene: THREE.Scene,
  isSoftwareGl: boolean,
  shadowExtent = 10
): { moonKey: THREE.DirectionalLight; rimLight: THREE.DirectionalLight; warmBounce: THREE.HemisphereLight } {
  // Cool sky vs warm courtyard bounce fill
  const warmBounce = new THREE.HemisphereLight(0x88b4ff, 0x5c341d, 0.72);
  scene.add(warmBounce);

  // Cool silver-blue moonlight key light casting crisp soft PCF shadows
  const moonKey = new THREE.DirectionalLight(0xcfe0ff, 1.5);
  moonKey.position.set(8.5, 16, 7.5);
  if (!isSoftwareGl) {
    moonKey.castShadow = true;
    moonKey.shadow.mapSize.width = 1024;
    moonKey.shadow.mapSize.height = 1024;
    moonKey.shadow.camera.near = 1;
    moonKey.shadow.camera.far = 46;
    moonKey.shadow.camera.left = -shadowExtent;
    moonKey.shadow.camera.right = shadowExtent;
    moonKey.shadow.camera.top = shadowExtent;
    moonKey.shadow.camera.bottom = -shadowExtent;
    moonKey.shadow.bias = -0.0005;
    moonKey.shadow.normalBias = 0.025;
  }
  scene.add(moonKey);

  // Warm amber back-rim separating character silhouettes from midnight-indigo fog
  const rimLight = new THREE.DirectionalLight(0xffb86b, 0.85);
  rimLight.position.set(-8, 6.5, -10);
  scene.add(rimLight);

  return { moonKey, rimLight, warmBounce };
}
