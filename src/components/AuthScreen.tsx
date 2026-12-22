import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Mail, X } from 'lucide-react';
import { PRIVACY_POLICY_URL } from '../config/legal';
import {
  mapAuthError,
  sendResetEmailTimora,
  signInWithEmailTimora,
  signInWithGoogleTimora,
  signUpWithEmailTimora,
  type FirebaseUser,
} from '../services/firebase';
import { useModalEffects } from '../hooks/useModalEffects';
import { CloudBallMascot } from './CloudBallMascot';
import { hapticTap } from '../utils/haptics';

interface AuthScreenProps {
  /** If true, renders as dismissible modal (e.g. triggered from Settings). */
  isModal?: boolean;
  onSuccess: (user: FirebaseUser) => void;
  onContinueGuest: () => void;
  onClose?: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  isModal = false,
  onSuccess,
  onContinueGuest,
  onClose,
}) => {
  const [mode, setMode] = useState<'google' | 'signin' | 'signup' | 'reset'>('google');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useModalEffects(true, () => {
    if (isModal && onClose) onClose();
  }, Boolean(isModal && onClose));

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const user = await signInWithGoogleTimora();
      onSuccess(user);
    } catch (e: unknown) {
      setError(mapAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (mode === 'signup' && !name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!email.trim()) {
      setError('Please enter a valid email address.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'reset') {
        await sendResetEmailTimora(email);
        setNotice('Password reset link sent! Check your inbox.');
        return;
      }
      const user =
        mode === 'signup'
          ? await signUpWithEmailTimora(name, email, password)
          : await signInWithEmailTimora(email, password);
      onSuccess(user);
    } catch (err: unknown) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to Timora"
      className={`fixed inset-0 z-[65] flex flex-col justify-center items-center p-5 overflow-y-auto ${
        isModal ? 'bg-neutral-950/45 backdrop-blur-sm' : 'bg-[#F7F6F2]'
      }`}
      style={{ paddingTop: 'calc(var(--sat) + 18px)', paddingBottom: 'calc(var(--sab) + 18px)' }}
    >
      <div className="relative w-full max-w-[380px] rounded-[32px] bg-white border border-neutral-200/80 shadow-2xl p-6 animate-fade-pop">
        {isModal && onClose && (
          <button
            type="button"
            aria-label="Close sign in"
            onClick={onClose}
            className="absolute top-2.5 right-2.5 w-11 h-11 rounded-full flex items-center justify-center active:scale-95 transition"
          >
            <span className="w-8 h-8 rounded-full bg-neutral-100 text-neutral-600 flex items-center justify-center">
              <X className="w-4 h-4" />
            </span>
          </button>
        )}

        <div className="flex flex-col items-center text-center">
          <CloudBallMascot variant="happy" size={96} />
          <h2 className="font-serif text-[30px] leading-tight text-[#171717] mt-1">
            {mode === 'signup'
              ? 'Create account'
              : mode === 'reset'
                ? 'Reset password'
                : 'Sign in to Timora'}
          </h2>
          <p className="text-[13px] text-neutral-600 mt-1">
            Back up your streaks & sync across every device.
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-2xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-[12px] font-medium text-rose-700">
            {error}
          </div>
        )}
        {notice && (
          <div className="mt-4 rounded-2xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-[12px] font-medium text-emerald-700">
            {notice}
          </div>
        )}

        {mode === 'google' ? (
          <div className="mt-6 space-y-3">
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
              onClick={() => {
                hapticTap();
                setError(null);
                setMode('signin');
              }}
              className="w-full h-12 rounded-full bg-[#F4F9FF] border border-sky-200/80 text-[#0F2540] text-[14px] font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition"
            >
              <Mail className="w-4 h-4" />
              Continue with Email
            </button>

            <button
              type="button"
              onClick={() => {
                hapticTap();
                onContinueGuest();
              }}
              className="w-full h-11 text-[13px] font-semibold text-neutral-600 hover:text-[#171717] flex items-center justify-center gap-1 transition"
            >
              Continue as Guest
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleEmailSubmit} className="mt-5 space-y-3">
            {mode === 'signup' && (
              <input
                type="text"
                placeholder="Your name"
                aria-label="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                className="w-full h-11 rounded-2xl bg-[#FAF9F6] border border-neutral-200 px-4 text-[14px] focus:outline-none focus:ring-2 focus:ring-sky-300"
                required
              />
            )}
            <input
              type="email"
              placeholder="Email address"
              aria-label="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-11 rounded-2xl bg-[#FAF9F6] border border-neutral-200 px-4 text-[14px] focus:outline-none focus:ring-2 focus:ring-sky-300"
              required
            />
            {mode !== 'reset' && (
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Password (min 6 chars)"
                  aria-label="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  className="w-full h-11 rounded-2xl bg-[#FAF9F6] border border-neutral-200 px-4 pr-11 text-[14px] focus:outline-none focus:ring-2 focus:ring-sky-300"
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center text-neutral-500"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-12 rounded-full bg-[#171717] text-white text-[14.5px] font-bold active:scale-[0.98] transition disabled:opacity-60"
            >
              {busy
                ? 'Please wait…'
                : mode === 'signup'
                  ? 'Create account'
                  : mode === 'reset'
                    ? 'Send reset link'
                    : 'Sign in'}
            </button>

            <div className="flex items-center justify-between text-[12px] font-semibold text-neutral-600 pt-1">
              <button
                type="button"
                className="py-1.5"
                onClick={() => {
                  setError(null);
                  setNotice(null);
                  setMode('google');
                }}
              >
                ← Back
              </button>
              <div className="flex gap-3">
                {mode === 'signin' && (
                  <button
                    type="button"
                    className="py-1.5"
                    onClick={() => {
                      setError(null);
                      setMode('reset');
                    }}
                  >
                    Forgot?
                  </button>
                )}
                <button
                  type="button"
                  className="text-sky-700 py-1.5"
                  onClick={() => {
                    setError(null);
                    setNotice(null);
                    setMode(mode === 'signup' ? 'signin' : 'signup');
                  }}
                >
                  {mode === 'signup' ? 'Sign in' : 'Sign up'}
                </button>
              </div>
            </div>
          </form>
        )}

        <p className="mt-4 text-center text-[11px] text-neutral-500">
          By continuing, you agree to our{' '}
          <a
            href={PRIVACY_POLICY_URL}
            target="_blank"
            rel="noopener noreferrer"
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
