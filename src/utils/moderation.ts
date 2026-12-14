import { LIMITS } from '../constants/sanctuaryData';

export interface ModerationCheckResult {
  allowed: boolean;
  reason?: 'link' | 'contact' | 'length' | 'empty';
  message?: string;
  crisisRisk: boolean;
}

const URL_PATTERNS: RegExp[] = [
  /https?:\/\/\S+/i,
  /\bwww\.\S+/i,
  /\b(?:wa\.me|t\.me|bit\.ly|tinyurl\.com|linktr\.ee|instagram\.com|facebook\.com|tiktok\.com|youtube\.com|youtu\.be)\b/i,
  /\b[a-z0-9-]{2,}\.(?:com|com\.br|net|org|br|io|co|me|app|site|xyz)\b/i,
];

const CONTACT_PATTERNS: RegExp[] = [
  // Email addresses
  /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/,
  // Brazilian phone / WhatsApp formats with DDD or country code
  /(?:\+?55\s*)?(?:\(?\d{2}\)?[\s.-]?)?(?:9[\s.-]?\d{4}|\d{4})[\s.-]?\d{4}\b/,
  // Explicit invitation to phone / WhatsApp / social handle
  /\b(?:meu\s+whats(?:app)?|me\s+chama\s+no\s+(?:zap|whats|insta|direct)|meu\s+n[uú]mero\s+[eé])\b/i,
  // Social handle like @usuario
  /(?:^|\s)@[a-zA-Z0-9._]{3,30}\b/,
];

const CRISIS_PATTERNS: RegExp[] = [
  /\b(?:me\s+matar|quero\s+morrer|tirar\s+a\s+pr[oó]pria\s+vida|acabar\s+com\s+a\s+minha\s+vida)\b/i,
  /\b(?:suic[ií]dio|suicidar|pensando\s+em\s+suic[ií]dio|vontade\s+de\s+sumir\s+para\s+sempre)\b/i,
  /\b(?:me\s+cortar|automutila[cç][aã]o|n[aã]o\s+aguento\s+mais\s+viver|desistir\s+de\s+viver)\b/i,
];

export function sanitizePlainText(input: string, maxLength: number): string {
  // Remove invisible control chars (except newlines/tabs) and trim outer whitespace
  const cleaned = input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return cleaned.slice(0, maxLength);
}

export function detectBlockedLink(text: string): boolean {
  return URL_PATTERNS.some((pattern) => pattern.test(text));
}

export function detectBlockedContact(text: string): boolean {
  return CONTACT_PATTERNS.some((pattern) => pattern.test(text));
}

export function detectCrisisRisk(text: string): boolean {
  return CRISIS_PATTERNS.some((pattern) => pattern.test(text));
}

export function validatePublicLetterText(rawText: string): ModerationCheckResult {
  const text = sanitizePlainText(rawText, LIMITS.LETTER_MESSAGE_MAX + 50);
  const crisisRisk = detectCrisisRisk(text);

  if (text.length > LIMITS.LETTER_MESSAGE_MAX) {
    return {
      allowed: false,
      reason: 'length',
      message: `Sua carta pode ter no máximo ${LIMITS.LETTER_MESSAGE_MAX} caracteres.`,
      crisisRisk,
    };
  }

  if (text.length > 0 && detectBlockedLink(text)) {
    return {
      allowed: false,
      reason: 'link',
      message:
        'Para proteger a comunidade, não é permitido publicar links ou endereços da web no mural.',
      crisisRisk,
    };
  }

  if (text.length > 0 && detectBlockedContact(text)) {
    return {
      allowed: false,
      reason: 'contact',
      message:
        'Para sua segurança, evite incluir telefone, WhatsApp, e-mail ou perfis pessoais no mural.',
      crisisRisk,
    };
  }

  return { allowed: true, crisisRisk };
}

export function validateComfortText(rawText: string): ModerationCheckResult {
  const text = sanitizePlainText(rawText, LIMITS.COMFORT_MESSAGE_MAX + 50);
  const crisisRisk = detectCrisisRisk(text);

  if (text.length === 0) {
    return {
      allowed: false,
      reason: 'empty',
      message: 'Escreva uma breve palavra de conforto antes de enviar.',
      crisisRisk,
    };
  }

  if (text.length > LIMITS.COMFORT_MESSAGE_MAX) {
    return {
      allowed: false,
      reason: 'length',
      message: `A mensagem de conforto pode ter no máximo ${LIMITS.COMFORT_MESSAGE_MAX} caracteres.`,
      crisisRisk,
    };
  }

  if (detectBlockedLink(text)) {
    return {
      allowed: false,
      reason: 'link',
      message: 'Links externos não são permitidos nas mensagens de conforto.',
      crisisRisk,
    };
  }

  if (detectBlockedContact(text)) {
    return {
      allowed: false,
      reason: 'contact',
      message: 'Não compartilhe telefone, WhatsApp, e-mail ou redes sociais nas respostas.',
      crisisRisk,
    };
  }

  return { allowed: true, crisisRisk };
}

export function checkRateLimit(
  lastActionMs: number | null,
  minIntervalMs: number,
  nowMs: number = Date.now(),
): { allowed: boolean; waitSeconds: number } {
  if (lastActionMs === null) {
    return { allowed: true, waitSeconds: 0 };
  }
  const elapsed = nowMs - lastActionMs;
  if (elapsed >= minIntervalMs) {
    return { allowed: true, waitSeconds: 0 };
  }
  return {
    allowed: false,
    waitSeconds: Math.max(1, Math.ceil((minIntervalMs - elapsed) / 1000)),
  };
}

export function isDuplicateSubmission(
  fingerprint: string,
  recentFingerprints: Map<string, number>,
  windowMs: number = 60_000,
  nowMs: number = Date.now(),
): boolean {
  const prev = recentFingerprints.get(fingerprint);
  if (prev !== undefined && nowMs - prev < windowMs) {
    return true;
  }
  return false;
}
