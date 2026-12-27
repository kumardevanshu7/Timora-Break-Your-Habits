import React from 'react';
import { ExternalLink, Shield, Trash2, X } from 'lucide-react';
import {
  ACCOUNT_DELETION_URL,
  COMPANY_NAME,
  COPYRIGHT_LINE,
  DISCLAIMER_URL,
  IS_PLAY_BUILD,
  PRIVACY_POLICY_URL,
  SUPPORT_EMAIL,
  TERMS_URL,
} from '../config/legal';
import { useModalEffects } from '../hooks/useModalEffects';
import { useSheetDragClose } from '../hooks/useSheetDragClose';
import { openExternalUrl } from '../utils/externalLinks';
import { hapticTap } from '../utils/haptics';

interface PrivacyPolicyModalProps {
  open: boolean;
  onClose: () => void;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({
  open,
  onClose,
}) => {
  useModalEffects(open, onClose);
  const drag = useSheetDragClose({ onClose });
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] bg-neutral-950/40 backdrop-blur-sm flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Privacy Policy"
      style={drag.backdropStyle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] max-h-[86vh] rounded-t-[32px] bg-[#FAF9F6] border-t border-neutral-200/80 shadow-2xl flex flex-col overflow-hidden animate-sheet-up"
        style={{ ...drag.sheetStyle, paddingBottom: 'calc(var(--sab) + 18px)' }}
        onTransitionEnd={drag.onSheetTransitionEnd}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="shrink-0 touch-none cursor-grab active:cursor-grabbing"
          {...drag.handleTouchProps}
        >
          <div className="pt-3 pb-1 flex justify-center">
            <div className="w-11 h-1.5 rounded-full bg-neutral-300" />
          </div>

          <div className="px-5 pt-2 pb-3 flex items-center justify-between border-b border-neutral-200/60">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-2xl bg-neutral-100 text-neutral-700 flex items-center justify-center shrink-0">
                <Shield className="w-[18px] h-[18px]" />
              </span>
              <div>
                <h3 className="font-serif text-[23px] leading-tight text-[#171717]">
                  Privacy Policy
                </h3>
                <p className="text-[11.5px] font-medium text-neutral-500">
                  {COMPANY_NAME} • Updated 2026
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close privacy policy"
              className="w-11 h-11 -mr-1.5 rounded-full flex items-center justify-center active:scale-95 transition"
            >
              <span className="w-8 h-8 rounded-full bg-white border border-neutral-200 flex items-center justify-center">
                <X className="w-4 h-4 text-neutral-600" />
              </span>
            </button>
          </div>
        </div>

        <div
          className="flex-1 overflow-y-auto no-scrollbar px-5 py-4 space-y-3 overscroll-contain text-[12.5px] leading-relaxed text-neutral-700"
          data-lenis-prevent
          {...drag.bodyScrollTouchHandlers}
        >
          <section className="rounded-2xl bg-white border border-neutral-200/75 p-3.5 space-y-1">
            <h4 className="font-bold text-[#171717]">1. What Timora Stores</h4>
            <p>
              Habits, timer start times, fall logs, reminder preferences, and profile details (name, gender, optional age 13+) are stored locally on your device. If you sign in with Google, they sync securely to your private Firebase Firestore account.
            </p>
          </section>

          <section className="rounded-2xl bg-white border border-neutral-200/75 p-3.5 space-y-1">
            <h4 className="font-bold text-[#171717]">2. We Never Sell Your Data</h4>
            <p>
              Timora is free to use. Your habit data is never sold, rented, or shared with advertisers or data brokers.
            </p>
          </section>

          <section className="rounded-2xl bg-white border border-neutral-200/75 p-3.5 space-y-1">
            <h4 className="font-bold text-[#171717]">3. Third-Party Services</h4>
            <p>
              Cloud sync and authentication use Google Firebase. Legal and support pages are hosted on Vercel.{' '}
              {IS_PLAY_BUILD
                ? 'App updates are delivered through Google Play.'
                : 'Release APK downloads are served directly from GitHub Raw.'}
            </p>
          </section>

          <section className="rounded-2xl bg-white border border-neutral-200/75 p-3.5 space-y-1">
            <h4 className="font-bold text-[#171717]">4. Delete Your Account &amp; Data</h4>
            <p>
              You can delete all habits locally in Settings or permanently erase your Firebase account and cloud backup inside <strong>Account → Delete Account &amp; Cloud Data</strong> anytime.
            </p>
          </section>

          <section className="rounded-2xl bg-white border border-neutral-200/75 p-3.5 space-y-1">
            <h4 className="font-bold text-[#171717]">5. Children & Contact</h4>
            <p>
              Timora is not directed at children under 13. Questions or privacy requests:{' '}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                onClick={(e) => {
                  e.preventDefault();
                  hapticTap();
                  void openExternalUrl(`mailto:${SUPPORT_EMAIL}`);
                }}
                className="font-bold text-[#171717] underline"
              >
                {SUPPORT_EMAIL}
              </a>
            </p>
          </section>

          {/* Direct external links to hosted Vercel legal pages */}
          <div className="pt-1 flex flex-wrap gap-2">
            <a
              href={PRIVACY_POLICY_URL}
              onClick={(e) => {
                e.preventDefault();
                hapticTap();
                void openExternalUrl(PRIVACY_POLICY_URL);
              }}
              className="flex-1 min-w-[140px] h-10 rounded-full bg-[#171717] text-white text-[12px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              <span>Full Policy on Web</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href={ACCOUNT_DELETION_URL}
              onClick={(e) => {
                e.preventDefault();
                hapticTap();
                void openExternalUrl(ACCOUNT_DELETION_URL);
              }}
              className="h-10 px-4 rounded-full bg-white border border-neutral-200 text-neutral-700 text-[12px] font-bold inline-flex items-center gap-1.5 active:scale-95 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Deletion Guide
            </a>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-2 text-[11px] text-neutral-500 font-semibold">
            <a
              href={TERMS_URL}
              onClick={(e) => {
                e.preventDefault();
                hapticTap();
                void openExternalUrl(TERMS_URL);
              }}
              className="hover:text-[#171717]"
            >
              Terms
            </a>
            <span>•</span>
            <a
              href={DISCLAIMER_URL}
              onClick={(e) => {
                e.preventDefault();
                hapticTap();
                void openExternalUrl(DISCLAIMER_URL);
              }}
              className="hover:text-[#171717]"
            >
              Disclaimer
            </a>
            <span>•</span>
            <button
              type="button"
              onClick={() => {
                hapticTap();
                onClose();
              }}
              className="hover:text-[#171717]"
            >
              Close
            </button>
          </div>
          <p className="text-center text-[10.5px] text-neutral-400">{COPYRIGHT_LINE}</p>
        </div>
      </div>
    </div>
  );
};
