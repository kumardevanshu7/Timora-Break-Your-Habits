import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  Sparkles,
  Timer,
  Users,
} from 'lucide-react';
import { CREW_SETS, GITHUB_APK_URL, type CrewCharacter } from '../data/timoraData';

interface HeroStageProps {
  versionName: string;
  versionCode: number;
  onOpenInstall: () => void;
}

const DEMO_MILESTONES = [
  { days: 2, target: 7, label: 'Starter • 7d', barClass: 'bg-[#93C5FD]', pct: 29, color: '#3B82F6' },
  { days: 9, target: 11, label: 'Lv 2 • Fire', barClass: 'bg-[#86EFAC]', pct: 68, color: '#16A34A' },
  { days: 50, target: 70, label: 'SSJ 1 • Gold', barClass: 'saiyan-bar-gradient', pct: 62, color: '#D97706' },
  { days: 120, target: 150, label: 'Blue • Cyan', barClass: 'ssj-blue-bar-gradient', pct: 66, color: '#0284C7' },
  { days: 150, target: 170, label: 'Rosé • Legend', barClass: 'ssj-rose-bar-gradient', pct: 70, color: '#DB2777' },
];

const AURA_STYLES: Record<NonNullable<CrewCharacter['aura']>, { glow: string; mote: string; sparks?: boolean }> = {
  none: { glow: 'transparent', mote: '#93C5FD' },
  sky: { glow: 'rgba(56, 189, 248, 0.24)', mote: '#38BDF8' },
  ssj1: { glow: 'rgba(251, 191, 36, 0.38)', mote: '#FACC15' },
  ssj2: { glow: 'rgba(234, 179, 8, 0.44)', mote: '#FDE047', sparks: true },
  ssj3: { glow: 'rgba(234, 88, 12, 0.42)', mote: '#FB923C', sparks: true },
  blue: { glow: 'rgba(6, 182, 212, 0.42)', mote: '#22D3EE' },
  rose: { glow: 'rgba(219, 39, 119, 0.38)', mote: '#F472B6' },
};

function pad2(n: number) {
  return String(Math.floor(n)).padStart(2, '0');
}

export const HeroStage: React.FC<HeroStageProps> = ({
  versionName,
  versionCode,
  onOpenInstall,
}) => {
  const [crewIdx, setCrewIdx] = useState(0);
  const [jumpingId, setJumpingId] = useState<string | null>(null);
  const [bubble, setBubble] = useState<{ id: string; text: string; key: number } | null>(null);
  const [demoStep, setDemoStep] = useState(0);
  const [secsTick, setSecsTick] = useState(34 * 3600 + 34 * 60 + 56);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const jumpTimerRef = useRef<number | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);

  const crew = CREW_SETS[crewIdx];
  const demo = DEMO_MILESTONES[demoStep];

  // Live ticking quit timer inside the floating studio card
  useEffect(() => {
    const id = window.setInterval(() => setSecsTick((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    return () => {
      if (jumpTimerRef.current) window.clearTimeout(jumpTimerRef.current);
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    };
  }, []);

  const timerDisplay = useMemo(() => {
    const total = demo.days * 86400 + (secsTick % 86400);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
  }, [demo.days, secsTick]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el || e.pointerType === 'touch') return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: nx, y: ny });
  };

  const handlePointerLeave = () => setParallax({ x: 0, y: 0 });

  const triggerCharacter = (c: CrewCharacter) => {
    setJumpingId(null);
    window.requestAnimationFrame(() => setJumpingId(c.id));
    if (jumpTimerRef.current) window.clearTimeout(jumpTimerRef.current);
    jumpTimerRef.current = window.setTimeout(() => setJumpingId(null), 700);

    setBubble({ id: c.id, text: c.quote, key: Date.now() });
    if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => setBubble(null), 2250);
  };

  const cycleCrew = (dir: -1 | 1) => {
    setCrewIdx((prev) => (prev + dir + CREW_SETS.length) % CREW_SETS.length);
    setBubble(null);
  };

  const leftChars = crew.characters.slice(0, 2);
  const rightChars = crew.characters.slice(2, 4);

  const renderCharacter = (c: CrewCharacter, slotIdx: number) => {
    const aura = AURA_STYLES[c.aura ?? 'none'];
    const isJumping = jumpingId === c.id;
    const depth = [12, -10, 14, -12][slotIdx] ?? 10;

    return (
      <div
        key={`${crew.id}-${c.id}`}
        className="relative flex flex-col items-center select-none group"
        style={{
          transform: `translate3d(${parallax.x * depth}px, ${parallax.y * (depth * 0.4)}px, 0)`,
          transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Minimal floating callout pill matching Blobs reference */}
        <div
          className="mb-2 md:mb-3 inline-flex items-start gap-2 rounded-2xl bg-white/95 backdrop-blur-md border border-neutral-200/80 px-3 py-1.5 shadow-chip transition-transform duration-300 group-hover:-translate-y-1"
          style={{
            transform: `translate3d(${parallax.x * (depth * 0.3)}px, 0, 0)`,
          }}
        >
          <span
            className="w-2 h-2 rounded-full mt-1.5 shrink-0"
            style={{ backgroundColor: c.dotColor }}
          />
          <div className="leading-tight text-left">
            <p className="text-[12px] font-bold text-[#111113] whitespace-nowrap">
              {c.name}
            </p>
            <p className="text-[10.5px] font-medium text-neutral-500 whitespace-nowrap">
              {c.role}
            </p>
          </div>
        </div>

        {/* Interactive speech quote bubble */}
        {bubble?.id === c.id && (
          <div
            key={bubble.key}
            className="anim-bubble pointer-events-none absolute -top-11 left-1/2 z-30 w-max max-w-[190px] rounded-2xl bg-[#111113] px-3 py-1.5 text-center text-[11.5px] font-semibold text-white shadow-lg"
          >
            {bubble.text}
          </div>
        )}

        {/* Character button */}
        <button
          type="button"
          onClick={() => triggerCharacter(c)}
          aria-label={`Interact with ${c.name}`}
          className="relative w-[124px] h-[134px] sm:w-[146px] sm:h-[156px] lg:w-[164px] lg:h-[176px] flex items-end justify-center cursor-pointer focus:outline-none"
        >
          {/* Radiant energy halo */}
          {c.aura && c.aura !== 'none' && (
            <div
              className="anim-aura absolute inset-3 rounded-full blur-2xl pointer-events-none"
              style={{ background: aura.glow }}
            />
          )}

          {/* Rising subtle energy motes for Saiyan/evolved forms */}
          {c.aura && c.aura !== 'none' && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {[18, 46, 74].map((leftPct, i) => (
                <span
                  key={leftPct}
                  className="anim-mote absolute bottom-3 w-1.5 h-1.5 rounded-full"
                  style={{
                    left: `${leftPct}%`,
                    backgroundColor: aura.mote,
                    animationDelay: `${i * 0.72}s`,
                  }}
                />
              ))}
            </div>
          )}

          {/* Crackling lightning SVG arcs for SSJ 2 / Striker */}
          {aura.sparks && (
            <svg
              viewBox="0 0 120 120"
              className="anim-spark absolute inset-0 w-full h-full pointer-events-none z-20"
              aria-hidden="true"
            >
              <path
                d="M24 38 L14 54 L26 56 L18 76"
                stroke="#38BDF8"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <path
                d="M96 30 L106 48 L95 52 L104 72"
                stroke="#FDE047"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          )}

          <img
            src={c.image}
            alt={`${c.name} — ${c.role}`}
            draggable={false}
            className={`relative z-10 max-h-[96%] max-w-[96%] object-contain drop-shadow-[0_14px_22px_rgba(17,17,19,0.12)] transition-transform duration-300 group-hover:scale-105 ${
              isJumping ? 'anim-jump' : `anim-idle-${slotIdx}`
            }`}
          />
        </button>

        {/* Grounded studio contact shadow */}
        <div
          className={`w-[88px] sm:w-[104px] lg:w-[122px] h-3 rounded-full bg-neutral-900/35 blur-[8px] -mt-2 pointer-events-none ${
            isJumping ? 'opacity-10 scale-x-50 transition-all duration-300' : `anim-shadow-${slotIdx}`
          }`}
        />
      </div>
    );
  };

  return (
    <section
      id="top"
      className="relative studio-horizon pt-[78px] md:pt-[86px] overflow-hidden"
    >
      {/* Subtle ambient pastel glow blobs (whisper-quiet, white canvas stays dominant!) */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-[380px] h-[380px] rounded-full bg-sky-100/55 blur-[100px]" />
      <div className="pointer-events-none absolute top-28 -right-28 w-[360px] h-[360px] rounded-full bg-emerald-50/75 blur-[100px]" />

      {/* Center Hero Headline & CTAs */}
      <div className="relative z-10 mx-auto max-w-[820px] px-5 text-center">
        {/* Clean editorial status pill */}
        <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200/90 bg-white/90 px-3.5 py-1 text-[11.5px] font-semibold text-neutral-700 shadow-chip mb-4">
          <span className="w-2 h-2 rounded-full bg-emerald-500 anim-dot-live" />
          <span>Lifetime Free · Zero Ads Until March 2027</span>
        </div>

        <h1 className="text-[38px] sm:text-[50px] lg:text-[60px] font-extrabold tracking-[-0.042em] leading-[1.03] text-[#111113]">
          Break bad habits.
          <br />
          Evolve every 24 hours.
        </h1>

        <p className="mt-3.5 mx-auto max-w-[520px] text-[15px] sm:text-[16.5px] leading-[1.5] font-medium text-neutral-500">
          Your animated quit-timer crew, at home on Android. No sign-in to download, no subscription, no paywall — just install and start your timer.
        </p>

        {/* Action pills matching reference */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <a
            href={GITHUB_APK_URL}
            download="Timora.apk"
            className="inline-flex items-center gap-2.5 h-[48px] px-6 rounded-full bg-[#111113] text-white text-[14.5px] font-semibold tracking-[-0.01em] shadow-pill hover:bg-[#232328] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all"
          >
            <ArrowDownToLine className="w-[17px] h-[17px]" />
            <span>Download for Android</span>
          </a>

          <button
            type="button"
            onClick={onOpenInstall}
            className="inline-flex items-center gap-2 h-[48px] px-5 rounded-full bg-white border border-neutral-200 text-[#111113] text-[14.5px] font-semibold shadow-chip hover:border-neutral-300 hover:bg-neutral-50 hover:-translate-y-0.5 active:scale-[0.98] transition-all"
          >
            <BookOpen className="w-[16px] h-[16px] text-neutral-600" />
            <span>Install guide →</span>
          </button>
        </div>

        <p className="mt-2.5 text-[11.5px] font-medium text-neutral-400">
          Direct signed APK • v{versionName} (Build {versionCode}) • Android 8+ • ~28.3 MB
        </p>
      </div>

      {/* CRAZY INTERACTIVE CHARACTER STUDIO STAGE */}
      <div
        id="crew"
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative z-10 mx-auto max-w-[1180px] px-4 sm:px-8 mt-5 md:mt-6 pb-5"
      >
        <div
          key={crew.id}
          className="anim-crew-enter flex flex-col lg:flex-row items-center lg:items-end justify-center gap-5 lg:gap-4 min-h-[240px]"
        >
          {/* Left Pair */}
          <div className="flex items-end justify-center gap-3 sm:gap-5">
            {leftChars.map((c, idx) => renderCharacter(c, idx))}
          </div>

          {/* Center Floating LIVE Timora Habit Card (mirrors the floating review card in reference!) */}
          <div
            className="relative z-20 lg:mx-2 lg:mb-10 order-first lg:order-none w-full max-w-[292px]"
            style={{
              transform: `perspective(900px) rotateX(${-parallax.y * 10}deg) rotateY(${parallax.x * 12}deg)`,
              transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <div className="anim-card-float rounded-[24px] bg-white/95 backdrop-blur-xl border border-neutral-200/85 p-4 shadow-studio">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: demo.color }}
                  />
                  <span className="text-[12.5px] font-bold text-[#111113] truncate">
                    No Doomscrolling
                  </span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600 shrink-0">
                  Live
                </span>
              </div>

              {/* Pastel cumulative live progress bar */}
              <div className="relative h-12 rounded-[16px] bg-neutral-100/90 border border-neutral-200/60 overflow-hidden flex items-center justify-between px-3.5">
                <div
                  className={`absolute inset-y-0 left-0 rounded-[15px] transition-all duration-700 bar-sheen overflow-hidden ${demo.barClass}`}
                  style={{ width: `${demo.pct}%` }}
                />
                <span className="relative z-10 text-[11px] font-bold text-[#111113]/85 truncate pr-2">
                  {demo.label}
                </span>
                <div className="relative z-10 text-right shrink-0">
                  <p className="text-[14px] font-bold text-[#111113] tabular-nums leading-none tracking-[-0.01em]">
                    {timerDisplay}
                  </p>
                  <p className="text-[10px] font-bold text-neutral-600 tabular-nums mt-0.5">
                    {demo.days}/{demo.target}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-neutral-500 flex items-center gap-1">
                  <Timer className="w-3.5 h-3.5 text-neutral-400" />
                  +1 day every 24h
                </span>
                <button
                  type="button"
                  onClick={() => setDemoStep((s) => (s + 1) % DEMO_MILESTONES.length)}
                  className="h-7 px-3 rounded-full bg-[#111113] text-white text-[11px] font-bold hover:bg-[#2a2a30] active:scale-95 transition"
                >
                  Preview next →
                </button>
              </div>
            </div>
          </div>

          {/* Right Pair */}
          <div className="flex items-end justify-center gap-3 sm:gap-5">
            {rightChars.map((c, idx) => renderCharacter(c, idx + 2))}
          </div>
        </div>

        {/* Exact reference carousel controls (<  Label  • • • •  >) */}
        <div className="mt-7 flex items-center justify-center gap-5">
          <button
            type="button"
            onClick={() => cycleCrew(-1)}
            aria-label="Previous character crew"
            className="w-9 h-9 rounded-full bg-white border border-neutral-200/90 text-neutral-600 flex items-center justify-center shadow-chip hover:border-neutral-400 hover:text-[#111113] active:scale-90 transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="text-center min-w-[190px]">
            <p className="text-[12.5px] font-semibold text-neutral-700">
              {crew.label}
            </p>
            <div className="mt-1.5 flex items-center justify-center gap-1.5">
              {CREW_SETS.map((set, i) => (
                <button
                  key={set.id}
                  type="button"
                  onClick={() => {
                    setCrewIdx(i);
                    setBubble(null);
                  }}
                  aria-label={`Show ${set.label}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === crewIdx
                      ? 'w-5 bg-[#111113]'
                      : 'w-1.5 bg-neutral-300 hover:bg-neutral-400'
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => cycleCrew(1)}
            aria-label="Next character crew"
            className="w-9 h-9 rounded-full bg-white border border-neutral-200/90 text-neutral-600 flex items-center justify-center shadow-chip hover:border-neutral-400 hover:text-[#111113] active:scale-90 transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <p className="mt-2 text-center text-[11px] font-medium text-neutral-400">
          {crew.subtitle}
        </p>
      </div>

      {/* Hairline 3-column bottom step bar (exact Blobs reference signature!) */}
      <div className="relative z-10 mt-2">
        <div className="studio-floor-line h-px w-full" />
        <div className="mx-auto max-w-[1180px] px-5 md:px-8 grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-neutral-200/80">
          <a
            href={GITHUB_APK_URL}
            download="Timora.apk"
            className="group flex items-start gap-4 py-6 md:px-6 transition hover:bg-neutral-50/70"
          >
            <span className="w-10 h-10 rounded-xl bg-neutral-100 border border-neutral-200/70 flex items-center justify-center text-neutral-700 shrink-0 group-hover:bg-[#111113] group-hover:text-white transition-colors">
              <Download className="w-4 h-4" />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-bold text-neutral-400 tabular-nums">01</p>
              <p className="text-[15px] font-bold text-[#111113] mt-0.5">Download Timora</p>
              <p className="text-[13px] text-neutral-500 mt-1 leading-relaxed">
                Grab the signed Android APK straight from this page. Zero account needed.
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-neutral-400 mt-5 shrink-0 transition-transform group-hover:translate-x-1" />
          </a>

          <a
            href="#promise"
            className="group flex items-start gap-4 py-6 md:px-6 transition hover:bg-neutral-50/70"
          >
            <span className="w-10 h-10 rounded-xl bg-neutral-100 border border-neutral-200/70 flex items-center justify-center text-neutral-700 shrink-0 group-hover:bg-[#111113] group-hover:text-white transition-colors">
              <Users className="w-4 h-4" />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-bold text-neutral-400 tabular-nums">02</p>
              <p className="text-[15px] font-bold text-[#111113] mt-0.5">Use it 100% free</p>
              <p className="text-[13px] text-neutral-500 mt-1 leading-relaxed">
                Lifetime free with no charge. Completely ad-free until after March 2027.
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-neutral-400 mt-5 shrink-0 transition-transform group-hover:translate-x-1" />
          </a>

          <a
            href="#evolution"
            className="group flex items-start gap-4 py-6 md:px-6 transition hover:bg-neutral-50/70"
          >
            <span className="w-10 h-10 rounded-xl bg-neutral-100 border border-neutral-200/70 flex items-center justify-center text-neutral-700 shrink-0 group-hover:bg-[#111113] group-hover:text-white transition-colors">
              <Sparkles className="w-4 h-4" />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-bold text-neutral-400 tabular-nums">03</p>
              <p className="text-[15px] font-bold text-[#111113] mt-0.5">Break habits & evolve</p>
              <p className="text-[13px] text-neutral-500 mt-1 leading-relaxed">
                Every 24h completes a day. Climb 7d → 365d and evolve Lv 1 → 100.
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-neutral-400 mt-5 shrink-0 transition-transform group-hover:translate-x-1" />
          </a>
        </div>
        <div className="studio-floor-line h-px w-full" />
      </div>
    </section>
  );
};
