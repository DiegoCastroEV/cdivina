import {
  BookOpen,
  Check,
  Cloud,
  HardDrive,
  Heart,
  Lock,
  LogIn,
  LogOut,
  MailOpen,
  Shield,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { FEELINGS, JOURNAL_PROMPTS, LIMITS } from '../constants/sanctuaryData';
import type { FavoriteCard, JournalEntry, LetterItem } from '../types/sanctuary';
import { formatRelativeTimePtBr } from '../utils/sanctuaryLogic';
import {
  deleteFavoriteCard,
  deleteJournalEntry,
  deleteOwnLetter,
  fetchUserOwnedLetters,
  loadFavoriteCards,
  loadJournalEntries,
  saveJournalEntry,
} from '../services/sanctuaryRepository';
import { FeelingIcon } from './FeelingIcon';

interface PrivateCornerViewProps {
  user: User | null;
  isAdmin: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenLetter: (letter: LetterItem) => void;
  onLetterDeleted: (letterId: string) => void;
  onOpenEnvelopeToken: (token: string) => void;
  onOpenPublish: () => void;
  onOpenAffectionStudio: () => void;
  onOpenAdminPanel: () => void;
  refreshSignal: number;
}

type CornerTab = 'cartas' | 'favoritos' | 'diario';

export function PrivateCornerView({
  user,
  isAdmin,
  onSignIn,
  onSignOut,
  onOpenLetter,
  onLetterDeleted,
  onOpenEnvelopeToken,
  onOpenPublish,
  onOpenAffectionStudio,
  onOpenAdminPanel,
  refreshSignal,
}: PrivateCornerViewProps) {
  const [activeTab, setActiveTab] = useState<CornerTab>('diario');
  const [myLetters, setMyLetters] = useState<LetterItem[]>([]);
  const [favorites, setFavorites] = useState<FavoriteCard[]>([]);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Gratitude Journal form state
  const [gratitude, setGratitude] = useState('');
  const [weighing, setWeighing] = useState('');
  const [tomorrowGesture, setTomorrowGesture] = useState('');
  const [savingJournal, setSavingJournal] = useState(false);
  const [journalFeedback, setJournalFeedback] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const uid = user?.emailVerified ? user.uid : null;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    Promise.all([
      fetchUserOwnedLetters(uid),
      loadFavoriteCards(uid),
      loadJournalEntries(uid),
    ])
      .then(([letters, favs, entries]) => {
        if (cancelled) return;
        setMyLetters(letters);
        setFavorites(favs);
        setJournalEntries(entries);
      })
      .catch(() => {
        // Handled cleanly in repository
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [uid, refreshSignal]);

  const handleSaveJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gratitude.trim() && !weighing.trim() && !tomorrowGesture.trim()) {
      setJournalFeedback('Escreva ao menos uma reflexão antes de guardar no seu diário.');
      return;
    }
    setSavingJournal(true);
    setJournalFeedback(null);
    try {
      const saved = await saveJournalEntry(uid, { gratitude, weighing, tomorrowGesture });
      setJournalEntries((prev) => [saved, ...prev]);
      setGratitude('');
      setWeighing('');
      setTomorrowGesture('');
      setJournalFeedback('Registro guardado apenas no seu cantinho privado.');
    } catch {
      setJournalFeedback('Não foi possível salvar agora. Tente novamente.');
    } finally {
      setSavingJournal(false);
    }
  };

  const handleDeleteJournal = async (id: string) => {
    try {
      await deleteJournalEntry(uid, id);
      setJournalEntries((prev) => prev.filter((item) => item.id !== id));
    } catch {
      // ignore
    }
  };

  const handleDeleteFavorite = async (id: string) => {
    try {
      await deleteFavoriteCard(uid, id);
      setFavorites((prev) => prev.filter((f) => f.id !== id));
    } catch {
      // ignore
    }
  };

  const handleDeleteMyLetter = async (letter: LetterItem) => {
    setDeletingId(letter.id);
    try {
      await deleteOwnLetter(letter);
      setMyLetters((prev) => prev.filter((l) => l.id !== letter.id));
      onLetterDeleted(letter.id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-28 md:pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#18253F]/10">
        <div>
          <p className="text-xs text-[#7A5B26] font-medium mb-2">Meu cantinho</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#18253F] leading-[1.08] mb-2">
            Seu espaço privado de calma
          </h1>
          <p className="text-sm text-[#5A6070] leading-relaxed max-w-xl">
            Seu diário de gratidão e seus favoritos nunca aparecem no mural nem em cartões sem sua
            ação explícita.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#B58E4F]/50 bg-[#FAF5EB] text-[#7A5B26] text-xs sm:text-sm font-medium hover:bg-[#F4EAD6] transition-colors cursor-pointer"
            >
              <Shield className="w-4 h-4" aria-hidden="true" />
              <span>Painel de moderação</span>
            </button>
          )}

          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#18253F]/18 bg-[#FCFBF8] text-xs sm:text-sm font-medium text-[#18253F] hover:bg-[#EDE7DC]/70 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sair ({user.displayName?.split(' ')[0] ?? 'Conta'})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#18253F] text-[#FCFBF8] text-xs sm:text-sm font-medium hover:bg-[#223456] transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Entrar com Google</span>
            </button>
          )}
        </div>
      </div>

      {/* Transparent Storage Notice */}
      <div className="mt-6 p-4 rounded-xl bg-[#FCFBF8] border border-[#18253F]/10 flex items-start gap-3 text-xs text-[#5A6070] leading-relaxed">
        {uid ? (
          <>
            <Cloud className="w-4 h-4 text-[#5A7A64] shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              <strong className="text-[#18253F]">Sincronização privada ativa:</strong> seu diário e
              seus favoritos estão salvos na sua conta protegida ({user?.email}). Apenas você tem
              acesso a esses registros.
            </p>
          </>
        ) : (
          <>
            <HardDrive className="w-4 h-4 text-[#B58E4F] shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              <strong className="text-[#18253F]">Armazenamento local neste navegador:</strong> como
              você está navegando como convidado, o diário de gratidão, os favoritos e as chaves
              para gerenciar suas cartas ficam salvos apenas neste navegador e podem ser perdidos se
              os dados do navegador forem limpos. Se desejar sincronizar entre dispositivos, entre
              com sua conta Google.
            </p>
          </>
        )}
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Seções de Meu cantinho"
        className="mt-8 flex items-center gap-2 border-b border-[#18253F]/10 pb-3 overflow-x-auto"
      >
        {[
          { id: 'diario' as const, label: 'Diário de gratidão', count: journalEntries.length },
          { id: 'cartas' as const, label: 'Minhas cartas', count: myLetters.length },
          { id: 'favoritos' as const, label: 'Carinhos favoritos', count: favorites.length },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-[#18253F] text-[#FCFBF8]'
                  : 'text-[#5A6070] hover:bg-[#EDE7DC]/70 hover:text-[#18253F]'
              }`}
            >
              {tab.label}{' '}
              <span className="opacity-75 tabular-nums">({tab.count})</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: DIÁRIO DE GRATIDÃO */}
      {activeTab === 'diario' && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveJournal}
            className="lg:col-span-6 sanctuary-paper rounded-2xl p-6 sm:p-7 border border-[#18253F]/10 space-y-5"
          >
            <div className="flex items-center gap-2 text-xs text-[#7A5B26] font-medium">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Anotação estritamente privada</span>
            </div>

            {JOURNAL_PROMPTS.map((prompt) => {
              const value =
                prompt.key === 'gratitude'
                  ? gratitude
                  : prompt.key === 'weighing'
                    ? weighing
                    : tomorrowGesture;
              const setter =
                prompt.key === 'gratitude'
                  ? setGratitude
                  : prompt.key === 'weighing'
                    ? setWeighing
                    : setTomorrowGesture;

              return (
                <div key={prompt.key}>
                  <label
                    htmlFor={`journal-${prompt.key}`}
                    className="block font-serif text-xl text-[#18253F] mb-1.5"
                  >
                    {prompt.question}
                  </label>
                  <textarea
                    id={`journal-${prompt.key}`}
                    rows={3}
                    maxLength={LIMITS.JOURNAL_FIELD_MAX}
                    value={value}
                    onChange={(e) => setter(e.target.value)}
                    placeholder={prompt.placeholder}
                    className="w-full rounded-xl bg-[#F7F4EE]/80 border border-[#18253F]/12 px-4 py-3 text-sm text-[#1E2433] placeholder:text-[#5A6070]/70 resize-none focus:bg-[#FCFBF8] focus:border-[#B58E4F]"
                  />
                </div>
              );
            })}

            {journalFeedback && (
              <p
                role="status"
                className="text-xs text-[#3B5944] bg-[#F1F6F2] p-3 rounded-xl border border-[#5A7A64]/20 flex items-center gap-2"
              >
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{journalFeedback}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={savingJournal}
              className="sanctuary-btn-primary w-full py-3 px-5 rounded-lg bg-[#18253F] text-[#FCFBF8] text-sm font-medium hover:bg-[#223456] disabled:opacity-60 cursor-pointer"
            >
              {savingJournal ? 'Guardando…' : 'Guardar no meu diário'}
            </button>
          </form>

          <div className="lg:col-span-6 space-y-4">
            <h2 className="font-serif text-2xl text-[#18253F]">Registros anteriores</h2>

            {loading ? (
              <div className="h-32 rounded-2xl bg-[#EDE7DC]/60 animate-pulse" />
            ) : journalEntries.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#FCFBF8] border border-[#18253F]/8 text-center">
                <BookOpen className="w-6 h-6 text-[#B58E4F] mx-auto mb-2" aria-hidden="true" />
                <p className="text-sm text-[#5A6070]">
                  Seu diário ainda está em branco. Escreva no seu ritmo quando quiser fazer uma
                  pausa silenciosa.
                </p>
              </div>
            ) : (
              journalEntries.map((entry) => (
                <article
                  key={entry.id}
                  className="sanctuary-paper rounded-2xl p-5 border border-[#18253F]/8 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs text-[#5A6070]">
                    <span>
                      {new Date(entry.createdAtMs).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </span>
                    <button
                      type="button"
                      aria-label="Excluir registro do diário"
                      onClick={() => handleDeleteJournal(entry.id)}
                      className="text-[#5A6070] hover:text-[#7A424E] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {entry.gratitude && (
                    <div>
                      <p className="text-[11px] font-medium text-[#7A5B26]">
                        Pelo que agradeço hoje?
                      </p>
                      <p className="text-sm text-[#1E2433] mt-0.5 whitespace-pre-line">
                        {entry.gratitude}
                      </p>
                    </div>
                  )}

                  {entry.weighing && (
                    <div>
                      <p className="text-[11px] font-medium text-[#4E4770]">
                        O que está pesando no meu coração?
                      </p>
                      <p className="text-sm text-[#1E2433] mt-0.5 whitespace-pre-line">
                        {entry.weighing}
                      </p>
                    </div>
                  )}

                  {entry.tomorrowGesture && (
                    <div>
                      <p className="text-[11px] font-medium text-[#3B5944]">
                        Pequeno gesto para amanhã
                      </p>
                      <p className="text-sm text-[#1E2433] mt-0.5 whitespace-pre-line">
                        {entry.tomorrowGesture}
                      </p>
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MINHAS CARTAS */}
      {activeTab === 'cartas' && (
        <div className="mt-8 space-y-4">
          {loading ? (
            <div className="h-32 rounded-2xl bg-[#EDE7DC]/60 animate-pulse" />
          ) : myLetters.length === 0 ? (
            <div className="sanctuary-paper rounded-2xl p-10 text-center border border-[#18253F]/8 max-w-xl mx-auto">
              <Heart className="w-6 h-6 text-[#B58E4F] mx-auto mb-3" aria-hidden="true" />
              <h2 className="font-serif text-2xl text-[#18253F] mb-2">
                Você ainda não publicou nenhuma carta
              </h2>
              <p className="text-sm text-[#5A6070] mb-5">
                Quando deixar uma carta no mural, ela aparecerá aqui para você acompanhar os
                acolhimentos ou excluí-la quando desejar.
              </p>
              <button
                type="button"
                onClick={onOpenPublish}
                className="px-5 py-2.5 rounded-lg bg-[#18253F] text-[#FCFBF8] text-sm font-medium hover:bg-[#223456] cursor-pointer"
              >
                Deixar minha primeira carta
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {myLetters.map((letter) => {
                const meta = FEELINGS[letter.feeling];
                return (
                  <article
                    key={letter.id}
                    className="sanctuary-paper rounded-2xl p-6 border border-[#18253F]/10 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#5A6070] mb-3">
                        <span
                          className="inline-flex items-center gap-1.5 font-medium"
                          style={{ color: meta.textHex }}
                        >
                          <FeelingIcon feeling={letter.feeling} className="w-3.5 h-3.5" />
                          {meta.label}
                        </span>
                        <span>{formatRelativeTimePtBr(letter.createdAtMs)}</span>
                      </div>

                      <p className="font-serif text-xl leading-relaxed text-[#1E2433] mb-4">
                        {letter.message || `Sentindo-se ${meta.label.toLowerCase()}.`}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#18253F]/8 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <span className="text-[#5A6070]">
                        {letter.status === 'pending'
                          ? 'Em revisão humana'
                          : letter.status === 'rejected'
                            ? 'Removida pela moderação'
                            : `${letter.comfortCount} ${
                                letter.comfortCount === 1 ? 'acolhimento' : 'acolhimentos'
                              }`}
                      </span>

                      <div className="flex items-center gap-4">
                        {letter.status === 'approved' && (
                          <button
                            type="button"
                            onClick={() => onOpenLetter(letter)}
                            className="font-medium text-[#18253F] hover:text-[#B58E4F] cursor-pointer"
                          >
                            Abrir carta
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={deletingId === letter.id}
                          onClick={() => handleDeleteMyLetter(letter)}
                          className="inline-flex items-center gap-1 font-medium text-[#7A424E] hover:underline disabled:opacity-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{deletingId === letter.id ? 'Excluindo…' : 'Excluir'}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CARINHOS FAVORITOS */}
      {activeTab === 'favoritos' && (
        <div className="mt-8">
          {loading ? (
            <div className="h-32 rounded-2xl bg-[#EDE7DC]/60 animate-pulse" />
          ) : favorites.length === 0 ? (
            <div className="sanctuary-paper rounded-2xl p-10 text-center border border-[#18253F]/8 max-w-xl mx-auto">
              <MailOpen className="w-6 h-6 text-[#B58E4F] mx-auto mb-3" aria-hidden="true" />
              <h2 className="font-serif text-2xl text-[#18253F] mb-2">
                Nenhum carinho guardado ainda
              </h2>
              <p className="text-sm text-[#5A6070] mb-5">
                Ao criar ou receber um cartão especial, toque em “Guardar nos favoritos” para
                reler sempre que quiser.
              </p>
              <button
                type="button"
                onClick={onOpenAffectionStudio}
                className="px-5 py-2.5 rounded-lg bg-[#18253F] text-[#FCFBF8] text-sm font-medium hover:bg-[#223456] cursor-pointer"
              >
                Criar um carinho
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {favorites.map((fav) => (
                <article
                  key={fav.id}
                  className="sanctuary-paper rounded-2xl p-6 border border-[#18253F]/10 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#5A6070] mb-3">
                      <span className="text-[#7A5B26] font-medium">{fav.category}</span>
                      <span>
                        {new Date(fav.createdAtMs).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: 'short',
                        })}
                      </span>
                    </div>
                    {fav.recipientName && (
                      <p className="font-serif italic text-sm text-[#5A6070] mb-1">
                        Para {fav.recipientName},
                      </p>
                    )}
                    <p className="font-serif text-xl leading-relaxed text-[#1E2433]">
                      “{fav.message}”
                    </p>
                    {fav.senderName && (
                      <p className="font-serif italic text-sm text-[#7A5B26] mt-2">
                        — {fav.senderName}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 pt-4 border-t border-[#18253F]/8 flex items-center justify-between text-xs">
                    {fav.envelopeToken ? (
                      <button
                        type="button"
                        onClick={() => onOpenEnvelopeToken(fav.envelopeToken)}
                        className="inline-flex items-center gap-1.5 font-medium text-[#18253F] hover:text-[#B58E4F] cursor-pointer"
                      >
                        <MailOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Abrir envelope</span>
                      </button>
                    ) : (
                      <span className="text-[#5A6070]">Cartão salvo</span>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDeleteFavorite(fav.id)}
                      className="text-[#5A6070] hover:text-[#7A424E] cursor-pointer"
                    >
                      Remover
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
