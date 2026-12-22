import React, { useState } from 'react';
import { Flame, Shield, Sparkles, Timer, Zap } from 'lucide-react';
import { EVOLUTION_ROADMAP, MILESTONE_LADDER } from '../data/timoraData';

export const EvolutionSandbox: React.FC = () => {
  const [gender, setGender] = useState<'boy' | 'girl'>('boy');
  const [stageIdx, setStageIdx] = useState(5); // Showcase Awakened Fighter (Lv 50) by default!
  const [selectedMilestoneIdx, setSelectedMilestoneIdx] = useState(7); // Day 50 SSJ 1

  const stage = EVOLUTION_ROADMAP[stageIdx];
  const milestone = MILESTONE_LADDER[selectedMilestoneIdx];
  const activeImg = gender === 'girl' ? stage.girlImg : stage.boyImg;
  const activeTitle = gender === 'girl' ? stage.girlTitle : stage.boyTitle;

  const auraBg =
    stage.aura === 'rose'
      ? 'rgba(219, 39, 119, 0.34)'
      : stage.aura === 'blue'
        ? 'rgba(6, 182, 212, 0.34)'
        : stage.aura === 'ssj3'
          ? 'rgba(234, 88, 12, 0.34)'
          : stage.aura === 'ssj2'
            ? 'rgba(234, 179, 8, 0.38)'
            : stage.aura === 'ssj1'
              ? 'rgba(251, 191, 36, 0.34)'
              : stage.aura === 'sky'
                ? 'rgba(56, 189, 248, 0.25)'
                : 'rgba(148, 163, 184, 0.16)';

  const fillPct = Math.min(100, Math.max(12, Math.round(((selectedMilestoneIdx + 1) / MILESTONE_LADDER.length) * 100)));

  return (
    <section id="evolution" className="mx-auto max-w-[1100px] px-5 md:px-8 py-14 md:py-20">
      <div className="text-center max-w-[660px] mx-auto">
        <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-neutral-400">
          Interactive Preview
        </p>
        <h2 className="mt-2.5 text-[32px] sm:text-[44px] font-extrabold tracking-[-0.04em] leading-[1.08] text-[#111113]">
          One bar. Ten evolutions.
        </h2>
        <p className="mt-3 text-[15.5px] text-neutral-500 font-medium">
          Switch between Boy &amp; Girl companions (10/10 custom artworks each) and tap any milestone from Day 7 to Day 365.
        </p>
      </div>

      {/* Main Split Bento */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Evolution Stage Explorer */}
        <div className="lg:col-span-7 rounded-[32px] border border-neutral-200/85 bg-white p-6 sm:p-7 shadow-card flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Stage {stage.stage} of 10 • {stage.levels}
              </p>
              <h3 className="text-[22px] sm:text-[26px] font-extrabold tracking-[-0.03em] text-[#111113]">
                {activeTitle}
              </h3>
            </div>

            {/* Clean Boy / Girl pill toggle */}
            <div className="inline-flex rounded-full bg-neutral-100 p-1 border border-neutral-200/70">
              {(['boy', 'girl'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className={`px-4 py-1.5 rounded-full text-[12.5px] font-bold transition-all ${
                    gender === g
                      ? 'bg-[#111113] text-white shadow-sm'
                      : 'text-neutral-600 hover:text-[#111113]'
                  }`}
                >
                  {g === 'boy' ? 'Boy' : 'Girl'}
                </button>
              ))}
            </div>
          </div>

          {/* Character Showcase Canvas */}
          <div className="relative my-5 rounded-[24px] bg-[#FAFAFB] border border-neutral-200/60 px-4 pt-5 pb-4 flex flex-col items-center justify-between overflow-hidden">
            <div className="relative w-full h-[225px] sm:h-[255px] flex items-center justify-center">
              <div
                className="anim-aura absolute w-52 h-52 rounded-full blur-[56px] pointer-events-none transition-colors duration-500"
                style={{ background: auraBg }}
              />
              {(stage.aura === 'ssj2' || stage.aura === 'ssj3') && (
                <svg
                  viewBox="0 0 180 180"
                  className="anim-spark absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  <path d="M38 42 L24 68 L42 72 L30 112" stroke="#38BDF8" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                  <path d="M142 36 L158 64 L138 70 L152 108" stroke="#FACC15" strokeWidth="2.4" fill="none" strokeLinecap="round" />
                </svg>
              )}
              <img
                key={`${gender}-${stage.stage}`}
                src={activeImg}
                alt={`${activeTitle} (${stage.levels})`}
                className="anim-crew-enter anim-idle-0 relative z-10 max-h-[215px] sm:max-h-[245px] w-auto object-contain drop-shadow-[0_18px_28px_rgba(17,17,19,0.14)]"
              />
            </div>

            <span className="mt-3 relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-neutral-200/85 text-[11.5px] font-bold text-[#111113] shadow-chip whitespace-nowrap">
              <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: stage.accent }} />
              {stage.reward}
            </span>
          </div>

          {/* 10 Stage Selector Pills */}
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
            {EVOLUTION_ROADMAP.map((item, idx) => {
              const active = idx === stageIdx;
              return (
                <button
                  key={item.stage}
                  type="button"
                  onClick={() => setStageIdx(idx)}
                  className={`h-9 rounded-xl text-[11.5px] font-bold border transition-all ${
                    active
                      ? 'bg-[#111113] text-white border-[#111113] shadow-sm -translate-y-0.5'
                      : 'bg-neutral-50 text-neutral-600 border-neutral-200/80 hover:border-neutral-400'
                  }`}
                >
                  S{item.stage}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: 7d -> 365d Cumulative Ladder & Key App Pillars */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <div className="rounded-[32px] border border-neutral-200/85 bg-white p-6 shadow-card">
            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              Cumulative Habit Bar
            </p>
            <h3 className="text-[20px] font-extrabold tracking-[-0.025em] text-[#111113] mt-0.5">
              Day 7 → Day 365 Ladder
            </h3>

            {/* Live Selected Milestone Bar Preview */}
            <div className="mt-4 relative h-12 rounded-[16px] bg-neutral-100 border border-neutral-200/70 overflow-hidden flex items-center justify-between px-4">
              <div
                className={`absolute inset-y-0 left-0 rounded-[15px] transition-all duration-500 bar-sheen overflow-hidden ${milestone.barClass}`}
                style={{ width: `${fillPct}%` }}
              />
              <span className="relative z-10 text-[12px] font-bold text-[#111113]">
                {milestone.label}
              </span>
              <span className="relative z-10 text-[12.5px] font-extrabold text-[#111113] tabular-nums">
                {milestone.days}d goal
              </span>
            </div>

            <p className="mt-2.5 text-[12.5px] font-medium text-neutral-600 min-h-[36px]">
              {milestone.note}
            </p>

            {/* Tap any milestone chip */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {MILESTONE_LADDER.map((m, idx) => {
                const active = idx === selectedMilestoneIdx;
                return (
                  <button
                    key={m.days}
                    type="button"
                    onClick={() => setSelectedMilestoneIdx(idx)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all tabular-nums ${
                      active
                        ? 'bg-[#111113] text-white border-[#111113] scale-105'
                        : 'bg-neutral-50 text-neutral-600 border-neutral-200 hover:border-neutral-400'
                    }`}
                  >
                    {m.days}d
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 Compact Feature Pillars */}
          <div className="grid grid-cols-2 gap-3 flex-1">
            {[
              { icon: Timer, title: 'Live 24h Timer', desc: 'Ticks HH:MM:SS. Auto +1d every 24h.' },
              { icon: Flame, title: 'Fire Streak Tab', desc: 'Unlocks Day 9+ on NoFap/retention.' },
              { icon: Zap, title: 'Fall Log & XP', desc: 'Write why you fell. Fair reset.' },
              { icon: Shield, title: 'Auto Updates', desc: 'In-app OTA updates via GitHub.' },
            ].map((f) => (
              <div
                key={f.title}
                className="rounded-[24px] border border-neutral-200/80 bg-[#FAFAFB] p-4 flex flex-col justify-between"
              >
                <f.icon className="w-5 h-5 text-[#111113]" />
                <div className="mt-3">
                  <p className="text-[13.5px] font-bold text-[#111113]">{f.title}</p>
                  <p className="text-[11.5px] text-neutral-500 mt-0.5 leading-snug">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Subtle endless scrolling quote/milestone ticker */}
      <div className="mt-10 overflow-hidden rounded-full border border-neutral-200/75 bg-[#FAFAFB] py-3">
        <div className="anim-marquee flex items-center gap-6 px-3 text-[12.5px] font-semibold text-neutral-600">
          {[
            '36 Pastel Bar Colors',
            '•',
            'Boy & Girl Evolution (Lv 1 → 100)',
            '•',
            'Real-Time 24h Quit Timers',
            '•',
            'Swipe Left: Fall & Delete',
            '•',
            'Swipe Right: Edit',
            '•',
            'Hold Any Bar: Days+ Popup',
            '•',
            'Lifetime Free • Zero Ads Until Mar 2027',
            '•',
            '36 Pastel Bar Colors',
            '•',
            'Boy & Girl Evolution (Lv 1 → 100)',
            '•',
            'Real-Time 24h Quit Timers',
            '•',
            'Swipe Left: Fall & Delete',
            '•',
            'Swipe Right: Edit',
            '•',
            'Hold Any Bar: Days+ Popup',
            '•',
            'Lifetime Free • Zero Ads Until Mar 2027',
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
