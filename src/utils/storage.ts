import { normalizePlayerId } from './leaderboard';

// Local persistence helper for KrishnArcade scores and progress.

const STORAGE_KEY = 'krishnarcade_stats_v1';
const PLAYER_STATS_KEY = 'krishnarcade_player_stats_v2';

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
}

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

function sanitizeStats(parsed: Partial<ArcadeStats> | null | undefined): ArcadeStats {
  if (!parsed) return { ...DEFAULT_STATS, dahiHintUsedLevels: [] };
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
  const fresh = { ...DEFAULT_STATS };
  saveStats(fresh, playerName);
  return fresh;
}
