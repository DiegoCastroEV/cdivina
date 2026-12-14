import { Check, Flag, Heart, Lock, Send, Trash2, Unlock, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import {
  COMFORT_STARTERS,
  DEFAULT_ANON_AUTHOR,
  EXAMPLE_COMFORTS,
  FEELINGS,
  LIMITS,
} from '../constants/sanctuaryData';
import type { ComfortItem, LetterItem, ReportReason } from '../types/sanctuary';
import {
  checkRateLimit,
  isDuplicateSubmission,
  validateComfortText,
} from '../utils/moderation';
import { formatRelativeTimePtBr } from '../utils/sanctuaryLogic';
import {
  deleteOwnLetter,
  isCurrentBrowserOwnerOfLetter,
  sendComfortMessage,
  setLetterRepliesOpen,
  submitModerationReport,
  subscribeComfortsForLetter,
  thankComfortMessage,
} from '../services/sanctuaryRepository';
import { FeelingIcon } from './FeelingIcon';

interface LetterDetailModalProps {
  letter: LetterItem | null;
  currentUid: string | null;
  onClose: () => void;
  onLetterUpdated: (letter: LetterItem) => void;
  onLetterDeleted: (letterId: string) => void;
  onShowCrisisSupport: () => void;
  reducedMotion: boolean;
}

const recentComfortFingerprints = new Map<string, number>();
let lastComfortAtMs: number | null = null;

const REPORT_REASONS: { id: ReportReason; label: string }[] = [
  { id: 'contato-pessoal', label: 'Exposição de telefone, endereço ou contato pessoal' },
  { id: 'link-spam', label: 'Link externo ou propaganda' },
  { id: 'desrespeito', label: 'Linguagem ofensiva ou julgamento' },
  { id: 'risco-crise', label: 'Sinal de risco imediato ou crise emocional' },
  { id: 'outro', label: 'Outro motivo' },
];

export function LetterDetailModal({
  letter,
  currentUid,
  onClose,
  onLetterUpdated,
  onLetterDeleted,
  onShowCrisisSupport,
  reducedMotion,
}: LetterDetailModalProps) {
  const [comforts, setComforts] = useState<ComfortItem[]>([]);
  const [loadingComforts, setLoadingComforts] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replyAuthor, setReplyAuthor] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  // Report sub-panel state
  const [reportTarget, setReportTarget] = useState<{
    type: 'letter' | 'comfort';
    id: string;
  } | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>('desrespeito');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSent, setReportSent] = useState(false);

  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!letter) return;
    setReplyText('');
    setFeedback(null);
    setConfirmDelete(false);
    setReportTarget(null);
    setReportSent(false);

    const timer = setTimeout(() => headingRef.current?.focus(), 30);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);

    if (letter.isExample) {
      setComforts(EXAMPLE_COMFORTS[letter.id] ?? []);
      setLoadingComforts(false);
      return () => {
        clearTimeout(timer);
        window.removeEventListener('keydown', onKeyDown);
      };
    }

    setLoadingComforts(true);
    const unsub = subscribeComfortsForLetter(letter.id, (items) => {
      setComforts(items);
      setLoadingComforts(false);
    });

    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
      unsub();
    };
  }, [letter?.id, letter?.isExample]);

  if (!letter) return null;

  const meta = FEELINGS[letter.feeling];
  const isOwner = isCurrentBrowserOwnerOfLetter(letter, currentUid);

  const handleUseStarter = (starter: string) => {
    setReplyText((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return `${starter} `;
      return `${trimmed} ${starter} `;
    });
  };

  const handleSendComfort = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending || !letter.repliesOpen) return;
    setFeedback(null);

    const check = validateComfortText(replyText);
    if (!check.allowed) {
      setFeedback({ type: 'error', text: check.message ?? 'Revise sua mensagem.' });
      return;
    }

    // Example letters stay strictly separate from live Firestore data
    if (letter.isExample) {
      const localDemoItem: ComfortItem = {
        id: `demo_${Date.now()}`,
        letterId: letter.id,
        message: replyText.trim(),
        authorName: replyAuthor.trim() || `${DEFAULT_ANON_AUTHOR} (prévia local)`,
        authorUid: '',
        status: 'approved',
        thankedByAuthor: false,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
        isExample: true,
      };
      setComforts((prev) => [...prev, localDemoItem]);
      setReplyText('');
      setFeedback({
        type: 'success',
        text: 'Acolhimento exibido nesta demonstração local. Em cartas reais da comunidade, sua mensagem fica salva no mural.',
      });
      return;
    }

    const rate = checkRateLimit(lastComfortAtMs, 8_000);
    if (!rate.allowed) {
      setFeedback({
        type: 'error',
        text: `Aguarde ${rate.waitSeconds}s antes de enviar outro acolhimento.`,
      });
      return;
    }

    const fp = `${letter.id}|${replyText.trim().toLowerCase()}`;
    if (isDuplicateSubmission(fp, recentComfortFingerprints, 60_000)) {
      setFeedback({ type: 'error', text: 'Esta mensagem já foi enviada há pouco.' });
      return;
    }

    setSending(true);
    try {
      const created = await sendComfortMessage(letter, replyText, replyAuthor, check.crisisRisk);
      lastComfortAtMs = Date.now();
      recentComfortFingerprints.set(fp, lastComfortAtMs);
      setReplyText('');

      if (created.status === 'pending') {
        setFeedback({
          type: 'success',
          text: 'Sua resposta foi retida para revisão humana de cuidado.',
        });
        onShowCrisisSupport();
      } else {
        onLetterUpdated({
          ...letter,
          comfortCount: letter.comfortCount + 1,
          lastComfortId: created.id,
        });
        setFeedback({
          type: 'success',
          text: 'Sua palavra de conforto foi entregue com carinho.',
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'Não foi possível enviar o acolhimento agora. Tente novamente em instantes.',
      });
    } finally {
      setSending(false);
    }
  };

  const handleThankComfort = async (comfortId: string) => {
    if (!isOwner || letter.isExample) return;
    try {
      await thankComfortMessage(letter, comfortId);
    } catch {
      setFeedback({
        type: 'error',
        text: 'Não foi possível registrar seu agradecimento agora.',
      });
    }
  };

  const handleToggleReplies = async () => {
    if (!isOwner || busyAction) return;
    setBusyAction(true);
    try {
      const next = !letter.repliesOpen;
      await setLetterRepliesOpen(letter, next);
      onLetterUpdated({ ...letter, repliesOpen: next });
      setFeedback({
        type: 'success',
        text: next
          ? 'Respostas reabertas para esta carta.'
          : 'Respostas encerradas. Nenhuma nova mensagem será adicionada.',
      });
    } catch {
      setFeedback({ type: 'error', text: 'Não foi possível atualizar o status das respostas.' });
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteLetter = async () => {
    if (!isOwner || busyAction) return;
    setBusyAction(true);
    try {
      await deleteOwnLetter(letter);
      onLetterDeleted(letter.id);
      onClose();
    } catch {
      setFeedback({
        type: 'error',
        text: 'Não foi possível excluir esta carta neste momento.',
      });
      setBusyAction(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    if (letter.isExample) {
      setReportSent(true);
      setReportTarget(null);
      return;
    }
    try {
      await submitModerationReport({
        targetType: reportTarget.type,
        targetId: reportTarget.id,
        parentLetterId: letter.id,
        reason: reportReason,
        details: reportDetails,
      });
      setReportSent(true);
      setReportTarget(null);
      setReportDetails('');
    } catch {
      setFeedback({ type: 'error', text: 'Não foi possível registrar a denúncia agora.' });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="letter-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-5 bg-[#111B30]/60 backdrop-blur-sm overflow-y-auto"
    >
      {/* Subtle feeling ambient illumination behind modal */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background: `radial-gradient(circle at 50% 25%, ${meta.glowRgba}, transparent 60%)`,
        }}
      />

      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className="relative sanctuary-paper w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-3xl sm:rounded-2xl border border-[#18253F]/14 flex flex-col overflow-hidden"
      >
        {/* Top bar */}
        <div
          className="px-6 py-4 border-b border-[#18253F]/8 flex items-center justify-between gap-4 shrink-0"
          style={{ backgroundColor: meta.softBgHex }}
        >
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium" style={{ color: meta.textHex }}>
            <FeelingIcon feeling={letter.feeling} className="w-4 h-4" />
            <span>{meta.label}</span>
            <span aria-hidden="true" className="text-[#18253F]/25">
              ·
            </span>
            <span className="text-[#5A6070] font-normal">
              {letter.isExample ? 'Carta de exemplo' : formatRelativeTimePtBr(letter.createdAtMs)}
            </span>
          </div>

          <button
            type="button"
            aria-label="Fechar leitura da carta"
            onClick={onClose}
            className="p-2 rounded-lg text-[#5A6070] hover:text-[#18253F] hover:bg-white/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable reading & comforting body */}
        <div className="p-6 sm:p-8 overflow-y-auto flex-1 space-y-8">
          {/* Original Letter */}
          <article>
            <h2
              id="letter-detail-title"
              ref={headingRef}
              tabIndex={-1}
              className="sr-only"
            >
              Carta de {letter.authorName} sobre {meta.label}
            </h2>

            <p className="font-serif text-2xl sm:text-[29px] leading-[1.45] text-[#18253F] whitespace-pre-line break-words">
              {letter.message
                ? letter.message
                : `Estou passando por um momento em que me sinto ${meta.label.toLowerCase()}.`}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#5A6070]">
              <div className="flex items-center gap-2">
                <span className="font-medium text-[#18253F]">{letter.authorName}</span>
                {!letter.repliesOpen && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Respostas encerradas pelo autor</span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {isOwner && (
                  <>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={handleToggleReplies}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#18253F] hover:text-[#B58E4F] transition-colors cursor-pointer"
                    >
                      {letter.repliesOpen ? (
                        <>
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Encerrar respostas</span>
                        </>
                      ) : (
                        <>
                          <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Reabrir respostas</span>
                        </>
                      )}
                    </button>

                    {!confirmDelete ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A424E] hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Excluir minha carta</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-2 bg-[#FAF2F4] px-2.5 py-1 rounded-lg border border-[#A66A77]/30">
                        <span className="text-[#7A424E]">Confirmar exclusão?</span>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={handleDeleteLetter}
                          className="font-semibold text-[#7A424E] underline cursor-pointer"
                        >
                          Sim, excluir
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(false)}
                          className="text-[#5A6070] cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </span>
                    )}
                  </>
                )}

                {!isOwner && (
                  <button
                    type="button"
                    onClick={() => setReportTarget({ type: 'letter', id: letter.id })}
                    className="inline-flex items-center gap-1 text-xs text-[#5A6070] hover:text-[#7A424E] transition-colors cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Denunciar</span>
                  </button>
                )}
              </div>
            </div>
          </article>

          {/* Report Inline Panel */}
          {reportTarget && (
            <form
              onSubmit={handleSubmitReport}
              className="p-5 rounded-2xl bg-[#FAF2F4] border border-[#A66A77]/25 space-y-3"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#7A424E]">
                  Sinalizar conteúdo para revisão humana
                </p>
                <button
                  type="button"
                  onClick={() => setReportTarget(null)}
                  className="text-xs text-[#5A6070] hover:text-[#18253F] cursor-pointer"
                >
                  Fechar
                </button>
              </div>
              <select
                aria-label="Motivo da denúncia"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value as ReportReason)}
                className="w-full rounded-lg bg-white border border-[#A66A77]/30 px-3 py-2 text-xs sm:text-sm text-[#1E2433]"
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
              <textarea
                rows={2}
                maxLength={LIMITS.REPORT_DETAILS_MAX}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Detalhes opcionais para a moderação…"
                className="w-full rounded-lg bg-white border border-[#A66A77]/30 px-3 py-2 text-xs sm:text-sm text-[#1E2433] resize-none"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#7A424E] text-white text-xs font-medium hover:opacity-95 cursor-pointer"
                >
                  Enviar sinalização
                </button>
              </div>
            </form>
          )}

          {reportSent && (
            <p className="text-xs text-[#3B5944] bg-[#F1F6F2] p-3.5 rounded-xl border border-[#5A7A64]/20">
              Obrigado por cuidar deste espaço. Sua sinalização foi encaminhada para revisão humana.
            </p>
          )}

          {/* Approved Comfort Messages */}
          <section aria-label="Palavras de conforto" className="pt-6 border-t border-[#18253F]/10 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl sm:text-2xl text-[#18253F]">
                Palavras de conforto
              </h3>
              <span className="text-xs text-[#5A6070] tabular-nums">
                {comforts.length} {comforts.length === 1 ? 'mensagem' : 'mensagens'}
              </span>
            </div>

            {loadingComforts ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-20 rounded-xl bg-[#EDE7DC]/70" />
                <div className="h-16 rounded-xl bg-[#EDE7DC]/70" />
              </div>
            ) : comforts.length === 0 ? (
              <p className="text-sm text-[#5A6070] leading-relaxed py-2">
                Ainda não há mensagens de conforto nesta carta. Se desejar, você pode oferecer a
                primeira palavra gentil abaixo.
              </p>
            ) : (
              <div className="space-y-3.5">
                {comforts.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 sm:p-5 rounded-xl bg-[#F7F4EE]/90 border border-[#18253F]/8"
                  >
                    <p className="text-[15px] leading-relaxed text-[#1E2433] whitespace-pre-line break-words">
                      {item.message}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6070]">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[#18253F]">{item.authorName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeTimePtBr(item.createdAtMs)}</span>
                      </div>

                      <div className="flex items-center gap-3">
                        {item.thankedByAuthor ? (
                          <span className="inline-flex items-center gap-1 text-[#7A5B26] font-medium">
                            <Heart className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                            <span>Sua mensagem me acolheu.</span>
                          </span>
                        ) : (
                          isOwner &&
                          !letter.isExample && (
                            <button
                              type="button"
                              onClick={() => handleThankComfort(item.id)}
                              className="inline-flex items-center gap-1 text-[#7A5B26] hover:underline font-medium cursor-pointer"
                            >
                              <Heart className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Sua mensagem me acolheu.</span>
                            </button>
                          )
                        )}

                        {!item.isExample && (
                          <button
                            type="button"
                            onClick={() => setReportTarget({ type: 'comfort', id: item.id })}
                            className="text-[#5A6070] hover:text-[#7A424E] cursor-pointer"
                            aria-label={`Denunciar resposta de ${item.authorName}`}
                          >
                            Denunciar
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Comfort Composer */}
          {letter.repliesOpen ? (
            <form
              onSubmit={handleSendComfort}
              className="pt-6 border-t border-[#18253F]/10 space-y-4"
            >
              <div>
                <h3 className="font-serif text-xl text-[#18253F] mb-1">
                  Deixar uma palavra de conforto
                </h3>
                <p className="text-xs text-[#5A6070]">
                  Escreva com respeito e simplicidade. Não compartilhe telefones ou links.
                </p>
              </div>

              {/* Optional starter suggestions */}
              <div className="space-y-1.5">
                <p className="text-[11px] text-[#5A6070]">Sugestões opcionais para começar:</p>
                <div className="flex flex-wrap gap-2">
                  {COMFORT_STARTERS.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      onClick={() => handleUseStarter(starter)}
                      className="text-left text-xs px-3 py-1.5 rounded-lg bg-[#EDE7DC]/80 hover:bg-[#EDE7DC] text-[#18253F] transition-colors cursor-pointer"
                    >
                      {starter}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="comfort-textarea" className="text-xs font-medium text-[#18253F]">
                    Sua mensagem
                  </label>
                  <span className="text-xs text-[#5A6070] tabular-nums">
                    {replyText.length}/{LIMITS.COMFORT_MESSAGE_MAX}
                  </span>
                </div>
                <textarea
                  id="comfort-textarea"
                  rows={4}
                  maxLength={LIMITS.COMFORT_MESSAGE_MAX}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Escreva com carinho o que gostaria que esta pessoa lesse hoje…"
                  className="w-full rounded-xl bg-[#F7F4EE]/80 border border-[#18253F]/12 px-4 py-3 text-[15px] text-[#1E2433] placeholder:text-[#5A6070]/70 resize-none focus:bg-[#FCFBF8] focus:border-[#B58E4F]"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="flex-1 max-w-xs">
                  <label htmlFor="comfort-author" className="block text-xs text-[#5A6070] mb-1">
                    Seu nome ou pseudônimo (opcional)
                  </label>
                  <input
                    id="comfort-author"
                    type="text"
                    maxLength={LIMITS.AUTHOR_NAME_MAX}
                    value={replyAuthor}
                    onChange={(e) => setReplyAuthor(e.target.value)}
                    placeholder={DEFAULT_ANON_AUTHOR}
                    className="w-full rounded-lg bg-[#F7F4EE]/80 border border-[#18253F]/12 px-3.5 py-2 text-sm text-[#1E2433] focus:bg-[#FCFBF8] focus:border-[#B58E4F]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={sending}
                  className="sanctuary-btn-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#18253F] text-[#FCFBF8] text-sm font-medium hover:bg-[#223456] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>{sending ? 'Enviando…' : 'Enviar acolhimento'}</span>
                </button>
              </div>

              {feedback && (
                <div
                  role={feedback.type === 'error' ? 'alert' : 'status'}
                  className={`p-3.5 rounded-xl text-xs sm:text-sm flex items-center gap-2 ${
                    feedback.type === 'success'
                      ? 'bg-[#F1F6F2] text-[#3B5944] border border-[#5A7A64]/20'
                      : 'bg-[#FAF2F4] text-[#7A424E] border border-[#A66A77]/25'
                  }`}
                >
                  {feedback.type === 'success' && (
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}
            </form>
          ) : (
            <div className="pt-6 border-t border-[#18253F]/10 text-sm text-[#5A6070]">
              O autor encerrou novas respostas para esta carta. As palavras já deixadas permanecem
              guardadas aqui.
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
