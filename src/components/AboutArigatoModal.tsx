import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import {
  COMPANY_NAME,
  CONTACT_URL,
  COPYRIGHT_LINE,
  DISCLAIMER_URL,
  FOUNDER_NAME,
  PRIVACY_POLICY_URL,
  SUPPORT_EMAIL,
  TERMS_URL,
} from '../config/legal';
import { useModalEffects } from '../hooks/useModalEffects';
import { assetUrl } from '../utils/assetUrl';
import { openExternalUrl } from '../utils/externalLinks';
import { hapticTap } from '../utils/haptics';

interface AboutArigatoModalProps {
  open: boolean;
  onClose: () => void;
}

export const AboutArigatoModal: React.FC<AboutArigatoModalProps> = ({
  open,
  onClose,
}) => {
  const [logoFailed, setLogoFailed] = useState(false);
  useModalEffects(open, onClose);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] bg-neutral-950/45 backdrop-blur-sm flex items-center justify-center p-5"
      role="dialog"
      aria-modal="true"
      aria-label="About Arigato Labs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[344px] rounded-[24px] bg-white border border-neutral-200/80 p-5 shadow-2xl animate-fade-pop text-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top logo badge container */}
        <div className="inline-flex items-center justify-center rounded-[16px] bg-[#F6F6F9] px-4 py-2.5">
          {!logoFailed ? (
            <img
              src={assetUrl('branding/arigato-labs-logo.png')}
              alt={COMPANY_NAME}
              className="h-9 w-auto object-contain"
              onError={() => setLogoFailed(true)}
            />
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[15px] font-black tracking-wide text-[#171717]">
              <Sparkles className="w-4 h-4 text-rose-500" />
              ARIGATO LABS
            </span>
          )}
        </div>

        {/* Description */}
        <p className="mt-4 text-[13px] leading-[1.48] text-neutral-700">
          <strong className="text-[#171717]">Timora</strong> is crafted by{' '}
          <strong className="text-[#171717]">{COMPANY_NAME}</strong> — focused on calm,
          fast, private habit-breaking tools that make daily focus feel joyful.
        </p>

        {/* Metadata box */}
        <div className="mt-4 rounded-[14px] bg-[#F8F8FA] border border-neutral-200/80 p-3 text-left space-y-1">
          <p className="text-[12.5px] font-bold text-[#171717]">
            Built by {FOUNDER_NAME}
          </p>
          <p className="text-[11.5px] text-neutral-600 break-all">
            Support:{' '}
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              onClick={(e) => {
                e.preventDefault();
                hapticTap();
                void openExternalUrl(`mailto:${SUPPORT_EMAIL}`);
              }}
              className="font-semibold text-[#171717] hover:underline"
            >
              {SUPPORT_EMAIL}
            </a>
          </p>
          <p className="text-[11px] text-neutral-500">{COPYRIGHT_LINE}</p>
        </div>

        {/* Legal quick links */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11px] font-semibold text-neutral-500">
          <a
            href={PRIVACY_POLICY_URL}
            onClick={(e) => {
              e.preventDefault();
              hapticTap();
              void openExternalUrl(PRIVACY_POLICY_URL);
            }}
            className="hover:text-[#171717]"
          >
            Privacy
          </a>
          <span>·</span>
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
          <span>·</span>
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
          <span>·</span>
          <a
            href={CONTACT_URL}
            onClick={(e) => {
              e.preventDefault();
              hapticTap();
              void openExternalUrl(CONTACT_URL);
            }}
            className="hover:text-[#171717]"
          >
            Contact
          </a>
        </div>

        {/* Action */}
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onClose();
            }}
            className="h-10 px-5 rounded-full bg-[#171717] text-white text-[13px] font-bold active:scale-95 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
