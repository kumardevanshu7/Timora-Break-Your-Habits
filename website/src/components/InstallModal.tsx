import React, { useEffect } from 'react';
import { ArrowDownToLine, CheckCircle2, X } from 'lucide-react';
import { GITHUB_APK_URL } from '../data/timoraData';

interface InstallModalProps {
  open: boolean;
  versionName: string;
  onClose: () => void;
}

export const InstallModal: React.FC<InstallModalProps> = ({
  open,
  versionName,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Timora APK Install Guide"
      onClick={onClose}
    >
      <div
        className="anim-crew-enter w-full max-w-[460px] rounded-[30px] bg-white p-6 sm:p-7 shadow-studio border border-neutral-200/80"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/mascot/flame-focused.png"
              alt="Focused Flame"
              className="w-12 h-12 object-contain"
            />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                Setup Guide
              </p>
              <h3 className="text-[20px] font-extrabold text-[#111113] tracking-[-0.025em]">
                Install Timora v{versionName}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install guide"
            className="w-10 h-10 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-600 transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 space-y-3 text-[13.5px] text-neutral-600">
          {[
            'Tap Download APK below to save Timora.apk (~28.3 MB) directly onto your Android phone.',
            'Open the downloaded file from your notification shade or Downloads folder.',
            'If Android prompts “For your security”, tap Settings → enable Allow from this source.',
            'Tap Install, open Timora, and start your first 24h quit timer — zero sign-in required!',
          ].map((line, i) => (
            <div key={i} className="flex items-start gap-2.5 rounded-2xl bg-[#FAFAFB] border border-neutral-200/70 p-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <p className="leading-snug">{line}</p>
            </div>
          ))}
        </div>

        <p className="mt-4 text-[12px] text-neutral-500 text-center">
          100% free forever · Zero ads until after March 2027 · Future updates arrive inside the app.
        </p>

        <a
          href={GITHUB_APK_URL}
          download="Timora.apk"
          className="mt-5 w-full h-12 rounded-full bg-[#111113] text-white text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 shadow-pill hover:bg-[#232328] active:scale-[0.98] transition"
        >
          <ArrowDownToLine className="w-4 h-4" />
          Download Timora.apk
        </a>
      </div>
    </div>
  );
};
