import {
  Bookmark,
  Check,
  Copy,
  Download,
  ExternalLink,
  Link2,
  MailOpen,
  MessageCircle,
  Share2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  AFFECTION_CATEGORIES,
  CARD_STYLES,
  LIMITS,
} from '../constants/sanctuaryData';
import type {
  AffectionEnvelope,
  CardStyleId,
  EnvelopeCategoryId,
} from '../types/sanctuary';
import { renderAffectionCardBlob, triggerBlobDownload } from '../utils/cardCanvasRenderer';
import { buildEnvelopeUrl, buildWhatsAppShareUrl } from '../utils/sanctuaryLogic';
import { createAffectionEnvelope, saveFavoriteCard } from '../services/sanctuaryRepository';
import { AffectionCardPreview } from './AffectionCardPreview';

interface AffectionCardStudioProps {
  initialStyleId?: CardStyleId;
  initialRecipient?: string;
  currentUid: string | null;
  onOpenEnvelopeRoute: (token: string, envelopeData?: AffectionEnvelope) => void;
  onSavedFavorite: () => void;
}

export function AffectionCardStudio({
  initialStyleId = 'luz-amanhecer',
  initialRecipient = '',
  currentUid,
  onOpenEnvelopeRoute,
  onSavedFavorite,
}: AffectionCardStudioProps) {
  const [categoryId, setCategoryId] = useState<EnvelopeCategoryId>('lembrar');
  const [message, setMessage] = useState(AFFECTION_CATEGORIES[6].templates[0]);
  const [recipientName, setRecipientName] = useState(initialRecipient);
  const [senderName, setSenderName] = useState('');
  const [styleId, setStyleId] = useState<CardStyleId>(initialStyleId);

  const [createdEnvelope, setCreatedEnvelope] = useState<AffectionEnvelope | null>(null);
  const [creatingLink, setCreatingLink] = useState(false);
  const [exportingImage, setExportingImage] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedFav, setSavedFav] = useState(false);

  useEffect(() => {
    setStyleId(initialStyleId);
  }, [initialStyleId]);

  useEffect(() => {
    if (initialRecipient) setRecipientName(initialRecipient);
  }, [initialRecipient]);

  // Invalidate previously created link whenever card content changes so link always matches preview
  useEffect(() => {
    setCreatedEnvelope(null);
    setSavedFav(false);
  }, [categoryId, message, recipientName, senderName, styleId]);

  const activeCategory =
    AFFECTION_CATEGORIES.find((c) => c.id === categoryId) ?? AFFECTION_CATEGORIES[0];

  const ensureEnvelopeCreated = async (): Promise<AffectionEnvelope | null> => {
    setErrorMsg(null);
    if (!message.trim()) {
      setErrorMsg('Escreva ou escolha uma mensagem antes de compartilhar.');
      return null;
    }
    if (createdEnvelope) return createdEnvelope;

    setCreatingLink(true);
    try {
      const env = await createAffectionEnvelope({
        category: categoryId,
        message,
        recipientName,
        senderName,
        styleId,
      });
      setCreatedEnvelope(env);
      return env;
    } catch {
      setErrorMsg('Não foi possível preparar o link do envelope agora. Tente novamente.');
      return null;
    } finally {
      setCreatingLink(false);
    }
  };

  const handleCopyMessage = async () => {
    if (!message.trim()) {
      setErrorMsg('Escreva uma mensagem antes de copiar.');
      return;
    }
    try {
      const parts = [];
      if (recipientName.trim()) parts.push(`Para ${recipientName.trim()},`);
      parts.push(message.trim());
      if (senderName.trim()) parts.push(`— ${senderName.trim()}`);
      await navigator.clipboard.writeText(parts.join('\n\n'));
      setStatusNotice('Mensagem copiada para a área de transferência.');
    } catch {
      setErrorMsg('Não foi possível copiar automaticamente neste navegador.');
    }
  };

  const handleCopyLink = async () => {
    const env = await ensureEnvelopeCreated();
    if (!env) return;
    const url = buildEnvelopeUrl(env.token, window.location.origin);
    try {
      await navigator.clipboard.writeText(url);
      setStatusNotice('Link do envelope copiado com sucesso.');
    } catch {
      setStatusNotice(`Link pronto: ${url}`);
    }
  };

  const handleWhatsAppShare = async () => {
    const env = await ensureEnvelopeCreated();
    if (!env) return;
    const url = buildEnvelopeUrl(env.token, window.location.origin);
    const waHref = buildWhatsAppShareUrl(env.message, url, env.recipientName);
    setStatusNotice(
      'Link do WhatsApp preparado abaixo. Você escolhe o contato e confirma o envio diretamente no WhatsApp.',
    );
    // Use an anchor element click instead of window.open to remain iframe-safe
    const link = document.createElement('a');
    link.href = waHref;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadOrShareImage = async () => {
    if (!message.trim()) {
      setErrorMsg('Escreva uma mensagem antes de baixar o cartão.');
      return;
    }
    setExportingImage(true);
    setErrorMsg(null);
    try {
      const blob = await renderAffectionCardBlob({
        styleId,
        message,
        recipientName,
        senderName,
        categoryLabel: activeCategory.label,
      });

      const file = new File([blob], 'conversa-divina-carinho.png', { type: 'image/png' });
      const navWithShare = navigator as Navigator & {
        canShare?: (data?: ShareData) => boolean;
      };

      if (
        typeof navWithShare.share === 'function' &&
        typeof navWithShare.canShare === 'function' &&
        navWithShare.canShare({ files: [file] })
      ) {
        try {
          await navWithShare.share({
            files: [file],
            title: 'Um carinho do Conversa Divina',
            text: message.trim(),
          });
          setStatusNotice('Cartão pronto para compartilhamento.');
          return;
        } catch (err) {
          // User canceled native share sheet or browser rejected; fall back to clean download
          if (err instanceof Error && err.name === 'AbortError') return;
        }
      }

      triggerBlobDownload(blob, 'conversa-divina-carinho.png');
      setStatusNotice('Cartão em alta resolução baixado (PNG).');
    } catch {
      setErrorMsg('Não foi possível gerar a imagem do cartão neste navegador.');
    } finally {
      setExportingImage(false);
    }
  };

  const handlePreviewEnvelope = async () => {
    const env = await ensureEnvelopeCreated();
    if (!env) return;
    onOpenEnvelopeRoute(env.token, env);
  };

  const handleSaveFavorite = async () => {
    if (!message.trim()) return;
    try {
      const env = await ensureEnvelopeCreated();
      await saveFavoriteCard(currentUid, {
        category: activeCategory.label,
        message,
        styleId,
        recipientName,
        senderName,
        envelopeToken: env?.token ?? '',
      });
      setSavedFav(true);
      onSavedFavorite();
      setStatusNotice('Carinho salvo em Meu cantinho.');
    } catch {
      setErrorMsg('Não foi possível salvar nos favoritos agora.');
    }
  };

  const preparedEnvelopeUrl = createdEnvelope
    ? buildEnvelopeUrl(createdEnvelope.token, window.location.origin)
    : null;
  const preparedWhatsAppUrl =
    createdEnvelope && preparedEnvelopeUrl
      ? buildWhatsAppShareUrl(
          createdEnvelope.message,
          preparedEnvelopeUrl,
          createdEnvelope.recipientName,
        )
      : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-28 md:pb-20">
      <div className="max-w-2xl pb-8 border-b border-[#18253F]/10">
        <p className="text-xs text-[#7A5B26] font-medium mb-2">Enviar carinho</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#18253F] leading-[1.08] mb-3">
          Quem merece um carinho seu hoje?
        </h1>
        <p className="text-sm sm:text-base text-[#5A6070] leading-relaxed">
          Escolha uma mensagem ou escreva com suas próprias palavras. Cartões pessoais nunca entram
          no mural público.
        </p>
      </div>

      <div className="mt-9 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Customization Controls */}
        <div className="lg:col-span-7 space-y-8">
          {/* Categories */}
          <div>
            <span className="block text-xs font-medium text-[#18253F] mb-3">
              1. Escolha uma intenção
            </span>
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Categorias de carinho">
              {AFFECTION_CATEGORIES.map((cat) => {
                const active = cat.id === categoryId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setCategoryId(cat.id);
                      setMessage(cat.templates[0]);
                    }}
                    className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#18253F] text-[#FCFBF8]'
                        : 'bg-[#EDE7DC]/75 text-[#5A6070] hover:bg-[#EDE7DC] hover:text-[#18253F]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Curated Templates for selected category */}
          <div>
            <span className="block text-xs font-medium text-[#18253F] mb-2.5">
              2. Mensagens sugeridas em {activeCategory.label}
            </span>
            <div className="space-y-2.5">
              {activeCategory.templates.map((tpl, i) => {
                const isSelected = message.trim() === tpl.trim();
                return (
                  <button
                    key={`${activeCategory.id}-${i}`}
                    type="button"
                    onClick={() => setMessage(tpl)}
                    className={`w-full text-left p-4 rounded-xl border text-sm leading-relaxed transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#FCFBF8] border-[#B58E4F] text-[#18253F]'
                        : 'bg-[#FCFBF8]/65 border-[#18253F]/10 text-[#5A6070] hover:bg-[#FCFBF8] hover:text-[#18253F]'
                    }`}
                  >
                    “{tpl}”
                  </button>
                );
              })}
            </div>
          </div>

          {/* Message Editor + Recipient & Signature */}
          <div className="sanctuary-paper rounded-2xl p-6 border border-[#18253F]/10 space-y-5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="affection-message-editor"
                  className="text-xs font-medium text-[#18253F]"
                >
                  3. Personalize o texto do cartão
                </label>
                <span className="text-xs text-[#5A6070] tabular-nums">
                  {message.length}/{LIMITS.ENVELOPE_MESSAGE_MAX}
                </span>
              </div>
              <textarea
                id="affection-message-editor"
                rows={4}
                maxLength={LIMITS.ENVELOPE_MESSAGE_MAX}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-xl bg-[#F7F4EE]/80 border border-[#18253F]/12 px-4 py-3 text-[15px] text-[#1E2433] resize-none focus:bg-[#FCFBF8] focus:border-[#B58E4F]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="affection-recipient"
                  className="block text-xs font-medium text-[#18253F] mb-1.5"
                >
                  Nome do destinatário (opcional)
                </label>
                <input
                  id="affection-recipient"
                  type="text"
                  maxLength={LIMITS.RECIPIENT_NAME_MAX}
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Ex.: Mariana, Mãe, João"
                  className="w-full rounded-lg bg-[#F7F4EE]/80 border border-[#18253F]/12 px-3.5 py-2.5 text-sm text-[#1E2433] focus:bg-[#FCFBF8] focus:border-[#B58E4F]"
                />
              </div>

              <div>
                <label
                  htmlFor="affection-sender"
                  className="block text-xs font-medium text-[#18253F] mb-1.5"
                >
                  Sua assinatura (opcional)
                </label>
                <input
                  id="affection-sender"
                  type="text"
                  maxLength={LIMITS.SENDER_NAME_MAX}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Ex.: Com carinho, Pedro"
                  className="w-full rounded-lg bg-[#F7F4EE]/80 border border-[#18253F]/12 px-3.5 py-2.5 text-sm text-[#1E2433] focus:bg-[#FCFBF8] focus:border-[#B58E4F]"
                />
              </div>
            </div>
          </div>

          {/* 3 Visual Styles */}
          <div>
            <span className="block text-xs font-medium text-[#18253F] mb-3">
              4. Escolha o estilo visual
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Estilo visual do cartão">
              {CARD_STYLES.map((st) => {
                const selected = st.id === styleId;
                return (
                  <button
                    key={st.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setStyleId(st.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#FCFBF8] border-[#18253F] shadow-sm'
                        : 'bg-[#FCFBF8]/65 border-[#18253F]/12 hover:bg-[#FCFBF8]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={st.imageUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-11 h-14 rounded-lg object-cover shrink-0 border border-[#18253F]/10"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#18253F]">{st.name}</p>
                        <p className="text-[11px] text-[#5A6070] leading-snug mt-0.5 line-clamp-2">
                          {st.subtitle}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Live Preview + Share Actions */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
          <div className="max-w-sm mx-auto lg:max-w-none">
            <AffectionCardPreview
              styleId={styleId}
              message={message}
              recipientName={recipientName}
              senderName={senderName}
              categoryLabel={activeCategory.label}
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-[#FAF2F4] border border-[#A66A77]/25 text-xs sm:text-sm text-[#7A424E]"
            >
              {errorMsg}
            </div>
          )}

          {statusNotice && (
            <div
              role="status"
              className="p-3.5 rounded-xl bg-[#F1F6F2] border border-[#5A7A64]/20 text-xs sm:text-sm text-[#3B5944] flex items-center gap-2"
            >
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{statusNotice}</span>
            </div>
          )}

          {/* Primary & Secondary Share Actions */}
          <div className="sanctuary-paper rounded-2xl p-5 border border-[#18253F]/10 space-y-3">
            <button
              type="button"
              disabled={creatingLink}
              onClick={handleWhatsAppShare}
              className="sanctuary-btn-primary w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#18253F] text-[#FCFBF8] text-sm font-medium hover:bg-[#223456] disabled:opacity-60 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-[#DFC18A]" aria-hidden="true" />
              <span>{creatingLink ? 'Preparando envelope…' : 'Enviar pelo WhatsApp'}</span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                disabled={exportingImage}
                onClick={handleDownloadOrShareImage}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-[#18253F]/16 bg-[#FCFBF8] text-xs font-medium text-[#18253F] hover:bg-[#EDE7DC]/70 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{exportingImage ? 'Gerando…' : 'Baixar cartão'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyMessage}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-[#18253F]/16 bg-[#FCFBF8] text-xs font-medium text-[#18253F] hover:bg-[#EDE7DC]/70 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copiar mensagem</span>
              </button>

              <button
                type="button"
                disabled={creatingLink}
                onClick={handleCopyLink}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-[#18253F]/16 bg-[#FCFBF8] text-xs font-medium text-[#18253F] hover:bg-[#EDE7DC]/70 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copiar link</span>
              </button>
            </div>

            <div className="pt-2 border-t border-[#18253F]/8 flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                disabled={creatingLink}
                onClick={handlePreviewEnvelope}
                className="inline-flex items-center gap-1.5 font-medium text-[#18253F] hover:text-[#B58E4F] transition-colors cursor-pointer"
              >
                <MailOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Abrir envelope digital</span>
              </button>

              <button
                type="button"
                onClick={handleSaveFavorite}
                className="inline-flex items-center gap-1.5 font-medium text-[#5A6070] hover:text-[#18253F] transition-colors cursor-pointer"
              >
                <Bookmark
                  className={`w-3.5 h-3.5 ${savedFav ? 'fill-[#B58E4F] text-[#B58E4F]' : ''}`}
                  aria-hidden="true"
                />
                <span>{savedFav ? 'Salvo em Meu cantinho' : 'Guardar nos favoritos'}</span>
              </button>
            </div>

            {preparedEnvelopeUrl && (
              <div className="p-3 rounded-xl bg-[#F7F4EE] border border-[#18253F]/10 space-y-2 text-xs">
                <p className="font-medium text-[#18253F]">Link do envelope criado:</p>
                <p className="text-[#5A6070] break-all font-mono text-[11px]">
                  {preparedEnvelopeUrl}
                </p>
                {preparedWhatsAppUrl && (
                  <a
                    href={preparedWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#7A5B26] font-medium hover:underline"
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Abrir link no WhatsApp</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}

            <p className="text-[11px] text-[#5A6070] leading-relaxed pt-1">
              <strong>Sobre o link compartilhável:</strong> Qualquer pessoa com este link poderá
              abrir o carinho. Os envelopes não são indexados em buscadores e não aparecem no mural.
              No WhatsApp, você escolhe o contato e confirma o envio.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
