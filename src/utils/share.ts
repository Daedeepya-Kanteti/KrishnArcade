/**
 * Shareable Score Card formatter, direct WhatsApp share links,
 * and iframe-safe clipboard helper.
 */

export interface ShareScorePayload {
  playerName: string;
  gameTitle: string;
  kind?: 'overall' | 'level';
  level?: number;
  score?: number;
  stars?: number;
  totalStars?: number;
  maxStars?: number;
  drops?: number;
  festivalScore: number;
  allClear?: boolean;
}

function getShareOrigin(): string {
  if (typeof window !== 'undefined' && window.location && window.location.origin) {
    return window.location.origin;
  }
  return '';
}

export function renderStarsText(stars: number): string {
  const clamped = Math.max(0, Math.min(3, Math.floor(stars)));
  return '★'.repeat(clamped) + '☆'.repeat(3 - clamped);
}

export function renderStarEmojis(stars?: number): string {
  const clamped = Math.max(0, Math.min(3, Math.floor(stars ?? 0)));
  if (clamped === 0) return '⭐';
  return '⭐'.repeat(clamped);
}

export function formatOverallScoreMessage(payload: ShareScorePayload): string {
  const who = payload.playerName.trim() || 'Guest';
  const festivalScore = Math.max(0, Math.floor(payload.festivalScore)).toLocaleString();
  const totalStars = Math.max(0, Math.floor(payload.totalStars ?? 0));
  const maxStars = Math.max(1, Math.floor(payload.maxStars ?? 150));
  const drops = Math.max(0, Math.floor(payload.drops ?? 0)).toLocaleString();
  const origin = getShareOrigin();
  const playLine = origin
    ? `Relive the Wonder of Vrindavan! Play here: ${origin}`
    : 'Relive the Wonder of Vrindavan!';

  return [
    '🦚 *KrishnArcade — My Vrindavan Journey*',
    `👤 Player: ${who}`,
    `🏆 Festival Score: ${festivalScore}`,
    `⭐ Stars Earned: ${totalStars}/${maxStars}`,
    `🧈 Golden Makhan Drops: ${drops}`,
    '',
    playLine,
  ].join('\n');
}

export function formatLevelWinMessage(payload: ShareScorePayload): string {
  const who = payload.playerName.trim() || 'Guest';
  const level = Math.max(1, Math.floor(payload.level ?? 1));
  const gameScore = Math.max(0, Math.floor(payload.score ?? payload.festivalScore)).toLocaleString();
  const festivalScore = Math.max(0, Math.floor(payload.festivalScore)).toLocaleString();
  const stars = renderStarEmojis(payload.stars);
  const titleSuffix = payload.allClear ? `Lv ${level} · All 10 Cleared!` : `Lv ${level}`;
  const origin = getShareOrigin();
  const playLine = origin
    ? `Can you beat my score? Play here: ${origin}`
    : 'Can you beat my score?';

  return [
    `🦚 *KrishnArcade — ${payload.gameTitle} (${titleSuffix})*`,
    `👤 Player: ${who}`,
    `${stars} Score: ${gameScore} | Overall Festival Score: ${festivalScore}`,
    '',
    playLine,
  ].join('\n');
}

export function formatScoreCard(payload: ShareScorePayload): string {
  if (payload.kind === 'overall' || typeof payload.level !== 'number' || payload.level <= 0) {
    return formatOverallScoreMessage(payload);
  }
  return formatLevelWinMessage(payload);
}

export function buildWhatsAppShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function openWhatsAppShare(payload: ShareScorePayload): string {
  const url = buildWhatsAppShareUrl(formatScoreCard(payload));
  if (typeof window !== 'undefined' && typeof window.open === 'function') {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
  return url;
}

export async function copyScoreCard(payload: ShareScorePayload): Promise<boolean> {
  const text = formatScoreCard(payload);
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for sandboxed iframes
  }

  try {
    if (typeof document === 'undefined') return false;
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
