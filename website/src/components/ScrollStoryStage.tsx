import React, { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ChevronDown, Flame, RotateCcw, Sparkles, Timer, Zap } from 'lucide-react';
import { ADS_FREE_UNTIL_ISO, GITHUB_APK_URL } from '../data/timoraData';

interface ScrollStoryStageProps {
  versionName: string;
  versionCode: number;
  revealed: boolean;
  onOpenInstall: () => void;
  onDarkChange: (isDark: boolean) => void;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const range = (p: number, start: number, end: number) => clamp01((p - start) / (end - start));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function pad2(n: number) {
  return String(Math.floor(n)).padStart(2, '0');
}

const STAGE_FORMS = [
  { label: 'SSJ 1', day: '50d', bar: 'saiyan-bar-gradient', img: '/evolution/boy/boy-06.png', accent: '#FACC15' },
  { label: 'SSJ 2', day: '70d', bar: 'saiyan-bar-gradient', img: '/evolution/boy/boy-07.png', accent: '#EAB308' },
  { label: 'Blue', day: '120d', bar: 'ssj-blue-bar-gradient', img: '/evolution/girl/girl-09.png', accent: '#22D3EE' },
  { label: 'Rosé', day: '150d', bar: 'ssj-rose-bar-gradient', img: '/evolution/girl/girl-10.png', accent: '#F472B6' },
];

const CHAPTER_STOPS = [
  { label: 'Hero', progress: 0 },
  { label: 'Timers', progress: 0.27 },
  { label: 'Evolution', progress: 0.49 },
  { label: 'Free ₹0', progress: 0.72 },
  { label: 'Finale', progress: 0.96 },
];

const AMBIENT_MOTES = [
  { left: '12%', bottom: '12%', delay: '0s', size: 4 },
  { left: '26%', bottom: '28%', delay: '1.3s', size: 3 },
  { left: '42%', bottom: '8%', delay: '2.6s', size: 5 },
  { left: '68%', bottom: '20%', delay: '0.8s', size: 4 },
  { left: '84%', bottom: '10%', delay: '2.0s', size: 3 },
  { left: '92%', bottom: '32%', delay: '3.4s', size: 4 },
];

export const ScrollStoryStage: React.FC<ScrollStoryStageProps> = ({
  versionName,
  versionCode,
  revealed,
  onOpenInstall,
  onDarkChange,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLDivElement | null>(null);
  const blueprintRef = useRef<HTMLDivElement | null>(null);
  const phoneWrapRef = useRef<HTMLDivElement | null>(null);
  const leftCardsRef = useRef<HTMLDivElement | null>(null);
  const rightCrewRef = useRef<HTMLDivElement | null>(null);
  const mobileLeftMascotRef = useRef<HTMLImageElement | null>(null);
  const mobileRightMascotRef = useRef<HTMLImageElement | null>(null);
  const toastLeftRef = useRef<HTMLDivElement | null>(null);
  const toastRightRef = useRef<HTMLDivElement | null>(null);
  const toastBottomRef = useRef<HTMLDivElement | null>(null);
  const captionRef = useRef<HTMLDivElement | null>(null);
  const curtainRef = useRef<HTMLDivElement | null>(null);
  const curtainLineRef = useRef<HTMLDivElement | null>(null);
  const curtainCopyRef = useRef<HTMLDivElement | null>(null);
  const progressRailRef = useRef<HTMLDivElement | null>(null);
  const xpNumRef = useRef<HTMLSpanElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const stageBoxRef = useRef<HTMLDivElement | null>(null);
  const railDotsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const railWrapRef = useRef<HTMLDivElement | null>(null);

  const [chapter, setChapter] = useState<0 | 1 | 2 | 3>(0);
  const [liveSec, setLiveSec] = useState(0);
  const [formIdx, setFormIdx] = useState(0);
  const [manualFormPause, setManualFormPause] = useState(false);

  const chapterRef = useRef<0 | 1 | 2 | 3>(0);
  const darkRef = useRef(false);
  const revealedRef = useRef(revealed);
  const revealScaleRef = useRef(revealed ? 1 : 1.07);
  revealedRef.current = revealed;

  const daysLeftAdFree = Math.max(
    0,
    Math.ceil((new Date(ADS_FREE_UNTIL_ISO).getTime() - Date.now()) / (24 * 3600 * 1000))
  );

  // Tick live timer inside phone screen
  useEffect(() => {
    const id = window.setInterval(() => setLiveSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Auto-cycle character form during Chapter 2 (unless user tapped a chip)
  useEffect(() => {
    if (chapter !== 1 || manualFormPause) return;
    const id = window.setInterval(() => setFormIdx((i) => (i + 1) % STAGE_FORMS.length), 1850);
    return () => window.clearInterval(id);
  }, [chapter, manualFormPause]);

  // Smooth desktop pointer tracking for subtle 3D stage depth
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pointerRef.current.tx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      pointerRef.current.ty = e.clientY / Math.max(1, window.innerHeight) - 0.5;
    };
    const onLeave = () => {
      pointerRef.current.tx = 0;
      pointerRef.current.ty = 0;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  // GPU-composited scroll + pointer choreography
  useEffect(() => {
    let rafId = 0;

    const applyFrame = () => {
      const track = trackRef.current;
      if (!track) return;

      // Smoothly damp pointer parallax & preloader zoom-out reveal
      const ptr = pointerRef.current;
      ptr.x = lerp(ptr.x, ptr.tx, 0.08);
      ptr.y = lerp(ptr.y, ptr.ty, 0.08);
      revealScaleRef.current = lerp(revealScaleRef.current, revealedRef.current ? 1 : 1.07, 0.075);

      const rect = track.getBoundingClientRect();
      const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
      const p = clamp01(-rect.top / maxScroll);
      const isWide = window.innerWidth >= 768;
      const isSm = window.innerWidth >= 640;

      // Top golden progress rail
      if (progressRailRef.current) {
        progressRailRef.current.style.transform = `scaleX(${p})`;
      }

      // Show right-side chapter rail dots only while inside expanded blueprint stage
      if (railWrapRef.current) {
        const showRail = p >= 0.08 && rect.bottom > window.innerHeight * 0.45;
        railWrapRef.current.style.opacity = showRail ? '1' : '0';
        railWrapRef.current.style.pointerEvents = showRail ? 'auto' : 'none';
      }

      // Highlight nearest chapter dot directly without React churn
      let activeDot = 0;
      for (let i = CHAPTER_STOPS.length - 1; i >= 0; i--) {
        if (p >= CHAPTER_STOPS[i].progress - 0.09) {
          activeDot = i;
          break;
        }
      }
      railDotsRef.current.forEach((btn, i) => {
        if (!btn) return;
        if (i === activeDot) {
          btn.style.backgroundColor = '#FACC15';
          btn.style.height = '22px';
          btn.style.opacity = '1';
        } else {
          btn.style.backgroundColor = 'rgba(255,255,255,0.45)';
          btn.style.height = '7px';
          btn.style.opacity = '0.75';
        }
      });

      // Phase A: Hero glides away while Blueprint Grid expands full-bleed
      const expandT = easeInOutCubic(range(p, 0.0, 0.2));
      if (heroRef.current) {
        heroRef.current.style.transform = `translate3d(0, ${-expandT * 145}px, 0) scale(${revealScaleRef.current})`;
        heroRef.current.style.opacity = String(1 - clamp01(expandT * 1.45));
        heroRef.current.style.pointerEvents = expandT > 0.5 ? 'none' : 'auto';
      }

      // Dynamically sit the blueprint card EXACTLY below the hero helper line on ANY screen size!
      const heroEl = heroRef.current;
      const heroNaturalBottom = heroEl
        ? heroEl.offsetTop + heroEl.offsetHeight
        : window.innerHeight * (isWide ? 0.43 : 0.34);
      const startTopPx = Math.min(
        window.innerHeight * 0.56,
        heroNaturalBottom + (isWide ? 24 : 22)
      );
      const startTopPct = (startTopPx / Math.max(1, window.innerHeight)) * 100;

      if (blueprintRef.current) {
        const startSide = isWide ? 4.5 : 3;
        const topPct = lerp(startTopPct, 0, expandT);
        const sidePct = lerp(startSide, 0, expandT);
        const radius = lerp(isWide ? 28 : 22, 0, expandT);
        blueprintRef.current.style.clipPath = `inset(${topPct}% ${sidePct}% 0% ${sidePct}% round ${radius}px ${radius}px 0px 0px)`;
        blueprintRef.current.style.transform = `scale(${lerp(1, revealScaleRef.current, 0.55)})`;
        // Live scrolling blueprint grid parallax drift!
        blueprintRef.current.style.backgroundPosition = `${-ptr.x * 16}px ${-p * 180}px, ${-ptr.x * 16}px ${-p * 180}px, 50% 42%`;
      }

      // Phase B: Phone rises into exact dynamic balance right below captionRef on EVERY screen!
      const phoneRise = easeOutCubic(range(p, 0.0, 0.22));
      const phoneZoom = easeInOutCubic(range(p, 0.56, 0.78));
      const tiltOut = Math.sin(clamp01(range(p, 0.2, 0.72)) * Math.PI);
      const baseScale = isWide ? 0.98 : isSm ? 0.96 : 0.95;
      const zoomAdd = isWide ? 0.09 : 0.06;
      const phoneScale = lerp(isWide ? 0.91 : 0.9, baseScale, phoneRise) + phoneZoom * zoomAdd;

      const capEl = captionRef.current;
      const phoneEl = phoneWrapRef.current;
      let settledPhoneY = isWide ? 44 : 20;
      if (capEl && phoneEl && !isWide) {
        const capBottom = capEl.offsetTop + capEl.offsetHeight;
        const phoneNatH = phoneEl.offsetHeight || 468;
        const scaledH = phoneNatH * (baseScale + phoneZoom * zoomAdd);
        // Phone is flex-centered inside parent (which has pt-14 = 56px)
        const flexCenterTop = (window.innerHeight + 56 - phoneNatH) / 2;
        const desiredTop = capBottom + 26;
        // Adjust for origin-center scale expansion so visual top edge hugs desiredTop!
        const scaleShiftTop = (phoneNatH - scaledH) / 2;
        settledPhoneY = Math.round(desiredTop - scaleShiftTop - flexCenterTop);
        // Keep phone bottom cleanly above mobile mascots / SCROLL cue
        const maxBottomY = Math.round(window.innerHeight - 66 - (flexCenterTop + scaledH + scaleShiftTop));
        settledPhoneY = Math.min(settledPhoneY, maxBottomY);
      }

      const mobileStartY = Math.max(85, Math.round(startTopPx - window.innerHeight * 0.22));
      const phoneY = isWide
        ? lerp(Math.max(175, Math.round(startTopPx - 140)), 44, phoneRise) + lerp(0, 6, phoneZoom)
        : lerp(mobileStartY, settledPhoneY, phoneRise);
      const pRotY = tiltOut * -4 + (isWide ? ptr.x * 8 : 0);
      const pRotX = isWide ? -ptr.y * 5 : 0;

      if (phoneWrapRef.current) {
        phoneWrapRef.current.style.transform = `perspective(1200px) translate3d(${isWide ? ptr.x * 8 : 0}px, ${phoneY}px, 0) scale(${phoneScale}) rotateY(${pRotY}deg) rotateX(${pRotX}deg)`;
      }

      // Desktop flanking tilted habit cards (LEFT) fan outward with depth parallax
      const fanT = easeOutCubic(range(p, 0.08, 0.34));
      const disperseT = easeInOutCubic(range(p, 0.74, 0.9));
      if (leftCardsRef.current) {
        const lx = lerp(0, -48, fanT) - disperseT * 150 + ptr.x * -18;
        const ly = lerp(120, -24, fanT) + ptr.y * -12;
        const rot = lerp(-6, -11, fanT) + ptr.x * 3;
        leftCardsRef.current.style.transform = `translate3d(${lx}px, ${ly}px, 0) rotate(${rot}deg)`;
        leftCardsRef.current.style.opacity = String(1 - disperseT);
      }

      // Desktop flanking Timora characters (RIGHT) crescendo slightly during evolution chapter
      const evoBoost = Math.sin(clamp01(range(p, 0.3, 0.65)) * Math.PI) * 0.07;
      if (rightCrewRef.current) {
        const rx = lerp(0, 48, fanT) + disperseT * 150 + ptr.x * 20;
        const ry = lerp(130, -22, fanT) + ptr.y * 12;
        const rot = lerp(4, 9, fanT) + ptr.x * -3;
        rightCrewRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) rotate(${rot}deg) scale(${1 + evoBoost})`;
        rightCrewRef.current.style.opacity = String(1 - disperseT);
      }

      // Dedicated Mobile corner mascots (visible < md so phones feel JUST as alive!)
      if (mobileLeftMascotRef.current) {
        const mShift = lerp(24, 0, fanT) - disperseT * 60;
        mobileLeftMascotRef.current.style.transform = `translate3d(${mShift}px, ${-fanT * 12}px, 0) rotate(${lerp(-14, -6, fanT)}deg)`;
        mobileLeftMascotRef.current.style.opacity = String(0.95 * (1 - disperseT));
      }
      if (mobileRightMascotRef.current) {
        const mShift = lerp(-24, 0, fanT) + disperseT * 60;
        mobileRightMascotRef.current.style.transform = `translate3d(${mShift}px, ${-fanT * 18}px, 0) rotate(${lerp(12, 5, fanT)}deg)`;
        mobileRightMascotRef.current.style.opacity = String(0.95 * (1 - disperseT));
      }

      // Pop-out Toast Pills (Desktop)
      const tlIn = easeOutCubic(range(p, 0.17, 0.27));
      const tlOut = range(p, 0.38, 0.45);
      if (toastLeftRef.current) {
        const vis = tlIn * (1 - tlOut);
        toastLeftRef.current.style.opacity = String(vis);
        toastLeftRef.current.style.transform = `translate3d(${lerp(48, 0, tlIn) - tlOut * 36}px, ${lerp(16, 0, tlIn)}px, 0) scale(${lerp(0.86, 1, tlIn)})`;
      }

      const trIn = easeOutCubic(range(p, 0.4, 0.5));
      const trOut = range(p, 0.62, 0.69);
      if (toastRightRef.current) {
        const vis = trIn * (1 - trOut);
        toastRightRef.current.style.opacity = String(vis);
        toastRightRef.current.style.transform = `translate3d(${lerp(-48, 0, trIn) + trOut * 36}px, ${lerp(16, 0, trIn)}px, 0) scale(${lerp(0.86, 1, trIn)})`;
      }

      if (xpNumRef.current) {
        const xpT = easeOutCubic(range(p, 0.36, 0.58));
        xpNumRef.current.textContent = Math.round(lerp(120, 4820, xpT)).toLocaleString();
      }

      const tbIn = easeOutCubic(range(p, 0.6, 0.7));
      const tbOut = range(p, 0.81, 0.87);
      if (toastBottomRef.current) {
        const vis = tbIn * (1 - tbOut);
        toastBottomRef.current.style.opacity = String(vis);
        toastBottomRef.current.style.transform = `translate3d(${lerp(-36, 0, tbIn)}px, ${lerp(14, 0, tbIn)}px, 0) scale(${lerp(0.88, 1, tbIn)})`;
      }

      // Chapter caption
      if (captionRef.current) {
        const capIn = range(p, 0.16, 0.24);
        const capOut = range(p, 0.78, 0.85);
        captionRef.current.style.opacity = String(capIn * (1 - capOut));
        captionRef.current.style.transform = `translate3d(0, ${lerp(16, 0, capIn)}px, 0)`;
      }

      // Phase C: Obsidian Finale Curtain
      const cT = easeInOutCubic(range(p, 0.8, 0.94));
      if (curtainRef.current) {
        if (cT <= 0.001) {
          curtainRef.current.style.opacity = '0';
          curtainRef.current.style.pointerEvents = 'none';
          curtainRef.current.style.clipPath = 'inset(42% 32% 42% 32% round 28px)';
        } else {
          curtainRef.current.style.opacity = String(Math.min(1, cT * 1.4));
          curtainRef.current.style.pointerEvents = cT > 0.7 ? 'auto' : 'none';
          curtainRef.current.style.clipPath = `inset(${lerp(42, 0, cT)}% ${lerp(32, 0, cT)}% ${lerp(42, 0, cT)}% ${lerp(32, 0, cT)}% round ${lerp(28, 0, cT)}px)`;
        }
      }

      if (curtainLineRef.current) {
        const lineT = easeOutCubic(range(p, 0.86, 0.96));
        curtainLineRef.current.style.transform = `scaleX(${Math.max(0.06, lineT)})`;
      }

      if (curtainCopyRef.current) {
        const copyT = easeOutCubic(range(p, 0.9, 0.985));
        curtainCopyRef.current.style.opacity = String(copyT);
        curtainCopyRef.current.style.transform = `translate3d(0, ${lerp(24, 0, copyT)}px, 0)`;
      }

      // Discrete chapter updates
      const nextChapter: 0 | 1 | 2 | 3 =
        p >= 0.8 ? 3 : p >= 0.58 ? 2 : p >= 0.36 ? 1 : 0;
      if (nextChapter !== chapterRef.current) {
        chapterRef.current = nextChapter;
        setChapter(nextChapter);
      }

      const nextDark = p >= 0.14 && rect.bottom > 80;
      if (nextDark !== darkRef.current) {
        darkRef.current = nextDark;
        onDarkChange(nextDark);
      }

      rafId = requestAnimationFrame(applyFrame);
    };

    rafId = requestAnimationFrame(applyFrame);
    return () => cancelAnimationFrame(rafId);
  }, [onDarkChange]);

  const jumpToProgress = (targetP: number) => {
    const track = trackRef.current;
    if (!track) return;
    const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
    const y = track.offsetTop + maxScroll * targetP;
    window.scrollTo({ top: y, behavior: 'smooth' });
  };

  const timerStr1 = `${pad2(504 + Math.floor((liveSec + 1981) / 3600))}:${pad2(
    Math.floor(((liveSec + 1981) % 3600) / 60)
  )}:${pad2((liveSec + 1981) % 60)}`;
  const timerStr2 = `${pad2(216 + Math.floor(liveSec / 3600))}:${pad2(
    Math.floor(((liveSec + 942) % 3600) / 60)
  )}:${pad2((liveSec + 942) % 60)}`;
  const timerStr3 = `${pad2(168)}:${pad2(Math.floor(((liveSec + 410) % 3600) / 60))}:${pad2(
    (liveSec + 410) % 60
  )}`;

  const currentForm = STAGE_FORMS[formIdx];

  const chapterHeadline =
    chapter === 0
      ? 'Real-time 24h quit timers. Every second counts.'
      : chapter === 1
        ? 'Your companion evolves every 10th level — Lv 1 to 100.'
        : 'Lifetime free. Zero ads until after March 2027.';

  const mobileChipText =
    chapter === 0
      ? 'Day 9+ • Fire Streak Tab Unlocks'
      : chapter === 1
        ? 'Lv 1 → 100 • Boy & Girl Evolution'
        : '₹0 Lifetime • Zero Ads till Mar 2027';

  return (
    <section
      id="story"
      ref={trackRef}
      className="relative h-[460vh] w-full bg-white"
    >
      {/* Golden hairline scroll progress rail pinned at top */}
      <div
        ref={progressRailRef}
        className="fixed top-0 left-0 right-0 h-[2.5px] bg-[#FACC15] origin-left z-[60] pointer-events-none"
        style={{ transform: 'scaleX(0)' }}
      />

      {/* Right-edge clickable Chapter Progress Rail (desktop) */}
      <div
        ref={railWrapRef}
        className="fixed right-5 top-1/2 -translate-y-1/2 z-40 hidden lg:flex flex-col items-center gap-2.5 transition-opacity duration-300"
        style={{ opacity: 0, pointerEvents: 'none' }}
      >
        {CHAPTER_STOPS.map((stop, i) => (
          <button
            key={stop.label}
            ref={(el) => {
              railDotsRef.current[i] = el;
            }}
            type="button"
            title={stop.label}
            aria-label={`Jump to ${stop.label}`}
            onClick={() => jumpToProgress(stop.progress)}
            className="w-[7px] rounded-full transition-all duration-300 hover:scale-125"
            style={{ height: i === 0 ? '22px' : '7px', backgroundColor: i === 0 ? '#FACC15' : 'rgba(255,255,255,0.45)' }}
          />
        ))}
      </div>

      {/* Sticky 100vh cinematic viewport */}
      <div ref={stageBoxRef} className="sticky top-0 h-screen w-full overflow-hidden bg-white">
        {/* === LAYER 1: Crisp White Opening Hero (Zooms into place as 2s logo preloader zooms out!) === */}
        <div
          id="top"
          ref={heroRef}
          className={`gpu-layer absolute inset-x-0 top-0 z-20 pt-[76px] sm:pt-[84px] md:pt-[86px] px-5 text-center transition-opacity duration-700 ${
            revealed ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <p className="text-[10.5px] sm:text-[11.5px] font-bold uppercase tracking-[0.18em] text-neutral-400 mb-2.5 sm:mb-3">
            Android App • Free For Life
          </p>
          <h1 className="mx-auto max-w-[780px] text-[34px] sm:text-[54px] lg:text-[66px] font-extrabold tracking-[-0.042em] leading-[1.02] text-[#111113]">
            Everything you need
            <br />
            to break bad habits
          </h1>

          <div className="mt-5 sm:mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <a
              href={GITHUB_APK_URL}
              download="Timora.apk"
              className="btn-sheen group inline-flex items-center gap-2 h-11 px-5 sm:px-6 rounded-full bg-[#111113] text-white text-[13.5px] sm:text-[14px] font-semibold hover:bg-[#27272d] active:scale-95 transition-all"
            >
              <ArrowDownToLine className="w-4 h-4 transition-transform group-hover:translate-y-0.5" />
              Download APK
            </a>
            <button
              type="button"
              onClick={onOpenInstall}
              className="btn-sheen inline-flex items-center gap-1.5 h-11 px-5 rounded-full bg-[#FACC15] text-[#111113] text-[13.5px] sm:text-[14px] font-bold hover:bg-[#FDE047] active:scale-95 transition-all"
            >
              Install guide
            </button>
          </div>

          <p className="mt-2.5 text-[11px] sm:text-[11.5px] font-medium text-neutral-400">
            Zero sign-in · Ad-free until after March 2027 · v{versionName}
          </p>
        </div>

        {/* === LAYER 2: Expanding Blueprint-Cobalt Grid Stage === */}
        <div
          ref={blueprintRef}
          data-chapter={String(chapter)}
          className="blueprint-stage gpu-layer absolute inset-0 z-10 overflow-hidden"
          style={{
            clipPath: 'inset(38% 3% 0% 3% round 24px 24px 0px 0px)',
          }}
        >
          {/* Ambient softly rising particles inside blueprint grid */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {AMBIENT_MOTES.map((m, idx) => (
              <span
                key={idx}
                className="anim-drift-up absolute rounded-full bg-white/55"
                style={{
                  left: m.left,
                  bottom: m.bottom,
                  width: `${m.size}px`,
                  height: `${m.size}px`,
                  animationDelay: m.delay,
                }}
              />
            ))}
          </div>

          {/* Floating Chapter Caption inside Blueprint Stage */}
          <div
            ref={captionRef}
            className="gpu-layer absolute top-[74px] sm:top-[68px] md:top-[74px] inset-x-0 z-20 text-center px-4 pointer-events-none"
            style={{ opacity: 0 }}
          >
            <p className="text-[10px] sm:text-[10.5px] font-bold uppercase tracking-[0.2em] text-sky-200/90">
              {chapter === 0 ? '01 / Live Timers' : chapter === 1 ? '02 / Evolution' : '03 / Lifetime Free'}
            </p>
            <h2 className="mt-1 text-[17px] sm:text-[26px] font-extrabold tracking-[-0.03em] text-white drop-shadow-sm leading-tight">
              {chapterHeadline}
            </h2>
            {/* Mobile-only compact live toast chip right under caption */}
            <div className="mt-2 inline-flex sm:hidden items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 px-3 py-1 text-[10.5px] font-bold text-white">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FACC15]" />
              {mobileChipText}
            </div>
          </div>

          {/* Dedicated Mobile Corner Mascots (zero overlap with Scroll cue!) */}
          <img
            ref={mobileLeftMascotRef}
            src="/mascot/flame-happy.png"
            alt="Timora mascot"
            className="gpu-layer md:hidden pointer-events-none absolute left-2 bottom-9 w-[62px] h-[62px] object-contain drop-shadow-[0_12px_18px_rgba(7,22,42,0.38)] z-10"
          />
          <img
            ref={mobileRightMascotRef}
            src={chapter === 1 ? '/mascot/flame-ssj-2.png' : '/mascot/flame-ssj-rose.png'}
            alt="Timora evolved mascot"
            className="gpu-layer md:hidden pointer-events-none absolute right-2 bottom-9 w-[64px] h-[64px] object-contain drop-shadow-[0_12px_18px_rgba(7,22,42,0.38)] z-10 transition-all duration-300"
          />

          {/* Stage Centerpiece Composition */}
          <div className="relative h-full w-full max-w-[1280px] mx-auto flex items-center justify-center pt-14 md:pt-16">
            {/* LEFT FLANK: Tilted Floating Habit Bar Cards (Desktop) */}
            <div
              ref={leftCardsRef}
              className="gpu-layer hidden md:flex flex-col gap-3.5 absolute left-[4%] lg:left-[6%] bottom-[16%] z-10 pointer-events-none"
            >
              <div className="orbit-bob-a w-[212px] rounded-2xl bg-[#16181F] text-white p-3.5 shadow-[0_24px_50px_rgba(7,22,42,0.42)] border border-white/10">
                <div className="flex items-center justify-between text-[10px] font-bold text-white/55 uppercase tracking-wider">
                  <span>Day 50</span>
                  <Zap className="w-3.5 h-3.5 text-[#FACC15]" />
                </div>
                <p className="mt-1.5 text-[14px] font-extrabold tracking-tight">No Doomscrolling</p>
                <div className="mt-2 h-2 rounded-full bg-white/10 overflow-hidden">
                  <div className="relative h-full w-[72%] saiyan-bar-gradient rounded-full bar-sheen-anim overflow-hidden" />
                </div>
              </div>

              <div className="orbit-bob-b ml-5 w-[204px] rounded-2xl bg-[#FACC15] text-[#111113] p-3.5 shadow-[0_22px_46px_rgba(7,22,42,0.34)]">
                <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-[#111113]/65">
                  <span>Iron Will</span>
                  <Flame className="w-3.5 h-3.5 fill-orange-600 text-orange-700 anim-flame-tick" />
                </div>
                <p className="mt-1 text-[16px] font-extrabold tracking-[-0.02em]">
                  Day 9 Fire Streak
                </p>
                <p className="text-[11px] font-semibold text-[#111113]/75 mt-0.5">
                  Animated nav tab unlocks
                </p>
              </div>

              <div className="orbit-bob-a -ml-2 w-[196px] rounded-2xl bg-gradient-to-br from-[#FBCFE8] to-[#F9A8D4] text-[#4C0519] p-3 shadow-[0_18px_40px_rgba(7,22,42,0.28)]">
                <p className="text-[10px] font-extrabold uppercase tracking-wider opacity-70">
                  Day 150 • Rosé
                </p>
                <p className="text-[14px] font-extrabold mt-0.5">Full Year → 365d</p>
              </div>
            </div>

            {/* RIGHT FLANK: Orbiting REAL Timora Characters (Desktop) */}
            <div
              ref={rightCrewRef}
              className="gpu-layer hidden md:block absolute right-[4%] lg:right-[6%] bottom-[12%] w-[260px] h-[360px] z-10 pointer-events-none"
            >
              <img
                src="/mascot/flame-happy.png"
                alt="Happy Flame"
                className="orbit-bob-a absolute top-0 left-0 w-24 h-24 object-contain drop-shadow-[0_18px_28px_rgba(7,22,42,0.35)]"
              />
              <img
                src="/mascot/flame-ssj-2.png"
                alt="SSJ 2 Flame"
                className="orbit-bob-b absolute top-14 right-0 w-28 h-28 object-contain drop-shadow-[0_18px_32px_rgba(250,204,21,0.38)]"
              />
              <img
                src="/evolution/girl/girl-07.png"
                alt="Girl Golden Knight"
                className="orbit-bob-a absolute bottom-16 left-4 w-32 h-32 object-contain drop-shadow-[0_20px_30px_rgba(7,22,42,0.38)]"
              />
              <img
                src="/mascot/flame-ssj-rose.png"
                alt="SSJ Rosé Flame"
                className="orbit-bob-b absolute bottom-0 right-4 w-24 h-24 object-contain drop-shadow-[0_18px_28px_rgba(219,39,119,0.42)]"
              />
            </div>

            {/* CENTER PINNED PHONE + POPPING BEZEL TOASTS */}
            <div
              ref={phoneWrapRef}
              className="gpu-layer relative z-20 w-[252px] sm:w-[292px] md:w-[300px]"
            >
              {/* Pop-out Toast LEFT (Chapter 0, Desktop) */}
              <div
                ref={toastLeftRef}
                className="gpu-layer hidden sm:flex items-center gap-2.5 absolute top-[88px] -left-[155px] md:-left-[165px] z-30 w-[208px] md:w-[214px] rounded-2xl bg-white text-[#111113] px-3.5 py-2.5 shadow-[0_18px_40px_rgba(7,22,42,0.35)] border border-neutral-100 pointer-events-none"
                style={{ opacity: 0 }}
              >
                <span className="w-8 h-8 rounded-xl bg-orange-100 flex items-center justify-center shrink-0">
                  <Flame className="w-4 h-4 text-orange-600 fill-orange-500 anim-flame-tick" />
                </span>
                <div className="leading-tight">
                  <p className="text-[11.5px] font-extrabold">Fire Streak Unlocked</p>
                  <p className="text-[10px] font-semibold text-neutral-500">Day 9+ • NoFap &amp; Retention</p>
                </div>
              </div>

              {/* Pop-out Toast RIGHT (Chapter 1, Desktop) */}
              <div
                ref={toastRightRef}
                className="gpu-layer hidden sm:flex items-center gap-2.5 absolute top-[156px] -right-[160px] md:-right-[172px] z-30 w-[212px] md:w-[218px] rounded-2xl bg-[#111113] text-white px-3.5 py-2.5 shadow-[0_18px_42px_rgba(7,22,42,0.44)] border border-white/15 pointer-events-none"
                style={{ opacity: 0 }}
              >
                <span className="w-8 h-8 rounded-xl bg-[#FACC15]/20 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-[#FACC15]" />
                </span>
                <div className="leading-tight">
                  <p className="text-[11.5px] font-extrabold text-[#FDE047]">Evolution Triggered</p>
                  <p className="text-[10px] font-semibold text-white/65">Boy &amp; Girl • Every 10th Lv</p>
                </div>
              </div>

              {/* Pop-out Toast BOTTOM RIGHT (Chapter 2, Desktop) */}
              <div
                ref={toastBottomRef}
                className="gpu-layer hidden sm:flex items-center gap-2.5 absolute bottom-[78px] -right-[150px] md:-right-[162px] z-30 w-[200px] md:w-[208px] rounded-2xl bg-white text-[#111113] px-3.5 py-2.5 shadow-[0_18px_40px_rgba(7,22,42,0.38)] pointer-events-none"
                style={{ opacity: 0 }}
              >
                <span className="w-7 h-7 rounded-full bg-emerald-500 text-white text-[12px] font-extrabold flex items-center justify-center shrink-0">
                  ✓
                </span>
                <div className="leading-tight">
                  <p className="text-[11.5px] font-extrabold">Zero Subscription</p>
                  <p className="text-[10px] font-semibold text-neutral-500">Ads only after Mar 2027</p>
                </div>
              </div>

              {/* Physical Phone Frame */}
              <div className="phone-bezel rounded-[38px] sm:rounded-[42px] p-[7px] sm:p-[8px]">
                <div className="relative h-[476px] sm:h-[504px] md:h-[512px] w-full rounded-[31px] sm:rounded-[34px] bg-white overflow-hidden flex flex-col">
                  {/* Dynamic Island + Status Bar */}
                  <div className="pt-2.5 px-5 sm:px-6 pb-2 flex items-center justify-between text-[9.5px] sm:text-[10px] font-bold text-[#111113] shrink-0">
                    <span>00:16</span>
                    <div className="w-[66px] sm:w-[74px] h-[18px] sm:h-[20px] rounded-full bg-[#0D0E11]" />
                    <span>5G 100%</span>
                  </div>

                  {/* === PHONE SCREEN CHAPTER 0: LIVE 24H QUIT TIMERS === */}
                  <div
                    className={`absolute inset-x-0 top-[40px] sm:top-[44px] bottom-0 px-3.5 sm:px-4 pt-2.5 sm:pt-3 pb-3.5 sm:pb-4 flex flex-col transition-all duration-500 ${
                      chapter === 0 ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-6 pointer-events-none'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <span className="text-[19px] sm:text-[22px] font-extrabold tracking-[-0.03em] text-[#171717]">
                          Timora
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9px] sm:text-[9.5px] font-extrabold">
                          <Timer className="w-2.5 h-2.5" />
                          Live 24h
                        </span>
                      </div>
                      <span className="text-[9.5px] sm:text-[10px] font-semibold text-neutral-400">3 live</span>
                    </div>

                    {/* Overall mini level bar */}
                    <div className="mt-2.5 sm:mt-3 rounded-[16px] sm:rounded-[18px] bg-[#F3F8FF] border border-sky-100 p-2 sm:p-2.5 flex items-center gap-2">
                      <img
                        src="/evolution/girl/girl-02.png"
                        alt="Toddler"
                        className="w-9 h-9 sm:w-10 sm:h-10 object-contain shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between text-[10px] sm:text-[10.5px] font-extrabold text-[#171717]">
                          <span>Lv 10/100 • Toddler</span>
                          <span className="text-sky-600">60%</span>
                        </div>
                        <div className="mt-1 h-1.5 rounded-full bg-sky-100 overflow-hidden">
                          <div className="relative h-full w-[60%] rounded-full bg-sky-500 bar-sheen-anim overflow-hidden" />
                        </div>
                      </div>
                    </div>

                    {/* Real pastel habit bars */}
                    <div className="mt-3 space-y-2 sm:space-y-2.5">
                      <div className="relative h-[52px] sm:h-[58px] rounded-[18px] sm:rounded-[20px] bg-white border border-neutral-100 shadow-sm overflow-hidden flex items-center justify-between px-2.5 sm:px-3">
                        <div className="absolute inset-y-0 left-0 w-[56%] bg-[#C6E5DC] rounded-[18px] sm:rounded-[20px]" />
                        <div className="relative z-10 flex items-center gap-2">
                          <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white/75 flex items-center justify-center text-[10px] font-bold">
                            ⚡
                          </span>
                          <div>
                            <p className="text-[11.5px] sm:text-[12.5px] font-extrabold text-[#171717] leading-tight">NoFap</p>
                            <p className="text-[8.5px] sm:text-[9px] font-semibold text-neutral-600">Lv 5 • 37d</p>
                          </div>
                        </div>
                        <div className="relative z-10 text-right">
                          <p className="text-[13px] sm:text-[14.5px] font-semibold text-[#171717] tabular-nums leading-none">
                            {timerStr1}
                          </p>
                          <p className="text-[9px] sm:text-[9.5px] font-bold text-neutral-500 tabular-nums mt-0.5">21/37</p>
                        </div>
                      </div>

                      <div className="relative h-[52px] sm:h-[58px] rounded-[18px] sm:rounded-[20px] bg-white border border-neutral-100 shadow-sm overflow-hidden flex items-center justify-between px-2.5 sm:px-3">
                        <div className="absolute inset-y-0 left-0 w-[82%] bg-[#FEF0A8] rounded-[18px] sm:rounded-[20px]" />
                        <div className="relative z-10 flex items-center gap-2">
                          <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white/75 flex items-center justify-center text-[10px]">
                            🔥
                          </span>
                          <div>
                            <p className="text-[11.5px] sm:text-[12.5px] font-extrabold text-[#171717] leading-tight">No Reels</p>
                            <p className="text-[8.5px] sm:text-[9px] font-semibold text-neutral-600">Lv 2 • Fire</p>
                          </div>
                        </div>
                        <div className="relative z-10 text-right">
                          <p className="text-[13px] sm:text-[14.5px] font-semibold text-[#171717] tabular-nums leading-none">
                            {timerStr2}
                          </p>
                          <p className="text-[9px] sm:text-[9.5px] font-bold text-neutral-500 tabular-nums mt-0.5">9/11</p>
                        </div>
                      </div>

                      <div className="relative h-[52px] sm:h-[58px] rounded-[18px] sm:rounded-[20px] bg-white border border-neutral-100 shadow-sm overflow-hidden flex items-center justify-between px-2.5 sm:px-3">
                        <div className="absolute inset-y-0 left-0 w-[44%] bg-[#E6D9F8] rounded-[18px] sm:rounded-[20px]" />
                        <div className="relative z-10 flex items-center gap-2">
                          <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white/75 flex items-center justify-center text-[10px]">
                            🍬
                          </span>
                          <div>
                            <p className="text-[11.5px] sm:text-[12.5px] font-extrabold text-[#171717] leading-tight">No Sugar</p>
                            <p className="text-[8.5px] sm:text-[9px] font-semibold text-neutral-600">Start • 9d</p>
                          </div>
                        </div>
                        <div className="relative z-10 text-right">
                          <p className="text-[13px] sm:text-[14.5px] font-semibold text-[#171717] tabular-nums leading-none">
                            {timerStr3}
                          </p>
                          <p className="text-[9px] sm:text-[9.5px] font-bold text-neutral-500 tabular-nums mt-0.5">7/9</p>
                        </div>
                      </div>
                    </div>

                    <p className="mt-2.5 text-center text-[8.5px] sm:text-[9.5px] font-semibold text-neutral-400">
                      Swipe right: Edit • Swipe left: Fall &amp; Delete • Hold: Days+
                    </p>

                    <div className="mt-auto pt-2.5 flex items-center justify-around border-t border-neutral-100 text-[9px] sm:text-[9.5px] font-bold text-neutral-400">
                      <span className="px-2.5 py-1 rounded-full bg-[#B4F2C8] text-[#111113]">Today</span>
                      <span className="text-orange-500 flex items-center gap-0.5">
                        <Flame className="w-3 h-3 fill-orange-500 anim-flame-tick" />
                        21d
                      </span>
                      <span>Calendar</span>
                      <span>Settings</span>
                    </div>
                  </div>

                  {/* === PHONE SCREEN CHAPTER 1: EVOLUTION & SAIYAN FORMS (INTERACTIVE!) === */}
                  <div
                    className={`absolute inset-x-0 top-[40px] sm:top-[44px] bottom-0 px-3.5 sm:px-4 pt-2.5 sm:pt-3 pb-3.5 sm:pb-4 bg-[#0D1017] text-white flex flex-col transition-all duration-500 ${
                      chapter === 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6 pointer-events-none'
                    }`}
                  >
                    <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/50 text-center">
                      Boy &amp; Girl Evolution Path
                    </p>
                    <h3 className="text-[17px] sm:text-[19px] font-extrabold text-center tracking-[-0.02em] mt-0.5">
                      {currentForm.label} • {currentForm.day}
                    </h3>

                    <div className="relative flex-1 flex items-center justify-center my-1">
                      <div
                        className="anim-aura absolute w-36 h-36 sm:w-40 sm:h-40 rounded-full blur-[42px]"
                        style={{ backgroundColor: `${currentForm.accent}66` }}
                      />
                      {currentForm.label === 'SSJ 2' && (
                        <svg viewBox="0 0 120 120" className="anim-spark-flash absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
                          <path d="M24 30 L14 54 L28 58 L18 82" stroke="#38BDF8" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                          <path d="M96 28 L108 50 L94 56 L104 82" stroke="#FDE047" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                        </svg>
                      )}
                      <img
                        key={currentForm.label}
                        src={currentForm.img}
                        alt={currentForm.label}
                        className="orbit-bob-a relative z-10 max-h-[168px] sm:max-h-[192px] w-auto object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.45)] transition-all duration-500"
                      />
                    </div>

                    <div className="rounded-2xl bg-white/[0.07] border border-white/10 p-2.5 sm:p-3">
                      <div className="flex items-center justify-between text-[10.5px] sm:text-[11px] font-bold">
                        <span className="text-white/60">Total XP Earned</span>
                        <span className="text-[#FACC15] tabular-nums">
                          <span ref={xpNumRef}>120</span> XP
                        </span>
                      </div>
                      <div className="mt-1.5 sm:mt-2 h-2 rounded-full bg-white/10 overflow-hidden">
                        <div className={`relative h-full w-[78%] rounded-full ${currentForm.bar} bar-sheen-anim overflow-hidden transition-all duration-500`} />
                      </div>
                      <div className="mt-2 grid grid-cols-4 gap-1.5 text-center">
                        {STAGE_FORMS.map((f, idx) => (
                          <button
                            key={f.label}
                            type="button"
                            onClick={() => {
                              setManualFormPause(true);
                              setFormIdx(idx);
                            }}
                            className={`rounded-lg py-1.5 text-[9.5px] font-bold transition active:scale-95 ${
                              idx === formIdx
                                ? 'bg-white text-[#111113]'
                                : 'bg-white/5 text-white/60 hover:bg-white/15'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* === PHONE SCREEN CHAPTER 2+: HONEST FALL + LIFETIME FREE ₹0 === */}
                  <div
                    className={`absolute inset-x-0 top-[40px] sm:top-[44px] bottom-0 px-3.5 sm:px-4 pt-2.5 sm:pt-3 pb-3.5 sm:pb-4 bg-gradient-to-b from-[#FFFFFF] via-[#F7F9FC] to-[#EEF4FF] flex flex-col justify-between transition-all duration-500 ${
                      chapter >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6 pointer-events-none'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10.5px] font-bold uppercase tracking-wider text-neutral-400">
                          Fall &amp; Recover
                        </span>
                        <RotateCcw className="w-3.5 h-3.5 text-neutral-400" />
                      </div>
                      <div className="mt-2 rounded-2xl bg-white border border-neutral-200/80 p-2.5 sm:p-3 shadow-sm">
                        <div className="flex items-center justify-between text-[11px] font-extrabold text-[#111113]">
                          <span>Logged a Fall</span>
                          <span className="text-rose-600 tabular-nums">−40 XP</span>
                        </div>
                        <p className="text-[10px] sm:text-[10.5px] text-neutral-500 mt-1">
                          “Late night scroll trigger. Restarting stronger.”
                        </p>
                      </div>
                    </div>

                    <div className="rounded-[22px] bg-[#0D0F14] text-white p-3.5 sm:p-4 shadow-xl">
                      <p className="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-300">
                        Transparent Pricing
                      </p>
                      <p className="mt-1 text-[34px] sm:text-[38px] font-extrabold leading-none tracking-[-0.04em] tabular-nums">
                        ₹0<span className="text-[13px] font-semibold text-white/55 ml-1">/ lifetime</span>
                      </p>
                      <p className="mt-2 text-[10.5px] sm:text-[11px] leading-relaxed text-white/70">
                        Zero ads for the next <strong className="text-white">{daysLeftAdFree} days</strong> (until after March 2027). Paid option later is only to remove ads.
                      </p>
                      <div className="mt-3 h-9 sm:h-10 rounded-full bg-[#FACC15] text-[#111113] text-[11.5px] sm:text-[12px] font-extrabold flex items-center justify-center">
                        Free Forever • No Charge
                      </div>
                    </div>

                    <div className="text-center text-[9.5px] font-semibold text-neutral-500">
                      Built by Arigato Labs • OTA updates built-in
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Subtle scroll prompt (always clear of clipped side edge & mobile mascots!) */}
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-16 flex items-center gap-1 text-white/80 text-[10px] sm:text-[10.5px] font-semibold tracking-wider uppercase pointer-events-none">
            <span>Scroll</span>
            <ChevronDown className="w-3.5 h-3.5 anim-scroll-cue" />
          </div>
        </div>

        {/* === LAYER 3: Deep Obsidian Curtain Finale === */}
        <div
          ref={curtainRef}
          className="gpu-layer absolute inset-0 z-30 bg-[#0A0B0D] text-white flex flex-col items-center justify-center px-6 text-center"
          style={{ opacity: 0, pointerEvents: 'none' }}
        >
          <div className="w-full max-w-[240px] sm:max-w-[280px] h-[5px] rounded-full bg-white/15 overflow-hidden mb-7 sm:mb-8">
            <div
              ref={curtainLineRef}
              className="gpu-layer h-full w-full rounded-full bg-[#FACC15] origin-left"
              style={{ transform: 'scaleX(0.08)' }}
            />
          </div>

          <div
            ref={curtainCopyRef}
            className="gpu-layer max-w-[600px]"
            style={{ opacity: 0 }}
          >
            <img
              src="/mascot/flame-all-done.png"
              alt="All Done Chill Flame"
              className="orbit-bob-a mx-auto w-20 h-20 sm:w-24 sm:h-24 object-contain mb-4 drop-shadow-[0_14px_30px_rgba(250,204,21,0.22)]"
            />
            <h2 className="text-[32px] sm:text-[52px] font-extrabold tracking-[-0.04em] leading-[1.04]">
              Break the loop.
              <br />
              Keep it forever.
            </h2>
            <p className="mt-3.5 sm:mt-4 text-[14.5px] sm:text-[17px] text-white/65 font-medium max-w-[440px] mx-auto leading-relaxed">
              Lifetime free. Zero ads until after March 2027. Direct APK — no login required to download.
            </p>
            <div className="mt-6 sm:mt-7 flex flex-wrap items-center justify-center gap-3">
              <a
                href={GITHUB_APK_URL}
                download="Timora.apk"
                className="btn-sheen inline-flex items-center gap-2.5 h-12 px-7 rounded-full bg-[#FACC15] text-[#111113] text-[14.5px] sm:text-[15px] font-extrabold hover:bg-[#FDE047] active:scale-95 transition-all"
              >
                <ArrowDownToLine className="w-4 h-4" />
                Download Timora v{versionName}
              </a>
              <button
                type="button"
                onClick={onOpenInstall}
                className="inline-flex items-center gap-2 h-12 px-6 rounded-full border border-white/20 text-white text-[14px] sm:text-[14.5px] font-semibold hover:bg-white/10 active:scale-95 transition"
              >
                Install steps
              </button>
            </div>
            <p className="mt-3 text-[11px] sm:text-[11.5px] text-white/40">
              Signed APK • Build {versionCode} • ~28.3 MB • Android 8+
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
