import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Sparkles, User } from 'lucide-react';
import { getEvolutionStageByNumber, type CharacterGender } from '../config/evolution';
import { MIN_USER_AGE } from '../config/legal';
import type { UserProfile } from '../store/useTimoraStore';
import { CloudBallMascot } from './CloudBallMascot';
import { EvolutionCharacter } from './EvolutionCharacter';
import { hapticTap } from '../utils/haptics';

interface OnboardingFlowProps {
  initialProfile?: UserProfile | null;
  onSaveProfile: (profile: UserProfile) => void;
  onComplete: () => void;
}

const QUICK_BAD_HABITS = [
  'Doomscrolling',
  'Added Sugar',
  'Late-Night Reels',
  'Junk Food',
  'Smoking',
  'Snooze Button',
];

const MILESTONE_CHIPS = [
  { day: '7d', tag: 'Start' },
  { day: '9d', tag: 'Lv 1' },
  { day: '11d', tag: 'Lv 2' },
  { day: '17d', tag: 'Lv 3' },
  { day: '21d', tag: 'Lv 4' },
  { day: '37d', tag: 'Lv 5' },
  { day: '43d', tag: 'Lv 6' },
  { day: '50d', tag: 'SSJ 1', form: 'gold' },
  { day: '70d', tag: 'SSJ 2', form: 'gold' },
  { day: '90d', tag: 'SSJ 3', form: 'orange' },
  { day: '120d', tag: 'Blue', form: 'blue' },
  { day: '150d', tag: 'Rosé', form: 'rose' },
];

/**
 * First-time onboarding:
 *   Phase 1: Personalize profile (Name, optional Age 13+, Biggest Bad Habit, Boy/Girl character).
 *   Phase 2: Smooth continuous vertical scroll line-draw story (zero per-frame React re-renders)
 *            with anime motivation quotes and real flame mascots.
 */
export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  initialProfile,
  onSaveProfile,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'profile' | 'story'>(
    initialProfile ? 'story' : 'profile'
  );

  // Profile wizard state
  const [name, setName] = useState(initialProfile?.name ?? '');
  const [age, setAge] = useState(
    typeof initialProfile?.age === 'number' ? String(initialProfile.age) : ''
  );
  const [biggestHabit, setBiggestHabit] = useState(initialProfile?.biggestHabit ?? '');
  const [gender, setGender] = useState<CharacterGender>(initialProfile?.gender ?? 'boy');
  const [formError, setFormError] = useState<string | null>(null);

  // Vertical scroll story state
  const [act, setAct] = useState<0 | 1 | 2 | 3>(0);
  const [userInteracted, setUserInteracted] = useState(false);
  const [activeChipIdx, setActiveChipIdx] = useState(0);

  const ribbonRef = useRef<SVGPathElement | null>(null);
  const dotRef = useRef<SVGCircleElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const progressRef = useRef(0.06);

  const displayName = name.trim() || initialProfile?.name || 'Champion';

  // Smooth stroke draw mutating SVG DOM directly (zero per-frame React re-renders!)
  useEffect(() => {
    if (phase !== 'story') return;
    const pathEl = ribbonRef.current;
    const dotEl = dotRef.current;
    if (!pathEl) return;

    const targets = [0.22, 0.56, 0.96, 1.0];
    const target = targets[act];
    const startVal = progressRef.current;
    const totalLen = pathEl.getTotalLength();
    const duration = act === 0 ? 1400 : 1250;
    const startTime = performance.now();

    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const cur = startVal + (target - startVal) * eased;
      progressRef.current = cur;
      pathEl.style.strokeDashoffset = String(1 - cur);
      if (dotEl) {
        const pt = pathEl.getPointAtLength(cur * totalLen);
        dotEl.setAttribute('cx', String(pt.x));
        dotEl.setAttribute('cy', String(pt.y));
      }
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [act, phase]);

  // Auto-advance acts smoothly after profile setup
  useEffect(() => {
    if (phase !== 'story' || userInteracted || act === 3) return;
    const delays: Record<number, number> = { 0: 2900, 1: 3000, 2: 3100 };
    const timer = window.setTimeout(() => {
      setAct((prev) => (prev < 3 ? ((prev + 1) as 0 | 1 | 2 | 3) : 3));
    }, delays[act]);
    return () => window.clearTimeout(timer);
  }, [act, phase, userInteracted]);

  // Rhythmic highlight cycling through milestone badges on Welcome screen
  useEffect(() => {
    if (phase !== 'story' || act !== 3) return;
    const id = window.setInterval(() => {
      setActiveChipIdx((prev) => (prev + 1) % MILESTONE_CHIPS.length);
    }, 650);
    return () => window.clearInterval(id);
  }, [act, phase]);

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError('Please enter your name so we can personalize your journey.');
      return;
    }

    let safeAge: number | null = null;
    if (age.trim() !== '') {
      const parsedAge = parseInt(age.trim(), 10);
      if (!Number.isFinite(parsedAge) || parsedAge < MIN_USER_AGE || parsedAge > 99) {
        setFormError(`Timora accounts are for ages ${MIN_USER_AGE}–99. Leave age blank if you prefer not to share.`);
        return;
      }
      safeAge = parsedAge;
    }

    hapticTap();
    setFormError(null);
    onSaveProfile({
      name: trimmedName,
      age: safeAge,
      biggestHabit: biggestHabit.trim(),
      gender,
    });
    setAct(0);
    progressRef.current = 0.06;
    setUserInteracted(false);
    setPhase('story');
  };

  const handleAdvance = () => {
    hapticTap();
    setUserInteracted(true);
    if (act < 3) {
      setAct((prev) => (prev + 1) as 0 | 1 | 2 | 3);
    } else {
      onComplete();
    }
  };

  // PHASE 1: Personalization Setup Screen
  if (phase === 'profile') {
    return (
      <div
        className="fixed inset-0 z-50 bg-[#F7F6F2] overflow-y-auto no-scrollbar flex justify-center"
        style={{ paddingTop: 'calc(var(--sat) + 18px)', paddingBottom: 'calc(var(--sab) + 24px)' }}
      >
        <form
          onSubmit={handleProfileSubmit}
          noValidate
          className="w-full max-w-[420px] px-6 flex flex-col justify-between min-h-full gap-5"
        >
          <div className="space-y-4">
            {/* Warm Mascot Intro */}
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-sky-600">
                  Timora • Break Your Habits
                </p>
                <h1 className="font-serif text-[32px] leading-[1.08] tracking-[-0.02em] text-[#171717] mt-1">
                  Let’s meet you
                </h1>
                <p className="text-[13px] text-neutral-600 mt-1">
                  Your companion evolves from Level 1 to 100 as you stay clean.
                </p>
              </div>
              <div className="shrink-0">
                <CloudBallMascot variant="happy" size={82} />
              </div>
            </div>

            {/* Name, Optional Age (13+), and Character */}
            <div className="rounded-[26px] bg-white border border-neutral-200/80 p-4 shadow-card space-y-3.5">
              <div>
                <label
                  htmlFor="timora-name"
                  className="text-[11.5px] font-extrabold uppercase tracking-wider text-neutral-600 flex items-center gap-1.5"
                >
                  <User className="w-3.5 h-3.5" />
                  Your Name
                </label>
                <input
                  id="timora-name"
                  type="text"
                  maxLength={28}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="e.g. Devanshu"
                  className="mt-1.5 w-full h-11 px-4 rounded-2xl bg-[#FAF9F6] border border-neutral-200 text-[14.5px] font-semibold text-[#171717] placeholder:text-neutral-400 focus:outline-none focus:border-sky-400 focus:bg-white transition"
                />
              </div>

              <div>
                <label
                  htmlFor="timora-age"
                  className="text-[11.5px] font-extrabold uppercase tracking-wider text-neutral-600"
                >
                  Your Age (optional, {MIN_USER_AGE}+)
                </label>
                <input
                  id="timora-age"
                  type="number"
                  inputMode="numeric"
                  min={MIN_USER_AGE}
                  max={99}
                  value={age}
                  onChange={(e) => {
                    setAge(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="Leave blank if you prefer"
                  className="mt-1.5 w-full h-11 px-4 rounded-2xl bg-[#FAF9F6] border border-neutral-200 text-[14.5px] font-semibold text-[#171717] placeholder:text-neutral-400 focus:outline-none focus:border-sky-400 focus:bg-white transition"
                />
              </div>

              {/* Character Gender Selector with Real Evolution Artwork */}
              <div>
                <p className="text-[11.5px] font-extrabold uppercase tracking-wider text-neutral-600 mb-1.5">
                  Choose Your Character
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { id: 'boy', label: 'Boy', sub: 'Warrior path' },
                      { id: 'girl', label: 'Girl', sub: 'Heroine path' },
                    ] as Array<{ id: CharacterGender; label: string; sub: string }>
                  ).map((opt) => {
                    const selected = gender === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          hapticTap();
                          setGender(opt.id);
                        }}
                        className={`rounded-2xl p-2.5 border text-center transition active:scale-[0.98] relative ${
                          selected
                            ? opt.id === 'girl'
                              ? 'bg-pink-50 border-pink-400 shadow-sm'
                              : 'bg-sky-50 border-sky-400 shadow-sm'
                            : 'bg-[#FAF9F6] border-neutral-200/80'
                        }`}
                      >
                        <span
                          className={`absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center ${
                            selected
                              ? opt.id === 'girl'
                                ? 'bg-pink-500 text-white'
                                : 'bg-sky-500 text-white'
                              : 'bg-white border border-neutral-200'
                          }`}
                        >
                          {selected && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <div className="flex justify-center pt-1 pb-1">
                          <EvolutionCharacter
                            stage={getEvolutionStageByNumber(3)}
                            gender={opt.id}
                            size={66}
                            compact
                          />
                        </div>
                        <p className="text-[13.5px] font-bold text-[#171717]">{opt.label}</p>
                        <p className="text-[10.5px] text-neutral-500">{opt.sub}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Biggest Bad Habit */}
            <div className="rounded-[26px] bg-white border border-neutral-200/80 p-4 shadow-card space-y-2.5">
              <label
                htmlFor="timora-habit"
                className="text-[11.5px] font-extrabold uppercase tracking-wider text-neutral-600"
              >
                Biggest Bad Habit to Break
              </label>
              <input
                id="timora-habit"
                type="text"
                maxLength={38}
                value={biggestHabit}
                onChange={(e) => setBiggestHabit(e.target.value)}
                placeholder="e.g. Late-Night Reels or Smoking"
                className="w-full h-11 px-4 rounded-2xl bg-[#FAF9F6] border border-neutral-200 text-[14px] font-semibold text-[#171717] placeholder:text-neutral-400 focus:outline-none focus:border-sky-400 focus:bg-white transition"
              />
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {QUICK_BAD_HABITS.map((chip) => {
                  const selected = biggestHabit.toLowerCase() === chip.toLowerCase();
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        hapticTap();
                        setBiggestHabit(chip);
                      }}
                      className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold border transition active:scale-95 ${
                        selected
                          ? 'bg-[#171717] text-white border-[#171717]'
                          : 'bg-[#FAF9F6] text-neutral-700 border-neutral-200'
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-neutral-500">
                We’ll add this right at the top of your tracker as your Day 0 bar.
              </p>
            </div>

            {formError && (
              <p className="text-[12.5px] font-semibold text-rose-600 px-1">
                {formError}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full h-14 rounded-full bg-[#171717] text-white text-[15.5px] font-semibold shadow-[0_14px_30px_rgba(23,23,23,0.2)] flex items-center justify-center gap-2 active:scale-[0.97] transition"
          >
            Begin My Story
            <ArrowRight className="w-[18px] h-[18px]" />
          </button>
        </form>
      </div>
    );
  }

  // PHASE 2: Continuous Vertical Scroll Story with Anime Motivation Quotes
  const continuousRibbon =
    'M 162 0 C 176 74, 232 132, 234 198 C 236 270, 162 308, 118 272 C 74 236, 92 146, 174 128 C 274 106, 366 184, 358 340 C 350 490, 212 586, 118 688 C 34 778, 30 924, 96 1056 C 176 1216, 344 1282, 336 1446 C 328 1590, 200 1682, 164 1764';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#F7F6F2] overflow-hidden select-none"
      onClick={() => {
        if (act < 3) handleAdvance();
      }}
    >
      {act < 3 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            hapticTap();
            onComplete();
          }}
          style={{ top: 'calc(var(--sat) + 12px)' }}
          className="absolute right-4 z-30 h-11 px-4 rounded-full text-xs font-semibold text-neutral-600 bg-white/90 backdrop-blur border border-neutral-200/70 active:scale-95 transition flex items-center"
        >
          Skip
        </button>
      )}

      {/* Continuous Vertical Sliding Track */}
      <div
        className="w-full h-full will-change-transform"
        style={{
          transform: `translateY(-${act * 100}%)`,
          transition: 'transform 980ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Continuous SVG ribbon spanning Slides 0, 1, and 2 */}
        <svg
          viewBox="0 0 390 2532"
          preserveAspectRatio="xMidYMin slice"
          className="absolute top-0 left-0 w-full h-[300%] pointer-events-none z-0"
        >
          <defs>
            <linearGradient id="timoraContinuousRibbon" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FBB05E" />
              <stop offset="32%" stopColor="#F6A28B" />
              <stop offset="62%" stopColor="#E6B2C9" />
              <stop offset="86%" stopColor="#7FD1A0" />
              <stop offset="100%" stopColor="#5EB5FF" />
            </linearGradient>
          </defs>
          <path
            ref={ribbonRef}
            d={continuousRibbon}
            fill="none"
            stroke="url(#timoraContinuousRibbon)"
            strokeWidth="5"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            style={{ strokeDashoffset: 0.94 }}
          />
          <circle ref={dotRef} cx={162} cy={80} r="8" fill="#171717" />
        </svg>

        {/* SLIDE 0 */}
        <section
          className="relative w-full h-full flex flex-col justify-center px-8 z-10"
          style={{ paddingTop: 'var(--sat)', paddingBottom: 'var(--sab)' }}
        >
          <div className="max-w-[310px]">
            <h1 className="font-serif text-[42px] leading-[1.06] tracking-[-0.025em] text-[#171717]">
              Hi, {displayName}!
            </h1>
            <p className="mt-4 text-[16px] leading-snug text-neutral-700 font-medium italic">
              “A lesson without pain is meaningless. You cannot gain something without sacrificing something else.”
            </p>
            <p className="mt-2 text-[11.5px] font-bold uppercase tracking-wider text-amber-700/90">
              — Fullmetal Alchemist
            </p>
          </div>
          <div className="absolute right-6 bottom-[16%] opacity-95">
            <CloudBallMascot variant="happy" size={108} />
          </div>
        </section>

        {/* SLIDE 1 */}
        <section
          className="relative w-full h-full flex flex-col items-center justify-center px-8 text-center z-10"
          style={{ paddingTop: 'var(--sat)', paddingBottom: 'var(--sab)' }}
        >
          <CloudBallMascot variant="comfort" size={120} />
          <p className="font-serif text-[36px] leading-[1.08] tracking-[-0.02em] text-[#171717] mt-5">
            Keep moving forward
          </p>
          <p className="mt-3 text-[15.5px] leading-snug text-neutral-700 font-medium italic max-w-[290px]">
            “If you don’t take risks, you can’t create a future.”
          </p>
          <p className="mt-2 text-[11.5px] font-bold uppercase tracking-wider text-rose-700/90">
            — One Piece
          </p>
        </section>

        {/* SLIDE 2 */}
        <section
          className="relative w-full h-full flex flex-col items-center justify-center px-7 text-center z-10"
          style={{ paddingTop: 'var(--sat)', paddingBottom: 'var(--sab)' }}
        >
          <CloudBallMascot variant="zen" size={128} />
          <p className="font-serif text-[36px] leading-[1.08] tracking-[-0.02em] text-[#171717] mt-5">
            Stronger than yesterday
          </p>
          <p className="mt-3 text-[15.5px] leading-snug text-neutral-700 font-medium italic max-w-[300px]">
            “Hard work is worthless for those that don’t believe in themselves.”
          </p>
          <p className="mt-2 text-[11.5px] font-bold uppercase tracking-wider text-sky-700">
            — Naruto
          </p>
        </section>

        {/* SLIDE 3: Responsive flex-col layout (zero overlap even on 360x640 + safe bottom inset!) */}
        <section
          className="relative w-full h-full flex flex-col justify-between items-center px-5 z-10 overflow-y-auto no-scrollbar"
          style={{
            paddingTop: 'calc(var(--sat) + 12px)',
            paddingBottom: 'calc(var(--sab) + 20px)',
          }}
        >
          {/* Top-left hanging mascot (decorative) */}
          <div
            className="absolute -top-2 left-2 z-0 animate-cloud-pendulum pointer-events-none opacity-90"
            style={{ transformOrigin: '48px 0px' }}
          >
            <svg width="86" height="106" viewBox="0 0 118 168" fill="none" className="overflow-visible">
              <path
                d="M28 -6 C36 26, 62 42, 74 70"
                stroke="#43D17A"
                strokeWidth="4.8"
                strokeLinecap="round"
              />
              <circle cx="74" cy="70" r="4" fill="#22C55E" />
            </svg>
            <div className="-mt-[68px] ml-[4px]">
              <CloudBallMascot variant="hanging" size={76} staticPose />
            </div>
          </div>

          <div className="absolute top-20 right-4 w-44 h-44 rounded-full bg-sky-100/75 blur-3xl pointer-events-none" />
          <div className="absolute bottom-28 left-4 w-48 h-48 rounded-full bg-emerald-100/60 blur-3xl pointer-events-none" />

          {/* Header block */}
          <div className="text-center z-10 pt-14 w-full max-w-[360px]">
            <p className="text-[13.5px] font-medium text-neutral-600 tracking-wide">
              Welcome, {displayName}
            </p>
            <h1 className="font-serif text-[46px] leading-[1.02] tracking-[-0.03em] text-[#171717] mt-1">
              Timora
            </h1>
            <p className="text-[12.5px] font-semibold tracking-wide text-sky-700 mt-1">
              Break Your Habits • Lv 1 → 100
            </p>

            {/* Animated Milestone Progression Grid */}
            <div className="mt-3.5 mx-auto bg-white/90 backdrop-blur border border-neutral-200/70 rounded-2xl p-2.5 shadow-sm">
              <div className="flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-neutral-600 mb-2">
                <Sparkles className="w-3 h-3 text-emerald-500" />
                Your Progression Ladder
              </div>
              <div className="flex flex-wrap justify-center gap-1.5">
                {MILESTONE_CHIPS.map((chip, idx) => {
                  const isActive = idx === activeChipIdx;
                  const tone =
                    chip.form === 'rose'
                      ? 'bg-pink-100 text-pink-800 border-pink-300'
                      : chip.form === 'blue'
                        ? 'bg-cyan-100 text-cyan-900 border-cyan-300'
                        : chip.form === 'orange'
                          ? 'bg-orange-100 text-orange-900 border-orange-300'
                          : chip.form === 'gold'
                            ? 'bg-amber-100 text-amber-900 border-amber-300'
                            : 'bg-[#F4F9FF] text-[#0F2540] border-sky-200/70';

                  return (
                    <span
                      key={chip.day}
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border transition-all duration-300 tabular-nums ${tone} ${
                        isActive ? 'scale-110 ring-2 ring-[#171717]/20 shadow-sm' : 'opacity-85'
                      }`}
                    >
                      {chip.day}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Mascot Trio neatly arranged in flex row (zero overlap!) */}
          <div className="flex items-end justify-center gap-2 py-4 z-10 w-full max-w-[340px]">
            <CloudBallMascot variant="cheer" size={88} />
            <CloudBallMascot variant="sleepy" size={106} />
            <CloudBallMascot variant="happy" size={92} />
          </div>

          {/* Primary CTA respecting bottom safe area */}
          <div className="w-full max-w-[330px] z-20 shrink-0 pt-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                hapticTap();
                onComplete();
              }}
              className="w-full h-14 rounded-full bg-[#171717] text-white text-[15.5px] font-semibold shadow-[0_14px_30px_rgba(23,23,23,0.22)] flex items-center justify-center gap-2 active:scale-[0.97] transition"
            >
              Start breaking habits
              <ArrowRight className="w-[18px] h-[18px]" />
            </button>
          </div>
        </section>
      </div>

      {/* Progress dots on story slides 0-2 */}
      {act < 3 && (
        <div
          className="absolute inset-x-0 z-30 flex flex-col items-center gap-2"
          style={{ bottom: 'calc(var(--sab) + 22px)' }}
        >
          <div className="flex items-center gap-2">
            {[0, 1, 2, 3].map((step) => (
              <button
                key={step}
                type="button"
                aria-label={`Scene ${step + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  hapticTap();
                  setUserInteracted(true);
                  setAct(step as 0 | 1 | 2 | 3);
                }}
                className={`h-2 rounded-full transition-all duration-300 ${
                  act === step ? 'w-7 bg-[#171717]' : 'w-2 bg-neutral-400'
                }`}
              />
            ))}
          </div>
          <span className="text-[11px] font-medium text-neutral-600">
            Tap anywhere to continue
          </span>
        </div>
      )}
    </div>
  );
};
