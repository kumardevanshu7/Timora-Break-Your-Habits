import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Cloud,
  DownloadCloud,
  ExternalLink,
  FastForward,
  LogIn,
  LogOut,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Share2,
  Shield,
  Sparkles,
  Star,
  Trash2,
  UserX,
  Zap,
} from 'lucide-react';
import { EVOLUTION_STAGES, type CharacterGender } from '../config/evolution';
import { IS_PLAY_BUILD, PLAY_STORE_URL, PRIVACY_POLICY_URL } from '../config/legal';
import { LEVEL_STAGES } from '../config/levels';
import type { OverallLevelStatus } from '../config/overallLevels';
import type { FirebaseUser } from '../services/firebase';
import type { UserProfile } from '../store/useTimoraStore';
import { CloudBallMascot } from './CloudBallMascot';
import { EvolutionCharacter } from './EvolutionCharacter';
import { hapticTap } from '../utils/haptics';

interface SettingsViewProps {
  userProfile: UserProfile | null;
  overallStatus: OverallLevelStatus;
  demoMode: boolean;
  reminderEnabled: boolean;
  reminderTime: string;
  reminderNotice: string | null;
  hasAvailableUpdate: boolean;
  availableVersionName?: string;
  installedVersionName: string;
  highlightOtaSignal: number;
  authUser: FirebaseUser | null;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  lastSyncedLabel: string | null;
  onOpenEvolution: () => void;
  onSelectGender: (gender: CharacterGender) => void;
  onOpenAuth: () => void;
  onSyncNow: () => void;
  onRequestSignOut: () => void;
  onRequestDeleteAccount: () => void;
  onCheckForUpdate: () => void;
  onToggleDemoMode: (enabled: boolean) => void;
  onChangeReminder: (enabled: boolean, time?: string) => void;
  onReplayOnboarding: () => void;
  onRequestResetSamples: () => void;
  onRequestClearAll: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  userProfile,
  overallStatus,
  demoMode,
  reminderEnabled,
  reminderTime,
  reminderNotice,
  hasAvailableUpdate,
  availableVersionName,
  installedVersionName,
  highlightOtaSignal,
  authUser,
  syncStatus,
  lastSyncedLabel,
  onOpenEvolution,
  onSelectGender,
  onOpenAuth,
  onSyncNow,
  onRequestSignOut,
  onRequestDeleteAccount,
  onCheckForUpdate,
  onToggleDemoMode,
  onChangeReminder,
  onReplayOnboarding,
  onRequestResetSamples,
  onRequestClearAll,
}) => {
  const otaTileRef = useRef<HTMLButtonElement | null>(null);
  const [otaHighlighted, setOtaHighlighted] = useState(false);
  const [shareMsg, setShareMsg] = useState<string | null>(null);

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

  const gender: CharacterGender = userProfile?.gender ?? 'boy';
  const evo = overallStatus.evolution;
  const evoTitle = gender === 'girl' ? evo.girlTitle : evo.boyTitle;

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
        setShareMsg('Share link copied!');
        window.setTimeout(() => setShareMsg(null), 2200);
      }
    } catch {
      // User cancelled share dialog
    }
  };

  return (
    <div className="px-4 pb-32 pt-2 space-y-4">
      {/* Brand + Live Character Hero Card */}
      <div
        className={`rounded-[26px] border p-4 shadow-card space-y-3 ${evo.cardBgClass} ${evo.cardBorderClass}`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-600">
              Arigato Labs • v{installedVersionName}
            </p>
            <h2 className="font-serif text-[28px] leading-tight text-[#171717]">Timora</h2>
            <p className="text-[12.5px] font-semibold text-neutral-700 mt-0.5 truncate">
              {userProfile?.name || 'Champion'}
              {typeof userProfile?.age === 'number' ? ` • ${userProfile.age} yrs` : ''}
            </p>
            <p className="text-[11.5px] text-neutral-600 truncate">
              Lv {overallStatus.level}/100 • {evo.label} ({evoTitle})
            </p>
          </div>
          <div className="shrink-0">
            <EvolutionCharacter stage={evo} gender={gender} size={94} />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2.5 pt-1">
          <div className="inline-flex rounded-full p-0.5 bg-white/90 border border-black/10 shrink-0">
            {(['boy', 'girl'] as CharacterGender[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  hapticTap();
                  onSelectGender(g);
                }}
                className={`px-3.5 py-1.5 rounded-full text-[11px] font-extrabold transition ${
                  gender === g ? 'bg-[#171717] text-white' : 'text-neutral-600'
                }`}
              >
                {g === 'boy' ? 'Boy' : 'Girl'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              hapticTap();
              onOpenEvolution();
            }}
            className="flex-1 h-9 px-3 rounded-full bg-white/95 border border-black/10 flex items-center justify-center gap-1 text-[11.5px] font-extrabold text-[#171717] active:scale-[0.98] transition"
          >
            <span className="truncate">Evolution Path & Preview</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>

      {/* Account & Cloud Backup Card */}
      <div className="rounded-[26px] bg-white border border-neutral-200/70 p-4 shadow-card">
        {authUser ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              {authUser.photoURL ? (
                <img
                  src={authUser.photoURL}
                  alt={authUser.displayName ?? 'Account'}
                  className="w-11 h-11 rounded-full object-cover border border-neutral-200"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-sky-100 text-sky-700 font-bold flex items-center justify-center">
                  {(authUser.displayName || authUser.email || 'T')[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[14.5px] font-bold text-[#171717] truncate">
                  {authUser.displayName || 'Timora Member'}
                </p>
                <p className="text-[11.5px] text-neutral-600 truncate">
                  {authUser.email}
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold shrink-0 ${
                  syncStatus === 'syncing'
                    ? 'bg-sky-100 text-sky-700'
                    : syncStatus === 'error'
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {syncStatus === 'syncing'
                  ? 'Syncing…'
                  : syncStatus === 'error'
                    ? 'Retry'
                    : 'Backed up'}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-600">
              <span className="inline-flex items-center gap-1">
                <Cloud className="w-3.5 h-3.5" />
                {lastSyncedLabel ? `Last synced ${lastSyncedLabel}` : 'Cloud sync enabled'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    onSyncNow();
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#F4F9FF] text-sky-700 font-bold inline-flex items-center gap-1 active:scale-95 transition"
                >
                  <RefreshCw className={`w-3 h-3 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  Sync
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    onRequestSignOut();
                  }}
                  className="px-3 py-1.5 rounded-full bg-neutral-100 text-neutral-700 font-bold inline-flex items-center gap-1 active:scale-95 transition"
                >
                  <LogOut className="w-3 h-3" />
                  Sign out
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-neutral-100 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  onRequestDeleteAccount();
                }}
                className="text-[11.5px] font-semibold text-rose-600 hover:text-rose-700 inline-flex items-center gap-1 py-1"
              >
                <UserX className="w-3.5 h-3.5" />
                Delete Account & Cloud Data
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[14.5px] font-bold text-[#171717]">
                Back up your habits
              </p>
              <p className="text-[12px] text-neutral-600 mt-0.5">
                Sign in with Google or Email to save streaks safely in the cloud.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                hapticTap();
                onOpenAuth();
              }}
              className="shrink-0 h-10 px-4 rounded-full bg-[#171717] text-white text-[12.5px] font-bold flex items-center gap-1.5 active:scale-95 transition"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign in
            </button>
          </div>
        )}
      </div>

      {/* Daily Reminder Card (Real @capacitor/local-notifications!) */}
      <div className="rounded-[26px] bg-gradient-to-r from-[#FFFBEB] via-[#FFFFFF] to-[#EFF8FF] border border-amber-200/70 p-4 shadow-card flex items-center gap-3">
        <CloudBallMascot variant="reminder" size={76} staticPose={!reminderEnabled} />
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
            <div className="mt-2 inline-flex items-center gap-2 bg-white border border-neutral-200 rounded-full px-3 py-1">
              <span className="text-[11px] font-bold text-neutral-600">Time</span>
              <input
                type="time"
                aria-label="Daily reminder time"
                value={reminderTime}
                onChange={(e) => onChangeReminder(true, e.target.value)}
                className="text-[12.5px] font-bold text-[#171717] bg-transparent focus:outline-none"
              />
            </div>
          )}
          {reminderNotice && (
            <p className="mt-1.5 text-[11px] font-semibold text-amber-800 leading-snug">
              {reminderNotice}
            </p>
          )}
        </div>
      </div>

      {/* App Controls */}
      <div className="rounded-[26px] bg-white border border-neutral-200/70 divide-y divide-neutral-100 shadow-card overflow-hidden">
        {IS_PLAY_BUILD ? (
          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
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
                Test 7→150d forms & Lv 1→100 evolutions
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

        <button
          type="button"
          onClick={() => {
            hapticTap();
            onRequestResetSamples();
          }}
          className="w-full px-4 py-3.5 flex items-center gap-3 text-left active:bg-neutral-50 transition"
        >
          <span className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <RotateCcw className="w-5 h-5" />
          </span>
          <div>
            <p className="text-[14.5px] font-semibold text-[#171717]">
              Restore Sample Habits
            </p>
            <p className="text-[12px] text-neutral-600">
              Loads sample bars at 0d, 5d, 7d, 10d, 15d & 49d
            </p>
          </div>
        </button>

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
              Start fresh with an empty list
            </p>
          </div>
        </button>

        <a
          href={PRIVACY_POLICY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 active:bg-neutral-50 transition"
        >
          <div className="flex items-center gap-3 text-left">
            <span className="w-10 h-10 rounded-2xl bg-neutral-100 text-neutral-700 flex items-center justify-center">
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
          <ExternalLink className="w-4 h-4 text-neutral-500 shrink-0" />
        </a>
      </div>

      {/* Compact Level Ladders Summary */}
      <div className="rounded-[26px] bg-white border border-neutral-200/70 p-4 shadow-card space-y-3">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <h3 className="text-[13.5px] font-bold text-[#171717]">
              Habit Bar Milestones (Same Bar Grows)
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {LEVEL_STAGES.map((s) => (
              <span
                key={s.index}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                  s.index === 7
                    ? 'saiyan-bar-gradient border-amber-400 text-amber-950'
                    : 'bg-[#F7F6F2] border-neutral-200 text-neutral-700'
                }`}
              >
                {s.shortLabel}: {s.targetDays}d
              </span>
            ))}
          </div>
        </div>
        <div className="pt-2 border-t border-neutral-100">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-sky-500" />
            <h3 className="text-[13.5px] font-bold text-[#171717]">
              Character Evolution (Lv 1 → 100)
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {EVOLUTION_STAGES.map((s) => (
              <span
                key={s.stage}
                className="px-2.5 py-1 rounded-full text-[11px] font-bold border border-transparent"
                style={{
                  backgroundColor: s.badgeBg,
                  color: s.badgeText,
                }}
              >
                Lv {s.minLevel}: {s.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Support / Share & Rate Card */}
      <div className="rounded-[26px] bg-gradient-to-r from-[#FFFDF2] via-[#FFFFFF] to-[#FFF7ED] border border-amber-200/80 p-4 shadow-card space-y-3">
        <div className="flex items-center gap-3">
          <CloudBallMascot variant="rateUs" size={74} />
          <div className="flex-1 min-w-0">
            <p className="text-[14.5px] font-bold text-[#171717]">Loving Timora?</p>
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
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 h-10 rounded-full bg-white border border-amber-300 text-amber-900 text-[12.5px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
            Rate App
          </a>
        </div>
      </div>
    </div>
  );
};
