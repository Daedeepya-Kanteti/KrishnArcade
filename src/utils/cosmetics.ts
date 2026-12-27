/**
 * Bal Krishna Wardrobe cosmetics catalog & active cosmetic singleton
 * so all 3D game builders automatically apply the player's equipped look.
 */

export type CosmeticId =
  | 'classic'
  | 'moonlight'
  | 'royal_crown'
  | 'marigold'
  | 'firefly_trail';

export interface CosmeticItem {
  id: CosmeticId;
  name: string;
  tagline: string;
  cost: number;
  swatchPrimary: string;
  swatchAccent: string;
  badge: string;
}

export const COSMETICS: CosmeticItem[] = [
  {
    id: 'classic',
    name: 'Classic Pitambar',
    tagline: 'Traditional saffron-gold silk dhoti & peacock feather.',
    cost: 0,
    swatchPrimary: '#f5b82e',
    swatchAccent: '#14b8a6',
    badge: 'Free',
  },
  {
    id: 'moonlight',
    name: 'Moonlight Silver Dhoti',
    tagline: 'Soft glowing silver-blue silk inspired by Sharad Purnima.',
    cost: 120,
    swatchPrimary: '#dbeafe',
    swatchAccent: '#38bdf8',
    badge: 'Silk',
  },
  {
    id: 'royal_crown',
    name: 'Royal Peacock Crown',
    tagline: 'Gleaming golden mukut with a brighter peacock aura.',
    cost: 200,
    swatchPrimary: '#fbbf24',
    swatchAccent: '#fde047',
    badge: 'Aura',
  },
  {
    id: 'marigold',
    name: 'Marigold Garland Aura',
    tagline: 'Warm marigold garland with softly drifting golden petals.',
    cost: 280,
    swatchPrimary: '#fb923c',
    swatchAccent: '#facc15',
    badge: 'Petals',
  },
  {
    id: 'firefly_trail',
    name: 'Firefly Trail',
    tagline: 'Extra golden firefly sparks that shimmer as Krishna moves.',
    cost: 360,
    swatchPrimary: '#fef08a',
    swatchAccent: '#fbbf24',
    badge: 'Trail',
  },
];

let activeCosmetic: CosmeticId = 'classic';

export function getActiveCosmetic(): CosmeticId {
  return activeCosmetic;
}

export function setActiveCosmetic(id: CosmeticId): void {
  activeCosmetic = COSMETICS.some((c) => c.id === id) ? id : 'classic';
}

export function isValidCosmeticId(value: unknown): value is CosmeticId {
  return typeof value === 'string' && COSMETICS.some((c) => c.id === value);
}

export function getCosmeticById(id: CosmeticId): CosmeticItem {
  return COSMETICS.find((c) => c.id === id) ?? COSMETICS[0];
}
