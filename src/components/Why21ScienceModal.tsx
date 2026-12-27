import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  Brain,
  Clock,
  Cookie,
  EyeOff,
  Flame,
  Sparkles,
  X,
} from 'lucide-react';
import { useModalEffects } from '../hooks/useModalEffects';
import { hapticSuccess, hapticTap } from '../utils/haptics';

interface Why21ScienceModalProps {
  open: boolean;
  onClose: () => void;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

/** Tilted pastel hardcover book illustration echoing Reference Pic 1 */
const GuideBookIllustration: React.FC<{ progress: number }> = ({ progress }) => {
  const rot = -14 + progress * 10;
  const liftY = -progress * 26;
  const sc = 1 - progress * 0.08;
  return (
    <div
      className="relative w-[156px] h-[156px] mx-auto flex items-center justify-center will-change-transform"
      style={{
        transform: `translate3d(0, ${liftY}px, 0) scale(${sc})`,
      }}
    >
      <div
        className="w-[122px] h-[122px] rounded-[32px] bg-[#E9D5FF] shadow-[0_18px_38px_-14px_rgba(168,85,247,0.48)]"
        style={{ transform: `rotate(${-6 - progress * 8}deg)` }}
      />
      <div
        className="absolute right-[10px] top-[30px] flex flex-col gap-2"
        style={{ transform: `rotate(${rot}deg)` }}
      >
        <span className="w-6 h-4 rounded-r-md bg-[#7DD3FC] shadow-xs" />
        <span className="w-6 h-4 rounded-r-md bg-[#FDE047] shadow-xs" />
        <span className="w-6 h-4 rounded-r-md bg-white border border-neutral-200/80 shadow-xs" />
        <span className="w-5 h-4 rounded-r-md bg-[#E7D8C9] shadow-xs" />
      </div>
      <div
        className="absolute w-[100px] h-[128px] rounded-[16px] bg-gradient-to-br from-white via-[#FAF9F6] to-[#ECEAE4] border border-neutral-200/90 shadow-[0_18px_36px_-12px_rgba(15,23,42,0.28)] flex flex-col items-center justify-center"
        style={{ transform: `rotate(${rot}deg)` }}
      >
        <span className="absolute left-2.5 inset-y-0 w-[1.5px] bg-neutral-200/90" />
        <div className="flex flex-col items-center gap-1 ml-1">
          <Brain className="w-8 h-8 text-neutral-300" strokeWidth={1.7} />
          <span className="font-serif text-[16px] font-semibold text-neutral-400 leading-none">
            21d
          </span>
        </div>
        <div
          className="w-4.5 h-7 bg-[#171717] absolute -bottom-3.5 left-6"
          style={{
            width: 18,
            height: 28,
            clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)',
          }}
        />
      </div>
    </div>
  );
};

const HABIT_BLOCKS = [
  {
    id: 'sleep',
    title: 'Late Sleep',
    stat: '~32% quit goal',
    statColor: '#92400E',
    bg: '#FDE047',
    Icon: Clock,
    startX: -115,
    startY: -45,
    startRot: -34,
    endRot: -8,
    posClass: 'top-2 left-2',
    zIndex: 4,
  },
  {
    id: 'procrastination',
    title: 'Procrastination',
    stat: '~24% quit goal',
    statColor: '#6B21A8',
    bg: '#C084FC',
    Icon: Flame,
    startX: 115,
    startY: -30,
    startRot: 32,
    endRot: 7,
    posClass: 'top-7 right-2',
    zIndex: 3,
  },
  {
    id: 'snacks',
    title: 'Late Snacks',
    stat: '~24% quit goal',
    statColor: '#9F1239',
    bg: '#FB7185',
    Icon: Cookie,
    startX: -95,
    startY: 50,
    startRot: 28,
    endRot: 5,
    posClass: 'bottom-14 left-5',
    zIndex: 2,
  },
  {
    id: 'scroll',
    title: 'Doomscrolling',
    stat: 'Top screen trap',
    statColor: '#065F46',
    bg: '#4ADE80',
    Icon: EyeOff,
    startX: 95,
    startY: 60,
    startRot: -28,
    endRot: -7,
    posClass: 'bottom-11 right-4',
    zIndex: 1,
  },
] as const;

const PIN_NOTES = [
  {
    num: '01',
    days: 'Days 1–5',
    title: 'Craving Wall',
    body: 'Dopamine & sugar dip fast. Feeling bored, foggy, or restless is normal — your brain is recalibrating.',
    pinColor: '#F97316',
    boxBg: '#FFF1E8',
    numColor: '#EA580C',
    fromX: -54,
    baseTilt: -2.2,
    align: 'self-start',
  },
  {
    num: '02',
    days: 'Days 6–12',
    title: 'The Pivot',
    body: 'Receptors wake back up. Energy stops crashing, and simple food, walks, or calm music feel good again.',
    pinColor: '#2563EB',
    boxBg: '#EDF4FF',
    numColor: '#1D4ED8',
    fromX: 54,
    baseTilt: 2.1,
    align: 'self-end',
  },
  {
    num: '03',
    days: 'Days 13–21',
    title: 'Body & Mind Clear',
    body: 'Taste buds reset, sleep deepens, cravings lose grip, and focus returns to your prefrontal cortex.',
    pinColor: '#7C3AED',
    boxBg: '#F4EDFF',
    numColor: '#6D28D9',
    fromX: -54,
    baseTilt: -1.6,
    align: 'self-start',
  },
  {
    num: '04',
    days: 'Days 22–42+',
    title: 'Fill With Pure Good',
    body: 'An empty space craves refills. Adding good habits shifts control into your brain’s autopilot zone.',
    pinColor: '#10B981',
    boxBg: '#ECFDF5',
    numColor: '#047857',
    fromX: 54,
    baseTilt: 1.8,
    align: 'self-end',
  },
] as const;

const FINALE_CUBES = [
  { bg: '#C084FC', size: 40, x: -120, y: -12, startRot: -90, endRot: -18, left: '10%', top: 8 },
  { bg: '#FDE047', size: 36, x: 110, y: -24, startRot: 95, endRot: 22, right: '11%', top: 0 },
  { bg: '#FFFFFF', size: 36, x: -55, y: -32, startRot: -65, endRot: 12, left: '28%', top: 44 },
  { bg: '#FB7185', size: 40, x: 65, y: -18, startRot: 80, endRot: -11, right: '25%', top: 34 },
  { bg: '#4ADE80', size: 34, x: 92, y: 12, startRot: -75, endRot: 16, right: '9%', top: 68 },
  { bg: '#38BDF8', size: 46, x: 0, y: -48, startRot: -50, endRot: 11, left: '50%', top: 90, center: true },
] as const;

export const Why21ScienceModal: React.FC<Why21ScienceModalProps> = ({
  open,
  onClose,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number>(0);
  const targetRef = useRef({ hero: 0, blocks: 0, pins: 0, finale: 0 });
  const targetScrollPRef = useRef(0);
  const reducedMotionRef = useRef(false);
  const [scrollP, setScrollP] = useState(0);
  const [secMetrics, setSecMetrics] = useState({
    hero: 0,
    blocks: 0,
    pins: 0,
    finale: 0,
  });

  const blocksRef = useRef<HTMLElement | null>(null);
  const pinsRef = useRef<HTMLElement | null>(null);
  const finaleRef = useRef<HTMLElement | null>(null);

  useModalEffects(open, onClose);

  const measure = () => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const st = scroller.scrollTop;
    const vh = scroller.clientHeight || 1;
    const maxScroll = Math.max(1, scroller.scrollHeight - vh);
    const nextScrollP = clamp01(st / maxScroll);
    targetScrollPRef.current = nextScrollP;

    const calcReveal = (el: HTMLElement | null, lead = 0.92, span = 0.62) => {
      if (!el) return 0;
      const top = el.offsetTop;
      const start = top - vh * lead;
      const end = Math.min(start + vh * span, maxScroll);
      return clamp01((st - start) / Math.max(1, end - start));
    };

    const nextTarget = {
      hero: clamp01(st / Math.max(1, vh * 0.55)),
      blocks: calcReveal(blocksRef.current, 0.9, 0.58),
      pins: calcReveal(pinsRef.current, 0.88, 0.98),
      finale: calcReveal(finaleRef.current, 0.92, 0.65),
    };
    targetRef.current = nextTarget;

    if (reducedMotionRef.current) {
      setScrollP(nextScrollP);
      setSecMetrics(nextTarget);
    }
  };

  useEffect(() => {
    if (!open) {
      targetRef.current = { hero: 0, blocks: 0, pins: 0, finale: 0 };
      targetScrollPRef.current = 0;
      setScrollP(0);
      setSecMetrics({ hero: 0, blocks: 0, pins: 0, finale: 0 });
      return;
    }
    reducedMotionRef.current =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scroller = scrollRef.current;
    if (scroller) scroller.scrollTop = 0;
    const id = window.setTimeout(measure, 40);
    return () => {
      window.clearTimeout(id);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Smooth inertia lerping loop (skipped automatically under prefers-reduced-motion)
  useEffect(() => {
    if (!open) return;
    let id = 0;
    let last = performance.now();
    const tick = (now: number) => {
      if (!reducedMotionRef.current) {
        const k = 1 - Math.exp(-Math.max(0, now - last) / 90);
        last = now;
        setScrollP((cur) => {
          const t = targetScrollPRef.current;
          return Math.abs(t - cur) < 0.001 ? cur : cur + (t - cur) * k;
        });
        setSecMetrics((cur) => {
          const t = targetRef.current;
          const keys = Object.keys(cur) as (keyof typeof cur)[];
          if (keys.every((key) => Math.abs(t[key] - cur[key]) < 0.001)) return cur;
          const next = { ...cur };
          keys.forEach((key) => {
            next[key] += (t[key] - cur[key]) * k;
          });
          return next;
        });
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [open]);

  if (!open) return null;

  const handleScroll = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(measure);
  };

  const heroDashTotal = 146;
  const heroDashOffset = heroDashTotal * (1 - clamp01(0.28 + secMetrics.hero * 0.9));

  const pinDashTotal = 620;
  const pinDashOffset = pinDashTotal * (1 - clamp01(secMetrics.pins * 1.12));

  const finaleE = easeOutCubic(secMetrics.finale);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#F7F6F2] flex flex-col animate-fade-pop"
      role="dialog"
      aria-modal="true"
      aria-label="Why 21 Days Science Guide"
    >
      {/* Full-screen sticky top header with live scroll reading bar */}
      <header
        className="sticky top-0 z-20 bg-[#F7F6F2]/92 backdrop-blur-md border-b border-black/[0.06] px-4 pb-3"
        style={{ paddingTop: 'calc(max(var(--sat), 12px) + 10px)' }}
      >
        <div className="max-w-[460px] mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-xl bg-[#E9D5FF] text-[#581C87] flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <p className="font-serif text-[18px] text-[#171717] truncate leading-none">
              Why 21 Days?
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-bold text-neutral-500 tabular-nums">
              {Math.round(scrollP * 100)}%
            </span>
            <button
              type="button"
              onClick={() => {
                hapticTap();
                onClose();
              }}
              aria-label="Close guide"
              className="w-9 h-9 rounded-full bg-white border border-neutral-200/90 flex items-center justify-center text-[#171717] active:scale-95 transition shadow-xs"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="max-w-[460px] mx-auto mt-2.5 h-1 rounded-full bg-neutral-200/80 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#171717] will-change-transform origin-left"
            style={{ transform: `scaleX(${Math.max(0.03, scrollP)})` }}
          />
        </div>
      </header>

      {/* Scrollable full-screen editorial story */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="relative flex-1 overflow-y-auto overflow-x-hidden"
        style={{ WebkitOverflowScrolling: 'touch' }}
        data-lenis-prevent
      >
        <div className="max-w-[460px] mx-auto px-5 pb-12">
          {/* ============ BAND 1 — HERO COVER (Pic 1 style) ============ */}
          <section className="min-h-[78vh] flex flex-col items-center justify-center text-center pt-6 pb-8 relative">
            <GuideBookIllustration progress={secMetrics.hero} />

            <span className="mt-8 text-[11px] font-extrabold uppercase tracking-[0.16em] text-neutral-500">
              Scroll Science Story
            </span>
            <h1 className="font-serif text-[42px] text-[#171717] tracking-[-0.03em] leading-[1.04] mt-2">
              Why 21 Days?
            </h1>
            <p className="text-[14.5px] text-neutral-600 max-w-[310px] leading-relaxed mt-3">
              What people quit most, how your body and brain really heal, and the honest truth behind resetting a habit.
            </p>

            <div className="mt-6 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E9D5FF]/85 border border-purple-200 text-[#4C1D95] text-[12px] font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              21d Drain → 21d Fill → 66d+ Autopilot
            </div>

            <div
              className="mt-10 flex flex-col items-center gap-1.5 text-neutral-500 transition-opacity duration-300"
              style={{ opacity: Math.max(0, 1 - secMetrics.hero * 2.2) }}
            >
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Scroll to explore
              </span>
              <ArrowDown className="w-4 h-4 animate-bounce" />
            </div>

            {/* Winding scroll-drawn ribbon connecting Hero -> Section 1 */}
            <svg
              aria-hidden="true"
              viewBox="0 0 120 120"
              className="w-[100px] h-[90px] mt-4 pointer-events-none"
            >
              <path
                d="M 60 2 C 60 32, 20 34, 42 66 C 64 98, 92 78, 62 118"
                fill="none"
                stroke="#A855F7"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={heroDashTotal}
                strokeDashoffset={heroDashOffset}
              />
            </svg>
          </section>

          {/* ============ BAND 2 — SCROLL-SPINNING HABIT BLOCKS (Pic 3 style) ============ */}
          <section ref={blocksRef} className="py-10 space-y-5">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
                01 • Most Quitted Habits
              </p>
              <h2 className="font-serif text-[34px] text-[#171717] leading-[1.06] mt-1.5">
                Drop what{' '}
                <span className="text-[#D97706] italic">drains</span> you.
              </h2>
              <p className="text-[13.5px] text-neutral-600 mt-2 leading-relaxed">
                About <strong className="text-[#171717]">43%</strong> of daily actions run on autopilot (Duke Univ.). Watch the top traps people try to leave behind:
              </p>
            </div>

            {/* Scroll-linked animated blocks flying & spinning into the black oval hole */}
            <div className="relative h-[300px] my-2 flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute bottom-3 left-1/2 w-[260px] h-[38px] rounded-[50%] bg-[#171717] will-change-transform"
                style={{
                  transform: `translateX(-50%) scaleX(${0.65 + easeOutCubic(secMetrics.blocks) * 0.35})`,
                }}
              />

              {HABIT_BLOCKS.map((b, idx) => {
                const staggerStart = idx * 0.12;
                const localP = easeOutCubic(clamp01((secMetrics.blocks - staggerStart) / 0.65));
                const tx = b.startX * (1 - localP);
                const ty = b.startY * (1 - localP);
                const rot = b.startRot + (b.endRot - b.startRot) * localP;
                const sc = 0.72 + localP * 0.28;
                const Icon = b.Icon;
                return (
                  <div
                    key={b.id}
                    className={`absolute w-[124px] rounded-[22px] border-[2px] border-[#171717] p-3 shadow-[4px_6px_0_#171717] will-change-transform ${b.posClass}`}
                    style={{
                      backgroundColor: b.bg,
                      zIndex: b.zIndex,
                      opacity: Math.min(1, localP * 1.4),
                      transform: `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg) scale(${sc})`,
                    }}
                  >
                    <div className="w-9 h-9 rounded-full bg-white/90 flex items-center justify-center mx-auto">
                      <Icon className="w-4.5 h-4.5 text-[#171717]" />
                    </div>
                    <div className="mt-2.5 bg-white rounded-xl py-1.5 px-1.5 text-center border border-[#171717]/15">
                      <p className="text-[11.5px] font-extrabold text-[#171717] leading-tight">
                        {b.title}
                      </p>
                      <p className="text-[9.5px] font-bold mt-0.5" style={{ color: b.statColor }}>
                        {b.stat}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-2xl bg-white border border-neutral-200/90 px-4 py-3 text-[12.5px] text-neutral-700 leading-relaxed shadow-xs">
              <strong className="text-[#171717]">Why quick breaks fail:</strong> 37% of people quit within month 1 (Talker Research) because willpower alone fades. Seeing the habit physically drain out keeps your brain engaged.
            </div>
          </section>

          {/* ============ BAND 3 — SCROLL-DRAWN PINNED TIMELINE (Pic 4 style) ============ */}
          <section ref={pinsRef} className="py-10">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-sky-700">
              02 • Body & Mind Timeline
            </p>
            <h2 className="font-serif text-[32px] text-[#171717] leading-[1.08] mt-1.5">
              How you heal in 21+21 days
            </h2>

            <div
              className="relative mt-5 rounded-[28px] border border-neutral-200/90 px-3.5 py-6 flex flex-col gap-5 overflow-hidden shadow-xs"
              style={{
                backgroundColor: '#FFFFFF',
                backgroundImage:
                  'repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, rgba(148,163,184,0.14) 28px)',
              }}
            >
              {/* Scroll-drawn dashed curved connector line linking 01 -> 02 -> 03 -> 04 */}
              <svg
                aria-hidden="true"
                viewBox="0 0 320 520"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full"
              >
                <path
                  d="M 110 56 C 240 82, 230 155, 200 185 C 155 228, 70 255, 115 315 C 160 375, 250 390, 210 470"
                  fill="none"
                  stroke="#64748B"
                  strokeWidth="2.4"
                  strokeDasharray="7 7"
                  strokeOpacity="0.65"
                />
                <path
                  d="M 110 56 C 240 82, 230 155, 200 185 C 155 228, 70 255, 115 315 C 160 375, 250 390, 210 470"
                  fill="none"
                  stroke="#171717"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeDasharray={pinDashTotal}
                  strokeDashoffset={pinDashOffset}
                />
              </svg>

              {PIN_NOTES.map((note, idx) => {
                const start = idx * 0.16;
                const localP = easeOutCubic(clamp01((secMetrics.pins - start) / 0.42));
                const tx = note.fromX * (1 - localP);
                const rot = note.baseTilt + (idx % 2 === 0 ? -9 : 9) * (1 - localP);
                const sc = 0.9 + localP * 0.1;
                return (
                  <div
                    key={note.num}
                    className={`relative w-[86%] rounded-[20px] bg-white border border-neutral-200/90 p-2.5 shadow-[0_12px_26px_-12px_rgba(15,23,42,0.22)] will-change-transform ${note.align}`}
                    style={{
                      opacity: Math.max(0.15, localP),
                      transform: `translate3d(${tx}px, 0, 0) rotate(${rot}deg) scale(${sc})`,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -top-2.5 left-1/2 w-5 h-5 rounded-full shadow-md border-2 border-white will-change-transform"
                      style={{
                        backgroundColor: note.pinColor,
                        transform: `translateX(-50%) scale(${0.6 + localP * 0.4})`,
                      }}
                    />
                    <div
                      className="rounded-[14px] px-3.5 pt-3 pb-2.5"
                      style={{ backgroundColor: note.boxBg }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-serif text-[16px] font-semibold leading-none"
                          style={{ color: note.numColor }}
                        >
                          {note.num}
                        </span>
                        <span className="text-[10.5px] font-extrabold uppercase tracking-wide text-neutral-600">
                          {note.days}
                        </span>
                      </div>
                      <p className="text-[14px] font-extrabold text-[#171717] mt-1 leading-tight">
                        {note.title}
                      </p>
                      <p className="text-[12px] text-neutral-700 mt-1 leading-snug">
                        {note.body}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ============ BAND 4 — MYTH VS SCIENCE FINALE (Pic 2 style) ============ */}
          <section ref={finaleRef} className="pt-8 pb-6 text-center">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-purple-700">
              03 • Myth vs Science
            </p>
            <h2 className="font-serif text-[36px] text-[#171717] leading-[1.06] mt-1.5">
              21 days starts it.
              <br />
              <span className="italic text-[#2563EB]">66 days</span> wires it.
            </h2>

            <div className="space-y-3 text-left mt-5">
              <div
                className="rounded-2xl bg-white border-[1.5px] border-neutral-200 px-4 py-3.5 shadow-xs will-change-transform"
                style={{
                  opacity: Math.max(0.25, finaleE),
                  transform: `translate3d(${-26 * (1 - finaleE)}px, 0, 0)`,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-extrabold text-[#171717]">
                    Where “21 days” came from
                  </p>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10.5px] font-extrabold">
                    1960
                  </span>
                </div>
                <p className="text-[12.5px] text-neutral-600 mt-1.5 leading-relaxed">
                  Dr. Maxwell Maltz wrote patients needed a <strong className="text-[#171717]">minimum of ~21 days</strong> to adjust to a new self-image — not instant habit perfection.
                </p>
              </div>

              <div
                className="rounded-2xl bg-white border-[1.5px] border-sky-200 px-4 py-3.5 shadow-xs will-change-transform"
                style={{
                  opacity: Math.max(0.25, finaleE),
                  transform: `translate3d(${26 * (1 - finaleE)}px, 0, 0)`,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-extrabold text-[#171717]">
                    UCL Real-World Study
                  </p>
                  <span className="px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-900 text-[10.5px] font-extrabold">
                    Avg 66d
                  </span>
                </div>
                <p className="text-[12.5px] text-neutral-600 mt-1.5 leading-relaxed">
                  Dr. Phillippa Lally (2009) found true autopilot takes <strong className="text-[#171717]">18–254 days</strong> (avg 66). Good news: <strong className="text-emerald-700">1 slip does NOT ruin progress.</strong>
                </p>
              </div>
            </div>

            {/* Scroll-spinning outlined pastel blocks dropping into the bottom portal hole */}
            <div className="relative h-[168px] mt-6 overflow-hidden">
              <div
                aria-hidden="true"
                className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[260px] h-[34px] rounded-[50%] bg-[#171717]"
              />
              {FINALE_CUBES.map((c, idx) => {
                const lp = easeOutCubic(clamp01((secMetrics.finale - idx * 0.06) / 0.72));
                const tx = c.x * (1 - lp);
                const ty = c.y * (1 - lp);
                const rot = c.startRot + (c.endRot - c.startRot) * lp;
                const posStyle: React.CSSProperties = {
                  backgroundColor: c.bg,
                  width: c.size,
                  height: c.size,
                  top: c.top,
                  opacity: Math.max(0.1, lp),
                  transform: `${'center' in c && c.center ? 'translateX(-50%) ' : ''}translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg) scale(${0.7 + lp * 0.3})`,
                };
                if ('left' in c && c.left) posStyle.left = c.left;
                if ('right' in c && c.right) posStyle.right = c.right;
                return (
                  <span
                    key={idx}
                    className="absolute rounded-xl border-2 border-[#171717] shadow-[3px_4px_0_#171717] will-change-transform"
                    style={posStyle}
                  />
                );
              })}
            </div>

            <p className="text-[12.5px] font-semibold text-neutral-600 mt-2 max-w-[320px] mx-auto leading-relaxed">
              Treat <strong className="text-[#171717]">Day 21</strong> as your clean checkpoint, <strong className="text-sky-700">Day 42</strong> as refill, and keep climbing past <strong className="text-[#171717]">66d+</strong>!
            </p>

            <div style={{ paddingBottom: 'calc(var(--sab) + 12px)' }} className="mt-6">
              <button
                type="button"
                onClick={() => {
                  hapticSuccess();
                  onClose();
                }}
                className="w-full h-12 rounded-full bg-[#171717] text-white text-[14px] font-bold active:scale-[0.98] transition shadow-lg"
              >
                Got it, back to Load Out
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
