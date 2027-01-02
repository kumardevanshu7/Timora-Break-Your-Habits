import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { format } from 'date-fns';
import Lenis from 'lenis';
import { ListFilter, LogIn, Timer, X } from 'lucide-react';
import { AccountView } from './components/AccountView';
import { AchievementsModal } from './components/AchievementsModal';
import { AddHabitSheet } from './components/AddHabitSheet';
import { AddLoadOutModal } from './components/AddLoadOutModal';
import { AppLockScreen } from './components/AppLockScreen';
import { AppLockSettingsModal } from './components/AppLockSettingsModal';
import { AuthScreen } from './components/AuthScreen';
import { BottomNav } from './components/BottomNav';
import { CalendarView } from './components/CalendarView';
import { CloudBallMascot } from './components/CloudBallMascot';
import { ConfirmActionModal } from './components/ConfirmActionModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { FallModal } from './components/FallModal';
import { HabitBarCard } from './components/HabitBarCard';
import { HabitDetailSheet } from './components/HabitDetailSheet';
import { LevelCelebrationModal } from './components/LevelCelebrationModal';
import { LoadOutDetailModal } from './components/LoadOutDetailModal';
import { LoadOutView } from './components/LoadOutView';
import { LoginNudgeModal } from './components/LoginNudgeModal';
import { NoFapStartModal } from './components/NoFapStartModal';
import { OnboardingFlow } from './components/OnboardingFlow';
import { OtaFloatingPopup } from './components/OtaFloatingPopup';
import { OtaUpdateDialog } from './components/OtaUpdateDialog';
import { OverallLevelBar } from './components/OverallLevelBar';
import { OverallLevelSheet } from './components/OverallLevelSheet';
import { SettingsView } from './components/SettingsView';
import { ShareStoryModal } from './components/ShareStoryModal';
import { StreakView } from './components/StreakView';
import { WeeklyRecapModal } from './components/WeeklyRecapModal';
import { Why21ScienceModal } from './components/Why21ScienceModal';
import { XpShopModal } from './components/XpShopModal';
import { evaluateAchievements } from './config/achievements';
import type { CharacterGender } from './config/evolution';
import { IS_PLAY_BUILD, isDemoAdminEmail } from './config/legal';
import {
  LOAD_OUT_PUBLIC_BETA,
  LOAD_OUT_PUBLIC_RELEASE,
  getLoadOutDisplayDays,
} from './config/loadOut';
import type { LoadOutHabit } from './config/loadOut';
import { DEFAULT_CARD_ID, DEFAULT_TITLE_ID, getShopTitleById } from './config/xpShop';
import {
  checkBiometricAvailable,
  readAppLockConfig,
  syncScreenSecure,
  type AppLockConfig,
} from './services/appLock';
import { computeOverallLevel } from './config/overallLevels';
import { useCurrentDateKey } from './hooks/useCurrentDateKey';
import { tryCloseTopModal } from './hooks/useModalEffects';
import {
  deleteAllUserCloudData,
  mergeHabitsWithTombstones,
  pullUserSnapshotFromCloud,
  pushHabitsDeltaToCloud,
  pushUserMetaToCloud,
  tombstoneAllHabitsInCloud,
  upsertHabitToCloud,
  writeHabitTombstoneToCloud,
} from './services/cloudSync';
import {
  auth,
  clearFirestoreLocalCache,
  deleteAccountTimora,
  mapAuthError,
  onAuthStateChanged,
  signOutTimora,
  type FirebaseUser,
} from './services/firebase';
import { otaController } from './services/otaUpdateService';
import {
  getAlarmPermissionNotice,
  syncDailyReminderNotification,
} from './services/reminders';
import {
  deleteAccountLocalCache,
  readAccountLocalCache,
  saveAccountLocalCache,
  useTimoraStore,
  type UserProfile,
} from './store/useTimoraStore';
import type { ActiveTab, FilterMode, Habit } from './types';
import { hapticSuccess, hapticTap } from './utils/haptics';
import {
  getNextLoginNudgeDelayMs,
  markLoginNudgeShown,
  resetLoginNudge,
  shouldShowLoginNudgeNow,
} from './utils/loginNudge';
import {
  clearPendingQueue,
  enqueuePendingClearAll,
  enqueuePendingDelete,
  enqueuePendingMeta,
  enqueuePendingUpsert,
  hasPendingChanges,
  readPendingQueue,
  reconcilePendingQueueAfterSync,
} from './utils/pendingSyncQueue';
import {
  getUnlockedFireStreakHabits,
  isNoFapHabitText,
} from './utils/nofapDetector';
import { getCurrentDayProgress, getHabitElapsedMs } from './utils/timer';
import {
  buildWeeklyRecap,
  getPreviousCompleteWeekStart,
  markRecapWeekShown,
  shouldAutoOpenWeeklyRecap,
  type WeeklyRecapData,
} from './utils/weeklyRecap';

const FILTER_OPTIONS: Array<{ id: FilterMode; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'saiyan', label: 'Saiyan ⚡' },
  { id: 'archived', label: 'Archived' },
];

type PendingConfirm = null | 'clearAll' | 'signOut' | 'deleteAccount';

const TAB_ORDER: ActiveTab[] = ['today', 'streak', 'calendar', 'account', 'settings'];

export function App() {
  const {
    habits,
    demoHabits,
    loadOutHabits,
    loadOutBodyTemplate,
    demoLoadOutHabits,
    userProfile,
    hasSeenOnboarding,
    showOnboardingOverlay,
    activeTab,
    filterMode,
    demoMode,
    reminderEnabled,
    reminderTime,
    celebrationQueue,
    lastSlipHabitTitle,
    completeOnboarding,
    saveUserProfile,
    replayOnboarding,
    replaceHabitsFromCloud,
    applyCloudMeta,
    resetLocalAccountSession,
    setActiveTab,
    setFilterMode,
    setDemoMode,
    setLoadOutBodyTemplate,
    replaceLoadOutHabits,
    addLoadOutHabit,
    resetLoadOutHabitFall,
    removeLoadOutHabit,
    addDemoLoadOut,
    advanceDemoLoadOutDays,
    setDemoLoadOutDays,
    resetDemoLoadOutFall,
    replayDemoLoadOutDrop,
    removeDemoLoadOut,
    setReminder,
    toggleArchiveHabit,
    clearCelebration,
    clearSlipToast,
    addHabit,
    updateHabit,
    deleteHabit,
    syncElapsedTimers,
    advanceDemoDay,
    boostTop5DemoDay,
    recordFall,
    clearAllHabits,
    spentXp,
    unlockedShopIds,
    equippedCardId,
    equippedTitleId,
    pinnedAchievementId,
    unlockedAchievementIds,
    unlockShopItem,
    equipShopItem,
    setPinnedAchievementId,
    recordUnlockedAchievements,
  } = useTimoraStore();

  const { currentDate, todayISO } = useCurrentDateKey();
  // Live 1-second timer tick so every habit bar & countdown ticks smoothly in real time
  const [nowMs, setNowMs] = useState(() => Date.now());

  const checkQueueWrite = (ok: boolean) => {
    if (!ok) {
      console.warn('[Timora] Could not persist offline change to sync queue.');
      setSyncStatus('error');
    }
  };

  useEffect(() => {
    const id = window.setInterval(() => {
      const t = Date.now();
      setNowMs(t);
      const changed = syncElapsedTimers(t);
      const currentUid = auth.currentUser?.uid;
      if (
        changed.length > 0 &&
        currentUid &&
        !suppressTimerSyncRef.current &&
        !useTimoraStore.getState().demoMode
      ) {
        if (hydratedForUidRef.current === currentUid) {
          for (const h of changed) {
            void upsertHabitToCloud(currentUid, h).catch(() => {
              checkQueueWrite(enqueuePendingUpsert(currentUid, h));
              setSyncStatus('error');
            });
          }
        } else {
          for (const h of changed) {
            checkQueueWrite(enqueuePendingUpsert(currentUid, h));
          }
        }
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [syncElapsedTimers]);

  const [showAddSheet, setShowAddSheet] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<Habit | null>(null);
  const [fallCandidate, setFallCandidate] = useState<Habit | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [todayMode, setTodayMode] = useState<'habits' | 'loadout'>('habits');
  const [showAddLoadOut, setShowAddLoadOut] = useState(false);
  const [showWhy21Modal, setShowWhy21Modal] = useState(false);
  const [selectedLoadOutId, setSelectedLoadOutId] = useState<string | null>(null);
  const [loadOutPreviewGender, setLoadOutPreviewGender] = useState<CharacterGender>(
    () => userProfile?.gender ?? 'boy'
  );
  const [showOverallSheet, setShowOverallSheet] = useState(false);
  const [editingProfileModal, setEditingProfileModal] = useState(false);
  const [showAchievementsModal, setShowAchievementsModal] = useState(false);
  const [showXpShopModal, setShowXpShopModal] = useState(false);
  const [showShareStory, setShowShareStory] = useState(false);
  const [shareStoryHabitId, setShareStoryHabitId] = useState<string | null>(null);
  const [showWeeklyRecap, setShowWeeklyRecap] = useState(false);
  const [weeklyRecapData, setWeeklyRecapData] = useState<WeeklyRecapData | null>(null);
  const [showAppLockSettings, setShowAppLockSettings] = useState(false);
  const [openSwipeHabitId, setOpenSwipeHabitId] = useState<string | null>(null);
  const [appLockCfg, setAppLockCfg] = useState<AppLockConfig>(() => readAppLockConfig());
  const [isAppLocked, setIsAppLocked] = useState<boolean>(() => readAppLockConfig().enabled);
  const [biometricAvail, setBiometricAvail] = useState<{ available: boolean; reason?: string }>({
    available: false,
  });
  const bioPromptActiveRef = useRef(false);
  const backgroundedAtRef = useRef<number | null>(null);

  const handleUnlockApp = useCallback(() => {
    setIsAppLocked(false);
  }, []);

  const handleBiometricPromptState = useCallback((active: boolean) => {
    bioPromptActiveRef.current = active;
  }, []);

  const handleClearReminderNotice = useCallback(() => {
    setReminderNotice(null);
  }, []);
  const [highlightOtaSignal, setHighlightOtaSignal] = useState(0);
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showLoginNudge, setShowLoginNudge] = useState(false);
  const [nofapPromptTitle, setNofapPromptTitle] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [lastSyncedLabel, setLastSyncedLabel] = useState<string | null>(null);
  const [reminderNotice, setReminderNotice] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [signOutForceReady, setSignOutForceReady] = useState(false);

  const hydratedForUidRef = useRef<string | null>(null);
  const pullInFlightUidRef = useRef<string | null>(null);
  const prevUidRef = useRef<string | null>(null);
  const suppressTimerSyncRef = useRef(false);
  const hydrateAccountRef = useRef<
    (
      user: FirebaseUser,
      options?: {
        isFromGuest?: boolean;
        guestHabits?: Habit[];
        guestProfile?: UserProfile | null;
        guestLoadOutHabits?: LoadOutHabit[];
      }
    ) => Promise<void>
  >(async () => {});

  const celebration = celebrationQueue[0] ?? null;

  const ota = useSyncExternalStore(
    otaController.subscribe,
    otaController.getSnapshot,
    otaController.getSnapshot
  );

  // Persist current signed-in account strictly into its own isolated local bucket!
  useEffect(() => {
    if (!authUser || hydratedForUidRef.current !== authUser.uid) return;
    saveAccountLocalCache(authUser.uid, {
      habits,
      userProfile,
      reminderEnabled,
      reminderTime,
      spentXp,
      unlockedShopIds,
      equippedCardId,
      equippedTitleId,
      pinnedAchievementId,
      loadOutHabits,
      loadOutBodyTemplate,
    });
  }, [
    authUser,
    habits,
    userProfile,
    reminderEnabled,
    reminderTime,
    spentXp,
    unlockedShopIds,
    equippedCardId,
    equippedTitleId,
    pinnedAchievementId,
    loadOutHabits,
    loadOutBodyTemplate,
  ]);

  // Snappy Lenis smooth scroll (crisp on wheel/desktop without slowing down Android touch!)
  useEffect(() => {
    if (showOnboardingOverlay) return;
    const lenis = new Lenis({
      lerp: 0.18,
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: 1.0,
      prevent: (node) =>
        Boolean(node.closest('[role="dialog"], .overflow-y-auto, [data-lenis-prevent]')),
    });
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [showOnboardingOverlay]);

  // OTA lifecycle (sideload builds only — disabled in Play Store flavor!)
  useEffect(() => {
    if (IS_PLAY_BUILD) return;
    void otaController.initializeAndSilentCheck();
    return () => otaController.dispose();
  }, []);

  // Check native biometric availability & re-lock on resume when App Lock is enabled
  useEffect(() => {
    void checkBiometricAvailable().then(setBiometricAvail);
  }, []);

  useEffect(() => {
    void syncScreenSecure(appLockCfg.enabled);
    if (!appLockCfg.enabled) {
      setIsAppLocked(false);
      return;
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        backgroundedAtRef.current = Date.now();
      } else if (document.visibilityState === 'visible') {
        if (bioPromptActiveRef.current) return;
        const leftAt = backgroundedAtRef.current;
        backgroundedAtRef.current = null;
        if (leftAt && Date.now() - leftAt >= 1500) {
          setIsAppLocked(true);
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [appLockCfg.enabled]);

  // Ensure existing guest/local daily alarms re-register cleanly on native launch (e.g. after app update)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const st = useTimoraStore.getState();
    if (!st.reminderEnabled) return;
    void syncDailyReminderNotification(true, st.reminderTime).then((res) => {
      if (res.message) setReminderNotice(res.message);
    });
  }, []);

  // Re-check Android alarm overlay permission whenever app resumes so stale banners clear instantly
  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !reminderEnabled) return;
    const check = () => {
      void getAlarmPermissionNotice().then((res) => {
        setReminderNotice(res.message);
      });
    };
    const onVis = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', check);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', check);
    };
  }, [reminderEnabled]);

  // Twice-daily random Google login reminder popup (strictly >= 5-6 hours apart!) while signed out
  useEffect(() => {
    if (showOnboardingOverlay || authUser || showAuthModal) {
      setShowLoginNudge(false);
      return;
    }

    let timer: number | null = null;
    const scheduleNext = () => {
      if (timer !== null) window.clearTimeout(timer);
      const delay = getNextLoginNudgeDelayMs(false);
      if (delay !== null && delay <= 24 * 60 * 60 * 1000) {
        timer = window.setTimeout(checkOrSchedule, Math.max(2000, delay));
      }
    };

    const checkOrSchedule = () => {
      if (shouldShowLoginNudgeNow(false)) {
        markLoginNudgeShown();
        setShowLoginNudge(true);
      }
      scheduleNext();
    };

    // Short polite grace period after onboarding closes so app feels smooth first
    timer = window.setTimeout(checkOrSchedule, 2500);

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        if (shouldShowLoginNudgeNow(false)) {
          markLoginNudgeShown();
          setShowLoginNudge(true);
        }
        scheduleNext();
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      if (timer !== null) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [showOnboardingOverlay, authUser, showAuthModal]);

  const hydrateAccount = async (
    user: FirebaseUser,
    options?: {
      isFromGuest?: boolean;
      guestHabits?: Habit[];
      guestProfile?: UserProfile | null;
      guestLoadOutHabits?: LoadOutHabit[];
    }
  ): Promise<void> => {
    if (pullInFlightUidRef.current === user.uid) return;
    pullInFlightUidRef.current = user.uid;
    setSyncStatus('syncing');

    try {
      const snapshot = await pullUserSnapshotFromCloud(user.uid);
      if (auth.currentUser?.uid !== user.uid) return;

      const pending = readPendingQueue(user.uid);
      const currentState = useTimoraStore.getState();

      // Build candidate local habits without losing offline mutations or guest habits.
      const localCandidates: Habit[] = options?.isFromGuest
        ? [...(options.guestHabits ?? []), ...Object.values(pending.upserts)]
        : [...currentState.habits, ...Object.values(pending.upserts)];

      const { merged, upsertsToPush, tombstonesToPush } = mergeHabitsWithTombstones(
        localCandidates,
        snapshot.habits,
        snapshot.deletedHabits,
        pending.deletes,
        pending.clearedAllAtMs
      );

      replaceHabitsFromCloud(merged);

      // Merge meta safely — never overwrite cloud userProfile with null!
      const mergedProfile = pending.metaDirty
        ? currentState.userProfile ?? options?.guestProfile ?? snapshot.meta.userProfile
        : snapshot.meta.userProfile ?? options?.guestProfile ?? currentState.userProfile;

      const mergedReminderEnabled = pending.metaDirty
        ? currentState.reminderEnabled
        : snapshot.meta.reminderEnabled ?? currentState.reminderEnabled;

      const mergedReminderTime = pending.metaDirty
        ? currentState.reminderTime
        : snapshot.meta.reminderTime ?? currentState.reminderTime;

      const mergedUnlockedShopIds =
        pending.metaDirty
          ? Array.from(
              new Set([
                ...(snapshot.meta.unlockedShopIds ?? []),
                ...currentState.unlockedShopIds,
              ])
            )
          : snapshot.meta.unlockedShopIds;
      const mergedSpentXp = pending.metaDirty
        ? Math.max(snapshot.meta.spentXp ?? 0, currentState.spentXp)
        : snapshot.meta.spentXp;

      applyCloudMeta({
        userProfile: mergedProfile,
        reminderEnabled: mergedReminderEnabled,
        reminderTime: mergedReminderTime,
        unlockedShopIds: mergedUnlockedShopIds,
        spentXp: mergedSpentXp,
        equippedCardId: pending.metaDirty ? currentState.equippedCardId : snapshot.meta.equippedCardId,
        equippedTitleId: pending.metaDirty ? currentState.equippedTitleId : snapshot.meta.equippedTitleId,
        pinnedAchievementId: pending.metaDirty ? currentState.pinnedAchievementId : snapshot.meta.pinnedAchievementId,
      });

      const needsMetaPush =
        pending.metaDirty ||
        Boolean(options?.isFromGuest && !snapshot.meta.userProfile && mergedProfile);

      if (needsMetaPush) {
        const metaState = useTimoraStore.getState();
        await pushUserMetaToCloud(user.uid, {
          displayName: user.displayName ?? mergedProfile?.name,
          reminderEnabled: mergedReminderEnabled,
          reminderTime: mergedReminderTime,
          userProfile: mergedProfile,
          unlockedShopIds: metaState.unlockedShopIds,
          spentXp: metaState.spentXp,
          equippedCardId: metaState.equippedCardId,
          equippedTitleId: metaState.equippedTitleId,
          pinnedAchievementId: metaState.pinnedAchievementId,
        });
        if (auth.currentUser?.uid !== user.uid) return;
      }

      if (upsertsToPush.length > 0 || tombstonesToPush.length > 0) {
        await pushHabitsDeltaToCloud(user.uid, upsertsToPush, tombstonesToPush);
        if (auth.currentUser?.uid !== user.uid) return;
      }

      reconcilePendingQueueAfterSync(user.uid, pending, needsMetaPush);

      const postState = useTimoraStore.getState();
      if (
        options?.isFromGuest &&
        postState.loadOutHabits.length === 0 &&
        (options.guestLoadOutHabits?.length ?? 0) > 0
      ) {
        replaceLoadOutHabits(options.guestLoadOutHabits ?? []);
      }
      const savedState = useTimoraStore.getState();
      saveAccountLocalCache(user.uid, {
        habits: savedState.habits,
        userProfile: savedState.userProfile,
        reminderEnabled: savedState.reminderEnabled,
        reminderTime: savedState.reminderTime,
        spentXp: savedState.spentXp,
        unlockedShopIds: savedState.unlockedShopIds,
        equippedCardId: savedState.equippedCardId,
        equippedTitleId: savedState.equippedTitleId,
        pinnedAchievementId: savedState.pinnedAchievementId,
        loadOutHabits: savedState.loadOutHabits,
        loadOutBodyTemplate: savedState.loadOutBodyTemplate,
      });

      hydratedForUidRef.current = user.uid;
      setSyncStatus('synced');
      setLastSyncedLabel(format(new Date(), 'h:mm a'));

      // Re-schedule local daily reminder notification after cloud hydration / new-device login!
      const rem = await syncDailyReminderNotification(
        postState.reminderEnabled,
        postState.reminderTime
      );
      if (auth.currentUser?.uid !== user.uid) return;
      if (rem.enabled !== postState.reminderEnabled) {
        setReminder(rem.enabled, postState.reminderTime);
      }
      if (rem.message) {
        setReminderNotice(rem.message);
      }
    } catch {
      if (auth.currentUser?.uid === user.uid) {
        setSyncStatus('error');
      }
    } finally {
      if (pullInFlightUidRef.current === user.uid) {
        pullInFlightUidRef.current = null;
      }
    }
  };
  hydrateAccountRef.current = hydrateAccount;

  // Automatically retry hydration / flush queued offline edits when internet reconnects
  useEffect(() => {
    const onOnline = () => {
      const user = auth.currentUser;
      if (!user) return;
      const pending = readPendingQueue(user.uid);
      if (hydratedForUidRef.current !== user.uid || hasPendingChanges(pending)) {
        void hydrateAccountRef.current(user);
      }
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, []);

  // Strict per-account Firebase Auth hydration (ZERO cross-account data bleed!)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      const previousUid = prevUidRef.current;
      prevUidRef.current = user?.uid ?? null;
      setAuthUser(user);
      setAuthReady(true);

      if (!user) {
        hydratedForUidRef.current = null;
        if (previousUid && pullInFlightUidRef.current === previousUid) {
          pullInFlightUidRef.current = null;
        }
        setSyncStatus('idle');
        if (previousUid) {
          // Account signed out -> strictly isolate by wiping active session
          resetLocalAccountSession();
        }
        return;
      }

      resetLoginNudge();
      setShowLoginNudge(false);

      if (
        hydratedForUidRef.current === user.uid ||
        pullInFlightUidRef.current === user.uid
      ) {
        return;
      }

      // Immediately isolate: if switching between two accounts, wipe previous account's UI state first!
      const isFromGuest = !previousUid;
      const guestHabitsBeforeSwitch = isFromGuest
        ? useTimoraStore.getState().habits.filter((h) => !h.id.startsWith('seed-'))
        : [];
      const guestProfileBeforeSwitch = isFromGuest
        ? useTimoraStore.getState().userProfile
        : null;
      const guestLoadOutBeforeSwitch = isFromGuest
        ? useTimoraStore.getState().loadOutHabits
        : [];

      if (previousUid && previousUid !== user.uid) {
        resetLocalAccountSession();
      }

      // Show this account's own private offline cache while pulling Firestore
      const cached = readAccountLocalCache(user.uid);
      if (cached) {
        replaceHabitsFromCloud(cached.habits);
        replaceLoadOutHabits(cached.loadOutHabits ?? []);
        if (cached.loadOutBodyTemplate) {
          setLoadOutBodyTemplate(cached.loadOutBodyTemplate);
        }
        applyCloudMeta({
          userProfile: cached.userProfile,
          reminderEnabled: cached.reminderEnabled,
          reminderTime: cached.reminderTime,
          spentXp: cached.spentXp,
          unlockedShopIds: cached.unlockedShopIds,
          equippedCardId: cached.equippedCardId,
          equippedTitleId: cached.equippedTitleId,
          pinnedAchievementId: cached.pinnedAchievementId,
        });
      } else if (previousUid && previousUid !== user.uid) {
        replaceHabitsFromCloud([]);
        replaceLoadOutHabits([]);
      }

      await hydrateAccountRef.current(user, {
        isFromGuest,
        guestHabits: guestHabitsBeforeSwitch,
        guestProfile: guestProfileBeforeSwitch,
        guestLoadOutHabits: guestLoadOutBeforeSwitch,
      });
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncMetaIfSignedIn = (
    patchUserProfile?: UserProfile | null,
    nextReminderEnabled?: boolean,
    nextReminderTime?: string
  ) => {
    const uid = auth.currentUser?.uid ?? authUser?.uid;
    if (!uid) return;
    if (hydratedForUidRef.current !== uid) {
      checkQueueWrite(enqueuePendingMeta(uid));
      return;
    }
    const state = useTimoraStore.getState();
    setSyncStatus('syncing');
    pushUserMetaToCloud(uid, {
      displayName: auth.currentUser?.displayName ?? authUser?.displayName ?? state.userProfile?.name,
      reminderEnabled: nextReminderEnabled ?? state.reminderEnabled,
      reminderTime: nextReminderTime ?? state.reminderTime,
      userProfile: patchUserProfile !== undefined ? patchUserProfile : state.userProfile,
      unlockedShopIds: state.unlockedShopIds,
      spentXp: state.spentXp,
      equippedCardId: state.equippedCardId,
      equippedTitleId: state.equippedTitleId,
      pinnedAchievementId: state.pinnedAchievementId,
    })
      .then(() => {
        setSyncStatus('synced');
        setLastSyncedLabel(format(new Date(), 'h:mm a'));
      })
      .catch(() => {
        checkQueueWrite(enqueuePendingMeta(uid));
        setSyncStatus('error');
      });
  };

  const syncSingleHabit = (habit: Habit | null) => {
    const uid = auth.currentUser?.uid ?? authUser?.uid;
    if (!habit || !uid || suppressTimerSyncRef.current || useTimoraStore.getState().demoMode) return;
    if (hydratedForUidRef.current !== uid) {
      checkQueueWrite(enqueuePendingUpsert(uid, habit));
      return;
    }
    setSyncStatus('syncing');
    upsertHabitToCloud(uid, habit)
      .then(() => {
        setSyncStatus('synced');
        setLastSyncedLabel(format(new Date(), 'h:mm a'));
      })
      .catch(() => {
        checkQueueWrite(enqueuePendingUpsert(uid, habit));
        setSyncStatus('error');
      });
  };

  // Android Hardware Back Button hierarchy
  const backStateRef = useRef({
    appLocked: false,
    achievementsOpen: false,
    xpShopOpen: false,
    shareStoryOpen: false,
    weeklyRecapOpen: false,
    appLockSettingsOpen: false,
    otaDialogOpen: false,
    otaDownloading: false,
    deleteOpen: false,
    fallOpen: false,
    confirmOpen: false,
    nudgeOpen: false,
    nofapOpen: false,
    celebrationOpen: false,
    authModalOpen: false,
    addOpen: false,
    overallOpen: false,
    detailOpen: false,
    editProfileOpen: false,
    replayOpen: false,
    activeTab: 'today' as ActiveTab,
  });
  backStateRef.current = {
    appLocked: isAppLocked && appLockCfg.enabled,
    achievementsOpen: showAchievementsModal,
    xpShopOpen: showXpShopModal,
    shareStoryOpen: showShareStory,
    weeklyRecapOpen: showWeeklyRecap,
    appLockSettingsOpen: showAppLockSettings,
    otaDialogOpen: !IS_PLAY_BUILD && ota.uiState.kind !== 'hidden',
    otaDownloading: !IS_PLAY_BUILD && ota.uiState.kind === 'downloading',
    deleteOpen: Boolean(deleteCandidate),
    fallOpen: Boolean(fallCandidate),
    confirmOpen: Boolean(pendingConfirm) && !confirmBusy,
    nudgeOpen: showLoginNudge,
    nofapOpen: Boolean(nofapPromptTitle),
    celebrationOpen: Boolean(celebration),
    authModalOpen: showAuthModal,
    addOpen: showAddSheet,
    overallOpen: showOverallSheet,
    detailOpen: Boolean(selectedHabitId),
    editProfileOpen: editingProfileModal,
    replayOpen: showOnboardingOverlay && hasSeenOnboarding,
    activeTab,
  };

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let cancelled = false;
    let removeHandle: (() => void) | null = null;

    CapApp.addListener('backButton', () => {
      const s = backStateRef.current;
      if (s.appLocked) {
        CapApp.minimizeApp().catch(() => {});
      } else if (tryCloseTopModal()) {
        // Closed top-most modal via LIFO stack (including local modals inside Settings/Account)
      } else if (s.appLockSettingsOpen) {
        setShowAppLockSettings(false);
      } else if (s.shareStoryOpen) {
        setShowShareStory(false);
      } else if (s.weeklyRecapOpen) {
        setShowWeeklyRecap(false);
      } else if (s.xpShopOpen) {
        setShowXpShopModal(false);
      } else if (s.achievementsOpen) {
        setShowAchievementsModal(false);
      } else if (s.otaDialogOpen) {
        if (!s.otaDownloading) otaController.closeDialog();
      } else if (s.confirmOpen) {
        setPendingConfirm(null);
        setConfirmError(null);
      } else if (s.deleteOpen) {
        setDeleteCandidate(null);
      } else if (s.fallOpen) {
        setFallCandidate(null);
      } else if (s.nudgeOpen) {
        setShowLoginNudge(false);
      } else if (s.nofapOpen) {
        setNofapPromptTitle(null);
      } else if (s.celebrationOpen) {
        clearCelebration();
      } else if (s.authModalOpen) {
        setShowAuthModal(false);
      } else if (s.addOpen) {
        setShowAddSheet(false);
        setEditingHabit(null);
      } else if (s.overallOpen) {
        setShowOverallSheet(false);
      } else if (s.detailOpen) {
        setSelectedHabitId(null);
      } else if (s.editProfileOpen) {
        setEditingProfileModal(false);
      } else if (s.replayOpen) {
        completeOnboarding();
      } else if (s.activeTab !== 'today') {
        setActiveTab('today');
      } else {
        CapApp.minimizeApp().catch(() => {});
      }
    })
      .then((h) => {
        if (cancelled) {
          h.remove().catch(() => {});
          return;
        }
        removeHandle = () => {
          h.remove().catch(() => {});
        };
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (removeHandle) removeHandle();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleManualSync = async () => {
    if (!authUser) {
      setShowAuthModal(true);
      return;
    }
    // Always pull -> merge -> push (never prune remote docs or push if pull fails!)
    await hydrateAccountRef.current(authUser);
  };

  const handleChangeReminder = async (enabled: boolean, time?: string) => {
    const nextTime = time ?? reminderTime;
    setReminderNotice(null);
    const res = await syncDailyReminderNotification(enabled, nextTime);
    setReminder(res.enabled, nextTime);
    if (res.message) setReminderNotice(res.message);
    syncMetaIfSignedIn(undefined, res.enabled, nextTime);
  };

  const handleSaveProfile = (profile: UserProfile) => {
    saveUserProfile(profile);
    const fresh = useTimoraStore.getState();
    syncMetaIfSignedIn(fresh.userProfile);
    if (fresh.habits[0]) syncSingleHabit(fresh.habits[0]);
    if (profile.biggestHabit && isNoFapHabitText(profile.biggestHabit)) {
      setNofapPromptTitle(fresh.habits[0]?.title ?? profile.biggestHabit);
    }
  };

  const handleConfirmAction = async (forceSkipFlush = false) => {
    if (!pendingConfirm) return;
    setConfirmError(null);

    if (pendingConfirm === 'clearAll') {
      const inSandbox = useTimoraStore.getState().demoMode;
      const victims = useTimoraStore.getState().habits;
      const clearedAtMs = Date.now();
      const uid = auth.currentUser?.uid ?? authUser?.uid;
      suppressTimerSyncRef.current = true;
      clearAllHabits();
      setPendingConfirm(null);
      if (!inSandbox) {
        setTodayMode('habits');
        setShowFilters(false);
        setSelectedHabitId(null);
        setEditingHabit(null);
        setShowAddSheet(false);
        setOpenSwipeHabitId(null);
        setSelectedLoadOutId(null);
        setShowAddLoadOut(false);
        setShowWhy21Modal(false);
        setNofapPromptTitle(null);
        setShowOverallSheet(false);
        setEditingProfileModal(false);
      }
      if (uid && !inSandbox) {
        if (hydratedForUidRef.current === uid) {
          setSyncStatus('syncing');
          tombstoneAllHabitsInCloud(uid, victims, clearedAtMs)
            .then(() => {
              setSyncStatus('synced');
              setLastSyncedLabel(format(new Date(), 'h:mm a'));
            })
            .catch(() => {
              checkQueueWrite(enqueuePendingClearAll(uid, victims, clearedAtMs));
              setSyncStatus('error');
            })
            .finally(() => {
              suppressTimerSyncRef.current = false;
            });
        } else {
          checkQueueWrite(enqueuePendingClearAll(uid, victims, clearedAtMs));
          suppressTimerSyncRef.current = false;
        }
      } else {
        suppressTimerSyncRef.current = false;
      }
      return;
    }

    if (pendingConfirm === 'signOut') {
      setConfirmBusy(true);
      suppressTimerSyncRef.current = true;
      const oldUid = auth.currentUser?.uid ?? authUser?.uid;
      let flushFailed = false;
      try {
        if (oldUid && !forceSkipFlush) {
          const pending = readPendingQueue(oldUid);
          if (hasPendingChanges(pending)) {
            try {
              const flushPromise = (async () => {
                const remoteSnap = await pullUserSnapshotFromCloud(oldUid);
                if (pending.clearedAllAtMs > 0) {
                  await tombstoneAllHabitsInCloud(
                    oldUid,
                    Object.keys(pending.deletes),
                    pending.clearedAllAtMs
                  );
                }
                const { upsertsToPush, tombstonesToPush } = mergeHabitsWithTombstones(
                  Object.values(pending.upserts),
                  remoteSnap.habits,
                  remoteSnap.deletedHabits,
                  pending.deletes,
                  pending.clearedAllAtMs
                );
                if (upsertsToPush.length > 0 || tombstonesToPush.length > 0) {
                  await pushHabitsDeltaToCloud(oldUid, upsertsToPush, tombstonesToPush);
                }
                if (pending.metaDirty) {
                  const st = useTimoraStore.getState();
                  await pushUserMetaToCloud(oldUid, {
                    displayName: auth.currentUser?.displayName ?? st.userProfile?.name,
                    reminderEnabled: st.reminderEnabled,
                    reminderTime: st.reminderTime,
                    userProfile: st.userProfile,
                    unlockedShopIds: st.unlockedShopIds,
                    spentXp: st.spentXp,
                    equippedCardId: st.equippedCardId,
                    equippedTitleId: st.equippedTitleId,
                    pinnedAchievementId: st.pinnedAchievementId,
                  });
                }
              })();
              await Promise.race([
                flushPromise,
                new Promise<never>((_, reject) =>
                  window.setTimeout(() => reject(new Error('Cloud backup timed out')), 3500)
                ),
              ]);
              reconcilePendingQueueAfterSync(oldUid, pending, pending.metaDirty);
            } catch {
              flushFailed = true;
            }
          }
        }

        if (flushFailed && !forceSkipFlush) {
          setSignOutForceReady(true);
          setConfirmError(
            'Could not reach cloud backup right now. Your unsynced items stay saved privately for this account if you sign out now.'
          );
          return;
        }

        await signOutTimora();
        if (oldUid && !forceSkipFlush) {
          deleteAccountLocalCache(oldUid);
          clearPendingQueue(oldUid);
        }
        hydratedForUidRef.current = null;
        pullInFlightUidRef.current = null;
        prevUidRef.current = null;
        setAuthUser(null);
        setSyncStatus('idle');
        setLastSyncedLabel(null);
        resetLocalAccountSession();
        void syncDailyReminderNotification(false, reminderTime);
        setSignOutForceReady(false);
        setPendingConfirm(null);
        const clearedCache = await clearFirestoreLocalCache();
        if (clearedCache && typeof window !== 'undefined') {
          window.location.reload();
        }
      } catch (err: unknown) {
        setSignOutForceReady(true);
        setConfirmError(
          err instanceof Error && err.message
            ? `Could not sign out yet: ${mapAuthError(err)}`
            : 'Something went wrong while signing out. Please try again.'
        );
      } finally {
        suppressTimerSyncRef.current = false;
        setConfirmBusy(false);
      }
      return;
    }

    if (pendingConfirm === 'deleteAccount') {
      if (!authUser) {
        setPendingConfirm(null);
        return;
      }
      const oldUid = authUser.uid;
      setConfirmBusy(true);
      suppressTimerSyncRef.current = true;
      try {
        await deleteAccountTimora({
          wipeCloudData: deleteAllUserCloudData,
        });
        deleteAccountLocalCache(oldUid);
        clearPendingQueue(oldUid);
        hydratedForUidRef.current = null;
        prevUidRef.current = null;
        setAuthUser(null);
        setSyncStatus('idle');
        setLastSyncedLabel(null);
        resetLocalAccountSession();
        void syncDailyReminderNotification(false, reminderTime);
        setPendingConfirm(null);
        const clearedCache = await clearFirestoreLocalCache();
        if (clearedCache && typeof window !== 'undefined') {
          window.location.reload();
        }
      } catch (err: unknown) {
        setConfirmError(mapAuthError(err));
      } finally {
        suppressTimerSyncRef.current = false;
        setConfirmBusy(false);
      }
    }
  };

  const handleGoToUpdate = () => {
    otaController.dismissPopup();
    setActiveTab('settings');
    setHighlightOtaSignal((n) => n + 1);
  };

  const isDemoAdmin = useMemo(
    () => !IS_PLAY_BUILD && isDemoAdminEmail(authUser?.email),
    [authUser?.email]
  );
  const effectiveDemoMode = isDemoAdmin && demoMode;
  const isLoadOutBeta = !LOAD_OUT_PUBLIC_RELEASE;
  const isLoadOutSandbox = effectiveDemoMode;
  const canAccessLoadOut = LOAD_OUT_PUBLIC_RELEASE || LOAD_OUT_PUBLIC_BETA || effectiveDemoMode;
  const showingLoadOut = activeTab === 'today' && todayMode === 'loadout' && canAccessLoadOut;

  const latestCompletedRecap = useMemo(() => {
    const source = effectiveDemoMode ? demoHabits : habits;
    const prevMon = getPreviousCompleteWeekStart(currentDate);
    return buildWeeklyRecap(source, prevMon, currentDate);
  }, [effectiveDemoMode, demoHabits, habits, currentDate]);

  // Auto-open previous full Mon–Sun recap once per week on or after Monday (never Sunday, never in Demo Sandbox)
  useEffect(() => {
    if (!authReady || effectiveDemoMode) return;
    if (authUser && pullInFlightUidRef.current === authUser.uid) return;
    if (authUser && syncStatus === 'syncing') return;
    const anyBlockingOverlay =
      (isAppLocked && appLockCfg.enabled) ||
      showOnboardingOverlay ||
      editingProfileModal ||
      showWeeklyRecap ||
      showAchievementsModal ||
      showXpShopModal ||
      showShareStory ||
      showAppLockSettings ||
      (!IS_PLAY_BUILD && ota.uiState.kind !== 'hidden') ||
      Boolean(deleteCandidate) ||
      Boolean(fallCandidate) ||
      Boolean(pendingConfirm) ||
      showLoginNudge ||
      Boolean(nofapPromptTitle) ||
      Boolean(celebration) ||
      showAuthModal ||
      showAddSheet ||
      showOverallSheet ||
      Boolean(selectedHabitId) ||
      showAddLoadOut ||
      Boolean(selectedLoadOutId) ||
      showWhy21Modal;
    if (anyBlockingOverlay) return;

    const scopeKey = authUser?.uid ?? 'guest';
    const eligible = shouldAutoOpenWeeklyRecap(habits, currentDate, scopeKey);
    if (!eligible) return;

    markRecapWeekShown(eligible.weekStartISO, scopeKey);
    setWeeklyRecapData(eligible);
    setShowWeeklyRecap(true);
  }, [
    authReady,
    authUser,
    syncStatus,
    effectiveDemoMode,
    habits,
    currentDate,
    isAppLocked,
    appLockCfg.enabled,
    showOnboardingOverlay,
    editingProfileModal,
    showWeeklyRecap,
    showAchievementsModal,
    showXpShopModal,
    showShareStory,
    showAppLockSettings,
    ota.uiState.kind,
    deleteCandidate,
    fallCandidate,
    pendingConfirm,
    showLoginNudge,
    nofapPromptTitle,
    celebration,
    showAuthModal,
    showAddSheet,
    showOverallSheet,
    selectedHabitId,
    showAddLoadOut,
    selectedLoadOutId,
    showWhy21Modal,
  ]);
  const workspaceHabits = effectiveDemoMode ? demoHabits : habits;
  const displayLoadOutItems = useMemo(
    () =>
      isLoadOutSandbox
        ? demoLoadOutHabits
        : loadOutHabits.map((it) => ({
            ...it,
            days: getLoadOutDisplayDays(it, nowMs, false),
          })),
    [isLoadOutSandbox, demoLoadOutHabits, loadOutHabits, nowMs]
  );
  const selectedLoadOutItem = useMemo(
    () => displayLoadOutItems.find((it) => it.id === selectedLoadOutId) ?? null,
    [displayLoadOutItems, selectedLoadOutId]
  );

  // Reset Load Out mode and modals immediately if unauthorized
  useEffect(() => {
    if (!canAccessLoadOut) {
      setTodayMode('habits');
      setShowAddLoadOut(false);
      setShowWhy21Modal(false);
      setSelectedLoadOutId(null);
    }
  }, [canAccessLoadOut]);

  // Clear open Load Out detail modal when switching between Sandbox and real workspace
  useEffect(() => {
    setSelectedLoadOutId(null);
  }, [isLoadOutSandbox]);

  // Default Load Out silhouette gender to profile gender when profile changes or sandbox toggles
  useEffect(() => {
    if (userProfile?.gender) {
      setLoadOutPreviewGender(userProfile.gender);
    }
  }, [isLoadOutSandbox, userProfile?.gender]);

  const activeHabits = useMemo(
    () => workspaceHabits.filter((h) => !h.archived),
    [workspaceHabits]
  );
  const archivedHabits = useMemo(
    () => workspaceHabits.filter((h) => h.archived),
    [workspaceHabits]
  );
  const unlockedFireHabits = useMemo(
    () => getUnlockedFireStreakHabits(activeHabits),
    [activeHabits]
  );
  const showFireTab = unlockedFireHabits.length > 0;
  const topFireStreakDays = unlockedFireHabits[0]?.days ?? 0;

  // If user deletes/resets the only 9+ day NoFap habit while on streak tab, return to Today cleanly
  useEffect(() => {
    if (activeTab === 'streak' && !showFireTab) {
      setActiveTab('today');
    }
  }, [activeTab, showFireTab, setActiveTab]);

  const selectedHabit = useMemo(
    () => workspaceHabits.find((h) => h.id === selectedHabitId) ?? null,
    [workspaceHabits, selectedHabitId]
  );

  const closestDayProgressPct = useMemo(() => {
    if (activeHabits.length === 0) return 0;
    let best = 0;
    for (const h of activeHabits) {
      const pct = Math.round(getCurrentDayProgress(getHabitElapsedMs(h, nowMs)) * 100);
      if (pct > best) best = pct;
    }
    return best;
  }, [activeHabits, nowMs]);

  const bestStreakDays = useMemo(() => {
    let max = 0;
    for (const h of activeHabits) {
      max = Math.max(max, h.bestDays, h.days);
    }
    return max;
  }, [activeHabits]);

  const overallStatus = useMemo(
    () => computeOverallLevel(workspaceHabits),
    [workspaceHabits]
  );

  const spendableXp = Math.max(0, overallStatus.totalXp - spentXp);
  const paidShopUnlockCount = useMemo(
    () =>
      unlockedShopIds.filter((id) => id !== DEFAULT_CARD_ID && id !== DEFAULT_TITLE_ID).length,
    [unlockedShopIds]
  );
  const achievementContext = useMemo(
    () => ({
      habits: workspaceHabits,
      totalXp: overallStatus.totalXp,
      overallLevel: overallStatus.level,
      fifthHighestDays: overallStatus.fifthHighestDays,
      unlockedShopCount: paidShopUnlockCount,
      savedUnlockedIds: effectiveDemoMode ? [] : unlockedAchievementIds,
    }),
    [
      workspaceHabits,
      overallStatus.totalXp,
      overallStatus.level,
      overallStatus.fifthHighestDays,
      paidShopUnlockCount,
      effectiveDemoMode,
      unlockedAchievementIds,
    ]
  );
  const achievementSummary = useMemo(
    () => evaluateAchievements(achievementContext),
    [achievementContext]
  );

  // Persist newly unlocked real-account achievement IDs so earned badges never re-lock after a Fall.
  useEffect(() => {
    if (effectiveDemoMode) return;
    const saved = new Set(unlockedAchievementIds);
    const newlyUnlocked = achievementSummary.items
      .filter((i) => i.unlocked && !saved.has(i.id))
      .map((i) => i.id);
    if (newlyUnlocked.length > 0) {
      recordUnlockedAchievements(newlyUnlocked);
    }
  }, [effectiveDemoMode, achievementSummary.items, unlockedAchievementIds, recordUnlockedAchievements]);
  const unlockedBadges = useMemo(
    () => achievementSummary.items.filter((i) => i.unlocked),
    [achievementSummary.items]
  );
  const featuredBadge = useMemo(() => {
    if (pinnedAchievementId) {
      const pinned = unlockedBadges.find((b) => b.id === pinnedAchievementId);
      if (pinned) return pinned;
    }
    return unlockedBadges[unlockedBadges.length - 1] ?? null;
  }, [pinnedAchievementId, unlockedBadges]);
  const equippedTitleObj = useMemo(
    () => getShopTitleById(equippedTitleId),
    [equippedTitleId]
  );

  const filteredHabits = useMemo(() => {
    switch (filterMode) {
      case 'archived':
        return archivedHabits;
      case 'saiyan':
        return activeHabits.filter((h) => h.days >= 50);
      default:
        return activeHabits;
    }
  }, [activeHabits, archivedHabits, filterMode]);

  // Strictly turn Demo Mode OFF for guests & every non-admin account (only after auth resolves!)
  useEffect(() => {
    if (authReady && !isDemoAdmin && demoMode) {
      setDemoMode(false);
    }
  }, [authReady, isDemoAdmin, demoMode, setDemoMode]);

  const handleAdvanceDemo = (habit: Habit) => {
    if (!isDemoAdmin || habit.archived) return;
    const result = advanceDemoDay(habit.id, todayISO);
    if (!result.didLevelUp) hapticSuccess();
    setNowMs(Date.now());
    syncSingleHabit(result.updated);
  };

  const handleSubmitFall = (
    habit: Habit,
    reason: string,
    xpPenalty: number,
    elapsedMs: number
  ) => {
    const t = Date.now();
    const updated = recordFall(habit.id, reason, xpPenalty, elapsedMs, t);
    setNowMs(t);
    setFallCandidate(null);
    syncSingleHabit(updated);
  };

  const handleBoostTop5 = () => {
    if (!isDemoAdmin) return;
    const changed = boostTop5DemoDay(todayISO);
    setNowMs(Date.now());
    for (const h of changed) syncSingleHabit(h);
  };

  const handleSaveHabit = (data: {
    id?: string;
    title: string;
    note: string;
    icon: Habit['icon'];
    colorId: string;
    startedAtMs: number;
  }) => {
    if (data.id) {
      const updated = updateHabit(data.id, {
        title: data.title,
        note: data.note,
        icon: data.icon,
        colorId: data.colorId,
        startedAtMs: data.startedAtMs,
      });
      setNowMs(Date.now());
      syncSingleHabit(updated);
    } else {
      const created = addHabit({
        title: data.title,
        note: data.note,
        icon: data.icon,
        colorId: data.colorId,
        startedAtMs: data.startedAtMs,
      });
      setNowMs(Date.now());
      setFilterMode('all');
      setActiveTab('today');
      syncSingleHabit(created);
      if (isNoFapHabitText(`${data.title} ${data.note}`)) {
        setNofapPromptTitle(created?.title ?? data.title);
      }
    }
    setEditingHabit(null);
  };

  const handleDeleteHabitConfirmed = () => {
    if (!deleteCandidate) return;
    const victim = deleteCandidate;
    const inSandbox = useTimoraStore.getState().demoMode;
    const deletedAtMs = Date.now();
    const uid = auth.currentUser?.uid ?? authUser?.uid;
    deleteHabit(victim.id);
    setSelectedHabitId(null);
    setDeleteCandidate(null);
    if (uid && !inSandbox) {
      if (hydratedForUidRef.current === uid) {
        setSyncStatus('syncing');
        writeHabitTombstoneToCloud(uid, victim, deletedAtMs)
          .then(() => {
            setSyncStatus('synced');
            setLastSyncedLabel(format(new Date(), 'h:mm a'));
          })
          .catch(() => {
            checkQueueWrite(enqueuePendingDelete(uid, victim, deletedAtMs));
            setSyncStatus('error');
          });
      } else {
        checkQueueWrite(enqueuePendingDelete(uid, victim, deletedAtMs));
      }
    }
  };

  const confirmModalCopy = (() => {
    switch (pendingConfirm) {
      case 'clearAll':
        return {
          title: effectiveDemoMode ? 'Clear sandbox habits?' : 'Clear all habits?',
          description: effectiveDemoMode
            ? 'This clears only the sandbox demo habits. Your real habits and onboarding stay safe.'
            : authUser
              ? 'This removes all habits from this device and your private cloud backup and restarts from onboarding. This cannot be undone.'
              : 'This removes all habits from this device and restarts from onboarding. This cannot be undone.',
          confirmLabel: 'Clear all',
          tone: 'danger' as const,
          mascot: 'delete' as const,
        };
      case 'signOut':
        return {
          title: 'Sign out?',
          description:
            'Your synced progress stays safely inside your Google account. Local data on this device will be cleared for privacy.',
          confirmLabel: 'Sign out',
          tone: 'neutral' as const,
          mascot: 'comfort' as const,
        };
      case 'deleteAccount':
        return {
          title: 'Delete account?',
          description:
            'This permanently deletes your Timora cloud data and account. You may be asked to re-confirm with Google.',
          confirmLabel: 'Delete forever',
          tone: 'danger' as const,
          mascot: 'delete' as const,
        };
      default:
        return null;
    }
  })();

  const [tabSlideDir, setTabSlideDir] = useState<'none' | 'left' | 'right'>('none');

  const handleChangeTab = useCallback(
    (nextTab: ActiveTab) => {
      if (nextTab === activeTab) return;
      const fromIdx = TAB_ORDER.indexOf(activeTab);
      const toIdx = TAB_ORDER.indexOf(nextTab);
      setTabSlideDir(toIdx >= fromIdx ? 'right' : 'left');
      setActiveTab(nextTab);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [activeTab, setActiveTab]
  );

  const tabViewKey = activeTab === 'today' && showingLoadOut ? 'today-loadout' : activeTab;

  const tabAnimClass =
    tabSlideDir === 'right'
      ? 'animate-tab-right'
      : tabSlideDir === 'left'
        ? 'animate-tab-left'
        : '';

  return (
    <div className="min-h-full w-full bg-[#FFFFFF] flex justify-center">
      <div className="relative w-full max-w-[460px] min-h-screen bg-[#FFFFFF] flex flex-col">
        {/* Top Header with generous status-bar clearance & swipeable Date navigation */}
        <header
          className="sticky top-0 z-20 bg-white/95 backdrop-blur-md px-4 pb-3"
          style={{ paddingTop: 'calc(max(var(--sat), 14px) + 14px)' }}
        >
          <div className="flex items-center justify-between gap-2">
            {activeTab === 'today' ? (
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <h1 className="text-[27px] font-bold tracking-[-0.025em] text-[#171717] leading-tight">
                  Timora
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-[10.5px] font-extrabold shrink-0">
                  <Timer className="w-3 h-3" />
                  Live 24h
                </span>
              </div>
            ) : (
              <h1 className="text-[27px] font-bold tracking-[-0.025em] text-[#171717] leading-tight">
                {activeTab === 'calendar'
                  ? 'Calendar'
                  : activeTab === 'streak'
                    ? 'Fire Streak'
                    : activeTab === 'account'
                      ? 'Account'
                      : 'Settings'}
              </h1>
            )}

            {activeTab === 'today' ? (
              <div className="flex items-center gap-2 shrink-0">
                {authReady && !authUser && (
                  <button
                    type="button"
                    aria-label="Login with Google"
                    onClick={() => {
                      hapticTap();
                      setShowAuthModal(true);
                    }}
                    className="h-10 px-3.5 rounded-full bg-[#171717] text-white text-[12.5px] font-bold inline-flex items-center gap-1.5 shadow-sm active:scale-95 transition shrink-0"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Login
                  </button>
                )}
                {!showingLoadOut && (
                  <button
                    type="button"
                    aria-label="Filter habits"
                    onClick={() => {
                      hapticTap();
                      setShowFilters((prev) => !prev);
                    }}
                    className={`w-10 h-10 rounded-full border flex items-center justify-center shrink-0 transition active:scale-95 ${
                      showFilters || filterMode !== 'all'
                        ? 'bg-[#171717] border-[#171717] text-white'
                        : 'bg-neutral-50 border-neutral-200/80 text-neutral-700'
                    }`}
                  >
                    <ListFilter className="w-[18px] h-[18px]" />
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  replayOnboarding();
                }}
                className="px-3.5 h-10 rounded-full bg-[#F7F6F2] border border-neutral-200/70 text-[11.5px] font-bold text-neutral-700 active:scale-95 transition"
              >
                Timora
              </button>
            )}
          </div>

          {activeTab === 'today' && canAccessLoadOut && (
            <div className="mt-2.5 flex items-center p-1 rounded-full bg-[#F4F4F5] border border-neutral-200/70">
              {([
                { id: 'habits' as const, label: 'Habits' },
                { id: 'loadout' as const, label: 'Load Out' },
              ]).map((modeOpt) => {
                const active = todayMode === modeOpt.id;
                return (
                  <button
                    key={modeOpt.id}
                    type="button"
                    onClick={() => {
                      hapticTap();
                      if (todayMode !== modeOpt.id) {
                        setTabSlideDir(modeOpt.id === 'loadout' ? 'right' : 'left');
                        setTodayMode(modeOpt.id);
                      }
                    }}
                    className={`flex-1 h-8 rounded-full text-[12px] font-bold transition ${
                      active
                        ? 'bg-[#171717] text-white shadow-xs'
                        : 'text-neutral-600'
                    }`}
                  >
                    {modeOpt.label}
                    {modeOpt.id === 'loadout' && isLoadOutBeta && (
                      <span
                        className={`ml-1.5 text-[9.5px] font-extrabold uppercase tracking-wide ${
                          active ? 'text-sky-300' : 'text-sky-700'
                        }`}
                      >
                        Beta
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'today' && !showingLoadOut && (
            <OverallLevelBar
              status={overallStatus}
              gender={userProfile?.gender ?? 'boy'}
              activeCount={activeHabits.length}
              closestDayProgressPct={closestDayProgressPct}
              bestStreakDays={bestStreakDays}
              equippedTitle={equippedTitleObj}
              unlockedBadgesCount={achievementSummary.unlockedCount}
              onOpen={() => setShowOverallSheet(true)}
            />
          )}

          {activeTab === 'today' && !showingLoadOut && (showFilters || filterMode === 'archived') && (
            <div className="mt-2.5 flex gap-1.5 overflow-x-auto no-scrollbar animate-fade-pop">
              {FILTER_OPTIONS.map((opt) => {
                const active = filterMode === opt.id;
                const badgeCount = opt.id === 'archived' ? archivedHabits.length : 0;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      hapticTap();
                      setFilterMode(opt.id);
                    }}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-[11.5px] font-bold transition ${
                      active
                        ? 'bg-[#171717] text-white'
                        : 'bg-[#F5F5F4] text-neutral-700'
                    }`}
                  >
                    {opt.label}
                    {badgeCount > 0 && ` (${badgeCount})`}
                  </button>
                );
              })}
            </div>
          )}
        </header>

        <main className="flex-1 overflow-x-clip">
          <div key={tabViewKey} className={tabAnimClass}>
          {activeTab === 'today' && showingLoadOut ? (
            <LoadOutView
              items={displayLoadOutItems}
              gender={loadOutPreviewGender}
              bodyTemplate={loadOutBodyTemplate}
              isSandboxOnly={isLoadOutSandbox}
              isBeta={isLoadOutBeta}
              nowMs={nowMs}
              onChangeGender={setLoadOutPreviewGender}
              onChangeBodyTemplate={setLoadOutBodyTemplate}
              onOpenAdd={() => setShowAddLoadOut(true)}
              onOpenWhy21={() => setShowWhy21Modal(true)}
              onSelectItem={(it) => setSelectedLoadOutId(it.id)}
            />
          ) : activeTab === 'today' && (
            <div className="px-4 pt-1 pb-32 space-y-3">
              {effectiveDemoMode && (
                <div className="rounded-2xl bg-amber-50 border border-amber-300/90 px-3.5 py-2.5 flex items-center justify-between gap-2 animate-fade-pop">
                  <div className="min-w-0">
                    <p className="text-[12px] font-extrabold text-amber-950 truncate">
                      🧪 Sandbox Workspace Active
                    </p>
                    <p className="text-[10.5px] font-medium text-amber-800 truncate">
                      Test freely — your real habits & cloud data are safe.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap();
                      setDemoMode(false);
                    }}
                    className="shrink-0 h-8 px-3 rounded-full bg-[#171717] text-white text-[11px] font-bold active:scale-95 transition"
                  >
                    Exit
                  </button>
                </div>
              )}

              {filteredHabits.length === 0 ? (
                <div className="mt-8 rounded-[28px] bg-[#FAF9F6] border border-neutral-200/70 p-7 text-center flex flex-col items-center">
                  <CloudBallMascot
                    variant={filterMode === 'archived' ? 'archiveEmpty' : 'empty'}
                    size={150}
                  />
                  <h2 className="font-serif text-[25px] text-[#171717] mt-2">
                    {filterMode === 'archived'
                      ? 'Bucket is empty'
                      : activeHabits.length === 0
                        ? 'Add your first habit'
                        : 'Nothing in this filter'}
                  </h2>
                  <p className="text-[13.5px] text-neutral-600 mt-1.5 max-w-[250px]">
                    {filterMode === 'archived'
                      ? 'Habits you archive will wait safely right here.'
                      : activeHabits.length === 0
                        ? 'Tap the green + button below to start clean at Day 0.'
                        : 'Switch back to All to see every active habit bar.'}
                  </p>
                  {filterMode !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setFilterMode('all')}
                      className="mt-4 px-4 py-2.5 rounded-full bg-[#171717] text-white text-[13px] font-semibold"
                    >
                      Show active habits
                    </button>
                  )}
                </div>
              ) : (
                filteredHabits.map((habit, idx) => (
                  <HabitBarCard
                    key={habit.id}
                    habit={habit}
                    nowMs={nowMs}
                    index={idx}
                    isSwipeOpen={openSwipeHabitId === habit.id}
                    onSwipeOpenChange={setOpenSwipeHabitId}
                    onPressFall={(h) => setFallCandidate(h)}
                    onOpenDetail={(h) => {
                      hapticTap();
                      setSelectedHabitId(h.id);
                    }}
                    onEdit={(h) => {
                      setEditingHabit(h);
                      setShowAddSheet(true);
                    }}
                    onRequestDelete={(h) => setDeleteCandidate(h)}
                  />
                ))
              )}

              {filteredHabits.length > 0 && (
                <div className="pt-3 flex items-center justify-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] font-medium text-neutral-500">
                  <span className="whitespace-nowrap">Swipe right: Edit</span>
                  <span>•</span>
                  <span className="whitespace-nowrap">Swipe left: Fall & Delete</span>
                  <span>•</span>
                  <span className="whitespace-nowrap">Hold: Days+</span>
                </div>
              )}
            </div>
          )}

          {activeTab === 'streak' && (
            <StreakView
              habits={unlockedFireHabits}
              todayDate={currentDate}
              todayISO={todayISO}
              nowMs={nowMs}
              onPressFall={(h) => setFallCandidate(h)}
              onOpenDetail={(h) => setSelectedHabitId(h.id)}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              habits={activeHabits}
              today={currentDate}
              overallStatus={overallStatus}
              gender={userProfile?.gender ?? 'boy'}
              hasLastWeekRecap={latestCompletedRecap.hasActivity}
              onOpenLastWeekRecap={() => {
                setWeeklyRecapData(latestCompletedRecap);
                setShowWeeklyRecap(true);
              }}
              onSelectHabit={(h) => setSelectedHabitId(h.id)}
            />
          )}

          {activeTab === 'account' && (
            <AccountView
              userProfile={userProfile}
              overallStatus={overallStatus}
              bestStreakDays={bestStreakDays}
              authUser={authUser}
              syncStatus={syncStatus}
              lastSyncedLabel={lastSyncedLabel}
              achievementsUnlocked={achievementSummary.unlockedCount}
              achievementsTotal={achievementSummary.totalCount}
              unlockedBadges={unlockedBadges}
              featuredBadge={featuredBadge}
              spendableXp={spendableXp}
              equippedCardId={equippedCardId}
              equippedTitleId={equippedTitleId}
              onEditProfile={() => setEditingProfileModal(true)}
              onOpenEvolution={() => setShowOverallSheet(true)}
              onOpenAchievements={() => setShowAchievementsModal(true)}
              onOpenXpShop={() => setShowXpShopModal(true)}
              onOpenShareStory={() => {
                setShareStoryHabitId(null);
                setShowShareStory(true);
              }}
              onOpenAuth={() => setShowAuthModal(true)}
              onSyncNow={() => void handleManualSync()}
              onRequestSignOut={() => {
                setConfirmError(null);
                setSignOutForceReady(false);
                setPendingConfirm('signOut');
              }}
              onRequestDeleteAccount={() => {
                setConfirmError(null);
                setSignOutForceReady(false);
                setPendingConfirm('deleteAccount');
              }}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              demoMode={effectiveDemoMode}
              canUseDemoMode={isDemoAdmin}
              reminderEnabled={reminderEnabled}
              reminderTime={reminderTime}
              reminderNotice={reminderNotice}
              hasAvailableUpdate={!IS_PLAY_BUILD && ota.hasAvailableUpdate}
              availableVersionName={ota.availableUpdate?.versionName}
              installedVersionName={ota.installedVersionName}
              highlightOtaSignal={highlightOtaSignal}
              appLockEnabled={appLockCfg.enabled}
              onOpenAppLock={() => setShowAppLockSettings(true)}
              onCheckForUpdate={() => void otaController.openFromToolbar()}
              onToggleDemoMode={(enabled) => {
                setDemoMode(enabled);
                if (enabled) {
                  setActiveTab('today');
                }
              }}
              onChangeReminder={(en, t) => void handleChangeReminder(en, t)}
              onReplayOnboarding={replayOnboarding}
              onClearReminderNotice={handleClearReminderNotice}
              onRequestClearAll={() => {
                setConfirmError(null);
                setPendingConfirm('clearAll');
              }}
            />
          )}
          </div>
        </main>

        <BottomNav
          activeTab={activeTab}
          hasUpdateDot={!IS_PLAY_BUILD && ota.hasAvailableUpdate}
          showFireTab={showFireTab}
          fireStreakDays={topFireStreakDays}
          onChangeTab={handleChangeTab}
          onAdd={() => {
            if (showingLoadOut) {
              setShowAddLoadOut(true);
            } else {
              setEditingHabit(null);
              setShowAddSheet(true);
            }
          }}
        />

        {lastSlipHabitTitle && (
          <div
            className="fixed inset-x-4 z-40 flex justify-center animate-fade-pop"
            style={{ bottom: 'calc(var(--sab) + 92px)' }}
          >
            <div className="w-full max-w-[400px] rounded-3xl bg-[#171717] text-white px-4 py-3 shadow-2xl flex items-center gap-3">
              <CloudBallMascot variant="comfort" size={58} />
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-bold truncate">
                  Timer restarted fresh.
                </p>
                <p className="text-[11.5px] text-neutral-300 leading-snug">
                  “{lastSlipHabitTitle}” logged in Fall history — your best streak is saved.
                </p>
              </div>
              <button
                type="button"
                onClick={clearSlipToast}
                aria-label="Dismiss"
                className="-mr-1 w-10 h-10 rounded-full flex items-center justify-center shrink-0"
              >
                <span className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center">
                  <X className="w-3.5 h-3.5" />
                </span>
              </button>
            </div>
          </div>
        )}

        <HabitDetailSheet
          habit={selectedHabit}
          nowMs={nowMs}
          demoMode={effectiveDemoMode}
          onClose={() => setSelectedHabitId(null)}
          onPressFall={(h) => setFallCandidate(h)}
          onAdvanceDemoDay={handleAdvanceDemo}
          onToggleArchive={(h) => {
            const updated = toggleArchiveHabit(h.id);
            syncSingleHabit(updated);
          }}
          onEdit={(h) => {
            setSelectedHabitId(null);
            setEditingHabit(h);
            setShowAddSheet(true);
          }}
          onShareStory={(h) => {
            setSelectedHabitId(null);
            setShareStoryHabitId(h.id);
            setShowShareStory(true);
          }}
          onRequestDelete={(h) => setDeleteCandidate(h)}
        />

        <FallModal
          habit={fallCandidate}
          nowMs={nowMs}
          onCancel={() => setFallCandidate(null)}
          onSubmitFall={handleSubmitFall}
        />

        <AddHabitSheet
          open={showAddSheet}
          editingHabit={editingHabit}
          onClose={() => {
            setShowAddSheet(false);
            setEditingHabit(null);
          }}
          onSave={handleSaveHabit}
        />

        {canAccessLoadOut && (
          <>
            <AddLoadOutModal
              open={showAddLoadOut}
              gender={loadOutPreviewGender}
              bodyTemplate={loadOutBodyTemplate}
              existingPresetIds={displayLoadOutItems.map((it) => it.presetId)}
              onClose={() => setShowAddLoadOut(false)}
              onAdd={(presetId) => {
                if (isLoadOutSandbox) {
                  addDemoLoadOut(presetId);
                } else {
                  addLoadOutHabit(presetId);
                }
              }}
            />
            <LoadOutDetailModal
              item={selectedLoadOutItem}
              gender={loadOutPreviewGender}
              bodyTemplate={loadOutBodyTemplate}
              isSandboxOnly={isLoadOutSandbox}
              isBeta={isLoadOutBeta}
              nowMs={nowMs}
              onClose={() => setSelectedLoadOutId(null)}
              onAdvanceDays={advanceDemoLoadOutDays}
              onSetDays={setDemoLoadOutDays}
              onReplayDrop={replayDemoLoadOutDrop}
              onFallReset={isLoadOutSandbox ? resetDemoLoadOutFall : resetLoadOutHabitFall}
              onRemove={isLoadOutSandbox ? removeDemoLoadOut : removeLoadOutHabit}
            />
            <Why21ScienceModal
              open={showWhy21Modal}
              onClose={() => setShowWhy21Modal(false)}
            />
          </>
        )}

        <OverallLevelSheet
          open={showOverallSheet}
          status={overallStatus}
          gender={userProfile?.gender ?? 'boy'}
          demoMode={effectiveDemoMode}
          equippedTitle={equippedTitleObj}
          featuredBadge={featuredBadge}
          unlockedBadgesCount={achievementSummary.unlockedCount}
          totalBadgesCount={achievementSummary.totalCount}
          onShareJourney={() => {
            setShowOverallSheet(false);
            setShareStoryHabitId(null);
            setShowShareStory(true);
          }}
          onClose={() => setShowOverallSheet(false)}
          onBoostTop5={handleBoostTop5}
        />

        <DeleteConfirmModal
          habitTitle={deleteCandidate?.title ?? null}
          onCancel={() => setDeleteCandidate(null)}
          onConfirm={handleDeleteHabitConfirmed}
          onArchiveInstead={
            deleteCandidate && !deleteCandidate.archived
              ? () => {
                  const target = deleteCandidate;
                  setDeleteCandidate(null);
                  setSelectedHabitId(null);
                  const updated = toggleArchiveHabit(target.id);
                  syncSingleHabit(updated);
                }
              : undefined
          }
        />

        {confirmModalCopy && (
          <ConfirmActionModal
            open={Boolean(pendingConfirm)}
            title={confirmModalCopy.title}
            description={confirmModalCopy.description}
            confirmLabel={confirmModalCopy.confirmLabel}
            tone={confirmModalCopy.tone}
            mascot={confirmModalCopy.mascot}
            busy={confirmBusy}
            errorMessage={confirmError}
            forceActionLabel={
              pendingConfirm === 'signOut' && signOutForceReady
                ? 'Sign out anyway'
                : null
            }
            onForceAction={() => void handleConfirmAction(true)}
            onCancel={() => {
              setPendingConfirm(null);
              setConfirmError(null);
              setSignOutForceReady(false);
            }}
            onConfirm={() => void handleConfirmAction(false)}
          />
        )}

        <LevelCelebrationModal
          payload={celebration}
          gender={userProfile?.gender ?? 'boy'}
          onClose={clearCelebration}
        />

        {!IS_PLAY_BUILD && (
          <>
            <OtaFloatingPopup
              visible={
                !showOnboardingOverlay &&
                ota.hasAvailableUpdate &&
                !ota.popupDismissed &&
                activeTab !== 'settings' &&
                ota.uiState.kind === 'hidden'
              }
              versionName={ota.availableUpdate?.versionName ?? ''}
              onGoToUpdate={handleGoToUpdate}
              onDismiss={() => otaController.dismissPopup()}
            />

            <OtaUpdateDialog
              uiState={ota.uiState}
              installedVersionName={ota.installedVersionName}
              onClose={() => otaController.closeDialog()}
              onDownload={(info) => void otaController.startDownload(info)}
              onCancelDownload={() => void otaController.cancelDownload()}
              onRetryCheck={() => void otaController.checkManually()}
              onOpenPermissionSettings={() => void otaController.openInstallPermissionSettings()}
              onRetryInstallPending={() => void otaController.retryInstallPending()}
            />
          </>
        )}

        {/* First-launch, missing-profile, OR post-update onboarding wizard + story! */}
        {(showOnboardingOverlay || editingProfileModal) && (
          <OnboardingFlow
            initialProfile={userProfile}
            skipProfileStep={
              !editingProfileModal &&
              Boolean(
                hasSeenOnboarding &&
                  userProfile &&
                  !(userProfile.name === 'Champion' && !userProfile.biggestHabit)
              )
            }
            editProfileOnly={editingProfileModal}
            isSignedIn={Boolean(authUser)}
            onCancelEdit={() => setEditingProfileModal(false)}
            onSaveProfile={handleSaveProfile}
            onComplete={() => {
              if (editingProfileModal) {
                setEditingProfileModal(false);
              } else {
                completeOnboarding();
              }
            }}
          />
        )}

        {/* 2x daily random Google login reminder popup (5–6 hours apart) while signed out */}
        <LoginNudgeModal
          open={showLoginNudge && !showOnboardingOverlay && !authUser && !showAuthModal}
          onSuccess={(user) => {
            setAuthUser(user);
            setShowLoginNudge(false);
          }}
          onDismiss={() => setShowLoginNudge(false)}
        />

        {/* NoFap / Retention encouragement modal */}
        <NoFapStartModal
          open={Boolean(nofapPromptTitle) && !showOnboardingOverlay}
          habitTitle={nofapPromptTitle ?? ''}
          onClose={() => setNofapPromptTitle(null)}
        />

        {/* Google-only modal sign-in triggered from Settings */}
        {showAuthModal && (
          <AuthScreen
            isModal
            onSuccess={(user) => {
              setAuthUser(user);
              setShowAuthModal(false);
            }}
            onContinueGuest={() => setShowAuthModal(false)}
            onClose={() => setShowAuthModal(false)}
          />
        )}

        <AchievementsModal
          open={showAchievementsModal}
          context={achievementContext}
          pinnedAchievementId={pinnedAchievementId}
          onPinAchievement={(id) => {
            setPinnedAchievementId(id);
            syncMetaIfSignedIn();
          }}
          onClose={() => setShowAchievementsModal(false)}
        />

        <ShareStoryModal
          open={showShareStory}
          habits={workspaceHabits}
          initialHabitId={shareStoryHabitId}
          overallStatus={overallStatus}
          userName={userProfile?.name || 'Champion'}
          gender={userProfile?.gender ?? 'boy'}
          equippedTitle={equippedTitleObj}
          featuredBadge={featuredBadge}
          onClose={() => setShowShareStory(false)}
        />

        <WeeklyRecapModal
          open={showWeeklyRecap}
          recap={weeklyRecapData}
          equippedCardId={equippedCardId}
          onClose={() => setShowWeeklyRecap(false)}
        />

        <XpShopModal
          open={showXpShopModal}
          totalEarnedXp={overallStatus.totalXp}
          overallLevel={overallStatus.level}
          spentXp={spentXp}
          unlockedShopIds={unlockedShopIds}
          equippedCardId={equippedCardId}
          equippedTitleId={equippedTitleId}
          userName={userProfile?.name || 'Champion'}
          onUnlock={(id) => {
            const res = unlockShopItem(id, overallStatus.totalXp);
            if (res.ok) syncMetaIfSignedIn();
            return res;
          }}
          onEquip={(id, kind) => {
            equipShopItem(id, kind);
            syncMetaIfSignedIn();
          }}
          onClose={() => setShowXpShopModal(false)}
        />

        <AppLockSettingsModal
          open={showAppLockSettings}
          config={appLockCfg}
          biometricAvailable={biometricAvail.available}
          biometricReason={biometricAvail.reason}
          onConfigChange={(next) => {
            setAppLockCfg(next);
            if (!next.enabled) setIsAppLocked(false);
          }}
          onLockNow={() => setIsAppLocked(true)}
          onClose={() => setShowAppLockSettings(false)}
        />

        {isAppLocked && appLockCfg.enabled && (
          <AppLockScreen
            config={appLockCfg}
            userName={userProfile?.name}
            biometricAvailable={biometricAvail.available}
            authUserUid={authUser?.uid ?? null}
            authUserEmail={authUser?.email ?? null}
            onUnlock={handleUnlockApp}
            onConfigChange={(next) => {
              setAppLockCfg(next);
              if (!next.enabled) setIsAppLocked(false);
            }}
            onForgotPinGuestReset={() => {
              resetLocalAccountSession();
              setAppLockCfg({
                enabled: false,
                biometricEnabled: false,
                pinHash: '',
                pinSalt: '',
              });
              setIsAppLocked(false);
            }}
            onBiometricPromptState={handleBiometricPromptState}
          />
        )}
      </div>
    </div>
  );
}

export default App;
