import { ArrowRight, Sparkles, Volume2, VolumeX, EyeOff, Eye, HeartHandshake } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import {
  BRAND_TAGLINE,
  CARD_STYLES,
  FEELING_LIST,
  FEELINGS,
  SANCTUARY_HERO_IMAGE,
} from '../constants/sanctuaryData';
import type { CardStyleId, FeelingId, LetterItem } from '../types/sanctuary';
import { formatRelativeTimePtBr } from '../utils/sanctuaryLogic';
import { FeelingIcon } from './FeelingIcon';
import { SanctuaryAtmosphere } from './SanctuaryAtmosphere';

interface HomeSanctuaryProps {
  selectedFeeling: FeelingId;
  onSelectFeeling: (feeling: FeelingId) => void;
  quickDraft: string;
  onQuickDraftChange: (value: string) => void;
  onStartPublish: (feeling: FeelingId, draft: string) => void;
  onComfortSomeone: () => void;
  onOpenMural: () => void;
  onOpenLetter: (letter: LetterItem) => void;
  onOpenAffectionStudio: (styleId?: CardStyleId) => void;
  previewLetters: LetterItem[];
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  ambientSoundOn: boolean;
  onToggleAmbientSound: () => void;
  onOpenCrisisSupport: () => void;
}

export function HomeSanctuary({
  selectedFeeling,
  onSelectFeeling,
  quickDraft,
  onQuickDraftChange,
  onStartPublish,
  onComfortSomeone,
  onOpenMural,
  onOpenLetter,
  onOpenAffectionStudio,
  previewLetters,
  reducedMotion,
  onToggleReducedMotion,
  ambientSoundOn,
  onToggleAmbientSound,
  onOpenCrisisSupport,
}: HomeSanctuaryProps) {
  const [heroScrollOffset, setHeroScrollOffset] = useState(0);
  const currentFeeling = FEELINGS[selectedFeeling];

  // Subtle architectural backdrop parallax ONLY (never applied to text, never hijacks native scroll)
  useEffect(() => {
    if (reducedMotion) {
      setHeroScrollOffset(0);
      return;
    }
    let ticking = false;
    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const y = Math.min(window.scrollY, 520);
        setHeroScrollOffset(Math.round(y * 0.08));
        ticking = false;
      });
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [reducedMotion]);

  return (
    <div className="pb-24 md:pb-16">
      {/* 1. ENTRADA NO SANTUÁRIO */}
      <section className="relative overflow-hidden border-b border-[#18253F]/8">
        {/* Layered architectural photograph with gentle parallax + soft ivory scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 overflow-hidden"
        >
          <img
            src={SANCTUARY_HERO_IMAGE}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-[112%] object-cover object-center opacity-38 transition-transform duration-300 ease-out"
            style={{
              transform: reducedMotion ? 'none' : `translate3d(0, ${heroScrollOffset}px, 0) scale(1.03)`,
            }}
          />
          <div
            className="absolute inset-0 transition-colors duration-700"
            style={{
              background: `linear-gradient(180deg, rgba(247,244,238,0.74) 0%, rgba(247,244,238,0.64) 48%, rgba(247,244,238,0.97) 100%)`,
            }}
          />
          {/* Subtle architectural arch SVG silhouette in background layer */}
          <svg
            viewBox="0 0 1200 680"
            fill="none"
            className="hidden lg:block absolute inset-x-0 top-0 w-full h-full opacity-35"
            style={{
              transform: reducedMotion ? 'none' : `translate3d(0, ${Math.round(heroScrollOffset * 0.5)}px, 0)`,
            }}
          >
            <path
              d="M280 680V290C280 124 422 24 600 24C778 24 920 124 920 290V680"
              stroke={currentFeeling.accentHex}
              strokeOpacity="0.28"
              strokeWidth="1.2"
            />
            <path
              d="M360 680V310C360 176 468 96 600 96C732 96 840 176 840 310V680"
              stroke="#18253F"
              strokeOpacity="0.10"
              strokeWidth="1"
            />
          </svg>
        </div>

        <SanctuaryAtmosphere activeFeeling={selectedFeeling} reducedMotion={reducedMotion} />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-14 sm:pt-16 sm:pb-20">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="text-center max-w-3xl mx-auto"
          >
            <p className="text-xs sm:text-sm text-[#7A5B26] font-medium tracking-wide mb-4">
              {BRAND_TAGLINE}
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-medium text-[#18253F] leading-[1.08] tracking-tight mb-4">
              Como está seu coração agora?
            </h1>
            <p className="text-base sm:text-lg text-[#5A6070] leading-relaxed max-w-xl mx-auto [text-wrap:balance]">
              Você pode deixar o que está sentindo ou oferecer uma palavra a alguém.
            </p>
          </motion.div>

          {/* Interactive Feeling Selectors + Optional Letter Reflection Box */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="mt-9 sm:mt-11 max-w-3xl mx-auto"
          >
            <div
              role="radiogroup"
              aria-label="Selecione como está seu coração agora"
              className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3"
            >
              {FEELING_LIST.map((item) => {
                const isSelected = selectedFeeling === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => onSelectFeeling(item.id)}
                    className={`group flex flex-col items-center justify-center gap-2 px-3 py-3.5 rounded-xl border text-center transition-all duration-200 min-h-[76px] cursor-pointer ${
                      isSelected
                        ? 'bg-[#FCFBF8] shadow-sm'
                        : 'bg-[#FCFBF8]/70 border-[#18253F]/10 hover:bg-[#FCFBF8] hover:border-[#18253F]/20'
                    }`}
                    style={
                      isSelected
                        ? {
                            borderColor: item.accentHex,
                            boxShadow: `0 10px 26px -14px ${item.accentHex}`,
                          }
                        : undefined
                    }
                  >
                    <span
                      className="w-8 h-8 rounded-full flex items-center justify-center transition-colors duration-300"
                      style={{
                        backgroundColor: isSelected ? item.softBgHex : 'rgba(24, 37, 63, 0.05)',
                        color: isSelected ? item.textHex : '#5A6070',
                      }}
                    >
                      <FeelingIcon feeling={item.id} className="w-4 h-4" />
                    </span>
                    <span
                      className="text-xs sm:text-[13px] font-medium leading-snug"
                      style={{ color: isSelected ? '#18253F' : '#5A6070' }}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Paper reflection card reacting gently to the chosen feeling */}
            <div
              className="mt-5 sanctuary-paper rounded-2xl p-5 sm:p-7 border transition-colors duration-500"
              style={{ borderColor: currentFeeling.borderHex }}
            >
              <div className="flex items-center justify-between gap-4 mb-3">
                <label
                  htmlFor="home-quick-reflection"
                  className="text-sm font-medium text-[#18253F] flex items-center gap-2"
                >
                  <span style={{ color: currentFeeling.textHex }}>
                    <FeelingIcon feeling={selectedFeeling} className="w-4 h-4" />
                  </span>
                  <span>
                    Sentindo-se <strong className="font-semibold">{currentFeeling.label.toLowerCase()}</strong>
                  </span>
                </label>
                <span className="text-xs text-[#5A6070]">Opcional</span>
              </div>

              <textarea
                id="home-quick-reflection"
                rows={3}
                maxLength={500}
                value={quickDraft}
                onChange={(e) => onQuickDraftChange(e.target.value)}
                placeholder={currentFeeling.shortPrompt}
                className="w-full rounded-xl bg-[#F7F4EE]/75 border border-[#18253F]/10 px-4 py-3 text-[15px] text-[#1E2433] placeholder:text-[#5A6070]/70 resize-none focus:bg-[#FCFBF8] focus:border-[#B58E4F] transition-colors"
              />

              <div className="mt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onStartPublish(selectedFeeling, quickDraft)}
                    className="sanctuary-btn-primary px-5 py-2.5 rounded-lg bg-[#18253F] text-[#FCFBF8] text-sm font-medium hover:bg-[#223456] whitespace-nowrap cursor-pointer"
                  >
                    Deixar minha carta
                  </button>
                  <button
                    type="button"
                    onClick={onComfortSomeone}
                    className="px-5 py-2.5 rounded-lg border border-[#18253F]/20 bg-transparent text-[#18253F] text-sm font-medium hover:bg-[#EDE7DC]/70 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Acolher alguém
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onOpenCrisisSupport}
                  className="text-xs text-[#5A6070] hover:text-[#18253F] underline underline-offset-4 self-start sm:self-center cursor-pointer"
                >
                  Precisa de apoio urgente?
                </button>
              </div>
            </div>

            {/* Quiet Sanctuary Controls: Ambient Sound (OFF by default) & Reduced Motion */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-[#5A6070]">
              <button
                type="button"
                aria-pressed={ambientSoundOn}
                onClick={onToggleAmbientSound}
                className="inline-flex items-center gap-2 py-1.5 px-2.5 rounded-md hover:bg-[#EDE7DC]/70 hover:text-[#18253F] transition-colors cursor-pointer"
              >
                {ambientSoundOn ? (
                  <Volume2 className="w-3.5 h-3.5 text-[#B58E4F]" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>Som do ambiente: {ambientSoundOn ? 'Ligado' : 'Desligado'}</span>
              </button>

              <span aria-hidden="true" className="hidden sm:inline text-[#18253F]/20">
                ·
              </span>

              <button
                type="button"
                aria-pressed={reducedMotion}
                onClick={onToggleReducedMotion}
                className="inline-flex items-center gap-2 py-1.5 px-2.5 rounded-md hover:bg-[#EDE7DC]/70 hover:text-[#18253F] transition-colors cursor-pointer"
              >
                {reducedMotion ? (
                  <EyeOff className="w-3.5 h-3.5 text-[#B58E4F]" aria-hidden="true" />
                ) : (
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{reducedMotion ? 'Movimento reduzido ativo' : 'Reduzir movimento'}</span>
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. PRÉVIA DO MURAL DOS CORAÇÕES */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#18253F]/10">
          <div>
            <p className="text-xs text-[#7A5B26] font-medium mb-1.5">Mural dos corações</p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#18253F] leading-tight">
              Cartas esperando uma palavra gentil
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenMural}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#18253F] hover:text-[#B58E4F] transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            <span>Explorar todo o mural</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {previewLetters.slice(0, 3).map((letter, idx) => {
            const meta = FEELINGS[letter.feeling];
            return (
              <motion.article
                key={letter.id}
                initial={reducedMotion ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                className="sanctuary-paper letter-card-surface rounded-2xl p-6 border border-[#18253F]/8 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#5A6070] mb-4">
                    <span
                      className="inline-flex items-center gap-1.5 font-medium"
                      style={{ color: meta.textHex }}
                    >
                      <FeelingIcon feeling={letter.feeling} className="w-3.5 h-3.5" />
                      {meta.label}
                    </span>
                    <span>
                      {letter.isExample ? 'Carta de exemplo' : formatRelativeTimePtBr(letter.createdAtMs)}
                    </span>
                  </div>

                  <p className="font-serif text-[21px] leading-[1.45] text-[#1E2433] mb-5">
                    {letter.message
                      ? `“${letter.message}”`
                      : `“Hoje meu coração está ${meta.label.toLowerCase()}.”`}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#18253F]/8 flex items-center justify-between gap-3">
                  <div className="text-xs text-[#5A6070] min-w-0">
                    <p className="font-medium text-[#18253F] truncate">{letter.authorName}</p>
                    <p className="mt-0.5">
                      {letter.comfortCount === 0
                        ? 'Aguardando acolhimento'
                        : `${letter.comfortCount} ${letter.comfortCount === 1 ? 'acolhimento' : 'acolhimentos'}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenLetter(letter)}
                    className="text-xs font-medium text-[#18253F] hover:text-[#B58E4F] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Deixar conforto
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* 3. QUEM MERECE UM CARINHO SEU HOJE? */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-24">
        <div className="rounded-3xl bg-[#18253F] text-[#FCFBF8] overflow-hidden relative">
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-30 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at 20% 10%, rgba(208,170,99,0.45), transparent 55%), radial-gradient(ellipse at 85% 90%, rgba(143,130,168,0.35), transparent 55%)',
            }}
          />

          <div className="relative p-7 sm:p-12 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <p className="text-xs text-[#DFC18A] font-medium tracking-wide mb-3">
                Carinho para enviar
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] leading-[1.12] text-[#FCFBF8] mb-4">
                Quem merece um carinho seu hoje?
              </h2>
              <p className="text-sm sm:text-base text-[#D6D9E4] leading-relaxed mb-7">
                Escolha uma mensagem delicada, personalize com o nome de alguém especial e envie
                como um envelope digital para abrir com calma — ou baixe o cartão em alta
                resolução para compartilhar pelo WhatsApp.
              </p>
              <button
                type="button"
                onClick={() => onOpenAffectionStudio()}
                className="sanctuary-btn-primary inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-[#DFC18A] text-[#18253F] text-sm font-semibold hover:bg-[#E7CFA0] cursor-pointer"
              >
                <span>Criar cartão de carinho</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {CARD_STYLES.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => onOpenAffectionStudio(style.id)}
                  className="group text-left rounded-2xl overflow-hidden border border-white/15 bg-[#111B30] hover:border-[#DFC18A]/70 transition-all duration-300 cursor-pointer focus-visible:outline-[#DFC18A]"
                >
                  <div className="relative aspect-[3/4] overflow-hidden">
                    <img
                      src={style.imageUrl}
                      alt={style.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover scale-110 group-hover:scale-115 transition-transform duration-500"
                    />
                    <div
                      className="absolute inset-0 flex flex-col justify-between p-4"
                      style={{ backgroundColor: style.panelScrim }}
                    >
                      <span
                        className="text-[11px] font-medium"
                        style={{ color: style.accentColor }}
                      >
                        Estilo
                      </span>
                      <div>
                        <p
                          className="font-serif text-lg leading-snug"
                          style={{ color: style.textColor }}
                        >
                          {style.name}
                        </p>
                        <p
                          className="text-[11px] mt-1 leading-snug opacity-85"
                          style={{ color: style.mutedColor }}
                        >
                          Escolher este papel
                        </p>
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. ÁREA FUTURA PREPARADA (SEM ANÚNCIOS E SEM CHECKOUT FICTÍCIO) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
        <div className="border-t border-[#18253F]/10 pt-12">
          <div className="max-w-2xl mb-8">
            <p className="text-xs text-[#7A5B26] font-medium mb-2">Sem anúncios no mural ou no diário</p>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#18253F]">
              Um espaço pensado para permanecer silencioso e sustentável
            </h2>
            <p className="text-sm text-[#5A6070] leading-relaxed mt-2">
              O acolhimento, o mural e o seu diário de gratidão permanecem livres de anúncios.
              Em edições futuras, planejamos oferecer recursos opcionais de papelaria digital:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                title: 'Coleções de cartões',
                desc: 'Séries sazonais ilustradas para datas especiais, luto, gratidão e recomeços.',
              },
              {
                title: 'Diário de gratidão para imprimir',
                desc: 'Caderno editorial diagramado a partir das suas reflexões privadas em PDF.',
              },
              {
                title: 'Personalização especial',
                desc: 'Novas combinações de papéis artesanais, caligrafias e selos para envelopes.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="p-6 rounded-2xl bg-[#FCFBF8] border border-[#18253F]/8"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="font-serif text-xl text-[#18253F]">{item.title}</h3>
                  <Sparkles className="w-4 h-4 text-[#B58E4F]/70 shrink-0" aria-hidden="true" />
                </div>
                <p className="text-sm text-[#5A6070] leading-relaxed mb-3">{item.desc}</p>
                <p className="text-xs text-[#7A5B26]">Em planejamento — ainda indisponível</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 mt-12 border-t border-[#18253F]/8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#5A6070]">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-4 h-4 text-[#B58E4F]" aria-hidden="true" />
            <span>Conversa Divina · conversadivina.com · Espaço de acolhimento humano</span>
          </div>
          <button
            type="button"
            onClick={onOpenCrisisSupport}
            className="text-left sm:text-right hover:text-[#18253F] underline underline-offset-4 cursor-pointer"
          >
            Apoio em momentos de crise (CVV 188)
          </button>
        </div>
      </footer>
    </div>
  );
}
