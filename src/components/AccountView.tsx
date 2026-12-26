import React, { useEffect, useState } from 'react';
import {
  ChevronRight,
  Cloud,
  LogIn,
  LogOut,
  Pencil,
  RefreshCw,
  Share2,
  Sparkles,
  Star,
  Trophy,
  UserX,
} from 'lucide-react';
import type { AchievementStatus } from '../config/achievements';
import type { CharacterGender } from '../config/evolution';
import type { OverallLevelStatus } from '../config/overallLevels';
import {
  getProfileGlassTheme,
  getShopCardById,
  getShopTitleById,
} from '../config/xpShop';
import type { FirebaseUser } from '../services/firebase';
import type { UserProfile } from '../store/useTimoraStore';
import { hapticTap } from '../utils/haptics';
import { EvolutionCharacter } from './EvolutionCharacter';
import { GreetingTicketCard } from './GreetingTicketCard';
import { SPLINE_THEMES, SplineStoryCard } from './SplineStoryCard';

interface AccountViewProps {
  userProfile: UserProfile | null;
  overallStatus: OverallLevelStatus;
  bestStreakDays: number;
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
  onEditProfile: () => void;
  onOpenEvolution: () => void;
  onOpenAchievements: () => void;
  onOpenXpShop: () => void;
  onOpenShareStory: () => void;
  onOpenAuth: () => void;
  onSyncNow: () => void;
  onRequestSignOut: () => void;
  onRequestDeleteAccount: () => void;
}

/**
 * Clean Account & Profile hub modeled directly after the user's Pic-1 frosted glass card:
 * - Soft luminous gradient radiates from the bottom, automatically matching the user's
 *   equipped XP Shop Greeting Card theme!
 * - Houses Profile, Cloud Account Backup, 40 Achievements, Share Story Poster, and XP Shop.
 */
export const AccountView: React.FC<AccountViewProps> = ({
  userProfile,
  overallStatus,
  bestStreakDays,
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
  onEditProfile,
  onOpenEvolution,
  onOpenAchievements,
  onOpenXpShop,
  onOpenShareStory,
  onOpenAuth,
  onSyncNow,
  onRequestSignOut,
  onRequestDeleteAccount,
}) => {
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [authUser?.photoURL]);

  const gender: CharacterGender = userProfile?.gender ?? 'boy';
  const evo = overallStatus.evolution;
  const evoTitle = gender === 'girl' ? evo.girlTitle : evo.boyTitle;
  const equippedCard = getShopCardById(equippedCardId);
  const equippedTitle = getShopTitleById(equippedTitleId);
  const glass = getProfileGlassTheme(equippedCardId);
  const achievementPct = Math.round(
    (achievementsUnlocked / Math.max(1, achievementsTotal)) * 100
  );

  return (
    <div className="px-4 pb-32 pt-2 space-y-4">
      {/* Pic-1 Frosted Glass Profile Card — dynamically tinted by equipped Greeting Card! */}
      <div
        className="rounded-[34px] p-5 border transition-all duration-500"
        style={{
          background: glass.surfaceBg,
          borderColor: glass.borderColor,
          boxShadow: `0 18px 44px ${glass.shadowColor}`,
        }}
      >
        {/* Top Row: Circular Companion Avatar + Share Button */}
        <div className="flex items-start justify-between gap-3">
          <div className="relative">
            <div
              className="w-[82px] h-[82px] rounded-full ring-4 ring-white shadow-md flex items-center justify-center overflow-hidden"
              style={{ backgroundColor: glass.avatarBg }}
            >
              <EvolutionCharacter stage={evo} gender={gender} size={76} compact />
            </div>
            <button
              type="button"
              aria-label="Edit profile"
              onClick={() => {
                hapticTap();
                onEditProfile();
              }}
              className="absolute -bottom-2.5 -right-2.5 w-11 h-11 rounded-full flex items-center justify-center active:scale-90 transition"
            >
              <span className="w-7 h-7 rounded-full bg-white border border-black/10 shadow-sm flex items-center justify-center">
                <Pencil className="w-3.5 h-3.5 text-neutral-700" />
              </span>
            </button>
          </div>

          <button
            type="button"
            aria-label="Share milestone story card"
            onClick={() => {
              hapticTap();
              onOpenShareStory();
            }}
            className="w-11 h-11 rounded-full bg-white/80 backdrop-blur-md border border-white flex items-center justify-center shadow-sm active:scale-90 transition shrink-0"
          >
            <Share2 className="w-[18px] h-[18px] text-[#171717]" />
          </button>
        </div>

        {/* Name + Subtitle + Soft Frosted Tag Pills */}
        <div className="mt-4">
          <h2 className="text-[26px] font-bold tracking-[-0.025em] text-[#171717] leading-tight truncate">
            {userProfile?.name || 'Champion'}
          </h2>
          <p className="text-[14px] font-medium text-neutral-600 mt-0.5 truncate">
            Lv {overallStatus.level}/100 • {evoTitle}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span
              className="px-3 py-1 rounded-full text-[11px] font-bold backdrop-blur-md"
              style={{ backgroundColor: glass.pillBg, color: glass.pillText }}
            >
              {equippedTitle.name}
            </span>
            {featuredBadge && (
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  onOpenAchievements();
                }}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold backdrop-blur-md active:scale-95 transition"
                style={{ backgroundColor: glass.pillBg, color: glass.pillText }}
              >
                <Trophy className="w-3 h-3" style={{ color: featuredBadge.accent }} />
                {featuredBadge.title}
              </button>
            )}
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-bold backdrop-blur-md"
              style={{ backgroundColor: glass.pillBg, color: glass.pillText }}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: glass.accentDot }}
              />
              {equippedCard.name}
            </span>
          </div>
        </div>

        {/* 3-Column Stats Row with subtle dividers (Pic 1) */}
        <div className="mt-6 grid grid-cols-3 text-center">
          <div className="px-1">
            <p className="text-[17px] font-extrabold text-[#171717] inline-flex items-center justify-center gap-1 tabular-nums leading-tight">
              <Star className="w-3.5 h-3.5 fill-[#171717] text-[#171717]" />
              {achievementsUnlocked}/{achievementsTotal}
            </p>
            <p className="text-[11px] font-medium text-neutral-600 mt-0.5">Badges</p>
          </div>
          <div className="px-1 border-x border-black/[0.07]">
            <p className="text-[17px] font-extrabold text-[#171717] tabular-nums leading-tight">
              {overallStatus.totalXp.toLocaleString()}
            </p>
            <p className="text-[11px] font-medium text-neutral-600 mt-0.5">XP Earned</p>
          </div>
          <div className="px-1">
            <p className="text-[17px] font-extrabold text-[#171717] tabular-nums leading-tight">
              {bestStreakDays}d
            </p>
            <p className="text-[11px] font-medium text-neutral-600 mt-0.5">Best Streak</p>
          </div>
        </div>

        {/* Primary Frosted Pill CTA + Round White Trophy Button (Pic 1) */}
        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onOpenEvolution();
            }}
            className="flex-1 h-[50px] rounded-full text-[14.5px] font-bold backdrop-blur-md border transition active:scale-[0.98]"
            style={{
              backgroundColor: glass.ctaBg,
              borderColor: glass.ctaBorder,
              color: glass.ctaText,
            }}
          >
            Evolution Path
          </button>
          <button
            type="button"
            aria-label="Open 40 Achievements"
            onClick={() => {
              hapticTap();
              onOpenAchievements();
            }}
            className="w-[50px] h-[50px] rounded-full bg-white shadow-[0_8px_20px_rgba(15,23,42,0.08)] flex items-center justify-center shrink-0 active:scale-90 transition"
          >
            <Trophy className="w-5 h-5 text-[#171717]" />
          </button>
        </div>
      </div>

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
              {syncStatus === 'error' ? (
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    onSyncNow();
                  }}
                  className="min-h-[32px] px-3 py-1 rounded-full text-[11px] font-bold shrink-0 bg-rose-100 text-rose-700 active:scale-95 transition"
                >
                  Retry sync
                </button>
              ) : (
                <span
                  className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold shrink-0 ${
                    syncStatus === 'syncing'
                      ? 'bg-sky-100 text-sky-700'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {syncStatus === 'syncing' ? 'Syncing…' : 'Backed up'}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-600">
              <span className="inline-flex items-center gap-1">
                <Cloud className="w-3.5 h-3.5" />
                {syncStatus === 'error'
                  ? 'Saved on device • Sync failed'
                  : lastSyncedLabel
                    ? `Last synced ${lastSyncedLabel}`
                    : 'Cloud sync enabled'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={syncStatus === 'syncing'}
                  onClick={() => {
                    hapticTap();
                    onSyncNow();
                  }}
                  className="min-h-[44px] px-3.5 rounded-full bg-[#F4F9FF] text-sky-700 font-bold inline-flex items-center gap-1.5 active:scale-95 transition disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  {syncStatus === 'syncing' ? 'Syncing' : 'Sync'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    onRequestSignOut();
                  }}
                  className="min-h-[44px] px-3.5 rounded-full bg-neutral-100 text-neutral-700 font-bold inline-flex items-center gap-1.5 active:scale-95 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </div>
            </div>

            <div className="pt-1 border-t border-neutral-100 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  onRequestDeleteAccount();
                }}
                className="min-h-[44px] px-2 text-[11.5px] font-semibold text-rose-600 hover:text-rose-700 inline-flex items-center gap-1.5"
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

      {/* 40 Achievements Badges Wall Card */}
      <button
        type="button"
        onClick={() => {
          hapticTap();
          onOpenAchievements();
        }}
        className="w-full rounded-[26px] bg-gradient-to-r from-[#FFFBEB] via-white to-[#FFF7ED] border border-amber-200/80 p-4 shadow-card space-y-3 text-left active:scale-[0.985] transition"
      >
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[14.5px] font-bold text-[#171717]">Achievements</p>
              <span className="text-[11.5px] font-extrabold text-amber-800 tabular-nums">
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
              Tap any unlocked badge to pin it on your Profile card
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
        </div>

        {unlockedBadges.length > 0 && (
          <div className="flex items-center gap-1.5 pt-1">
            {unlockedBadges.slice(0, 6).map((b) => (
              <span
                key={b.id}
                title={b.title}
                className="w-7 h-7 rounded-full flex items-center justify-center text-white shadow-sm shrink-0"
                style={{ backgroundColor: b.accent }}
              >
                <Trophy className="w-3.5 h-3.5" />
              </span>
            ))}
            {unlockedBadges.length > 6 && (
              <span className="px-2 h-7 rounded-full bg-white border border-amber-200 text-[10.5px] font-extrabold text-amber-900 inline-flex items-center tabular-nums">
                +{unlockedBadges.length - 6}
              </span>
            )}
          </div>
        )}
      </button>

      {/* XP Shop • Free (Syncs directly with Profile card theme above!) */}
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
              Equip any card to change your Profile theme — zero real money.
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
        <div className="w-[124px] shrink-0">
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

      {/* Share Milestone Story Card (#18) */}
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
        <div className="w-[124px] shrink-0">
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
    </div>
  );
};
