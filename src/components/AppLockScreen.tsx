import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Delete, Fingerprint, ShieldCheck, Sparkles } from 'lucide-react';
import {
  promptBiometricUnlock,
  verifyPin,
  type AppLockConfig,
} from '../services/appLock';
import { CloudBallMascot } from './CloudBallMascot';
import { hapticSuccess, hapticTap } from '../utils/haptics';

interface AppLockScreenProps {
  config: AppLockConfig;
  userName?: string;
  biometricAvailable: boolean;
  onUnlock: () => void;
  onBiometricPromptState?: (active: boolean) => void;
}

type MoodState = 'idle' | 'error' | 'unlocked';

/**
 * Playful, cute, rock-solid App Lock Screen:
 * - Auto-triggers native BiometricPrompt AT MOST ONCE per lock session (immune to 1s timer ticks!)
 * - Stores callbacks in refs so parent re-renders NEVER re-fire fingerprint popups
 * - Dreamy pastel cloud backdrop, reacting companion mascot, springy PIN dots & frosted keypad
 */
export const AppLockScreen: React.FC<AppLockScreenProps> = ({
  config,
  userName,
  biometricAvailable,
  onUnlock,
  onBiometricPromptState,
}) => {
  const [pin, setPin] = useState('');
  const [mood, setMood] = useState<MoodState>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bioBusy, setBioBusy] = useState(false);

  const onUnlockRef = useRef(onUnlock);
  const onBioStateRef = useRef(onBiometricPromptState);
  onUnlockRef.current = onUnlock;
  onBioStateRef.current = onBiometricPromptState;

  const hasAutoPromptedRef = useRef(false);
  const promptRunningRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const canUseBio = config.biometricEnabled && biometricAvailable;

  const triggerBiometric = useCallback(async () => {
    if (!canUseBio || promptRunningRef.current) return;
    promptRunningRef.current = true;
    setBioBusy(true);
    setErrorMsg(null);
    onBioStateRef.current?.(true);
    try {
      const res = await promptBiometricUnlock();
      if (!mountedRef.current) return;
      if (res.success) {
        setMood('unlocked');
        hapticSuccess();
        window.setTimeout(() => onUnlockRef.current(), 220);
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
      // Generous grace window so system prompt dismissal never triggers a re-lock loop
      window.setTimeout(() => onBioStateRef.current?.(false), 1200);
    }
  }, [canUseBio]);

  // Fire biometric auto-prompt STRICTLY ONCE when lock screen mounts
  useEffect(() => {
    if (!canUseBio || hasAutoPromptedRef.current) return;
    hasAutoPromptedRef.current = true;
    const t = window.setTimeout(() => {
      void triggerBiometric();
    }, 380);
    return () => window.clearTimeout(t);
  }, [canUseBio, triggerBiometric]);

  const handleDigit = async (digit: string) => {
    if (pin.length >= 4 || mood === 'unlocked') return;
    hapticTap();
    setErrorMsg(null);
    setMood('idle');
    const next = pin + digit;
    setPin(next);
    if (next.length === 4) {
      const ok = await verifyPin(next, config);
      if (ok) {
        setMood('unlocked');
        hapticSuccess();
        window.setTimeout(() => onUnlockRef.current(), 260);
      } else {
        setMood('error');
        setErrorMsg('Oops, wrong PIN — try once more!');
        window.setTimeout(() => {
          if (!mountedRef.current) return;
          setMood('idle');
          setPin('');
        }, 550);
      }
    }
  };

  const dotColors = ['#38BDF8', '#A78BFA', '#34D399', '#FB7185'];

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
              mood === 'unlocked' ? 'proud' : mood === 'error' ? 'comfort' : 'happy'
            }
            size={108}
            showMotionLines={false}
          />
        </div>

        <div className="w-full rounded-[30px] bg-white/82 backdrop-blur-xl border border-white shadow-[0_18px_40px_rgba(15,23,42,0.08)] pt-7 pb-5 px-5 text-center">
          <h1 className="font-serif text-[26px] leading-tight text-[#171717]">
            {mood === 'unlocked'
              ? 'All clear!'
              : userName && userName !== 'Champion'
                ? `Hi ${userName}!`
                : 'Welcome back'}
          </h1>
          <p
            className={`text-[12.5px] mt-1 font-medium ${
              mood === 'error' ? 'text-rose-600 font-semibold' : 'text-neutral-500'
            }`}
          >
            {errorMsg ||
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
      <div className="relative z-10 w-full max-w-[292px] space-y-3">
        <div className="grid grid-cols-3 gap-3.5 place-items-center">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => void handleDigit(d)}
              className="w-[74px] h-[74px] rounded-[26px] bg-white/90 backdrop-blur-md border border-white text-[24px] font-bold text-[#171717] shadow-[0_8px_18px_rgba(15,23,42,0.06)] active:scale-90 active:bg-sky-50 transition"
            >
              {d}
            </button>
          ))}

          {canUseBio ? (
            <button
              type="button"
              disabled={bioBusy}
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
            onClick={() => void handleDigit('0')}
            className="w-[74px] h-[74px] rounded-[26px] bg-white/90 backdrop-blur-md border border-white text-[24px] font-bold text-[#171717] shadow-[0_8px_18px_rgba(15,23,42,0.06)] active:scale-90 active:bg-sky-50 transition"
          >
            0
          </button>

          <button
            type="button"
            aria-label="Delete digit"
            onClick={() => {
              hapticTap();
              setPin((p) => p.slice(0, -1));
              setErrorMsg(null);
              setMood('idle');
            }}
            className="w-[74px] h-[74px] rounded-[26px] bg-white/55 border border-white/80 flex items-center justify-center text-neutral-600 active:scale-90 transition"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>

        <p className="text-center text-[10.5px] font-medium text-neutral-400">
          App Lock resets automatically after each app update
        </p>
      </div>
    </div>
  );
};
