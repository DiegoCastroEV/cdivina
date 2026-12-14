import { Check, Eye, Lock, Trash2, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_ANON_AUTHOR,
  FEELING_LIST,
  FEELINGS,
  LIMITS,
} from '../constants/sanctuaryData';
import type { FeelingId, LetterItem } from '../types/sanctuary';
import {
  checkRateLimit,
  isDuplicateSubmission,
  validatePublicLetterText,
} from '../utils/moderation';
import { deleteOwnLetter, publishLetter } from '../services/sanctuaryRepository';
import { FeelingIcon } from './FeelingIcon';

interface PublishLetterModalProps {
  open: boolean;
  initialFeeling: FeelingId;
  initialMessage: string;
  onClose: () => void;
  onPublished: (letter: LetterItem) => void;
  onDeleted: (letterId: string) => void;
  onOpenLetter: (letter: LetterItem) => void;
  onShowCrisisSupport: () => void;
  reducedMotion: boolean;
}

const recentPublishFingerprints = new Map<string, number>();
let lastPublishAtMs: number | null = null;

export function PublishLetterModal({
  open,
  initialFeeling,
  initialMessage,
  onClose,
  onPublished,
  onDeleted,
  onOpenLetter,
  onShowCrisisSupport,
  reducedMotion,
}: PublishLetterModalProps) {
  const [feeling, setFeeling] = useState<FeelingId>(initialFeeling);
  const [message, setMessage] = useState(initialMessage);
  const [anonymous, setAnonymous] = useState(true);
  const [pseudonym, setPseudonym] = useState('');
  const [allowExternalShare, setAllowExternalShare] = useState(false);
  const [step, setStep] = useState<'compose' | 'preview' | 'confirmed'>('compose');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [publishedLetter, setPublishedLetter] = useState<LetterItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const dialogHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const wasOpenRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setFeeling(initialFeeling);
      setMessage(initialMessage);
      setStep('compose');
      setErrorMsg(null);
      setPublishedLetter(null);
      setSubmitting(false);
      setDeleting(false);
    }
    wasOpenRef.current = open;
  }, [open, initialFeeling, initialMessage]);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      dialogHeadingRef.current?.focus();
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!open) return null;

  const feelingMeta = FEELINGS[feeling];
  const displayAuthor = anonymous
    ? DEFAULT_ANON_AUTHOR
    : pseudonym.trim() || DEFAULT_ANON_AUTHOR;

  const handleGoToPreview = () => {
    setErrorMsg(null);
    const check = validatePublicLetterText(message);
    if (!check.allowed) {
      setErrorMsg(check.message ?? 'Revise o texto antes de continuar.');
      return;
    }
    if (!anonymous && pseudonym.trim().length > LIMITS.AUTHOR_NAME_MAX) {
      setErrorMsg(`O pseudônimo pode ter no máximo ${LIMITS.AUTHOR_NAME_MAX} caracteres.`);
      return;
    }
    setStep('preview');
  };

  const handlePublish = async () => {
    if (submitting) return;
    setErrorMsg(null);

    const check = validatePublicLetterText(message);
    if (!check.allowed) {
      setErrorMsg(check.message ?? 'Revise o texto antes de publicar.');
      setStep('compose');
      return;
    }

    const rate = checkRateLimit(lastPublishAtMs, 12_000);
    if (!rate.allowed) {
      setErrorMsg(
        `Aguarde ${rate.waitSeconds}s antes de publicar outra carta para manter o mural tranquilo.`,
      );
      return;
    }

    const fingerprint = `${feeling}|${message.trim().toLowerCase()}`;
    if (isDuplicateSubmission(fingerprint, recentPublishFingerprints, 90_000)) {
      setErrorMsg('Esta mesma carta acabou de ser enviada. Evitamos envios duplicados.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await publishLetter({
        feeling,
        message,
        authorName: displayAuthor,
        allowExternalShare,
        crisisRisk: check.crisisRisk,
      });
      lastPublishAtMs = Date.now();
      recentPublishFingerprints.set(fingerprint, lastPublishAtMs);
      setPublishedLetter(created);
      setStep('confirmed');
      onPublished(created);

      if (check.crisisRisk) {
        onShowCrisisSupport();
      }
    } catch {
      setErrorMsg(
        'Não foi possível publicar sua carta agora. Verifique sua conexão e tente novamente.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteJustPublished = async () => {
    if (!publishedLetter || deleting) return;
    setDeleting(true);
    try {
      await deleteOwnLetter(publishedLetter);
      onDeleted(publishedLetter.id);
      onClose();
    } catch {
      setErrorMsg('Não conseguimos excluir a carta agora. Tente novamente em Meu cantinho.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-letter-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-[#111B30]/55 backdrop-blur-sm overflow-y-auto"
    >
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 14, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="sanctuary-paper w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-2xl sm:rounded-2xl border border-[#18253F]/12 flex flex-col overflow-hidden"
      >
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-[#18253F]/8 flex items-center justify-between gap-4 shrink-0">
          <div>
            <p className="text-xs text-[#7A5B26] font-medium">
              {step === 'compose' && 'Publicar uma carta · Passo 1 de 2'}
              {step === 'preview' && 'Pré-visualização · Passo 2 de 2'}
              {step === 'confirmed' && 'Carta recebida com carinho'}
            </p>
            <h2
              id="publish-letter-title"
              ref={dialogHeadingRef}
              tabIndex={-1}
              className="font-serif text-2xl sm:text-3xl text-[#18253F] focus:outline-none"
            >
              {step === 'compose' && 'Deixe seu coração aqui'}
              {step === 'preview' && 'Veja como sua carta aparecerá'}
              {step === 'confirmed' &&
                (publishedLetter?.status === 'pending'
                  ? 'Seu relato foi guardado com cuidado'
                  : 'Sua carta já está no mural')}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Fechar janela de publicação"
            onClick={onClose}
            className="p-2 rounded-lg text-[#5A6070] hover:text-[#18253F] hover:bg-[#EDE7DC]/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {errorMsg && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-[#FAF2F4] border border-[#A66A77]/30 text-sm text-[#7A424E]"
            >
              {errorMsg}
            </div>
          )}

          {step === 'compose' && (
            <>
              {/* Feeling selector */}
              <div>
                <span className="block text-xs font-medium text-[#18253F] mb-2.5">
                  Como está seu coração agora?
                </span>
                <div
                  role="radiogroup"
                  aria-label="Escolher sentimento da carta"
                  className="grid grid-cols-2 sm:grid-cols-5 gap-2"
                >
                  {FEELING_LIST.map((item) => {
                    const selected = feeling === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setFeeling(item.id)}
                        className={`flex flex-col items-center gap-1.5 px-2.5 py-3 rounded-xl border text-center transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#FCFBF8]'
                            : 'bg-[#F7F4EE]/70 border-[#18253F]/10 hover:bg-[#FCFBF8]'
                        }`}
                        style={
                          selected
                            ? { borderColor: item.accentHex, backgroundColor: item.softBgHex }
                            : undefined
                        }
                      >
                        <span style={{ color: selected ? item.textHex : '#5A6070' }}>
                          <FeelingIcon feeling={item.id} className="w-4 h-4" />
                        </span>
                        <span className="text-xs font-medium text-[#18253F] leading-tight">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional message up to 500 chars */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="letter-message-input"
                    className="text-xs font-medium text-[#18253F]"
                  >
                    Seu relato (opcional)
                  </label>
                  <span className="text-xs text-[#5A6070] tabular-nums">
                    {message.length}/{LIMITS.LETTER_MESSAGE_MAX}
                  </span>
                </div>
                <textarea
                  id="letter-message-input"
                  rows={5}
                  maxLength={LIMITS.LETTER_MESSAGE_MAX}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={feelingMeta.shortPrompt}
                  className="w-full rounded-xl bg-[#F7F4EE]/80 border border-[#18253F]/12 px-4 py-3 text-[15px] text-[#1E2433] placeholder:text-[#5A6070]/70 resize-none focus:bg-[#FCFBF8] focus:border-[#B58E4F]"
                />
              </div>

              {/* Pseudonym or anonymous */}
              <div className="space-y-3">
                <span className="block text-xs font-medium text-[#18253F]">Assinatura</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAnonymous(true)}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      anonymous
                        ? 'border-[#18253F] bg-[#18253F]/5'
                        : 'border-[#18253F]/12 bg-[#FCFBF8] hover:border-[#18253F]/25'
                    }`}
                  >
                    <p className="text-sm font-medium text-[#18253F]">Publicar em anonimato</p>
                    <p className="text-xs text-[#5A6070] mt-0.5">
                      Aparece como “{DEFAULT_ANON_AUTHOR}”
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnonymous(false)}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      !anonymous
                        ? 'border-[#18253F] bg-[#18253F]/5'
                        : 'border-[#18253F]/12 bg-[#FCFBF8] hover:border-[#18253F]/25'
                    }`}
                  >
                    <p className="text-sm font-medium text-[#18253F]">Usar um pseudônimo</p>
                    <p className="text-xs text-[#5A6070] mt-0.5">
                      Apenas primeiro nome ou apelido
                    </p>
                  </button>
                </div>

                {!anonymous && (
                  <div>
                    <label
                      htmlFor="letter-pseudonym-input"
                      className="block text-xs text-[#5A6070] mb-1.5"
                    >
                      Seu pseudônimo
                    </label>
                    <input
                      id="letter-pseudonym-input"
                      type="text"
                      maxLength={LIMITS.AUTHOR_NAME_MAX}
                      value={pseudonym}
                      onChange={(e) => setPseudonym(e.target.value)}
                      placeholder="Ex.: Ana, Mateus, Flor da manhã"
                      className="w-full rounded-xl bg-[#F7F4EE]/80 border border-[#18253F]/12 px-4 py-2.5 text-sm text-[#1E2433] focus:bg-[#FCFBF8] focus:border-[#B58E4F]"
                    />
                  </div>
                )}
              </div>

              {/* External sharing authorization */}
              <label className="flex items-start gap-3 p-4 rounded-xl bg-[#F7F4EE]/80 border border-[#18253F]/8 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowExternalShare}
                  onChange={(e) => setAllowExternalShare(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#18253F] rounded"
                />
                <span className="text-xs sm:text-sm text-[#5A6070] leading-relaxed">
                  Autorizo que um trecho anônimo desta carta possa ser compartilhado externamente
                  para inspirar gestos de acolhimento.
                </span>
              </label>

              {/* Mandatory privacy reminder */}
              <div className="flex items-start gap-3 p-4 rounded-xl bg-[#FAF5EB] border border-[#B58E4F]/25 text-xs text-[#5A4B31] leading-relaxed">
                <Lock className="w-4 h-4 text-[#B58E4F] shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  Sua carta ficará visível no mural. Evite incluir telefone, endereço ou dados que
                  identifiquem você ou outras pessoas.
                </p>
              </div>
            </>
          )}

          {step === 'preview' && (
            <div className="space-y-5">
              <div
                className="sanctuary-paper rounded-2xl p-7 border"
                style={{
                  borderColor: feelingMeta.borderHex,
                  backgroundImage: `linear-gradient(180deg, ${feelingMeta.softBgHex} 0%, #FCFBF8 42%)`,
                }}
              >
                <div className="flex items-center justify-between text-xs text-[#5A6070] mb-4">
                  <span
                    className="inline-flex items-center gap-1.5 font-medium"
                    style={{ color: feelingMeta.textHex }}
                  >
                    <FeelingIcon feeling={feeling} className="w-4 h-4" />
                    {feelingMeta.label}
                  </span>
                  <span>Agora há pouco</span>
                </div>

                <p className="font-serif text-2xl leading-[1.45] text-[#1E2433] whitespace-pre-line break-words">
                  {message.trim()
                    ? message.trim()
                    : `Estou passando por um momento em que me sinto ${feelingMeta.label.toLowerCase()}.`}
                </p>

                <div className="mt-6 pt-4 border-t border-[#18253F]/8 flex items-center justify-between text-xs text-[#5A6070]">
                  <span className="font-medium text-[#18253F]">{displayAuthor}</span>
                  <span className="text-[#7A5B26]">Ainda espera acolhimento</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF5EB] border border-[#B58E4F]/25 text-xs text-[#5A4B31] leading-relaxed">
                Sua carta ficará visível no mural. Evite incluir telefone, endereço ou dados que
                identifiquem você ou outras pessoas. Você poderá encerrar respostas ou excluir sua
                carta a qualquer momento em <strong>Meu cantinho</strong>.
              </div>
            </div>
          )}

          {step === 'confirmed' && publishedLetter && (
            <div className="text-center py-4 space-y-5">
              <div className="w-12 h-12 rounded-full bg-[#F1F6F2] text-[#3B5944] mx-auto flex items-center justify-center">
                <Check className="w-6 h-6" aria-hidden="true" />
              </div>

              <div className="max-w-md mx-auto">
                <p className="text-sm sm:text-base text-[#1E2433] leading-relaxed">
                  {publishedLetter.status === 'pending'
                    ? 'Recebemos sua carta com cuidado. Como ela indicou um momento sensível, ficou reservada fora do mural público para proteção e revisão humana.'
                    : 'Obrigado por confiar seu sentimento a este espaço. Sua carta já pode receber palavras de conforto de outras pessoas.'}
                </p>
                <p className="text-xs text-[#5A6070] mt-3 leading-relaxed">
                  Guardamos o acesso de gerenciamento desta carta nesta sessão. Você pode
                  acompanhá-la ou excluí-la agora mesmo ou depois em <strong>Meu cantinho</strong>.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {publishedLetter.status === 'approved' && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLetter(publishedLetter);
                    }}
                    className="px-5 py-2.5 rounded-lg bg-[#18253F] text-[#FCFBF8] text-sm font-medium hover:bg-[#223456] transition-colors cursor-pointer"
                  >
                    Ver minha carta
                  </button>
                )}
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDeleteJustPublished}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#A66A77]/35 text-[#7A424E] text-sm font-medium hover:bg-[#FAF2F4] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>{deleting ? 'Excluindo…' : 'Excluir minha carta'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        {step !== 'confirmed' && (
          <div className="px-6 py-4 border-t border-[#18253F]/8 bg-[#F7F4EE]/70 flex items-center justify-between gap-3 shrink-0">
            {step === 'compose' ? (
              <>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-lg text-sm font-medium text-[#5A6070] hover:text-[#18253F] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleGoToPreview}
                  className="sanctuary-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#18253F] text-[#FCFBF8] text-sm font-medium hover:bg-[#223456] cursor-pointer"
                >
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  <span>Visualizar carta</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setStep('compose')}
                  disabled={submitting}
                  className="px-4 py-2.5 rounded-lg text-sm font-medium text-[#5A6070] hover:text-[#18253F] cursor-pointer"
                >
                  Voltar e editar
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handlePublish}
                  className="sanctuary-btn-primary px-6 py-2.5 rounded-lg bg-[#18253F] text-[#FCFBF8] text-sm font-medium hover:bg-[#223456] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Publicando…' : 'Publicar no mural'}
                </button>
              </>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}
