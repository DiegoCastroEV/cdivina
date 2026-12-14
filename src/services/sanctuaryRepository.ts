import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { DEFAULT_ANON_AUTHOR, LIMITS } from '../constants/sanctuaryData';
import type {
  AffectionEnvelope,
  CardStyleId,
  ComfortItem,
  EnvelopeCategoryId,
  FavoriteCard,
  FeelingId,
  GuestLetterOwnership,
  JournalEntry,
  LetterItem,
  ModerationReport,
  ModerationStatus,
  ReportReason,
} from '../types/sanctuary';
import { sanitizePlainText } from '../utils/moderation';
import { generateSecureToken } from '../utils/sanctuaryLogic';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

const GUEST_LETTERS_STORAGE_KEY = 'conversa_divina_guest_letters_v1';
const LOCAL_JOURNAL_STORAGE_KEY = 'conversa_divina_local_journal_v1';
const LOCAL_FAVORITES_STORAGE_KEY = 'conversa_divina_local_favorites_v1';

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'number') return ts;
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

// --- Guest Ownership Key Store (Browser Session Persistence) ---
export function getGuestOwnedLetters(): GuestLetterOwnership[] {
  try {
    const raw = localStorage.getItem(GUEST_LETTERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getGuestTokenForLetter(letterId: string): string | null {
  const owned = getGuestOwnedLetters().find((item) => item.letterId === letterId);
  return owned?.token ?? null;
}

function saveGuestOwnedLetter(entry: GuestLetterOwnership): void {
  try {
    const current = getGuestOwnedLetters().filter((i) => i.letterId !== entry.letterId);
    current.unshift(entry);
    localStorage.setItem(GUEST_LETTERS_STORAGE_KEY, JSON.stringify(current.slice(0, 50)));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function removeGuestOwnedLetter(letterId: string): void {
  try {
    const current = getGuestOwnedLetters().filter((i) => i.letterId !== letterId);
    localStorage.setItem(GUEST_LETTERS_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore
  }
}

export function isCurrentBrowserOwnerOfLetter(letter: LetterItem, currentUid: string | null): boolean {
  if (letter.isExample) return false;
  if (currentUid && letter.authorUid && letter.authorUid === currentUid) {
    return true;
  }
  if (!letter.authorUid && getGuestTokenForLetter(letter.id)) {
    return true;
  }
  return false;
}

// --- Live Public Mural Subscription ---
export function subscribeApprovedLetters(
  onData: (letters: LetterItem[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'letters';
  const q = query(
    collection(db, path),
    where('status', '==', 'approved'),
    orderBy('createdAt', 'desc'),
    limit(60),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: LetterItem[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          feeling: d.feeling as FeelingId,
          message: String(d.message ?? ''),
          authorName: String(d.authorName ?? DEFAULT_ANON_AUTHOR),
          allowExternalShare: Boolean(d.allowExternalShare),
          status: d.status as ModerationStatus,
          repliesOpen: Boolean(d.repliesOpen),
          comfortCount: Number(d.comfortCount ?? 0),
          authorUid: String(d.authorUid ?? ''),
          lastComfortId: String(d.lastComfortId ?? ''),
          createdAtMs: toMillis(d.createdAt),
          updatedAtMs: toMillis(d.updatedAt),
          isExample: false,
        };
      });
      onData(items);
    },
    (error) => {
      if (onError) {
        onError(error instanceof Error ? error : new Error(String(error)));
      }
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Already logged structured error info
      }
    },
  );
}

// --- Publish Letter (Supports both Signed-in and Guest with Atomic Ownership Key) ---
export interface PublishLetterPayload {
  feeling: FeelingId;
  message: string;
  authorName: string;
  allowExternalShare: boolean;
  crisisRisk: boolean;
}

export async function publishLetter(payload: PublishLetterPayload): Promise<LetterItem> {
  const user = auth.currentUser;
  const isVerified = Boolean(user && user.emailVerified);
  const letterId = `carta_${generateSecureToken(18)}`;
  const cleanMessage = sanitizePlainText(payload.message, LIMITS.LETTER_MESSAGE_MAX);
  const cleanAuthor =
    sanitizePlainText(payload.authorName, LIMITS.AUTHOR_NAME_MAX) || DEFAULT_ANON_AUTHOR;
  const status: ModerationStatus = payload.crisisRisk ? 'pending' : 'approved';

  const letterData = {
    feeling: payload.feeling,
    message: cleanMessage,
    authorName: cleanAuthor,
    allowExternalShare: Boolean(payload.allowExternalShare),
    status,
    repliesOpen: !payload.crisisRisk,
    comfortCount: 0,
    authorUid: isVerified && user ? user.uid : '',
    lastComfortId: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const letterRef = doc(db, 'letters', letterId);

  try {
    const batch = writeBatch(db);
    batch.set(letterRef, letterData);

    let guestToken: string | null = null;
    if (!isVerified) {
      guestToken = generateSecureToken(32);
      const keyRef = doc(db, 'letterKeys', letterId);
      batch.set(keyRef, {
        letterId,
        token: guestToken,
        createdAt: serverTimestamp(),
      });
    }

    if (payload.crisisRisk) {
      const reportId = `crise_${generateSecureToken(14)}`;
      batch.set(doc(db, 'reports', reportId), {
        targetType: 'letter',
        targetId: letterId,
        parentLetterId: letterId,
        reason: 'risco-crise',
        details: 'Retida automaticamente pelo fluxo de proteção para revisão humana.',
        status: 'open',
        reporterUid: isVerified && user ? user.uid : '',
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();

    const nowMs = Date.now();
    if (guestToken) {
      saveGuestOwnedLetter({
        letterId,
        token: guestToken,
        feeling: payload.feeling,
        message: cleanMessage,
        authorName: cleanAuthor,
        createdAtMs: nowMs,
      });
    }

    return {
      id: letterId,
      feeling: payload.feeling,
      message: cleanMessage,
      authorName: cleanAuthor,
      allowExternalShare: Boolean(payload.allowExternalShare),
      status,
      repliesOpen: !payload.crisisRisk,
      comfortCount: 0,
      authorUid: isVerified && user ? user.uid : '',
      lastComfortId: '',
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
      isExample: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `letters/${letterId}`);
  }
}

// --- Delete Own Letter (Signed-in Owner OR Guest Atomic Proof) ---
export async function deleteOwnLetter(letter: LetterItem): Promise<void> {
  const user = auth.currentUser;
  const path = `letters/${letter.id}`;
  const letterRef = doc(db, 'letters', letter.id);

  try {
    if (user && user.emailVerified && letter.authorUid === user.uid) {
      await deleteDoc(letterRef);
      return;
    }

    const guestToken = getGuestTokenForLetter(letter.id);
    if (!guestToken) {
      throw new Error('Sessão de gerenciamento desta carta não encontrada neste navegador.');
    }

    const batch = writeBatch(db);
    batch.set(doc(db, 'letterProofs', guestToken), {
      letterId: letter.id,
      action: 'delete',
      createdAt: serverTimestamp(),
    });
    batch.delete(letterRef);
    await batch.commit();
    removeGuestOwnedLetter(letter.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Close / Reopen Replies on Own Letter ---
export async function setLetterRepliesOpen(letter: LetterItem, repliesOpen: boolean): Promise<void> {
  const user = auth.currentUser;
  const path = `letters/${letter.id}`;
  const letterRef = doc(db, 'letters', letter.id);

  try {
    if (user && user.emailVerified && letter.authorUid === user.uid) {
      await updateDoc(letterRef, {
        repliesOpen,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const guestToken = getGuestTokenForLetter(letter.id);
    if (!guestToken) {
      throw new Error('Permissão de gerenciamento não disponível neste navegador.');
    }

    const batch = writeBatch(db);
    batch.set(doc(db, 'letterProofs', guestToken), {
      letterId: letter.id,
      action: repliesOpen ? 'reopen_replies' : 'close_replies',
      createdAt: serverTimestamp(),
    });
    batch.update(letterRef, {
      repliesOpen,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Fetch Own Letters (Signed-in + Guest Browser Tokens) ---
export async function fetchUserOwnedLetters(uid: string | null): Promise<LetterItem[]> {
  const results: LetterItem[] = [];
  const seen = new Set<string>();

  if (uid && auth.currentUser?.emailVerified) {
    const path = 'letters';
    try {
      const q = query(
        collection(db, path),
        where('authorUid', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(40),
      );
      const snap = await getDocs(q);
      snap.forEach((d) => {
        const data = d.data();
        seen.add(d.id);
        results.push({
          id: d.id,
          feeling: data.feeling as FeelingId,
          message: String(data.message ?? ''),
          authorName: String(data.authorName ?? DEFAULT_ANON_AUTHOR),
          allowExternalShare: Boolean(data.allowExternalShare),
          status: data.status as ModerationStatus,
          repliesOpen: Boolean(data.repliesOpen),
          comfortCount: Number(data.comfortCount ?? 0),
          authorUid: String(data.authorUid ?? ''),
          lastComfortId: String(data.lastComfortId ?? ''),
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        });
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  // Also hydrate guest-authored letters stored in this browser
  const guestEntries = getGuestOwnedLetters();
  for (const guest of guestEntries) {
    if (seen.has(guest.letterId)) continue;
    try {
      const snap = await getDoc(doc(db, 'letters', guest.letterId));
      if (snap.exists()) {
        const data = snap.data();
        results.push({
          id: snap.id,
          feeling: data.feeling as FeelingId,
          message: String(data.message ?? ''),
          authorName: String(data.authorName ?? DEFAULT_ANON_AUTHOR),
          allowExternalShare: Boolean(data.allowExternalShare),
          status: data.status as ModerationStatus,
          repliesOpen: Boolean(data.repliesOpen),
          comfortCount: Number(data.comfortCount ?? 0),
          authorUid: String(data.authorUid ?? ''),
          lastComfortId: String(data.lastComfortId ?? ''),
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        });
      } else {
        removeGuestOwnedLetter(guest.letterId);
      }
    } catch {
      // Pending guest letter cannot be read back publicly, still keep local summary with delete capability
      results.push({
        id: guest.letterId,
        feeling: guest.feeling,
        message: guest.message,
        authorName: guest.authorName,
        allowExternalShare: false,
        status: 'pending',
        repliesOpen: false,
        comfortCount: 0,
        authorUid: '',
        lastComfortId: '',
        createdAtMs: guest.createdAtMs,
        updatedAtMs: guest.createdAtMs,
      });
    }
  }

  return results.sort((a, b) => b.createdAtMs - a.createdAtMs);
}

// --- Comfort Messages Subcollection ---
export function subscribeComfortsForLetter(
  letterId: string,
  onData: (comforts: ComfortItem[]) => void,
): Unsubscribe {
  const path = `letters/${letterId}/comforts`;
  const q = query(
    collection(db, path),
    where('status', '==', 'approved'),
    orderBy('createdAt', 'asc'),
    limit(50),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: ComfortItem[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          letterId,
          message: String(d.message ?? ''),
          authorName: String(d.authorName ?? DEFAULT_ANON_AUTHOR),
          authorUid: String(d.authorUid ?? ''),
          status: d.status as ModerationStatus,
          thankedByAuthor: Boolean(d.thankedByAuthor),
          createdAtMs: toMillis(d.createdAt),
          updatedAtMs: toMillis(d.updatedAt),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged structured error
      }
    },
  );
}

export async function sendComfortMessage(
  letter: LetterItem,
  message: string,
  authorName: string,
  crisisRisk: boolean,
): Promise<ComfortItem> {
  const user = auth.currentUser;
  const isVerified = Boolean(user && user.emailVerified);
  const comfortId = `acolh_${generateSecureToken(16)}`;
  const cleanMessage = sanitizePlainText(message, LIMITS.COMFORT_MESSAGE_MAX);
  const cleanAuthor =
    sanitizePlainText(authorName, LIMITS.AUTHOR_NAME_MAX) || DEFAULT_ANON_AUTHOR;
  const status: ModerationStatus = crisisRisk ? 'pending' : 'approved';

  const path = `letters/${letter.id}/comforts/${comfortId}`;
  const comfortRef = doc(db, 'letters', letter.id, 'comforts', comfortId);
  const letterRef = doc(db, 'letters', letter.id);

  try {
    const batch = writeBatch(db);
    batch.set(comfortRef, {
      letterId: letter.id,
      message: cleanMessage,
      authorName: cleanAuthor,
      authorUid: isVerified && user ? user.uid : '',
      status,
      thankedByAuthor: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (status === 'approved') {
      batch.update(letterRef, {
        comfortCount: letter.comfortCount + 1,
        lastComfortId: comfortId,
        updatedAt: serverTimestamp(),
      });
    } else {
      const reportId = `crise_${generateSecureToken(14)}`;
      batch.set(doc(db, 'reports', reportId), {
        targetType: 'comfort',
        targetId: comfortId,
        parentLetterId: letter.id,
        reason: 'risco-crise',
        details: 'Resposta retida pelo fluxo de proteção para revisão humana.',
        status: 'open',
        reporterUid: isVerified && user ? user.uid : '',
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
    const nowMs = Date.now();
    return {
      id: comfortId,
      letterId: letter.id,
      message: cleanMessage,
      authorName: cleanAuthor,
      authorUid: isVerified && user ? user.uid : '',
      status,
      thankedByAuthor: false,
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function thankComfortMessage(
  letter: LetterItem,
  comfortId: string,
): Promise<void> {
  const user = auth.currentUser;
  const path = `letters/${letter.id}/comforts/${comfortId}`;
  const comfortRef = doc(db, 'letters', letter.id, 'comforts', comfortId);

  try {
    if (user && user.emailVerified && letter.authorUid === user.uid) {
      await updateDoc(comfortRef, {
        thankedByAuthor: true,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const guestToken = getGuestTokenForLetter(letter.id);
    if (!guestToken) {
      throw new Error('Apenas o autor da carta pode agradecer o acolhimento.');
    }

    const batch = writeBatch(db);
    batch.set(doc(db, 'letterProofs', guestToken), {
      letterId: letter.id,
      action: 'thank_comfort',
      createdAt: serverTimestamp(),
    });
    batch.update(comfortRef, {
      thankedByAuthor: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Affection Envelopes (Unlisted Non-Predictable Tokens) ---
export async function createAffectionEnvelope(input: {
  category: EnvelopeCategoryId;
  message: string;
  recipientName: string;
  senderName: string;
  styleId: CardStyleId;
}): Promise<AffectionEnvelope> {
  const user = auth.currentUser;
  const isVerified = Boolean(user && user.emailVerified);
  const token = generateSecureToken(28);
  const path = `envelopes/${token}`;

  const cleanMessage = sanitizePlainText(input.message, LIMITS.ENVELOPE_MESSAGE_MAX);
  const cleanRecipient = sanitizePlainText(input.recipientName, LIMITS.RECIPIENT_NAME_MAX);
  const cleanSender = sanitizePlainText(input.senderName, LIMITS.SENDER_NAME_MAX);

  try {
    await setDoc(doc(db, 'envelopes', token), {
      category: input.category,
      message: cleanMessage,
      recipientName: cleanRecipient,
      senderName: cleanSender,
      styleId: input.styleId,
      creatorUid: isVerified && user ? user.uid : '',
      status: 'active',
      createdAt: serverTimestamp(),
    });

    return {
      token,
      category: input.category,
      message: cleanMessage,
      recipientName: cleanRecipient,
      senderName: cleanSender,
      styleId: input.styleId,
      creatorUid: isVerified && user ? user.uid : '',
      status: 'active',
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getEnvelopeByToken(token: string): Promise<AffectionEnvelope | null> {
  const path = `envelopes/${token}`;
  try {
    const snap = await getDoc(doc(db, 'envelopes', token));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      token: snap.id,
      category: d.category as EnvelopeCategoryId,
      message: String(d.message ?? ''),
      recipientName: String(d.recipientName ?? ''),
      senderName: String(d.senderName ?? ''),
      styleId: d.styleId as CardStyleId,
      creatorUid: String(d.creatorUid ?? ''),
      status: d.status as 'active' | 'removed',
      createdAtMs: toMillis(d.createdAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// --- Moderation Reports ---
export async function submitModerationReport(input: {
  targetType: 'letter' | 'comfort';
  targetId: string;
  parentLetterId: string;
  reason: ReportReason;
  details: string;
}): Promise<void> {
  const user = auth.currentUser;
  const isVerified = Boolean(user && user.emailVerified);
  const reportId = `den_${generateSecureToken(16)}`;
  const path = `reports/${reportId}`;

  try {
    await setDoc(doc(db, 'reports', reportId), {
      targetType: input.targetType,
      targetId: input.targetId,
      parentLetterId: input.parentLetterId,
      reason: input.reason,
      details: sanitizePlainText(input.details, LIMITS.REPORT_DETAILS_MAX),
      status: 'open',
      reporterUid: isVerified && user ? user.uid : '',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Private Corner: Journal & Favorites (Firestore for Signed-In, Local Storage for Guest) ---
export async function loadJournalEntries(uid: string | null): Promise<JournalEntry[]> {
  if (uid && auth.currentUser?.emailVerified) {
    const path = `users/${uid}/journal`;
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(40));
      const snap = await getDocs(q);
      return snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          gratitude: String(d.gratitude ?? ''),
          weighing: String(d.weighing ?? ''),
          tomorrowGesture: String(d.tomorrowGesture ?? ''),
          createdAtMs: toMillis(d.createdAt),
          updatedAtMs: toMillis(d.updatedAt),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  try {
    const raw = localStorage.getItem(LOCAL_JOURNAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveJournalEntry(
  uid: string | null,
  input: { gratitude: string; weighing: string; tomorrowGesture: string },
): Promise<JournalEntry> {
  const entryId = `diario_${generateSecureToken(16)}`;
  const clean = {
    gratitude: sanitizePlainText(input.gratitude, LIMITS.JOURNAL_FIELD_MAX),
    weighing: sanitizePlainText(input.weighing, LIMITS.JOURNAL_FIELD_MAX),
    tomorrowGesture: sanitizePlainText(input.tomorrowGesture, LIMITS.JOURNAL_FIELD_MAX),
  };
  const nowMs = Date.now();

  if (uid && auth.currentUser?.emailVerified) {
    const path = `users/${uid}/journal/${entryId}`;
    try {
      await setDoc(doc(db, 'users', uid, 'journal', entryId), {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { id: entryId, ...clean, createdAtMs: nowMs, updatedAtMs: nowMs };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const entry: JournalEntry = { id: entryId, ...clean, createdAtMs: nowMs, updatedAtMs: nowMs };
  const existing = await loadJournalEntries(null);
  const next = [entry, ...existing].slice(0, 60);
  localStorage.setItem(LOCAL_JOURNAL_STORAGE_KEY, JSON.stringify(next));
  return entry;
}

export async function deleteJournalEntry(uid: string | null, entryId: string): Promise<void> {
  if (uid && auth.currentUser?.emailVerified) {
    const path = `users/${uid}/journal/${entryId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'journal', entryId));
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  const existing = await loadJournalEntries(null);
  const next = existing.filter((e) => e.id !== entryId);
  localStorage.setItem(LOCAL_JOURNAL_STORAGE_KEY, JSON.stringify(next));
}

export async function loadFavoriteCards(uid: string | null): Promise<FavoriteCard[]> {
  if (uid && auth.currentUser?.emailVerified) {
    const path = `users/${uid}/favorites`;
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(40));
      const snap = await getDocs(q);
      return snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          category: String(d.category ?? ''),
          message: String(d.message ?? ''),
          styleId: d.styleId as CardStyleId,
          recipientName: String(d.recipientName ?? ''),
          senderName: String(d.senderName ?? ''),
          envelopeToken: String(d.envelopeToken ?? ''),
          createdAtMs: toMillis(d.createdAt),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  try {
    const raw = localStorage.getItem(LOCAL_FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveFavoriteCard(
  uid: string | null,
  input: Omit<FavoriteCard, 'id' | 'createdAtMs'>,
): Promise<FavoriteCard> {
  const favId = `fav_${generateSecureToken(16)}`;
  const clean = {
    category: sanitizePlainText(input.category, 40),
    message: sanitizePlainText(input.message, LIMITS.ENVELOPE_MESSAGE_MAX),
    styleId: input.styleId,
    recipientName: sanitizePlainText(input.recipientName, LIMITS.RECIPIENT_NAME_MAX),
    senderName: sanitizePlainText(input.senderName, LIMITS.SENDER_NAME_MAX),
    envelopeToken: sanitizePlainText(input.envelopeToken, 128),
  };
  const nowMs = Date.now();

  if (uid && auth.currentUser?.emailVerified) {
    const path = `users/${uid}/favorites/${favId}`;
    try {
      await setDoc(doc(db, 'users', uid, 'favorites', favId), {
        ...clean,
        createdAt: serverTimestamp(),
      });
      return { id: favId, ...clean, createdAtMs: nowMs };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const card: FavoriteCard = { id: favId, ...clean, createdAtMs: nowMs };
  const existing = await loadFavoriteCards(null);
  const next = [card, ...existing].slice(0, 40);
  localStorage.setItem(LOCAL_FAVORITES_STORAGE_KEY, JSON.stringify(next));
  return card;
}

export async function deleteFavoriteCard(uid: string | null, favId: string): Promise<void> {
  if (uid && auth.currentUser?.emailVerified) {
    const path = `users/${uid}/favorites/${favId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'favorites', favId));
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  const existing = await loadFavoriteCards(null);
  const next = existing.filter((f) => f.id !== favId);
  localStorage.setItem(LOCAL_FAVORITES_STORAGE_KEY, JSON.stringify(next));
}

// --- Admin Moderation Operations (Strictly Enforced by Firestore Rules) ---
export async function fetchPendingLettersForAdmin(): Promise<LetterItem[]> {
  const path = 'letters';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'pending'),
      orderBy('createdAt', 'desc'),
      limit(40),
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        feeling: d.feeling as FeelingId,
        message: String(d.message ?? ''),
        authorName: String(d.authorName ?? DEFAULT_ANON_AUTHOR),
        allowExternalShare: Boolean(d.allowExternalShare),
        status: d.status as ModerationStatus,
        repliesOpen: Boolean(d.repliesOpen),
        comfortCount: Number(d.comfortCount ?? 0),
        authorUid: String(d.authorUid ?? ''),
        lastComfortId: String(d.lastComfortId ?? ''),
        createdAtMs: toMillis(d.createdAt),
        updatedAtMs: toMillis(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchOpenReportsForAdmin(): Promise<ModerationReport[]> {
  const path = 'reports';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'open'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        targetType: d.targetType as 'letter' | 'comfort',
        targetId: String(d.targetId ?? ''),
        parentLetterId: String(d.parentLetterId ?? ''),
        reason: d.reason as ReportReason,
        details: String(d.details ?? ''),
        status: d.status as 'open' | 'reviewed' | 'dismissed',
        reporterUid: String(d.reporterUid ?? ''),
        createdAtMs: toMillis(d.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminModerateLetter(
  letterId: string,
  status: ModerationStatus,
  repliesOpen: boolean,
): Promise<void> {
  const path = `letters/${letterId}`;
  try {
    await updateDoc(doc(db, 'letters', letterId), {
      status,
      repliesOpen,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateReportStatus(
  reportId: string,
  status: 'reviewed' | 'dismissed',
): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'reports', reportId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
