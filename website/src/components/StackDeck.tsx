import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  Check,
  ChevronDown,
  Copy,
  FileCheck2,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import {
  ADS_FREE_UNTIL_ISO,
  EVOLUTION_ROADMAP,
  GITHUB_APK_FALLBACK_URL,
  GITHUB_APK_URL,
  GITHUB_REPO,
  MILESTONE_LADDER,
  type VersionManifest,
} from '../data/timoraData';
import { InteractiveHangingMascot } from './InteractiveHangingMascot';

interface StackDeckProps {
  manifest: VersionManifest;
  onOpenInstall: () => void;
}

const STAGE_QUOTES = [
  'Small sparks build legends.',
  'Consistency beats talent.',
  'Autopilot broken!',
  'Focus sharper every day.',
  'Unshakable teen grit!',
  'Golden SSJ 1 unlocked ⚡',
  'Lightning strikes at Lv 60!',
  'Full golden mane power!',
  'Calm god-level cyan.',
  'Crowned Rosé Champion!',
];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * Real sticky slide deck where every card physically slides UP and stacks
 * directly ON TOP of the previous card (all slides are direct siblings so
 * native `position: sticky` stays locked throughout the whole deck!).
 */
export const StackDeck: React.FC<StackDeckProps> = ({ manifest, onOpenInstall }) => {
  const [gender, setGender] = useState<'boy' | 'girl'>('boy');
  const [stageIdx, setStageIdx] = useState(5);
  const [milestoneIdx, setMilestoneIdx] = useState(7);
  const [jumping, setJumping] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);
  const [quote, setQuote] = useState<{ text: string; key: number } | null>(null);
  const quoteTimerRef = useRef<number | null>(null);

  const [copiedSha, setCopiedSha] = useState(false);
  const [showAllReleases, setShowAllReleases] = useState(false);
  const [uniformCardMinH, setUniformCardMinH] = useState<number>(0);

  const slideRefs = useRef<Array<HTMLElement | null>>([]);
  const releaseCardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const deckNavDotRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const deckWrapRef = useRef<HTMLDivElement | null>(null);
  const deckRailRef = useRef<HTMLDivElement | null>(null);

  const stage = EVOLUTION_ROADMAP[stageIdx];
  const milestone = MILESTONE_LADDER[milestoneIdx];
  const activeImg = gender === 'girl' ? stage.girlImg : stage.boyImg;
  const activeTitle = gender === 'girl' ? stage.girlTitle : stage.boyTitle;

  const daysLeft = Math.max(
    0,
    Math.ceil((new Date(ADS_FREE_UNTIL_ISO).getTime() - Date.now()) / (24 * 3600 * 1000))
  );

  const visibleReleases = showAllReleases
    ? manifest.releases
    : manifest.releases.slice(0, 5);

  const auraBg =
    stage.aura === 'rose'
      ? 'rgba(219, 39, 119, 0.28)'
      : stage.aura === 'blue'
        ? 'rgba(6, 182, 212, 0.28)'
        : stage.aura === 'ssj3'
          ? 'rgba(234, 88, 12, 0.28)'
          : stage.aura === 'ssj2'
            ? 'rgba(234, 179, 8, 0.34)'
            : stage.aura === 'ssj1'
              ? 'rgba(251, 191, 36, 0.30)'
              : stage.aura === 'sky'
                ? 'rgba(56, 189, 248, 0.22)'
                : 'rgba(148, 163, 184, 0.14)';

  const fillPct = Math.min(
    100,
    Math.max(10, Math.round(((milestoneIdx + 1) / MILESTONE_LADDER.length) * 100))
  );

  const triggerJump = () => {
    setJumping(false);
    setRippleKey((k) => k + 1);
    window.requestAnimationFrame(() => setJumping(true));
    window.setTimeout(() => setJumping(false), 640);

    setQuote({ text: STAGE_QUOTES[stageIdx] ?? stage.reward, key: Date.now() });
    if (quoteTimerRef.current) window.clearTimeout(quoteTimerRef.current);
    quoteTimerRef.current = window.setTimeout(() => setQuote(null), 2150);
  };

  const copySha = async () => {
    if (!manifest.sha256) return;
    try {
      await navigator.clipboard.writeText(manifest.sha256);
      setCopiedSha(true);
      window.setTimeout(() => setCopiedSha(false), 1800);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    return () => {
      if (quoteTimerRef.current) window.clearTimeout(quoteTimerRef.current);
    };
  }, []);

  // Uniform compact card height (capped cleanly so short cards like v2.0.0 have
  // no huge empty space while long releases scroll cleanly inside the card — zero bleed!)
  useEffect(() => {
    const compute = () => {
      const mobile = window.innerWidth < 640;
      setUniformCardMinH(mobile ? 372 : 340);
    };
    compute();
    window.addEventListener('resize', compute);
    return () => window.removeEventListener('resize', compute);
  }, []);

  // GPU-composited continuous stacking depth animation (60-120fps, zero re-renders)
  useEffect(() => {
    let rafId = 0;

    const tick = () => {
      const vh = window.innerHeight;
      const cards = slideRefs.current;
      const desktop = window.innerWidth >= 768;

      // Shrink & softly dim each main slide (01..03) as the NEXT slide glides over it
      for (let i = 0; i < 3; i++) {
        const card = cards[i];
        const nextCard = cards[i + 1];
        if (!card || !nextCard) continue;
        const nextTop = nextCard.getBoundingClientRect().top;
        const cover = clamp01((vh - nextTop) / (vh * 0.85));
        const scale = 1 - cover * (desktop ? 0.045 : 0.025);
        const yPush = -cover * 8;
        const bright = 1 - cover * 0.14;
        card.style.transform = `translate3d(0, ${yPush}px, 0) scale(${scale})`;
        card.style.filter = `brightness(${bright})`;
      }

      // Nested release deck inside Slide 04: keep IDENTICAL left/right alignment
      // (no crooked width shrink!) and darken/recede smoothly as next card slides straight over it.
      const rels = releaseCardRefs.current;
      for (let i = 0; i < rels.length; i++) {
        const rc = rels[i];
        const nextRc = rels[i + 1];
        if (!rc) continue;
        if (!nextRc) {
          rc.style.filter = 'brightness(1)';
          continue;
        }
        const rcRect = rc.getBoundingClientRect();
        const nextRect = nextRc.getBoundingClientRect();
        const cover = clamp01((rcRect.bottom - nextRect.top) / Math.max(120, rcRect.height));
        rc.style.filter = `brightness(${1 - cover * 0.22})`;
      }

      // Floating right-edge deck indicator dots
      if (deckWrapRef.current && deckRailRef.current) {
        const wr = deckWrapRef.current.getBoundingClientRect();
        const show = wr.top < vh * 0.4 && wr.bottom > vh * 0.45;
        deckRailRef.current.style.opacity = show ? '1' : '0';
        deckRailRef.current.style.pointerEvents = show ? 'auto' : 'none';

        let activeIdx = 0;
        for (let i = 0; i < cards.length; i++) {
          const c = cards[i];
          if (c && c.getBoundingClientRect().top <= vh * 0.42) {
            activeIdx = i;
          }
        }
        deckNavDotRefs.current.forEach((btn, i) => {
          if (!btn) return;
          if (i === activeIdx) {
            btn.style.height = '22px';
            btn.style.backgroundColor = '#111113';
            btn.style.opacity = '1';
          } else {
            btn.style.height = '7px';
            btn.style.backgroundColor = '#9CA3AF';
            btn.style.opacity = '0.55';
          }
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [visibleReleases.length]);

  const jumpToSlide = (idx: number) => {
    const el = slideRefs.current[idx];
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const SLIDE_LABELS = ['Evolutions', 'Free ₹0', 'Install', 'Releases', 'Download'];

  return (
    <div
      ref={deckWrapRef}
      id="deck"
      className="relative bg-[#EFF0F3] px-3 sm:px-6 md:px-8 pt-10 sm:pt-14 pb-10 sm:pb-14 overflow-x-clip"
    >
      {/* Floating slide-deck indicator dots (desktop) */}
      <div
        ref={deckRailRef}
        className="fixed right-3 lg:right-5 top-1/2 -translate-y-1/2 z-40 hidden lg:flex flex-col items-center gap-2.5 px-1.5 py-2.5 rounded-full bg-white/90 backdrop-blur-md border border-neutral-200/85 shadow-sm transition-opacity duration-300"
        style={{ opacity: 0, pointerEvents: 'none' }}
      >
        {SLIDE_LABELS.map((label, i) => (
          <button
            key={label}
            ref={(el) => {
              deckNavDotRefs.current[i] = el;
            }}
            type="button"
            title={label}
            aria-label={`Jump to ${label}`}
            onClick={() => jumpToSlide(i)}
            className="w-[7px] rounded-full transition-all duration-300 hover:scale-125"
            style={{ height: i === 0 ? '22px' : '7px', backgroundColor: i === 0 ? '#111113' : '#9CA3AF' }}
          />
        ))}
      </div>

      {/* Slides 01-03 sit in their own stack wrapper so Slide 03 never peeks out under Slide 04 */}
      <div className="mx-auto max-w-[1160px] flex flex-col gap-16 sm:gap-24 lg:gap-28">
        {/* ================================================================
            SLIDE 01 — PAPER WHITE — INTERACTIVE EVOLUTIONS (Boy/Girl + 365d)
            ================================================================ */}
        <article
          id="evolution"
          ref={(el) => {
            slideRefs.current[0] = el;
          }}
          className="sticky top-[60px] sm:top-[68px] z-[1] origin-top rounded-[28px] sm:rounded-[36px] bg-white paper-grid border border-neutral-200/90 shadow-[0_24px_60px_rgba(17,17,19,0.09)] p-5 sm:p-8 lg:p-10 will-change-transform"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-neutral-200/80">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-400">
                Slide 01 / 05 · Level 1 → 100
              </p>
              <h2 className="mt-1 text-[25px] sm:text-[38px] lg:text-[42px] font-extrabold tracking-[-0.04em] leading-[1.04] text-[#111113]">
                Ten evolutions. One habit bar.
              </h2>
            </div>

            <div className="inline-flex rounded-full bg-neutral-100 p-1 border border-neutral-200/80">
              {(['boy', 'girl'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className={`h-9 px-4 sm:px-5 rounded-full text-[12.5px] font-bold transition-all active:scale-95 ${
                    gender === g
                      ? 'bg-[#111113] text-white shadow-sm'
                      : 'text-neutral-600 hover:text-[#111113]'
                  }`}
                >
                  {g === 'boy' ? 'Boy (10/10)' : 'Girl (10/10)'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 pt-6 items-center">
            <div className="lg:col-span-6 flex flex-col items-center">
              <button
                type="button"
                onClick={triggerJump}
                className="relative w-full h-[210px] sm:h-[260px] flex items-center justify-center cursor-pointer focus:outline-none group"
                aria-label={`Jump ${activeTitle}`}
              >
                {rippleKey > 0 && (
                  <span
                    key={rippleKey}
                    className="anim-tap-ripple absolute w-36 h-36 rounded-full border-2 pointer-events-none"
                    style={{ borderColor: stage.accent }}
                  />
                )}
                {quote && (
                  <div
                    key={quote.key}
                    className="anim-bubble-pop pointer-events-none absolute top-0 left-1/2 z-30 w-max max-w-[220px] rounded-full bg-[#111113] text-white px-3.5 py-1.5 text-[11.5px] font-bold shadow-lg"
                  >
                    {quote.text}
                  </div>
                )}
                <div
                  className="anim-aura absolute w-48 h-48 rounded-full blur-[54px] pointer-events-none transition-colors duration-500"
                  style={{ background: auraBg }}
                />
                {(stage.aura === 'ssj2' || stage.aura === 'ssj3') && (
                  <svg viewBox="0 0 180 180" className="anim-spark-flash absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
                    <path d="M40 42 L26 68 L44 74 L30 112" stroke="#38BDF8" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                    <path d="M140 36 L156 64 L138 70 L150 108" stroke="#FACC15" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                  </svg>
                )}
                <img
                  key={`${gender}-${stage.stage}`}
                  src={activeImg}
                  alt={`${activeTitle} (${stage.levels})`}
                  className={`relative z-10 max-h-[195px] sm:max-h-[246px] w-auto object-contain drop-shadow-[0_18px_28px_rgba(17,17,19,0.14)] transition-transform duration-300 group-hover:scale-105 ${
                    jumping ? 'anim-jump-tap' : 'orbit-bob-a'
                  }`}
                />
              </button>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-neutral-400">
                Stage {stage.stage} · {stage.levels} · Tap character
              </p>
              <h3 className="text-[22px] sm:text-[26px] font-extrabold tracking-[-0.03em] text-[#111113]">
                {activeTitle}
              </h3>
              <p className="mt-1 inline-flex items-center gap-1.5 text-[12px] font-semibold text-neutral-600">
                <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: stage.accent }} />
                {stage.reward}
              </p>
            </div>

            <div className="lg:col-span-6 space-y-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-400 mb-2.5">
                  Preview Stage (Tap any)
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {EVOLUTION_ROADMAP.map((item, idx) => {
                    const active = idx === stageIdx;
                    return (
                      <button
                        key={item.stage}
                        type="button"
                        onClick={() => {
                          setStageIdx(idx);
                          setRippleKey((k) => k + 1);
                        }}
                        className={`h-10 sm:h-11 rounded-xl text-[12px] font-bold border transition-all active:scale-95 ${
                          active
                            ? 'bg-[#111113] text-white border-[#111113] shadow-sm'
                            : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400'
                        }`}
                      >
                        S{item.stage}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between mb-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-400">
                    Cumulative Habit Bar
                  </p>
                  <span className="text-[13px] font-extrabold text-[#111113] tabular-nums">
                    {milestone.days}d goal
                  </span>
                </div>
                <div className="relative h-12 sm:h-14 rounded-2xl bg-neutral-100 border border-neutral-200/80 overflow-hidden flex items-center justify-between px-4">
                  <div
                    className={`absolute inset-y-0 left-0 rounded-2xl transition-all duration-500 bar-sheen-anim overflow-hidden ${milestone.barClass}`}
                    style={{ width: `${fillPct}%` }}
                  />
                  <span className="relative z-10 text-[12.5px] sm:text-[13px] font-extrabold text-[#111113]">
                    {milestone.label}
                  </span>
                  <span className="relative z-10 text-[12px] sm:text-[13px] font-bold text-[#111113]/80 tabular-nums">
                    7d → 365d
                  </span>
                </div>
                <p className="mt-2 text-[12.5px] sm:text-[13px] text-neutral-600 font-medium">
                  {milestone.note}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {MILESTONE_LADDER.map((m, idx) => {
                    const active = idx === milestoneIdx;
                    return (
                      <button
                        key={m.days}
                        type="button"
                        onClick={() => setMilestoneIdx(idx)}
                        className={`h-7 sm:h-8 px-2.5 rounded-full text-[11px] font-bold border tabular-nums transition-all active:scale-95 ${
                          active
                            ? 'bg-[#111113] text-white border-[#111113]'
                            : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400'
                        }`}
                      >
                        {m.days}d
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </article>

        {/* ================================================================
            SLIDE 02 — DEEP OBSIDIAN — ₹0 LIFETIME FREE & AD-FREE PROMISE
            ================================================================ */}
        <article
          id="promise"
          ref={(el) => {
            slideRefs.current[1] = el;
          }}
          className="sticky top-[74px] sm:top-[84px] z-[2] origin-top rounded-[28px] sm:rounded-[36px] bg-[#0B0D12] text-white border border-white/10 shadow-[0_-10px_40px_rgba(0,0,0,0.18),0_30px_80px_rgba(0,0,0,0.28)] p-6 sm:p-10 lg:p-12 overflow-hidden will-change-transform"
        >
          <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-emerald-400/15 blur-[100px]" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-[#FACC15]/10 blur-[100px]" />

          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/45">
            Slide 02 / 05 · Transparent Promise
          </p>

          <div className="relative z-10 mt-5 sm:mt-7 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <h2 className="text-[32px] sm:text-[48px] lg:text-[56px] font-extrabold tracking-[-0.045em] leading-[1.02]">
                Lifetime free.
                <br />
                <span className="text-[#FACC15]">No charge. Ever.</span>
              </h2>
              <p className="mt-5 text-[14.5px] sm:text-[16.5px] leading-[1.68] text-white/70 max-w-[520px]">
                Every habit bar, live 24h quit timer, cloud backup, and all 20 Boy/Girl evolution artworks stay free for life. Right now Timora has <strong className="text-white">zero ads</strong> — light ads arrive only <strong className="text-white">after March 2027</strong>, and any paid option later will <strong className="text-white">only remove ads</strong>.
              </p>

              <div className="mt-6 flex flex-wrap gap-2 text-[12px] sm:text-[12.5px] font-bold">
                {['₹0 Forever', 'No Subscription', 'No Sign-in to Download', 'Zero Ads till Mar 2027'].map((pill) => (
                  <span
                    key={pill}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] border border-white/15 px-3.5 py-2 text-white/90"
                  >
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    {pill}
                  </span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col items-center lg:items-end">
              <div className="w-full max-w-[300px] rounded-[28px] bg-white/[0.06] border border-white/12 p-6 text-center backdrop-blur-md">
                <img
                  src="/mascot/flame-comfort.png"
                  alt="Comfort Flame mascot"
                  className="mx-auto w-24 h-24 sm:w-28 sm:h-28 object-contain orbit-bob-b drop-shadow-[0_14px_24px_rgba(16,185,129,0.28)]"
                />
                <p className="mt-2 text-[60px] sm:text-[72px] font-extrabold leading-none tracking-[-0.05em] text-[#FACC15] tabular-nums">
                  {daysLeft}
                </p>
                <p className="mt-1 text-[13px] font-bold text-white/85">
                  days left completely ad-free
                </p>
                <p className="mt-1 text-[11px] text-white/45">
                  Through March 31, 2027
                </p>
              </div>
            </div>
          </div>
        </article>

        {/* ================================================================
            SLIDE 03 — WARM BUTTER GOLD — QUICK INSTALL & SHA-256 INTEGRITY
            ================================================================ */}
        <article
          id="install"
          ref={(el) => {
            slideRefs.current[2] = el;
          }}
          className="sticky top-[88px] sm:top-[100px] z-[3] origin-top rounded-[28px] sm:rounded-[36px] bg-[#FACC15] text-[#111113] border border-[#eab308] shadow-[0_-12px_40px_rgba(0,0,0,0.2),0_30px_80px_rgba(234,179,8,0.28)] p-6 sm:p-10 lg:p-12 overflow-hidden will-change-transform"
        >
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#111113]/55">
            Slide 03 / 05 · Quick Setup
          </p>

          <div className="mt-4 sm:mt-5 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <h2 className="text-[32px] sm:text-[48px] font-extrabold tracking-[-0.042em] leading-[1.03]">
                Timora v{manifest.versionName}
              </h2>
              <p className="mt-1.5 text-[13.5px] sm:text-[15px] font-bold text-[#111113]/65 tabular-nums">
                Build {manifest.versionCode} · Android 8+ · ~28.3 MB · Signed APK
              </p>

              <div className="mt-6 space-y-3">
                {[
                  { n: '01', icon: ArrowDownToLine, title: 'Download Timora.apk', desc: 'Straight from GitHub Raw. Zero redirects, zero login.' },
                  { n: '02', icon: Smartphone, title: 'Allow “Install unknown apps” once', desc: 'Standard Android permission for direct APK installs.' },
                  { n: '03', icon: ShieldCheck, title: 'Auto-updates built right in', desc: 'Future releases update cleanly inside Settings → App Updates.' },
                ].map((s) => (
                  <div
                    key={s.n}
                    className="flex items-start gap-3.5 rounded-2xl bg-[#111113]/[0.06] border border-[#111113]/10 p-3.5 sm:p-4"
                  >
                    <span className="w-9 h-9 rounded-xl bg-[#111113] text-[#FACC15] flex items-center justify-center shrink-0">
                      <s.icon className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="text-[13.5px] sm:text-[14px] font-extrabold">
                        <span className="opacity-50 mr-2 tabular-nums">{s.n}</span>
                        {s.title}
                      </p>
                      <p className="text-[12px] sm:text-[12.5px] font-medium text-[#111113]/75 mt-0.5">
                        {s.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={GITHUB_APK_URL}
                  download="Timora.apk"
                  className="btn-sheen group inline-flex items-center gap-2 h-12 px-7 rounded-full bg-[#111113] text-white text-[14.5px] font-bold hover:bg-[#232329] active:scale-95 transition-all"
                >
                  <ArrowDownToLine className="w-4 h-4 transition-transform group-hover:translate-y-0.5" />
                  Download APK
                </a>
                <a
                  href={GITHUB_APK_FALLBACK_URL}
                  download="Timora.apk"
                  className="inline-flex items-center gap-2 h-12 px-5 rounded-full border-2 border-[#111113]/25 text-[#111113] text-[14px] font-bold hover:border-[#111113] active:scale-95 transition"
                >
                  Mirror Link
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col items-center">
              <img
                src="/mascot/flame-focused.png"
                alt="Focused Flame mascot"
                className="w-32 h-32 sm:w-44 sm:h-44 object-contain orbit-bob-a drop-shadow-[0_20px_30px_rgba(17,17,19,0.2)]"
              />

              {manifest.sha256 && (
                <div className="mt-5 w-full max-w-[340px] rounded-2xl bg-[#111113] text-white p-4">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-emerald-400">
                      <FileCheck2 className="w-3.5 h-3.5" />
                      SHA-256 Verified
                    </span>
                    <button
                      type="button"
                      onClick={copySha}
                      className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#FACC15] hover:underline"
                    >
                      {copiedSha ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedSha ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-[11px] font-mono text-white/75 break-all leading-relaxed">
                    {manifest.sha256}
                  </p>
                </div>
              )}
            </div>
          </div>
        </article>
      </div>

      {/* Slides 04 & 05 sit cleanly underneath without earlier gold/obsidian cards peeking through */}
      <div className="mx-auto max-w-[1160px] flex flex-col gap-10 sm:gap-14 mt-16 sm:mt-24">
        {/* ================================================================
            SLIDE 04 — COBALT BLUEPRINT — NESTED STACKED RELEASE DECK
            ================================================================ */}
        <article
          id="releases"
          ref={(el) => {
            slideRefs.current[3] = el;
          }}
          className="relative z-[4] rounded-[28px] sm:rounded-[36px] blueprint-stage text-white border border-white/15 shadow-[0_-14px_48px_rgba(0,0,0,0.22),0_30px_80px_rgba(12,52,96,0.34)] p-5 sm:p-8 lg:p-11 will-change-transform"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4 lg:sticky lg:top-[116px]">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-200/85">
                Slide 04 / 05 · Release Deck
              </p>
              <h2 className="mt-2 text-[30px] sm:text-[42px] font-extrabold tracking-[-0.04em] leading-[1.04]">
                Every update.
                <br />
                Stacked live.
              </h2>
              <p className="mt-3 text-[14px] text-sky-100/80 leading-relaxed">
                Scroll to flip through each release card stacking one over the other — synced directly from GitHub Raw.
              </p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/25 px-3.5 py-1.5 text-[12px] font-bold">
                <span className="w-2 h-2 rounded-full bg-[#FACC15]" />
                {manifest.releases.length} releases logged
              </div>
            </div>

            <div className="lg:col-span-8 flex flex-col gap-5 sm:gap-6 w-full">
              {visibleReleases.map((rel, i) => (
                <div
                  key={rel.versionCode}
                  ref={(el) => {
                    releaseCardRefs.current[i] = el;
                  }}
                  className={`sticky top-[82px] sm:top-[100px] w-full rounded-[24px] p-5 sm:p-6 shadow-[0_-10px_28px_rgba(7,22,42,0.18),0_18px_40px_rgba(7,22,42,0.28)] border flex flex-col justify-between overflow-hidden ${
                    i === 0
                      ? 'bg-white text-[#111113] border-white'
                      : i % 2 === 1
                        ? 'bg-[#0F172A] text-white border-white/15'
                        : 'bg-[#F8FAFC] text-[#111113] border-neutral-200/90'
                  }`}
                  style={{
                    zIndex: i + 1,
                    height: uniformCardMinH > 0 ? `${uniformCardMinH}px` : undefined,
                  }}
                >
                  <div className="flex flex-col min-h-0 flex-1">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-current/10 shrink-0">
                      <div className="flex items-center gap-2.5">
                        <span className="text-[19px] sm:text-[21px] font-extrabold tracking-[-0.02em]">
                          v{rel.versionName}
                        </span>
                        {i === 0 && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#FACC15] text-[#111113] text-[10px] font-extrabold uppercase tracking-wider">
                            Latest
                          </span>
                        )}
                      </div>
                      <span className="text-[11.5px] font-bold opacity-55 tabular-nums">
                        Build {rel.versionCode}
                      </span>
                    </div>

                    <ul className="mt-3 space-y-1.5 text-[12.5px] sm:text-[13px] leading-relaxed overflow-y-auto pr-1 flex-1">
                      {rel.points.map((pt, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span
                            className={`w-1.5 h-1.5 rounded-full mt-2 shrink-0 ${
                              i === 0 ? 'bg-[#1E6CB3]' : i % 2 === 1 ? 'bg-[#FACC15]' : 'bg-[#111113]'
                            }`}
                          />
                          <span className={i % 2 === 1 ? 'text-white/85' : 'text-neutral-700'}>
                            {pt}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Clean deck card index footer */}
                  <div className="mt-3 pt-2.5 border-t border-current/10 flex items-center justify-between text-[10.5px] font-bold uppercase tracking-[0.14em] opacity-45 tabular-nums shrink-0">
                    <span>Release {String(i + 1).padStart(2, '0')} / {String(visibleReleases.length).padStart(2, '0')}</span>
                    <span>Timora</span>
                  </div>
                </div>
              ))}

              {manifest.releases.length > 5 && (
                <div className="relative z-20 pt-2 flex justify-start">
                  <button
                    type="button"
                    onClick={() => setShowAllReleases((v) => !v)}
                    className="h-11 px-5 rounded-full bg-white text-[#111113] text-[13px] font-bold inline-flex items-center gap-1.5 shadow-lg hover:bg-neutral-100 active:scale-95 transition"
                  >
                    <span>
                      {showAllReleases
                        ? 'Collapse older releases'
                        : `Show all ${manifest.releases.length} releases`}
                    </span>
                    <ChevronDown className={`w-4 h-4 transition-transform ${showAllReleases ? 'rotate-180' : ''}`} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </article>

        {/* ================================================================
            SLIDE 05 — OBSIDIAN SIGN-OFF — HANGING MASCOT & FINAL DOWNLOAD
            ================================================================ */}
        <article
          ref={(el) => {
            slideRefs.current[4] = el;
          }}
          className="relative z-[5] origin-top rounded-[28px] sm:rounded-[36px] bg-[#090A0D] text-white border border-white/10 shadow-[0_-14px_48px_rgba(0,0,0,0.3),0_32px_90px_rgba(0,0,0,0.4)] px-6 sm:px-10 pt-36 sm:pt-40 pb-10 text-center overflow-hidden will-change-transform"
        >
          {/* Real mouse & touch stretchable spring-pendulum hanging mascot! */}
          <InteractiveHangingMascot />

          <div className="relative z-10 mt-6 max-w-[600px] mx-auto">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FACC15]">
              Slide 05 / 05 · Start Day 0
            </p>
            <h2 className="mt-2.5 text-[34px] sm:text-[54px] font-extrabold tracking-[-0.045em] leading-[1.03]">
              See you at Day 365.
            </h2>
            <p className="mt-3.5 text-[14.5px] sm:text-[16.5px] text-white/65 font-medium">
              Free for life. Zero ads until after March 2027. Direct signed APK — zero login needed to download.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <a
                href={GITHUB_APK_URL}
                download="Timora.apk"
                className="btn-sheen group inline-flex items-center gap-2.5 h-12 px-7 rounded-full bg-[#FACC15] text-[#111113] text-[15px] font-extrabold hover:bg-[#FDE047] active:scale-95 transition-all"
              >
                <ArrowDownToLine className="w-4 h-4 transition-transform group-hover:translate-y-0.5" />
                Download Timora v{manifest.versionName}
              </a>
              <button
                type="button"
                onClick={onOpenInstall}
                className="inline-flex items-center gap-2 h-12 px-6 rounded-full border border-white/20 text-white text-[14.5px] font-semibold hover:bg-white/10 active:scale-95 transition"
              >
                Install guide
              </button>
            </div>
          </div>

          {/* Crafted by Arigato Labs Brand Card */}
          <div className="mt-14 mx-auto max-w-[920px] rounded-[24px] bg-white/[0.06] border border-white/12 p-5 sm:p-6 flex flex-col md:flex-row items-center justify-between gap-5 text-center md:text-left backdrop-blur-md">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="shrink-0 rounded-2xl bg-white px-4 py-2.5 shadow-sm">
                <img
                  src="/branding/arigato-labs-logo.png"
                  alt="Arigato Labs"
                  className="h-8 w-auto object-contain"
                />
              </div>
              <div>
                <h3 className="text-[16px] sm:text-[17px] font-extrabold text-white">
                  Crafted by Arigato Labs
                </h3>
                <p className="text-[12.5px] text-white/65 mt-0.5 max-w-[380px] leading-relaxed">
                  Built by Kumar Devanshu. Simple, fast, and private apps designed for everyday focus.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 shrink-0">
              <a
                href="mailto:kumardevanshu3001@gmail.com"
                className="h-10 px-4 rounded-full bg-white text-[#111113] text-[12.5px] font-bold inline-flex items-center hover:bg-neutral-100 active:scale-95 transition"
              >
                Contact Support
              </a>
              <a
                href="/privacy.html"
                className="h-10 px-4 rounded-full border border-white/20 text-white text-[12.5px] font-bold inline-flex items-center hover:bg-white/10 active:scale-95 transition"
              >
                Privacy &amp; Safety
              </a>
            </div>
          </div>

          <footer className="mt-8 pt-6 border-t border-white/10 flex flex-col items-center justify-between gap-4 text-[12px] font-medium text-white/55">
            <div className="inline-flex flex-wrap items-center justify-center gap-2 text-center">
              <span className="inline-flex items-center justify-center rounded bg-white p-0.5 shrink-0">
                <img
                  src="/branding/arigato-single-logo.png"
                  alt="Arigato Labs"
                  width={17}
                  height={17}
                  className="w-[17px] h-[17px] object-contain"
                />
              </span>
              <span className="text-[12px] font-semibold text-white/80">
                Copyright © 2026 Arigato Labs. All Rights Reserved.
              </span>
            </div>
            <div className="flex items-center gap-x-4 gap-y-2 flex-wrap justify-center">
              <a href="/about.html" className="hover:text-white transition">About</a>
              <a href="/privacy.html" className="hover:text-white transition">Privacy Policy</a>
              <a href="/terms.html" className="hover:text-white transition">Terms of Use</a>
              <a href="/disclaimer.html" className="hover:text-white transition">Disclaimer</a>
              <a href="/refund.html" className="hover:text-white transition">Refund Policy</a>
              <a href="/delete-account.html" className="hover:text-white transition">Delete Account</a>
              <a href="/contact.html" className="hover:text-white transition">Contact Support</a>
              <a
                href={`https://github.com/${GITHUB_REPO}`}
                target="_blank"
                rel="noreferrer"
                className="hover:text-white transition"
              >
                GitHub
              </a>
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
};
