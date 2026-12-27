// Shared damped spherical 3D orbit/zoom camera controller for KrishnArcade arenas.
// Desktop: Right-click drag, middle-click drag, Shift + Left-click drag, or Q/E keys to rotate;
// scroll wheel to gently zoom within safe bounds.
// Mobile/Touch: Two-finger drag/twist to rotate & gentle pinch-zoom (never conflicts
// with single-finger tap/swipe/virtual joystick gameplay controls).

import * as THREE from 'three';

export interface OrbitCameraConfig {
  defaultTheta: number; // horizontal azimuth around target (radians)
  defaultPhi: number; // polar angle from +Y axis (radians)
  defaultRadius: number;
  minRadius: number;
  maxRadius: number;
  minPhi?: number;
  maxPhi?: number;
}

export interface OrbitCameraRig {
  update: (
    dt: number,
    targetX: number,
    targetY: number,
    targetZ: number,
    leanX?: number,
    leanZ?: number
  ) => void;
  reset: () => void;
  setDefaults: (radius: number, phi?: number, theta?: number) => void;
  isTwoFingerActive: () => boolean;
  isOrbitDragging: () => boolean;
  dispose: () => void;
}

export function createOrbitCameraRig(
  camera: THREE.PerspectiveCamera,
  listenEl: HTMLElement,
  cfg: OrbitCameraConfig
): OrbitCameraRig {
  let defTheta = cfg.defaultTheta;
  let defPhi = cfg.defaultPhi;
  let defRadius = cfg.defaultRadius;

  const minPhi = cfg.minPhi ?? 0.34;
  const maxPhi = cfg.maxPhi ?? 1.18; // keeps camera comfortably above the floor

  let targetTheta = defTheta;
  let targetPhi = defPhi;
  let targetRadius = defRadius;

  let curTheta = defTheta;
  let curPhi = defPhi;
  let curRadius = defRadius;

  const curLook = new THREE.Vector3(0, 0.4, 0);
  const keysHeld = new Set<string>();

  // Desktop orbit drag state (right-click, middle-click, or Shift + left-click)
  let orbitDragging = false;
  let activeButton = -1;
  let lastMouseX = 0;
  let lastMouseY = 0;

  // Mobile two-finger orbit/pinch state
  let twoFinger = false;
  let lastMidX = 0;
  let lastMidY = 0;
  let lastPinchDist = 0;

  const onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  const onAuxClick = (e: MouseEvent) => {
    if (e.button === 1) e.preventDefault();
  };

  const onMouseDown = (e: MouseEvent) => {
    const isOrbitTrigger =
      e.button === 2 || e.button === 1 || (e.button === 0 && e.shiftKey);
    if (!isOrbitTrigger) return;
    if (e.button === 1) e.preventDefault();
    orbitDragging = true;
    activeButton = e.button;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    listenEl.style.cursor = 'grabbing';
  };
  const onMouseMove = (e: MouseEvent) => {
    if (!orbitDragging) return;
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    targetTheta -= dx * 0.0072;
    targetPhi = Math.max(minPhi, Math.min(maxPhi, targetPhi - dy * 0.0056));
  };
  const onMouseUp = (e: MouseEvent) => {
    if (!orbitDragging) return;
    if (e.button === activeButton || activeButton === -1) {
      orbitDragging = false;
      activeButton = -1;
      listenEl.style.cursor = '';
    }
  };

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey) return;
    e.preventDefault();
    targetRadius = Math.max(
      cfg.minRadius,
      Math.min(cfg.maxRadius, targetRadius + e.deltaY * 0.012)
    );
  };

  const onTouchStart = (e: TouchEvent) => {
    if (e.touches.length === 2) {
      twoFinger = true;
      const a = e.touches[0];
      const b = e.touches[1];
      lastMidX = (a.clientX + b.clientX) * 0.5;
      lastMidY = (a.clientY + b.clientY) * 0.5;
      lastPinchDist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
    }
  };
  const onTouchMove = (e: TouchEvent) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      twoFinger = true;
      const a = e.touches[0];
      const b = e.touches[1];
      const midX = (a.clientX + b.clientX) * 0.5;
      const midY = (a.clientY + b.clientY) * 0.5;
      const pinchDist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);

      targetTheta -= (midX - lastMidX) * 0.0075;
      targetPhi = Math.max(minPhi, Math.min(maxPhi, targetPhi - (midY - lastMidY) * 0.0055));

      const distDelta = lastPinchDist - pinchDist;
      targetRadius = Math.max(cfg.minRadius, Math.min(cfg.maxRadius, targetRadius + distDelta * 0.028));

      lastMidX = midX;
      lastMidY = midY;
      lastPinchDist = pinchDist;
    }
  };
  const onTouchEnd = (e: TouchEvent) => {
    if (e.touches.length < 2) twoFinger = false;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const k = e.key.toLowerCase();
    if (k === 'q' || k === 'e') keysHeld.add(k);
    if (k === 'r' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      targetTheta = defTheta;
      targetPhi = defPhi;
      targetRadius = defRadius;
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    keysHeld.delete(k);
  };
  const onBlur = () => {
    orbitDragging = false;
    activeButton = -1;
    twoFinger = false;
    keysHeld.clear();
    listenEl.style.cursor = '';
  };

  listenEl.addEventListener('contextmenu', onContextMenu);
  listenEl.addEventListener('auxclick', onAuxClick);
  listenEl.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
  listenEl.addEventListener('wheel', onWheel, { passive: false });
  listenEl.addEventListener('touchstart', onTouchStart, { passive: true });
  listenEl.addEventListener('touchmove', onTouchMove, { passive: false });
  listenEl.addEventListener('touchend', onTouchEnd, { passive: true });
  listenEl.addEventListener('touchcancel', onTouchEnd, { passive: true });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  return {
    update: (dt, tx, ty, tz, leanX = 0, leanZ = 0) => {
      if (keysHeld.has('q')) targetTheta -= dt * 1.45;
      if (keysHeld.has('e')) targetTheta += dt * 1.45;

      curTheta = THREE.MathUtils.damp(curTheta, targetTheta, 7.5, dt);
      curPhi = THREE.MathUtils.damp(curPhi, targetPhi, 7.5, dt);
      curRadius = THREE.MathUtils.damp(curRadius, targetRadius, 7.5, dt);

      curLook.x = THREE.MathUtils.damp(curLook.x, tx + leanX, 5.2, dt);
      curLook.y = THREE.MathUtils.damp(curLook.y, ty, 5.2, dt);
      curLook.z = THREE.MathUtils.damp(curLook.z, tz + leanZ, 5.2, dt);

      const sinPhi = Math.sin(curPhi);
      const ox = Math.sin(curTheta) * sinPhi * curRadius;
      const oy = Math.cos(curPhi) * curRadius;
      const oz = Math.cos(curTheta) * sinPhi * curRadius;

      camera.position.set(curLook.x + ox, Math.max(1.2, curLook.y + oy), curLook.z + oz);
      camera.lookAt(curLook);
    },
    reset: () => {
      targetTheta = defTheta;
      targetPhi = defPhi;
      targetRadius = defRadius;
    },
    setDefaults: (radius, phi, theta) => {
      defRadius = radius;
      targetRadius = radius;
      if (phi !== undefined) {
        defPhi = Math.max(minPhi, Math.min(maxPhi, phi));
        targetPhi = defPhi;
      }
      if (theta !== undefined) {
        defTheta = theta;
        targetTheta = theta;
      }
    },
    isTwoFingerActive: () => twoFinger,
    isOrbitDragging: () => orbitDragging,
    dispose: () => {
      listenEl.removeEventListener('contextmenu', onContextMenu);
      listenEl.removeEventListener('auxclick', onAuxClick);
      listenEl.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      listenEl.removeEventListener('wheel', onWheel);
      listenEl.removeEventListener('touchstart', onTouchStart);
      listenEl.removeEventListener('touchmove', onTouchMove);
      listenEl.removeEventListener('touchend', onTouchEnd);
      listenEl.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      listenEl.style.cursor = '';
    },
  };
}
