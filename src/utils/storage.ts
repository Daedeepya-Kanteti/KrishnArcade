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
  gokulLevelsCleared: number;
  gokulBestScore: number;
  hideseekLevelsCleared: number;
  hideseekBestScore: number;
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
  gokulLevelsCleared: 0,
  gokulBestScore: 0,
  hideseekLevelsCleared: 0,
  hideseekBestScore: 0,
};

function clampLevel(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(10, Math.floor(n)));
}

function sanitizeStats(parsed: Partial<ArcadeStats> | null | undefined): ArcadeStats {
  if (!parsed) return { ...DEFAULT_STATS };
  return {
    festivalScore: Number.isFinite(parsed.festivalScore) ? Number(parsed.festivalScore) : 0,
    makhanLevelsCleared: clampLevel(parsed.makhanLevelsCleared),
    makhanBestScore: Number.isFinite(parsed.makhanBestScore) ? Number(parsed.makhanBestScore) : 0,
    kaliyaLevelsCleared: clampLevel(parsed.kaliyaLevelsCleared),
    kaliyaBestScore: Number.isFinite(parsed.kaliyaBestScore) ? Number(parsed.kaliyaBestScore) : 0,
    dahiLevelsCleared: clampLevel(parsed.dahiLevelsCleared),
    dahiBestTiers: Number.isFinite(parsed.dahiBestTiers) ? Number(parsed.dahiBestTiers) : 0,
    dahiBestScore: Number.isFinite(parsed.dahiBestScore) ? Number(parsed.dahiBestScore) : 0,
    gokulLevelsCleared: clampLevel(parsed.gokulLevelsCleared),
    gokulBestScore: Number.isFinite(parsed.gokulBestScore) ? Number(parsed.gokulBestScore) : 0,
    hideseekLevelsCleared: clampLevel(parsed.hideseekLevelsCleared),
    hideseekBestScore: Number.isFinite(parsed.hideseekBestScore) ? Number(parsed.hideseekBestScore) : 0,
  };
}

function loadPlayerMap(): Record<string, ArcadeStats> {
  try {
    const raw = localStorage.getItem(PLAYER_STATS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, ArcadeStats>;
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

export function loadStats(playerName?: string | null): ArcadeStats {
  try {
    if (playerName) {
      const id = normalizePlayerId(playerName);
      const map = loadPlayerMap();
      if (map[id]) return sanitizeStats(map[id]);
      return { ...DEFAULT_STATS };
    }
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
      const id = normalizePlayerId(playerName);
      const map = loadPlayerMap();
      map[id] = sanitizeStats(stats);
      savePlayerMap(map);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizeStats(stats)));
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

