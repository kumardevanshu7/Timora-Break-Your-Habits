import React, { useCallback, useEffect, useState } from 'react';
import { Delete, Fingerprint, Lock } from 'lucide-react';
import {
  promptBiometricUnlock,
  verifyPin,
  type AppLockConfig,
} from '../services/appLock';
import { CloudBallMascot } from './CloudBallMascot';
import { hapticSuccess, hapticTap } from '../utils/haptics';

interface AppLockScreenProps {
  config: AppLockConfig;
  biometricAvailable: boolean;
  onUnlock: () => void;
  onBiometricPromptState?: (active: boolean) => void;
}

export const AppLockScreen: React.FC<AppLockScreenProps> = ({
  config,
  biometricAvailable,
  onUnlock,
  onBiometricPromptState,
}) => {
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  const canUseBio = config.biometricEnabled && biometricAvailable;

  const tryBiometric = useCallback(async () => {
    if (!canUseBio) return;
    onBiometricPromptState?.(true);
    try {
      const res = await promptBiometricUnlock();
      if (res.success) {
        hapticSuccess();
        onUnlock();
      } else if (res.error && !res.error.toLowerCase().includes('use your')) {
        setErrorMsg(res.error);
      }
    } finally {
      window.setTimeout(() => onBiometricPromptState?.(false), 350);
    }
  }, [canUseBio, onBiometricPromptState, onUnlock]);

  useEffect(() => {
    if (canUseBio) {
      const t = window.setTimeout(() => {
        void tryBiometric();
      }, 280);
      return () => window.clearTimeout(t);
    }
  }, [canUseBio, tryBiometric]);

  const handleDigit = async (digit: string) => {
    if (pin.length >= 4) return;
    hapticTap();
    setErrorMsg(null);
    const next = pin + digit;
    setPin(next);
    if (next.length === 4) {
      const ok = await verifyPin(next, config);
      if (ok) {
        hapticSuccess();
        onUnlock();
      } else {
        setShake(true);
        setErrorMsg('Wrong PIN — try again');
        window.setTimeout(() => {
          setShake(false);
          setPin('');
        }, 420);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] bg-[#FAF9F6] flex flex-col items-center justify-between px-6 py-10"
      style={{
        paddingTop: 'calc(max(var(--sat), 20px) + 32px)',
        paddingBottom: 'calc(var(--sab) + 28px)',
      }}
    >
      <div className="flex flex-col items-center text-center">
        <CloudBallMascot variant="focused" size={96} showMotionLines={false} />
        <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-neutral-200/80 text-[11px] font-bold text-neutral-600">
          <Lock className="w-3 h-3" />
          App Lock
        </div>
        <h1 className="font-serif text-[28px] text-[#171717] mt-2 leading-tight">
          Timora is locked
        </h1>
        <p className="text-[12.5px] text-neutral-500 mt-1">
          {errorMsg || 'Enter your 4-digit PIN to view your private habits.'}
        </p>

        {/* 4 PIN dots */}
        <div
          className={`mt-6 flex items-center gap-4 ${shake ? 'animate-bounce' : ''}`}
          aria-label={`Entered ${pin.length} of 4 digits`}
        >
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={idx}
              className={`w-4 h-4 rounded-full transition-all duration-150 ${
                idx < pin.length
                  ? 'bg-[#171717] scale-110'
                  : 'bg-neutral-200 border border-neutral-300'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Circular Keypad */}
      <div className="w-full max-w-[290px] grid grid-cols-3 gap-4 place-items-center">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => void handleDigit(d)}
            className="w-[74px] h-[74px] rounded-full bg-white border border-neutral-200/80 text-[24px] font-semibold text-[#171717] shadow-sm active:scale-90 active:bg-neutral-100 transition"
          >
            {d}
          </button>
        ))}

        {canUseBio ? (
          <button
            type="button"
            aria-label="Unlock with biometrics"
            onClick={() => void tryBiometric()}
            className="w-[74px] h-[74px] rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center active:scale-90 transition"
          >
            <Fingerprint className="w-8 h-8" />
          </button>
        ) : (
          <div className="w-[74px] h-[74px]" />
        )}

        <button
          type="button"
          onClick={() => void handleDigit('0')}
          className="w-[74px] h-[74px] rounded-full bg-white border border-neutral-200/80 text-[24px] font-semibold text-[#171717] shadow-sm active:scale-90 active:bg-neutral-100 transition"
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
          }}
          className="w-[74px] h-[74px] rounded-full flex items-center justify-center text-neutral-600 active:scale-90 transition"
        >
          <Delete className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
};
