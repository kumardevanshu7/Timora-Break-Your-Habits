import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { CloudBallMascot } from './CloudBallMascot';
import { hapticTap } from '../utils/haptics';

interface OnboardingFlowProps {
  onComplete: () => void;
}

/**
 * 4-Act Onboarding & Welcome animation inspired by pics 2 -> 5:
 *  Act 0 (pic 2): Orange-apricot ribbon draws downward loop from top dot, "Hi, little cloud!"
 *  Act 1 (pic 3): Ribbon curves down to bottom-left, "You're not alone" fades in.
 *  Act 2 (pic 4): Vertical scroll transition; ribbon shifts coral -> sage-mint green,
 *                 "You're not alone on the journey" reveals below.
 *  Act 3 (pic 5): "Welcome to Timora" with floating & hanging smiling Cloud Cute Balls!
 */
export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({ onComplete }) => {
  const [act, setAct] = useState<0 | 1 | 2 | 3>(0);
  const [pathProgress1, setPathProgress1] = useState(0);
  const [pathProgress2, setPathProgress2] = useState(0);
  const [dot1, setDot1] = useState({ x: 178, y: 42 });
  const [dot2, setDot2] = useState({ x: 24, y: 0 });
  const [userInteracted, setUserInteracted] = useState(false);

  const path1Ref = useRef<SVGPathElement | null>(null);
  const path2Ref = useRef<SVGPathElement | null>(null);
  const rafRef = useRef<number | null>(null);

  // Smooth stroke-draw animation for Act 0 -> Act 1 (pic 2 & pic 3)
  useEffect(() => {
    if (act !== 0 && act !== 1) return;
    const pathEl = path1Ref.current;
    if (!pathEl) return;

    const totalLen = pathEl.getTotalLength();
    const target = act === 0 ? 0.44 : 1.0;
    const startVal = act === 0 ? 0.08 : pathProgress1;
    const duration = act === 0 ? 1250 : 1550;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Smooth cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      const current = startVal + (target - startVal) * eased;
      setPathProgress1(current);
      const pt = pathEl.getPointAtLength(current * totalLen);
      setDot1({ x: pt.x, y: pt.y });

      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [act]);

  // Smooth stroke-draw animation for Act 2 (pic 4: coral -> sage green curve)
  useEffect(() => {
    if (act !== 2) return;
    const pathEl = path2Ref.current;
    if (!pathEl) return;

    const totalLen = pathEl.getTotalLength();
    const duration = 1850;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setPathProgress2(eased);
      const pt = pathEl.getPointAtLength(eased * totalLen);
      setDot2({ x: pt.x, y: pt.y });

      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [act]);

  // Automatic cinematic progression unless user pauses by tapping manually
  useEffect(() => {
    if (userInteracted || act === 3) return;
    const delays: Record<number, number> = {
      0: 2100,
      1: 2300,
      2: 2600,
    };
    const timer = window.setTimeout(() => {
      setAct((prev) => (prev < 3 ? ((prev + 1) as 0 | 1 | 2 | 3) : 3));
    }, delays[act]);
    return () => window.clearTimeout(timer);
  }, [act, userInteracted]);

  const handleNext = () => {
    hapticTap();
    setUserInteracted(true);
    if (act < 3) {
      setAct((prev) => (prev + 1) as 0 | 1 | 2 | 3);
    } else {
      onComplete();
    }
  };

  const handleSkip = (e: React.MouseEvent) => {
    e.stopPropagation();
    hapticTap();
    onComplete();
  };

  // Exact curved loop path matching pic 2 & pic 3 (390x844 mobile viewBox)
  const curvePath1 =
    'M 162 -10 C 176 48, 224 102, 228 158 C 232 222, 168 258, 124 226 C 78 192, 92 108, 168 88 C 262 64, 376 122, 372 254 C 368 386, 260 462, 164 512 C 88 552, 46 618, 48 698';

  // Exact S-curve path matching pic 4 (coral-pink -> sage-mint green)
  const curvePath2 =
    'M 34 -10 C 18 118, 122 184, 214 216 C 318 252, 354 334, 316 408 C 282 474, 206 492, 162 496';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#F7F6F2] flex flex-col overflow-hidden select-none"
      style={{ paddingTop: 'var(--sat)', paddingBottom: 'var(--sab)' }}
      onClick={() => {
        if (act < 3) handleNext();
      }}
    >
      {/* Top subtle skip button */}
      {act < 3 && (
        <div className="absolute top-4 right-5 z-30 flex items-center gap-2" style={{ top: 'calc(var(--sat) + 16px)' }}>
          <button
            type="button"
            onClick={handleSkip}
            className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-neutral-500 bg-white/80 backdrop-blur border border-neutral-200/70 active:scale-95 transition"
          >
            Skip
          </button>
        </div>
      )}

      {/* ---------------- ACT 0 & ACT 1 (pic 2 & pic 3) ---------------- */}
      {(act === 0 || act === 1) && (
        <div className="relative flex-1 w-full h-full">
          <svg
            viewBox="0 0 390 844"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            <defs>
              <linearGradient id="timoraRibbon1" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FBB05E" />
                <stop offset="45%" stopColor="#F5A66F" />
                <stop offset="100%" stopColor="#F6A28B" />
              </linearGradient>
            </defs>
            <path
              ref={path1Ref}
              d={curvePath1}
              fill="none"
              stroke="url(#timoraRibbon1)"
              strokeWidth="4.5"
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - pathProgress1}
            />
            {/* Leading ink dot riding the ribbon tip */}
            <circle cx={dot1.x} cy={dot1.y} r="7.5" fill="#171717" />
          </svg>

          {/* Soft ambient pastel cloud glow */}
          <div className="absolute top-1/4 -left-16 w-52 h-52 rounded-full bg-amber-100/50 blur-3xl pointer-events-none" />
          <div className="absolute bottom-1/4 -right-12 w-56 h-56 rounded-full bg-sky-100/50 blur-3xl pointer-events-none" />

          {/* Headline matching pic 2 & 3 typography & layout */}
          <div
            className={`absolute inset-x-8 transition-all duration-700 ease-out ${
              act === 0 ? 'top-[38%] text-left' : 'top-[34%] text-center'
            }`}
          >
            <h1 className="font-serif text-[44px] leading-[1.06] tracking-[-0.025em] text-[#171717] font-normal animate-word-up">
              Hi, little spark!
            </h1>
            <p
              className="mt-4 text-[16px] leading-snug text-neutral-600 font-medium animate-word-up max-w-[260px]"
              style={{
                marginLeft: act === 1 ? 'auto' : 0,
                marginRight: act === 1 ? 'auto' : 0,
                animationDelay: '180ms',
              }}
            >
              We know, breaking habits takes real courage.
            </p>
          </div>

          {/* Act 1 bottom reveal: "You're not alone" */}
          <div
            className={`absolute inset-x-6 bottom-[19%] text-center transition-all duration-700 ease-out ${
              act === 1
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-8 pointer-events-none'
            }`}
          >
            <p className="font-serif text-[40px] leading-[1.08] tracking-[-0.02em] text-[#171717]/85">
              You’re not alone
            </p>
          </div>
        </div>
      )}

      {/* ---------------- ACT 2 (pic 4) ---------------- */}
      {act === 2 && (
        <div className="relative flex-1 w-full h-full">
          <svg
            viewBox="0 0 390 844"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            <defs>
              <linearGradient id="timoraRibbon2" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#F5A19F" />
                <stop offset="52%" stopColor="#E6B2B9" />
                <stop offset="100%" stopColor="#83C48A" />
              </linearGradient>
            </defs>
            <path
              ref={path2Ref}
              d={curvePath2}
              fill="none"
              stroke="url(#timoraRibbon2)"
              strokeWidth="4.5"
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - pathProgress2}
            />
            <circle cx={dot2.x} cy={dot2.y} r="7.5" fill="#171717" />
          </svg>

          {/* Subtle center reminder */}
          <div className="absolute inset-x-10 top-[39%] text-center animate-word-up">
            <p className="text-[15.5px] leading-snug text-neutral-600 font-medium">
              We know, breaking habits
              <br />
              takes real courage.
            </p>
          </div>

          {/* Floating mini zen flame mascot peeking near curve */}
          <div
            className="absolute right-6 top-[14%] animate-cloud-bounce-in"
            style={{ animationDelay: '280ms' }}
          >
            <CloudBallMascot variant="zen" size={104} showMotionLines={false} />
          </div>

          {/* Bottom serif climax matching pic 4 */}
          <div className="absolute inset-x-6 bottom-[18%] text-center">
            <p className="font-serif text-[41px] leading-[1.08] tracking-[-0.02em] text-[#171717] animate-word-up">
              You’re not alone
            </p>
            <p
              className="font-serif text-[41px] leading-[1.08] tracking-[-0.02em] text-[#171717]/80 animate-word-up"
              style={{ animationDelay: '280ms' }}
            >
              on the journey
            </p>
          </div>
        </div>
      )}

      {/* ---------------- ACT 3: WELCOME TO TIMORA (pic 5) ---------------- */}
      {act === 3 && (
        <div className="relative flex-1 w-full h-full flex flex-col items-center justify-center px-6">
          {/* Hanging flame mascot swinging from mint green string gripped right in its raised fist (pic 5) */}
          <div
            className="absolute -top-3 left-2 z-10 animate-cloud-pendulum"
            style={{ transformOrigin: '62px 0px' }}
          >
            <svg width="118" height="172" viewBox="0 0 118 172" fill="none" className="overflow-visible">
              <path
                d="M28 -6 C36 26, 62 42, 74 72"
                stroke="#43D17A"
                strokeWidth="4.8"
                strokeLinecap="round"
              />
              {/* Tiny mint knot sitting right where the fist grips */}
              <circle cx="74" cy="72" r="4" fill="#22C55E" />
            </svg>
            <div className="-mt-[116px] ml-[6px]">
              <CloudBallMascot variant="hanging" size={108} showMotionLines={false} staticPose />
            </div>
          </div>

          {/* Tiny soft pastel glow blobs */}
          <div className="absolute top-24 right-8 w-44 h-44 rounded-full bg-sky-100/70 blur-3xl pointer-events-none" />
          <div className="absolute bottom-28 left-4 w-48 h-48 rounded-full bg-emerald-100/60 blur-3xl pointer-events-none" />

          {/* Center title matching pic 5 */}
          <div className="text-center z-10 -mt-20">
            <p className="text-[16px] font-medium text-neutral-500 tracking-wide animate-word-up">
              Welcome to
            </p>
            <h1
              className="font-serif text-[56px] leading-[1.04] tracking-[-0.03em] text-[#171717] mt-1 animate-word-up"
              style={{ animationDelay: '100ms' }}
            >
              Timora
            </h1>
            <p
              className="mt-3 text-[13.5px] font-semibold tracking-wide text-emerald-700 bg-emerald-50 border border-emerald-200/60 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full animate-word-up"
              style={{ animationDelay: '220ms' }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              7 → 9 → 11 → 17 → 21 → 37 → 43 → 50 ⚡
            </p>
          </div>

          {/* Middle floating sleepy flame mascot on pillow with Zzz */}
          <div
            className="mt-6 z-10 animate-cloud-bounce-in"
            style={{ animationDelay: '240ms' }}
          >
            <CloudBallMascot variant="sleepy" size={142} showMotionLines={false} />
          </div>

          {/* Bottom-left cheering party leap & bottom-right waving happy mascot */}
          <div
            className="absolute bottom-[82px] left-1 z-10 animate-cloud-bounce-in"
            style={{ animationDelay: '400ms' }}
          >
            <CloudBallMascot variant="cheer" size={128} showMotionLines={false} />
          </div>
          <div
            className="absolute bottom-[78px] right-0 z-10 animate-cloud-bounce-in"
            style={{ animationDelay: '520ms' }}
          >
            <CloudBallMascot variant="happy" size={140} showMotionLines={false} />
          </div>

          {/* Bottom CTA pill */}
          <div className="absolute inset-x-6 bottom-8 z-20 flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => {
                hapticTap();
                onComplete();
              }}
              className="w-full max-w-[320px] h-14 rounded-full bg-[#171717] text-white text-[15.5px] font-semibold shadow-[0_14px_30px_rgba(23,23,23,0.22)] flex items-center justify-center gap-2 active:scale-[0.97] transition"
            >
              Start breaking habits
              <ArrowRight className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>
      )}

      {/* Progress dots & tap hint for Acts 0-2 */}
      {act < 3 && (
        <div
          className="absolute inset-x-0 bottom-7 z-30 flex flex-col items-center gap-2.5"
          style={{ bottom: 'calc(var(--sab) + 26px)' }}
        >
          <div className="flex items-center gap-2">
            {[0, 1, 2, 3].map((step) => (
              <button
                key={step}
                type="button"
                aria-label={`Go to scene ${step + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  hapticTap();
                  setUserInteracted(true);
                  setAct(step as 0 | 1 | 2 | 3);
                }}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  act === step ? 'w-6 bg-[#171717]' : 'w-1.5 bg-neutral-300'
                }`}
              />
            ))}
          </div>
          <span className="text-[11px] font-medium text-neutral-400">
            Tap anywhere to continue
          </span>
        </div>
      )}
    </div>
  );
};
