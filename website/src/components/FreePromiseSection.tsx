import React, { useEffect, useState } from 'react';
import { ArrowDownToLine, Check, Heart, ShieldCheck, Sparkles } from 'lucide-react';
import { ADS_FREE_UNTIL_ISO, GITHUB_APK_URL } from '../data/timoraData';

export const FreePromiseSection: React.FC = () => {
  const [remainingDays, setRemainingDays] = useState<number>(() => {
    const diff = new Date(ADS_FREE_UNTIL_ISO).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (24 * 3600 * 1000)));
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      const diff = new Date(ADS_FREE_UNTIL_ISO).getTime() - Date.now();
      setRemainingDays(Math.max(0, Math.ceil(diff / (24 * 3600 * 1000))));
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section id="promise" className="mx-auto max-w-[1040px] px-5 md:px-8 py-20 md:py-24">
      <div className="rounded-[36px] border border-neutral-200/85 bg-[#FAFAFB] p-6 sm:p-10 md:p-12 relative overflow-hidden">
        {/* Soft editorial accent wash */}
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-emerald-100/70 blur-[90px]" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-sky-100/60 blur-[90px]" />

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 items-center">
          {/* Left Copy */}
          <div className="md:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200/80 px-3.5 py-1 text-[12px] font-bold text-emerald-800 mb-5">
              <Heart className="w-3.5 h-3.5 fill-emerald-500 text-emerald-600" />
              <span>Honest Promise</span>
            </div>

            <h2 className="text-[32px] sm:text-[42px] font-extrabold tracking-[-0.038em] leading-[1.08] text-[#111113]">
              Lifetime free.
              <br />
              No charge. Ever.
            </h2>

            <p className="mt-4 text-[15.5px] leading-[1.68] text-neutral-600 max-w-[500px]">
              Timora was built to help you actually break bad habits — not lock your discipline behind a monthly subscription. Every timer, evolution form, cloud sync, and milestone from Day 1 to 365 is <span className="font-bold text-[#111113]">100% free for life</span>.
            </p>

            {/* Clear transparent ads note as requested */}
            <div className="mt-5 rounded-2xl bg-white border border-neutral-200/80 p-4 shadow-chip">
              <p className="text-[13.5px] leading-[1.6] text-neutral-700 font-medium">
                <span className="font-extrabold text-[#111113]">About ads:</span> Right now, Timora has <span className="font-bold text-emerald-700">ZERO ads</span>. Light ads will only be added <span className="font-bold text-[#111113]">after March 2027</span> — and if a paid option ever comes, it will <span className="font-bold text-[#111113]">only be to remove ads</span>. Nothing else will ever be charged.
              </p>
            </div>

            <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[13.5px] font-semibold text-neutral-700">
              {[
                'Lifetime free core app',
                'No subscriptions or paywalls',
                'Zero ads until April 2027',
                'No sign-in needed to download',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#111113] text-white flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href={GITHUB_APK_URL}
                download="Timora.apk"
                className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-[#111113] text-white text-[14px] font-semibold shadow-pill hover:bg-[#242429] active:scale-95 transition"
              >
                <ArrowDownToLine className="w-4 h-4" />
                Start free right now
              </a>
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-neutral-500">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Optional ad-free upgrade only after Mar 2027
              </span>
            </div>
          </div>

          {/* Right Animated Ad-Free Countdown + Mascot */}
          <div className="md:col-span-5 flex flex-col items-center">
            <div className="w-full max-w-[300px] rounded-[28px] bg-white border border-neutral-200/85 p-6 text-center shadow-studio">
              <div className="relative h-36 flex items-center justify-center mb-2">
                <div className="anim-aura absolute inset-6 rounded-full bg-emerald-200/40 blur-2xl pointer-events-none" />
                <img
                  src="/mascot/flame-comfort.png"
                  alt="Comfort Flame mascot"
                  className="relative z-10 h-32 w-auto object-contain anim-idle-1 drop-shadow-[0_12px_18px_rgba(17,17,19,0.12)]"
                />
              </div>

              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-full">
                <Sparkles className="w-3 h-3" />
                Ad-free window
              </div>

              <p className="mt-3 text-[52px] font-extrabold leading-none tracking-[-0.04em] text-[#111113] tabular-nums">
                {remainingDays}
              </p>
              <p className="text-[13px] font-semibold text-neutral-500 mt-1">
                days left completely ad-free
              </p>
              <p className="text-[11.5px] text-neutral-400 mt-2">
                Through March 31, 2027 · Enjoy free &amp; break your habits
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
