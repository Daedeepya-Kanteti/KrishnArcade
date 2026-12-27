import { normalizePlayerId } from './leaderboard';
import { isValidCosmeticId, type CosmeticId } from './cosmetics';

// Local persistence helper for KrishnArcade scores and progress.

const STORAGE_KEY = 'krishnarcade_stats_v1';
const PLAYER_STATS_KEY = 'krishnarcade_player_stats_v2';
const QUALITY_KEY = 'krishnarcade_quality_v1';

export type GameIdKey = 'makhan' | 'kaliya' | 'dahi' | 'gokul' | 'matka';
export type QualityMode = 'high' | 'low';

export interface LevelStarsMap {
  makhan: Record<number, number>;
  kaliya: Record<number, number>;
  dahi: Record<number, number>;
  gokul: Record<number, number>;
  matka: Record<number, number>;
}

let qualityCache: QualityMode | null = null;

export function loadQuality(): QualityMode {
  if (qualityCache) return qualityCache;
  try {
    if (typeof window !== 'undefined') {
      const raw = window.localStorage.getItem(QUALITY_KEY);
      if (raw === 'low' || raw === 'high') {
        qualityCache = raw;
        return raw;
      }
    }
  } catch {
    // ignore storage errors
  }
  qualityCache = 'high';
  return 'high';
}

export function saveQuality(mode: QualityMode): void {
  qualityCache = mode === 'low' ? 'low' : 'high';
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(QUALITY_KEY, qualityCache);
    }
  } catch {
    // ignore storage errors
  }
}

export function isLowQuality(): boolean {
  return loadQuality() === 'low';
}

export interface ArcadeStats {
  festivalScore: number;
  makhanLevelsCleared: number;
  makhanBestScore: number;
  kaliyaLevelsCleared: number;
  kaliyaBestScore: number;
  dahiLevelsCleared: number;
  dahiBestTiers: number;
  dahiBestScore: number;
  dahiHintsLeft: number;
  dahiHintUsedLevels: number[];
  gokulLevelsCleared: number;
  gokulBestScore: number;
  matkaLevelsCleared: number;
  matkaBestScore: number;
  makhanDrops: number;
  unlockedCosmetics: CosmeticId[];
  equippedCosmetic: CosmeticId;
  levelStars: LevelStarsMap;
}

function emptyStarsMap(): LevelStarsMap {
  return { makhan: {}, kaliya: {}, dahi: {}, gokul: {}, matka: {} };
}

export const DEFAULT_MAKHAN_DROPS = 250;
export const LEVEL_CLEAR_DROPS_REWARD = 5;

const DEFAULT_STATS: ArcadeStats = {
  festivalScore: 0,
  makhanLevelsCleared: 0,
  makhanBestScore: 0,
  kaliyaLevelsCleared: 0,
  kaliyaBestScore: 0,
  dahiLevelsCleared: 0,
  dahiBestTiers: 0,
  dahiBestScore: 0,
  dahiHintsLeft: 3,
  dahiHintUsedLevels: [],
  gokulLevelsCleared: 0,
  gokulBestScore: 0,
  matkaLevelsCleared: 0,
  matkaBestScore: 0,
  makhanDrops: DEFAULT_MAKHAN_DROPS,
  unlockedCosmetics: ['classic'],
  equippedCosmetic: 'classic',
  levelStars: emptyStarsMap(),
};

function clampLevel(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(10, Math.floor(n)));
}

function clampHints(val: unknown): number {
  if (val === undefined || val === null || val === '') return 3;
  const n = Number(val);
  if (!Number.isFinite(n)) return 3;
  return Math.max(0, Math.min(3, Math.floor(n)));
}

function sanitizeHintLevels(val: unknown): number[] {
  if (!Array.isArray(val)) return [];
  const unique = new Set<number>();
  for (const item of val) {
    const n = Number(item);
    if (Number.isInteger(n) && n >= 1 && n <= 10) {
      unique.add(n);
    }
  }
  return Array.from(unique).sort((a, b) => a - b);
}

function sanitizeStarRecord(val: unknown): Record<number, number> {
  if (!isPlainObject(val)) return {};
  const out: Record<number, number> = {};
  Object.entries(val).forEach(([k, v]) => {
    const lvl = Number(k);
    const stars = Number(v);
    if (Number.isInteger(lvl) && lvl >= 1 && lvl <= 10 && Number.isFinite(stars) && stars >= 1) {
      out[lvl] = Math.max(1, Math.min(3, Math.floor(stars)));
    }
  });
  return out;
}

function sanitizeLevelStars(val: unknown): LevelStarsMap {
  if (!isPlainObject(val)) return emptyStarsMap();
  return {
    makhan: sanitizeStarRecord(val.makhan),
    kaliya: sanitizeStarRecord(val.kaliya),
    dahi: sanitizeStarRecord(val.dahi),
    gokul: sanitizeStarRecord(val.gokul),
    matka: sanitizeStarRecord(val.matka),
  };
}

function sanitizeCosmetics(val: unknown): CosmeticId[] {
  const set = new Set<CosmeticId>(['classic']);
  if (Array.isArray(val)) {
    val.forEach((item) => {
      if (isValidCosmeticId(item)) set.add(item);
    });
  }
  return Array.from(set);
}

export function countGameStars(record: Record<number, number> | undefined): number {
  if (!record) return 0;
  return Object.values(record).reduce((sum, n) => sum + (Number.isFinite(n) ? n : 0), 0);
}

export function countTotalStars(levelStars: LevelStarsMap | undefined): number {
  if (!levelStars) return 0;
  return (
    countGameStars(levelStars.makhan) +
    countGameStars(levelStars.kaliya) +
    countGameStars(levelStars.dahi) +
    countGameStars(levelStars.gokul) +
    countGameStars(levelStars.matka)
  );
}

function sanitizeStats(parsed: Partial<ArcadeStats> | null | undefined): ArcadeStats {
  if (!parsed) {
    return {
      ...DEFAULT_STATS,
      dahiHintUsedLevels: [],
      unlockedCosmetics: ['classic'],
      levelStars: emptyStarsMap(),
    };
  }
  const unlockedCosmetics = sanitizeCosmetics(parsed.unlockedCosmetics);
  const equippedCosmetic: CosmeticId =
    isValidCosmeticId(parsed.equippedCosmetic) && unlockedCosmetics.includes(parsed.equippedCosmetic)
      ? parsed.equippedCosmetic
      : 'classic';
  return {
    festivalScore: Number.isFinite(parsed.festivalScore) ? Number(parsed.festivalScore) : 0,
    makhanLevelsCleared: clampLevel(parsed.makhanLevelsCleared),
    makhanBestScore: Number.isFinite(parsed.makhanBestScore) ? Number(parsed.makhanBestScore) : 0,
    kaliyaLevelsCleared: clampLevel(parsed.kaliyaLevelsCleared),
    kaliyaBestScore: Number.isFinite(parsed.kaliyaBestScore) ? Number(parsed.kaliyaBestScore) : 0,
    dahiLevelsCleared: clampLevel(parsed.dahiLevelsCleared),
    dahiBestTiers: Number.isFinite(parsed.dahiBestTiers) ? Number(parsed.dahiBestTiers) : 0,
    dahiBestScore: Number.isFinite(parsed.dahiBestScore) ? Number(parsed.dahiBestScore) : 0,
    dahiHintsLeft: clampHints(parsed.dahiHintsLeft),
    dahiHintUsedLevels: sanitizeHintLevels(parsed.dahiHintUsedLevels),
    gokulLevelsCleared: clampLevel(parsed.gokulLevelsCleared),
    gokulBestScore: Number.isFinite(parsed.gokulBestScore) ? Number(parsed.gokulBestScore) : 0,
    matkaLevelsCleared: clampLevel(parsed.matkaLevelsCleared),
    matkaBestScore: Number.isFinite(parsed.matkaBestScore) ? Number(parsed.matkaBestScore) : 0,
    makhanDrops:
      parsed.makhanDrops === undefined || parsed.makhanDrops === null
        ? DEFAULT_MAKHAN_DROPS
        : Number.isFinite(parsed.makhanDrops) && Number(parsed.makhanDrops) >= 0
        ? Math.floor(Number(parsed.makhanDrops))
        : DEFAULT_MAKHAN_DROPS,
    unlockedCosmetics,
    equippedCosmetic,
    levelStars: sanitizeLevelStars(parsed.levelStars),
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function loadPlayerMap(): Record<string, ArcadeStats> {
  try {
    const raw = localStorage.getItem(PLAYER_STATS_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) return {};
    return parsed as Record<string, ArcadeStats>;
  } catch {
    return {};
  }
}

function savePlayerMap(map: Record<string, ArcadeStats>): void {
  try {
    localStorage.setItem(PLAYER_STATS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export const GUEST_PLAYER_ID = '__guest__';
const PROFILE_NAMES_KEY = 'krishnarcade_profile_names_v1';

export interface SavedPlayerProfile {
  id: string;
  name: string;
  festivalScore: number;
  totalLevels: number;
}

function loadProfileNames(): Record<string, string> {
  try {
    const raw = localStorage.getItem(PROFILE_NAMES_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) return {};
    return parsed as Record<string, string>;
  } catch {
    return {};
  }
}

function saveProfileNames(names: Record<string, string>): void {
  try {
    localStorage.setItem(PROFILE_NAMES_KEY, JSON.stringify(names));
  } catch {
    // ignore storage errors
  }
}

export function rememberPlayerProfile(playerName: string): void {
  try {
    if (typeof playerName !== 'string') return;
    const clean = playerName.trim().replace(/\s+/g, ' ').slice(0, 20);
    if (!clean) return;
    const id = normalizePlayerId(clean);
    if (!id || id === GUEST_PLAYER_ID) return;
    const names = loadProfileNames();
    names[id] = clean;
    saveProfileNames(names);
  } catch {
    // ignore storage errors
  }
}

export function listSavedPlayers(): SavedPlayerProfile[] {
  try {
    const map = loadPlayerMap();
    const names = loadProfileNames();
    const ids = new Set<string>([...Object.keys(map), ...Object.keys(names)]);
    const list: SavedPlayerProfile[] = [];
    ids.forEach((id) => {
      if (!id || id === GUEST_PLAYER_ID) return;
      const entry = map[id];
      const st = sanitizeStats(isPlainObject(entry) ? (entry as Partial<ArcadeStats>) : null);
      const rawName = names[id];
      const displayName =
        typeof rawName === 'string' && rawName.trim().length > 0
          ? rawName.trim()
          : id.charAt(0).toUpperCase() + id.slice(1);
      const totalLevels =
        st.makhanLevelsCleared +
        st.kaliyaLevelsCleared +
        st.dahiLevelsCleared +
        st.gokulLevelsCleared +
        st.matkaLevelsCleared;
      list.push({
        id,
        name: displayName,
        festivalScore: st.festivalScore,
        totalLevels,
      });
    });
    return list.sort((a, b) => {
      if (b.festivalScore !== a.festivalScore) return b.festivalScore - a.festivalScore;
      if (b.totalLevels !== a.totalLevels) return b.totalLevels - a.totalLevels;
      return a.name.localeCompare(b.name);
    });
  } catch {
    return [];
  }
}

export function loadStats(playerName?: string | null): ArcadeStats {
  try {
    if (playerName) {
      const id = playerName === GUEST_PLAYER_ID ? GUEST_PLAYER_ID : normalizePlayerId(playerName);
      const map = loadPlayerMap();
      if (map[id]) return sanitizeStats(map[id]);
      return { ...DEFAULT_STATS };
    }
    const map = loadPlayerMap();
    if (map[GUEST_PLAYER_ID]) return sanitizeStats(map[GUEST_PLAYER_ID]);
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    return sanitizeStats(JSON.parse(raw) as Partial<ArcadeStats>);
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function saveStats(stats: ArcadeStats, playerName?: string | null): void {
  try {
    if (playerName) {
      const id = playerName === GUEST_PLAYER_ID ? GUEST_PLAYER_ID : normalizePlayerId(playerName);
      const map = loadPlayerMap();
      map[id] = sanitizeStats(stats);
      savePlayerMap(map);
      if (id !== GUEST_PLAYER_ID) {
        rememberPlayerProfile(playerName);
      }
    } else {
      const map = loadPlayerMap();
      map[GUEST_PLAYER_ID] = sanitizeStats(stats);
      savePlayerMap(map);
    }
  } catch {
    // ignore storage errors
  }
}

export function resetStats(playerName?: string | null): ArcadeStats {
  const fresh = {
    ...DEFAULT_STATS,
    dahiHintUsedLevels: [],
    unlockedCosmetics: ['classic'] as CosmeticId[],
    levelStars: emptyStarsMap(),
  };
  saveStats(fresh, playerName);
  return fresh;
}

export function deletePlayerData(playerName?: string | null): void {
  try {
    const id =
      !playerName || playerName === GUEST_PLAYER_ID
        ? GUEST_PLAYER_ID
        : normalizePlayerId(playerName);
    const map = loadPlayerMap();
    if (Object.prototype.hasOwnProperty.call(map, id)) {
      delete map[id];
      savePlayerMap(map);
    }
    if (id === GUEST_PLAYER_ID) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      const names = loadProfileNames();
      if (Object.prototype.hasOwnProperty.call(names, id)) {
        delete names[id];
        saveProfileNames(names);
      }
    }
  } catch {
    // ignore storage errors
  }
}
