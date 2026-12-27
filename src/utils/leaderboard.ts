// Dedicated local leaderboard & player profile service for KrishnArcade.
// Structured with clean async-ready methods so it can later be swapped to
// Firebase Firestore or Supabase without changing any game component.

export type LeaderboardGameId = 'festival' | 'makhan' | 'kaliya' | 'dahi' | 'gokul' | 'matka';

export interface LeaderboardEntry {
  playerId: string; // normalized lowercase key for matching current player
  username: string;
  score: number;
  highestLevel: number;
  updatedAt: number;
  isDemo?: boolean;
}

export interface LeaderboardStore {
  festival: LeaderboardEntry[];
  makhan: LeaderboardEntry[];
  kaliya: LeaderboardEntry[];
  dahi: LeaderboardEntry[];
  gokul: LeaderboardEntry[];
  matka: LeaderboardEntry[];
}

export interface RecordScoreInput {
  username: string;
  game: Exclude<LeaderboardGameId, 'festival'>;
  score: number;
  levelReached: number;
  festivalScore: number;
  totalLevelsCleared: number;
}

const LEADERBOARD_KEY = 'krishnarcade_leaderboard_v1';
const ACTIVE_PLAYER_KEY = 'krishnarcade_active_player_v1';
const MAX_ENTRIES_PER_TAB = 25;

export function normalizePlayerId(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function sanitizeUsername(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, 20);
}

export function loadActivePlayer(): string | null {
  try {
    const raw = localStorage.getItem(ACTIVE_PLAYER_KEY);
    if (!raw) return null;
    const clean = sanitizeUsername(raw);
    return clean.length >= 1 ? clean : null;
  } catch {
    return null;
  }
}

export function saveActivePlayer(username: string): string {
  const clean = sanitizeUsername(username) || 'Govinda';
  try {
    localStorage.setItem(ACTIVE_PLAYER_KEY, clean);
  } catch {
    // ignore storage errors
  }
  return clean;
}

export function clearActivePlayer(): void {
  try {
    localStorage.removeItem(ACTIVE_PLAYER_KEY);
  } catch {
    // ignore storage errors
  }
}

function buildSeedStore(): LeaderboardStore {
  const now = Date.now();
  const h = 3600 * 1000;
  return {
    festival: [
      { playerId: 'vrindavanplayer', username: 'VrindavanPlayer', score: 6420, highestLevel: 24, updatedAt: now - h * 5, isDemo: true },
      { playerId: 'gokulchampion', username: 'GokulChampion', score: 4850, highestLevel: 19, updatedAt: now - h * 14, isDemo: true },
      { playerId: 'makhanmaster', username: 'MakhanMaster', score: 3720, highestLevel: 15, updatedAt: now - h * 26, isDemo: true },
      { playerId: 'lotusrunner', username: 'LotusRunner', score: 2140, highestLevel: 9, updatedAt: now - h * 40, isDemo: true },
    ],
    makhan: [
      { playerId: 'makhanmaster', username: 'MakhanMaster', score: 2680, highestLevel: 9, updatedAt: now - h * 5, isDemo: true },
      { playerId: 'vrindavanplayer', username: 'VrindavanPlayer', score: 1940, highestLevel: 7, updatedAt: now - h * 16, isDemo: true },
      { playerId: 'gokulchampion', username: 'GokulChampion', score: 1380, highestLevel: 5, updatedAt: now - h * 28, isDemo: true },
      { playerId: 'lotusrunner', username: 'LotusRunner', score: 740, highestLevel: 3, updatedAt: now - h * 42, isDemo: true },
    ],
    kaliya: [
      { playerId: 'lotusrunner', username: 'LotusRunner', score: 2180, highestLevel: 8, updatedAt: now - h * 7, isDemo: true },
      { playerId: 'vrindavanplayer', username: 'VrindavanPlayer', score: 1840, highestLevel: 7, updatedAt: now - h * 15, isDemo: true },
      { playerId: 'gokulchampion', username: 'GokulChampion', score: 1320, highestLevel: 5, updatedAt: now - h * 26, isDemo: true },
      { playerId: 'makhanmaster', username: 'MakhanMaster', score: 780, highestLevel: 3, updatedAt: now - h * 41, isDemo: true },
    ],
    dahi: [
      { playerId: 'gokulchampion', username: 'GokulChampion', score: 2340, highestLevel: 8, updatedAt: now - h * 6, isDemo: true },
      { playerId: 'vrindavanplayer', username: 'VrindavanPlayer', score: 2090, highestLevel: 7, updatedAt: now - h * 12, isDemo: true },
      { playerId: 'makhanmaster', username: 'MakhanMaster', score: 1180, highestLevel: 4, updatedAt: now - h * 22, isDemo: true },
      { playerId: 'lotusrunner', username: 'LotusRunner', score: 890, highestLevel: 3, updatedAt: now - h * 36, isDemo: true },
    ],
    gokul: [
      { playerId: 'vrindavanplayer', username: 'VrindavanPlayer', score: 2840, highestLevel: 8, updatedAt: now - h * 4, isDemo: true },
      { playerId: 'lotusrunner', username: 'LotusRunner', score: 1960, highestLevel: 6, updatedAt: now - h * 11, isDemo: true },
      { playerId: 'gokulchampion', username: 'GokulChampion', score: 1420, highestLevel: 5, updatedAt: now - h * 20, isDemo: true },
      { playerId: 'makhanmaster', username: 'MakhanMaster', score: 920, highestLevel: 3, updatedAt: now - h * 34, isDemo: true },
    ],
    matka: [
      { playerId: 'vrindavanplayer', username: 'VrindavanPlayer', score: 2640, highestLevel: 8, updatedAt: now - h * 3, isDemo: true },
      { playerId: 'gokulchampion', username: 'GokulChampion', score: 2120, highestLevel: 7, updatedAt: now - h * 9, isDemo: true },
      { playerId: 'makhanmaster', username: 'MakhanMaster', score: 1540, highestLevel: 5, updatedAt: now - h * 18, isDemo: true },
      { playerId: 'lotusrunner', username: 'LotusRunner', score: 920, highestLevel: 3, updatedAt: now - h * 31, isDemo: true },
    ],
  };
}

function sortEntries(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.highestLevel !== a.highestLevel) return b.highestLevel - a.highestLevel;
      return b.updatedAt - a.updatedAt;
    })
    .slice(0, MAX_ENTRIES_PER_TAB);
}

function isValidEntryArray(value: unknown): value is LeaderboardEntry[] {
  return Array.isArray(value) && value.length > 0;
}

export function loadLeaderboard(): LeaderboardStore {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) {
      const seeded = buildSeedStore();
      saveLeaderboard(seeded);
      return seeded;
    }
    const parsedRaw: unknown = JSON.parse(raw);
    const seed = buildSeedStore();
    if (!parsedRaw || typeof parsedRaw !== 'object' || Array.isArray(parsedRaw)) {
      return seed;
    }
    const parsed = parsedRaw as Partial<LeaderboardStore>;
    const mergeSeed = (saved: LeaderboardEntry[] | undefined, fallback: LeaderboardEntry[]) => {
      if (!isValidEntryArray(saved)) return sortEntries(fallback);
      const realEntries = saved.filter((e) => !e.isDemo);
      return sortEntries([...realEntries, ...fallback]);
    };
    return {
      festival: mergeSeed(parsed.festival, seed.festival),
      makhan: mergeSeed(parsed.makhan, seed.makhan),
      kaliya: mergeSeed(parsed.kaliya, seed.kaliya),
      dahi: mergeSeed(parsed.dahi, seed.dahi),
      gokul: mergeSeed(parsed.gokul, seed.gokul),
      matka: mergeSeed(parsed.matka, seed.matka),
    };
  } catch {
    return buildSeedStore();
  }
}

export function saveLeaderboard(store: LeaderboardStore): void {
  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(store));
  } catch {
    // ignore storage errors
  }
}

function upsertEntry(
  list: LeaderboardEntry[],
  username: string,
  score: number,
  levelReached: number
): LeaderboardEntry[] {
  const cleanName = sanitizeUsername(username) || 'Govinda';
  const playerId = normalizePlayerId(cleanName);
  const now = Date.now();
  const safeScore = Math.max(0, Math.floor(Number.isFinite(score) ? score : 0));
  const safeLevel = Math.max(0, Math.floor(Number.isFinite(levelReached) ? levelReached : 0));

  const idx = list.findIndex((e) => e.playerId === playerId);
  if (idx === -1) {
    return sortEntries([
      ...list,
      {
        playerId,
        username: cleanName,
        score: safeScore,
        highestLevel: safeLevel,
        updatedAt: now,
        isDemo: false,
      },
    ]);
  }

  const prev = list[idx];
  const updated: LeaderboardEntry = {
    playerId,
    username: cleanName,
    score: Math.max(prev.score, safeScore),
    highestLevel: Math.max(prev.highestLevel, safeLevel),
    updatedAt: safeScore > prev.score || safeLevel > prev.highestLevel ? now : prev.updatedAt,
    isDemo: false,
  };
  const next = [...list];
  next[idx] = updated;
  return sortEntries(next);
}

/** Records a player's game score/level and updates the overall Festival tab. */
export function recordLeaderboardScore(input: RecordScoreInput): LeaderboardStore {
  const store = loadLeaderboard();
  const next: LeaderboardStore = {
    ...store,
    [input.game]: upsertEntry(store[input.game], input.username, input.score, input.levelReached),
    festival: upsertEntry(
      store.festival,
      input.username,
      input.festivalScore,
      input.totalLevelsCleared
    ),
  };
  saveLeaderboard(next);
  return next;
}

/** Resets only a specific player's local entries (keeps demo/other players intact). */
export function clearPlayerFromLeaderboard(username: string): LeaderboardStore {
  const id = normalizePlayerId(username);
  const store = loadLeaderboard();
  const strip = (entries: LeaderboardEntry[]) => entries.filter((e) => e.playerId !== id);
  const seed = buildSeedStore();
  const next: LeaderboardStore = {
    festival: strip(store.festival).length ? strip(store.festival) : seed.festival,
    makhan: strip(store.makhan).length ? strip(store.makhan) : seed.makhan,
    kaliya: strip(store.kaliya).length ? strip(store.kaliya) : seed.kaliya,
    dahi: strip(store.dahi).length ? strip(store.dahi) : seed.dahi,
    gokul: strip(store.gokul).length ? strip(store.gokul) : seed.gokul,
    matka: strip(store.matka).length ? strip(store.matka) : seed.matka,
  };
  saveLeaderboard(next);
  return next;
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return '1d ago';
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(timestamp).toLocaleDateString();
}
