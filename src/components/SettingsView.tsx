import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronRight,
  Clock,
  DownloadCloud,
  ExternalLink,
  FastForward,
  FileDown,
  GripVertical,
  Info,
  Lock,
  Moon,
  PlayCircle,
  Share2,
  Shield,
  Sparkles,
  Star,
  Trash2,
  Users,
  Volume2,
} from 'lucide-react';
import {
  COMPANY_NAME,
  COPYRIGHT_LINE,
  IS_PLAY_BUILD,
  PLAY_STORE_URL,
} from '../config/legal';
import {
  getAlarmPermissionNotice,
  openAlarmOverlaySettings,
  triggerTestAlarmIn5Seconds,
} from '../services/reminders';
import { hapticTap } from '../utils/haptics';
import { assetUrl } from '../utils/assetUrl';
import { openExternalUrl } from '../utils/externalLinks';
import { AboutArigatoModal } from './AboutArigatoModal';
import { CloudBallMascot } from './CloudBallMascot';
import { GuideModal } from './GuideModal';
import { PrivacyPolicyModal } from './PrivacyPolicyModal';
import { ReminderTimeModal, formatReminderTimeLabel } from './ReminderTimeModal';

interface SettingsViewProps {
  demoMode: boolean;
  canUseDemoMode?: boolean;
  reminderEnabled: boolean;
  reminderTime: string;
  reminderNotice: string | null;
  hasAvailableUpdate: boolean;
  availableVersionName?: string;
  installedVersionName: string;
  highlightOtaSignal: number;
  appLockEnabled: boolean;
  onOpenAppLock: () => void;
  onCheckForUpdate: () => void;
  onToggleDemoMode: (enabled: boolean) => void;
  onChangeReminder: (enabled: boolean, time?: string) => void;
  onReplayOnboarding: () => void;
  onRequestClearAll: () => void;
  onClearReminderNotice?: () => void;
}

/**
 * Clean, spacious Settings view:
 * - "Loving Timora?" 5-star Share & Rate card sits right at the top
 * - Profile, Achievements, XP Shop & Story Share moved cleanly into the new Account tab
 */
export const SettingsView: React.FC<SettingsViewProps> = ({
  demoMode,
  canUseDemoMode = false,
  reminderEnabled,
  reminderTime,
  reminderNotice,
  hasAvailableUpdate,
  availableVersionName,
  installedVersionName,
  highlightOtaSignal,
  appLockEnabled,
  onOpenAppLock,
  onCheckForUpdate,
  onToggleDemoMode,
  onChangeReminder,
  onReplayOnboarding,
  onRequestClearAll,
  onClearReminderNotice,
}) => {
  const otaTileRef = useRef<HTMLButtonElement | null>(null);
  const mountedRef = useRef(true);
  const shareTimerRef = useRef<number | null>(null);
  const [otaHighlighted, setOtaHighlighted] = useState(false);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [showReminderPicker, setShowReminderPicker] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showAboutArigato, setShowAboutArigato] = useState(false);
  const [footerLogoFailed, setFooterLogoFailed] = useState(false);
  const [alarmTestMsg, setAlarmTestMsg] = useState<string | null>(null);
  const [showOverlayBtn, setShowOverlayBtn] = useState(false);
  const [testingAlarm, setTestingAlarm] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
    };
  }, []);

  // Automatically clear stale "Allow Full-screen notifications" warning when user returns after granting it!
  useEffect(() => {
    if (!reminderEnabled) {
      setShowOverlayBtn(false);
      setAlarmTestMsg(null);
      return;
    }
    let active = true;
    const refreshStatus = () => {
      void getAlarmPermissionNotice()
        .then((st) => {
          if (!active) return;
          if (!st.needsOverlayPermission) {
            setShowOverlayBtn(false);
            setAlarmTestMsg((prev) =>
              prev &&
              (prev.includes('Allow overlay') ||
                prev.includes('Open reminder settings') ||
                prev.includes('Full-screen'))
                ? null
                : prev
            );
            onClearReminderNotice?.();
          }
        })
        .catch(() => {});
    };
    refreshStatus();
    const onVis = () => {
      if (document.visibilityState === 'visible') refreshStatus();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', refreshStatus);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', refreshStatus);
    };
  }, [reminderEnabled, onClearReminderNotice]);

  useEffect(() => {
    if (highlightOtaSignal <= 0) return;
    let rafId = 0;
    let scrollTimer: number | null = null;
    let clearTimer: number | null = null;

    rafId = requestAnimationFrame(() => {
      scrollTimer = window.setTimeout(() => {
        otaTileRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setOtaHighlighted(true);
        clearTimer = window.setTimeout(() => setOtaHighlighted(false), 2800);
      }, 60);
    });

    return () => {
      cancelAnimationFrame(rafId);
      if (scrollTimer !== null) window.clearTimeout(scrollTimer);
      if (clearTimer !== null) window.clearTimeout(clearTimer);
    };
  }, [highlightOtaSignal]);

  const handleShareTimora = async () => {
    hapticTap();
    const text = 'I am breaking bad habits & evolving my character in Timora!';
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Timora - Break Your Habits', text, url: PLAY_STORE_URL });
        return;
      }
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${text} ${PLAY_STORE_URL}`);
        if (!mountedRef.current) return;
        setShareMsg('Share link copied!');
        if (shareTimerRef.current !== null) {
          window.clearTimeout(shareTimerRef.current);
        }
        shareTimerRef.current = window.setTimeout(() => {
          shareTimerRef.current = null;
          if (mountedRef.current) setShareMsg(null);
        }, 2200);
      }
    } catch {
      // User cancelled share dialog
    }
  };

  return (
    <div className="px-4 pb-32 pt-2 space-y-4">
      {/* Top Card: Loving Timora? 5-Star Support, Share & Rate */}
      <div className="rounded-[26px] bg-gradient-to-r from-[#FFFDF2] via-[#FFFFFF] to-[#FFF7ED] border border-amber-200/80 p-4 shadow-card space-y-3">
        <div className="flex items-center gap-3">
          <CloudBallMascot variant="rateUs" size={74} />
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
              Timora • v{installedVersionName}
            </p>
            <p className="text-[15.5px] font-bold text-[#171717] mt-0.5">
              Loving Timora?
            </p>
            <p className="text-[12px] text-neutral-600 mt-0.5 leading-snug">
              Every clean day builds real strength. Share Timora with a friend on the same journey!
            </p>
            <div className="mt-1.5 inline-flex items-center gap-1 text-amber-500">
              {[0, 1, 2, 3, 4].map((i) => (
                <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleShareTimora()}
            className="flex-1 h-10 rounded-full bg-[#171717] text-white text-[12.5px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Share2 className="w-3.5 h-3.5" />
            {shareMsg || 'Share Timora'}
          </button>
          <a
            href={PLAY_STORE_URL}
            onClick={(e) => {
              e.preventDefault();
              hapticTap();
              void openExternalUrl(PLAY_STORE_URL);
            }}
            className="flex-1 h-10 rounded-full bg-white border border-amber-300 text-amber-900 text-[12.5px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
            Rate App
          </a>
        </div>
      </div>

      {/* Daily Reminder Card */}
      <div className="rounded-[26px] bg-gradient-to-r from-[#FFFBEB] via-[#FFFFFF] to-[#EFF8FF] border border-amber-200/70 p-4 shadow-card flex items-center gap-3">
        <CloudBallMascot variant="reminder" size={74} staticPose={!reminderEnabled} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[14.5px] font-bold text-[#171717]">Daily Reminder</p>
            <button
              type="button"
              role="switch"
              aria-checked={reminderEnabled}
              aria-label="Enable daily reminder"
              onClick={() => {
                hapticTap();
                onChangeReminder(!reminderEnabled);
              }}
              className={`w-12 h-7 rounded-full p-0.5 transition-colors shrink-0 ${
                reminderEnabled ? 'bg-[#62DC87]' : 'bg-neutral-300'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full bg-white shadow transition-transform ${
                  reminderEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          <p className="text-[11.5px] text-neutral-600 mt-0.5">
            Gentle check-in nudge to protect your streak.
          </p>
          {reminderEnabled && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-label={`Change daily reminder time, currently ${formatReminderTimeLabel(reminderTime)}`}
                onClick={() => {
                  hapticTap();
                  setShowReminderPicker(true);
                }}
                className="h-10 inline-flex items-center gap-1.5 bg-white border border-amber-200/90 hover:border-amber-300 rounded-full px-3.5 shadow-sm active:scale-95 transition"
              >
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span className="text-[12px] font-bold text-[#171717] tabular-nums">
                  {formatReminderTimeLabel(reminderTime)}
                </span>
                <ChevronRight className="w-3 h-3 text-neutral-400" />
              </button>

              {!IS_PLAY_BUILD && (
                <button
                  type="button"
                  disabled={testingAlarm}
                  onClick={async () => {
                    if (testingAlarm) return;
                    hapticTap();
                    setTestingAlarm(true);
                    try {
                      const res = await triggerTestAlarmIn5Seconds();
                      if (!mountedRef.current) return;
                      setAlarmTestMsg(res.message);
                      setShowOverlayBtn(Boolean(res.needsOverlayPermission));
                    } catch {
                      if (!mountedRef.current) return;
                      setAlarmTestMsg('Could not schedule test alarm. Please try again.');
                    } finally {
                      if (mountedRef.current) setTestingAlarm(false);
                    }
                  }}
                  className="h-10 inline-flex items-center gap-1 bg-[#171717] text-white rounded-full px-3.5 text-[11.5px] font-bold shadow-sm active:scale-95 transition disabled:opacity-60"
                >
                  {testingAlarm ? 'Setting…' : 'Test 5s'}
                </button>
              )}
            </div>
          )}
          {(alarmTestMsg || reminderNotice) && (
            <div className="mt-2 space-y-1.5">
              <p className="text-[11px] font-semibold text-amber-800 leading-snug">
                {alarmTestMsg || reminderNotice}
              </p>
              {!IS_PLAY_BUILD &&
                (showOverlayBtn ||
                  Boolean(reminderNotice?.toLowerCase().includes('full-screen')) ||
                  Boolean(reminderNotice?.toLowerCase().includes('alarms & reminders'))) && (
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap();
                      void openAlarmOverlaySettings();
                    }}
                    className="h-9 px-3.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[11.5px] font-bold active:scale-95 transition"
                  >
                    Open reminder settings
                  </button>
                )}
            </div>
          )}
        </div>
      </div>

      {/* App Controls */}
      <div className="rounded-[26px] bg-white border border-neutral-200/70 divide-y divide-neutral-100 shadow-card overflow-hidden">
        {IS_PLAY_BUILD ? (
          <a
            href={PLAY_STORE_URL}
            onClick={(e) => {
              e.preventDefault();
              hapticTap();
              void openExternalUrl(PLAY_STORE_URL);
            }}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 active:bg-neutral-50 transition"
          >
            <div className="flex items-center gap-3 text-left min-w-0">
              <span className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <DownloadCloud className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[14.5px] font-semibold text-[#171717]">App Updates</p>
                <p className="text-[12px] text-neutral-600 truncate">
                  Version {installedVersionName} • Managed via Play Store
                </p>
              </div>
            </div>
            <ExternalLink className="w-4 h-4 text-neutral-500 shrink-0" />
          </a>
        ) : (
          <button
            ref={otaTileRef}
            type="button"
            onClick={() => {
              hapticTap();
              onCheckForUpdate();
            }}
            className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 transition-all duration-500 border-2 ${
              otaHighlighted
                ? 'border-emerald-400 bg-emerald-50/90'
                : 'border-transparent active:bg-neutral-50'
            }`}
          >
            <div className="flex items-center gap-3 text-left min-w-0">
              <span className="relative w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <DownloadCloud className="w-5 h-5" />
                {hasAvailableUpdate && (
                  <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white animate-pulse" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-[14.5px] font-semibold text-[#171717]">
                  {hasAvailableUpdate && availableVersionName
                    ? `Update Available • v${availableVersionName}`
                    : 'App Updates'}
                </p>
                <p className="text-[12px] text-neutral-600 truncate">
                  {hasAvailableUpdate
                    ? 'Tap to view changes & install'
                    : `Version ${installedVersionName} • Tap to check`}
                </p>
              </div>
            </div>
            <span
              className={`text-[11.5px] font-bold shrink-0 px-2.5 py-1 rounded-full ${
                hasAvailableUpdate
                  ? 'bg-emerald-500 text-white'
                  : 'text-neutral-600'
              }`}
            >
              {hasAvailableUpdate ? 'Update' : 'Check'}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            hapticTap();
            onOpenAppLock();
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 active:bg-neutral-50 transition"
        >
          <div className="flex items-center gap-3 text-left min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[14.5px] font-semibold text-[#171717]">
                App Lock
              </p>
              <p className="text-[12px] text-neutral-600 truncate">
                {appLockEnabled
                  ? 'Protected with PIN / Biometrics'
                  : 'Fingerprint, Face or 4-digit PIN'}
              </p>
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0 ${
              appLockEnabled
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-neutral-100 text-neutral-500'
            }`}
          >
            {appLockEnabled ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            hapticTap();
            onReplayOnboarding();
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 active:bg-neutral-50 transition"
        >
          <div className="flex items-center gap-3 text-left">
            <span className="w-10 h-10 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center">
              <PlayCircle className="w-5 h-5" />
            </span>
            <div>
              <p className="text-[14.5px] font-semibold text-[#171717]">
                Replay Intro Story
              </p>
              <p className="text-[12px] text-neutral-600">
                Line-draw animation & anime quotes
              </p>
            </div>
          </div>
          <span className="text-[12px] font-bold text-neutral-500">Play</span>
        </button>

        {canUseDemoMode && (
          <div className="w-full px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-left">
              <span className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
                <FastForward className="w-5 h-5" />
              </span>
              <div>
                <p className="text-[14.5px] font-semibold text-[#171717]">
                  Demo +1 Day Tester
                </p>
                <p className="text-[12px] text-neutral-600">
                  Admin only • Opens isolated test workspace
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={demoMode}
              aria-label="Enable demo +1 day tester"
              onClick={() => {
                hapticTap();
                onToggleDemoMode(!demoMode);
              }}
              className={`w-12 h-7 rounded-full p-0.5 transition-colors shrink-0 ${
                demoMode ? 'bg-[#62DC87]' : 'bg-neutral-300'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full bg-white shadow transition-transform ${
                  demoMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            hapticTap();
            onRequestClearAll();
          }}
          className="w-full px-4 py-3.5 flex items-center gap-3 text-left active:bg-neutral-50 transition"
        >
          <span className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
            <Trash2 className="w-5 h-5" />
          </span>
          <div>
            <p className="text-[14.5px] font-semibold text-rose-700">
              Clear All Habits
            </p>
            <p className="text-[12px] text-neutral-600">
              {demoMode
                ? 'Clear only sandbox demo habits'
                : 'Reset habits & start fresh from onboarding'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            hapticTap();
            setShowGuide(true);
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 active:bg-neutral-50 transition"
        >
          <div className="flex items-center gap-3 text-left">
            <span className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </span>
            <div>
              <p className="text-[14.5px] font-semibold text-[#171717]">Guide</p>
              <p className="text-[12px] text-neutral-600">
                Milestones (7d → 365d) & evolution stages
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => {
            hapticTap();
            setShowPrivacyModal(true);
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 active:bg-neutral-50 transition"
        >
          <div className="flex items-center gap-3 text-left">
            <span className="w-10 h-10 rounded-2xl bg-neutral-100 text-neutral-700 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </span>
            <div>
              <p className="text-[14.5px] font-semibold text-[#171717]">
                Privacy Policy
              </p>
              <p className="text-[12px] text-neutral-600">
                How your data is stored & protected
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
        </button>
      </div>

      {/* Coming soon feature card (#21, #23, #24, #29, #30) */}
      <div className="rounded-[26px] bg-white border border-neutral-200/70 p-4 shadow-card space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[14.5px] font-bold text-[#171717]">
              Coming soon feature
            </p>
            <p className="text-[11.5px] text-neutral-500">
              Planned upgrades arriving in upcoming updates
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-violet-50 border border-violet-200/80 text-violet-700 text-[10px] font-extrabold uppercase tracking-wider shrink-0">
            Roadmap
          </span>
        </div>

        <div className="divide-y divide-neutral-100">
          {[
            {
              icon: Moon,
              tone: 'bg-slate-100 text-slate-700',
              title: 'True Dark Mode & OLED Theme',
              desc: 'AMOLED black night theme',
            },
            {
              icon: Volume2,
              tone: 'bg-amber-50 text-amber-700',
              title: 'Sound Effects & Haptic Packs',
              desc: 'Zen chimes, clicks & level-up chords',
            },
            {
              icon: GripVertical,
              tone: 'bg-sky-50 text-sky-700',
              title: 'Drag-to-Reorder & Habit Groups',
              desc: 'Custom priority order & category folders',
            },
            {
              icon: Users,
              tone: 'bg-rose-50 text-rose-700',
              title: 'Private Friend Challenge Rooms',
              desc: '2–5 friend 7d/30d streak challenges',
            },
            {
              icon: FileDown,
              tone: 'bg-emerald-50 text-emerald-700',
              title: 'Backup & Report Export',
              desc: 'Download full history as JSON, CSV or PDF',
            },
          ].map(({ icon: Icon, tone, title, desc }) => (
            <div
              key={title}
              className="py-2.5 first:pt-1 last:pb-0 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${tone}`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#171717] truncate">
                    {title}
                  </p>
                  <p className="text-[11px] text-neutral-500 truncate">{desc}</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-neutral-100 border border-neutral-200/70 text-[9.5px] font-extrabold uppercase tracking-wider text-neutral-500 shrink-0">
                Soon
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Arigato Labs Studio Footer */}
      <div className="pt-3 border-t border-neutral-200/70 flex flex-col items-center">
        <button
          type="button"
          onClick={() => {
            hapticTap();
            setShowAboutArigato(true);
          }}
          className="px-4 py-2 rounded-[14px] hover:bg-neutral-100/80 active:scale-95 transition flex flex-col items-center gap-0.5"
        >
          <span className="inline-flex items-center gap-1.5">
            {!footerLogoFailed ? (
              <img
                src={assetUrl('branding/arigato-single-logo.png')}
                alt={COMPANY_NAME}
                width={18}
                height={18}
                className="w-[18px] h-[18px] object-contain"
                onError={() => setFooterLogoFailed(true)}
              />
            ) : (
              <Sparkles className="w-4 h-4 text-rose-500" />
            )}
            <span className="text-[13px] font-extrabold text-[#171717]">
              {COMPANY_NAME}
            </span>
            <Info className="w-3.5 h-3.5 text-neutral-500" />
          </span>
          <span className="text-[11px] font-medium text-neutral-500">
            {COPYRIGHT_LINE}
          </span>
        </button>
      </div>

      <ReminderTimeModal
        open={showReminderPicker}
        value={reminderTime}
        onClose={() => setShowReminderPicker(false)}
        onSave={(nextTime) => onChangeReminder(true, nextTime)}
      />

      <GuideModal open={showGuide} onClose={() => setShowGuide(false)} />

      <PrivacyPolicyModal
        open={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
      />

      <AboutArigatoModal
        open={showAboutArigato}
        onClose={() => setShowAboutArigato(false)}
      />
    </div>
  );
};
