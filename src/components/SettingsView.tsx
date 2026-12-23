import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  ChevronRight,
  Clock,
  Cloud,
  DownloadCloud,
  ExternalLink,
  FastForward,
  FileDown,
  GripVertical,
  Info,
  Lock,
  LogIn,
  LogOut,
  Moon,
  Pencil,
  PlayCircle,
  RefreshCw,
  Share2,
  Shield,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Users,
  UserX,
  Volume2,
} from 'lucide-react';
import type { AchievementStatus } from '../config/achievements';
import { getShopCardById, getShopTitleById } from '../config/xpShop';
import { GreetingTicketCard } from './GreetingTicketCard';
import { SPLINE_THEMES, SplineStoryCard } from './SplineStoryCard';
import type { CharacterGender } from '../config/evolution';
import {
  COMPANY_NAME,
  COPYRIGHT_LINE,
  IS_PLAY_BUILD,
  PLAY_STORE_URL,
} from '../config/legal';
import type { OverallLevelStatus } from '../config/overallLevels';
import type { FirebaseUser } from '../services/firebase';
import type { UserProfile } from '../store/useTimoraStore';
import { AboutArigatoModal } from './AboutArigatoModal';
import { CloudBallMascot } from './CloudBallMascot';
import { EvolutionCharacter } from './EvolutionCharacter';
import { GuideModal } from './GuideModal';
import { PrivacyPolicyModal } from './PrivacyPolicyModal';
import { ReminderTimeModal, formatReminderTimeLabel } from './ReminderTimeModal';
import {
  openAlarmOverlaySettings,
  triggerTestAlarmIn5Seconds,
} from '../services/reminders';
import { hapticTap } from '../utils/haptics';

interface SettingsViewProps {
  userProfile: UserProfile | null;
  overallStatus: OverallLevelStatus;
  demoMode: boolean;
  canUseDemoMode?: boolean;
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
  achievementsUnlocked: number;
  achievementsTotal: number;
  unlockedBadges: AchievementStatus[];
  featuredBadge: AchievementStatus | null;
  spendableXp: number;
  equippedCardId: string;
  equippedTitleId: string;
  appLockEnabled: boolean;
  onOpenAchievements: () => void;
  onOpenXpShop: () => void;
  onOpenShareStory: () => void;
  onOpenAppLock: () => void;
  onOpenEvolution: () => void;
  onEditProfile: () => void;
  onOpenAuth: () => void;
  onSyncNow: () => void;
  onRequestSignOut: () => void;
  onRequestDeleteAccount: () => void;
  onCheckForUpdate: () => void;
  onToggleDemoMode: (enabled: boolean) => void;
  onChangeReminder: (enabled: boolean, time?: string) => void;
  onReplayOnboarding: () => void;
  onRequestClearAll: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  userProfile,
  overallStatus,
  demoMode,
  canUseDemoMode = false,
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
  achievementsUnlocked,
  achievementsTotal,
  unlockedBadges,
  featuredBadge,
  spendableXp,
  equippedCardId,
  equippedTitleId,
  appLockEnabled,
  onOpenAchievements,
  onOpenXpShop,
  onOpenShareStory,
  onOpenAppLock,
  onOpenEvolution,
  onEditProfile,
  onOpenAuth,
  onSyncNow,
  onRequestSignOut,
  onRequestDeleteAccount,
  onCheckForUpdate,
  onToggleDemoMode,
  onChangeReminder,
  onReplayOnboarding,
  onRequestClearAll,
}) => {
  const otaTileRef = useRef<HTMLButtonElement | null>(null);
  const [otaHighlighted, setOtaHighlighted] = useState(false);
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [showReminderPicker, setShowReminderPicker] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showAboutArigato, setShowAboutArigato] = useState(false);
  const [footerLogoFailed, setFooterLogoFailed] = useState(false);
  const [alarmTestMsg, setAlarmTestMsg] = useState<string | null>(null);
  const [showOverlayBtn, setShowOverlayBtn] = useState(false);
  const [previewGender, setPreviewGender] = useState<CharacterGender | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [authUser?.photoURL]);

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

  const chosenGender: CharacterGender = userProfile?.gender ?? 'boy';
  useEffect(() => {
    setPreviewGender(null);
  }, [chosenGender]);
  const shownGender: CharacterGender = previewGender ?? chosenGender;
  const isPreviewingOther = shownGender !== chosenGender;
  const evo = overallStatus.evolution;
  const evoTitle = shownGender === 'girl' ? evo.girlTitle : evo.boyTitle;
  const equippedCard = getShopCardById(equippedCardId);
  const equippedTitle = getShopTitleById(equippedTitleId);
  const achievementPct = Math.round(
    (achievementsUnlocked / Math.max(1, achievementsTotal)) * 100
  );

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
            <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
              <p className="text-[12.5px] font-semibold text-neutral-700 truncate">
                {userProfile?.name || 'Champion'}
                {typeof userProfile?.age === 'number' ? ` • ${userProfile.age} yrs` : ''}
              </p>
              <button
                type="button"
                aria-label="Edit profile"
                onClick={() => {
                  hapticTap();
                  onEditProfile();
                }}
                className="w-6 h-6 rounded-full bg-white/90 border border-black/10 flex items-center justify-center shrink-0 active:scale-90 transition"
              >
                <Pencil className="w-3 h-3 text-neutral-700" />
              </button>
            </div>
            <p className="text-[11.5px] text-neutral-600 truncate">
              Lv {overallStatus.level}/100 • {evo.label} ({evoTitle})
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border"
                style={{
                  backgroundColor: equippedTitle.badgeBg,
                  color: equippedTitle.badgeText,
                  borderColor: equippedTitle.borderColor,
                }}
              >
                <Award className="w-2.5 h-2.5" />
                {equippedTitle.name}
              </span>
              {featuredBadge && (
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    onOpenAchievements();
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold text-white active:scale-95 transition"
                  style={{ backgroundColor: featuredBadge.accent }}
                >
                  <Trophy className="w-2.5 h-2.5" />
                  {featuredBadge.title}
                </button>
              )}
            </div>
            {isPreviewingOther && (
              <p className="mt-1 inline-flex items-center px-2 py-0.5 rounded-full bg-white/90 border border-black/10 text-[10px] font-bold text-neutral-700">
                Previewing {shownGender === 'girl' ? 'Girl' : 'Boy'} • Chosen:{' '}
                {chosenGender === 'girl' ? 'Girl' : 'Boy'}
              </p>
            )}
          </div>
          <div className="shrink-0">
            <EvolutionCharacter stage={evo} gender={shownGender} size={94} />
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
                  setPreviewGender(g === chosenGender ? null : g);
                }}
                className={`px-3.5 py-1.5 rounded-full text-[11px] font-extrabold transition ${
                  shownGender === g ? 'bg-[#171717] text-white' : 'text-neutral-600'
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

        {/* Earned Profile Badges Showcase Row */}
        {unlockedBadges.length > 0 && (
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onOpenAchievements();
            }}
            className="w-full pt-2.5 border-t border-black/[0.06] flex items-center justify-between gap-2 text-left active:opacity-80 transition"
          >
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {unlockedBadges.slice(0, 4).map((b) => (
                <span
                  key={b.id}
                  title={b.title}
                  className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-white shadow-sm"
                  style={{ backgroundColor: b.accent }}
                >
                  <Trophy className="w-3.5 h-3.5" />
                </span>
              ))}
              {unlockedBadges.length > 4 && (
                <span className="shrink-0 px-2 h-7 rounded-full bg-white/90 border border-black/10 text-[10.5px] font-extrabold text-neutral-700 inline-flex items-center tabular-nums">
                  +{unlockedBadges.length - 4}
                </span>
              )}
            </div>
            <span className="shrink-0 text-[10.5px] font-bold text-neutral-600 inline-flex items-center gap-0.5">
              {unlockedBadges.length}/{achievementsTotal} badges
              <ChevronRight className="w-3 h-3" />
            </span>
          </button>
        )}
      </div>

      {/* 40 Achievements Badges Wall Shortcut Card */}
      <button
        type="button"
        onClick={() => {
          hapticTap();
          onOpenAchievements();
        }}
        className="w-full rounded-[24px] bg-gradient-to-r from-[#FFFBEB] via-white to-[#FFF7ED] border border-amber-200/80 p-3.5 shadow-card flex items-center gap-3 text-left active:scale-[0.985] transition"
      >
        <span className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
          <Trophy className="w-5 h-5" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[14.5px] font-bold text-[#171717]">
              Achievements
            </p>
            <span className="text-[11.5px] font-extrabold text-amber-800 tabular-nums shrink-0">
              {achievementsUnlocked} / {achievementsTotal}
            </span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-amber-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-500"
              style={{ width: `${Math.max(achievementsUnlocked > 0 ? 5 : 0, achievementPct)}%` }}
            />
          </div>
          <p className="mt-1 text-[11px] text-neutral-600">
            Streaks, forms, grit & XP badges wall
          </p>
        </div>
        <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
      </button>

      {/* Milestone Story Card Shortcut (#18 — Pic-1 Dark & Lime Spline Card) */}
      <button
        type="button"
        onClick={() => {
          hapticTap();
          onOpenShareStory();
        }}
        className="w-full rounded-[26px] bg-[#F2F4F0] border border-neutral-200/80 p-3.5 shadow-card flex items-center justify-between gap-3 text-left active:scale-[0.985] transition"
      >
        <div className="flex-1 min-w-0 space-y-1.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-widest text-emerald-700">
            <Share2 className="w-3 h-3" />
            Share Story Card
          </span>
          <p className="font-serif text-[20px] leading-tight text-[#171717]">
            Milestone Poster
          </p>
          <p className="text-[11.5px] text-neutral-600 leading-snug">
            Save a clean 9:16 card with your growth curve & badges.
          </p>
        </div>
        <div className="w-[126px] shrink-0">
          <SplineStoryCard
            theme={SPLINE_THEMES[0]}
            heroMetric={`${overallStatus.totalCleanDays}d`}
            caption="Clean Progress"
            bottomStat={`Lv ${overallStatus.level}`}
            pillLabel="Timora"
            curveValues={[0.15, 0.25, 0.22, 0.42, 0.38, 0.62, 0.58, 0.88]}
            compact
          />
        </div>
      </button>

      {/* XP Collectible Card Shop (Pic-1 Layered Ticket Greeting Card Preview) */}
      <button
        type="button"
        onClick={() => {
          hapticTap();
          onOpenXpShop();
        }}
        className="w-full rounded-[26px] bg-[#1C1C1E] border border-white/10 p-4 shadow-[0_14px_30px_rgba(0,0,0,0.22)] flex items-center justify-between gap-3 text-left active:scale-[0.985] transition overflow-hidden"
      >
        <div className="flex-1 min-w-0 space-y-2">
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-widest text-orange-400">
            <Sparkles className="w-3 h-3" />
            XP Shop • Free
          </span>
          <div>
            <p className="font-serif text-[21px] leading-tight text-white">
              Greeting Cards
            </p>
            <p className="text-[11.5px] text-white/65 leading-snug mt-0.5">
              Unlock cards & titles with earned XP — zero real money.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="px-2.5 py-1 rounded-full bg-white/10 text-white text-[11px] font-extrabold tabular-nums">
              {spendableXp.toLocaleString()} XP
            </span>
            <span className="inline-flex items-center gap-0.5 text-[11.5px] font-bold text-orange-300">
              Open shop
              <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>
        <div className="w-[126px] shrink-0">
          <GreetingTicketCard
            theme={equippedCard}
            title={equippedCard.name}
            subtitle={userProfile?.name || 'Champion'}
            notchBg="#1C1C1E"
            stateKind="equipped"
            stateLabel="Active"
            compact
          />
        </div>
      </button>

      {/* Account & Cloud Backup Card */}
      <div className="rounded-[26px] bg-white border border-neutral-200/70 p-4 shadow-card">
        {authUser ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              {authUser.photoURL && !avatarFailed ? (
                <img
                  src={authUser.photoURL}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-11 h-11 rounded-full object-cover border border-neutral-200 shrink-0 bg-neutral-100"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-sky-100 text-sky-700 text-[16px] font-extrabold flex items-center justify-center shrink-0">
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
                Sign in with Google to save streaks safely in your private account.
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
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-label={`Change daily reminder time, currently ${formatReminderTimeLabel(reminderTime)}`}
                onClick={() => {
                  hapticTap();
                  setShowReminderPicker(true);
                }}
                className="h-8 inline-flex items-center gap-1.5 bg-white border border-amber-200/90 hover:border-amber-300 rounded-full px-3 shadow-sm active:scale-95 transition"
              >
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span className="text-[12px] font-bold text-[#171717] tabular-nums">
                  {formatReminderTimeLabel(reminderTime)}
                </span>
                <ChevronRight className="w-3 h-3 text-neutral-400" />
              </button>

              <button
                type="button"
                onClick={async () => {
                  hapticTap();
                  const res = await triggerTestAlarmIn5Seconds();
                  setAlarmTestMsg(res.message);
                  setShowOverlayBtn(Boolean(res.needsOverlayPermission));
                }}
                className="h-8 inline-flex items-center gap-1 bg-[#171717] text-white rounded-full px-3 text-[11px] font-bold shadow-sm active:scale-95 transition"
              >
                Test 5s
              </button>
            </div>
          )}
          {(alarmTestMsg || reminderNotice) && (
            <div className="mt-2 space-y-1.5">
              <p className="text-[11px] font-semibold text-amber-800 leading-snug">
                {alarmTestMsg || reminderNotice}
              </p>
              {(showOverlayBtn ||
                Boolean(reminderNotice?.toLowerCase().includes('full-screen')) ||
                Boolean(reminderNotice?.toLowerCase().includes('alarms & reminders'))) && (
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    void openAlarmOverlaySettings();
                  }}
                  className="h-7 px-3 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold active:scale-95 transition"
                >
                  Allow overlay permission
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
                  Admin only • Test 7→365d & Lv 1→100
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
              Start fresh with an empty list
            </p>
          </div>
        </button>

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
                src="/branding/arigato-single-logo.png"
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
