import { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { ArrowDown, ArrowRight, Check, Sparkles, User, X } from 'lucide-react';
import { getEvolutionStageByNumber, type CharacterGender } from '../config/evolution';
import { MIN_USER_AGE } from '../config/legal';
import { LEVEL_STAGES } from '../config/levels';
import { useModalEffects } from '../hooks/useModalEffects';
import type { UserProfile } from '../store/useTimoraStore';
import { CloudBallMascot } from './CloudBallMascot';
import { EvolutionCharacter } from './EvolutionCharacter';
import { hapticTap } from '../utils/haptics';

interface OnboardingFlowProps {
  initialProfile?: UserProfile | null;
  skipProfileStep?: boolean;
  editProfileOnly?: boolean;
  /** True only when user is actively signed in with Google (else generic "Friend" greeting until setup!) */
  isSignedIn?: boolean;
  onCancelEdit?: () => void;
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

const MILESTONE_CHIPS = LEVEL_STAGES.map((stage) => ({
  day: `${stage.targetDays}d`,
  form:
    stage.targetDays >= 365
      ? 'legend'
      : stage.saiyanForm === 'rose'
        ? 'rose'
        : stage.saiyanForm === 'blue'
          ? 'blue'
          : stage.saiyanForm === 'ssj3'
            ? 'orange'
            : stage.saiyanForm === 'ssj1' || stage.saiyanForm === 'ssj2'
              ? 'gold'
              : '',
}));

/**
 * Generates one seamless, pixel-exact vertical Bezier ribbon spanning all 4 slides
 * so the line NEVER clips, stretches, or disappears while scrolling.
 */
function buildContinuousRibbonPath(w: number, h: number): string {
  const cx = (pct: number) => Math.round(w * pct);
  const cy = (pct: number) => Math.round(h * pct);

  // Slide 0 (0.00 -> 0.25): loops gracefully above/beside "Hi, Name!" and hugs far right
  // Slide 1 (0.25 -> 0.50): sweeps along far-left margin (clear of quote text)
  // Slide 2 (0.50 -> 0.75): sweeps along far-right margin (clear of quote text)
  // Slide 3 (0.75 -> 1.00): finishes cleanly centered ABOVE the Welcome pill & title
  return [
    `M ${cx(0.46)} ${cy(0.018)}`,
    `C ${cx(0.46)} ${cy(0.04)}, ${cx(0.68)} ${cy(0.042)}, ${cx(0.68)} ${cy(0.068)}`,
    `C ${cx(0.68)} ${cy(0.09)}, ${cx(0.42)} ${cy(0.092)}, ${cx(0.32)} ${cy(0.075)}`,
    `C ${cx(0.24)} ${cy(0.06)}, ${cx(0.32)} ${cy(0.036)}, ${cx(0.54)} ${cy(0.044)}`,
    `C ${cx(0.86)} ${cy(0.056)}, ${cx(0.96)} ${cy(0.145)}, ${cx(0.9)} ${cy(0.235)}`,
    `C ${cx(0.76)} ${cy(0.295)}, ${cx(0.12)} ${cy(0.265)}, ${cx(0.07)} ${cy(0.355)}`,
    `C ${cx(0.03)} ${cy(0.43)}, ${cx(0.08)} ${cy(0.48)}, ${cx(0.48)} ${cy(0.498)}`,
    `C ${cx(0.86)} ${cy(0.515)}, ${cx(0.95)} ${cy(0.555)}, ${cx(0.93)} ${cy(0.635)}`,
    `C ${cx(0.91)} ${cy(0.705)}, ${cx(0.66)} ${cy(0.725)}, ${cx(0.42)} ${cy(0.735)}`,
    `C ${cx(0.24)} ${cy(0.745)}, ${cx(0.32)} ${cy(0.778)}, ${cx(0.5)} ${cy(0.782)}`,
  ].join(' ');
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  initialProfile,
  skipProfileStep = false,
  editProfileOnly = false,
  isSignedIn = false,
  onCancelEdit,
  onSaveProfile,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'profile' | 'story'>(
    editProfileOnly ? 'profile' : skipProfileStep && initialProfile ? 'story' : 'profile'
  );

  // Profile wizard state (never pre-fill developer/placeholder name on fresh guest open)
  const initialCleanName =
    initialProfile?.name && !/^Champion$/i.test(initialProfile.name.trim())
      ? initialProfile.name
      : '';
  const [name, setName] = useState(initialCleanName);
  const [age, setAge] = useState(
    typeof initialProfile?.age === 'number' ? String(initialProfile.age) : ''
  );
  const [biggestHabit, setBiggestHabit] = useState(initialProfile?.biggestHabit ?? '');
  const [gender, setGender] = useState<CharacterGender>(initialProfile?.gender ?? 'boy');
  const [formError, setFormError] = useState<string | null>(null);

  // Scroll-driven story state
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const ribbonRef = useRef<SVGPathElement | null>(null);
  const dotRef = useRef<SVGCircleElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const introRafRef = useRef<number | null>(null);
  const introDoneRef = useRef(false);
  const currentProgressRef = useRef(0.02);

  // Allow Android Back / Escape to dismiss Edit Profile cleanly (BUG-20)
  const handleCancelEdit = useCallback(() => {
    onCancelEdit?.();
  }, [onCancelEdit]);
  useModalEffects(Boolean(editProfileOnly && onCancelEdit), handleCancelEdit);

  const [svgDims, setSvgDims] = useState({ w: 390, h: 3376 });
  const [activeAct, setActiveAct] = useState<0 | 1 | 2 | 3>(0);
  const [isLineComplete, setIsLineComplete] = useState(false);
  const [activeChipIdx, setActiveChipIdx] = useState(0);

  // Only personalize with a real name if user typed it or is actively signed in with Google
  const cleanTypedName = name.trim();
  const displayName =
    cleanTypedName && !/^Champion$/i.test(cleanTypedName)
      ? cleanTypedName
      : isSignedIn && initialProfile?.name && !/^Champion$/i.test(initialProfile.name.trim())
        ? initialProfile.name.trim()
        : 'Friend';
  const ribbonPath = buildContinuousRibbonPath(svgDims.w, svgDims.h);

  // Helper that paints the line + moving dot directly via DOM (60fps, zero re-renders!)
  const paintRibbonAt = useCallback((progress: number) => {
    const pathEl = ribbonRef.current;
    const dotEl = dotRef.current;
    if (!pathEl) return;
    const clamped = Math.max(0.01, Math.min(1, progress));
    currentProgressRef.current = clamped;
    const totalLen = pathEl.getTotalLength();
    pathEl.style.strokeDasharray = String(totalLen);
    pathEl.style.strokeDashoffset = String(totalLen * (1 - clamped));
    if (dotEl && totalLen > 0) {
      const pt = pathEl.getPointAtLength(clamped * totalLen);
      dotEl.setAttribute('cx', String(pt.x));
      dotEl.setAttribute('cy', String(pt.y));
    }
    const done = clamped >= 0.96;
    setIsLineComplete((prev) => (prev === done ? prev : done));
  }, []);

  // Measure exact scrollable track size so SVG stays pixel-crisp at any screen size
  useEffect(() => {
    if (phase !== 'story') return;
    const trackEl = trackRef.current;
    if (!trackEl) return;

    const measure = () => {
      const w = Math.max(300, Math.round(trackEl.clientWidth));
      const h = Math.max(2400, Math.round(trackEl.scrollHeight));
      setSvgDims((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(trackEl);
    return () => ro.disconnect();
  }, [phase]);

  // Initial gentle entrance draw on Slide 0 — separate introRafRef so ResizeObserver never cancels it! (BUG-20)
  useEffect(() => {
    if (phase !== 'story' || introDoneRef.current) return;
    if (!ribbonRef.current) return;

    introDoneRef.current = true;
    const targetInitial = 0.21;
    const startTime = performance.now();
    const duration = 1150;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      paintRibbonAt(0.02 + (targetInitial - 0.02) * eased);
      if (t < 1) {
        introRafRef.current = requestAnimationFrame(tick);
      } else {
        introRafRef.current = null;
      }
    };
    introRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (introRafRef.current) {
        cancelAnimationFrame(introRafRef.current);
        introRafRef.current = null;
      }
    };
  }, [phase, paintRibbonAt]);

  // Re-paint line proportionally whenever SVG dimensions update after scroll
  useEffect(() => {
    if (phase !== 'story') return;
    const scroller = scrollRef.current;
    if (!scroller) return;
    const maxScroll = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
    const ratio = scroller.scrollTop / maxScroll;
    if (ratio > 0.005) {
      paintRibbonAt(0.21 + ratio * 0.79);
    }
  }, [svgDims, phase, paintRibbonAt]);

  // Real scroll-driven line continuation — line continues live as user scrolls down!
  const handleStoryScroll = useCallback(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    rafRef.current = requestAnimationFrame(() => {
      const maxScroll = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
      const ratio = Math.max(0, Math.min(1, scroller.scrollTop / maxScroll));
      const progress = 0.21 + ratio * 0.79;
      paintRibbonAt(progress);

      const actIdx = Math.min(3, Math.floor(ratio * 3 + 0.35)) as 0 | 1 | 2 | 3;
      setActiveAct((prev) => (prev === actIdx ? prev : actIdx));
    });
  }, [paintRibbonAt]);

  // Milestone highlight ticker on Welcome screen
  useEffect(() => {
    if (phase !== 'story' || activeAct !== 3) return;
    const id = window.setInterval(() => {
      setActiveChipIdx((prev) => (prev + 1) % MILESTONE_CHIPS.length);
    }, 620);
    return () => window.clearInterval(id);
  }, [activeAct, phase]);

  // Real scroll-driven Lenis smooth scroll wrapper (fast, snappy, never sluggish on touch!)
  const lenisRef = useRef<Lenis | null>(null);
  useEffect(() => {
    if (phase !== 'story') return;
    const wrapper = scrollRef.current;
    const content = trackRef.current;
    if (!wrapper || !content) return;

    const lenis = new Lenis({
      wrapper,
      content,
      lerp: 0.16,
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: 1.0,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [phase]);

  const scrollToAct = (targetAct: number) => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    hapticTap();
    const targetY = Math.max(0, Math.min(3, targetAct)) * scroller.clientHeight;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetY, { duration: 0.72 });
    } else {
      scroller.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  };

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError('Please enter your name so we can personalize your journey.');
      return;
    }

    let safeAge: number | null = null;
    const rawAge = age.trim();
    if (rawAge !== '') {
      if (!/^\d{1,2}$/.test(rawAge)) {
        setFormError('Please enter a valid whole number for your age.');
        return;
      }
      const parsedAge = Number(rawAge);
      if (parsedAge < MIN_USER_AGE || parsedAge > 99) {
        setFormError(`Timora is only available for users aged ${MIN_USER_AGE} and older.`);
        return;
      }
      safeAge = parsedAge;
    }

    hapticTap();
    setFormError(null);
    introDoneRef.current = false;
    onSaveProfile({
      name: trimmedName,
      age: safeAge,
      biggestHabit: biggestHabit.trim(),
      gender,
    });
    if (editProfileOnly) {
      onComplete();
      return;
    }
    setActiveAct(0);
    setPhase('story');
  };

  // PHASE 1: Polished Personalization Setup Screen
  if (phase === 'profile') {
    return (
      <div
        className="fixed inset-0 z-50 bg-[#F7F6F2] overflow-y-auto no-scrollbar flex justify-center"
        style={{
          paddingTop: 'calc(max(var(--sat), 16px) + 18px)',
          paddingBottom: 'calc(var(--sab) + 28px)',
        }}
      >
        <form
          onSubmit={handleProfileSubmit}
          noValidate
          className="w-full max-w-[420px] px-6 flex flex-col justify-between min-h-full gap-5"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-sky-700">
                  Timora • Break Your Habits
                </p>
                <h1 className="font-serif text-[32px] leading-[1.08] tracking-[-0.02em] text-[#171717] mt-1">
                  Let’s meet you
                </h1>
                <p className="text-[13px] text-neutral-600 mt-1">
                  Start clean at Level 1. Evolve all the way to Level 100.
                </p>
              </div>
              <div className="shrink-0 flex flex-col items-end gap-1">
                {editProfileOnly && onCancelEdit && (
                  <button
                    type="button"
                    aria-label="Close profile editor"
                    onClick={onCancelEdit}
                    className="w-9 h-9 rounded-full bg-white border border-neutral-200 flex items-center justify-center active:scale-95 transition"
                  >
                    <X className="w-4 h-4 text-neutral-600" />
                  </button>
                )}
                <CloudBallMascot variant="happy" size={editProfileOnly ? 64 : 82} />
              </div>
            </div>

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
                  placeholder="Enter your first name"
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

            <div className="rounded-[26px] bg-white border border-neutral-200/80 p-4 shadow-card space-y-2.5">
              <label
                htmlFor="timora-habit"
                className="text-[11.5px] font-extrabold uppercase tracking-wider text-neutral-600"
              >
                First Habit to Break (optional)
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
                Starts fresh at Day 0 — no pre-filled sample data.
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
            {editProfileOnly ? 'Save Profile' : 'Begin My Story'}
            {!editProfileOnly && <ArrowRight className="w-[18px] h-[18px]" />}
          </button>
        </form>
      </div>
    );
  }

  // PHASE 2: REAL Scroll-Driven Vertical Journey (NO auto-slide, continuous line across all 4 slides!)
  return (
    <div className="fixed inset-0 z-50 bg-[#F7F6F2] overflow-hidden select-none">
      {/* Sticky Skip button with generous status-bar clearance */}
      {activeAct < 3 && (
        <button
          type="button"
          onClick={() => {
            hapticTap();
            onComplete();
          }}
          style={{ top: 'calc(max(var(--sat), 16px) + 12px)' }}
          className="fixed right-4 z-40 h-10 px-4 rounded-full text-xs font-bold text-neutral-700 bg-white/95 backdrop-blur border border-neutral-200/80 shadow-sm active:scale-95 transition flex items-center"
        >
          Skip
        </button>
      )}

      {/* Real Native Scrollable Container (no scroll-smooth so Lenis never fights CSS smooth scroll!) */}
      <div
        ref={scrollRef}
        onScroll={handleStoryScroll}
        className="w-full h-full overflow-y-auto no-scrollbar overscroll-contain"
      >
        <div
          ref={trackRef}
          className="relative w-full max-w-[480px] mx-auto"
        >
          {/* Single Seamless Pixel-Exact SVG Ribbon spanning 100% of all 4 slides */}
          <svg
            width={svgDims.w}
            height={svgDims.h}
            viewBox={`0 0 ${svgDims.w} ${svgDims.h}`}
            className="absolute inset-0 w-full h-full pointer-events-none z-0"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="timoraScrollRibbon" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FBB05E" />
                <stop offset="28%" stopColor="#F6A28B" />
                <stop offset="56%" stopColor="#E6B2C9" />
                <stop offset="80%" stopColor="#7FD1A0" />
                <stop offset="100%" stopColor="#5EB5FF" />
              </linearGradient>
            </defs>
            {/* Subtle faint guide track so user feels the path waiting ahead */}
            <path
              d={ribbonPath}
              fill="none"
              stroke="rgba(23,23,23,0.06)"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Active continuous colored line drawn live as user scrolls! */}
            <path
              ref={ribbonRef}
              d={ribbonPath}
              fill="none"
              stroke="url(#timoraScrollRibbon)"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            <circle
              ref={dotRef}
              cx={Math.round(svgDims.w * 0.46)}
              cy={Math.round(svgDims.h * 0.02)}
              r="8.5"
              fill="#171717"
            />
          </svg>

          {/* Hanging Mascot pinned by its raised fist RIGHT onto the ribbon ending dot!
              Appears smoothly ONLY once the blue line reaches the bottom dot (Pic 1 fix). */}
          <div
            className={`absolute pointer-events-none z-20 transition-all duration-500 ease-out ${
              isLineComplete
                ? 'opacity-100 scale-100'
                : 'opacity-0 scale-75'
            }`}
            style={{
              width: 98,
              height: 98,
              left: Math.round(svgDims.w * 0.5 - 98 * 0.649),
              top: Math.round(svgDims.h * 0.782 - 98 * 0.135),
            }}
          >
            <div
              className="w-full h-full animate-hang-swing"
              style={{ transformOrigin: '64.9% 13.5%' }}
            >
              <CloudBallMascot variant="hanging" size={98} staticPose />
            </div>
          </div>

          {/* SLIDE 0 */}
          <section
            className="relative w-full min-h-[100dvh] flex flex-col justify-start px-8 z-10"
            style={{
              paddingTop: 'calc(max(var(--sat), 16px) + 336px)',
              paddingBottom: 'calc(var(--sab) + 92px)',
            }}
          >
            <div className="max-w-[310px]">
              <h1 className="font-serif text-[42px] leading-[1.06] tracking-[-0.025em] text-[#171717]">
                Hi, {displayName}!
              </h1>
              <p className="mt-4 text-[16px] leading-relaxed text-neutral-700 font-medium italic">
                “A lesson without pain is meaningless. You cannot gain something without sacrificing something else.”
              </p>
              <p className="mt-2.5 text-[11.5px] font-extrabold uppercase tracking-wider text-amber-700">
                — Fullmetal Alchemist
              </p>
            </div>
            <div className="self-end mt-8 mr-1">
              <CloudBallMascot variant="happy" size={112} />
            </div>
          </section>

          {/* SLIDE 1 */}
          <section
            className="relative w-full min-h-[100dvh] flex flex-col items-center justify-center px-8 text-center z-10"
            style={{
              paddingTop: 'calc(max(var(--sat), 16px) + 40px)',
              paddingBottom: 'calc(var(--sab) + 92px)',
            }}
          >
            <CloudBallMascot variant="comfort" size={126} />
            <h2 className="font-serif text-[36px] leading-[1.08] tracking-[-0.02em] text-[#171717] mt-5">
              Keep moving forward
            </h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-neutral-700 font-medium italic max-w-[290px]">
              “If you don’t take risks, you can’t create a future.”
            </p>
            <p className="mt-2 text-[11.5px] font-extrabold uppercase tracking-wider text-rose-700">
              — One Piece
            </p>
          </section>

          {/* SLIDE 2 */}
          <section
            className="relative w-full min-h-[100dvh] flex flex-col items-center justify-center px-7 text-center z-10"
            style={{
              paddingTop: 'calc(max(var(--sat), 16px) + 40px)',
              paddingBottom: 'calc(var(--sab) + 92px)',
            }}
          >
            <CloudBallMascot variant="zen" size={132} />
            <h2 className="font-serif text-[36px] leading-[1.08] tracking-[-0.02em] text-[#171717] mt-5">
              Stronger than yesterday
            </h2>
            <p className="mt-3 text-[15.5px] leading-relaxed text-neutral-700 font-medium italic max-w-[300px]">
              “Hard work is worthless for those that don’t believe in themselves.”
            </p>
            <p className="mt-2 text-[11.5px] font-extrabold uppercase tracking-wider text-sky-700">
              — Naruto
            </p>
          </section>

          {/* SLIDE 3: Generous gap below hanging mascot's feet so pill & "Timora" never collide! */}
          <section
            className="relative w-full min-h-[100dvh] flex flex-col items-center justify-start gap-3.5 px-6 z-10"
            style={{
              paddingTop: Math.max(256, Math.round(svgDims.h * 0.032 + 132)),
              paddingBottom: 'calc(var(--sab) + 34px)',
            }}
          >
            <div className="absolute top-24 right-4 w-44 h-44 rounded-full bg-sky-100/75 blur-3xl pointer-events-none" />
            <div className="absolute bottom-24 left-4 w-48 h-48 rounded-full bg-emerald-100/60 blur-3xl pointer-events-none" />

            <div className="text-center z-10 w-full max-w-[360px]">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 border border-neutral-200/80 shadow-sm text-[11px] font-bold uppercase tracking-wider text-sky-700 mb-2">
                <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                Welcome, {displayName}
              </div>
              <h1 className="font-serif text-[48px] leading-[1.02] tracking-[-0.03em] text-[#171717]">
                Timora
              </h1>
              <p className="text-[13.5px] font-semibold tracking-wide text-neutral-600 mt-1">
                Break Your Habits • Level 1 → 100
              </p>
            </div>

            {/* Clean Mascot Showcase */}
            <div className="flex items-end justify-center gap-2 z-10 w-full max-w-[330px]">
              <CloudBallMascot variant="cheer" size={78} />
              <CloudBallMascot variant="sleepy" size={96} />
              <CloudBallMascot variant="happy" size={80} />
            </div>

            {/* Sleek Progression Card (Full 7d -> 365d Year Ladder!) */}
            <div className="w-full max-w-[356px] bg-white/95 backdrop-blur border border-neutral-200/80 rounded-[24px] p-3.5 shadow-card z-10">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 text-center mb-2">
                Cumulative Ladder • 7d → 365d Full Year
              </p>
              <div className="flex flex-wrap justify-center gap-1">
                {MILESTONE_CHIPS.map((chip, idx) => {
                  const isActive = idx === activeChipIdx;
                  const tone =
                    chip.form === 'legend'
                      ? 'bg-gradient-to-r from-amber-200 via-pink-200 to-cyan-200 text-[#171717] border-amber-400'
                      : chip.form === 'rose'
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
                      className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-bold border transition-all duration-300 tabular-nums ${tone} ${
                        isActive ? 'scale-110 ring-2 ring-[#171717]/20 shadow-sm' : 'opacity-90'
                      }`}
                    >
                      {chip.day}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="w-full max-w-[340px] z-20 pt-1">
              <button
                type="button"
                onClick={() => {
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
      </div>

      {/* Scroll Down Prompt + Scene Dots on Slides 0–2 */}
      {activeAct < 3 && (
        <div
          className="fixed inset-x-0 z-30 flex flex-col items-center gap-2 pointer-events-none"
          style={{ bottom: 'calc(var(--sab) + 20px)' }}
        >
          <button
            type="button"
            onClick={() => scrollToAct(activeAct + 1)}
            className="pointer-events-auto h-10 px-4 rounded-full bg-white/95 backdrop-blur border border-neutral-200/90 shadow-md text-[12px] font-bold text-[#171717] inline-flex items-center gap-1.5 animate-bounce active:scale-95 transition"
          >
            Scroll down
            <ArrowDown className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center gap-0.5 pointer-events-auto">
            {[0, 1, 2, 3].map((step) => (
              <button
                key={step}
                type="button"
                aria-label={`Scene ${step + 1}`}
                onClick={() => scrollToAct(step)}
                className="p-2 flex items-center justify-center"
              >
                <span
                  className={`block h-1.5 rounded-full transition-all duration-300 ${
                    activeAct === step ? 'w-6 bg-[#171717]' : 'w-1.5 bg-neutral-400'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
