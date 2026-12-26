import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { PRIVACY_POLICY_URL, TERMS_URL } from '../config/legal';
import {
  mapAuthError,
  signInWithGoogleTimora,
  type FirebaseUser,
} from '../services/firebase';
import { useModalEffects } from '../hooks/useModalEffects';
import { openExternalUrl } from '../utils/externalLinks';
import { CloudBallMascot } from './CloudBallMascot';
import { hapticTap } from '../utils/haptics';

interface AuthScreenProps {
  /** If true, renders as dismissible modal (e.g. triggered from Settings). */
  isModal?: boolean;
  onSuccess: (user: FirebaseUser) => void;
  onContinueGuest: () => void;
  onClose?: () => void;
}

/**
 * Clean Google-only Sign-In screen (Email sign-in removed per owner request).
 * Prevents accidental dismissal during in-flight Google auth and opens legal links safely.
 */
export const AuthScreen: React.FC<AuthScreenProps> = ({
  isModal = false,
  onSuccess,
  onContinueGuest,
  onClose,
}) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleDismiss = useCallback(() => {
    if (busy) return;
    if (isModal && onClose) onClose();
    else onContinueGuest();
  }, [busy, isModal, onClose, onContinueGuest]);

  useModalEffects(true, handleDismiss, true);

  const handleGoogle = async () => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const user = await signInWithGoogleTimora();
      if (mountedRef.current) onSuccess(user);
    } catch (e: unknown) {
      if (mountedRef.current) setError(mapAuthError(e));
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  const handleLink = (e: React.MouseEvent, url: string) => {
    e.preventDefault();
    hapticTap();
    void openExternalUrl(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to Timora"
      className={`fixed inset-0 z-[65] flex flex-col justify-center items-center p-5 overflow-y-auto ${
        isModal ? 'bg-neutral-950/45 backdrop-blur-sm' : 'bg-[#F7F6F2]'
      }`}
      style={{
        paddingTop: 'calc(max(var(--sat), 16px) + 18px)',
        paddingBottom: 'calc(var(--sab) + 18px)',
      }}
      onClick={() => {
        if (!busy && isModal && onClose) onClose();
      }}
    >
      <div
        className="relative w-full max-w-[360px] rounded-[32px] bg-white border border-neutral-200/80 shadow-2xl p-6 animate-fade-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {(isModal && onClose) && (
          <button
            type="button"
            disabled={busy}
            aria-label="Close sign in"
            onClick={() => {
              if (!busy) onClose();
            }}
            className="absolute top-2.5 right-2.5 w-11 h-11 rounded-full flex items-center justify-center active:scale-95 transition disabled:opacity-40"
          >
            <span className="w-8 h-8 rounded-full bg-neutral-100 text-neutral-600 flex items-center justify-center">
              <X className="w-4 h-4" />
            </span>
          </button>
        )}

        <div className="flex flex-col items-center text-center">
          <CloudBallMascot variant="happy" size={96} />
          <h2 className="font-serif text-[28px] leading-tight text-[#171717] mt-1">
            Sign in with Google
          </h2>
          <p className="text-[13px] text-neutral-600 mt-1.5 leading-relaxed">
            Back up your habits safely in the cloud with strict private account separation.
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-2xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-[12px] font-medium text-rose-700">
            {error}
          </div>
        )}

        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              hapticTap();
              void handleGoogle();
            }}
            className="w-full h-[52px] rounded-full bg-[#171717] text-white text-[14.5px] font-bold flex items-center justify-center gap-2.5 shadow-md active:scale-[0.98] transition disabled:opacity-60"
          >
            <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            {busy ? 'Signing in…' : 'Continue with Google'}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              hapticTap();
              onContinueGuest();
            }}
            className="w-full h-11 rounded-full bg-neutral-100 text-[13px] font-semibold text-neutral-700 hover:text-[#171717] transition disabled:opacity-50"
          >
            Not now
          </button>
        </div>

        <p className="mt-4 text-center text-[11px] text-neutral-500 leading-relaxed">
          By continuing, you agree to our{' '}
          <a
            href={TERMS_URL}
            onClick={(e) => handleLink(e, TERMS_URL)}
            className="underline font-semibold text-neutral-700 hover:text-sky-700"
          >
            Terms of Service
          </a>{' '}
          and{' '}
          <a
            href={PRIVACY_POLICY_URL}
            onClick={(e) => handleLink(e, PRIVACY_POLICY_URL)}
            className="underline font-semibold text-neutral-700 hover:text-sky-700"
          >
            Privacy Policy
          </a>
          .
        </p>
      </div>
    </div>
  );
};
