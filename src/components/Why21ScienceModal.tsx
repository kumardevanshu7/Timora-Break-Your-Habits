import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Clock,
  Cookie,
  EyeOff,
  Flame,
  Sparkles,
  X,
} from 'lucide-react';
import { useModalEffects } from '../hooks/useModalEffects';
import { useSheetDragClose } from '../hooks/useSheetDragClose';
import { hapticSuccess, hapticTap } from '../utils/haptics';

interface Why21ScienceModalProps {
  open: boolean;
  onClose: () => void;
}

const TOTAL_SLIDES = 4;

/** Tilted pastel hardcover book illustration echoing Reference Pic 1 */
const GuideBookIllustration: React.FC = () => (
  <div className="relative w-[132px] h-[132px] mx-auto flex items-center justify-center">
    {/* Soft lilac rounded backdrop */}
    <div
      className="w-[104px] h-[104px] rounded-[28px] bg-[#E9D5FF] shadow-[0_14px_32px_-12px_rgba(168,85,247,0.45)]"
      style={{ transform: 'rotate(-6deg)' }}
    />
    {/* Colored side index tabs */}
    <div
      className="absolute right-[10px] top-[26px] flex flex-col gap-1.5"
      style={{ transform: 'rotate(-14deg)' }}
    >
      <span className="w-5 h-3.5 rounded-r-md bg-[#7DD3FC] shadow-xs" />
      <span className="w-5 h-3.5 rounded-r-md bg-[#FDE047] shadow-xs" />
      <span className="w-5 h-3.5 rounded-r-md bg-white border border-neutral-200/80 shadow-xs" />
      <span className="w-4 h-3.5 rounded-r-md bg-[#E7D8C9] shadow-xs" />
    </div>
    {/* Tilted crisp hardcover */}
    <div
      className="absolute w-[84px] h-[108px] rounded-[14px] bg-gradient-to-br from-white via-[#FAF9F6] to-[#ECEAE4] border border-neutral-200/90 shadow-[0_16px_30px_-10px_rgba(15,23,42,0.28)] flex flex-col items-center justify-center"
      style={{ transform: 'rotate(-14deg)' }}
    >
      {/* Spine fold */}
      <span className="absolute left-2 inset-y-0 w-[1.5px] bg-neutral-200/90" />
      <div className="flex flex-col items-center gap-1 ml-1">
        <Brain className="w-7 h-7 text-neutral-300" strokeWidth={1.7} />
        <span className="font-serif text-[13px] font-semibold text-neutral-400 leading-none">
          21d
        </span>
      </div>
      {/* Black bookmark ribbon */}
      <div
        className="w-4 h-6 bg-[#171717] absolute -bottom-3 left-5"
        style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)' }}
      />
    </div>
  </div>
);

/** Colorful pinned note cards echoing Reference Pic 4 */
const PIN_NOTES = [
  {
    num: '01',
    days: 'Days 1–5',
    title: 'Craving Wall',
    body: 'Dopamine & sugar dip fast. Feeling bored, foggy, or restless is normal — your brain is recalibrating.',
    pinColor: '#F97316',
    boxBg: '#FFF1E8',
    numColor: '#EA580C',
    tilt: '-2.2deg',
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
    tilt: '2.1deg',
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
    tilt: '-1.6deg',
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
    tilt: '1.8deg',
    align: 'self-end',
  },
] as const;

export const Why21ScienceModal: React.FC<Why21ScienceModalProps> = ({
  open,
  onClose,
}) => {
  const [slide, setSlide] = useState(0);
  const touchStartX = useRef<number | null>(null);

  useModalEffects(open, onClose);
  const { sheetStyle, backdropStyle, handleTouchProps, bodyScrollTouchHandlers } =
    useSheetDragClose({ onClose });

  useEffect(() => {
    if (open) setSlide(0);
  }, [open]);

  if (!open) return null;

  const goNext = () => {
    hapticTap();
    if (slide < TOTAL_SLIDES - 1) setSlide((s) => s + 1);
    else {
      hapticSuccess();
      onClose();
    }
  };

  const goPrev = () => {
    hapticTap();
    if (slide > 0) setSlide((s) => s - 1);
  };

  const onSwipeStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const onSwipeEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
    touchStartX.current = null;
    if (dx < -48 && slide < TOTAL_SLIDES - 1) goNext();
    else if (dx > 48 && slide > 0) goPrev();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px]"
      style={backdropStyle}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Why 21 Days Science Guide"
    >
      <div
        className="w-full max-w-[460px] max-h-[92vh] bg-[#F7F6F2] rounded-t-[30px] shadow-2xl flex flex-col overflow-hidden animate-sheet-up"
        style={{
          ...sheetStyle,
          paddingBottom: 'calc(var(--sab) + 18px)',
        }}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={onSwipeStart}
        onTouchEnd={onSwipeEnd}
        data-lenis-prevent
      >
        {/* Drag handle */}
        <div className="pt-3 pb-1 flex justify-center touch-none" {...handleTouchProps}>
          <span className="w-10 h-1.5 rounded-full bg-neutral-300" />
        </div>

        {/* Top bar */}
        <div className="px-5 pb-2 flex items-center justify-between gap-2 touch-none" {...handleTouchProps}>
          <div className="flex items-center gap-1.5">
            {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Go to slide ${idx + 1}`}
                onClick={() => {
                  hapticTap();
                  setSlide(idx);
                }}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === slide ? 'w-7 bg-[#171717]' : 'w-2 bg-neutral-300'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="w-9 h-9 rounded-full bg-white border border-neutral-200/80 flex items-center justify-center text-neutral-700 active:scale-95 transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Slide viewport */}
        <div
          className="flex-1 overflow-y-auto px-5 py-2"
          {...bodyScrollTouchHandlers}
        >
          {/* SLIDE 1 — Cover (Pic 1 style) */}
          {slide === 0 && (
            <div className="min-h-[450px] flex flex-col items-center justify-center text-center py-4 px-2 animate-fade-pop">
              <GuideBookIllustration />
              <span className="mt-6 text-[11px] font-extrabold uppercase tracking-[0.14em] text-neutral-500">
                Science Guide • 4 Slides
              </span>
              <h2 className="font-serif text-[34px] text-[#171717] tracking-[-0.025em] leading-[1.08] mt-1.5">
                Why 21 Days?
              </h2>
              <p className="text-[13.5px] text-neutral-600 max-w-[290px] leading-relaxed mt-2.5">
                What people quit most, how your body and brain really heal, and the honest science behind resetting a habit.
              </p>

              <div className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E9D5FF]/80 border border-purple-200 text-[#4C1D95] text-[12px] font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                21d Drain → 21d Fill → 66d+ Habit
              </div>

              <p className="mt-6 text-[11px] font-medium text-neutral-500">
                Swipe left or tap Next to explore
              </p>
            </div>
          )}

          {/* SLIDE 2 — Top Habits People Quit (Pic 3 floating 3D-feel tiles + oval hole) */}
          {slide === 1 && (
            <div className="min-h-[450px] flex flex-col justify-between py-2 animate-fade-pop">
              <div>
                <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-amber-700">
                  01 • Most Quitted Habits
                </p>
                <h2 className="font-serif text-[29px] text-[#171717] leading-[1.08] mt-1">
                  Drop what{' '}
                  <span className="text-[#D97706] italic">drains</span> you.
                </h2>
                <p className="text-[12.5px] text-neutral-600 mt-1.5 leading-snug">
                  About <strong className="text-[#171717]">43%</strong> of daily actions run on autopilot (Duke Univ.). These top habits trap most people:
                </p>
              </div>

              {/* Floating colorful tilted tiles dropping into portal oval (Pic 3 inspired) */}
              <div className="relative h-[265px] my-2 flex items-center justify-center">
                {/* Black oval drop hole at bottom */}
                <div
                  aria-hidden="true"
                  className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[235px] h-[34px] rounded-[50%] bg-[#171717]"
                />

                {/* Yellow tile — Late Sleep */}
                <div
                  className="absolute top-2 left-4 w-[112px] rounded-[20px] bg-[#FDE047] border-[2px] border-[#171717] p-2.5 shadow-[4px_5px_0_#171717] animate-cloud-float-slow"
                  style={{ transform: 'rotate(-8deg)' }}
                >
                  <div className="w-8 h-8 rounded-full bg-white/80 flex items-center justify-center mx-auto">
                    <Clock className="w-4 h-4 text-[#171717]" />
                  </div>
                  <div className="mt-2 bg-white rounded-lg py-1 px-1.5 text-center border border-[#171717]/15">
                    <p className="text-[11px] font-extrabold text-[#171717] leading-tight">Late Sleep</p>
                    <p className="text-[9.5px] font-bold text-amber-800">~32% quit goal</p>
                  </div>
                </div>

                {/* Purple tile — Procrastination */}
                <div
                  className="absolute top-6 right-4 w-[114px] rounded-[20px] bg-[#C084FC] border-[2px] border-[#171717] p-2.5 shadow-[4px_5px_0_#171717] animate-cloud-float"
                  style={{ transform: 'rotate(7deg)' }}
                >
                  <div className="w-8 h-8 rounded-full bg-white/85 flex items-center justify-center mx-auto">
                    <Flame className="w-4 h-4 text-[#171717]" />
                  </div>
                  <div className="mt-2 bg-white rounded-lg py-1 px-1.5 text-center border border-[#171717]/15">
                    <p className="text-[10.5px] font-extrabold text-[#171717] leading-tight">Procrastination</p>
                    <p className="text-[9.5px] font-bold text-purple-800">~24% quit goal</p>
                  </div>
                </div>

                {/* Coral tile — Late Snacking / Sugar */}
                <div
                  className="absolute bottom-14 left-8 w-[112px] rounded-[20px] bg-[#FB7185] border-[2px] border-[#171717] p-2.5 shadow-[4px_5px_0_#171717] animate-cloud-float"
                  style={{ transform: 'rotate(5deg)', animationDelay: '0.6s' }}
                >
                  <div className="w-8 h-8 rounded-full bg-white/85 flex items-center justify-center mx-auto">
                    <Cookie className="w-4 h-4 text-[#171717]" />
                  </div>
                  <div className="mt-2 bg-white rounded-lg py-1 px-1.5 text-center border border-[#171717]/15">
                    <p className="text-[11px] font-extrabold text-[#171717] leading-tight">Late Snacks</p>
                    <p className="text-[9.5px] font-bold text-rose-800">~24% quit goal</p>
                  </div>
                </div>

                {/* Mint tile — Doomscrolling */}
                <div
                  className="absolute bottom-10 right-7 w-[114px] rounded-[20px] bg-[#4ADE80] border-[2px] border-[#171717] p-2.5 shadow-[4px_5px_0_#171717] animate-cloud-float-slow"
                  style={{ transform: 'rotate(-7deg)', animationDelay: '0.9s' }}
                >
                  <div className="w-8 h-8 rounded-full bg-white/85 flex items-center justify-center mx-auto">
                    <EyeOff className="w-4 h-4 text-[#171717]" />
                  </div>
                  <div className="mt-2 bg-white rounded-lg py-1 px-1.5 text-center border border-[#171717]/15">
                    <p className="text-[11px] font-extrabold text-[#171717] leading-tight">Doomscrolling</p>
                    <p className="text-[9.5px] font-bold text-emerald-900">Top screen trap</p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-neutral-200/80 px-3.5 py-2.5 text-[11.5px] text-neutral-700 leading-snug">
                <strong className="text-[#171717]">Why quick breaks fail:</strong> 37% of people quit within month 1 (Talker Research) because willpower fades fast. Seeing the habit drain out makes progress real.
              </div>
            </div>
          )}

          {/* SLIDE 3 — Body & Mind Healing Timeline (Pic 4 pinned sticky notes + dashed connector) */}
          {slide === 2 && (
            <div className="min-h-[450px] py-2 animate-fade-pop">
              <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-sky-700">
                02 • Body & Mind Timeline
              </p>
              <h2 className="font-serif text-[27px] text-[#171717] leading-[1.1] mt-1">
                How you heal in 21+21 days
              </h2>

              <div
                className="relative mt-3.5 rounded-[24px] border border-neutral-200/80 px-3 py-4 flex flex-col gap-3 overflow-hidden"
                style={{
                  backgroundColor: '#FFFFFF',
                  backgroundImage:
                    'repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, rgba(148,163,184,0.14) 28px)',
                }}
              >
                {/* Subtle winding dashed connector line behind cards */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 320 420"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 w-full h-full"
                >
                  <path
                    d="M 120 48 C 210 75, 220 120, 200 155 C 175 198, 95 210, 120 260 C 145 310, 235 320, 205 375"
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth="2"
                    strokeDasharray="6 6"
                    strokeOpacity="0.6"
                  />
                </svg>

                {PIN_NOTES.map((note) => (
                  <div
                    key={note.num}
                    className={`relative w-[84%] rounded-[18px] bg-white border border-neutral-200/90 p-2 shadow-[0_10px_22px_-12px_rgba(15,23,42,0.22)] ${note.align}`}
                    style={{ transform: `rotate(${note.tilt})` }}
                  >
                    {/* Colored push-pin */}
                    <span
                      aria-hidden="true"
                      className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full shadow-md border-2 border-white"
                      style={{ backgroundColor: note.pinColor }}
                    />
                    <div
                      className="rounded-[12px] px-3 pt-2.5 pb-2"
                      style={{ backgroundColor: note.boxBg }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-serif text-[14px] font-semibold leading-none"
                          style={{ color: note.numColor }}
                        >
                          {note.num}
                        </span>
                        <span className="text-[10px] font-extrabold uppercase tracking-wide text-neutral-600">
                          {note.days}
                        </span>
                      </div>
                      <p className="text-[13px] font-extrabold text-[#171717] mt-1 leading-tight">
                        {note.title}
                      </p>
                      <p className="text-[11px] text-neutral-700 mt-0.5 leading-snug">
                        {note.body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE 4 — Myth vs Science + Outlined floating cubes into hole (Pic 2 style) */}
          {slide === 3 && (
            <div className="min-h-[450px] flex flex-col justify-between py-2 text-center animate-fade-pop">
              <div>
                <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-purple-700">
                  03 • Myth vs Science
                </p>
                <h2 className="font-serif text-[31px] text-[#171717] leading-[1.06] mt-1">
                  21 days starts it.
                  <br />
                  <span className="italic text-[#2563EB]">66 days</span> wires it.
                </h2>
              </div>

              {/* Honest comparison cards */}
              <div className="space-y-2 text-left mt-3">
                <div className="rounded-2xl bg-white border-[1.5px] border-neutral-200 px-3.5 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12px] font-extrabold text-[#171717]">
                      Where “21 days” came from
                    </p>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold">
                      1960
                    </span>
                  </div>
                  <p className="text-[11.5px] text-neutral-600 mt-1 leading-snug">
                    Dr. Maxwell Maltz wrote patients needed a <strong className="text-[#171717]">minimum of ~21 days</strong> to adjust to a new self-image — not instant habit perfection.
                  </p>
                </div>

                <div className="rounded-2xl bg-white border-[1.5px] border-sky-200 px-3.5 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12px] font-extrabold text-[#171717]">
                      UCL Real-World Study
                    </p>
                    <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 text-[10px] font-extrabold">
                      Avg 66d
                    </span>
                  </div>
                  <p className="text-[11.5px] text-neutral-600 mt-1 leading-snug">
                    Dr. Phillippa Lally (2009) found true autopilot takes <strong className="text-[#171717]">18–254 days</strong> (avg 66). Good news: <strong className="text-emerald-700">1 slip does NOT ruin progress.</strong>
                  </p>
                </div>
              </div>

              {/* Floating outlined pastel blocks dropping into hole (Pic 2 inspired) */}
              <div className="relative h-[132px] mt-2 flex items-end justify-center overflow-hidden">
                <div
                  aria-hidden="true"
                  className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[230px] h-[28px] rounded-[50%] bg-[#171717]"
                />
                <span
                  className="absolute top-3 left-7 w-9 h-9 rounded-xl bg-[#C084FC] border-2 border-[#171717] shadow-[3px_3px_0_#171717] animate-cloud-float"
                  style={{ transform: 'rotate(-16deg)' }}
                />
                <span
                  className="absolute top-1 right-10 w-8 h-8 rounded-xl bg-[#FDE047] border-2 border-[#171717] shadow-[3px_3px_0_#171717] animate-cloud-float-slow"
                  style={{ transform: 'rotate(18deg)' }}
                />
                <span
                  className="absolute top-10 left-24 w-8 h-8 rounded-xl bg-white border-2 border-[#171717] shadow-[3px_3px_0_#171717] animate-cloud-float-slow"
                  style={{ transform: 'rotate(12deg)', animationDelay: '0.5s' }}
                />
                <span
                  className="absolute top-8 right-24 w-9 h-9 rounded-xl bg-[#FB7185] border-2 border-[#171717] shadow-[3px_3px_0_#171717] animate-cloud-float"
                  style={{ transform: 'rotate(-10deg)', animationDelay: '0.8s' }}
                />
                <span
                  className="absolute bottom-9 right-8 w-8 h-8 rounded-xl bg-[#4ADE80] border-2 border-[#171717] shadow-[3px_3px_0_#171717] animate-cloud-float-slow"
                  style={{ transform: 'rotate(15deg)', animationDelay: '0.3s' }}
                />
                <span
                  className="absolute bottom-3 left-1/2 -translate-x-1/2 w-10 h-10 rounded-xl bg-[#38BDF8] border-2 border-[#171717] shadow-[3px_3px_0_#171717]"
                  style={{ transform: 'translateX(-50%) rotate(11deg)' }}
                />
              </div>

              <p className="text-[11px] font-semibold text-neutral-600 mt-1">
                So treat <strong className="text-[#171717]">Day 21</strong> as your clean checkpoint, <strong className="text-sky-700">Day 42</strong> as refill, and keep climbing past <strong className="text-[#171717]">66d+</strong>!
              </p>
            </div>
          )}
        </div>

        {/* Bottom slide controls */}
        <div className="px-5 pt-3 flex items-center gap-2.5">
          {slide > 0 && (
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous slide"
              className="w-12 h-12 rounded-full bg-white border border-neutral-200/90 flex items-center justify-center text-[#171717] active:scale-95 transition shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={goNext}
            className="flex-1 h-12 rounded-full bg-[#171717] text-white text-[13.5px] font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition shadow-md"
          >
            {slide === TOTAL_SLIDES - 1 ? 'Got it, back to Load Out' : 'Next'}
            {slide < TOTAL_SLIDES - 1 && <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
};
