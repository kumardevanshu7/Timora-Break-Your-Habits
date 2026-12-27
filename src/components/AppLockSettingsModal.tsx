import React, { useEffect, useState } from 'react';
import { Fingerprint, Lock, ShieldCheck, X } from 'lucide-react';
import {
  clearAppLockConfig,
  createAppLockConfig,
  getPinLockoutUntilMs,
  recordPinFailure,
  resetPinFailures,
  saveAppLockConfig,
  verifyPin,
  type AppLockConfig,
} from '../services/appLock';
import { useModalEffects } from '../hooks/useModalEffects';
import { hapticSuccess, hapticTap } from '../utils/haptics';

interface AppLockSettingsModalProps {
  open: boolean;
  config: AppLockConfig;
  biometricAvailable: boolean;
  biometricReason?: string;
  onConfigChange: (next: AppLockConfig) => void;
  onLockNow: () => void;
  onClose: () => void;
}

type FlowMode =
  | 'overview'
  | 'verify_change'
  | 'verify_bio_toggle'
  | 'set_pin'
  | 'confirm_pin'
  | 'verify_disable';

function formatCountdown(sec: number): string {
  if (sec >= 60) {
    return `${Math.floor(sec / 60)}m ${String(sec % 60).padStart(2, '0')}s`;
  }
  return `${sec}s`;
}

export const AppLockSettingsModal: React.FC<AppLockSettingsModalProps> = ({
  open,
  config,
  biometricAvailable,
  biometricReason,
  onConfigChange,
  onLockNow,
  onClose,
}) => {
  const [mode, setMode] = useState<FlowMode>('overview');
  const [draftPin, setDraftPin] = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [bioToggle, setBioToggle] = useState(config.biometricEnabled);
  const [verifying, setVerifying] = useState(false);
  const [lockedUntilMs, setLockedUntilMs] = useState<number>(() => getPinLockoutUntilMs());
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Sync bioToggle & lockout state whenever modal opens or external config changes (BUG-07)
  useEffect(() => {
    if (!open) return;
    setBioToggle(config.biometricEnabled);
    setLockedUntilMs(getPinLockoutUntilMs());
    setNowMs(Date.now());
  }, [open, config.biometricEnabled]);

  useEffect(() => {
    if (!open || lockedUntilMs <= Date.now()) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNowMs(t);
      if (t >= lockedUntilMs) window.clearInterval(id);
    }, 500);
    return () => window.clearInterval(id);
  }, [open, lockedUntilMs]);

  const resetAndClose = () => {
    setMode('overview');
    setDraftPin('');
    setFirstPin('');
    setError(null);
    setVerifying(false);
    onClose();
  };

  useModalEffects(open, resetAndClose);
  if (!open) return null;

  const remainingLockSec = Math.max(0, Math.ceil((lockedUntilMs - nowMs) / 1000));

  const handleSaveNewPin = async (confirmed: string) => {
    if (confirmed !== firstPin) {
      setError('PINs did not match — try again');
      setDraftPin('');
      setFirstPin('');
      setMode('set_pin');
      return;
    }
    setVerifying(true);
    try {
      const nextCfg = await createAppLockConfig(
        confirmed,
        biometricAvailable ? bioToggle : false
      );
      const saved = saveAppLockConfig(nextCfg);
      if (!saved) {
        setError('Could not save PIN on this device. Please try again.');
        setDraftPin('');
        return;
      }
      resetPinFailures();
      setLockedUntilMs(0);
      onConfigChange(nextCfg);
      hapticSuccess();
      setMode('overview');
      setDraftPin('');
      setFirstPin('');
      setError(null);
    } catch {
      setError('Could not save PIN on this device. Please try again.');
      setDraftPin('');
    } finally {
      setVerifying(false);
    }
  };

  const handleVerifyCurrentPin = async (
    clean: string,
    onSuccess: () => void,
    fallbackMsg: string
  ) => {
    if (remainingLockSec > 0) return;
    setVerifying(true);
    try {
      const ok = await verifyPin(clean, config);
      if (ok) {
        resetPinFailures();
        setLockedUntilMs(0);
        onSuccess();
      } else {
        const nextUntil = recordPinFailure();
        const t = Date.now();
        setLockedUntilMs(nextUntil);
        setNowMs(t);
        setDraftPin('');
        setError(
          nextUntil > t
            ? `Too many attempts. Wait ${formatCountdown(Math.ceil((nextUntil - t) / 1000))}.`
            : fallbackMsg
        );
      }
    } finally {
      setVerifying(false);
    }
  };

  const handlePinInput = async (val: string) => {
    if (verifying || (mode !== 'set_pin' && mode !== 'confirm_pin' && remainingLockSec > 0)) {
      return;
    }
    const clean = val.replace(/\D/g, '').slice(0, 4);
    setDraftPin(clean);
    setError(null);
    if (clean.length !== 4) return;

    if (mode === 'set_pin') {
      setFirstPin(clean);
      setDraftPin('');
      setMode('confirm_pin');
    } else if (mode === 'confirm_pin') {
      await handleSaveNewPin(clean);
    } else if (mode === 'verify_change') {
      await handleVerifyCurrentPin(
        clean,
        () => {
          setBioToggle(config.biometricEnabled);
          setDraftPin('');
          setMode('set_pin');
        },
        'Wrong current PIN'
      );
    } else if (mode === 'verify_bio_toggle') {
      await handleVerifyCurrentPin(
        clean,
        () => {
          const next = { ...config, biometricEnabled: !config.biometricEnabled };
          if (!saveAppLockConfig(next)) {
            setError('Could not save biometric setting on this device. Please try again.');
            setDraftPin('');
            return;
          }
          onConfigChange(next);
          setBioToggle(next.biometricEnabled);
          hapticTap();
          setMode('overview');
          setDraftPin('');
        },
        'Wrong PIN — biometric setting unchanged'
      );
    } else if (mode === 'verify_disable') {
      await handleVerifyCurrentPin(
        clean,
        () => {
          clearAppLockConfig();
          onConfigChange({ enabled: false, biometricEnabled: false, pinHash: '', pinSalt: '' });
          hapticTap();
          setMode('overview');
          setDraftPin('');
        },
        'Wrong PIN — Lock stays active'
      );
    }
  };

  const toggleBiometric = () => {
    hapticTap();
    if (!biometricAvailable) return;
    if (config.enabled) {
      // SEC-04: require current PIN before toggling biometrics on an active lock
      setMode('verify_bio_toggle');
      setDraftPin('');
      setError(null);
    } else {
      setBioToggle((v) => !v);
    }
  };

  const isVerifyMode =
    mode === 'verify_change' || mode === 'verify_bio_toggle' || mode === 'verify_disable';

  return (
    <div
      className="fixed inset-0 z-50 bg-neutral-950/45 backdrop-blur-[2px] flex items-center justify-center p-5"
      role="dialog"
      aria-modal="true"
      aria-label="App Lock Settings"
      onClick={resetAndClose}
    >
      <div
        className="w-full max-w-[380px] rounded-[28px] bg-white p-5 shadow-2xl space-y-4 animate-fade-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              {config.enabled ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </span>
            <div>
              <h3 className="font-serif text-[22px] leading-tight text-[#171717]">
                App Lock
              </h3>
              <p className="text-[11.5px] text-neutral-500">
                PIN & biometric privacy lock
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={resetAndClose}
            className="-mr-2 -mt-2 w-11 h-11 rounded-full flex items-center justify-center active:scale-95 transition shrink-0"
          >
            <span className="w-9 h-9 rounded-full bg-neutral-100 flex items-center justify-center">
              <X className="w-4 h-4 text-neutral-600" />
            </span>
          </button>
        </div>

        {mode === 'overview' ? (
          <div className="space-y-3">
            <div className="rounded-2xl bg-[#FAF9F6] border border-neutral-200/70 p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[13.5px] font-bold text-[#171717]">
                  4-Digit PIN Lock
                </p>
                <p className="text-[11px] text-neutral-600">
                  {config.enabled
                    ? 'Active • Persists across updates'
                    : 'Protect private habits with a PIN'}
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold ${
                  config.enabled
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-neutral-200 text-neutral-600'
                }`}
              >
                {config.enabled ? 'ON' : 'OFF'}
              </span>
            </div>

            <div className="rounded-2xl bg-[#FAF9F6] border border-neutral-200/70 p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <Fingerprint className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold text-[#171717]">
                    Fingerprint / Face Unlock
                  </p>
                  <p className="text-[11px] text-neutral-600 leading-snug">
                    {biometricAvailable
                      ? 'Fast native unlock alongside your PIN'
                      : biometricReason || 'Use 4-digit PIN on this device'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-label="Toggle Fingerprint or Face Unlock"
                disabled={!biometricAvailable}
                aria-checked={biometricAvailable && (config.enabled ? config.biometricEnabled : bioToggle)}
                onClick={toggleBiometric}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  !biometricAvailable
                    ? 'bg-neutral-200 opacity-50'
                    : (config.enabled ? config.biometricEnabled : bioToggle)
                      ? 'bg-[#62DC87]'
                      : 'bg-neutral-300'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    biometricAvailable && (config.enabled ? config.biometricEnabled : bioToggle)
                      ? 'translate-x-5'
                      : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {!config.enabled ? (
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  setBioToggle(biometricAvailable);
                  setMode('set_pin');
                  setDraftPin('');
                  setError(null);
                }}
                className="w-full h-12 rounded-full bg-[#171717] text-white text-[13.5px] font-bold active:scale-[0.98] transition"
              >
                Set 4-Digit PIN & Enable
              </button>
            ) : (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap();
                      resetAndClose();
                      onLockNow();
                    }}
                    className="flex-1 h-11 rounded-full bg-[#171717] text-white text-[12.5px] font-bold active:scale-[0.98] transition"
                  >
                    Lock Now
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap();
                      setMode('verify_change');
                      setDraftPin('');
                      setError(null);
                    }}
                    className="flex-1 h-11 rounded-full bg-neutral-100 text-[#171717] text-[12.5px] font-bold active:scale-[0.98] transition"
                  >
                    Change PIN
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    setMode('verify_disable');
                    setDraftPin('');
                    setError(null);
                  }}
                  className="w-full h-11 rounded-full text-rose-600 text-[12.5px] font-bold hover:bg-rose-50 transition"
                >
                  Turn Off App Lock
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3 text-center">
            <p className="text-[13.5px] font-bold text-[#171717]">
              {mode === 'set_pin'
                ? 'Choose a new 4-digit PIN'
                : mode === 'confirm_pin'
                  ? 'Confirm your 4-digit PIN'
                  : mode === 'verify_change'
                    ? 'Enter current PIN to change it'
                    : mode === 'verify_bio_toggle'
                      ? 'Enter current PIN to update biometrics'
                      : 'Enter current PIN to turn off'}
            </p>
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              data-lpignore="true"
              maxLength={4}
              autoFocus
              disabled={verifying || (isVerifyMode && remainingLockSec > 0)}
              value={draftPin}
              onChange={(e) => void handlePinInput(e.target.value)}
              placeholder="••••"
              aria-label="4-digit PIN input"
              className="w-40 mx-auto h-14 text-center text-[28px] tracking-[0.45em] font-bold rounded-2xl bg-[#FAF9F6] border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-emerald-400 disabled:opacity-50"
            />
            {isVerifyMode && remainingLockSec > 0 ? (
              <p className="text-[12px] font-semibold text-rose-600">
                Too many attempts. Try again in {formatCountdown(remainingLockSec)}.
              </p>
            ) : error ? (
              <p className="text-[12px] font-semibold text-rose-600">{error}</p>
            ) : verifying ? (
              <p className="text-[12px] font-medium text-neutral-500">Securing PIN…</p>
            ) : null}
            <p className="text-[11px] text-neutral-500">
              Secured with PBKDF2-SHA256 (210k rounds) and persists across app updates. Hides Recents preview while enabled on Android.
            </p>
            <button
              type="button"
              onClick={() => {
                setMode('overview');
                setDraftPin('');
                setFirstPin('');
                setError(null);
              }}
              className="w-full h-11 rounded-full bg-neutral-100 text-neutral-700 text-[12.5px] font-bold"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
