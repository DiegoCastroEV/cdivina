/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { onAuthStateChanged, type User } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EXAMPLE_LETTERS } from './constants/sanctuaryData';
import type {
  AffectionEnvelope,
  AppSection,
  CardStyleId,
  FeelingId,
  LetterItem,
  MuralFilter,
} from './types/sanctuary';
import { ambientAudio } from './utils/ambientSound';
import {
  parseEnvelopeTokenFromLocation,
  pickHeartToComfort,
} from './utils/sanctuaryLogic';
import {
  auth,
  checkIsAdmin,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
} from './services/firebase';
import { subscribeApprovedLetters } from './services/sanctuaryRepository';
import { AdminModerationModal } from './components/AdminModerationModal';
import { AffectionCardStudio } from './components/AffectionCardStudio';
import { CrisisSupportNotice } from './components/CrisisSupportNotice';
import { DigitalEnvelopeView } from './components/DigitalEnvelopeView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeSanctuary } from './components/HomeSanctuary';
import { LetterDetailModal } from './components/LetterDetailModal';
import { MuralView } from './components/MuralView';
import { NavigationBar } from './components/NavigationBar';
import { PrivateCornerView } from './components/PrivateCornerView';
import { PublishLetterModal } from './components/PublishLetterModal';

export default function App() {
  // Routing state (supports direct /carinho/:token and #/carinho/:token links)
  const initialToken = parseEnvelopeTokenFromLocation(
    window.location.pathname,
    window.location.hash,
  );
  const [section, setSection] = useState<AppSection>(initialToken ? 'envelope' : 'inicio');
  const [envelopeToken, setEnvelopeToken] = useState<string | null>(initialToken);
  const [preloadedEnvelope, setPreloadedEnvelope] = useState<AffectionEnvelope | null>(null);

  // Auth & RBAC state
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Sanctuary feeling & quick draft state
  const [selectedFeeling, setSelectedFeeling] = useState<FeelingId>('grato');
  const [quickDraft, setQuickDraft] = useState('');

  // Mural real-time letters with non-shifting pending banner queue
  const [displayedLetters, setDisplayedLetters] = useState<LetterItem[]>([]);
  const [incomingLettersQueue, setIncomingLettersQueue] = useState<LetterItem[] | null>(null);
  const [loadingLetters, setLoadingLetters] = useState(true);
  const [muralError, setMuralError] = useState<string | null>(null);
  const [muralFilter, setMuralFilter] = useState<MuralFilter>('todos');
  const initialSnapshotDoneRef = useRef(false);
  const recentlyPickedIdsRef = useRef<string[]>([]);

  // Modals & Studio state
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishInitFeeling, setPublishInitFeeling] = useState<FeelingId>('grato');
  const [publishInitMessage, setPublishInitMessage] = useState('');
  const [openedLetter, setOpenedLetter] = useState<LetterItem | null>(null);
  const [crisisModalOpen, setCrisisModalOpen] = useState(false);
  const [crisisFromSubmission, setCrisisFromSubmission] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [studioStyleId, setStudioStyleId] = useState<CardStyleId>('luz-amanhecer');
  const [studioRecipient, setStudioRecipient] = useState('');
  const [cornerRefreshSignal, setCornerRefreshSignal] = useState(0);

  // Accessibility: prefers-reduced-motion + explicit in-app toggle
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('conversa_divina_reduced_motion');
      if (saved !== null) return saved === 'true';
    } catch {
      // ignore
    }
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  // Opt-in ambient sound (strictly OFF by default)
  const [ambientSoundOn, setAmbientSoundOn] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-reduced-motion',
      reducedMotion ? 'true' : 'false',
    );
    try {
      localStorage.setItem('conversa_divina_reduced_motion', String(reducedMotion));
    } catch {
      // ignore
    }
  }, [reducedMotion]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      ambientAudio.stop();
    };
  }, []);

  // Validate Firestore connection on startup + subscribe Auth state
  useEffect(() => {
    testFirestoreConnection();

    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const adminStatus = await checkIsAdmin(nextUser);
        setIsAdmin(adminStatus);
      } else {
        setIsAdmin(false);
      }
    });
    return unsubAuth;
  }, []);

  const sectionRef = useRef<AppSection>(section);
  sectionRef.current = section;

  // Live subscription to approved public letters (mounted once; reads sectionRef to avoid flicker)
  useEffect(() => {
    setLoadingLetters(true);
    const unsub = subscribeApprovedLetters(
      (fresh) => {
        setMuralError(null);
        setLoadingLetters(false);

        if (!initialSnapshotDoneRef.current) {
          initialSnapshotDoneRef.current = true;
          setDisplayedLetters(fresh);
          return;
        }

        // If user is currently browsing the mural and fresh letters arrived at top,
        // announce with "Há novas cartas" without shifting scroll position.
        setDisplayedLetters((current) => {
          const currentIds = new Set(current.map((l) => l.id));
          const trulyNew = fresh.filter((l) => !currentIds.has(l.id));
          if (sectionRef.current === 'mural' && trulyNew.length > 0 && window.scrollY > 180) {
            setIncomingLettersQueue(fresh);
            // Still update existing letters' comfort counts/reply flags silently in place
            const freshById = new Map(fresh.map((l) => [l.id, l]));
            return current
              .filter((l) => freshById.has(l.id))
              .map((l) => freshById.get(l.id) ?? l);
          }
          setIncomingLettersQueue(null);
          return fresh;
        });
      },
      (err) => {
        setLoadingLetters(false);
        setMuralError(err.message);
      },
    );

    return unsub;
  }, []);

  // Keep browser back/forward history in sync for envelope routes
  useEffect(() => {
    const onPopState = () => {
      const token = parseEnvelopeTokenFromLocation(
        window.location.pathname,
        window.location.hash,
      );
      if (token) {
        setEnvelopeToken(token);
        setSection('envelope');
      } else if (section === 'envelope') {
        setEnvelopeToken(null);
        setSection('inicio');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [section]);

  const navigateToSection = useCallback((target: AppSection) => {
    if (target !== 'envelope' && window.location.pathname.startsWith('/carinho/')) {
      window.history.pushState({}, '', '/');
    }
    setSection(target);
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [reducedMotion]);

  const openEnvelopeRoute = useCallback(
    (token: string, envelopeData?: AffectionEnvelope) => {
      setEnvelopeToken(token);
      setPreloadedEnvelope(envelopeData ?? null);
      setSection('envelope');
      try {
        window.history.pushState({}, '', `/carinho/${encodeURIComponent(token)}`);
      } catch {
        window.location.hash = `#/carinho/${encodeURIComponent(token)}`;
      }
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    },
    [reducedMotion],
  );

  const handleToggleAmbientSound = async () => {
    const isOn = await ambientAudio.toggle();
    setAmbientSoundOn(isOn);
  };

  const handleStartPublish = (feeling: FeelingId = selectedFeeling, draft: string = '') => {
    setPublishInitFeeling(feeling);
    setPublishInitMessage(draft);
    setPublishOpen(true);
  };

  const handleFindHeartToComfort = () => {
    const combined = [...displayedLetters, ...EXAMPLE_LETTERS];
    const chosen = pickHeartToComfort(combined, recentlyPickedIdsRef.current);
    if (chosen) {
      recentlyPickedIdsRef.current = [...recentlyPickedIdsRef.current.slice(-6), chosen.id];
      setOpenedLetter(chosen);
    } else {
      navigateToSection('mural');
    }
  };

  const handleLetterPublished = (created: LetterItem) => {
    setQuickDraft('');
    setCornerRefreshSignal((n) => n + 1);
    if (created.status === 'approved') {
      setDisplayedLetters((prev) => {
        if (prev.some((l) => l.id === created.id)) return prev;
        return [created, ...prev];
      });
    }
  };

  const handleLetterUpdated = (updated: LetterItem) => {
    setOpenedLetter((prev) => (prev?.id === updated.id ? updated : prev));
    setDisplayedLetters((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
  };

  const handleLetterDeleted = (letterId: string) => {
    setDisplayedLetters((prev) => prev.filter((l) => l.id !== letterId));
    setOpenedLetter((prev) => (prev?.id === letterId ? null : prev));
    setCornerRefreshSignal((n) => n + 1);
  };

  const pendingNewCount = useMemo(() => {
    if (!incomingLettersQueue) return 0;
    const displayedIds = new Set(displayedLetters.map((l) => l.id));
    return incomingLettersQueue.filter((l) => !displayedIds.has(l.id)).length;
  }, [incomingLettersQueue, displayedLetters]);

  const previewLetters = useMemo(() => {
    if (displayedLetters.length >= 3) return displayedLetters.slice(0, 3);
    return [...displayedLetters, ...EXAMPLE_LETTERS].slice(0, 3);
  }, [displayedLetters]);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch {
      // User closed popup or declined
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
  };

  const handleClosePublish = useCallback(() => setPublishOpen(false), []);
  const handleCloseLetter = useCallback(() => setOpenedLetter(null), []);
  const handleCloseCrisis = useCallback(() => setCrisisModalOpen(false), []);
  const handleCloseAdmin = useCallback(() => setAdminModalOpen(false), []);

  const currentUid = user?.emailVerified ? user.uid : null;

  return (
    <ErrorBoundary>
      <div className="min-h-screen sanctuary-stone text-[#1E2433] flex flex-col">
        {section !== 'envelope' && (
          <NavigationBar
            activeSection={section}
            onNavigate={navigateToSection}
            onOpenPublish={() => handleStartPublish(selectedFeeling, quickDraft)}
          />
        )}

        <main className="flex-1">
          <AnimatePresence mode="wait">
            {section === 'inicio' && (
              <motion.div
                key="inicio"
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                <HomeSanctuary
                  selectedFeeling={selectedFeeling}
                  onSelectFeeling={setSelectedFeeling}
                  quickDraft={quickDraft}
                  onQuickDraftChange={setQuickDraft}
                  onStartPublish={handleStartPublish}
                  onComfortSomeone={handleFindHeartToComfort}
                  onOpenMural={() => navigateToSection('mural')}
                  onOpenLetter={setOpenedLetter}
                  onOpenAffectionStudio={(styleId) => {
                    if (styleId) setStudioStyleId(styleId);
                    setStudioRecipient('');
                    navigateToSection('carinho');
                  }}
                  previewLetters={previewLetters}
                  reducedMotion={reducedMotion}
                  onToggleReducedMotion={() => setReducedMotion((v) => !v)}
                  ambientSoundOn={ambientSoundOn}
                  onToggleAmbientSound={handleToggleAmbientSound}
                  onOpenCrisisSupport={() => {
                    setCrisisFromSubmission(false);
                    setCrisisModalOpen(true);
                  }}
                />
              </motion.div>
            )}

            {section === 'mural' && (
              <motion.div
                key="mural"
                initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                <MuralView
                  realLetters={displayedLetters}
                  exampleLetters={EXAMPLE_LETTERS}
                  loading={loadingLetters}
                  error={muralError}
                  activeFilter={muralFilter}
                  onFilterChange={setMuralFilter}
                  pendingNewCount={pendingNewCount}
                  onApplyPendingNew={() => {
                    if (incomingLettersQueue) {
                      setDisplayedLetters(incomingLettersQueue);
                      setIncomingLettersQueue(null);
                      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
                    }
                  }}
                  onOpenLetter={setOpenedLetter}
                  onFindHeartToComfort={handleFindHeartToComfort}
                  onOpenPublish={() => handleStartPublish(selectedFeeling, '')}
                  reducedMotion={reducedMotion}
                />
              </motion.div>
            )}

            {section === 'carinho' && (
              <motion.div
                key="carinho"
                initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                <AffectionCardStudio
                  initialStyleId={studioStyleId}
                  initialRecipient={studioRecipient}
                  currentUid={currentUid}
                  onOpenEnvelopeRoute={openEnvelopeRoute}
                  onSavedFavorite={() => setCornerRefreshSignal((n) => n + 1)}
                />
              </motion.div>
            )}

            {section === 'cantinho' && (
              <motion.div
                key="cantinho"
                initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                <PrivateCornerView
                  user={user}
                  isAdmin={isAdmin}
                  onSignIn={handleSignIn}
                  onSignOut={handleSignOut}
                  onOpenLetter={setOpenedLetter}
                  onLetterDeleted={handleLetterDeleted}
                  onOpenEnvelopeToken={(token) => openEnvelopeRoute(token)}
                  onOpenPublish={() => handleStartPublish(selectedFeeling, '')}
                  onOpenAffectionStudio={() => {
                    setStudioRecipient('');
                    navigateToSection('carinho');
                  }}
                  onOpenAdminPanel={() => setAdminModalOpen(true)}
                  refreshSignal={cornerRefreshSignal}
                />
              </motion.div>
            )}

            {section === 'envelope' && envelopeToken && (
              <motion.div
                key={`envelope-${envelopeToken}`}
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.28 }}
              >
                <DigitalEnvelopeView
                  token={envelopeToken}
                  preloadedEnvelope={preloadedEnvelope}
                  currentUid={currentUid}
                  reducedMotion={reducedMotion}
                  onReplyWithAffection={(senderName) => {
                    setStudioRecipient(senderName);
                    navigateToSection('carinho');
                  }}
                  onCreateForSomeoneElse={() => {
                    setStudioRecipient('');
                    navigateToSection('carinho');
                  }}
                  onBackToSanctuary={() => navigateToSection('inicio')}
                  onSavedFavorite={() => setCornerRefreshSignal((n) => n + 1)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Modals */}
        <PublishLetterModal
          open={publishOpen}
          initialFeeling={publishInitFeeling}
          initialMessage={publishInitMessage}
          onClose={handleClosePublish}
          onPublished={handleLetterPublished}
          onDeleted={handleLetterDeleted}
          onOpenLetter={setOpenedLetter}
          onShowCrisisSupport={() => {
            setCrisisFromSubmission(true);
            setCrisisModalOpen(true);
          }}
          reducedMotion={reducedMotion}
        />

        <LetterDetailModal
          letter={openedLetter}
          currentUid={currentUid}
          onClose={handleCloseLetter}
          onLetterUpdated={handleLetterUpdated}
          onLetterDeleted={handleLetterDeleted}
          onShowCrisisSupport={() => {
            setCrisisFromSubmission(true);
            setCrisisModalOpen(true);
          }}
          reducedMotion={reducedMotion}
        />

        <CrisisSupportNotice
          open={crisisModalOpen}
          fromSubmission={crisisFromSubmission}
          onClose={handleCloseCrisis}
        />

        <AdminModerationModal
          open={adminModalOpen}
          isAdmin={isAdmin}
          onClose={handleCloseAdmin}
        />
      </div>
    </ErrorBoundary>
  );
}
