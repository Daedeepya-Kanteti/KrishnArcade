// Stylized low-poly 3D assets, 6 playable characters, and 10 themed Vrindavan environments
// for Vrindavan Hide & Seek 3D — zero external asset dependencies.

import * as THREE from 'three';

export type CharacterId =
  | 'krishna'
  | 'radha'
  | 'balaram'
  | 'subhadra'
  | 'sudama'
  | 'madhumangal';

export type GameRole = 'hide' | 'seek';

export interface CharacterDef {
  id: CharacterId;
  name: string;
  outfit: string;
  abilityName: string;
  abilityDescHide: string;
  abilityDescSeek: string;
  cooldownSec: number;
  swatchHex: string;
  accentHex: string;
  skinHex: number;
  bodyHex: number;
  trimHex: number;
  hairHex: number;
}

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'krishna',
    name: 'Krishna',
    outfit: 'Blue · Yellow Dhoti',
    abilityName: 'Feather Decoy',
    abilityDescHide: 'Drops a glowing feather that lures seekers away',
    abilityDescSeek: 'Pulses golden clue rings on hidden friends',
    cooldownSec: 11,
    swatchHex: '#0284c7',
    accentHex: '#fcd34d',
    skinHex: 0x38bdf8,
    bodyHex: 0xf59e0b,
    trimHex: 0x2dd4bf,
    hairHex: 0x0f172a,
  },
  {
    id: 'radha',
    name: 'Radha',
    outfit: 'Rose & Gold Lehenga',
    abilityName: 'Soft Step',
    abilityDescHide: 'Shrinks detection range inside bushes for 5s',
    abilityDescSeek: 'Highlights the nearest friend with rose petals',
    cooldownSec: 11,
    swatchHex: '#ec4899',
    accentHex: '#fde68a',
    skinHex: 0xf5c9a3,
    bodyHex: 0xe11d74,
    trimHex: 0xfcd34d,
    hairHex: 0x1e1b2e,
  },
  {
    id: 'balaram',
    name: 'Balaram',
    outfit: 'Cream & Blue Dhoti',
    abilityName: 'Guard Shield',
    abilityDescHide: 'Blocks 1 spot check with a golden shield',
    abilityDescSeek: 'Adds +5s & reveals closest friend briefly',
    cooldownSec: 14,
    swatchHex: '#3b82f6',
    accentHex: '#fef3c7',
    skinHex: 0xf8e7d3,
    bodyHex: 0x2563eb,
    trimHex: 0xfef3c7,
    hairHex: 0x1e293b,
  },
  {
    id: 'subhadra',
    name: 'Subhadra',
    outfit: 'Teal & Gold Saree',
    abilityName: 'Quick Dash',
    abilityDescHide: 'Short teal burst to reach cover quickly',
    abilityDescSeek: 'Short burst to close distance & tag fast',
    cooldownSec: 7.5,
    swatchHex: '#0d9488',
    accentHex: '#fcd34d',
    skinHex: 0xf2c29b,
    bodyHex: 0x0d9488,
    trimHex: 0xf59e0b,
    hairHex: 0x1c1917,
  },
  {
    id: 'sudama',
    name: 'Sudama',
    outfit: 'Simple Ochre Dhoti',
    abilityName: 'Stillness',
    abilityDescHide: 'Zero rustle alerts & freezes suspicion for 5s',
    abilityDescSeek: 'Calms rustles & reveals soft trail glow',
    cooldownSec: 11,
    swatchHex: '#d97706',
    accentHex: '#fef3c7',
    skinHex: 0xd9a77e,
    bodyHex: 0xd97706,
    trimHex: 0xfef3c7,
    hairHex: 0x292524,
  },
  {
    id: 'madhumangal',
    name: 'Madhumangal',
    outfit: 'Marigold Outfit',
    abilityName: 'Pebble Toss',
    abilityDescHide: 'Creates a ripple that pulls seekers away',
    abilityDescSeek: 'Sends a ripple that makes nearby friends giggle',
    cooldownSec: 9.5,
    swatchHex: '#f97316',
    accentHex: '#facc15',
    skinHex: 0xe3b189,
    bodyHex: 0xf97316,
    trimHex: 0xfacc15,
    hairHex: 0x271e16,
  },
];

export type HideSpotKind = 'bush' | 'pillar' | 'pot' | 'crate';

export interface HideSpotSpec {
  x: number;
  z: number;
  kind: HideSpotKind;
  radius: number; // physical collision / cover radius
  walkable: boolean; // bushes allow stepping into cover
}

export interface HideSeekLevel {
  level: number;
  title: string;
  halfSize: number;
  fogHex: number;
  fogDensity: number;
  floorBase: string;
  floorAlt: string;
  floorGrout: string;
  accentHex: number;
  wallHex: number;
  envTheme:
    | 'mango'
    | 'veranda'
    | 'courtyard'
    | 'lotus'
    | 'pantry'
    | 'market'
    | 'banyan'
    | 'river'
    | 'cloister'
    | 'terrace';
  hideDuration: number;
  seekDuration: number;
  seekerCount: number;
  seekerSpeed: number;
  seekerRange: number;
  seekerHalfAngle: number; // radians
  friendCount: number;
  hideSpots: HideSpotSpec[];
  waypoints: Array<[number, number]>;
  playerSpawn: [number, number];
}

export const HIDE_SEEK_LEVELS: HideSeekLevel[] = [
  {
    level: 1,
    title: 'Mango Grove',
    halfSize: 6.8,
    fogHex: 0x0b1a28,
    fogDensity: 0.026,
    floorBase: '#274734',
    floorAlt: '#2e543d',
    floorGrout: '#1d3626',
    accentHex: 0xfbbf24,
    wallHex: 0x3b2d22,
    envTheme: 'mango',
    hideDuration: 28,
    seekDuration: 36,
    seekerCount: 1,
    seekerSpeed: 2.1,
    seekerRange: 4.1,
    seekerHalfAngle: 0.42,
    friendCount: 3,
    playerSpawn: [0, 4.6],
    waypoints: [
      [-4.2, -3.5],
      [4.2, -3.5],
      [4.2, 2.0],
      [-4.2, 2.0],
    ],
    hideSpots: [
      { x: -3.2, z: -0.6, kind: 'bush', radius: 0.95, walkable: true },
      { x: 3.1, z: -0.7, kind: 'bush', radius: 0.95, walkable: true },
      { x: 0, z: -2.6, kind: 'pillar', radius: 0.72, walkable: false },
      { x: -2.1, z: 2.8, kind: 'bush', radius: 0.92, walkable: true },
      { x: 2.3, z: 2.7, kind: 'pot', radius: 0.78, walkable: false },
      { x: 0, z: 0.9, kind: 'bush', radius: 0.95, walkable: true },
    ],
  },
  {
    level: 2,
    title: 'Village Veranda',
    halfSize: 7.0,
    fogHex: 0x16122c,
    fogDensity: 0.027,
    floorBase: '#754c38',
    floorAlt: '#875941',
    floorGrout: '#4d3022',
    accentHex: 0xf59e0b,
    wallHex: 0x6b422e,
    envTheme: 'veranda',
    hideDuration: 30,
    seekDuration: 38,
    seekerCount: 1,
    seekerSpeed: 2.28,
    seekerRange: 4.3,
    seekerHalfAngle: 0.44,
    friendCount: 3,
    playerSpawn: [0, 4.9],
    waypoints: [
      [-4.4, -4.0],
      [4.4, -4.0],
      [2.6, 1.8],
      [-2.6, 1.8],
    ],
    hideSpots: [
      { x: -3.8, z: -1.2, kind: 'pillar', radius: 0.72, walkable: false },
      { x: 3.8, z: -1.2, kind: 'pillar', radius: 0.72, walkable: false },
      { x: -1.4, z: -2.9, kind: 'crate', radius: 0.8, walkable: false },
      { x: 1.5, z: -2.8, kind: 'pot', radius: 0.78, walkable: false },
      { x: -4.2, z: 2.7, kind: 'bush', radius: 0.92, walkable: true },
      { x: 4.2, z: 2.6, kind: 'bush', radius: 0.92, walkable: true },
      { x: 0, z: 0.6, kind: 'pot', radius: 0.78, walkable: false },
    ],
  },
  {
    level: 3,
    title: 'Butter Courtyard',
    halfSize: 7.2,
    fogHex: 0x100f2a,
    fogDensity: 0.027,
    floorBase: '#8f6942',
    floorAlt: '#7e5c39',
    floorGrout: '#543b22',
    accentHex: 0xfcd34d,
    wallHex: 0x8a5b35,
    envTheme: 'courtyard',
    hideDuration: 32,
    seekDuration: 40,
    seekerCount: 1,
    seekerSpeed: 2.45,
    seekerRange: 4.45,
    seekerHalfAngle: 0.45,
    friendCount: 3,
    playerSpawn: [0, 5.2],
    waypoints: [
      [-4.6, -4.4],
      [4.6, -4.4],
      [4.6, 3.0],
      [0, -0.4],
      [-4.6, 3.0],
    ],
    hideSpots: [
      { x: -2.5, z: -2.6, kind: 'pillar', radius: 0.74, walkable: false },
      { x: 2.5, z: -2.6, kind: 'pillar', radius: 0.74, walkable: false },
      { x: -2.5, z: 1.9, kind: 'pot', radius: 0.78, walkable: false },
      { x: 2.5, z: 1.9, kind: 'pot', radius: 0.78, walkable: false },
      { x: -4.8, z: -0.4, kind: 'bush', radius: 0.95, walkable: true },
      { x: 4.8, z: -0.4, kind: 'bush', radius: 0.95, walkable: true },
      { x: 0, z: -4.4, kind: 'crate', radius: 0.8, walkable: false },
    ],
  },
  {
    level: 4,
    title: 'Lotus Garden',
    halfSize: 7.5,
    fogHex: 0x0a1c30,
    fogDensity: 0.025,
    floorBase: '#1d4745',
    floorAlt: '#245753',
    floorGrout: '#143332',
    accentHex: 0xf472b6,
    wallHex: 0x2f5452,
    envTheme: 'lotus',
    hideDuration: 34,
    seekDuration: 42,
    seekerCount: 1,
    seekerSpeed: 2.6,
    seekerRange: 4.6,
    seekerHalfAngle: 0.46,
    friendCount: 4,
    playerSpawn: [0, 5.4],
    waypoints: [
      [-5.0, -4.6],
      [0, -2.2],
      [5.0, -4.6],
      [5.0, 2.8],
      [-5.0, 2.8],
    ],
    hideSpots: [
      { x: -3.2, z: -2.4, kind: 'bush', radius: 0.95, walkable: true },
      { x: 3.2, z: -2.4, kind: 'bush', radius: 0.95, walkable: true },
      { x: 0, z: 0.2, kind: 'pillar', radius: 0.74, walkable: false },
      { x: -4.8, z: 1.0, kind: 'bush', radius: 0.94, walkable: true },
      { x: 4.8, z: 1.0, kind: 'bush', radius: 0.94, walkable: true },
      { x: -2.2, z: 3.5, kind: 'bush', radius: 0.94, walkable: true },
      { x: 2.2, z: 3.5, kind: 'pot', radius: 0.78, walkable: false },
      { x: 0, z: -4.6, kind: 'pot', radius: 0.78, walkable: false },
    ],
  },
  {
    level: 5,
    title: 'Spice Pantry',
    halfSize: 7.7,
    fogHex: 0x1e1120,
    fogDensity: 0.028,
    floorBase: '#7c4f31',
    floorAlt: '#a3754a',
    floorGrout: '#4b2d1a',
    accentHex: 0xfb923c,
    wallHex: 0x5c3422,
    envTheme: 'pantry',
    hideDuration: 36,
    seekDuration: 44,
    seekerCount: 1,
    seekerSpeed: 2.75,
    seekerRange: 4.75,
    seekerHalfAngle: 0.47,
    friendCount: 4,
    playerSpawn: [0, 5.6],
    waypoints: [
      [-5.1, -4.8],
      [5.1, -4.8],
      [5.1, 0.2],
      [-5.1, 0.2],
      [-2.0, 3.6],
      [2.0, 3.6],
    ],
    hideSpots: [
      { x: -3.2, z: -2.6, kind: 'crate', radius: 0.84, walkable: false },
      { x: 0, z: -2.6, kind: 'pot', radius: 0.8, walkable: false },
      { x: 3.2, z: -2.6, kind: 'crate', radius: 0.84, walkable: false },
      { x: -4.8, z: 2.4, kind: 'pot', radius: 0.78, walkable: false },
      { x: -1.6, z: 1.5, kind: 'crate', radius: 0.82, walkable: false },
      { x: 1.6, z: 1.5, kind: 'crate', radius: 0.82, walkable: false },
      { x: 4.8, z: 2.4, kind: 'pot', radius: 0.78, walkable: false },
      { x: 0, z: 3.9, kind: 'bush', radius: 0.9, walkable: true },
    ],
  },
  {
    level: 6,
    title: 'Night Market',
    halfSize: 8.0,
    fogHex: 0x160f30,
    fogDensity: 0.026,
    floorBase: '#5d4760',
    floorAlt: '#4f3b52',
    floorGrout: '#332436',
    accentHex: 0xf59e0b,
    wallHex: 0x61394f,
    envTheme: 'market',
    hideDuration: 38,
    seekDuration: 46,
    seekerCount: 1,
    seekerSpeed: 2.9,
    seekerRange: 4.9,
    seekerHalfAngle: 0.48,
    friendCount: 4,
    playerSpawn: [0, 5.8],
    waypoints: [
      [-5.6, -5.2],
      [5.6, -5.2],
      [5.6, 3.8],
      [0, 0.8],
      [-5.6, 3.8],
    ],
    hideSpots: [
      { x: -3.9, z: -3.0, kind: 'crate', radius: 0.84, walkable: false },
      { x: 3.9, z: -3.0, kind: 'crate', radius: 0.84, walkable: false },
      { x: 0, z: -3.4, kind: 'pot', radius: 0.8, walkable: false },
      { x: -2.8, z: 0.6, kind: 'pot', radius: 0.78, walkable: false },
      { x: 2.8, z: 0.6, kind: 'crate', radius: 0.82, walkable: false },
      { x: -5.4, z: 1.8, kind: 'bush', radius: 0.94, walkable: true },
      { x: 5.4, z: 1.8, kind: 'bush', radius: 0.94, walkable: true },
      { x: -2.4, z: 4.0, kind: 'crate', radius: 0.8, walkable: false },
      { x: 2.4, z: 4.0, kind: 'pot', radius: 0.78, walkable: false },
    ],
  },
  {
    level: 7,
    title: 'Banyan Glade',
    halfSize: 8.3,
    fogHex: 0x091c22,
    fogDensity: 0.025,
    floorBase: '#234232',
    floorAlt: '#2a4f3b',
    floorGrout: '#193023',
    accentHex: 0x2dd4bf,
    wallHex: 0x3b2c1d,
    envTheme: 'banyan',
    hideDuration: 40,
    seekDuration: 48,
    seekerCount: 2,
    seekerSpeed: 2.55,
    seekerRange: 4.5,
    seekerHalfAngle: 0.44,
    friendCount: 4,
    playerSpawn: [0, 6.2],
    waypoints: [
      [-5.8, -5.4],
      [-5.8, 3.6],
      [5.8, -5.4],
      [5.8, 3.6],
    ],
    hideSpots: [
      { x: 0, z: -1.6, kind: 'pillar', radius: 0.95, walkable: false },
      { x: -4.2, z: -2.8, kind: 'bush', radius: 0.98, walkable: true },
      { x: 4.2, z: -2.8, kind: 'bush', radius: 0.98, walkable: true },
      { x: -3.2, z: 1.8, kind: 'bush', radius: 0.95, walkable: true },
      { x: 3.2, z: 1.8, kind: 'bush', radius: 0.95, walkable: true },
      { x: -6.0, z: -0.2, kind: 'bush', radius: 0.94, walkable: true },
      { x: 6.0, z: -0.2, kind: 'bush', radius: 0.94, walkable: true },
      { x: -2.2, z: 4.8, kind: 'bush', radius: 0.92, walkable: true },
      { x: 2.2, z: 4.8, kind: 'pot', radius: 0.78, walkable: false },
    ],
  },
  {
    level: 8,
    title: 'Riverbank Reeds',
    halfSize: 8.6,
    fogHex: 0x07182d,
    fogDensity: 0.024,
    floorBase: '#2d4b57',
    floorAlt: '#345866',
    floorGrout: '#1d343d',
    accentHex: 0x38bdf8,
    wallHex: 0x2a4552,
    envTheme: 'river',
    hideDuration: 42,
    seekDuration: 52,
    seekerCount: 2,
    seekerSpeed: 2.7,
    seekerRange: 4.7,
    seekerHalfAngle: 0.45,
    friendCount: 5,
    playerSpawn: [0, 6.5],
    waypoints: [
      [-6.2, -5.6],
      [-1.5, -2.5],
      [6.2, -5.6],
      [6.2, 3.8],
      [-6.2, 3.8],
    ],
    hideSpots: [
      { x: -4.4, z: -3.8, kind: 'bush', radius: 0.98, walkable: true },
      { x: 4.4, z: -3.8, kind: 'bush', radius: 0.98, walkable: true },
      { x: 0, z: -4.8, kind: 'pot', radius: 0.8, walkable: false },
      { x: -3.0, z: -0.2, kind: 'bush', radius: 0.96, walkable: true },
      { x: 3.0, z: -0.2, kind: 'bush', radius: 0.96, walkable: true },
      { x: 0, z: 2.2, kind: 'pillar', radius: 0.78, walkable: false },
      { x: -6.0, z: 2.6, kind: 'bush', radius: 0.95, walkable: true },
      { x: 6.0, z: 2.6, kind: 'bush', radius: 0.95, walkable: true },
      { x: -3.6, z: 4.8, kind: 'pot', radius: 0.78, walkable: false },
      { x: 3.6, z: 4.8, kind: 'bush', radius: 0.95, walkable: true },
    ],
  },
  {
    level: 9,
    title: 'Temple Cloister',
    halfSize: 9.0,
    fogHex: 0x160c2d,
    fogDensity: 0.024,
    floorBase: '#7c6556',
    floorAlt: '#967c68',
    floorGrout: '#4d3b30',
    accentHex: 0xfcd34d,
    wallHex: 0x7a5540,
    envTheme: 'cloister',
    hideDuration: 45,
    seekDuration: 54,
    seekerCount: 2,
    seekerSpeed: 2.85,
    seekerRange: 4.85,
    seekerHalfAngle: 0.46,
    friendCount: 5,
    playerSpawn: [0, 6.8],
    waypoints: [
      [-6.5, -6.0],
      [6.5, -6.0],
      [6.5, 4.2],
      [0, -1.0],
      [-6.5, 4.2],
    ],
    hideSpots: [
      { x: -4.2, z: -3.6, kind: 'pillar', radius: 0.76, walkable: false },
      { x: 4.2, z: -3.6, kind: 'pillar', radius: 0.76, walkable: false },
      { x: -4.2, z: 2.0, kind: 'pillar', radius: 0.76, walkable: false },
      { x: 4.2, z: 2.0, kind: 'pillar', radius: 0.76, walkable: false },
      { x: 0, z: -3.8, kind: 'bush', radius: 0.96, walkable: true },
      { x: -1.8, z: -0.6, kind: 'pot', radius: 0.8, walkable: false },
      { x: 1.8, z: -0.6, kind: 'pot', radius: 0.8, walkable: false },
      { x: -6.4, z: -0.5, kind: 'bush', radius: 0.95, walkable: true },
      { x: 6.4, z: -0.5, kind: 'bush', radius: 0.95, walkable: true },
      { x: -2.4, z: 4.8, kind: 'crate', radius: 0.82, walkable: false },
      { x: 2.4, z: 4.8, kind: 'bush', radius: 0.95, walkable: true },
    ],
  },
  {
    level: 10,
    title: 'Royal Terrace',
    halfSize: 9.4,
    fogHex: 0x110a28,
    fogDensity: 0.023,
    floorBase: '#5d4775',
    floorAlt: '#70588c',
    floorGrout: '#3a2b4d',
    accentHex: 0xfde047,
    wallHex: 0x99704b,
    envTheme: 'terrace',
    hideDuration: 48,
    seekDuration: 58,
    seekerCount: 2,
    seekerSpeed: 3.05,
    seekerRange: 5.05,
    seekerHalfAngle: 0.48,
    friendCount: 5,
    playerSpawn: [0, 7.2],
    waypoints: [
      [-6.8, -6.2],
      [6.8, -6.2],
      [6.8, 0],
      [6.8, 4.4],
      [-6.8, 4.4],
      [-6.8, 0],
    ],
    hideSpots: [
      { x: -4.4, z: -4.2, kind: 'pillar', radius: 0.78, walkable: false },
      { x: 0, z: -4.2, kind: 'pot', radius: 0.82, walkable: false },
      { x: 4.4, z: -4.2, kind: 'pillar', radius: 0.78, walkable: false },
      { x: -6.4, z: -1.4, kind: 'bush', radius: 0.96, walkable: true },
      { x: 6.4, z: -1.4, kind: 'bush', radius: 0.96, walkable: true },
      { x: -2.6, z: -1.0, kind: 'bush', radius: 0.95, walkable: true },
      { x: 2.6, z: -1.0, kind: 'bush', radius: 0.95, walkable: true },
      { x: 0, z: 1.8, kind: 'pillar', radius: 0.82, walkable: false },
      { x: -4.6, z: 3.2, kind: 'pot', radius: 0.8, walkable: false },
      { x: 4.6, z: 3.2, kind: 'pot', radius: 0.8, walkable: false },
      { x: -2.2, z: 5.2, kind: 'bush', radius: 0.95, walkable: true },
      { x: 2.2, z: 5.2, kind: 'crate', radius: 0.84, walkable: false },
    ],
  },
];

/** Builds a crisp tiled procedural CanvasTexture for each themed floor. */
export function createThemedFloorTexture(lvl: HideSeekLevel): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = lvl.floorGrout;
    ctx.fillRect(0, 0, size, size);
    const pad = 6;
    const half = size / 2;

    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? lvl.floorBase : lvl.floorAlt;
        ctx.fillRect(c * half + pad, r * half + pad, half - pad * 2, half - pad * 2);

        // Subtle stone/grass bevel highlight
        ctx.strokeStyle = 'rgba(255,255,255,0.09)';
        ctx.lineWidth = 2;
        ctx.strokeRect(c * half + pad + 3, r * half + pad + 3, half - pad * 2 - 6, half - pad * 2 - 6);
      }
    }

    // Subtle organic speckle grain
    let seed = lvl.level * 1337 + 91;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,244,214,0.06)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(rand() * size, rand() * size, 2 + rand() * 3, 2 + rand() * 3);
    }

    // Delicate motif diamond on center of tile
    ctx.strokeStyle = 'rgba(252,211,77,0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(half, half - 14);
    ctx.lineTo(half + 14, half);
    ctx.lineTo(half, half + 14);
    ctx.lineTo(half - 14, half);
    ctx.closePath();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  const repeats = Math.round(lvl.halfSize);
  tex.repeat.set(repeats, repeats);
  tex.needsUpdate = true;
  return tex;
}

/** Builds a distinctive low-poly composite character model grounded at y=0. */
export function buildCharacterMesh(charId: CharacterId): THREE.Group {
  const def = CHARACTERS.find((c) => c.id === charId) ?? CHARACTERS[0];
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: def.skinHex,
    roughness: 0.62,
    metalness: 0.04,
    flatShading: true,
  });
  const bodyMat = new THREE.MeshStandardMaterial({
    color: def.bodyHex,
    roughness: 0.58,
    metalness: 0.08,
    flatShading: true,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: def.trimHex,
    roughness: 0.35,
    metalness: 0.45,
    flatShading: true,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: def.hairHex,
    roughness: 0.85,
    metalness: 0.02,
    flatShading: true,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfcd34d,
    roughness: 0.28,
    metalness: 0.72,
    flatShading: true,
  });

  const isSturdy = def.id === 'balaram';
  const bodyScale = isSturdy ? 1.12 : 1.0;

  // Soft grounded contact shadow
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.46 * bodyScale, 16),
    new THREE.MeshBasicMaterial({
      color: 0x05030d,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  // Lower garment: flared lehenga/saree for Radha & Subhadra, dhoti cylinder for boys
  const skirt =
    def.id === 'radha' || def.id === 'subhadra'
      ? new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.72, 8), bodyMat)
      : new THREE.Mesh(
          new THREE.CylinderGeometry(0.24 * bodyScale, 0.33 * bodyScale, 0.62, 7),
          bodyMat
        );
  skirt.position.y = def.id === 'radha' || def.id === 'subhadra' ? 0.36 : 0.31;
  skirt.castShadow = true;
  group.add(skirt);

  // Waist trim sash
  const sash = new THREE.Mesh(
    new THREE.TorusGeometry(0.25 * bodyScale, 0.055, 6, 12),
    trimMat
  );
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 0.56;
  group.add(sash);

  // Torso
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22 * bodyScale, 0.26 * bodyScale, 0.42, 7),
    def.id === 'radha' || def.id === 'subhadra' ? trimMat : skinMat
  );
  torso.position.y = 0.76;
  torso.castShadow = true;
  group.add(torso);

  // Shoulder drape / stole
  const stole = new THREE.Mesh(
    new THREE.BoxGeometry(0.56 * bodyScale, 0.14, 0.28),
    def.id === 'krishna' ? trimMat : bodyMat
  );
  stole.position.y = 0.89;
  stole.rotation.z = 0.14;
  group.add(stole);

  // Head
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), skinMat);
  head.position.y = 1.18;
  head.castShadow = true;
  group.add(head);

  // Eyes facing +Z
  const eyeGeo = new THREE.SphereGeometry(0.032, 6, 6);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const lEye = new THREE.Mesh(eyeGeo, eyeMat);
  lEye.position.set(-0.085, 1.2, 0.22);
  const rEye = new THREE.Mesh(eyeGeo, eyeMat);
  rEye.position.set(0.085, 1.2, 0.22);
  group.add(lEye, rEye);

  // Hair cap
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.27, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hair.position.set(0, 1.21, -0.02);
  group.add(hair);

  // Character-specific signature accessories
  if (def.id === 'krishna') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.18, 6), goldMat);
    crown.position.y = 1.48;
    group.add(crown);

    const feather = new THREE.Mesh(
      new THREE.ConeGeometry(0.09, 0.42, 5),
      new THREE.MeshStandardMaterial({
        color: 0x2dd4bf,
        emissive: 0x14b8a6,
        emissiveIntensity: 1.5,
        roughness: 0.3,
        flatShading: true,
      })
    );
    feather.position.set(0.1, 1.72, -0.02);
    feather.rotation.z = -0.35;
    group.add(feather);
  } else if (def.id === 'radha') {
    // Jasmine garland & dupatta veil arc
    const garland = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.042, 6, 12),
      new THREE.MeshStandardMaterial({
        color: 0xfffbeb,
        emissive: 0xfde68a,
        emissiveIntensity: 0.35,
        roughness: 0.7,
      })
    );
    garland.rotation.x = Math.PI / 2 - 0.18;
    garland.position.set(0, 1.33, -0.04);
    group.add(garland);

    const veil = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.56, 6), bodyMat);
    veil.position.set(0, 1.15, -0.18);
    veil.rotation.x = -0.4;
    group.add(veil);
  } else if (def.id === 'balaram') {
    // Sturdy golden crown + small mace on back
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 0.2, 6), goldMat);
    crown.position.y = 1.49;
    group.add(crown);
    const maceStick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 6), goldMat);
    maceStick.position.set(0.32, 0.96, -0.18);
    maceStick.rotation.z = -0.25;
    group.add(maceStick);
    const maceHead = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), goldMat);
    maceHead.position.set(0.41, 1.3, -0.18);
    group.add(maceHead);
  } else if (def.id === 'subhadra') {
    // Braided hair down back with golden tie
    const braid = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.045, 0.62, 6), hairMat);
    braid.position.set(0, 0.94, -0.27);
    braid.rotation.x = 0.18;
    group.add(braid);
    const tie = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), goldMat);
    tie.position.set(0, 0.66, -0.32);
    group.add(tie);
  } else if (def.id === 'sudama') {
    // Humble top-knot & tiny cloth pouch
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), hairMat);
    knot.position.set(0, 1.46, -0.06);
    group.add(knot);
    const pouch = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.13, 0),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9, flatShading: true })
    );
    pouch.position.set(0.28, 0.62, 0.08);
    group.add(pouch);
  } else if (def.id === 'madhumangal') {
    // Bright marigold turban & pebble satchel
    const turban = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.1, 6, 10), trimMat);
    turban.rotation.x = Math.PI / 2;
    turban.position.y = 1.38;
    group.add(turban);
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 5), bodyMat);
    plume.position.set(-0.18, 1.54, 0.04);
    plume.rotation.z = 0.4;
    group.add(plume);
  }

  return group;
}

/** Builds a seeker character (Yashoda / Gopi) with glowing brass hand lantern & floor vision cone. */
export function buildSeekerMesh(
  variant: number,
  range: number,
  halfAngle: number
): {
  group: THREE.Group;
  coneMat: THREE.MeshBasicMaterial;
  lanternLight: THREE.PointLight;
} {
  const group = new THREE.Group();
  const sariColor = variant === 0 ? 0xbe123c : 0x7e22ce;
  const trimColor = variant === 0 ? 0xfcd34d : 0x5eead4;

  const sariMat = new THREE.MeshStandardMaterial({
    color: sariColor,
    roughness: 0.56,
    metalness: 0.12,
    flatShading: true,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.34,
    metalness: 0.52,
    flatShading: true,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf4c9a1,
    roughness: 0.62,
    flatShading: true,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    roughness: 0.85,
    flatShading: true,
  });

  // Base skirt
  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.92, 8), sariMat);
  skirt.position.y = 0.46;
  skirt.castShadow = true;
  group.add(skirt);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 6, 12), trimMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.72;
  group.add(belt);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.44, 7), sariMat);
  torso.position.y = 0.96;
  torso.castShadow = true;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.27, 0), skinMat);
  head.position.y = 1.38;
  head.castShadow = true;
  group.add(head);

  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 6), hairMat);
  bun.position.set(0, 1.5, -0.22);
  group.add(bun);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hairMat
  );
  hair.position.set(0, 1.42, -0.02);
  group.add(hair);

  // Brass hand lantern extended forward (+Z)
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 5), sariMat);
  arm.position.set(0.26, 0.96, 0.22);
  arm.rotation.x = Math.PI / 2.2;
  group.add(arm);

  const lantern = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffb74d,
      emissiveIntensity: 2.5,
      roughness: 0.2,
    })
  );
  lantern.position.set(0.28, 0.92, 0.46);
  group.add(lantern);

  const lanternLight = new THREE.PointLight(0xffb74d, 3.2, 8.5, 1.6);
  lanternLight.position.set(0.28, 1.15, 0.56);
  group.add(lanternLight);

  // Floor-projected lantern vision cone along +Z
  const coneShape = new THREE.Shape();
  coneShape.moveTo(0, 0);
  const segs = 16;
  for (let i = 0; i <= segs; i++) {
    const a = -halfAngle + (i / segs) * (halfAngle * 2);
    coneShape.lineTo(Math.sin(a) * range, Math.cos(a) * range);
  }
  coneShape.closePath();
  const coneGeo = new THREE.ShapeGeometry(coneShape);
  // Rotate from XY to XZ so +Y maps to +Z
  coneGeo.rotateX(Math.PI / 2);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.position.y = 0.055;
  group.add(cone);

  // Crisp cone edge arc rim
  const rimPts: THREE.Vector3[] = [];
  for (let i = 0; i <= segs; i++) {
    const a = -halfAngle + (i / segs) * (halfAngle * 2);
    rimPts.push(new THREE.Vector3(Math.sin(a) * range, 0.07, Math.cos(a) * range));
  }
  const rimGeo = new THREE.BufferGeometry().setFromPoints(rimPts);
  const rimLine = new THREE.Line(
    rimGeo,
    new THREE.LineBasicMaterial({ color: 0xfcd34d, transparent: true, opacity: 0.65 })
  );
  group.add(rimLine);

  return { group, coneMat, lanternLight };
}

/** Builds a themed hiding spot prop (marigold bush, sandstone pillar, big clay pot, or wooden crate). */
export function buildHideSpotMesh(spec: HideSpotSpec, themeAccent: number): THREE.Group {
  const g = new THREE.Group();

  if (spec.kind === 'bush') {
    const leafDark = new THREE.MeshStandardMaterial({
      color: 0x14532d,
      roughness: 0.88,
      flatShading: true,
    });
    const leafMid = new THREE.MeshStandardMaterial({
      color: 0x166534,
      roughness: 0.82,
      flatShading: true,
    });
    const blossomMat = new THREE.MeshStandardMaterial({
      color: themeAccent,
      emissive: themeAccent,
      emissiveIntensity: 0.25,
      roughness: 0.6,
      flatShading: true,
    });

    const p1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), leafDark);
    p1.position.set(0, 0.56, 0);
    p1.scale.set(1.18, 0.88, 1.12);
    p1.castShadow = true;
    p1.receiveShadow = true;
    g.add(p1);

    const p2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), leafMid);
    p2.position.set(-0.42, 0.44, 0.24);
    p2.castShadow = true;
    g.add(p2);

    const p3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.44, 0), leafMid);
    p3.position.set(0.4, 0.46, -0.18);
    p3.castShadow = true;
    g.add(p3);

    // Marigold / lotus flowers dotted across bush
    const offsets: Array<[number, number, number]> = [
      [-0.36, 0.86, 0.25],
      [0.26, 0.94, 0.14],
      [0.05, 0.78, 0.56],
      [-0.14, 0.84, -0.45],
      [0.44, 0.72, -0.1],
    ];
    offsets.forEach(([ox, oy, oz]) => {
      const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), blossomMat);
      f.position.set(ox, oy, oz);
      g.add(f);
    });
  } else if (spec.kind === 'pillar') {
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xb4794a,
      roughness: 0.82,
      metalness: 0.05,
      flatShading: true,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.48,
      metalness: 0.35,
      flatShading: true,
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.28, 1.16), stoneMat);
    base.position.y = 0.14;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 2.25, 6), stoneMat);
    shaft.position.y = 1.4;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    g.add(shaft);

    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.16, 6), trimMat);
    ring.position.y = 1.5;
    g.add(ring);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.26, 1.12), trimMat);
    cap.position.y = 2.62;
    cap.castShadow = true;
    g.add(cap);
  } else if (spec.kind === 'pot') {
    const clayMat = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.72,
      metalness: 0.06,
      flatShading: true,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.4,
      metalness: 0.38,
      flatShading: true,
    });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), clayMat);
    body.scale.set(1, 1.08, 1);
    body.position.y = 0.62;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.28, 10), clayMat);
    neck.position.y = 1.24;
    g.add(neck);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.06, 6, 12), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 1.38;
    g.add(rim);

    // Decorative gold belly band
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.035, 6, 12), rimMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.72;
    g.add(band);
  } else {
    // Stacked wooden crates
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x7c4a24,
      roughness: 0.86,
      flatShading: true,
    });
    const strapMat = new THREE.MeshStandardMaterial({
      color: 0x452612,
      roughness: 0.7,
      metalness: 0.2,
    });
    const box1 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.92, 1.06), woodMat);
    box1.position.y = 0.46;
    box1.castShadow = true;
    box1.receiveShadow = true;
    g.add(box1);

    const strap = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 1.1), strapMat);
    strap.position.y = 0.48;
    g.add(strap);

    const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.54, 0.72), woodMat);
    box2.position.set(0.08, 1.19, -0.06);
    box2.rotation.y = 0.22;
    box2.castShadow = true;
    g.add(box2);
  }

  g.position.set(spec.x, 0, spec.z);
  return g;
}

/** Builds a low-poly tree/reed/arch perimeter matching the named Vrindavan environment. */
export function buildThemedPerimeter(
  lvl: HideSeekLevel,
  glowTex: THREE.CanvasTexture
): { group: THREE.Group; flickerLights: THREE.PointLight[] } {
  const group = new THREE.Group();
  const flickerLights: THREE.PointLight[] = [];
  const h = lvl.halfSize;

  // Extended dark ground apron so outdoor arenas melt softly into fog
  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshStandardMaterial({
      color: lvl.fogHex,
      roughness: 0.96,
      metalness: 0,
    })
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.14;
  group.add(apron);

  // Subtle carved border frame around arena perimeter
  const borderMat = new THREE.MeshStandardMaterial({
    color: lvl.wallHex,
    roughness: 0.84,
    metalness: 0.08,
    flatShading: true,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: lvl.accentHex,
    roughness: 0.45,
    metalness: 0.35,
    flatShading: true,
  });

  const isOutdoor =
    lvl.envTheme === 'mango' ||
    lvl.envTheme === 'lotus' ||
    lvl.envTheme === 'banyan' ||
    lvl.envTheme === 'river';

  const wallH = isOutdoor ? 0.42 : 1.05;
  const wallThick = 0.45;
  const sides: Array<[number, number, number, number]> = [
    [0, -h - wallThick / 2, h * 2 + wallThick * 2, wallThick],
    [0, h + wallThick / 2, h * 2 + wallThick * 2, wallThick],
    [-h - wallThick / 2, 0, wallThick, h * 2],
    [h + wallThick / 2, 0, wallThick, h * 2],
  ];
  sides.forEach(([x, z, w, d]) => {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), borderMat);
    seg.position.set(x, wallH / 2, z);
    seg.receiveShadow = true;
    seg.castShadow = true;
    group.add(seg);
  });

  // 4 warm corner lantern pillars
  const corners: Array<[number, number]> = [
    [-h - 0.1, -h - 0.1],
    [h + 0.1, -h - 0.1],
    [-h - 0.1, h + 0.1],
    [h + 0.1, h + 0.1],
  ];
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: lvl.accentHex,
    emissiveIntensity: 2.3,
    roughness: 0.2,
  });

  corners.forEach(([cx, cz], idx) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.35, 0.62), borderMat);
    post.position.set(cx, 1.18, cz);
    post.castShadow = true;
    group.add(post);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.42, 4), trimMat);
    cap.position.set(cx, 2.86, cz);
    cap.rotation.y = Math.PI / 4;
    group.add(cap);

    const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), flameMat);
    bulb.position.set(cx, 2.52, cz);
    group.add(bulb);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: lvl.accentHex,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.set(cx, 2.52, cz);
    halo.scale.setScalar(2.1);
    group.add(halo);

    // 2 corner PointLights (keeps light budget lean and dramatic)
    if (idx < 2) {
      const pl = new THREE.PointLight(lvl.accentHex, 4.5, 14, 1.5);
      pl.position.set(cx * 0.85, 2.7, cz * 0.85);
      group.add(pl);
      flickerLights.push(pl);
    }
  });

  // Back-side environmental storytelling props
  const propCount = 7;
  for (let i = 0; i < propCount; i++) {
    const t = -h + 0.9 + (i / (propCount - 1)) * (h * 2 - 1.8);
    const pz = -h - 1.65;
    if (isOutdoor) {
      if (lvl.envTheme === 'river') {
        const reedMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.8, flatShading: true });
        for (let r = 0; r < 3; r++) {
          const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 2.1 + r * 0.35, 5), reedMat);
          reed.position.set(t + (r - 1) * 0.35, 1.0, pz + 0.1 * r);
          reed.rotation.z = (r - 1) * 0.12;
          group.add(reed);
        }
      } else {
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.32, 2.2, 6),
          new THREE.MeshStandardMaterial({ color: 0x4b2f1c, roughness: 0.9, flatShading: true })
        );
        trunk.position.set(t, 1.1, pz);
        group.add(trunk);

        const canopy = new THREE.Mesh(
          new THREE.DodecahedronGeometry(lvl.envTheme === 'banyan' ? 1.55 : 1.25, 0),
          new THREE.MeshStandardMaterial({
            color: lvl.envTheme === 'lotus' ? 0x0f766e : 0x166534,
            roughness: 0.85,
            flatShading: true,
          })
        );
        canopy.position.set(t, 2.8 + (i % 2) * 0.35, pz);
        canopy.scale.set(1.15, 0.82, 1.05);
        group.add(canopy);
      }
    } else if (lvl.envTheme === 'market') {
      // Festive stall awning silhouette
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.18, 1.3),
        new THREE.MeshStandardMaterial({
          color: i % 2 === 0 ? 0xea580c : 0xbe185d,
          roughness: 0.72,
          flatShading: true,
        })
      );
      awning.position.set(t, 2.35, pz + 0.5);
      awning.rotation.x = 0.24;
      group.add(awning);
    } else {
      // Carved sandstone archway columns behind veranda/cloister/terrace/pantry
      const archCol = new THREE.Mesh(new THREE.BoxGeometry(0.56, 2.7, 0.56), borderMat);
      archCol.position.set(t, 1.35, pz + 0.8);
      group.add(archCol);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.32, 0.5), trimMat);
      lintel.position.set(t, 2.85, pz + 0.8);
      group.add(lintel);
    }
  }

  return { group, flickerLights };
}

/** Procedural crisp sparkle icon texture used as a subtle Seek-mode giggle clue. */
export function createGiggleSpriteTexture(): THREE.CanvasTexture {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, 44);
    g.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    g.addColorStop(0.55, 'rgba(245, 158, 11, 0.35)');
    g.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    // Friendly crisp star sparkle
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.moveTo(48, 16);
    ctx.quadraticCurveTo(51, 44, 78, 48);
    ctx.quadraticCurveTo(51, 52, 48, 80);
    ctx.quadraticCurveTo(45, 52, 18, 48);
    ctx.quadraticCurveTo(45, 44, 48, 16);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
