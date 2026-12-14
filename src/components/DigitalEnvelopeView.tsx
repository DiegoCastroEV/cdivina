import { ArrowLeft, Bookmark, Download, Mail, Reply, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { AFFECTION_CATEGORIES, BRAND_NAME } from '../constants/sanctuaryData';
import type { AffectionEnvelope } from '../types/sanctuary';
import { renderAffectionCardBlob, triggerBlobDownload } from '../utils/cardCanvasRenderer';
import { getEnvelopeByToken, saveFavoriteCard } from '../services/sanctuaryRepository';
import { AffectionCardPreview } from './AffectionCardPreview';

interface DigitalEnvelopeViewProps {
  token: string;
  preloadedEnvelope?: AffectionEnvelope | null;
  currentUid: string | null;
  reducedMotion: boolean;
  onReplyWithAffection: (senderName: string) => void;
  onCreateForSomeoneElse: () => void;
  onBackToSanctuary: () => void;
  onSavedFavorite: () => void;
}

export function DigitalEnvelopeView({
  token,
  preloadedEnvelope,
  currentUid,
  reducedMotion,
  onReplyWithAffection,
  onCreateForSomeoneElse,
  onBackToSanctuary,
  onSavedFavorite,
}: DigitalEnvelopeViewProps) {
  const [envelope, setEnvelope] = useState<AffectionEnvelope | null>(preloadedEnvelope ?? null);
  const [loading, setLoading] = useState(!preloadedEnvelope);
  const [notFound, setNotFound] = useState(false);
  const [stage, setStage] = useState<'sealed' | 'opening' | 'opened'>('sealed');
  const [downloading, setDownloading] = useState(false);
  const [savedFav, setSavedFav] = useState(false);

  // Set noindex, nofollow meta tag for unlisted personal envelopes
  useEffect(() => {
    const prevTitle = document.title;
    document.title = `Deixei um carinho para você — ${BRAND_NAME}`;

    let robotsMeta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    const hadMeta = Boolean(robotsMeta);
    const prevContent = robotsMeta?.content ?? '';

    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.name = 'robots';
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.content = 'noindex, nofollow';

    return () => {
      document.title = prevTitle;
      if (robotsMeta) {
        if (hadMeta) {
          robotsMeta.content = prevContent;
        } else {
          robotsMeta.remove();
        }
      }
    };
  }, []);

  useEffect(() => {
    if (preloadedEnvelope && preloadedEnvelope.token === token) {
      setEnvelope(preloadedEnvelope);
      setLoading(false);
      setNotFound(false);
      setStage('sealed');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    setStage('sealed');

    getEnvelopeByToken(token)
      .then((found) => {
        if (cancelled) return;
        if (!found || found.status !== 'active') {
          setNotFound(true);
          setEnvelope(null);
        } else {
          setEnvelope(found);
        }
      })
      .catch(() => {
        if (!cancelled) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, preloadedEnvelope]);

  const handleOpenEnvelope = () => {
    if (stage !== 'sealed') return;
    if (reducedMotion) {
      setStage('opened');
      return;
    }
    setStage('opening');
    setTimeout(() => {
      setStage('opened');
    }, 680);
  };

  const categoryLabel =
    AFFECTION_CATEGORIES.find((c) => c.id === envelope?.category)?.label ?? 'Carinho';

  const handleDownload = async () => {
    if (!envelope || downloading) return;
    setDownloading(true);
    try {
      const blob = await renderAffectionCardBlob({
        styleId: envelope.styleId,
        message: envelope.message,
        recipientName: envelope.recipientName,
        senderName: envelope.senderName,
        categoryLabel,
      });
      triggerBlobDownload(blob, 'conversa-divina-carinho.png');
    } finally {
      setDownloading(false);
    }
  };

  const handleSave = async () => {
    if (!envelope || savedFav) return;
    await saveFavoriteCard(currentUid, {
      category: categoryLabel,
      message: envelope.message,
      styleId: envelope.styleId,
      recipientName: envelope.recipientName,
      senderName: envelope.senderName,
      envelopeToken: envelope.token,
    });
    setSavedFav(true);
    onSavedFavorite();
  };

  return (
    <div className="min-h-[82vh] flex flex-col items-center justify-center px-4 py-12 pb-28 md:pb-16 relative overflow-hidden">
      {/* Subtle stained-glass halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[680px] h-[420px] rounded-full blur-3xl opacity-50"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(208,170,99,0.28) 0%, rgba(126,114,153,0.14) 55%, transparent 78%)',
        }}
      />

      <div className="relative w-full max-w-xl mx-auto">
        <div className="mb-8 flex justify-center">
          <button
            type="button"
            onClick={onBackToSanctuary}
            className="inline-flex items-center gap-2 text-xs text-[#5A6070] hover:text-[#18253F] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ir para o Conversa Divina</span>
          </button>
        </div>

        {loading && (
          <div className="sanctuary-paper rounded-2xl p-10 text-center border border-[#18253F]/10 animate-pulse">
            <div className="h-5 w-44 bg-[#EDE7DC] rounded mx-auto mb-4" />
            <div className="h-52 w-full bg-[#EDE7DC]/70 rounded-xl" />
          </div>
        )}

        {!loading && notFound && (
          <div className="sanctuary-paper rounded-2xl p-10 text-center border border-[#18253F]/10 space-y-4">
            <Mail className="w-7 h-7 text-[#B58E4F] mx-auto" aria-hidden="true" />
            <h1 className="font-serif text-3xl text-[#18253F]">
              Este envelope não foi encontrado
            </h1>
            <p className="text-sm text-[#5A6070] leading-relaxed">
              Verifique se o link foi copiado por completo ou crie um novo carinho para enviar a
              alguém especial.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={onCreateForSomeoneElse}
                className="px-5 py-2.5 rounded-lg bg-[#18253F] text-[#FCFBF8] text-sm font-medium hover:bg-[#223456] cursor-pointer"
              >
                Criar um carinho
              </button>
              <button
                type="button"
                onClick={onBackToSanctuary}
                className="px-5 py-2.5 rounded-lg border border-[#18253F]/18 text-sm font-medium text-[#18253F] hover:bg-[#EDE7DC]/60 cursor-pointer"
              >
                Entrar no santuário
              </button>
            </div>
          </div>
        )}

        {!loading && envelope && stage !== 'opened' && (
          <div className="text-center space-y-7">
            <div>
              <p className="text-xs text-[#7A5B26] font-medium tracking-wide mb-2">
                {BRAND_NAME}
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl text-[#18253F]">
                Deixei um carinho para você.
              </h1>
              {envelope.recipientName && (
                <p className="font-serif italic text-xl text-[#5A6070] mt-2">
                  Para {envelope.recipientName}
                </p>
              )}
            </div>

            {/* Interactive Sealed Paper Envelope */}
            <div className="relative max-w-md mx-auto pt-4" style={{ perspective: '1000px' }}>
              <div
                className="relative w-full aspect-[4/2.75] rounded-2xl sanctuary-paper border border-[#B58E4F]/35 shadow-xl overflow-hidden"
                style={{
                  background:
                    'linear-gradient(160deg, #FDFCF9 0%, #F5EFE4 55%, #EDE5D7 100%)',
                }}
              >
                {/* Inner rising letter peek — strictly hidden while sealed */}
                {stage === 'opening' && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ y: 24, opacity: 0 }}
                    animate={{ y: -38, opacity: 1 }}
                    transition={{ duration: reducedMotion ? 0 : 0.55, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-x-7 top-6 bottom-6 rounded-xl bg-[#FCFBF8] border border-[#18253F]/10 shadow-sm flex items-center justify-center px-6"
                  >
                    <p className="font-serif italic text-sm text-[#5A6070] line-clamp-2">
                      “{envelope.message}”
                    </p>
                  </motion.div>
                )}

                {/* Envelope side & bottom folds */}
                <svg
                  viewBox="0 0 400 275"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  <path d="M0 0L200 148L0 275V0Z" fill="#F2ECE0" fillOpacity="1" />
                  <path d="M400 0L200 148L400 275V0Z" fill="#EFE8DA" fillOpacity="1" />
                  <path d="M0 275L200 135L400 275H0Z" fill="#FAF6EE" />
                  <path
                    d="M0 275L200 135L400 275"
                    stroke="#B58E4F"
                    strokeOpacity="0.28"
                    strokeWidth="1.2"
                    fill="none"
                  />
                </svg>

                {/* Animated Top Flap */}
                <motion.div
                  aria-hidden="true"
                  initial={false}
                  animate={stage === 'opening' ? { rotateX: -165 } : { rotateX: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.6, ease: [0.16, 1, 0.3, 1] }}
                  style={{ transformOrigin: 'top center', transformStyle: 'preserve-3d' }}
                  className="absolute inset-x-0 top-0 h-[58%] pointer-events-none"
                >
                  <svg
                    viewBox="0 0 400 160"
                    preserveAspectRatio="none"
                    className="w-full h-full drop-shadow-sm"
                  >
                    <path d="M0 0H400L200 152L0 0Z" fill="#FCFBF8" />
                    <path
                      d="M0 0L200 152L400 0"
                      stroke="#B58E4F"
                      strokeOpacity="0.38"
                      strokeWidth="1.3"
                      fill="none"
                    />
                  </svg>
                </motion.div>

                {/* Wax-like gold seal */}
                <motion.div
                  aria-hidden="true"
                  animate={stage === 'opening' ? { scale: 0.7, opacity: 0 } : { scale: 1, opacity: 1 }}
                  transition={{ duration: reducedMotion ? 0 : 0.25 }}
                  className="absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-[#18253F] border-2 border-[#DFC18A] shadow-md flex items-center justify-center text-[#DFC18A]"
                >
                  <Sparkles className="w-5 h-5" />
                </motion.div>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={handleOpenEnvelope}
                className="sanctuary-btn-primary px-7 py-3.5 rounded-xl bg-[#18253F] text-[#FCFBF8] text-sm sm:text-base font-medium hover:bg-[#223456] cursor-pointer"
              >
                Abrir meu carinho
              </button>
              <p className="text-xs text-[#5A6070] mt-3">
                Não é necessário cadastro para abrir ou responder.
              </p>
            </div>
          </div>
        )}

        {!loading && envelope && stage === 'opened' && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
          >
            <div className="max-w-md mx-auto">
              <AffectionCardPreview
                styleId={envelope.styleId}
                message={envelope.message}
                recipientName={envelope.recipientName}
                senderName={envelope.senderName}
                categoryLabel={categoryLabel}
              />
            </div>

            {/* Post-open Actions */}
            <div className="max-w-md mx-auto space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onReplyWithAffection(envelope.senderName)}
                  className="sanctuary-btn-primary inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#18253F] text-[#FCFBF8] text-sm font-medium hover:bg-[#223456] cursor-pointer"
                >
                  <Reply className="w-4 h-4 text-[#DFC18A]" aria-hidden="true" />
                  <span>Mandar um carinho de volta</span>
                </button>

                <button
                  type="button"
                  onClick={onCreateForSomeoneElse}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-[#18253F]/20 bg-[#FCFBF8] text-[#18253F] text-sm font-medium hover:bg-[#EDE7DC]/70 transition-colors cursor-pointer"
                >
                  <span>Criar um para outra pessoa</span>
                </button>
              </div>

              <div className="flex items-center justify-center gap-5 pt-2 text-xs text-[#5A6070]">
                <button
                  type="button"
                  disabled={downloading}
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 hover:text-[#18253F] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{downloading ? 'Gerando imagem…' : 'Baixar cartão'}</span>
                </button>
                <span aria-hidden="true" className="text-[#18253F]/20">
                  ·
                </span>
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 hover:text-[#18253F] cursor-pointer"
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${savedFav ? 'fill-[#B58E4F] text-[#B58E4F]' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{savedFav ? 'Salvo em Meu cantinho' : 'Guardar nos favoritos'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
