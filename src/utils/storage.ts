// Local persistence helper for KrishnArcade scores and progress.

const STORAGE_KEY = 'krishnarcade_stats_v1';

export interface ArcadeStats {
  festivalScore: number;
  makhanLevelsCleared: number;
  makhanBestScore: number;
  bansuriLevelsCleared: number;
  bansuriBestStreak: number;
  dahiLevelsCleared: number;
  dahiBestTiers: number;
  dahiBestScore: number;
}

const DEFAULT_STATS: ArcadeStats = {
  festivalScore: 0,
  makhanLevelsCleared: 0,
  makhanBestScore: 0,
  bansuriLevelsCleared: 0,
  bansuriBestStreak: 0,
  dahiLevelsCleared: 0,
  dahiBestTiers: 0,
  dahiBestScore: 0,
};

function clampLevel(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(10, Math.floor(n)));
}

export function loadStats(): ArcadeStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    const parsed = JSON.parse(raw) as Partial<ArcadeStats>;
    return {
      festivalScore: Number.isFinite(parsed.festivalScore) ? Number(parsed.festivalScore) : 0,
      makhanLevelsCleared: clampLevel(parsed.makhanLevelsCleared),
      makhanBestScore: Number.isFinite(parsed.makhanBestScore) ? Number(parsed.makhanBestScore) : 0,
      bansuriLevelsCleared: clampLevel(parsed.bansuriLevelsCleared),
      bansuriBestStreak: Number.isFinite(parsed.bansuriBestStreak) ? Number(parsed.bansuriBestStreak) : 0,
      dahiLevelsCleared: clampLevel(parsed.dahiLevelsCleared),
      dahiBestTiers: Number.isFinite(parsed.dahiBestTiers) ? Number(parsed.dahiBestTiers) : 0,
      dahiBestScore: Number.isFinite(parsed.dahiBestScore) ? Number(parsed.dahiBestScore) : 0,
    };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function saveStats(stats: ArcadeStats): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

export function resetStats(): ArcadeStats {
  const fresh = { ...DEFAULT_STATS };
  saveStats(fresh);
  return fresh;
}
