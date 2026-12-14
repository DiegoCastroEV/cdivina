import type { FeelingId, LetterItem, MuralFilter } from '../types/sanctuary';

export interface RecentFeelingSummary {
  windowLabel: string;
  totalLetters: number;
  counts: Record<FeelingId, number>;
}

/**
 * Selects a heart letter to comfort, prioritizing approved open letters
 * that have not received any comfort message yet. Does not mutate or remove
 * the letter from the mural.
 */
export function pickHeartToComfort(
  letters: LetterItem[],
  recentlyShownIds: string[] = [],
): LetterItem | null {
  const candidates = letters.filter(
    (letter) => letter.status === 'approved' && letter.repliesOpen,
  );
  if (candidates.length === 0) return null;

  const excluded = new Set(recentlyShownIds);
  const freshCandidates = candidates.filter((l) => !excluded.has(l.id));
  const pool = freshCandidates.length > 0 ? freshCandidates : candidates;

  // Prefer real community letters over example letters if any exist,
  // and always prioritize unanswered (comfortCount === 0) letters first.
  const sorted = [...pool].sort((a, b) => {
    const aUnanswered = a.comfortCount === 0 ? 0 : 1;
    const bUnanswered = b.comfortCount === 0 ? 0 : 1;
    if (aUnanswered !== bUnanswered) return aUnanswered - bUnanswered;

    const aReal = a.isExample ? 1 : 0;
    const bReal = b.isExample ? 1 : 0;
    if (aReal !== bReal) return aReal - bReal;

    if (a.comfortCount !== b.comfortCount) return a.comfortCount - b.comfortCount;
    return b.createdAtMs - a.createdAtMs;
  });

  return sorted[0] ?? null;
}

export function filterMuralLetters(letters: LetterItem[], filter: MuralFilter): LetterItem[] {
  if (filter === 'todos') return letters;
  if (filter === 'sem-acolhimento') {
    return letters.filter((l) => l.comfortCount === 0 && l.repliesOpen);
  }
  return letters.filter((l) => l.feeling === filter);
}

/**
 * Computes real aggregated feelings for an explicit time window (default: 24h).
 * Strictly excludes demonstration/example letters so activity is never fabricated.
 */
export function computeRecentFeelingsSummary(
  letters: LetterItem[],
  nowMs: number = Date.now(),
  windowHours: number = 24,
): RecentFeelingSummary | null {
  const cutoff = nowMs - windowHours * 60 * 60 * 1000;
  const realRecent = letters.filter(
    (l) => !l.isExample && l.status === 'approved' && l.createdAtMs >= cutoff,
  );

  if (realRecent.length === 0) return null;

  const counts: Record<FeelingId, number> = {
    grato: 0,
    ansioso: 0,
    desanimado: 0,
    saudade: 0,
    coragem: 0,
  };

  for (const letter of realRecent) {
    counts[letter.feeling] += 1;
  }

  return {
    windowLabel: `Nas últimas ${windowHours} horas`,
    totalLetters: realRecent.length,
    counts,
  };
}

/**
 * Generates an unpredictable URL-safe token matching Firestore ^[a-zA-Z0-9_\-]+$.
 */
export function generateSecureToken(length: number = 28): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export function buildEnvelopeUrl(token: string, origin: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return `${cleanOrigin}/carinho/${encodeURIComponent(token)}`;
}

/**
 * Prepares a valid WhatsApp share URL with proper URI encoding.
 * The user selects the contact and confirms sending inside WhatsApp.
 * Never attempts to fake image attachments through wa.me.
 */
export function buildWhatsAppShareUrl(
  message: string,
  envelopeUrl: string,
  recipientName?: string,
): string {
  const greeting = recipientName?.trim()
    ? `${recipientName.trim()}, deixei um carinho para você no Conversa Divina:`
    : 'Deixei um carinho para você no Conversa Divina:';
  const excerpt = message.trim();
  const payload = `${greeting}\n\n"${excerpt}"\n\nAbrir meu carinho:\n${envelopeUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(payload)}`;
}

export function formatRelativeTimePtBr(timestampMs: number, nowMs: number = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 60) return 'Agora há pouco';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return diffMin === 1 ? 'Há 1 min' : `Há ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return diffHours === 1 ? 'Há 1 hora' : `Há ${diffHours} horas`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Ontem';
  if (diffDays < 7) return `Há ${diffDays} dias`;
  return new Date(timestampMs).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
  });
}

export function parseEnvelopeTokenFromLocation(pathname: string, hash: string): string | null {
  const pathMatch = pathname.match(/^\/carinho\/([a-zA-Z0-9_-]{18,128})\/?$/);
  if (pathMatch) return pathMatch[1];
  const hashMatch = hash.match(/^#\/carinho\/([a-zA-Z0-9_-]{18,128})\/?$/);
  if (hashMatch) return hashMatch[1];
  return null;
}
