import React, { useEffect, useState } from 'react';

interface LogoPreloaderProps {
  onComplete: () => void;
}

/**
 * Pure white 2.0-second Timora logo splash screen that zooms smoothly out
 * to reveal the landing page (zero harsh cut, GPU-composited).
 */
export const LogoPreloader: React.FC<LogoPreloaderProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<'loading' | 'exiting' | 'done'>('loading');

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const totalMs = prefersReduced ? 350 : 2000;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    let rafId = 0;
    let exitTimer = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / totalMs);
      // Smooth ease-in-out curve for tactile loading feel
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      setProgress(Math.round(eased * 100));

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setPhase('exiting');
        // Notify parent right as exit starts so hero subtly zooms into place simultaneously!
        onComplete();
        exitTimer = window.setTimeout(() => {
          document.body.style.overflow = prevOverflow;
          setPhase('done');
        }, 720);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (exitTimer) window.clearTimeout(exitTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [onComplete]);

  if (phase === 'done') return null;

  const isExiting = phase === 'exiting';

  return (
    <div
      aria-hidden={isExiting}
      className={`fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center select-none transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isExiting
          ? 'opacity-0 pointer-events-none scale-[1.18]'
          : 'opacity-100 scale-100'
      }`}
    >
      {/* Subtle blueprint whisper grid inside splash for brand continuity */}
      <div className="paper-grid absolute inset-0 opacity-60 pointer-events-none" />

      <div
        className={`relative z-10 flex flex-col items-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isExiting ? 'scale-[0.82]' : 'scale-100'
        }`}
      >
        {/* Logo mark with breathing halo */}
        <div className="relative flex items-center justify-center">
          <div className="anim-loader-halo absolute -inset-5 rounded-[36px] bg-sky-200/45 blur-2xl pointer-events-none" />
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-[28px] bg-white p-1.5 shadow-[0_22px_55px_rgba(30,108,179,0.18),0_2px_10px_rgba(17,17,19,0.06)] border border-neutral-100">
            <img
              src="/logo/android-chrome-512x512.png"
              alt="Timora"
              className="w-full h-full object-contain rounded-[22px] anim-loader-bob"
            />
          </div>
        </div>

        {/* Crisp wordmark */}
        <p className="mt-6 text-[26px] sm:text-[30px] font-extrabold tracking-[-0.04em] text-[#111113]">
          Timora
        </p>
        <p className="mt-0.5 text-[11px] font-bold uppercase tracking-[0.22em] text-neutral-400">
          Break Your Habits
        </p>

        {/* Minimal hairline progress rail */}
        <div className="mt-8 w-[180px] sm:w-[210px] h-[3px] rounded-full bg-neutral-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#1E6CB3] via-[#38BDF8] to-[#FACC15] transition-[width] duration-75 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-2.5 text-[11.5px] font-bold text-neutral-400 tabular-nums">
          {progress}%
        </p>
      </div>
    </div>
  );
};
