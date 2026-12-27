/**
 * Shareable Score Card formatter & iframe-safe clipboard helper.
 */

export interface ShareScorePayload {
  playerName: string;
  gameTitle: string;
  level?: number;
  stars?: number;
  totalStars?: number;
  festivalScore: number;
  allClear?: boolean;
}

export function renderStarsText(stars: number): string {
  const clamped = Math.max(0, Math.min(3, Math.floor(stars)));
  return '★'.repeat(clamped) + '☆'.repeat(3 - clamped);
}

export function formatScoreCard(payload: ShareScorePayload): string {
  const who = payload.playerName.trim() || 'Guest';
  const score = Math.max(0, Math.floor(payload.festivalScore)).toLocaleString();
  if (payload.allClear) {
    const starPart =
      typeof payload.totalStars === 'number' ? ` (${payload.totalStars}★)` : '';
    return `🪔 ${who} · ${payload.gameTitle} ALL 10 CLEARED${starPart} · Festival Score: ${score} · KrishnArcade!`;
  }
  if (typeof payload.level === 'number' && payload.level > 0) {
    const starPart =
      typeof payload.stars === 'number' ? ` ${renderStarsText(payload.stars)}` : '';
    return `🪔 ${who} · ${payload.gameTitle} Lv ${payload.level}${starPart} · Festival Score: ${score} · KrishnArcade!`;
  }
  const starPart =
    typeof payload.totalStars === 'number' ? ` · ${payload.totalStars}★ Total` : '';
  return `🪔 ${who} · ${payload.gameTitle}${starPart} · Festival Score: ${score} · KrishnArcade!`;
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
