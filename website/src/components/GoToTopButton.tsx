import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';

/**
 * Floating "Go to Top" button that slides smoothly into view as you scroll down,
 * wrapped with a live golden circular scroll-progress ring.
 */
export const GoToTopButton: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const ringRef = useRef<SVGCircleElement | null>(null);
  const radius = 21;
  const circumference = 2 * Math.PI * radius;

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      const y = window.scrollY;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const p = Math.max(0, Math.min(1, y / maxScroll));

      const story = document.getElementById('story');
      const threshold = story ? Math.max(460, story.offsetHeight - window.innerHeight * 0.65) : 460;
      const shouldShow = y > threshold;
      setVisible((prev) => (prev === shouldShow ? prev : shouldShow));

      if (ringRef.current) {
        ringRef.current.style.strokeDashoffset = String(circumference * (1 - p));
      }
      rafId = requestAnimationFrame(update);
    };

    rafId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(rafId);
  }, [circumference]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Go to top"
      title="Go to top"
      className={`group fixed bottom-5 right-4 sm:bottom-6 sm:right-6 z-50 h-12 rounded-full bg-[#111113] text-white shadow-[0_14px_34px_rgba(0,0,0,0.28)] border border-white/15 inline-flex items-center gap-2 pl-1.5 pr-4 sm:pr-4.5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#1E2028] active:scale-95 ${
        visible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-5 pointer-events-none'
      }`}
    >
      <span className="relative w-9 h-9 flex items-center justify-center shrink-0">
        <svg
          className="absolute inset-0 w-9 h-9 -rotate-90"
          viewBox="0 0 48 48"
          aria-hidden="true"
        >
          <circle
            cx="24"
            cy="24"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="2.5"
          />
          <circle
            ref={ringRef}
            cx="24"
            cy="24"
            r={radius}
            fill="none"
            stroke="#FACC15"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference}
          />
        </svg>
        <ArrowUp className="w-4 h-4 text-[#FACC15] transition-transform duration-300 group-hover:-translate-y-0.5" />
      </span>
      <span className="text-[12.5px] font-bold tracking-[-0.01em] whitespace-nowrap">
        Go to top
      </span>
    </button>
  );
};
