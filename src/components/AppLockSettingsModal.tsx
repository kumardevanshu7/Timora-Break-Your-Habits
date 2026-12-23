import React, { useState } from 'react';
import { Fingerprint, Lock, ShieldCheck, X } from 'lucide-react';
import {
  clearAppLockConfig,
  createAppLockConfig,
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

type FlowMode = 'overview' | 'set_pin' | 'confirm_pin' | 'verify_disable';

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

  const resetAndClose = () => {
    setMode('overview');
    setDraftPin('');
    setFirstPin('');
    setError(null);
    onClose();
  };

  useModalEffects(open, resetAndClose);
  if (!open) return null;

  const handleSaveNewPin = async (confirmed: string) => {
    if (confirmed !== firstPin) {
      setError('PINs did not match — try again');
      setDraftPin('');
      setFirstPin('');
      setMode('set_pin');
      return;
    }
    const nextCfg = await createAppLockConfig(
      confirmed,
      biometricAvailable ? bioToggle : false
    );
    saveAppLockConfig(nextCfg);
    onConfigChange(nextCfg);
    hapticSuccess();
    setMode('overview');
    setDraftPin('');
    setFirstPin('');
    setError(null);
  };

  const handlePinInput = async (val: string) => {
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
    } else if (mode === 'verify_disable') {
      const ok = await verifyPin(clean, config);
      if (ok) {
        clearAppLockConfig();
        onConfigChange({ enabled: false, biometricEnabled: false, pinHash: '', pinSalt: '' });
        hapticTap();
        setMode('overview');
        setDraftPin('');
      } else {
        setError('Wrong PIN — Lock stays active');
        setDraftPin('');
      }
    }
  };

  const toggleBiometric = () => {
    hapticTap();
    if (!biometricAvailable) return;
    if (config.enabled) {
      const next = { ...config, biometricEnabled: !config.biometricEnabled };
      saveAppLockConfig(next);
      onConfigChange(next);
      setBioToggle(next.biometricEnabled);
    } else {
      setBioToggle((v) => !v);
    }
  };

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
            className="w-9 h-9 rounded-full bg-neutral-100 flex items-center justify-center active:scale-95 transition"
          >
            <X className="w-4 h-4 text-neutral-600" />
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
                    ? 'Active • Locks on launch & resume'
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
                      setBioToggle(config.biometricEnabled);
                      setMode('set_pin');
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
                  className="w-full h-10 rounded-full text-rose-600 text-[12px] font-bold hover:bg-rose-50 transition"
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
                  : 'Enter current PIN to turn off'}
            </p>
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              autoFocus
              value={draftPin}
              onChange={(e) => void handlePinInput(e.target.value)}
              placeholder="••••"
              aria-label="4-digit PIN input"
              className="w-40 mx-auto h-14 text-center text-[28px] tracking-[0.45em] font-bold rounded-2xl bg-[#FAF9F6] border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />
            {error && (
              <p className="text-[12px] font-semibold text-rose-600">{error}</p>
            )}
            <p className="text-[11px] text-neutral-500">
              Stored securely as a salted SHA-256 hash on this device. Resets automatically after app updates so you can set it up fresh.
            </p>
            <button
              type="button"
              onClick={() => {
                setMode('overview');
                setDraftPin('');
                setFirstPin('');
                setError(null);
              }}
              className="w-full h-10 rounded-full bg-neutral-100 text-neutral-700 text-[12.5px] font-bold"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
