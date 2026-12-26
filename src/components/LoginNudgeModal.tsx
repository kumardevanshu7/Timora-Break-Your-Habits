import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { useModalEffects } from '../hooks/useModalEffects';
import { mapAuthError, signInWithGoogleTimora, type FirebaseUser } from '../services/firebase';
import { CloudBallMascot } from './CloudBallMascot';
import { hapticTap } from '../utils/haptics';

interface LoginNudgeModalProps {
  open: boolean;
  onSuccess: (user: FirebaseUser) => void;
  onDismiss: () => void;
}

/**
 * Friendly reminder popup shown up to 2x per day (5–6h apart) while signed out,
 * encouraging users to back up their real habits safely with Google.
 */
export const LoginNudgeModal: React.FC<LoginNudgeModalProps> = ({
  open,
  onSuccess,
  onDismiss,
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

  useEffect(() => {
    if (!open) setError(null);
  }, [open]);

  useModalEffects(open, onDismiss, !busy);

  if (!open) return null;

  const handleGoogle = async () => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const user = await signInWithGoogleTimora();
      if (mountedRef.current) onSuccess(user);
    } catch (err: unknown) {
      if (mountedRef.current) setError(mapAuthError(err));
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to save your data"
      className="fixed inset-0 z-[72] bg-neutral-950/40 backdrop-blur-[2px] flex items-center justify-center p-5"
      onClick={() => {
        if (!busy) onDismiss();
      }}
    >
      <div
        className="relative w-full max-w-[340px] rounded-[30px] bg-white border border-neutral-200/80 p-6 text-center shadow-2xl animate-fade-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {!busy && (
          <button
            type="button"
            aria-label="Dismiss reminder"
            onClick={onDismiss}
            className="absolute top-2.5 right-2.5 w-11 h-11 rounded-full flex items-center justify-center active:scale-95 transition"
          >
            <span className="w-8 h-8 rounded-full bg-neutral-100 text-neutral-600 flex items-center justify-center">
              <X className="w-4 h-4" />
            </span>
          </button>
        )}

        <div className="flex justify-center">
          <CloudBallMascot variant="reminder" size={96} />
        </div>

        <div className="mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-[10.5px] font-extrabold uppercase tracking-wider">
          <ShieldCheck className="w-3.5 h-3.5" />
          Protect your streaks
        </div>

        <h3 className="font-serif text-[25px] leading-tight text-[#171717] mt-2">
          Save your progress
        </h3>
        <p className="text-[13px] text-neutral-600 mt-1.5 leading-relaxed">
          Please sign in with Google so your habits, levels, and clean streaks stay safely backed up to your private account.
        </p>

        {error && (
          <p className="mt-3 text-[12px] font-semibold text-rose-600">{error}</p>
        )}

        <div className="mt-5 space-y-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              hapticTap();
              void handleGoogle();
            }}
            className="w-full h-12 rounded-full bg-[#171717] text-white text-[14px] font-bold flex items-center justify-center gap-2.5 shadow-md active:scale-[0.98] transition disabled:opacity-60"
          >
            <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            {busy ? 'Signing in…' : 'Sign in with Google'}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              hapticTap();
              onDismiss();
            }}
            className="w-full h-10 rounded-full text-[12.5px] font-semibold text-neutral-600 hover:text-[#171717] transition"
          >
            Remind me later
          </button>
        </div>
      </div>
    </div>
  );
};
