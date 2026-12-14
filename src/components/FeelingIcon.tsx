import { Feather, Flame, Heart, Sun, Wind } from 'lucide-react';
import type { FeelingId } from '../types/sanctuary';

interface FeelingIconProps {
  feeling: FeelingId;
  className?: string;
}

export function FeelingIcon({ feeling, className = 'w-4 h-4' }: FeelingIconProps) {
  switch (feeling) {
    case 'grato':
      return <Sun className={className} aria-hidden="true" strokeWidth={1.75} />;
    case 'ansioso':
      return <Wind className={className} aria-hidden="true" strokeWidth={1.75} />;
    case 'desanimado':
      return <Feather className={className} aria-hidden="true" strokeWidth={1.75} />;
    case 'saudade':
      return <Heart className={className} aria-hidden="true" strokeWidth={1.75} />;
    case 'coragem':
      return <Flame className={className} aria-hidden="true" strokeWidth={1.75} />;
  }
}
