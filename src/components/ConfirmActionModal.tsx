import React, { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { useModalEffects } from '../hooks/useModalEffects';
import { hapticTap } from '../utils/haptics';
import { CloudBallMascot } from './CloudBallMascot';

interface ConfirmActionModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'neutral' | 'sky';
  mascot?: 'comfort' | 'delete' | 'focused' | 'empty';
  requirePassword?: boolean;
  busy?: boolean;
  errorMessage?: string | null;
  forceActionLabel?: string | null;
  onForceAction?: () => void;
  onCancel: () => void;
  onConfirm: (password?: string) => void;
}

export const ConfirmActionModal: React.FC<ConfirmActionModalProps> = ({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'danger',
  mascot = 'comfort',
  requirePassword = false,
  busy = false,
  errorMessage = null,
  forceActionLabel = null,
  onForceAction,
  onCancel,
  onConfirm,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Clear password & visibility toggle whenever modal closes (SEC-05)
  useEffect(() => {
    if (!open) {
      setPassword('');
      setShowPassword(false);
    }
  }, [open]);

  const handleCancel = useCallback(() => {
    setPassword('');
    setShowPassword(false);
    onCancel();
  }, [onCancel]);

  useModalEffects(open, handleCancel, !busy);

  if (!open) return null;

  const confirmBtnClass =
    tone === 'danger'
      ? 'bg-rose-600 text-white'
      : tone === 'sky'
        ? 'bg-sky-600 text-white'
        : 'bg-[#171717] text-white';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || (requirePassword && !password)) return;
    hapticTap();
    onConfirm(requirePassword ? password : undefined);
  };

  return (
    <div
      className="fixed inset-0 z-[85] bg-neutral-950/45 backdrop-blur-sm flex items-center justify-center p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-action-title"
      onClick={() => {
        if (!busy) handleCancel();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-[340px] rounded-[30px] bg-[#FAF9F6] border border-neutral-200/80 p-6 text-center shadow-2xl animate-fade-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {!busy && (
          <button
            type="button"
            onClick={handleCancel}
            aria-label="Close dialog"
            className="absolute top-2.5 right-2.5 w-11 h-11 rounded-full flex items-center justify-center active:scale-95 transition"
          >
            <span className="w-8 h-8 rounded-full bg-white border border-neutral-200 flex items-center justify-center">
              <X className="w-4 h-4 text-neutral-600" />
            </span>
          </button>
        )}

        <div className="flex justify-center mt-1">
          <CloudBallMascot variant={mascot} size={108} />
        </div>

        <h3
          id="confirm-action-title"
          className="font-serif text-[24px] leading-tight text-[#171717] mt-2"
        >
          {title}
        </h3>
        <p className="text-[13px] text-neutral-600 mt-1.5 leading-relaxed">
          {description}
        </p>

        {requirePassword && (
          <div className="mt-4 relative text-left">
            <label htmlFor="confirm-reauth-password" className="sr-only">
              Account password
            </label>
            <input
              id="confirm-reauth-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password to confirm"
              className="w-full h-11 rounded-2xl bg-white border border-neutral-200 px-4 pr-11 text-[14px] text-[#171717] focus:outline-none focus:ring-2 focus:ring-rose-300"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center text-neutral-500"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="mt-3 rounded-2xl bg-rose-50 border border-rose-200 px-3 py-2.5 text-left">
            <p className="text-[12px] font-semibold text-rose-700 leading-snug">
              {errorMessage}
            </p>
            {forceActionLabel && onForceAction && !busy && (
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  onForceAction();
                }}
                className="mt-2 w-full h-9 rounded-full bg-rose-600 text-white text-[12px] font-bold active:scale-95 transition"
              >
                {forceActionLabel}
              </button>
            )}
          </div>
        )}

        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              hapticTap();
              handleCancel();
            }}
            className="flex-1 h-12 rounded-full bg-white border border-neutral-200 text-[14px] font-bold text-neutral-700 active:scale-95 transition disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            disabled={busy || (requirePassword && !password)}
            className={`flex-1 h-12 rounded-full text-[14px] font-bold shadow-md active:scale-95 transition disabled:opacity-50 ${confirmBtnClass}`}
          >
            {busy ? 'Please wait…' : confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
};
