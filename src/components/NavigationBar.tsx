import { BookHeart, Compass, HeartHandshake, Mail } from 'lucide-react';
import { BRAND_NAME } from '../constants/sanctuaryData';
import type { AppSection } from '../types/sanctuary';

interface NavigationBarProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onOpenPublish: () => void;
}

const NAV_ITEMS: { id: Exclude<AppSection, 'envelope'>; label: string; shortLabel: string }[] = [
  { id: 'inicio', label: 'Início', shortLabel: 'Início' },
  { id: 'mural', label: 'Mural dos corações', shortLabel: 'Mural' },
  { id: 'carinho', label: 'Enviar carinho', shortLabel: 'Carinho' },
  { id: 'cantinho', label: 'Meu cantinho', shortLabel: 'Cantinho' },
];

export function NavigationBar({
  activeSection,
  onNavigate,
  onOpenPublish,
}: NavigationBarProps) {
  return (
    <>
      {/* Desktop & Mobile Top Header — Strict 3-Zone Contract */}
      <header className="sticky top-0 z-40 bg-[#F7F4EE]/90 backdrop-blur-md border-b border-[#18253F]/8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#inicio"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('inicio');
            }}
            className="font-serif text-xl sm:text-2xl font-medium tracking-tight text-[#18253F] whitespace-nowrap shrink-0 hover:text-[#B58E4F] transition-colors"
          >
            {BRAND_NAME}
          </a>

          {/* Zone 2: Clean single-line text navigation links (desktop) */}
          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5A6070]"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(item.id);
                  }}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'text-[#18253F] after:absolute after:left-0 after:right-0 after:-bottom-1 after:h-[1.5px] after:bg-[#B58E4F]'
                      : 'hover:text-[#18253F]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Single primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={onOpenPublish}
              className="sanctuary-btn-primary px-4 py-2 text-xs sm:text-sm font-medium rounded-lg bg-[#18253F] text-[#FCFBF8] hover:bg-[#223456] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Deixar minha carta
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Bottom Navigation (<= 15% viewport height cap: 60px) */}
      <nav
        aria-label="Navegação móvel"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FCFBF8]/95 backdrop-blur-md border-t border-[#18253F]/10 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-15">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onNavigate(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] text-[11px] font-medium transition-colors cursor-pointer ${
                  isActive ? 'text-[#18253F]' : 'text-[#5A6070]'
                }`}
              >
                {item.id === 'inicio' && (
                  <Compass
                    className={`w-4 h-4 ${isActive ? 'text-[#B58E4F]' : 'text-[#5A6070]'}`}
                    aria-hidden="true"
                  />
                )}
                {item.id === 'mural' && (
                  <HeartHandshake
                    className={`w-4 h-4 ${isActive ? 'text-[#B58E4F]' : 'text-[#5A6070]'}`}
                    aria-hidden="true"
                  />
                )}
                {item.id === 'carinho' && (
                  <Mail
                    className={`w-4 h-4 ${isActive ? 'text-[#B58E4F]' : 'text-[#5A6070]'}`}
                    aria-hidden="true"
                  />
                )}
                {item.id === 'cantinho' && (
                  <BookHeart
                    className={`w-4 h-4 ${isActive ? 'text-[#B58E4F]' : 'text-[#5A6070]'}`}
                    aria-hidden="true"
                  />
                )}
                <span className="whitespace-nowrap">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
