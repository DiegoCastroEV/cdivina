import { BRAND_DOMAIN, BRAND_NAME, CARD_STYLES } from '../constants/sanctuaryData';
import type { CardStyleId } from '../types/sanctuary';

interface AffectionCardPreviewProps {
  styleId: CardStyleId;
  message: string;
  recipientName?: string;
  senderName?: string;
  categoryLabel?: string;
  compact?: boolean;
}

export function AffectionCardPreview({
  styleId,
  message,
  recipientName,
  senderName,
  categoryLabel,
  compact = false,
}: AffectionCardPreviewProps) {
  const style = CARD_STYLES.find((s) => s.id === styleId) ?? CARD_STYLES[0];

  return (
    <div
      className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl shadow-lg select-none"
      style={{ background: style.bgFallback }}
    >
      {/* Fine-art backdrop image with slight zoom so edges remain pristine */}
      <img
        src={style.imageUrl}
        alt={`Fundo visual ${style.name}`}
        referrerPolicy="no-referrer"
        className={`absolute inset-0 w-full h-full object-cover ${
          style.id === 'luz-amanhecer' ? 'scale-108' : 'scale-118'
        }`}
      />

      {/* Balanced legibility veil */}
      <div
        className="absolute inset-0"
        style={{
          background: style.isDark
            ? 'radial-gradient(circle at 50% 48%, rgba(17,27,48,0.72) 0%, rgba(17,27,48,0.52) 100%)'
            : style.id === 'papel-flores'
              ? 'radial-gradient(circle at 50% 48%, rgba(252,250,245,0.88) 0%, rgba(252,250,245,0.68) 65%, rgba(252,250,245,0.20) 100%)'
              : 'radial-gradient(circle at 50% 48%, rgba(252,249,243,0.68) 0%, rgba(252,249,243,0.28) 100%)',
        }}
      />

      {/* Sanctuary arch hairline border */}
      <div className="absolute inset-4 sm:inset-5 pointer-events-none">
        <svg viewBox="0 0 400 500" fill="none" className="w-full h-full">
          <path
            d="M22 478V165C22 72 102 22 200 22C298 22 378 72 378 165V478H22Z"
            stroke={style.isDark ? 'rgba(223,193,138,0.48)' : 'rgba(166,127,63,0.42)'}
            strokeWidth="1.2"
          />
        </svg>
      </div>

      {/* Typography content */}
      <div
        className={`relative h-full flex flex-col items-center justify-between text-center ${
          compact ? 'px-7 py-8' : 'px-9 sm:px-12 py-11 sm:py-14'
        }`}
      >
        <div className="flex flex-col items-center gap-2 pt-2">
          {categoryLabel && (
            <span
              className="text-[11px] font-medium tracking-wide"
              style={{ color: style.accentColor }}
            >
              {categoryLabel}
            </span>
          )}
          <span
            aria-hidden="true"
            className="w-8 h-[1px] opacity-60"
            style={{ backgroundColor: style.accentColor }}
          />
        </div>

        <div className="my-auto py-3 max-w-[92%]">
          {recipientName?.trim() && (
            <p
              className={`font-serif italic mb-3 ${compact ? 'text-base' : 'text-lg sm:text-xl'}`}
              style={{ color: style.mutedColor }}
            >
              Para {recipientName.trim()},
            </p>
          )}
          <p
            className={`font-serif leading-[1.42] whitespace-pre-line break-words ${
              compact
                ? 'text-lg'
                : message.length > 220
                  ? 'text-xl sm:text-2xl'
                  : 'text-2xl sm:text-[27px]'
            }`}
            style={{ color: style.textColor }}
          >
            {message.trim() || 'Escreva uma mensagem delicada para iluminar o dia de alguém.'}
          </p>
          {senderName?.trim() && (
            <p
              className={`font-serif italic mt-4 ${compact ? 'text-base' : 'text-lg sm:text-xl'}`}
              style={{ color: style.accentColor }}
            >
              — {senderName.trim()}
            </p>
          )}
        </div>

        <p
          className="text-[10px] sm:text-[11px] tracking-wide opacity-80"
          style={{ color: style.mutedColor }}
        >
          {BRAND_NAME} · {BRAND_DOMAIN}
        </p>
      </div>
    </div>
  );
}
