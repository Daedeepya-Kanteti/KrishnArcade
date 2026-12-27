// Procedural 3D courtyard archway, hanging Makhan/bronze pots, slingshot, and 10 themed level presets
// for Matka Smash 3D. Zero external assets — uses shared PBR CanvasTextures from pbrMaterials.ts.

import * as THREE from 'three';
import { getSurfaceTextures } from './pbrMaterials';
import { createLanternPillar } from './sceneUtils';

export type MatkaMoodKind =
  | 'veranda'
  | 'grove'
  | 'pantry'
  | 'lanterns'
  | 'market'
  | 'twin'
  | 'banyan'
  | 'parade'
  | 'darbar'
  | 'royal';

export interface MatkaBeamSpec {
  id: number;
  y: number;
  z: number;
  halfWidth: number;
  moveAmp?: number;
  moveSpeed?: number;
  movePhase?: number;
}

export interface MatkaPotSpec {
  kind: 'clay' | 'bronze';
  beamId: number;
  offsetX: number; // relative to beam center
  ropeLen: number;
  swayAmp: number; // radians
  swaySpeed: number; // rad/s
  swayPhase: number;
  scale?: number;
}

export interface MatkaLevelDef {
  level: number;
  name: string;
  throws: number;
  clayTarget: number;
  decoyCount: number;
  mood: MatkaMoodKind;
  fogColor: number;
  fogDensity: number;
  groundColor: number;
  archColor: number;
  trimColor: number;
  beamColor: number;
  accentColor: number;
  lanternColor: number;
  exposure: number;
  beams: MatkaBeamSpec[];
  pots: MatkaPotSpec[];
}

export const MATKA_LEVELS: MatkaLevelDef[] = [
  {
    level: 1,
    name: 'Veranda Arch',
    throws: 6,
    clayTarget: 3,
    decoyCount: 0,
    mood: 'veranda',
    fogColor: 0x16112c,
    fogDensity: 0.025,
    groundColor: 0x6f4a37,
    archColor: 0x8f5b3f,
    trimColor: 0xc28a52,
    beamColor: 0x57341f,
    accentColor: 0xf59e0b,
    lanternColor: 0xffb347,
    exposure: 1.12,
    beams: [{ id: 0, y: 5.4, z: -2.0, halfWidth: 5.4 }],
    pots: [
      { kind: 'clay', beamId: 0, offsetX: -2.4, ropeLen: 1.85, swayAmp: 0.09, swaySpeed: 1.15, swayPhase: 0.2, scale: 1.08 },
      { kind: 'clay', beamId: 0, offsetX: 0.0, ropeLen: 1.45, swayAmp: 0.11, swaySpeed: 1.25, swayPhase: 1.7, scale: 1.12 },
      { kind: 'clay', beamId: 0, offsetX: 2.4, ropeLen: 1.9, swayAmp: 0.09, swaySpeed: 1.1, swayPhase: 3.1, scale: 1.08 },
    ],
  },
  {
    level: 2,
    name: 'Mango Grove',
    throws: 7,
    clayTarget: 4,
    decoyCount: 0,
    mood: 'grove',
    fogColor: 0x0e1d26,
    fogDensity: 0.026,
    groundColor: 0x3b4e38,
    archColor: 0x73624d,
    trimColor: 0x9ca35f,
    beamColor: 0x4c3420,
    accentColor: 0x84cc16,
    lanternColor: 0xfde047,
    exposure: 1.1,
    beams: [{ id: 0, y: 5.5, z: -2.2, halfWidth: 5.6 }],
    pots: [
      { kind: 'clay', beamId: 0, offsetX: -3.2, ropeLen: 1.7, swayAmp: 0.14, swaySpeed: 1.35, swayPhase: 0.0, scale: 1.04 },
      { kind: 'clay', beamId: 0, offsetX: -1.1, ropeLen: 2.25, swayAmp: 0.13, swaySpeed: 1.45, swayPhase: 1.2, scale: 1.06 },
      { kind: 'clay', beamId: 0, offsetX: 1.15, ropeLen: 1.5, swayAmp: 0.15, swaySpeed: 1.4, swayPhase: 2.5, scale: 1.04 },
      { kind: 'clay', beamId: 0, offsetX: 3.25, ropeLen: 2.05, swayAmp: 0.13, swaySpeed: 1.3, swayPhase: 3.9, scale: 1.02 },
    ],
  },
  {
    level: 3,
    name: 'Spice Pantry',
    throws: 7,
    clayTarget: 4,
    decoyCount: 1,
    mood: 'pantry',
    fogColor: 0x22121a,
    fogDensity: 0.025,
    groundColor: 0x61392d,
    archColor: 0x884c36,
    trimColor: 0xd08949,
    beamColor: 0x4a291a,
    accentColor: 0xf97316,
    lanternColor: 0xffa740,
    exposure: 1.14,
    beams: [{ id: 0, y: 5.45, z: -2.2, halfWidth: 5.6 }],
    pots: [
      { kind: 'clay', beamId: 0, offsetX: -3.3, ropeLen: 1.65, swayAmp: 0.15, swaySpeed: 1.45, swayPhase: 0.4, scale: 1.02 },
      { kind: 'clay', beamId: 0, offsetX: -1.45, ropeLen: 2.35, swayAmp: 0.16, swaySpeed: 1.55, swayPhase: 1.9, scale: 1.0 },
      { kind: 'bronze', beamId: 0, offsetX: 0.15, ropeLen: 1.75, swayAmp: 0.14, swaySpeed: 1.4, swayPhase: 3.0, scale: 1.05 },
      { kind: 'clay', beamId: 0, offsetX: 1.75, ropeLen: 2.2, swayAmp: 0.16, swaySpeed: 1.5, swayPhase: 4.1, scale: 1.02 },
      { kind: 'clay', beamId: 0, offsetX: 3.35, ropeLen: 1.55, swayAmp: 0.15, swaySpeed: 1.42, swayPhase: 5.0, scale: 1.02 },
    ],
  },
  {
    level: 4,
    name: 'Courtyard Lanterns',
    throws: 8,
    clayTarget: 5,
    decoyCount: 1,
    mood: 'lanterns',
    fogColor: 0x13142e,
    fogDensity: 0.024,
    groundColor: 0x5c463d,
    archColor: 0x87624f,
    trimColor: 0xe6ad5c,
    beamColor: 0x4f3021,
    accentColor: 0xfbbf24,
    lanternColor: 0xffc65c,
    exposure: 1.15,
    beams: [
      { id: 0, y: 5.6, z: -1.6, halfWidth: 5.4 },
      { id: 1, y: 5.75, z: -3.4, halfWidth: 5.8 },
    ],
    pots: [
      { kind: 'clay', beamId: 0, offsetX: -2.8, ropeLen: 2.0, swayAmp: 0.15, swaySpeed: 1.5, swayPhase: 0.2, scale: 1.0 },
      { kind: 'bronze', beamId: 0, offsetX: 0.0, ropeLen: 1.75, swayAmp: 0.17, swaySpeed: 1.6, swayPhase: 1.8, scale: 1.02 },
      { kind: 'clay', beamId: 0, offsetX: 2.8, ropeLen: 2.05, swayAmp: 0.15, swaySpeed: 1.48, swayPhase: 3.2, scale: 1.0 },
      { kind: 'clay', beamId: 1, offsetX: -1.65, ropeLen: 1.5, swayAmp: 0.14, swaySpeed: 1.65, swayPhase: 0.9, scale: 1.06 },
      { kind: 'clay', beamId: 1, offsetX: 1.65, ropeLen: 1.65, swayAmp: 0.14, swaySpeed: 1.62, swayPhase: 2.4, scale: 1.06 },
      { kind: 'clay', beamId: 1, offsetX: 0.0, ropeLen: 2.8, swayAmp: 0.16, swaySpeed: 1.55, swayPhase: 4.5, scale: 1.05 },
    ],
  },
  {
    level: 5,
    name: 'Night Market',
    throws: 8,
    clayTarget: 5,
    decoyCount: 2,
    mood: 'market',
    fogColor: 0x1e1130,
    fogDensity: 0.024,
    groundColor: 0x5c3e3c,
    archColor: 0x875447,
    trimColor: 0xe39b56,
    beamColor: 0x502b1f,
    accentColor: 0xf43f5e,
    lanternColor: 0xffa852,
    exposure: 1.15,
    beams: [
      { id: 0, y: 5.5, z: -1.7, halfWidth: 5.5 },
      { id: 1, y: 5.7, z: -3.5, halfWidth: 5.9 },
    ],
    pots: [
      { kind: 'clay', beamId: 0, offsetX: -3.1, ropeLen: 1.85, swayAmp: 0.18, swaySpeed: 1.75, swayPhase: 0.0, scale: 0.98 },
      { kind: 'bronze', beamId: 0, offsetX: -1.1, ropeLen: 2.15, swayAmp: 0.19, swaySpeed: 1.8, swayPhase: 1.3, scale: 1.0 },
      { kind: 'clay', beamId: 0, offsetX: 1.15, ropeLen: 1.7, swayAmp: 0.18, swaySpeed: 1.7, swayPhase: 2.6, scale: 0.98 },
      { kind: 'clay', beamId: 0, offsetX: 3.1, ropeLen: 2.1, swayAmp: 0.17, swaySpeed: 1.85, swayPhase: 3.7, scale: 0.98 },
      { kind: 'clay', beamId: 1, offsetX: -2.0, ropeLen: 1.45, swayAmp: 0.19, swaySpeed: 1.82, swayPhase: 0.8, scale: 1.04 },
      { kind: 'bronze', beamId: 1, offsetX: 0.0, ropeLen: 2.35, swayAmp: 0.2, swaySpeed: 1.7, swayPhase: 2.1, scale: 1.02 },
      { kind: 'clay', beamId: 1, offsetX: 2.0, ropeLen: 1.55, swayAmp: 0.19, swaySpeed: 1.76, swayPhase: 4.3, scale: 1.04 },
    ],
  },
  {
    level: 6,
    name: 'Twin Beams',
    throws: 8,
    clayTarget: 6,
    decoyCount: 2,
    mood: 'twin',
    fogColor: 0x0f182d,
    fogDensity: 0.023,
    groundColor: 0x4b474f,
    archColor: 0x746362,
    trimColor: 0xd4a96a,
    beamColor: 0x4a2f22,
    accentColor: 0x38bdf8,
    lanternColor: 0xffc169,
    exposure: 1.14,
    beams: [
      { id: 0, y: 5.45, z: -1.6, halfWidth: 4.9, moveAmp: 0.95, moveSpeed: 0.85, movePhase: 0 },
      { id: 1, y: 5.75, z: -3.5, halfWidth: 5.4, moveAmp: 0, moveSpeed: 0 },
    ],
    pots: [
      { kind: 'clay', beamId: 0, offsetX: -2.5, ropeLen: 1.85, swayAmp: 0.16, swaySpeed: 1.65, swayPhase: 0.2, scale: 0.96 },
      { kind: 'bronze', beamId: 0, offsetX: 0.0, ropeLen: 2.05, swayAmp: 0.17, swaySpeed: 1.7, swayPhase: 1.6, scale: 0.98 },
      { kind: 'clay', beamId: 0, offsetX: 2.5, ropeLen: 1.75, swayAmp: 0.16, swaySpeed: 1.68, swayPhase: 2.9, scale: 0.96 },
      { kind: 'clay', beamId: 1, offsetX: -3.1, ropeLen: 1.5, swayAmp: 0.18, swaySpeed: 1.8, swayPhase: 0.5, scale: 1.02 },
      { kind: 'clay', beamId: 1, offsetX: -1.0, ropeLen: 2.55, swayAmp: 0.18, swaySpeed: 1.72, swayPhase: 1.9, scale: 1.02 },
      { kind: 'clay', beamId: 1, offsetX: 1.1, ropeLen: 1.45, swayAmp: 0.19, swaySpeed: 1.78, swayPhase: 3.3, scale: 1.02 },
      { kind: 'bronze', beamId: 1, offsetX: 3.05, ropeLen: 2.1, swayAmp: 0.17, swaySpeed: 1.6, swayPhase: 4.7, scale: 1.0 },
      { kind: 'clay', beamId: 1, offsetX: 0.05, ropeLen: 1.5, swayAmp: 0.19, swaySpeed: 1.85, swayPhase: 5.5, scale: 1.0 },
    ],
  },
  {
    level: 7,
    name: 'Banyan Terrace',
    throws: 8,
    clayTarget: 6,
    decoyCount: 2,
    mood: 'banyan',
    fogColor: 0x0c1e24,
    fogDensity: 0.024,
    groundColor: 0x3b483b,
    archColor: 0x6c5848,
    trimColor: 0xc99c58,
    beamColor: 0x3f2a1d,
    accentColor: 0x34d399,
    lanternColor: 0xfdd06b,
    exposure: 1.12,
    beams: [
      { id: 0, y: 5.45, z: -1.8, halfWidth: 5.1, moveAmp: 1.25, moveSpeed: 1.0, movePhase: 0.8 },
      { id: 1, y: 5.75, z: -3.7, halfWidth: 5.6, moveAmp: 0.55, moveSpeed: 0.72, movePhase: 2.6 },
    ],
    pots: [
      { kind: 'clay', beamId: 0, offsetX: -2.6, ropeLen: 1.9, swayAmp: 0.19, swaySpeed: 1.82, swayPhase: 0.1, scale: 0.96 },
      { kind: 'clay', beamId: 0, offsetX: -0.2, ropeLen: 2.45, swayAmp: 0.2, swaySpeed: 1.9, swayPhase: 1.5, scale: 0.95 },
      { kind: 'bronze', beamId: 0, offsetX: 2.2, ropeLen: 1.75, swayAmp: 0.19, swaySpeed: 1.75, swayPhase: 2.8, scale: 0.98 },
      { kind: 'clay', beamId: 1, offsetX: -3.2, ropeLen: 1.55, swayAmp: 0.2, swaySpeed: 1.88, swayPhase: 0.7, scale: 1.0 },
      { kind: 'bronze', beamId: 1, offsetX: -1.1, ropeLen: 1.95, swayAmp: 0.21, swaySpeed: 1.85, swayPhase: 2.2, scale: 0.98 },
      { kind: 'clay', beamId: 1, offsetX: 0.8, ropeLen: 1.4, swayAmp: 0.19, swaySpeed: 1.92, swayPhase: 3.4, scale: 1.0 },
      { kind: 'clay', beamId: 1, offsetX: 2.6, ropeLen: 2.45, swayAmp: 0.2, swaySpeed: 1.78, swayPhase: 4.5, scale: 1.0 },
      { kind: 'clay', beamId: 1, offsetX: 3.8, ropeLen: 1.7, swayAmp: 0.18, swaySpeed: 1.86, swayPhase: 5.4, scale: 0.98 },
    ],
  },
  {
    level: 8,
    name: 'Festival Parade',
    throws: 9,
    clayTarget: 7,
    decoyCount: 3,
    mood: 'parade',
    fogColor: 0x20102a,
    fogDensity: 0.023,
    groundColor: 0x5c3c36,
    archColor: 0x905844,
    trimColor: 0xf1b65b,
    beamColor: 0x542c1f,
    accentColor: 0xf59e0b,
    lanternColor: 0xffb857,
    exposure: 1.16,
    beams: [
      { id: 0, y: 5.45, z: -1.65, halfWidth: 5.1, moveAmp: 1.32, moveSpeed: 1.24, movePhase: 0.0 },
      { id: 1, y: 5.75, z: -3.55, halfWidth: 5.7, moveAmp: 1.15, moveSpeed: 1.06, movePhase: Math.PI },
    ],
    pots: [
      { kind: 'clay', beamId: 0, offsetX: -3.0, ropeLen: 1.75, swayAmp: 0.21, swaySpeed: 1.9, swayPhase: 0.2, scale: 0.94 },
      { kind: 'bronze', beamId: 0, offsetX: -1.0, ropeLen: 2.15, swayAmp: 0.21, swaySpeed: 1.85, swayPhase: 1.4, scale: 0.96 },
      { kind: 'clay', beamId: 0, offsetX: 0.95, ropeLen: 1.65, swayAmp: 0.2, swaySpeed: 1.95, swayPhase: 2.5, scale: 0.94 },
      { kind: 'clay', beamId: 0, offsetX: 2.95, ropeLen: 2.2, swayAmp: 0.22, swaySpeed: 1.88, swayPhase: 3.9, scale: 0.94 },
      { kind: 'clay', beamId: 1, offsetX: -3.4, ropeLen: 1.45, swayAmp: 0.2, swaySpeed: 1.92, swayPhase: 0.8, scale: 0.98 },
      { kind: 'clay', beamId: 1, offsetX: -1.6, ropeLen: 2.55, swayAmp: 0.22, swaySpeed: 1.98, swayPhase: 1.9, scale: 0.98 },
      { kind: 'bronze', beamId: 1, offsetX: 0.15, ropeLen: 1.65, swayAmp: 0.2, swaySpeed: 1.9, swayPhase: 3.1, scale: 0.98 },
      { kind: 'clay', beamId: 1, offsetX: 1.9, ropeLen: 2.35, swayAmp: 0.21, swaySpeed: 1.84, swayPhase: 4.3, scale: 0.98 },
      { kind: 'bronze', beamId: 1, offsetX: 3.5, ropeLen: 1.8, swayAmp: 0.21, swaySpeed: 1.94, swayPhase: 5.2, scale: 0.96 },
      { kind: 'clay', beamId: 1, offsetX: 0.0, ropeLen: 2.95, swayAmp: 0.19, swaySpeed: 2.0, swayPhase: 0.4, scale: 0.96 },
    ],
  },
  {
    level: 9,
    name: 'Darbar Pavilion',
    throws: 9,
    clayTarget: 7,
    decoyCount: 3,
    mood: 'darbar',
    fogColor: 0x1a0e29,
    fogDensity: 0.022,
    groundColor: 0x55363b,
    archColor: 0x86534d,
    trimColor: 0xf4c26b,
    beamColor: 0x45261e,
    accentColor: 0xfbbf24,
    lanternColor: 0xffd17a,
    exposure: 1.15,
    beams: [
      { id: 0, y: 5.4, z: -1.6, halfWidth: 5.1, moveAmp: 1.5, moveSpeed: 1.38, movePhase: 0.4 },
      { id: 1, y: 5.75, z: -3.55, halfWidth: 5.8, moveAmp: 1.35, moveSpeed: 1.18, movePhase: 3.5 },
    ],
    pots: [
      { kind: 'clay', beamId: 0, offsetX: -3.1, ropeLen: 1.8, swayAmp: 0.23, swaySpeed: 2.05, swayPhase: 0.0, scale: 0.92 },
      { kind: 'clay', beamId: 0, offsetX: -1.1, ropeLen: 2.35, swayAmp: 0.22, swaySpeed: 2.1, swayPhase: 1.2, scale: 0.92 },
      { kind: 'bronze', beamId: 0, offsetX: 1.0, ropeLen: 1.7, swayAmp: 0.23, swaySpeed: 1.98, swayPhase: 2.4, scale: 0.96 },
      { kind: 'clay', beamId: 0, offsetX: 3.05, ropeLen: 2.15, swayAmp: 0.22, swaySpeed: 2.08, swayPhase: 3.6, scale: 0.92 },
      { kind: 'bronze', beamId: 1, offsetX: -3.4, ropeLen: 1.6, swayAmp: 0.22, swaySpeed: 2.0, swayPhase: 0.6, scale: 0.96 },
      { kind: 'clay', beamId: 1, offsetX: -1.7, ropeLen: 2.55, swayAmp: 0.24, swaySpeed: 2.12, swayPhase: 1.8, scale: 0.96 },
      { kind: 'clay', beamId: 1, offsetX: 0.0, ropeLen: 1.4, swayAmp: 0.23, swaySpeed: 2.15, swayPhase: 3.0, scale: 0.94 },
      { kind: 'bronze', beamId: 1, offsetX: 1.75, ropeLen: 2.1, swayAmp: 0.23, swaySpeed: 2.02, swayPhase: 4.1, scale: 0.96 },
      { kind: 'clay', beamId: 1, offsetX: 3.45, ropeLen: 1.55, swayAmp: 0.22, swaySpeed: 2.1, swayPhase: 5.2, scale: 0.94 },
      { kind: 'clay', beamId: 1, offsetX: 0.85, ropeLen: 2.85, swayAmp: 0.24, swaySpeed: 2.04, swayPhase: 2.2, scale: 0.94 },
    ],
  },
  {
    level: 10,
    name: 'Royal Terrace',
    throws: 10,
    clayTarget: 8,
    decoyCount: 3,
    mood: 'royal',
    fogColor: 0x101028,
    fogDensity: 0.021,
    groundColor: 0x4b3b49,
    archColor: 0x855a56,
    trimColor: 0xfad27a,
    beamColor: 0x482920,
    accentColor: 0xfde047,
    lanternColor: 0xffd67f,
    exposure: 1.18,
    beams: [
      { id: 0, y: 5.4, z: -1.5, halfWidth: 5.2, moveAmp: 1.65, moveSpeed: 1.48, movePhase: 0.0 },
      { id: 1, y: 5.75, z: -3.5, halfWidth: 5.9, moveAmp: 1.55, moveSpeed: 1.32, movePhase: Math.PI },
    ],
    pots: [
      { kind: 'clay', beamId: 0, offsetX: -3.2, ropeLen: 1.75, swayAmp: 0.24, swaySpeed: 2.18, swayPhase: 0.0, scale: 0.9 },
      { kind: 'bronze', beamId: 0, offsetX: -1.4, ropeLen: 2.25, swayAmp: 0.25, swaySpeed: 2.12, swayPhase: 1.1, scale: 0.94 },
      { kind: 'clay', beamId: 0, offsetX: 0.25, ropeLen: 1.6, swayAmp: 0.24, swaySpeed: 2.22, swayPhase: 2.3, scale: 0.9 },
      { kind: 'clay', beamId: 0, offsetX: 1.9, ropeLen: 2.4, swayAmp: 0.25, swaySpeed: 2.15, swayPhase: 3.4, scale: 0.9 },
      { kind: 'clay', beamId: 0, offsetX: 3.4, ropeLen: 1.7, swayAmp: 0.24, swaySpeed: 2.2, swayPhase: 4.6, scale: 0.9 },
      { kind: 'clay', beamId: 1, offsetX: -3.5, ropeLen: 1.5, swayAmp: 0.25, swaySpeed: 2.24, swayPhase: 0.5, scale: 0.94 },
      { kind: 'bronze', beamId: 1, offsetX: -1.8, ropeLen: 1.9, swayAmp: 0.24, swaySpeed: 2.15, swayPhase: 1.7, scale: 0.94 },
      { kind: 'clay', beamId: 1, offsetX: -0.1, ropeLen: 2.75, swayAmp: 0.25, swaySpeed: 2.28, swayPhase: 2.9, scale: 0.94 },
      { kind: 'clay', beamId: 1, offsetX: 1.65, ropeLen: 1.55, swayAmp: 0.24, swaySpeed: 2.2, swayPhase: 4.0, scale: 0.94 },
      { kind: 'bronze', beamId: 1, offsetX: 3.35, ropeLen: 2.2, swayAmp: 0.24, swaySpeed: 2.1, swayPhase: 5.1, scale: 0.94 },
      { kind: 'clay', beamId: 1, offsetX: -0.95, ropeLen: 1.45, swayAmp: 0.25, swaySpeed: 2.26, swayPhase: 3.2, scale: 0.92 },
    ],
  },
];

export interface MatkaBeamRuntime {
  spec: MatkaBeamSpec;
  group: THREE.Group;
}

export interface MatkaCourtyardBuild {
  root: THREE.Group;
  beamMap: Map<number, MatkaBeamRuntime>;
  lanternSprites: THREE.Sprite[];
}

export function buildMatkaCourtyard(
  level: MatkaLevelDef,
  glowTex: THREE.CanvasTexture
): MatkaCourtyardBuild {
  const root = new THREE.Group();
  const beamMap = new Map<number, MatkaBeamRuntime>();
  const lanternSprites: THREE.Sprite[] = [];

  const sandTex = getSurfaceTextures('sandstone');
  const woodTex = getSurfaceTextures('wood');
  const stoneTex = getSurfaceTextures('stone');
  const clayTex = getSurfaceTextures('terracotta');

  const floorMat = new THREE.MeshStandardMaterial({
    color: level.groundColor,
    bumpMap: sandTex.bumpMap,
    bumpScale: 0.08,
    roughnessMap: sandTex.roughnessMap,
    roughness: 0.92,
    metalness: 0.04,
  });

  const archMat = new THREE.MeshStandardMaterial({
    color: level.archColor,
    bumpMap: sandTex.bumpMap,
    bumpScale: 0.1,
    roughnessMap: sandTex.roughnessMap,
    roughness: 0.88,
    metalness: 0.05,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: level.trimColor,
    bumpMap: stoneTex.bumpMap,
    bumpScale: 0.05,
    roughnessMap: stoneTex.roughnessMap,
    roughness: 0.56,
    metalness: 0.22,
  });

  const beamMat = new THREE.MeshStandardMaterial({
    color: level.beamColor,
    bumpMap: woodTex.bumpMap,
    bumpScale: 0.11,
    roughnessMap: woodTex.roughnessMap,
    roughness: 0.82,
    metalness: 0.06,
  });

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x3b3532,
    roughness: 0.45,
    metalness: 0.78,
  });

  // Main paved courtyard floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(26, 0.5, 24), floorMat);
  floor.position.set(0, -0.25, -0.8);
  floor.receiveShadow = true;
  root.add(floor);

  // Subtle carved inlaid dais stripe under archway
  const dais = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.12, 4.6), trimMat);
  dais.position.set(0, 0.06, -2.6);
  dais.receiveShadow = true;
  root.add(dais);

  // Grounded carved sandstone archway framing the hanging pots
  const archX = 6.2;
  const archZ = -2.55;
  [-1, 1].forEach((side) => {
    const px = side * archX;
    // Stepped plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.65, 1.7), trimMat);
    plinth.position.set(px, 0.325, archZ);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    root.add(plinth);

    // Main pillar shaft
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5.8, 1.2), archMat);
    shaft.position.set(px, 3.55, archZ);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    root.add(shaft);

    // Carved capital
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.48, 1.65), trimMat);
    cap.position.set(px, 6.55, archZ);
    cap.castShadow = true;
    cap.receiveShadow = true;
    root.add(cap);

    // Side parapet courtyard wall extending outward for depth
    const wing = new THREE.Mesh(new THREE.BoxGeometry(6.0, 2.2, 0.7), archMat);
    wing.position.set(px + side * 3.5, 1.1, archZ - 0.6);
    wing.receiveShadow = true;
    wing.castShadow = true;
    root.add(wing);

    const coping = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.22, 0.9), trimMat);
    coping.position.set(px + side * 3.5, 2.31, archZ - 0.6);
    root.add(coping);

    // Warm brass lantern mounted inward on each pillar
    const lp = createLanternPillar(2.9, true);
    lp.position.set(px - side * 1.15, 0, archZ + 1.55);
    root.add(lp);

    const spriteMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: level.lanternColor,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Sprite(spriteMat);
    halo.position.set(px - side * 1.15, 3.05, archZ + 1.55);
    halo.scale.set(2.3, 2.3, 1);
    root.add(halo);
    lanternSprites.push(halo);
  });

  // Grand top lintel spanning archway
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(archX * 2 + 2.4, 0.85, 1.5), archMat);
  lintel.position.set(0, 7.15, archZ);
  lintel.castShadow = true;
  lintel.receiveShadow = true;
  root.add(lintel);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(archX * 2 + 3.0, 0.28, 1.85), trimMat);
  cornice.position.set(0, 7.72, archZ);
  cornice.castShadow = true;
  root.add(cornice);

  // Scalloped decorative arch brackets on inner upper corners
  [-1, 1].forEach((side) => {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 0.9), trimMat);
    bracket.position.set(side * (archX - 1.15), 6.28, archZ);
    bracket.rotation.z = side * 0.45;
    bracket.castShadow = true;
    root.add(bracket);
  });

  // Distant low courtyard back wall & terrace arches so night horizon has real grounding
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(26, 1.8, 0.75), archMat);
  backWall.position.set(0, 0.9, -9.2);
  backWall.receiveShadow = true;
  root.add(backWall);

  const backCoping = new THREE.Mesh(new THREE.BoxGeometry(26.4, 0.22, 0.95), trimMat);
  backCoping.position.set(0, 1.9, -9.2);
  root.add(backCoping);

  // Glowing oil diyas spaced along the back parapet
  const diyaMat = new THREE.MeshStandardMaterial({
    color: 0xa14928,
    bumpMap: clayTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.86,
  });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
  for (let i = -4; i <= 4; i++) {
    const x = i * 2.4;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.08, 8), diyaMat);
    bowl.position.set(x, 2.04, -9.2);
    root.add(bowl);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 6), flameMat);
    flame.position.set(x, 2.13, -9.2);
    root.add(flame);
  }

  // Festive marigold garland swags draped along the archway lintel
  const marigoldMatA = new THREE.MeshStandardMaterial({
    color: level.accentColor,
    roughness: 0.85,
  });
  const marigoldMatB = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    roughness: 0.82,
  });
  const swagCount = 26;
  for (let i = 0; i <= swagCount; i++) {
    const t = i / swagCount;
    const x = -5.4 + t * 10.8;
    const sag = Math.sin(t * Math.PI * 3) * 0.28;
    const bead = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.11, 0),
      i % 2 === 0 ? marigoldMatA : marigoldMatB
    );
    bead.position.set(x, 6.72 - Math.abs(sag), archZ + 0.78);
    root.add(bead);
  }

  // Mood-specific side props so every level feels like a distinct Vrindavan courtyard
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x264e32, roughness: 0.9, flatShading: true });
  const jarMat = new THREE.MeshStandardMaterial({
    color: 0x9c4627,
    bumpMap: clayTex.bumpMap,
    bumpScale: 0.06,
    roughness: 0.84,
  });

  if (level.mood === 'grove' || level.mood === 'banyan' || level.mood === 'veranda') {
    [-7.8, 7.8].forEach((tx, idx) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 4.4, 7), beamMat);
      trunk.position.set(tx, 2.2, -5.6 - idx * 0.6);
      trunk.castShadow = true;
      root.add(trunk);

      const canopy1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.7, 1), leafMat);
      canopy1.position.set(tx, 4.9, -5.6 - idx * 0.6);
      canopy1.scale.set(1.25, 0.78, 1.1);
      root.add(canopy1);

      const canopy2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), leafMat);
      canopy2.position.set(tx + (idx === 0 ? 1.1 : -1.1), 4.5, -5.1);
      root.add(canopy2);
    });
  } else {
    // Stacked terracotta storage jars & wooden market crates flanking the courtyard
    [-7.2, 7.2].forEach((sx) => {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.85, 1.2), beamMat);
      crate.position.set(sx, 0.425, -4.6);
      crate.castShadow = true;
      crate.receiveShadow = true;
      root.add(crate);

      const jarA = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.68, 12), jarMat);
      jarA.position.set(sx - 0.3, 1.18, -4.5);
      jarA.castShadow = true;
      root.add(jarA);

      const jarB = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.52, 10), jarMat);
      jarB.position.set(sx + 0.35, 1.1, -4.7);
      jarB.castShadow = true;
      root.add(jarB);
    });
  }

  // Soft warm ambient courtyard lanterns closer to rear for royal/lantern/festival moods
  if (level.mood === 'lanterns' || level.mood === 'market' || level.mood === 'parade' || level.mood === 'royal' || level.mood === 'darbar') {
    [-3.6, 3.6].forEach((lx) => {
      const lp = createLanternPillar(2.2, false);
      lp.position.set(lx, 0, -7.2);
      root.add(lp);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: level.lanternColor,
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.position.set(lx, 2.35, -7.2);
      halo.scale.set(1.85, 1.85, 1);
      root.add(halo);
      lanternSprites.push(halo);
    });
  }

  // Upper wooden cross-beams that hold the hanging ropes (supports horizontal oscillation on levels 6+)
  level.beams.forEach((b) => {
    const group = new THREE.Group();
    group.position.set(0, b.y, b.z);

    const beamMesh = new THREE.Mesh(new THREE.BoxGeometry(b.halfWidth * 2, 0.28, 0.34), beamMat);
    beamMesh.castShadow = true;
    beamMesh.receiveShadow = true;
    group.add(beamMesh);

    // Forged iron end-caps
    [-1, 1].forEach((s) => {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.4), ironMat);
      cap.position.set(s * (b.halfWidth - 0.12), 0, 0);
      group.add(cap);
    });

    root.add(group);
    beamMap.set(b.id, { spec: b, group });
  });

  // Subtle moonlight crescent high in the back-right sky
  const moonGroup = new THREE.Group();
  moonGroup.position.set(11.5, 12.2, -16);
  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xe6eeff,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  moonHalo.scale.set(8.5, 8.5, 1);
  moonGroup.add(moonHalo);
  const moonDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff8df })
  );
  moonGroup.add(moonDisc);
  root.add(moonGroup);

  return { root, beamMap, lanternSprites };
}

export interface HangingPotObject {
  pivot: THREE.Group; // placed at rope anchor on beam; rotated on Z for pendulum sway
  potGroup: THREE.Group; // positioned at (0, -ropeLen, 0)
  ropeMesh: THREE.Mesh;
  potRadius: number;
}

// Sculpted LatheGeometry pot profile (realistic rounded matka body + collared rim)
function buildMatkaProfile(): THREE.Vector2[] {
  return [
    new THREE.Vector2(0.0, -0.44),
    new THREE.Vector2(0.18, -0.42),
    new THREE.Vector2(0.36, -0.32),
    new THREE.Vector2(0.49, -0.14),
    new THREE.Vector2(0.51, 0.04),
    new THREE.Vector2(0.44, 0.22),
    new THREE.Vector2(0.28, 0.34),
    new THREE.Vector2(0.23, 0.42),
    new THREE.Vector2(0.29, 0.49),
    new THREE.Vector2(0.24, 0.51),
    new THREE.Vector2(0.19, 0.41),
  ];
}

function createMatkaGeometry(): THREE.LatheGeometry {
  return new THREE.LatheGeometry(buildMatkaProfile(), 20);
}

export function createHangingMatkaPot(
  kind: 'clay' | 'bronze',
  ropeLen: number,
  scale = 1.0
): HangingPotObject {
  const pivot = new THREE.Group();
  const ropeTex = getSurfaceTextures('rope');
  const clayTex = getSurfaceTextures('terracotta');

  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0xc2a16b,
    bumpMap: ropeTex.bumpMap,
    bumpScale: 0.08,
    roughnessMap: ropeTex.roughnessMap,
    roughness: 0.94,
    metalness: 0.02,
  });

  // Iron hook ring at top beam anchor
  const hook = new THREE.Mesh(
    new THREE.TorusGeometry(0.075, 0.02, 6, 12),
    new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.42, metalness: 0.82 })
  );
  hook.position.set(0, -0.05, 0);
  pivot.add(hook);

  // Twisted hemp rope cylinder extending downward from pivot
  const ropeGeo = new THREE.CylinderGeometry(0.026, 0.026, ropeLen, 8);
  const ropeMesh = new THREE.Mesh(ropeGeo, ropeMat);
  ropeMesh.position.set(0, -ropeLen / 2, 0);
  ropeMesh.castShadow = true;
  pivot.add(ropeMesh);

  // Hanging pot body group
  const potGroup = new THREE.Group();
  potGroup.position.set(0, -ropeLen, 0);
  potGroup.scale.setScalar(scale);

  const potGeo = createMatkaGeometry();
  const potMat =
    kind === 'clay'
      ? new THREE.MeshStandardMaterial({
          color: 0xc85f34,
          bumpMap: clayTex.bumpMap,
          bumpScale: 0.08,
          roughnessMap: clayTex.roughnessMap,
          roughness: 0.78,
          metalness: 0.04,
        })
      : new THREE.MeshStandardMaterial({
          color: 0x7b6333,
          bumpMap: clayTex.bumpMap,
          bumpScale: 0.04,
          roughness: 0.28,
          metalness: 0.86,
        });

  const body = new THREE.Mesh(potGeo, potMat);
  body.castShadow = true;
  body.receiveShadow = true;
  potGroup.add(body);

  // Decorative band wrapping equator so clay vs bronze silhouettes read unmistakably at a glance
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.505, 0.028, 8, 22),
    kind === 'clay'
      ? new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.48, metalness: 0.12 })
      : new THREE.MeshStandardMaterial({ color: 0xd4a94f, roughness: 0.22, metalness: 0.92 })
  );
  band.rotation.x = Math.PI / 2;
  band.position.set(0, 0.02, 0);
  potGroup.add(band);

  if (kind === 'clay') {
    // Creamy Makhan butter crown overflowing the rim
    const butterMat = new THREE.MeshStandardMaterial({
      color: 0xfff3cb,
      emissive: 0x4b2e05,
      emissiveIntensity: 0.28,
      roughness: 0.52,
    });
    const butter = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 8), butterMat);
    butter.scale.set(1.0, 0.55, 1.0);
    butter.position.set(0, 0.46, 0);
    potGroup.add(butter);

    // Subtle net-rope knot cradle
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 6), ropeMat);
      strap.position.set(Math.cos(angle) * 0.34, 0.26, Math.sin(angle) * 0.34);
      strap.rotation.z = Math.cos(angle) * 0.55;
      strap.rotation.x = -Math.sin(angle) * 0.55;
      potGroup.add(strap);
    }
  } else {
    // Heavy iron boss studs around bronze decoy pots to clearly telegraph "hard / deflects!"
    const studMat = new THREE.MeshStandardMaterial({ color: 0x302924, roughness: 0.38, metalness: 0.88 });
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), studMat);
      stud.position.set(Math.cos(angle) * 0.52, 0.02, Math.sin(angle) * 0.52);
      potGroup.add(stud);
    }
  }

  pivot.add(potGroup);
  return { pivot, potGroup, ropeMesh, potRadius: 0.56 * scale };
}

export interface SlingshotStand {
  group: THREE.Group;
  leftTipLocal: THREE.Vector3;
  rightTipLocal: THREE.Vector3;
}

export function createSlingshotStand(): SlingshotStand {
  const group = new THREE.Group();
  const woodTex = getSurfaceTextures('wood');
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x6b3e24,
    bumpMap: woodTex.bumpMap,
    bumpScale: 0.09,
    roughnessMap: woodTex.roughnessMap,
    roughness: 0.78,
    metalness: 0.05,
  });
  const wrapMat = new THREE.MeshStandardMaterial({
    color: 0xc29258,
    roughness: 0.9,
  });

  // Heavy wooden pedestal anchored cleanly to the courtyard floor
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 0.22, 12), woodMat);
  base.position.set(0, 0.11, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Main sturdy grip handle
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.55, 10), woodMat);
  stem.position.set(0, 0.92, 0);
  stem.castShadow = true;
  group.add(stem);

  // Leather/rope binding wrap near fork crotch
  const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.14, 0.26, 10), wrapMat);
  wrap.position.set(0, 1.56, 0);
  group.add(wrap);

  // Left and right carved Y-prongs
  [-1, 1].forEach((side) => {
    const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.098, 1.05, 10), woodMat);
    prong.position.set(side * 0.34, 2.02, 0);
    prong.rotation.z = -side * 0.58;
    prong.castShadow = true;
    group.add(prong);

    const tipWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.14, 10), wrapMat);
    tipWrap.position.set(side * 0.58, 2.38, 0);
    tipWrap.rotation.z = -side * 0.58;
    group.add(tipWrap);
  });

  return {
    group,
    leftTipLocal: new THREE.Vector3(-0.62, 2.45, 0),
    rightTipLocal: new THREE.Vector3(0.62, 2.45, 0),
  };
}

export function createPebbleMesh(): THREE.Mesh {
  const stoneTex = getSurfaceTextures('stone');
  const geo = new THREE.DodecahedronGeometry(0.18, 2);
  geo.scale(1.05, 0.88, 0.96);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x9aa4b2,
    bumpMap: stoneTex.bumpMap,
    bumpScale: 0.05,
    roughnessMap: stoneTex.roughnessMap,
    roughness: 0.58,
    metalness: 0.14,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}
