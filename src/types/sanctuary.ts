export type FeelingId = 'grato' | 'ansioso' | 'desanimado' | 'saudade' | 'coragem';

export type MuralFilter = 'todos' | FeelingId | 'sem-acolhimento';

export type ModerationStatus = 'approved' | 'pending' | 'rejected';

export type EnvelopeCategoryId =
  | 'amor'
  | 'amizade'
  | 'familia'
  | 'dias-dificeis'
  | 'gratidao'
  | 'saudade'
  | 'lembrar'
  | 'fe-esperanca';

export type CardStyleId = 'luz-amanhecer' | 'papel-flores' | 'vitral-sereno';

export type ReportReason =
  | 'contato-pessoal'
  | 'link-spam'
  | 'desrespeito'
  | 'risco-crise'
  | 'outro';

export type AppSection = 'inicio' | 'mural' | 'carinho' | 'cantinho' | 'envelope';

export interface FeelingMeta {
  id: FeelingId;
  label: string;
  filterLabel: string;
  shortPrompt: string;
  accentHex: string;
  softBgHex: string;
  glowRgba: string;
  secondaryGlowRgba: string;
  borderHex: string;
  textHex: string;
}

export interface LetterItem {
  id: string;
  feeling: FeelingId;
  message: string;
  authorName: string;
  allowExternalShare: boolean;
  status: ModerationStatus;
  repliesOpen: boolean;
  comfortCount: number;
  authorUid: string;
  lastComfortId: string;
  createdAtMs: number;
  updatedAtMs: number;
  isExample?: boolean;
}

export interface ComfortItem {
  id: string;
  letterId: string;
  message: string;
  authorName: string;
  authorUid: string;
  status: ModerationStatus;
  thankedByAuthor: boolean;
  createdAtMs: number;
  updatedAtMs: number;
  isExample?: boolean;
}

export interface AffectionEnvelope {
  token: string;
  category: EnvelopeCategoryId;
  message: string;
  recipientName: string;
  senderName: string;
  styleId: CardStyleId;
  creatorUid: string;
  status: 'active' | 'removed';
  createdAtMs: number;
}

export interface JournalEntry {
  id: string;
  gratitude: string;
  weighing: string;
  tomorrowGesture: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface FavoriteCard {
  id: string;
  category: string;
  message: string;
  styleId: CardStyleId;
  recipientName: string;
  senderName: string;
  envelopeToken: string;
  createdAtMs: number;
}

export interface ModerationReport {
  id: string;
  targetType: 'letter' | 'comfort';
  targetId: string;
  parentLetterId: string;
  reason: ReportReason;
  details: string;
  status: 'open' | 'reviewed' | 'dismissed';
  reporterUid: string;
  createdAtMs: number;
}

export interface GuestLetterOwnership {
  letterId: string;
  token: string;
  feeling: FeelingId;
  message: string;
  authorName: string;
  createdAtMs: number;
}

export interface CardStyleMeta {
  id: CardStyleId;
  name: string;
  subtitle: string;
  imageUrl: string;
  isDark: boolean;
  bgFallback: string;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  panelScrim: string;
}

export interface CategoryTemplateGroup {
  id: EnvelopeCategoryId;
  label: string;
  templates: string[];
}
