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
const seg = (p: number, a: number, b: number) => clamp01((p - a) / Math.max(0.0001, b - a));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInQuad = (t: number) => {
  const x = clamp01(t);
  return x * x;
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const CHAPTER_LABELS = ['Intro', 'Traps', 'Timeline', '21+21', 'Science'] as const;

const DROP_BLOCKS = [
  {
    id: 'sleep',
    title: 'Late Sleep',
    stat: '~32% quit goal',
    topBg: '#FEF08A',
    bg: '#FACC15',
    edge: '#CA8A04',
    statColor: '#854D0E',
    Icon: Clock,
    // Well-spaced 2x2 staggered float so all 4 icons + labels stay 100% readable
    restX: -82,
    restY: -86,
    restRot: -9,
    dropStart: 0.16,
    dropEnd: 0.44,
    z: 4,
  },
  {
    id: 'procrastination',
    title: 'Procrastination',
    stat: '~24% quit goal',
    topBg: '#DDD6FE',
    bg: '#A855F7',
    edge: '#6B21A8',
    statColor: '#581C87',
    Icon: Flame,
    restX: 80,
    restY: -66,
    restRot: 8,
    dropStart: 0.29,
    dropEnd: 0.57,
    z: 3,
  },
  {
    id: 'snacks',
    title: 'Late Snacks',
    stat: '~24% quit goal',
    topBg: '#FECDD3',
    bg: '#FB7185',
    edge: '#BE123C',
    statColor: '#9F1239',
    Icon: Cookie,
    restX: -76,
    restY: 48,
    restRot: 6,
    dropStart: 0.42,
    dropEnd: 0.70,
    z: 2,
  },
  {
    id: 'scroll',
    title: 'Doomscrolling',
    stat: 'Top screen trap',
    topBg: '#A7F3D0',
    bg: '#34D399',
    edge: '#047857',
    statColor: '#065F46',
    Icon: EyeOff,
    restX: 78,
    restY: 62,
    restRot: -7,
    dropStart: 0.55,
    dropEnd: 0.84,
    z: 1,
  },
] as const;

const PIN_NOTES = [
  {
    num: '01',
    days: 'DAYS 1–5',
    title: 'Craving Wall',
    body: 'Dopamine & sugar dip fast. Feeling bored, foggy, or restless is normal — your brain is recalibrating.',
    pinGrad: 'radial-gradient(circle at 35% 30%, #FDBA74 0%, #F97316 55%, #C2410C 100%)',
    boxBg: '#FFF2EA',
    numColor: '#EA580C',
    tilt: -2.4,
    side: 'left',
  },
  {
    num: '02',
    days: 'DAYS 6–12',
    title: 'The Pivot',
    body: 'Receptors wake back up. Energy stops crashing, and simple food, walks, or calm music feel good again.',
    pinGrad: 'radial-gradient(circle at 35% 30%, #93C5FD 0%, #2563EB 58%, #1E40AF 100%)',
    boxBg: '#EDF4FF',
    numColor: '#1D4ED8',
    tilt: 2.2,
    side: 'right',
  },
  {
    num: '03',
    days: 'DAYS 13–21',
    title: 'Body & Mind Clear',
    body: 'Taste buds reset, sleep deepens, cravings lose grip, and focus returns to your prefrontal cortex.',
    pinGrad: 'radial-gradient(circle at 35% 30%, #DDD6FE 0%, #7C3AED 58%, #5B21B6 100%)',
    boxBg: '#F4EDFF',
    numColor: '#6D28D9',
    tilt: -1.8,
    side: 'left',
  },
  {
    num: '04',
    days: 'DAYS 22–42+',
    title: 'Fill With Pure Good',
    body: 'An empty space craves refills. Adding good habits shifts control straight into your brain’s autopilot zone.',
    pinGrad: 'radial-gradient(circle at 35% 30%, #6EE7B7 0%, #10B981 58%, #047857 100%)',
    boxBg: '#ECFDF5',
    numColor: '#047857',
    tilt: 1.9,
    side: 'right',
  },
] as const;

const FINALE_CUBES = [
  { bg: '#C084FC', size: 38, x: -136, y: 18, startRot: -68, endRot: -18, fromX: -60, fromY: -50 },
  { bg: '#FDE047', size: 34, x: 132, y: -12, startRot: 74, endRot: 20, fromX: 65, fromY: -45 },
  { bg: '#FFFFFF', size: 32, x: -116, y: 112, startRot: -45, endRot: 12, fromX: -45, fromY: -55 },
  { bg: '#FB7185', size: 36, x: 118, y: 78, startRot: 58, endRot: -14, fromX: 50, fromY: -50 },
  { bg: '#4ADE80', size: 32, x: 102, y: 162, startRot: -52, endRot: 16, fromX: 55, fromY: -45 },
  { bg: '#38BDF8', size: 48, x: 0, y: 266, startRot: -36, endRot: 11, fromX: 0, fromY: -75 },
] as const;

/**
 * Editorial, sticky-pinned scrollytelling experience explaining the 21+21 habit science.
 * Animates directly on DOM refs inside a single rAF inertia loop (zero 60fps React re-renders!).
 */
export const Why21ScienceModal: React.FC<Why21ScienceModalProps> = ({ open, onClose }) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  // Track section refs for exact scroll bounds + chapter jumping
  const trackRefs = useRef<Array<HTMLElement | null>>([]);

  // Chapter 0 — Hero refs
  const heroPlateRef = useRef<HTMLDivElement | null>(null);
  const heroBookRef = useRef<HTMLDivElement | null>(null);
  const heroTitleRef = useRef<HTMLDivElement | null>(null);
  const heroCueRef = useRef<HTMLDivElement | null>(null);
  const heroRibbonRef = useRef<SVGPathElement | null>(null);

  // Chapter 1 — Drop Portal refs
  const blockRefs = useRef<Array<HTMLDivElement | null>>([]);
  const portalRippleRef = useRef<HTMLDivElement | null>(null);
  const portalFootnoteRef = useRef<HTMLDivElement | null>(null);
  const autopilotBarRef = useRef<HTMLDivElement | null>(null);

  // Chapter 2 — Pinned Board refs
  const pinCanvasRef = useRef<HTMLDivElement | null>(null);
  const pinCardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const pinInnerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const pinThreadRef = useRef<SVGPathElement | null>(null);
  const chapterRailRef = useRef<HTMLElement | null>(null);

  // Chapter 3 — 21+21 Live Vessel refs
  const vesselBadRef = useRef<HTMLDivElement | null>(null);
  const vesselWaterRef = useRef<HTMLDivElement | null>(null);
  const vesselBurstRef = useRef<HTMLDivElement | null>(null);
  const vesselBeatRefs = useRef<Array<HTMLDivElement | null>>([]);

  // Chapter 4 — Finale refs
  const finaleHeadlineRef = useRef<HTMLDivElement | null>(null);
  const finaleCubeRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const finaleScaleBarRef = useRef<HTMLDivElement | null>(null);
  const finaleCardsRef = useRef<HTMLDivElement | null>(null);

  // Discrete integer-only React state (updated rarely, NEVER every frame)
  const [pctLabel, setPctLabel] = useState(0);
  const [activeChapter, setActiveChapter] = useState(0);
  const [autopilotPct, setAutopilotPct] = useState(0);
  const [activePinIdx, setActivePinIdx] = useState(0);
  const [scrubberDay, setScrubberDay] = useState(0);

  // Mutable animation loop state (zero React churn!)
  const animStateRef = useRef({
    target: { overall: 0, hero: 0, drop: 0, pins: 0, vessel: 0, finale: 0 },
    cur: { overall: 0, hero: 0, drop: 0, pins: 0, vessel: 0, finale: 0 },
    lastPct: -1,
    lastCh: -1,
    lastAuto: -1,
    lastPin: -1,
    lastDay: -1,
    reduced: false,
    stageH: 720,
  });

  useModalEffects(open, onClose);

  const applyFrames = () => {
    const st = animStateRef.current;
    const { overall, hero, drop, pins, vessel, finale } = st.cur;

    // Top razor progress bar
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${Math.max(0.02, overall)})`;
    }

    // Discrete tiny text updates only when integer value changes
    const nextPct = Math.round(overall * 100);
    if (nextPct !== st.lastPct) {
      st.lastPct = nextPct;
      setPctLabel(nextPct);
    }

    const nextCh =
      finale > 0.08 ? 4 : vessel > 0.08 ? 3 : pins > 0.08 ? 2 : drop > 0.06 ? 1 : 0;
    if (nextCh !== st.lastCh) {
      st.lastCh = nextCh;
      setActiveChapter(nextCh);
    }

    // ===== CHAPTER 0: HERO =====
    const hE = easeOutCubic(hero);
    if (heroPlateRef.current) {
      heroPlateRef.current.style.transform = `translate3d(0, ${-hE * 28}px, 0) rotate(${-6 - hE * 12}deg) scale(${1 - hE * 0.08})`;
    }
    if (heroBookRef.current) {
      heroBookRef.current.style.transform = `perspective(900px) translate3d(0, ${-hE * 54}px, 0) rotateZ(${-12 + hE * 14}deg) rotateY(${hE * 18}deg) rotateX(${hE * 8}deg) scale(${1 - hE * 0.14})`;
    }
    if (heroTitleRef.current) {
      heroTitleRef.current.style.transform = `translate3d(0, ${-hE * 36}px, 0)`;
      heroTitleRef.current.style.opacity = String(clamp01(1 - hE * 1.15));
    }
    if (heroCueRef.current) {
      heroCueRef.current.style.opacity = String(clamp01(1 - hero * 3.4));
    }
    if (heroRibbonRef.current) {
      const total = 210;
      heroRibbonRef.current.style.strokeDashoffset = String(total * (1 - clamp01(0.22 + hero * 0.95)));
    }

    // ===== CHAPTER 1: 3D DROP PORTAL =====
    const autoVal = Math.round(43 * easeOutCubic(seg(drop, 0.02, 0.42)));
    if (autoVal !== st.lastAuto) {
      st.lastAuto = autoVal;
      setAutopilotPct(autoVal);
    }
    if (autopilotBarRef.current) {
      autopilotBarRef.current.style.transform = `scaleX(${easeOutCubic(seg(drop, 0.02, 0.42))})`;
    }

    let rippleIntensity = 0;
    DROP_BLOCKS.forEach((b, idx) => {
      const el = blockRefs.current[idx];
      if (!el) return;
      const enterP = easeOutCubic(seg(drop, idx * 0.035, 0.16 + idx * 0.035));
      const fallP = easeInQuad(seg(drop, b.dropStart, b.dropEnd));
      const splashDist = Math.abs(fallP - 0.88);
      if (splashDist < 0.14) {
        rippleIntensity = Math.max(rippleIntensity, 1 - splashDist / 0.14);
      }

      // Slide in gracefully, float briefly, then spin & plunge into the portal hole at y=+165
      const x = lerp(b.restX * 1.55, b.restX, enterP) * (1 - fallP * 0.88);
      const y = lerp(b.restY - 40, b.restY, enterP) + fallP * (170 - b.restY);
      const rotZ = lerp(b.restRot * 2.4, b.restRot, enterP) + fallP * (idx % 2 === 0 ? 52 : -48);
      const rotX = fallP * 44;
      const sc = lerp(0.76, 1, enterP) * (1 - fallP * 0.42);
      const op = enterP * (fallP > 0.92 ? clamp01((1 - fallP) / 0.08) : 1);

      el.style.transform = `perspective(700px) translate3d(${x}px, ${y}px, 0) rotateZ(${rotZ}deg) rotateX(${rotX}deg) scale(${sc})`;
      el.style.opacity = String(op);
    });

    if (portalRippleRef.current) {
      portalRippleRef.current.style.transform = `translateX(-50%) scale(${0.85 + rippleIntensity * 0.42})`;
      portalRippleRef.current.style.opacity = String(rippleIntensity * 0.65);
    }
    if (portalFootnoteRef.current) {
      const fP = easeOutCubic(seg(drop, 0.74, 0.94));
      portalFootnoteRef.current.style.opacity = String(fP);
      portalFootnoteRef.current.style.transform = `translate3d(0, ${(1 - fP) * 20}px, 0)`;
    }

    // ===== CHAPTER 2: PINNED NOTEBOOK BOARD (CAMERA PAN!) =====
    const focusFloat = clamp01(pins) * (PIN_NOTES.length - 1);
    const activeIdx = Math.round(focusFloat);
    if (activeIdx !== st.lastPin) {
      st.lastPin = activeIdx;
      setActivePinIdx(activeIdx);
    }

    // Board smoothly pans vertically so the currently active pin card stays dead-center!
    const cardSpacing = 178;
    const panY = -focusFloat * cardSpacing + 14;
    if (pinCanvasRef.current) {
      pinCanvasRef.current.style.transform = `translate3d(0, ${panY}px, 0)`;
    }

    if (pinThreadRef.current) {
      const len = 760;
      const drawP = clamp01(0.14 + pins * 0.9);
      pinThreadRef.current.style.strokeDashoffset = String(len * (1 - drawP));
    }

    PIN_NOTES.forEach((n, idx) => {
      const card = pinCardRefs.current[idx];
      const inner = pinInnerRefs.current[idx];
      if (!card) return;
      const dist = Math.abs(focusFloat - idx);
      const emphasis = clamp01(1 - dist * 0.85);
      const sc = lerp(0.92, 1.03, emphasis);
      const rot = lerp(n.tilt * 1.4, n.tilt * 0.65, emphasis);
      // Keep outer white cardstock 100% opaque so the SVG thread NEVER bleeds through!
      card.style.transform = `translate3d(0, 0, 0) scale(${sc}) rotate(${rot}deg)`;
      card.style.zIndex = String(Math.round(10 + emphasis * 10));
      if (inner) {
        inner.style.opacity = String(lerp(0.5, 1, emphasis));
      }
    });

    // ===== CHAPTER 3: LIVE 21 + 21 DAY SCRUBBER =====
    const dayFloat = clamp01(vessel) * 42;
    const dayInt = Math.round(dayFloat);
    if (dayInt !== st.lastDay) {
      st.lastDay = dayInt;
      setScrubberDay(dayInt);
    }

    const drainPct = dayFloat <= 21 ? 1 - dayFloat / 21 : 0;
    const waterPct = dayFloat > 21 ? clamp01((dayFloat - 21) / 21) : 0;
    const clearedBurst = Math.max(0, 1 - Math.abs(dayFloat - 21) / 3.2);

    if (vesselBadRef.current) {
      vesselBadRef.current.style.transform = `scaleY(${drainPct})`;
      vesselBadRef.current.style.opacity = drainPct > 0.01 ? '1' : '0';
    }
    if (vesselWaterRef.current) {
      vesselWaterRef.current.style.transform = `scaleY(${waterPct})`;
      vesselWaterRef.current.style.opacity = waterPct > 0.01 ? '1' : '0';
    }
    if (vesselBurstRef.current) {
      vesselBurstRef.current.style.opacity = String(clearedBurst);
      vesselBurstRef.current.style.transform = `translateX(-50%) scale(${0.8 + clearedBurst * 0.28})`;
    }

    const beatActive = dayFloat < 19 ? 0 : dayFloat <= 23.5 ? 1 : 2;
    [0, 1, 2].forEach((bIdx) => {
      const bEl = vesselBeatRefs.current[bIdx];
      if (!bEl) return;
      bEl.style.opacity = bIdx === beatActive ? '1' : '0';
      bEl.style.transform = bIdx === beatActive ? 'translate3d(0, 0, 0)' : 'translate3d(0, 10px, 0)';
    });

    // ===== CHAPTER 4: POSTER FINALE =====
    if (finaleHeadlineRef.current) {
      const hIn = easeOutCubic(seg(finale, 0.02, 0.45));
      finaleHeadlineRef.current.style.transform = `translate3d(0, ${(1 - hIn) * 28}px, 0) scale(${lerp(0.92, 1, hIn)})`;
      finaleHeadlineRef.current.style.opacity = String(hIn);
    }
    FINALE_CUBES.forEach((c, idx) => {
      const el = finaleCubeRefs.current[idx];
      if (!el) return;
      const lp = easeOutCubic(seg(finale, 0.04 + idx * 0.055, 0.68 + idx * 0.05));
      const tx = lerp(c.x + c.fromX, c.x, lp);
      const ty = lerp(c.y + c.fromY, c.y, lp);
      const rot = lerp(c.startRot, c.endRot, lp);
      const sc = lerp(0.55, 1, lp);
      el.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg) scale(${sc})`;
      el.style.opacity = String(clamp01(lp * 1.2));
    });
    if (finaleScaleBarRef.current) {
      finaleScaleBarRef.current.style.transform = `scaleX(${easeOutCubic(seg(finale, 0.25, 0.78))})`;
    }
    if (finaleCardsRef.current) {
      const cIn = easeOutCubic(seg(finale, 0.25, 0.82));
      finaleCardsRef.current.style.opacity = String(cIn);
      finaleCardsRef.current.style.transform = `translate3d(0, ${(1 - cIn) * 16}px, 0)`;
    }
    if (chapterRailRef.current) {
      const hide = seg(finale, 0.45, 0.85);
      chapterRailRef.current.style.opacity = String(1 - hide);
      chapterRailRef.current.style.pointerEvents = hide > 0.6 ? 'none' : 'auto';
    }
  };

  const measureScroll = () => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const vh = scroller.clientHeight || 720;
    const st = scroller.scrollTop;
    const maxScroll = Math.max(1, scroller.scrollHeight - vh);

    if (Math.abs(animStateRef.current.stageH - vh) > 2) {
      animStateRef.current.stageH = vh;
      scroller.style.setProperty('--stage-h', `${vh}px`);
    }

    const trackP = (idx: number) => {
      const el = trackRefs.current[idx];
      if (!el) return 0;
      const start = el.offsetTop;
      const span = Math.max(1, el.offsetHeight - vh);
      if (idx === 0) return clamp01(st / Math.max(1, el.offsetHeight * 0.75));
      return clamp01((st - start) / span);
    };

    const next = {
      overall: clamp01(st / maxScroll),
      hero: trackP(0),
      drop: trackP(1),
      pins: trackP(2),
      vessel: trackP(3),
      finale: clamp01(
        (st - ((trackRefs.current[4]?.offsetTop ?? maxScroll) - vh * 0.45)) /
          Math.max(1, Math.min(vh * 0.9, maxScroll - ((trackRefs.current[4]?.offsetTop ?? 0) - vh * 0.45)))
      ),
    };
    animStateRef.current.target = next;

    if (animStateRef.current.reduced) {
      animStateRef.current.cur = { ...next };
      applyFrames();
    }
  };

  useEffect(() => {
    if (!open) return;
    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const s = animStateRef.current;
    s.reduced = reduced;
    s.target = { overall: 0, hero: 0, drop: 0, pins: 0, vessel: 0, finale: 0 };
    s.cur = { overall: 0, hero: 0, drop: 0, pins: 0, vessel: 0, finale: 0 };
    s.lastPct = -1;
    s.lastCh = -1;
    s.lastAuto = -1;
    s.lastPin = -1;
    s.lastDay = -1;

    const scroller = scrollRef.current;
    if (scroller) {
      scroller.scrollTop = 0;
      const vh = scroller.clientHeight || 720;
      s.stageH = vh;
      scroller.style.setProperty('--stage-h', `${vh}px`);
    }

    let rafId = 0;
    let lastNow = performance.now();
    const tick = (now: number) => {
      if (!s.reduced) {
        const dt = Math.min(64, Math.max(0, now - lastNow));
        lastNow = now;
        const k = 1 - Math.exp(-dt / 85);
        const keys = ['overall', 'hero', 'drop', 'pins', 'vessel', 'finale'] as const;
        let moved = false;
        for (const key of keys) {
          const diff = s.target[key] - s.cur[key];
          if (Math.abs(diff) > 0.0005) {
            s.cur[key] += diff * k;
            moved = true;
          } else if (s.cur[key] !== s.target[key]) {
            s.cur[key] = s.target[key];
            moved = true;
          }
        }
        if (moved) applyFrames();
      }
      rafId = requestAnimationFrame(tick);
    };

    const initTimer = window.setTimeout(() => {
      measureScroll();
      applyFrames();
    }, 30);
    const onResize = () => measureScroll();
    window.addEventListener('resize', onResize);
    rafId = requestAnimationFrame(tick);

    return () => {
      window.clearTimeout(initTimer);
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(rafId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const jumpToChapter = (idx: number) => {
    hapticTap();
    const scroller = scrollRef.current;
    const el = trackRefs.current[idx];
    if (!scroller || !el) return;
    scroller.scrollTo({
      top: Math.max(0, el.offsetTop + (idx > 0 ? 10 : 0)),
      behavior: 'smooth',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#F6F4EE] flex flex-col animate-fade-pop"
      role="dialog"
      aria-modal="true"
      aria-label="Why 21 Days Science Guide"
    >
      {/* Ultra-slim floating glass top bar (never eats screen height!) */}
      <header
        className="absolute top-0 inset-x-0 z-30 pointer-events-none px-4 pb-2"
        style={{ paddingTop: 'calc(max(var(--sat), 12px) + 8px)' }}
      >
        <div className="max-w-[460px] mx-auto flex items-center justify-between gap-2">
          <div className="pointer-events-auto flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-white/80 backdrop-blur-md border border-black/[0.07] shadow-sm">
            <span className="w-5 h-5 rounded-full bg-[#E9D5FF] text-[#6B21A8] flex items-center justify-center shrink-0">
              <Sparkles className="w-3 h-3" />
            </span>
            <span className="text-[11.5px] font-extrabold text-[#171717] tracking-tight">
              {CHAPTER_LABELS[activeChapter]}
            </span>
            <span className="text-[10.5px] font-bold text-neutral-400 tabular-nums pr-0.5">
              {pctLabel}%
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              hapticTap();
              onClose();
            }}
            aria-label="Close guide"
            className="pointer-events-auto w-9 h-9 rounded-full bg-white/85 backdrop-blur-md border border-black/[0.08] flex items-center justify-center text-[#171717] active:scale-95 transition shadow-sm"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Hairline scroll progress track */}
        <div className="max-w-[460px] mx-auto mt-2 h-[2.5px] rounded-full bg-black/[0.07] overflow-hidden">
          <div
            ref={progressBarRef}
            className="h-full rounded-full bg-[#171717] origin-left will-change-transform"
            style={{ transform: 'scaleX(0.02)' }}
          />
        </div>
      </header>

      {/* Sleek floating chapter indicator rail (right edge, fades cleanly in finale) */}
      <nav
        ref={chapterRailRef}
        aria-label="Story chapters"
        className="absolute right-2 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-2 py-2 px-1 rounded-full bg-white/55 backdrop-blur-sm border border-black/[0.05] transition-opacity duration-200"
      >
        {CHAPTER_LABELS.map((label, idx) => (
          <button
            key={label}
            type="button"
            aria-label={`Jump to ${label}`}
            onClick={() => jumpToChapter(idx)}
            className={`rounded-full transition-all duration-300 ${
              activeChapter === idx
                ? 'w-2 h-5 bg-[#171717]'
                : 'w-1.5 h-1.5 bg-neutral-400/70 hover:bg-neutral-600'
            }`}
          />
        ))}
      </nav>

      {/* Native smooth scroll canvas (NO scroll-breaking overflow-x-hidden on scroller!) */}
      <div
        ref={scrollRef}
        onScroll={measureScroll}
        className="relative flex-1 overflow-y-auto no-scrollbar"
        style={{ WebkitOverflowScrolling: 'touch', '--stage-h': '740px' } as React.CSSProperties}
        data-lenis-prevent
      >
        <div className="relative overflow-x-clip">
          {/* ============ CHAPTER 0 — FULL-BLEED 3D BOOK COVER ============ */}
          <section
            ref={(el) => {
              trackRefs.current[0] = el;
            }}
            className="relative"
            style={{ height: 'calc(var(--stage-h) * 1.42)' }}
          >
            <div
              className="sticky top-0 flex flex-col items-center justify-center px-6 text-center"
              style={{
                height: 'var(--stage-h)',
                backgroundImage:
                  'radial-gradient(circle at 50% 34%, rgba(233,213,255,0.48) 0%, rgba(246,244,238,0) 62%), radial-gradient(rgba(23,23,23,0.06) 1px, transparent 1px)',
                backgroundSize: '100% 100%, 22px 22px',
              }}
            >
              {/* 3D Tilted Hardcover Book */}
              <div className="relative w-[176px] h-[176px] flex items-center justify-center">
                <div
                  ref={heroPlateRef}
                  className="w-[138px] h-[138px] rounded-[36px] bg-gradient-to-br from-[#EFE1FF] to-[#D8B4FE] shadow-[0_28px_50px_-16px_rgba(147,51,234,0.42)] will-change-transform"
                  style={{ transform: 'rotate(-6deg)' }}
                />
                <div
                  ref={heroBookRef}
                  className="absolute w-[114px] h-[146px] will-change-transform"
                  style={{ transform: 'perspective(900px) rotateZ(-12deg)' }}
                >
                  {/* Pastel side tabs */}
                  <div className="absolute -right-[18px] top-6 flex flex-col gap-2">
                    <span className="w-6 h-4 rounded-r-md bg-[#7DD3FC] shadow-xs" />
                    <span className="w-6 h-4 rounded-r-md bg-[#FDE047] shadow-xs" />
                    <span className="w-6 h-4 rounded-r-md bg-white border border-neutral-200/80 shadow-xs" />
                    <span className="w-5 h-4 rounded-r-md bg-[#E7D8C9] shadow-xs" />
                  </div>
                  {/* Book page thickness edge */}
                  <div className="absolute inset-0 translate-x-[5px] translate-y-[5px] rounded-[18px] bg-[#E5E0D8] border border-neutral-300/70" />
                  {/* Front cover */}
                  <div className="relative w-full h-full rounded-[18px] bg-gradient-to-br from-[#FFFFFF] via-[#FAF8F4] to-[#EDEAE3] border border-neutral-200/90 shadow-[0_22px_40px_-14px_rgba(15,23,42,0.3)] flex flex-col items-center justify-center">
                    <span className="absolute left-3 inset-y-0 w-[1.5px] bg-neutral-200/90" />
                    <div className="ml-1.5 flex flex-col items-center gap-1.5">
                      <Brain className="w-9 h-9 text-neutral-300" strokeWidth={1.65} />
                      <span className="font-serif text-[20px] font-semibold text-neutral-400 leading-none">
                        21d
                      </span>
                    </div>
                    {/* Black ribbon bookmark */}
                    <span
                      className="absolute -bottom-4 left-7 bg-[#171717]"
                      style={{
                        width: 20,
                        height: 30,
                        clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)',
                      }}
                    />
                  </div>
                </div>
              </div>

              <div ref={heroTitleRef} className="mt-9 will-change-transform">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#7E22CE]">
                  Interactive Guide
                </p>
                <h1 className="font-serif text-[46px] text-[#171717] tracking-[-0.035em] leading-[1.01] mt-2">
                  Why 21 Days?
                </h1>
                <p className="text-[14.5px] text-neutral-600 max-w-[295px] mx-auto leading-relaxed mt-3">
                  Scroll slowly. Watch how bad habits drop away, how your brain heals, and why 66 days wires it in.
                </p>
              </div>

              <div
                ref={heroCueRef}
                className="mt-8 flex flex-col items-center gap-1.5 text-neutral-500 will-change-transform"
              >
                <span className="px-3.5 py-1.5 rounded-full bg-white/80 border border-black/[0.06] text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 shadow-xs">
                  Scroll down
                  <ArrowDown className="w-3.5 h-3.5 animate-bounce" />
                </span>
              </div>

              {/* Scroll-drawn ribbon connecting down to Chapter 1 */}
              <svg
                aria-hidden="true"
                viewBox="0 0 120 120"
                className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[90px] h-[72px] pointer-events-none"
              >
                <path
                  ref={heroRibbonRef}
                  d="M 60 2 C 60 32, 16 32, 42 66 C 68 100, 96 78, 60 118"
                  fill="none"
                  stroke="#9333EA"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray="210"
                  strokeDashoffset="165"
                />
              </svg>
            </div>
          </section>

          {/* ============ CHAPTER 1 — PINNED 3D DROP PORTAL (Keep Mates style) ============ */}
          <section
            ref={(el) => {
              trackRefs.current[1] = el;
            }}
            className="relative"
            style={{ height: 'calc(var(--stage-h) * 2.5)' }}
          >
            <div
              className="sticky top-0 flex flex-col justify-between px-5 max-w-[460px] mx-auto"
              style={{
                height: 'var(--stage-h)',
                paddingTop: 'calc(max(var(--sat), 12px) + 64px)',
                paddingBottom: 'calc(max(var(--sab), 12px) + 18px)',
              }}
            >
              {/* Top headline + live Duke Univ. autopilot counter */}
              <div className="pr-5">
                <p className="text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-amber-700">
                  01 • Most Quitted Traps
                </p>
                <h2 className="font-serif text-[36px] text-[#171717] leading-[1.03] tracking-[-0.02em] mt-1">
                  Drop what{' '}
                  <span className="italic text-[#EA580C]">drains</span> you.
                </h2>
                <div className="mt-3 flex items-center gap-3">
                  <div className="shrink-0">
                    <span className="text-[28px] font-extrabold text-[#171717] tabular-nums leading-none">
                      {autopilotPct}%
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-semibold text-neutral-600 leading-tight">
                      of daily actions run on autopilot (Duke Univ.)
                    </p>
                    <div className="mt-1.5 h-1.5 rounded-full bg-black/[0.08] overflow-hidden">
                      <div
                        ref={autopilotBarRef}
                        className="h-full rounded-full bg-amber-500 origin-left will-change-transform"
                        style={{ transform: 'scaleX(0)' }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Center Clipped Stage: 3D Thick Blocks tumbling into the black portal! */}
              <div className="relative flex-1 min-h-[300px] max-h-[400px] my-2 flex items-center justify-center">
                {/* Clip boundary right across the portal equator so blocks genuinely sink INTO the hole */}
                <div
                  className="absolute inset-x-0 top-0 overflow-hidden flex items-center justify-center"
                  style={{ bottom: '42px' }}
                >
                  {DROP_BLOCKS.map((b, idx) => {
                    const Icon = b.Icon;
                    return (
                      <div
                        key={b.id}
                        ref={(el) => {
                          blockRefs.current[idx] = el;
                        }}
                        className="absolute w-[118px] rounded-[22px] p-2 will-change-transform"
                        style={{
                          background: `linear-gradient(155deg, ${b.topBg} 0%, ${b.bg} 70%)`,
                          border: `2px solid ${b.edge}`,
                          boxShadow: `0 7px 0 ${b.edge}, 0 18px 28px -12px rgba(15,23,42,0.34)`,
                          zIndex: b.z,
                          opacity: 0,
                        }}
                      >
                        <div className="w-10 h-10 rounded-full bg-[#171717] text-white flex items-center justify-center mx-auto shadow-sm">
                          <Icon className="w-5 h-5" strokeWidth={2.2} />
                        </div>
                        <div className="mt-2.5 rounded-xl bg-white px-1.5 py-1.5 text-center shadow-xs">
                          <p className="text-[10.5px] font-extrabold text-[#171717] leading-tight whitespace-nowrap">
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

                {/* Glossy black portal hole + dynamic ripple ring on impact */}
                <div
                  ref={portalRippleRef}
                  aria-hidden="true"
                  className="absolute bottom-[18px] left-1/2 w-[274px] h-[54px] rounded-[50%] border-2 border-[#171717]/40 pointer-events-none will-change-transform"
                  style={{ transform: 'translateX(-50%) scale(0.85)', opacity: 0 }}
                />
                <div
                  aria-hidden="true"
                  className="absolute bottom-[24px] left-1/2 -translate-x-1/2 w-[248px] h-[42px] rounded-[50%] pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(ellipse at 50% 45%, #000000 0%, #171717 65%, #3F3F46 100%)',
                    boxShadow: '0 10px 26px -8px rgba(0,0,0,0.45)',
                  }}
                />
              </div>

              {/* Bottom caption revealed after blocks plunge */}
              <div
                ref={portalFootnoteRef}
                className="rounded-2xl bg-white/90 border border-black/[0.07] px-4 py-3 text-[12px] text-neutral-700 leading-relaxed shadow-sm will-change-transform"
                style={{ opacity: 0 }}
              >
                <strong className="text-[#171717]">Why quick breaks fade:</strong> 37% quit within month 1 (Talker Research) relying only on willpower. Watching the habit physically drain out keeps your brain engaged.
              </div>
            </div>
          </section>

          {/* ============ CHAPTER 2 — PINNED 3D PUSH-PIN NOTEBOOK TIMELINE (skale style) ============ */}
          <section
            ref={(el) => {
              trackRefs.current[2] = el;
            }}
            className="relative"
            style={{ height: 'calc(var(--stage-h) * 2.85)' }}
          >
            <div
              className="sticky top-0 flex flex-col overflow-hidden"
              style={{
                height: 'var(--stage-h)',
                paddingTop: 'calc(max(var(--sat), 12px) + 64px)',
                backgroundColor: '#FFFFFF',
                backgroundImage:
                  'repeating-linear-gradient(to bottom, transparent 0px, transparent 31px, rgba(148,163,184,0.18) 32px)',
              }}
            >
              <div className="max-w-[460px] w-full mx-auto px-5 pr-10 shrink-0 relative z-20">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-sky-700">
                    02 • Brain & Body Timeline
                  </p>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#171717] text-white text-[10px] font-bold tabular-nums">
                    {activePinIdx + 1} / {PIN_NOTES.length}
                  </span>
                </div>
                <h2 className="font-serif text-[32px] text-[#171717] leading-[1.05] mt-1">
                  How you heal.
                </h2>
              </div>

              {/* Camera-pan viewport for the 4 pinned notes */}
              <div className="relative flex-1 overflow-hidden mt-2">
                {/* Soft top & bottom fade masks so scrolled notes melt cleanly into ruled paper */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 inset-x-0 h-14 z-20"
                  style={{
                    background: 'linear-gradient(to bottom, #FFFFFF 0%, rgba(255,255,255,0) 100%)',
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 inset-x-0 h-16 z-20"
                  style={{
                    background: 'linear-gradient(to top, #FFFFFF 0%, rgba(255,255,255,0) 100%)',
                  }}
                />

                {/* Moving corkboard layer centered around active card */}
                <div
                  ref={pinCanvasRef}
                  className="relative max-w-[420px] mx-auto px-5 pt-[22%] will-change-transform"
                  style={{ height: 820 }}
                >
                  {/* Continuous SVG curved thread connecting the 4 push-pins (strictly behind cards!) */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 360 720"
                    className="pointer-events-none absolute inset-x-0 top-[92px] w-full h-[640px] z-0"
                  >
                    <path
                      d="M 118 28 C 258 72, 266 150, 232 206 C 185 276, 86 286, 128 384 C 168 470, 268 486, 232 560"
                      fill="none"
                      stroke="#CBD5E1"
                      strokeWidth="2.5"
                      strokeDasharray="6 7"
                    />
                    <path
                      ref={pinThreadRef}
                      d="M 118 28 C 258 72, 266 150, 232 206 C 185 276, 86 286, 128 384 C 168 470, 268 486, 232 560"
                      fill="none"
                      stroke="#171717"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeDasharray="760"
                      strokeDashoffset="650"
                    />
                  </svg>

                  <div className="relative flex flex-col gap-7 z-10">
                    {PIN_NOTES.map((note, idx) => (
                      <div
                        key={note.num}
                        ref={(el) => {
                          pinCardRefs.current[idx] = el;
                        }}
                        className={`relative w-[84%] rounded-[22px] bg-white border border-black/[0.08] p-2.5 will-change-transform ${
                          note.side === 'left' ? 'self-start' : 'self-end'
                        }`}
                        style={{
                          boxShadow: '0 22px 38px -18px rgba(15,23,42,0.28)',
                        }}
                      >
                        {/* Realistic 3D glossy push-pin + soft cast shadow */}
                        <span
                          aria-hidden="true"
                          className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full border-2 border-white/90"
                          style={{
                            background: note.pinGrad,
                            boxShadow: '3px 6px 8px rgba(15,23,42,0.28)',
                          }}
                        >
                          <span className="absolute top-1 left-1 w-1.5 h-1.5 rounded-full bg-white/75" />
                        </span>

                        <div
                          ref={(el) => {
                            pinInnerRefs.current[idx] = el;
                          }}
                          className="rounded-[15px] px-4 pt-4 pb-3.5"
                          style={{
                            backgroundColor: note.boxBg,
                            opacity: idx === 0 ? 1 : 0.5,
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="font-serif text-[20px] font-semibold leading-none"
                              style={{ color: note.numColor }}
                            >
                              {note.num}
                            </span>
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-600">
                              {note.days}
                            </span>
                          </div>
                          <p className="text-[15.5px] font-extrabold text-[#171717] mt-1.5 leading-tight">
                            {note.title}
                          </p>
                          <p className="text-[12.5px] text-neutral-700 mt-1.5 leading-snug">
                            {note.body}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ============ CHAPTER 3 — LIVE 21+21 VESSEL SCRUBBER ============ */}
          <section
            ref={(el) => {
              trackRefs.current[3] = el;
            }}
            className="relative"
            style={{ height: 'calc(var(--stage-h) * 2.0)' }}
          >
            <div
              className="sticky top-0 flex flex-col items-center justify-between px-6 text-center max-w-[460px] mx-auto"
              style={{
                height: 'var(--stage-h)',
                paddingTop: 'calc(max(var(--sat), 12px) + 68px)',
                paddingBottom: 'calc(max(var(--sab), 12px) + 28px)',
                background:
                  'radial-gradient(circle at 50% 52%, rgba(56,189,248,0.14) 0%, rgba(246,244,238,0) 64%)',
              }}
            >
              <div>
                <p className="text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-sky-700">
                  03 • The 21 + 21 Loop
                </p>
                <p className="font-serif text-[54px] text-[#171717] leading-none tracking-[-0.03em] tabular-nums mt-2">
                  Day {scrubberDay}
                </p>
                <p className="text-[12.5px] font-bold text-neutral-500 mt-1.5">
                  {scrubberDay < 21
                    ? 'Phase 1 • Draining old craving'
                    : scrubberDay === 21
                      ? 'Checkpoint reached • Clean slate!'
                      : scrubberDay < 42
                        ? 'Phase 2 • Filling with pure water'
                        : 'Pure Body unlocked! Keep climbing → 66d+'}
                </p>
              </div>

              {/* Dual-layer GPU-scaled vessel */}
              <div className="relative w-[132px] h-[264px] rounded-[66px] bg-white border-[3px] border-[#171717]/85 shadow-[0_24px_48px_-18px_rgba(15,23,42,0.28)] overflow-hidden">
                {/* Warm habit drain layer (Day 0 -> 21) */}
                <div
                  ref={vesselBadRef}
                  className="absolute inset-0 origin-bottom will-change-transform"
                  style={{
                    background:
                      'linear-gradient(180deg, #FDBA74 0%, #F97316 58%, #C2410C 100%)',
                    transform: 'scaleY(1)',
                  }}
                />
                {/* Pure blue water refill layer (Day 22 -> 42) */}
                <div
                  ref={vesselWaterRef}
                  className="absolute inset-0 origin-bottom will-change-transform"
                  style={{
                    background:
                      'linear-gradient(180deg, #7DD3FC 0%, #0EA5E9 52%, #1D4ED8 100%)',
                    transform: 'scaleY(0)',
                    opacity: 0,
                  }}
                >
                  <span className="absolute left-7 bottom-12 w-3 h-3 rounded-full bg-white/40 animate-loadout-bubble" />
                  <span className="absolute right-8 bottom-24 w-2.5 h-2.5 rounded-full bg-white/35 animate-loadout-bubble" style={{ animationDelay: '0.8s' }} />
                  <span className="absolute left-12 bottom-36 w-2 h-2 rounded-full bg-white/45 animate-loadout-bubble" style={{ animationDelay: '1.5s' }} />
                </div>
                {/* Subtle glass specular reflection */}
                <span
                  aria-hidden="true"
                  className="absolute left-4 top-6 bottom-6 w-2.5 rounded-full bg-white/30 pointer-events-none"
                />
                {/* Day 21 CLEARED flash badge */}
                <div
                  ref={vesselBurstRef}
                  className="absolute top-1/2 -translate-y-1/2 left-1/2 px-3 py-1 rounded-full bg-emerald-500 text-white text-[11px] font-extrabold shadow-md whitespace-nowrap will-change-transform pointer-events-none"
                  style={{ opacity: 0, transform: 'translateX(-50%) scale(0.8)' }}
                >
                  ✦ CLEARED ✦
                </div>
              </div>

              {/* Crossfading caption beats */}
              <div className="relative w-full h-[58px]">
                {[
                  'First 21 days drain the urge out — day by day, visible and real.',
                  'Day 21 is your clean checkpoint. The vessel is finally empty.',
                  'From Day 22 to 42, fill that clean space with pure good energy.',
                ].map((txt, idx) => (
                  <p
                    key={idx}
                    ref={(el) => {
                      vesselBeatRefs.current[idx] = el;
                    }}
                    className="absolute inset-x-2 top-0 text-[13.5px] font-semibold text-neutral-700 leading-snug transition-all duration-300"
                    style={{ opacity: idx === 0 ? 1 : 0 }}
                  >
                    {txt}
                  </p>
                ))}
              </div>
            </div>
          </section>

          {/* ============ CHAPTER 4 — POSTER FINALE ("I hope you found this useful!" style) ============ */}
          <section
            ref={(el) => {
              trackRefs.current[4] = el;
            }}
            className="relative flex flex-col justify-between px-5 text-center max-w-[460px] mx-auto overflow-hidden"
            style={{
              height: 'var(--stage-h)',
              paddingTop: 'calc(max(var(--sat), 12px) + 64px)',
              paddingBottom: 'calc(max(var(--sab), 14px) + 22px)',
            }}
          >
            <p className="text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-purple-700 shrink-0">
              04 • Myth vs Science
            </p>

            {/* Giant editorial poster stage with cubes strictly around the perimeter! */}
            <div className="relative flex-1 min-h-[260px] max-h-[340px] flex flex-col items-center justify-center my-1">
              {/* Outlined pastel cubes framed around & dropping into the black portal */}
              <div className="pointer-events-none absolute inset-0 flex items-start justify-center pt-4">
                {FINALE_CUBES.map((c, idx) => (
                  <span
                    key={idx}
                    ref={(el) => {
                      finaleCubeRefs.current[idx] = el;
                    }}
                    className="absolute rounded-[11px] border-[2.5px] border-[#171717] shadow-[3px_4px_0_#171717] will-change-transform"
                    style={{
                      backgroundColor: c.bg,
                      width: c.size,
                      height: c.size,
                      zIndex: idx === 5 ? 2 : 1,
                      opacity: 0,
                    }}
                  />
                ))}
              </div>

              <div ref={finaleHeadlineRef} className="relative z-10 -mt-12 will-change-transform">
                <h2 className="font-serif text-[42px] text-[#171717] leading-[1.03] tracking-[-0.03em]">
                  21 days
                  <br />
                  starts it.
                  <br />
                  <span className="italic text-[#2563EB]">66 days</span>
                  <br />
                  wires it.
                </h2>
              </div>

              {/* Bottom portal ellipse */}
              <div
                aria-hidden="true"
                className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[264px] h-[34px] rounded-[50%] bg-[#171717] z-0"
              />
            </div>

            {/* Clean animated science comparison bar + CTA button grounded cleanly */}
            <div ref={finaleCardsRef} className="space-y-3 text-left shrink-0 will-change-transform">
              <div className="rounded-2xl bg-white border border-black/[0.08] px-4 py-3.5 shadow-xs">
                <div className="flex items-center justify-between text-[10.5px] font-extrabold text-neutral-500">
                  <span>1960 • ~21d</span>
                  <span className="text-sky-700">UCL 2009 • Avg 66d</span>
                  <span>254d max</span>
                </div>
                <div className="mt-2 h-2.5 rounded-full bg-neutral-100 overflow-hidden relative">
                  <div
                    ref={finaleScaleBarRef}
                    className="h-full rounded-full origin-left will-change-transform"
                    style={{
                      background:
                        'linear-gradient(90deg, #F59E0B 0%, #38BDF8 38%, #2563EB 100%)',
                      transform: 'scaleX(0.05)',
                    }}
                  />
                </div>
                <p className="text-[12px] text-neutral-600 mt-2.5 leading-relaxed">
                  Dr. Maxwell Maltz (~21d self-image) vs Dr. Phillippa Lally (avg 66d to autopilot). Best news:{' '}
                  <strong className="text-emerald-700">1 slip does NOT ruin your progress.</strong>
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  hapticSuccess();
                  onClose();
                }}
                className="w-full h-12 rounded-full bg-[#171717] text-white text-[14px] font-extrabold active:scale-[0.98] transition shadow-lg"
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
