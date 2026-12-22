import React, { useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { EVOLUTION_ROADMAP, MILESTONE_LADDER } from '../data/timoraData';
import { useReveal } from '../hooks/useReveal';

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

export const EvolutionSandbox: React.FC = () => {
  const [gender, setGender] = useState<'boy' | 'girl'>('boy');
  const [stageIdx, setStageIdx] = useState(5);
  const [milestoneIdx, setMilestoneIdx] = useState(7);
  const [jumping, setJumping] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);
  const [quote, setQuote] = useState<{ text: string; key: number } | null>(null);
  const quoteTimerRef = useRef<number | null>(null);

  const headReveal = useReveal();
  const bodyReveal = useReveal(0.12);

  const stage = EVOLUTION_ROADMAP[stageIdx];
  const milestone = MILESTONE_LADDER[milestoneIdx];
  const activeImg = gender === 'girl' ? stage.girlImg : stage.boyImg;
  const activeTitle = gender === 'girl' ? stage.girlTitle : stage.boyTitle;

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

  const triggerJump = () => {
    setJumping(false);
    setRippleKey((k) => k + 1);
    window.requestAnimationFrame(() => setJumping(true));
    window.setTimeout(() => setJumping(false), 640);

    setQuote({ text: STAGE_QUOTES[stageIdx] ?? stage.reward, key: Date.now() });
    if (quoteTimerRef.current) window.clearTimeout(quoteTimerRef.current);
    quoteTimerRef.current = window.setTimeout(() => setQuote(null), 2150);
  };

  const fillPct = Math.min(
    100,
    Math.max(10, Math.round(((milestoneIdx + 1) / MILESTONE_LADDER.length) * 100))
  );

  return (
    <section id="evolution" className="bg-white paper-grid border-b border-neutral-200/80 overflow-x-clip">
      <div className="mx-auto max-w-[1160px] px-5 md:px-8 py-16 md:py-24">
        {/* Clean editorial heading */}
        <div
          ref={headReveal.ref}
          className={`reveal ${headReveal.visible ? 'is-visible' : ''} flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 md:pb-10 border-b border-neutral-200/80`}
        >
          <div>
            <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-neutral-400">
              Level 1 → 100
            </p>
            <h2 className="mt-2 text-[32px] sm:text-[48px] font-extrabold tracking-[-0.04em] leading-[1.03] text-[#111113]">
              Ten evolutions. One habit bar.
            </h2>
          </div>

          <div className="inline-flex rounded-full bg-neutral-100 p-1 border border-neutral-200/80 self-start">
            {(['boy', 'girl'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                className={`h-10 px-5 rounded-full text-[13px] font-bold transition-all active:scale-95 ${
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

        {/* Hairline 2-column stage */}
        <div
          ref={bodyReveal.ref}
          className={`reveal ${bodyReveal.visible ? 'is-visible' : ''} grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-neutral-200/80`}
          style={{ transitionDelay: '100ms' }}
        >
          {/* Left: Tappable living character with ripple & quote */}
          <div className="lg:col-span-6 py-8 md:py-10 lg:pr-10 flex flex-col items-center">
            <button
              type="button"
              onClick={triggerJump}
              className="relative w-full h-[250px] sm:h-[300px] flex items-center justify-center cursor-pointer focus:outline-none group"
              aria-label={`Jump ${activeTitle}`}
            >
              {/* Expanding energy ripple on tap */}
              {rippleKey > 0 && (
                <span
                  key={rippleKey}
                  className="anim-tap-ripple absolute w-40 h-40 rounded-full border-2 pointer-events-none"
                  style={{ borderColor: stage.accent }}
                />
              )}

              {/* Speech bubble */}
              {quote && (
                <div
                  key={quote.key}
                  className="anim-bubble-pop pointer-events-none absolute top-2 left-1/2 z-30 w-max max-w-[220px] rounded-full bg-[#111113] text-white px-3.5 py-1.5 text-[11.5px] font-bold shadow-lg"
                >
                  {quote.text}
                </div>
              )}

              <div
                className="anim-aura absolute w-52 h-52 sm:w-56 sm:h-56 rounded-full blur-[60px] pointer-events-none transition-colors duration-500"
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
                className={`relative z-10 max-h-[235px] sm:max-h-[285px] w-auto object-contain drop-shadow-[0_20px_30px_rgba(17,17,19,0.14)] transition-transform duration-300 group-hover:scale-105 ${
                  jumping ? 'anim-jump-tap' : 'orbit-bob-a'
                }`}
              />
            </button>

            <div className="mt-3 text-center">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-400">
                Stage {stage.stage} · {stage.levels} · Tap character
              </p>
              <h3 className="text-[24px] sm:text-[26px] font-extrabold tracking-[-0.03em] text-[#111113] mt-0.5">
                {activeTitle}
              </h3>
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-neutral-600">
                <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: stage.accent }} />
                {stage.reward}
              </p>
            </div>
          </div>

          {/* Right: Interactive Stage selector & 7d -> 365d bar */}
          <div className="lg:col-span-6 py-8 md:py-10 lg:pl-10 flex flex-col justify-between gap-8">
            <div>
              <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-neutral-400 mb-3">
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
                      className={`h-11 rounded-xl text-[12px] font-bold border transition-all active:scale-95 ${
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
              <div className="flex items-baseline justify-between mb-3">
                <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-neutral-400">
                  Cumulative Habit Bar
                </p>
                <span className="text-[13px] font-extrabold text-[#111113] tabular-nums">
                  {milestone.days}d goal
                </span>
              </div>

              <div className="relative h-14 rounded-2xl bg-neutral-100 border border-neutral-200/80 overflow-hidden flex items-center justify-between px-4">
                <div
                  className={`absolute inset-y-0 left-0 rounded-2xl transition-all duration-500 bar-sheen-anim overflow-hidden ${milestone.barClass}`}
                  style={{ width: `${fillPct}%` }}
                />
                <span className="relative z-10 text-[13px] font-extrabold text-[#111113]">
                  {milestone.label}
                </span>
                <span className="relative z-10 text-[13px] font-bold text-[#111113]/80 tabular-nums">
                  7d → 365d
                </span>
              </div>

              <p className="mt-2.5 text-[13.5px] text-neutral-600 font-medium min-h-[22px]">
                {milestone.note}
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {MILESTONE_LADDER.map((m, idx) => {
                  const active = idx === milestoneIdx;
                  return (
                    <button
                      key={m.days}
                      type="button"
                      onClick={() => setMilestoneIdx(idx)}
                      className={`h-8 px-2.5 rounded-full text-[11.5px] font-bold border tabular-nums transition-all active:scale-95 ${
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
      </div>

      {/* Crisp minimal marquee ticker separating Evolution & Pricing */}
      <div className="border-t border-neutral-200/80 bg-[#FAFAFB] py-3 overflow-hidden">
        <div className="anim-marquee items-center gap-6 text-[12px] font-bold uppercase tracking-[0.12em] text-neutral-500">
          {[
            'Live 24h Timers',
            '•',
            '36 Pastel Bars',
            '•',
            'Boy & Girl Evolution (Lv 1 → 100)',
            '•',
            'Day 9 Fire Streak',
            '•',
            'Day 50 → 150 Saiyan Forms',
            '•',
            'Zero Ads Until March 2027',
            '•',
            'Live 24h Timers',
            '•',
            '36 Pastel Bars',
            '•',
            'Boy & Girl Evolution (Lv 1 → 100)',
            '•',
            'Day 9 Fire Streak',
            '•',
            'Day 50 → 150 Saiyan Forms',
            '•',
            'Zero Ads Until March 2027',
            '•',
          ].map((txt, i) => (
            <span key={i} className="whitespace-nowrap">
              {txt}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
};
