import { useEffect, useRef, useState } from 'react';
import { FEELINGS } from '../constants/sanctuaryData';
import type { FeelingId } from '../types/sanctuary';

interface SanctuaryAtmosphereProps {
  activeFeeling: FeelingId;
  reducedMotion: boolean;
}

const DUST_MOTES = [
  { id: 1, left: '14%', top: '28%', size: 3, delay: '0s', duration: '15s', mobile: true },
  { id: 2, left: '29%', top: '62%', size: 2.5, delay: '3.2s', duration: '18s', mobile: false },
  { id: 3, left: '43%', top: '34%', size: 3.5, delay: '6.1s', duration: '16s', mobile: true },
  { id: 4, left: '58%', top: '52%', size: 2.5, delay: '1.8s', duration: '19s', mobile: false },
  { id: 5, left: '72%', top: '26%', size: 3, delay: '4.5s', duration: '17s', mobile: true },
  { id: 6, left: '84%', top: '58%', size: 2, delay: '7.4s', duration: '21s', mobile: false },
  { id: 7, left: '22%', top: '76%', size: 2.5, delay: '9s', duration: '20s', mobile: false },
  { id: 8, left: '66%', top: '74%', size: 3, delay: '2.6s', duration: '16s', mobile: false },
];

export function SanctuaryAtmosphere({
  activeFeeling,
  reducedMotion,
}: SanctuaryAtmosphereProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);
  const feeling = FEELINGS[activeFeeling];

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setInView(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const shouldAnimate = !reducedMotion && inView;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Dynamic feeling aura glow */}
      <div
        className="absolute -top-24 left-1/2 -translate-x-1/2 w-[920px] h-[540px] rounded-full blur-3xl transition-colors duration-1000"
        style={{
          background: `radial-gradient(ellipse at center, ${feeling.glowRgba} 0%, ${feeling.secondaryGlowRgba} 46%, transparent 74%)`,
        }}
      />

      {/* Volumetric stained-glass shafts */}
      <div
        className={`absolute -top-32 left-[8%] w-[260px] h-[145%] origin-top ${
          shouldAnimate ? 'animate-light-shaft' : ''
        }`}
        style={{
          background: `linear-gradient(180deg, ${feeling.glowRgba} 0%, rgba(255, 252, 244, 0.16) 52%, transparent 92%)`,
          transform: shouldAnimate ? undefined : 'rotate(-14deg)',
          filter: 'blur(26px)',
        }}
      />
      <div
        className={`hidden sm:block absolute -top-28 left-[34%] w-[210px] h-[135%] origin-top ${
          shouldAnimate ? 'animate-light-shaft-slow' : ''
        }`}
        style={{
          background:
            'linear-gradient(180deg, rgba(210, 179, 121, 0.20) 0%, rgba(154, 141, 181, 0.10) 55%, transparent 90%)',
          transform: shouldAnimate ? undefined : 'rotate(-11deg)',
          filter: 'blur(30px)',
        }}
      />

      {/* Illuminated floating dust motes (reduced on mobile, paused offscreen or in reduced motion) */}
      {shouldAnimate &&
        DUST_MOTES.map((mote) => (
          <span
            key={mote.id}
            className={`${mote.mobile ? 'block' : 'hidden md:block'} absolute rounded-full animate-dust-mote`}
            style={{
              left: mote.left,
              top: mote.top,
              width: `${mote.size}px`,
              height: `${mote.size}px`,
              backgroundColor: 'rgba(232, 206, 152, 0.72)',
              boxShadow: '0 0 8px rgba(232, 206, 152, 0.45)',
              animationDelay: mote.delay,
              animationDuration: mote.duration,
            }}
          />
        ))}
    </div>
  );
}
