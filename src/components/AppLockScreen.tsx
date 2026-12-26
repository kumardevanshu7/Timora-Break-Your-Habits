import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Delete, Fingerprint, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import {
  clearAppLockConfig,
  getPinLockoutUntilMs,
  promptBiometricUnlock,
  recordPinFailure,
  resetPinFailures,
  upgradeAppLockConfigIfLegacy,
  verifyPin,
  type AppLockConfig,
} from '../services/appLock';
import { mapAuthError, signInWithGoogleTimora } from '../services/firebase';
import { CloudBallMascot } from './CloudBallMascot';
import { hapticTap } from '../utils/haptics';

interface AppLockScreenProps {
  config: AppLockConfig;
  userName?: string;
  biometricAvailable: boolean;
  authUserUid?: string | null;
  authUserEmail?: string | null;
  onUnlock: () => void;
  onConfigChange: (next: AppLockConfig) => void;
  onForgotPinGuestReset: () => void;
  onBiometricPromptState?: (active: boolean) => void;
}

type MoodState = 'idle' | 'error' | 'unlocked';

function formatCountdown(sec: number): string {
  if (sec >= 60) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}m ${String(s).padStart(2, '0')}s`;
  }
  return `${sec}s`;
}

/**
 * Playful, hardened App Lock Screen:
 * - Auto-triggers native BiometricPrompt AT MOST ONCE per lock session
 * - Persists progressive PIN brute-force lockout across app relaunches
 * - Cleans up every timer ref on unmount and guards post-await state updates
 * - Offers safe "Forgot PIN?" recovery (Google re-auth or explicit guest data wipe)
 */
export const AppLockScreen: React.FC<AppLockScreenProps> = ({
  config,
  userName,
  biometricAvailable,
  authUserUid = null,
  authUserEmail = null,
  onUnlock,
  onConfigChange,
  onForgotPinGuestReset,
  onBiometricPromptState,
}) => {
  const [pin, setPin] = useState('');
  const [mood, setMood] = useState<MoodState>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bioBusy, setBioBusy] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [lockedUntilMs, setLockedUntilMs] = useState<number>(() => getPinLockoutUntilMs());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [showForgot, setShowForgot] = useState(false);
  const [forgotBusy, setForgotBusy] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);

  const onUnlockRef = useRef(onUnlock);
  const onConfigChangeRef = useRef(onConfigChange);
  const onBioStateRef = useRef(onBiometricPromptState);
  onUnlockRef.current = onUnlock;
  onConfigChangeRef.current = onConfigChange;
  onBioStateRef.current = onBiometricPromptState;

  const hasAutoPromptedRef = useRef(false);
  const promptRunningRef = useRef(false);
  const mountedRef = useRef(true);
  const unlockTimerRef = useRef<number | null>(null);
  const errorTimerRef = useRef<number | null>(null);
  const bioGraceTimerRef = useRef<number | null>(null);
  const autoPromptTimerRef = useRef<number | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (unlockTimerRef.current !== null) window.clearTimeout(unlockTimerRef.current);
      if (errorTimerRef.current !== null) window.clearTimeout(errorTimerRef.current);
      if (bioGraceTimerRef.current !== null) window.clearTimeout(bioGraceTimerRef.current);
      if (autoPromptTimerRef.current !== null) window.clearTimeout(autoPromptTimerRef.current);
    };
  }, []);

  const remainingLockSec = Math.max(0, Math.ceil((lockedUntilMs - nowMs) / 1000));

  useEffect(() => {
    if (lockedUntilMs <= Date.now()) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNowMs(t);
      if (t >= lockedUntilMs) {
        window.clearInterval(id);
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [lockedUntilMs]);

  const canUseBio = config.biometricEnabled && biometricAvailable;

  const triggerBiometric = useCallback(async () => {
    if (!canUseBio || promptRunningRef.current || showForgot) return;
    promptRunningRef.current = true;
    setBioBusy(true);
    setErrorMsg(null);
    onBioStateRef.current?.(true);
    try {
      const res = await promptBiometricUnlock();
      if (!mountedRef.current) return;
      if (res.success) {
        resetPinFailures();
        setLockedUntilMs(0);
        setMood('unlocked');
        if (unlockTimerRef.current !== null) window.clearTimeout(unlockTimerRef.current);
        unlockTimerRef.current = window.setTimeout(() => {
          if (mountedRef.current) onUnlockRef.current();
        }, 220);
      } else if (
        res.error &&
        res.error !== 'BUSY' &&
        !res.error.toLowerCase().includes('use your') &&
        !res.error.toLowerCase().includes('cancel')
      ) {
        setErrorMsg(res.error);
      }
    } finally {
      promptRunningRef.current = false;
      if (mountedRef.current) setBioBusy(false);
      if (bioGraceTimerRef.current !== null) window.clearTimeout(bioGraceTimerRef.current);
      bioGraceTimerRef.current = window.setTimeout(() => {
        onBioStateRef.current?.(false);
      }, 1200);
    }
  }, [canUseBio, showForgot]);

  // Fire biometric auto-prompt STRICTLY ONCE when lock screen mounts
  useEffect(() => {
    if (!canUseBio || hasAutoPromptedRef.current) return;
    hasAutoPromptedRef.current = true;
    autoPromptTimerRef.current = window.setTimeout(() => {
      if (mountedRef.current) void triggerBiometric();
    }, 380);
    return () => {
      if (autoPromptTimerRef.current !== null) {
        window.clearTimeout(autoPromptTimerRef.current);
        autoPromptTimerRef.current = null;
      }
    };
  }, [canUseBio, triggerBiometric]);

  const handleDigit = async (digit: string) => {
    if (pin.length >= 4 || mood === 'unlocked' || verifying || remainingLockSec > 0) return;
    hapticTap();
    setErrorMsg(null);
    setMood('idle');
    const next = pin + digit;
    setPin(next);

    if (next.length === 4) {
      setVerifying(true);
      try {
        const ok = await verifyPin(next, config);
        if (!mountedRef.current) return;
        if (ok) {
          resetPinFailures();
          setLockedUntilMs(0);
          try {
            const upgraded = await upgradeAppLockConfigIfLegacy(next, config);
            if (mountedRef.current && upgraded !== config) {
              onConfigChangeRef.current(upgraded);
            }
          } catch {
            // keep existing valid lock if silent upgrade fails
          }
          if (!mountedRef.current) return;
          setMood('unlocked');
          if (unlockTimerRef.current !== null) window.clearTimeout(unlockTimerRef.current);
          unlockTimerRef.current = window.setTimeout(() => {
            if (mountedRef.current) onUnlockRef.current();
          }, 260);
        } else {
          const nextLockUntil = recordPinFailure();
          const t = Date.now();
          setLockedUntilMs(nextLockUntil);
          setNowMs(t);
          setMood('error');
          setErrorMsg(
            nextLockUntil > t
              ? `Too many attempts. Try again in ${formatCountdown(
                  Math.ceil((nextLockUntil - t) / 1000)
                )}.`
              : 'Oops, wrong PIN — try once more!'
          );
          if (errorTimerRef.current !== null) window.clearTimeout(errorTimerRef.current);
          errorTimerRef.current = window.setTimeout(() => {
            if (!mountedRef.current) return;
            setMood('idle');
            setPin('');
          }, 550);
        }
      } finally {
        if (mountedRef.current) setVerifying(false);
      }
    }
  };

  const handleForgotGoogleRecover = async () => {
    if (forgotBusy || !authUserUid) return;
    hapticTap();
    setForgotError(null);
    setForgotBusy(true);
    onBioStateRef.current?.(true);
    try {
      const user = await signInWithGoogleTimora();
      if (!mountedRef.current) return;
      if (user.uid !== authUserUid) {
        setForgotError(
          `Please verify with ${authUserEmail || 'the signed-in Google account'} to reset this lock.`
        );
        return;
      }
      clearAppLockConfig();
      onConfigChangeRef.current({
        enabled: false,
        biometricEnabled: false,
        pinHash: '',
        pinSalt: '',
      });
      onUnlockRef.current();
    } catch (err: unknown) {
      if (mountedRef.current) setForgotError(mapAuthError(err));
    } finally {
      if (mountedRef.current) setForgotBusy(false);
      if (bioGraceTimerRef.current !== null) window.clearTimeout(bioGraceTimerRef.current);
      bioGraceTimerRef.current = window.setTimeout(() => {
        onBioStateRef.current?.(false);
      }, 1000);
    }
  };

  const handleForgotGuestReset = () => {
    hapticTap();
    clearAppLockConfig();
    onForgotPinGuestReset();
  };

  const dotColors = ['#38BDF8', '#A78BFA', '#34D399', '#FB7185'];
  const keypadDisabled = remainingLockSec > 0 || verifying || mood === 'unlocked';

  return (
    <div
      className="fixed inset-0 z-[95] overflow-hidden flex flex-col items-center justify-between px-5"
      style={{
        background:
          'radial-gradient(circle at 15% 18%, #E0F2FE 0%, transparent 45%), radial-gradient(circle at 86% 22%, #FCE7F3 0%, transparent 42%), radial-gradient(circle at 50% 92%, #DCFCE7 0%, transparent 48%), #FAF9F6',
        paddingTop: 'calc(max(var(--sat), 18px) + 26px)',
        paddingBottom: 'calc(var(--sab) + 22px)',
      }}
    >
      {/* Cute floating cloud blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-16 -left-10 w-36 h-36 rounded-full bg-white/60 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-24 -right-10 w-44 h-44 rounded-full bg-sky-100/70 blur-2xl"
      />

      {/* Top cute badge */}
      <div className="relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/85 backdrop-blur-md border border-white shadow-sm text-[11px] font-extrabold text-neutral-600">
        {mood === 'unlocked' ? (
          <>
            <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
            <span className="text-emerald-700">Welcome back!</span>
          </>
        ) : (
          <>
            <ShieldCheck className="w-3.5 h-3.5 text-sky-500" />
            <span>Private Vault • Timora</span>
          </>
        )}
      </div>

      {/* Mascot + Greeting + Frosted PIN Dots Card */}
      <div className="relative z-10 w-full max-w-[330px] flex flex-col items-center">
        <div className="-mb-4 relative z-10 drop-shadow-[0_12px_22px_rgba(14,165,233,0.18)]">
          <CloudBallMascot
            variant={
              mood === 'unlocked'
                ? 'proud'
                : mood === 'error' || remainingLockSec > 0
                  ? 'comfort'
                  : 'happy'
            }
            size={108}
            showMotionLines={false}
          />
        </div>

        <div className="w-full rounded-[30px] bg-white/82 backdrop-blur-xl border border-white shadow-[0_18px_40px_rgba(15,23,42,0.08)] pt-7 pb-5 px-5 text-center">
          <h1 className="font-serif text-[26px] leading-tight text-[#171717]">
            {mood === 'unlocked'
              ? 'All clear!'
              : remainingLockSec > 0
                ? 'Vault cooling down'
                : userName && userName !== 'Champion'
                  ? `Hi ${userName}!`
                  : 'Welcome back'}
          </h1>
          <p
            className={`text-[12.5px] mt-1 font-medium ${
              mood === 'error' || remainingLockSec > 0
                ? 'text-rose-600 font-semibold'
                : 'text-neutral-500'
            }`}
          >
            {remainingLockSec > 0
              ? `Too many wrong PINs. Wait ${formatCountdown(remainingLockSec)}.`
              : verifying
                ? 'Checking PIN…'
                : errorMsg ||
                  (canUseBio
                    ? 'Tap fingerprint or enter your 4-digit PIN'
                    : 'Enter your 4-digit PIN to unlock')}
          </p>

          {/* Animated pastel PIN dots */}
          <div
            className={`mt-5 flex items-center justify-center gap-4 ${
              mood === 'error' ? 'animate-bounce' : ''
            }`}
            aria-label={`Entered ${pin.length} of 4 digits`}
          >
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < pin.length;
              return (
                <span
                  key={idx}
                  className="w-4 h-4 rounded-full transition-all duration-150"
                  style={{
                    backgroundColor:
                      mood === 'unlocked'
                        ? '#22C55E'
                        : mood === 'error'
                          ? '#F43F5E'
                          : filled
                            ? dotColors[idx]
                            : '#E5E7EB',
                    transform: filled ? 'scale(1.22)' : 'scale(1)',
                    boxShadow: filled
                      ? `0 4px 12px ${mood === 'error' ? '#F43F5E55' : dotColors[idx] + '66'}`
                      : 'inset 0 1px 2px rgba(0,0,0,0.06)',
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Playful Rounded Frosted Keypad */}
      <div className="relative z-10 w-full max-w-[292px] space-y-2.5">
        <div className="grid grid-cols-3 gap-3.5 place-items-center">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              disabled={keypadDisabled}
              onClick={() => void handleDigit(d)}
              className="w-[74px] h-[74px] rounded-[26px] bg-white/90 backdrop-blur-md border border-white text-[24px] font-bold text-[#171717] shadow-[0_8px_18px_rgba(15,23,42,0.06)] active:scale-90 active:bg-sky-50 transition disabled:opacity-45"
            >
              {d}
            </button>
          ))}

          {canUseBio ? (
            <button
              type="button"
              disabled={bioBusy || mood === 'unlocked'}
              aria-label="Unlock with fingerprint"
              onClick={() => void triggerBiometric()}
              className="w-[74px] h-[74px] rounded-[26px] bg-emerald-50 border border-emerald-200/90 text-emerald-700 flex items-center justify-center shadow-[0_8px_18px_rgba(16,185,129,0.12)] active:scale-90 transition disabled:opacity-60"
            >
              <Fingerprint className="w-8 h-8" />
            </button>
          ) : (
            <div className="w-[74px] h-[74px]" />
          )}

          <button
            type="button"
            disabled={keypadDisabled}
            onClick={() => void handleDigit('0')}
            className="w-[74px] h-[74px] rounded-[26px] bg-white/90 backdrop-blur-md border border-white text-[24px] font-bold text-[#171717] shadow-[0_8px_18px_rgba(15,23,42,0.06)] active:scale-90 active:bg-sky-50 transition disabled:opacity-45"
          >
            0
          </button>

          <button
            type="button"
            disabled={verifying || mood === 'unlocked'}
            aria-label="Delete digit"
            onClick={() => {
              hapticTap();
              setPin((p) => p.slice(0, -1));
              setErrorMsg(null);
              setMood('idle');
            }}
            className="w-[74px] h-[74px] rounded-[26px] bg-white/55 border border-white/80 flex items-center justify-center text-neutral-600 active:scale-90 transition disabled:opacity-45"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-1 pt-0.5">
          <button
            type="button"
            onClick={() => {
              hapticTap();
              setForgotError(null);
              setShowForgot(true);
            }}
            className="min-h-[36px] px-4 rounded-full text-[11.5px] font-bold text-neutral-600 hover:text-[#171717] transition"
          >
            Forgot PIN?
          </button>
          <p className="text-center text-[10.5px] font-medium text-neutral-500 whitespace-nowrap">
            Protected with PBKDF2 • Persists across updates
          </p>
        </div>
      </div>

      {/* Safe Forgot-PIN recovery overlay */}
      {showForgot && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reset forgotten PIN"
          className="fixed inset-0 z-[100] bg-neutral-950/50 backdrop-blur-sm flex items-center justify-center p-5"
          onClick={() => {
            if (!forgotBusy) setShowForgot(false);
          }}
        >
          <div
            className="w-full max-w-[340px] rounded-[28px] bg-white p-5 shadow-2xl space-y-3.5 animate-fade-pop text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-700 mx-auto flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </span>
            <h2 className="font-serif text-[22px] leading-tight text-[#171717]">
              Reset App Lock?
            </h2>

            {authUserUid ? (
              <p className="text-[12.5px] text-neutral-600 leading-relaxed">
                Re-verify with Google ({authUserEmail || 'your account'}) to turn off this PIN safely without losing any habits.
              </p>
            ) : (
              <p className="text-[12.5px] text-neutral-600 leading-relaxed">
                Because no Google account is linked, resetting a forgotten PIN clears local habits & profile on this device to protect your privacy.
              </p>
            )}

            {forgotError && (
              <p className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-[11.5px] font-semibold text-rose-700">
                {forgotError}
              </p>
            )}

            <div className="space-y-2 pt-1">
              {authUserUid ? (
                <button
                  type="button"
                  disabled={forgotBusy}
                  onClick={() => void handleForgotGoogleRecover()}
                  className="w-full h-11 rounded-full bg-[#171717] text-white text-[13px] font-bold active:scale-95 transition disabled:opacity-60"
                >
                  {forgotBusy ? 'Verifying…' : 'Verify with Google & Reset'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleForgotGuestReset}
                  className="w-full h-11 rounded-full bg-rose-600 text-white text-[13px] font-bold active:scale-95 transition"
                >
                  Reset Lock & Clear Local Data
                </button>
              )}
              <button
                type="button"
                disabled={forgotBusy}
                onClick={() => setShowForgot(false)}
                className="w-full h-11 rounded-full bg-neutral-100 text-neutral-700 text-[13px] font-bold active:scale-95 transition disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
