import { ArrowUp, Compass, Plus, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { FEELING_LIST, FEELINGS } from '../constants/sanctuaryData';
import type { LetterItem, MuralFilter } from '../types/sanctuary';
import {
  computeRecentFeelingsSummary,
  filterMuralLetters,
  formatRelativeTimePtBr,
} from '../utils/sanctuaryLogic';
import { FeelingIcon } from './FeelingIcon';

interface MuralViewProps {
  realLetters: LetterItem[];
  exampleLetters: LetterItem[];
  loading: boolean;
  error: string | null;
  activeFilter: MuralFilter;
  onFilterChange: (filter: MuralFilter) => void;
  pendingNewCount: number;
  onApplyPendingNew: () => void;
  onOpenLetter: (letter: LetterItem) => void;
  onFindHeartToComfort: () => void;
  onOpenPublish: () => void;
  reducedMotion: boolean;
}

const FILTER_OPTIONS: { id: MuralFilter; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'grato', label: 'Gratidão' },
  { id: 'ansioso', label: 'Ansiedade' },
  { id: 'desanimado', label: 'Desânimo' },
  { id: 'saudade', label: 'Saudade' },
  { id: 'coragem', label: 'Coragem' },
  { id: 'sem-acolhimento', label: 'Ainda sem acolhimento' },
];

export function MuralView({
  realLetters,
  exampleLetters,
  loading,
  error,
  activeFilter,
  onFilterChange,
  pendingNewCount,
  onApplyPendingNew,
  onOpenLetter,
  onFindHeartToComfort,
  onOpenPublish,
  reducedMotion,
}: MuralViewProps) {
  const filteredReal = filterMuralLetters(realLetters, activeFilter);
  const filteredExamples = filterMuralLetters(exampleLetters, activeFilter);
  const recentSummary = computeRecentFeelingsSummary(realLetters, Date.now(), 24);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-28 md:pb-20">
      {/* Header & Featured Action */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#18253F]/10">
        <div className="max-w-2xl">
          <p className="text-xs text-[#7A5B26] font-medium mb-2">Mural dos corações</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#18253F] leading-[1.08] mb-3">
            Cada carta guarda um tempo humano
          </h1>
          <p className="text-sm sm:text-base text-[#5A6070] leading-relaxed">
            Leia com calma, sem pressa e sem curtidas. Quando sentir no coração, ofereça uma
            palavra sincera de conforto a alguém.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onFindHeartToComfort}
            className="sanctuary-btn-primary inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#18253F] text-[#FCFBF8] text-sm font-medium hover:bg-[#223456] whitespace-nowrap cursor-pointer"
          >
            <Compass className="w-4 h-4 text-[#DFC18A]" aria-hidden="true" />
            <span>Encontre um coração para acolher</span>
          </button>
          <button
            type="button"
            onClick={onOpenPublish}
            className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg border border-[#18253F]/18 bg-[#FCFBF8] text-[#18253F] text-sm font-medium hover:bg-[#EDE7DC]/60 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Nova carta</span>
          </button>
        </div>
      </div>

      {/* Real 24-hour aggregated feelings summary — only rendered when real Firestore data exists */}
      {recentSummary && (
        <section
          aria-label="Resumo agregado dos sentimentos"
          className="mt-6 px-5 py-4 rounded-2xl bg-[#FCFBF8] border border-[#18253F]/8 flex flex-col md:flex-row md:items-center justify-between gap-3"
        >
          <div className="text-xs sm:text-sm text-[#18253F]">
            <span className="font-medium">{recentSummary.windowLabel}</span>
            <span aria-hidden="true" className="mx-2 text-[#18253F]/25">
              ·
            </span>
            <span className="text-[#5A6070] tabular-nums">
              {recentSummary.totalLetters}{' '}
              {recentSummary.totalLetters === 1 ? 'carta publicada' : 'cartas publicadas'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#5A6070]">
            {FEELING_LIST.filter((f) => recentSummary.counts[f.id] > 0).map((f) => (
              <span key={f.id} className="inline-flex items-center gap-1.5 tabular-nums">
                <span style={{ color: f.textHex }}>
                  <FeelingIcon feeling={f.id} className="w-3.5 h-3.5" />
                </span>
                <span>
                  {f.filterLabel}: <strong className="font-medium text-[#18253F]">{recentSummary.counts[f.id]}</strong>
                </span>
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Filter Controls */}
      <div className="mt-7 flex items-center gap-2 overflow-x-auto pb-2 -mx-1 px-1" role="tablist" aria-label="Filtrar cartas do mural">
        {FILTER_OPTIONS.map((opt) => {
          const isActive = activeFilter === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onFilterChange(opt.id)}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#18253F] text-[#FCFBF8]'
                  : 'bg-[#EDE7DC]/70 text-[#5A6070] hover:bg-[#EDE7DC] hover:text-[#18253F]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Non-shifting New Letters Notification */}
      {pendingNewCount > 0 && (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={onApplyPendingNew}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FCFBF8] border border-[#B58E4F]/50 text-xs sm:text-sm font-medium text-[#18253F] shadow-sm hover:bg-[#FAF5EB] transition-colors cursor-pointer"
          >
            <ArrowUp className="w-4 h-4 text-[#B58E4F]" aria-hidden="true" />
            <span>
              Há novas cartas ({pendingNewCount})
            </span>
          </button>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="mt-6 p-5 rounded-2xl bg-[#FAF2F4] border border-[#A66A77]/25 text-sm text-[#7A424E]">
          Não foi possível atualizar o mural agora ({error}). As cartas já carregadas continuam
          disponíveis abaixo.
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true" aria-label="Carregando cartas do mural">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="sanctuary-paper rounded-2xl p-6 border border-[#18253F]/8 animate-pulse"
            >
              <div className="h-3.5 w-24 bg-[#EDE7DC] rounded mb-5" />
              <div className="space-y-2.5 mb-6">
                <div className="h-4 w-full bg-[#EDE7DC] rounded" />
                <div className="h-4 w-5/6 bg-[#EDE7DC] rounded" />
                <div className="h-4 w-2/3 bg-[#EDE7DC] rounded" />
              </div>
              <div className="h-3 w-32 bg-[#EDE7DC] rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Real Community Letters (Organic masonry columns on desktop, single-column on mobile) */}
      {!loading && filteredReal.length > 0 && (
        <section aria-label="Cartas da comunidade" className="mt-8">
          <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
            {filteredReal.map((letter, idx) => (
              <MuralLetterCard
                key={letter.id}
                letter={letter}
                index={idx}
                onOpen={onOpenLetter}
                reducedMotion={reducedMotion}
              />
            ))}
          </div>
        </section>
      )}

      {/* Empty State for Real Letters with Filter */}
      {!loading && filteredReal.length === 0 && filteredExamples.length === 0 && (
        <div className="mt-10 sanctuary-paper rounded-2xl p-10 text-center border border-[#18253F]/8 max-w-xl mx-auto">
          <Sparkles className="w-6 h-6 text-[#B58E4F] mx-auto mb-3" aria-hidden="true" />
          <h2 className="font-serif text-2xl text-[#18253F] mb-2">
            Nenhuma carta neste filtro agora
          </h2>
          <p className="text-sm text-[#5A6070] leading-relaxed mb-6">
            Você pode mudar o filtro para ler outros corações ou deixar a primeira carta sobre o
            que está sentindo hoje.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onFilterChange('todos')}
              className="px-4 py-2 rounded-lg border border-[#18253F]/20 text-sm font-medium text-[#18253F] hover:bg-[#EDE7DC]/60 cursor-pointer"
            >
              Ver todas as cartas
            </button>
            <button
              type="button"
              onClick={onOpenPublish}
              className="px-4 py-2 rounded-lg bg-[#18253F] text-[#FCFBF8] text-sm font-medium hover:bg-[#223456] cursor-pointer"
            >
              Deixar minha carta
            </button>
          </div>
        </div>
      )}

      {/* Clearly Separated Demonstration Letters ("Carta de exemplo") */}
      {!loading && filteredExamples.length > 0 && (
        <section
          aria-label="Cartas de exemplo para demonstração"
          className={filteredReal.length > 0 ? 'mt-16 pt-12 border-t border-[#18253F]/10' : 'mt-10'}
        >
          <div className="mb-6">
            <p className="text-xs font-medium text-[#7A5B26] mb-1">
              Cartas de exemplo · Demonstração do espaço
            </p>
            <p className="text-sm text-[#5A6070]">
              {filteredReal.length === 0
                ? 'As cartas abaixo são exemplos ilustrativos separados dos registros reais. Quando você publicar uma carta, ela aparecerá acima no mural real.'
                : 'Separadas das cartas reais da comunidade para ilustrar o acolhimento no santuário.'}
            </p>
          </div>

          <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
            {filteredExamples.map((letter, idx) => (
              <MuralLetterCard
                key={letter.id}
                letter={letter}
                index={idx}
                onOpen={onOpenLetter}
                reducedMotion={reducedMotion}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

interface MuralLetterCardProps {
  letter: LetterItem;
  index: number;
  onOpen: (letter: LetterItem) => void;
  reducedMotion: boolean;
}

function MuralLetterCard({ letter, index, onOpen, reducedMotion }: MuralLetterCardProps) {
  const meta = FEELINGS[letter.feeling];
  const waitingComfort = letter.comfortCount === 0 && letter.repliesOpen;

  return (
    <motion.article
      initial={reducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.25) }}
      className="break-inside-avoid sanctuary-paper letter-card-surface rounded-2xl p-6 border border-[#18253F]/10"
      style={{
        backgroundImage: `linear-gradient(180deg, ${meta.softBgHex} 0%, #FCFBF8 36%)`,
      }}
    >
      {/* Top quiet unboxed metadata line (Zero-Pill Discipline) */}
      <div className="flex items-center justify-between gap-2 text-xs text-[#5A6070] mb-4">
        <span
          className="inline-flex items-center gap-1.5 font-medium"
          style={{ color: meta.textHex }}
        >
          <FeelingIcon feeling={letter.feeling} className="w-3.5 h-3.5" />
          <span>{meta.label}</span>
        </span>
        <span className="text-[#5A6070]">
          {letter.isExample ? 'Carta de exemplo' : formatRelativeTimePtBr(letter.createdAtMs)}
        </span>
      </div>

      {/* Letter body */}
      <p className="font-serif text-[21px] sm:text-[22px] leading-[1.46] text-[#1E2433] whitespace-pre-line break-words">
        {letter.message
          ? letter.message
          : `Estou passando por um momento em que me sinto ${meta.label.toLowerCase()}.`}
      </p>

      {/* Author & discreet comfort waiting status */}
      <div className="mt-5 pt-4 border-t border-[#18253F]/8">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5A6070]">
          <span className="font-medium text-[#18253F]">{letter.authorName}</span>
          <span aria-hidden="true">·</span>
          {waitingComfort ? (
            <span className="text-[#7A5B26] font-medium">Ainda espera acolhimento</span>
          ) : !letter.repliesOpen ? (
            <span>Respostas encerradas</span>
          ) : (
            <span className="tabular-nums">
              {letter.comfortCount}{' '}
              {letter.comfortCount === 1 ? 'palavra de conforto' : 'palavras de conforto'}
            </span>
          )}
        </div>

        <div className="mt-4">
          <button
            type="button"
            onClick={() => onOpen(letter)}
            className="w-full py-2.5 px-4 rounded-lg border border-[#18253F]/14 bg-[#FCFBF8] hover:bg-[#18253F] hover:text-[#FCFBF8] hover:border-[#18253F] text-xs sm:text-sm font-medium text-[#18253F] transition-colors cursor-pointer"
          >
            {letter.repliesOpen ? 'Deixar uma palavra de conforto' : 'Ler carta'}
          </button>
        </div>
      </div>
    </motion.article>
  );
}
