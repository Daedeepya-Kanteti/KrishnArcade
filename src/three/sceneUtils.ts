// Shared Three.js courtyard utilities for KrishnArcade 3D.
// Provides renderer setup, software-WebGL detection, RoomEnvironment IBL,
// warm/cool courtyard lighting, twinkling 3D stars, floating fireflies,
// glowing lantern pillars, and clean GPU disposal.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { isLowQuality } from '../utils/storage';

export function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface StudioContext {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  isSoftwareGl: boolean;
  resize: (width: number, height: number, camera: THREE.PerspectiveCamera) => void;
  dispose: () => void;
  scheduleNext: (tick: () => void) => number;
  cancelFrame: (id: number) => void;
}

export function createCourtyardRenderer(
  container: HTMLElement,
  fogColorHex = 0x160e33,
  fogDensity = 0.032
): StudioContext {
  const isSoftwareGl = detectSoftwareGl();
  const lowQuality = isLowQuality();

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl && !lowQuality,
    powerPreference: 'high-performance',
    alpha: false,
  });

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(
    isSoftwareGl || lowQuality ? 1 : Math.min(window.devicePixelRatio || 1, 2)
  );
  renderer.shadowMap.enabled = !isSoftwareGl && !lowQuality;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(fogColorHex, 1);

  const width = Math.max(1, container.clientWidth);
  const height = Math.max(1, container.clientHeight);
  renderer.setSize(width, height, false);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.touchAction = 'none';
  renderer.domElement.style.userSelect = 'none';
  renderer.domElement.style.webkitUserSelect = 'none';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(fogColorHex);
  scene.fog = new THREE.FogExp2(fogColorHex, fogDensity);

  // Studio environment reflection so brass, gold, clay sheen, and water look lush
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRt = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRt.texture;
  pmrem.dispose();

  const onContextLost = (e: Event) => {
    e.preventDefault();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);

  const resize = (w: number, h: number, camera: THREE.PerspectiveCamera) => {
    const safeW = Math.max(1, w);
    const safeH = Math.max(1, h);
    camera.aspect = safeW / safeH;
    camera.updateProjectionMatrix();
    renderer.setSize(safeW, safeH, false);
  };

  let cancelled = false;
  const pendingTimers = new Set<number>();

  const afterDraw = (cb: () => void): number => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      const id = window.setTimeout(() => {
        pendingTimers.delete(id);
        if (!cancelled) cb();
      }, 80);
      pendingTimers.add(id);
      return id;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    let holder = 0;
    const poll = () => {
      pendingTimers.delete(holder);
      if (cancelled) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        holder = window.setTimeout(poll, 5);
        pendingTimers.add(holder);
      } else {
        if (sync) gl.deleteSync(sync);
        holder = window.setTimeout(() => {
          pendingTimers.delete(holder);
          if (!cancelled) cb();
        }, 80);
        pendingTimers.add(holder);
      }
    };
    holder = window.setTimeout(poll, 5);
    pendingTimers.add(holder);
    return holder;
  };

  const scheduleNext = (tick: () => void): number => {
    if (isSoftwareGl) {
      return afterDraw(tick);
    }
    return requestAnimationFrame(tick);
  };

  const cancelFrame = (id: number) => {
    if (isSoftwareGl) {
      window.clearTimeout(id);
    } else {
      cancelAnimationFrame(id);
    }
  };

  const dispose = () => {
    cancelled = true;
    pendingTimers.forEach((t) => window.clearTimeout(t));
    pendingTimers.clear();
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
    disposeObject3D(scene);
    envRt.dispose();
    scene.environment = null;
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return {
    renderer,
    scene,
    isSoftwareGl,
    resize,
    dispose,
    scheduleNext,
    cancelFrame,
  };
}

export function disposeObject3D(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      geometries.add(mesh.geometry);
    }
    const mat = mesh.material;
    if (mat) {
      const list = Array.isArray(mat) ? mat : [mat];
      list.forEach((m) => {
        if (!m) return;
        materials.add(m);
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) textures.add(std.map);
        if (std.emissiveMap) textures.add(std.emissiveMap);
        if (std.roughnessMap) textures.add(std.roughnessMap);
        if (std.bumpMap) textures.add(std.bumpMap);
        if (std.normalMap) textures.add(std.normalMap);
        const spr = m as THREE.SpriteMaterial;
        if (spr.map) textures.add(spr.map);
      });
    }
  });

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => {
    if (!t.userData?.sharedCache) t.dispose();
  });
}

/** Soft radial glow texture for additive lantern, diya, feather, and butter-pot halos. */
export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0.0, 'rgba(255, 250, 232, 1.0)');
    g.addColorStop(0.22, 'rgba(255, 214, 128, 0.72)');
    g.addColorStop(0.55, 'rgba(245, 158, 11, 0.22)');
    g.addColorStop(1.0, 'rgba(245, 158, 11, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Procedural carved sandstone bump & roughness maps so floor tiles catch lantern light. */
export function createStoneTileTextures(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  if (bCtx && rCtx) {
    // Base mid-tone height & smooth-ish worn sandstone center
    bCtx.fillStyle = '#929292';
    bCtx.fillRect(0, 0, size, size);

    rCtx.fillStyle = '#b4b4b4';
    rCtx.fillRect(0, 0, size, size);

    // Subtle procedural stone grain & speckles
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 1600; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const w = 1.5 + rand() * 5.5;
      const h = 1.5 + rand() * 5.5;
      const bv = Math.floor(110 + rand() * 80);
      bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.28)`;
      bCtx.fillRect(x, y, w, h);

      const rv = Math.floor(130 + rand() * 90);
      rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.24)`;
      rCtx.fillRect(x, y, w, h);
    }

    // Subtle carved inner bevel border & weathered slab grooves
    bCtx.strokeStyle = 'rgba(220,220,220,0.45)';
    bCtx.lineWidth = 4;
    bCtx.strokeRect(14, 14, size - 28, size - 28);

    bCtx.strokeStyle = 'rgba(42,42,42,0.75)';
    bCtx.lineWidth = 10;
    bCtx.strokeRect(5, 5, size - 10, size - 10);

    // Rougher mortar edges, slightly glossier worn center
    const centerGrad = rCtx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.1,
      size / 2,
      size / 2,
      size * 0.62
    );
    centerGrad.addColorStop(0, 'rgba(95,95,95,0.45)');
    centerGrad.addColorStop(1, 'rgba(235,235,235,0.48)');
    rCtx.fillStyle = centerGrad;
    rCtx.fillRect(0, 0, size, size);

    // Hairline stone cracks for handcrafted feel
    bCtx.strokeStyle = 'rgba(55,55,55,0.42)';
    bCtx.lineWidth = 1.5;
    for (let c = 0; c < 4; c++) {
      bCtx.beginPath();
      let cx = 24 + rand() * (size - 48);
      let cy = 24 + rand() * (size - 48);
      bCtx.moveTo(cx, cy);
      for (let s = 0; s < 4; s++) {
        cx += (rand() - 0.5) * 36;
        cy += (rand() - 0.5) * 36;
        bCtx.lineTo(cx, cy);
      }
      bCtx.stroke();
    }
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.ClampToEdgeWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.ClampToEdgeWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.needsUpdate = true;

  return { bumpMap, roughnessMap };
}

export function setupCourtyardLights(
  scene: THREE.Scene,
  isSoftwareGl: boolean,
  shadowExtent = 8
): { keyLight: THREE.DirectionalLight; warmAccent: THREE.PointLight } {
  // Cool twilight sky + warm courtyard bounce fill
  const hemi = new THREE.HemisphereLight(0x8fa8ff, 0x6b3a22, 0.72);
  scene.add(hemi);

  // Warm golden directional key light
  const keyLight = new THREE.DirectionalLight(0xffdca0, 1.85);
  keyLight.position.set(7.5, 13, 6.5);
  if (!isSoftwareGl && !isLowQuality()) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 36;
    keyLight.shadow.camera.left = -shadowExtent;
    keyLight.shadow.camera.right = shadowExtent;
    keyLight.shadow.camera.top = shadowExtent;
    keyLight.shadow.camera.bottom = -shadowExtent;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
  }
  scene.add(keyLight);

  // Subtle peacock-teal cool rim backlight for crisp low-poly separation
  const rimLight = new THREE.DirectionalLight(0x2dd4bf, 0.65);
  rimLight.position.set(-7, 6, -8);
  scene.add(rimLight);

  // Warm central lantern accent
  const warmAccent = new THREE.PointLight(0xffb74d, 1.6, 22, 1.6);
  warmAccent.position.set(0, 4.5, 0);
  scene.add(warmAccent);

  return { keyLight, warmAccent };
}

export function createTwinklingStars(
  scene: THREE.Scene,
  count = 140,
  radiusMin = 18,
  radiusMax = 36
): { update: (elapsed: number) => void } {
  const effectiveCount = isLowQuality() ? Math.max(28, Math.floor(count * 0.45)) : count;
  const positions = new Float32Array(effectiveCount * 3);
  const colors = new Float32Array(effectiveCount * 3);
  const phases = new Float32Array(effectiveCount);

  const palette = [
    new THREE.Color(0xfff4d6),
    new THREE.Color(0xfcd34d),
    new THREE.Color(0xc7d2fe),
    new THREE.Color(0x99f6e4),
  ];

  for (let i = 0; i < effectiveCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.44;
    const r = radiusMin + Math.random() * (radiusMax - radiusMin);
    positions[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    positions[i * 3 + 1] = 4 + Math.sin(phi) * r * 0.72;
    positions[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r - 4;

    const c = palette[i % palette.length];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.28,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  scene.add(points);

  return {
    update: (elapsed: number) => {
      mat.opacity = 0.72 + Math.sin(elapsed * 1.4) * 0.16;
      points.rotation.y = elapsed * 0.008;
    },
  };
}

export function createFloatingFireflies(
  scene: THREE.Scene,
  count = 28,
  spreadX = 9,
  minY = 0.6,
  maxY = 4.6,
  spreadZ = 9
): { update: (elapsed: number, dt: number) => void } {
  const effectiveCount = isLowQuality() ? Math.max(6, Math.floor(count * 0.35)) : count;
  const geo = new THREE.OctahedronGeometry(0.06, 0);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, effectiveCount);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const base = Array.from({ length: effectiveCount }, () => ({
    x: (Math.random() - 0.5) * spreadX * 2,
    y: minY + Math.random() * (maxY - minY),
    z: (Math.random() - 0.5) * spreadZ * 2,
    speed: 0.55 + Math.random() * 0.9,
    phase: Math.random() * Math.PI * 2,
    drift: 0.35 + Math.random() * 0.55,
  }));

  const dummy = new THREE.Object3D();

  return {
    update: (elapsed: number) => {
      for (let i = 0; i < effectiveCount; i++) {
        const b = base[i];
        const t = elapsed * b.speed + b.phase;
        dummy.position.set(
          b.x + Math.sin(t * 0.7) * b.drift,
          b.y + Math.sin(t * 1.15) * 0.42,
          b.z + Math.cos(t * 0.6) * b.drift
        );
        const s = 0.6 + Math.sin(t * 2.4) * 0.45;
        dummy.scale.setScalar(Math.max(0.25, s));
        dummy.rotation.y = t;
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

export function createLanternPillar(height = 2.6, withPointLight = false): THREE.Group {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xb97a45,
    roughness: 0.85,
    metalness: 0.05,
    flatShading: true,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.55,
    metalness: 0.35,
    flatShading: true,
  });
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffa726,
    emissiveIntensity: 2.2,
    roughness: 0.2,
    metalness: 0,
  });

  // Stepped base (pivot y=0)
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.68), stoneMat);
  base.position.y = 0.12;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.18, 6), trimMat);
  collar.position.y = 0.33;
  group.add(collar);

  const shaftH = Math.max(0.8, height - 0.95);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, shaftH, 6), stoneMat);
  shaft.position.y = 0.42 + shaftH / 2;
  shaft.castShadow = true;
  group.add(shaft);

  const capY = 0.42 + shaftH;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.56), trimMat);
  cap.position.y = capY + 0.08;
  group.add(cap);

  // Glowing lantern chamber
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), flameMat);
  lantern.position.y = capY + 0.42;
  lantern.scale.set(0.9, 1.15, 0.9);
  group.add(lantern);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.32, 4), trimMat);
  roof.position.y = capY + 0.72;
  roof.rotation.y = Math.PI / 4;
  group.add(roof);

  if (withPointLight) {
    const light = new THREE.PointLight(0xffb74d, 1.1, 8, 2);
    light.position.y = capY + 0.44;
    group.add(light);
  }

  return group;
}
