import React, { useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
import { useModalEffects } from '../hooks/useModalEffects';
import { hapticTap } from '../utils/haptics';
import { ModernWheelClock } from './ModernTimePicker';

interface ReminderTimeModalProps {
  open: boolean;
  /** 24-hour "HH:mm" string */
  value: string;
  onClose: () => void;
  onSave: (timeHHmm: string) => void;
}

const PRESETS = [
  { label: '7:00 AM', value: '07:00' },
  { label: '9:00 AM', value: '09:00' },
  { label: '8:30 PM', value: '20:30' },
  { label: '10:00 PM', value: '22:00' },
];

function parseHHmm(val: string): { hour24: number; minute: number } {
  const [hStr, mStr] = (val || '20:30').split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  return {
    hour24: Number.isFinite(h) && h >= 0 && h <= 23 ? Math.floor(h) : 20,
    minute: Number.isFinite(m) && m >= 0 && m <= 59 ? Math.floor(m) : 30,
  };
}

export function formatReminderTimeLabel(val: string): string {
  const { hour24, minute } = parseHHmm(val);
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${h12}:${String(minute).padStart(2, '0')} ${period}`;
}

export const ReminderTimeModal: React.FC<ReminderTimeModalProps> = ({
  open,
  value,
  onClose,
  onSave,
}) => {
  const [hour24, setHour24] = useState(() => parseHHmm(value).hour24);
  const [minute, setMinute] = useState(() => parseHHmm(value).minute);

  useEffect(() => {
    if (!open) return;
    const parsed = parseHHmm(value);
    setHour24(parsed.hour24);
    setMinute(parsed.minute);
  }, [open, value]);

  useModalEffects(open, onClose);

  if (!open) return null;

  const hhmm = `${String(hour24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

  return (
    <div
      className="fixed inset-0 z-[80] bg-neutral-950/40 backdrop-blur-sm flex items-center justify-center p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Set daily reminder time"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[352px] rounded-[28px] bg-[#FAF9F6] border border-neutral-200/80 p-5 shadow-2xl animate-fade-pop space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-[17px] font-bold text-[#171717] leading-tight">
                Reminder time
              </h3>
              <p className="text-[11.5px] font-medium text-neutral-500">
                Daily check-in at {formatReminderTimeLabel(hhmm)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reminder time picker"
            className="w-10 h-10 -mr-1.5 rounded-full flex items-center justify-center active:scale-95 transition"
          >
            <span className="w-8 h-8 rounded-full bg-white border border-neutral-200 flex items-center justify-center">
              <X className="w-4 h-4 text-neutral-600" />
            </span>
          </button>
        </div>

        {/* Quick minimal presets */}
        <div className="grid grid-cols-4 gap-1.5">
          {PRESETS.map((p) => {
            const active = hhmm === p.value;
            return (
              <button
                key={p.value}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  hapticTap();
                  const parsed = parseHHmm(p.value);
                  setHour24(parsed.hour24);
                  setMinute(parsed.minute);
                }}
                className={`h-10 rounded-full text-[10.5px] font-bold transition active:scale-95 ${
                  active
                    ? 'bg-[#171717] text-white'
                    : 'bg-white border border-neutral-200/80 text-neutral-600'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Smooth Timora-themed Wheel Picker */}
        <ModernWheelClock
          hour24={hour24}
          minute={minute}
          onChange={({ hour24: nextH, minute: nextM }) => {
            setHour24(nextH);
            setMinute(nextM);
          }}
        />

        <div className="flex items-center gap-2.5 pt-0.5">
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onClose();
            }}
            className="flex-1 h-11 rounded-full bg-white border border-neutral-200 text-[13.5px] font-bold text-neutral-700 active:scale-95 transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onSave(hhmm);
              onClose();
            }}
            className="flex-1 h-11 rounded-full bg-[#171717] text-white text-[13.5px] font-bold shadow-md active:scale-95 transition"
          >
            Save time
          </button>
        </div>
      </div>
    </div>
  );
};
