import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { addDays, format } from 'date-fns';
import Lenis from 'lenis';
import { ChevronLeft, ChevronRight, ListFilter, RotateCcw, X } from 'lucide-react';
import { AddHabitSheet } from './components/AddHabitSheet';
import { AuthScreen } from './components/AuthScreen';
import { BottomNav } from './components/BottomNav';
import { CalendarView } from './components/CalendarView';
import { CloudBallMascot } from './components/CloudBallMascot';
import { ConfirmActionModal } from './components/ConfirmActionModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { HabitBarCard } from './components/HabitBarCard';
import { HabitDetailSheet } from './components/HabitDetailSheet';
import { LevelCelebrationModal } from './components/LevelCelebrationModal';
import { LoginNudgeModal } from './components/LoginNudgeModal';
import { NoFapStartModal } from './components/NoFapStartModal';
import { OnboardingFlow } from './components/OnboardingFlow';
import { OtaFloatingPopup } from './components/OtaFloatingPopup';
import { OtaUpdateDialog } from './components/OtaUpdateDialog';
import { OverallLevelBar } from './components/OverallLevelBar';
import { OverallLevelSheet } from './components/OverallLevelSheet';
import { SettingsView } from './components/SettingsView';
import { StreakView } from './components/StreakView';
import { IS_PLAY_BUILD } from './config/legal';
import { computeOverallLevel } from './config/overallLevels';
import { useCurrentDateKey } from './hooks/useCurrentDateKey';
import {
  deleteAllHabitsFromCloud,
  deleteAllUserCloudData,
  deleteHabitFromCloud,
  pullUserSnapshotFromCloud,
  pushAllToCloud,
  pushUserMetaToCloud,
  upsertHabitToCloud,
} from './services/cloudSync';
import {
  auth,
  deleteAccountTimora,
  mapAuthError,
  onAuthStateChanged,
  signOutTimora,
  type FirebaseUser,
} from './services/firebase';
import { otaController } from './services/otaUpdateService';
import { syncDailyReminderNotification } from './services/reminders';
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
  getUnlockedFireStreakHabits,
  isNoFapHabitText,
} from './utils/nofapDetector';

const FILTER_OPTIONS: Array<{ id: FilterMode; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'To Do' },
  { id: 'done', label: 'Done' },
  { id: 'saiyan', label: 'Saiyan ⚡' },
  { id: 'archived', label: 'Archived' },
];

type PendingConfirm = null | 'clearAll' | 'signOut' | 'deleteAccount';

export function App() {
  const {
    habits,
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
    setGender,
    replayOnboarding,
    replaceHabitsFromCloud,
    applyCloudMeta,
    resetLocalAccountSession,
    setActiveTab,
    setFilterMode,
    setDemoMode,
    setReminder,
    toggleArchiveHabit,
    clearCelebration,
    clearSlipToast,
    addHabit,
    updateHabit,
    deleteHabit,
    toggleTodayCheckIn,
    advanceDemoDay,
    boostTop5DemoDay,
    recordSlipReset,
    clearAllHabits,
  } = useTimoraStore();

  const { currentDate, todayISO } = useCurrentDateKey();
  // Day offset relative to today (0 = today, -1 = yesterday, never positive/future)
  const [selectedDayOffset, setSelectedDayOffset] = useState(0);
  const selectedDate = useMemo(
    () => addDays(currentDate, selectedDayOffset),
    [currentDate, selectedDayOffset]
  );
  const selectedDateISO = format(selectedDate, 'yyyy-MM-dd');
  const formattedSelectedDate =
    selectedDayOffset === 0
      ? format(selectedDate, 'EEE, MMMM d')
      : format(selectedDate, 'EEE, MMM d');

  // Date header horizontal swipe tracking
  const dateSwipeStartXRef = useRef<number | null>(null);

  const [showAddSheet, setShowAddSheet] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<Habit | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showOverallSheet, setShowOverallSheet] = useState(false);
  const [highlightOtaSignal, setHighlightOtaSignal] = useState(0);
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showLoginNudge, setShowLoginNudge] = useState(false);
  const [nofapPromptTitle, setNofapPromptTitle] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [lastSyncedLabel, setLastSyncedLabel] = useState<string | null>(null);
  const [reminderNotice, setReminderNotice] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const hydratedForUidRef = useRef<string | null>(null);
  const pullInFlightUidRef = useRef<string | null>(null);
  const prevUidRef = useRef<string | null>(null);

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
    });
  }, [authUser, habits, userProfile, reminderEnabled, reminderTime]);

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

  // Twice-daily random Google login reminder popup (strictly >= 5-6 hours apart!) while signed out
  useEffect(() => {
    if (showOnboardingOverlay || authUser || showAuthModal) {
      setShowLoginNudge(false);
      return;
    }

    let timer: number | null = null;
    const checkOrSchedule = () => {
      if (shouldShowLoginNudgeNow(false)) {
        markLoginNudgeShown();
        setShowLoginNudge(true);
        return;
      }
      const delay = getNextLoginNudgeDelayMs(false);
      if (delay !== null && delay <= 24 * 60 * 60 * 1000) {
        timer = window.setTimeout(checkOrSchedule, Math.max(2000, delay));
      }
    };

    // Short polite grace period after onboarding closes so app feels smooth first
    timer = window.setTimeout(checkOrSchedule, 2500);

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        if (shouldShowLoginNudgeNow(false)) {
          markLoginNudgeShown();
          setShowLoginNudge(true);
        }
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      if (timer !== null) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [showOnboardingOverlay, authUser, showAuthModal]);

  // Strict per-account Firebase Auth hydration (ZERO cross-account data bleed!)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      const previousUid = prevUidRef.current;
      prevUidRef.current = user?.uid ?? null;
      setAuthUser(user);

      if (!user) {
        hydratedForUidRef.current = null;
        pullInFlightUidRef.current = null;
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
      const guestHabitsBeforeSwitch = previousUid
        ? []
        : useTimoraStore.getState().habits.filter((h) => !h.id.startsWith('seed-'));
      const guestProfileBeforeSwitch = previousUid
        ? null
        : useTimoraStore.getState().userProfile;

      if (previousUid && previousUid !== user.uid) {
        resetLocalAccountSession();
      }

      // Show this account's own private offline cache while pulling Firestore
      const cached = readAccountLocalCache(user.uid);
      if (cached) {
        replaceHabitsFromCloud(cached.habits);
        applyCloudMeta({
          userProfile: cached.userProfile,
          reminderEnabled: cached.reminderEnabled,
          reminderTime: cached.reminderTime,
        });
      } else if (previousUid && previousUid !== user.uid) {
        replaceHabitsFromCloud([]);
      }

      pullInFlightUidRef.current = user.uid;
      setSyncStatus('syncing');

      try {
        const snapshot = await pullUserSnapshotFromCloud(user.uid);

        if (snapshot.habits.length > 0) {
          // Account already has cloud habits -> strictly use this account's own cloud data!
          replaceHabitsFromCloud(snapshot.habits);
          applyCloudMeta(snapshot.meta);
        } else if (!previousUid && guestHabitsBeforeSwitch.length > 0) {
          // First-time sign-in from guest session into a brand-new empty account -> safely save guest habits!
          replaceHabitsFromCloud(guestHabitsBeforeSwitch);
          const fresh = useTimoraStore.getState();
          await pushAllToCloud(user.uid, guestHabitsBeforeSwitch, {
            displayName: user.displayName ?? guestProfileBeforeSwitch?.name ?? fresh.userProfile?.name,
            reminderEnabled: fresh.reminderEnabled,
            reminderTime: fresh.reminderTime,
            userProfile: snapshot.meta.userProfile ?? guestProfileBeforeSwitch ?? fresh.userProfile,
          });
          if (snapshot.meta.userProfile) applyCloudMeta(snapshot.meta);
        } else {
          // Brand-new empty account (or switching into empty Account B) -> strictly EMPTY (zero bleed!)
          replaceHabitsFromCloud([]);
          applyCloudMeta(snapshot.meta);
          if (!snapshot.meta.userProfile && guestProfileBeforeSwitch) {
            const fresh = useTimoraStore.getState();
            await pushUserMetaToCloud(user.uid, {
              displayName: user.displayName ?? guestProfileBeforeSwitch.name,
              reminderEnabled: fresh.reminderEnabled,
              reminderTime: fresh.reminderTime,
              userProfile: guestProfileBeforeSwitch,
            });
          }
        }

        const postState = useTimoraStore.getState();
        saveAccountLocalCache(user.uid, {
          habits: postState.habits,
          userProfile: postState.userProfile,
          reminderEnabled: postState.reminderEnabled,
          reminderTime: postState.reminderTime,
        });

        hydratedForUidRef.current = user.uid;
        setSyncStatus('synced');
        setLastSyncedLabel(format(new Date(), 'h:mm a'));
      } catch {
        setSyncStatus('error');
      } finally {
        pullInFlightUidRef.current = null;
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncMetaIfSignedIn = (
    patchUserProfile?: UserProfile | null,
    nextReminderEnabled?: boolean,
    nextReminderTime?: string
  ) => {
    const uid = authUser?.uid;
    if (!uid || hydratedForUidRef.current !== uid) return;
    const state = useTimoraStore.getState();
    setSyncStatus('syncing');
    pushUserMetaToCloud(uid, {
      displayName: authUser?.displayName ?? state.userProfile?.name,
      reminderEnabled: nextReminderEnabled ?? state.reminderEnabled,
      reminderTime: nextReminderTime ?? state.reminderTime,
      userProfile: patchUserProfile !== undefined ? patchUserProfile : state.userProfile,
    })
      .then(() => {
        setSyncStatus('synced');
        setLastSyncedLabel(format(new Date(), 'h:mm a'));
      })
      .catch(() => setSyncStatus('error'));
  };

  const syncSingleHabit = (habit: Habit | null) => {
    const uid = authUser?.uid;
    if (!habit || !uid || hydratedForUidRef.current !== uid) return;
    setSyncStatus('syncing');
    upsertHabitToCloud(uid, habit)
      .then(() => {
        setSyncStatus('synced');
        setLastSyncedLabel(format(new Date(), 'h:mm a'));
      })
      .catch(() => setSyncStatus('error'));
  };

  // Android Hardware Back Button hierarchy
  const backStateRef = useRef({
    otaDialogOpen: false,
    otaDownloading: false,
    deleteOpen: false,
    confirmOpen: false,
    nudgeOpen: false,
    nofapOpen: false,
    celebrationOpen: false,
    authModalOpen: false,
    addOpen: false,
    overallOpen: false,
    detailOpen: false,
    replayOpen: false,
    activeTab: 'today' as ActiveTab,
  });
  backStateRef.current = {
    otaDialogOpen: !IS_PLAY_BUILD && ota.uiState.kind !== 'hidden',
    otaDownloading: !IS_PLAY_BUILD && ota.uiState.kind === 'downloading',
    deleteOpen: Boolean(deleteCandidate),
    confirmOpen: Boolean(pendingConfirm) && !confirmBusy,
    nudgeOpen: showLoginNudge,
    nofapOpen: Boolean(nofapPromptTitle),
    celebrationOpen: Boolean(celebration),
    authModalOpen: showAuthModal,
    addOpen: showAddSheet,
    overallOpen: showOverallSheet,
    detailOpen: Boolean(selectedHabitId),
    replayOpen: showOnboardingOverlay && hasSeenOnboarding,
    activeTab,
  };

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let removeHandle: (() => void) | null = null;

    CapApp.addListener('backButton', () => {
      const s = backStateRef.current;
      if (s.otaDialogOpen) {
        if (!s.otaDownloading) otaController.closeDialog();
      } else if (s.confirmOpen) {
        setPendingConfirm(null);
        setConfirmError(null);
      } else if (s.deleteOpen) {
        setDeleteCandidate(null);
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
      } else if (s.replayOpen) {
        completeOnboarding();
      } else if (s.activeTab !== 'today') {
        setActiveTab('today');
      } else {
        CapApp.minimizeApp().catch(() => {});
      }
    })
      .then((h) => {
        removeHandle = () => {
          h.remove().catch(() => {});
        };
      })
      .catch(() => {});

    return () => {
      if (removeHandle) removeHandle();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleManualSync = async () => {
    if (!authUser) {
      setShowAuthModal(true);
      return;
    }
    setSyncStatus('syncing');
    try {
      const fresh = useTimoraStore.getState();
      await pushAllToCloud(
        authUser.uid,
        fresh.habits,
        {
          displayName: authUser.displayName ?? fresh.userProfile?.name,
          reminderEnabled: fresh.reminderEnabled,
          reminderTime: fresh.reminderTime,
          userProfile: fresh.userProfile,
        },
        { pruneRemoteDeletions: true }
      );
      hydratedForUidRef.current = authUser.uid;
      setSyncStatus('synced');
      setLastSyncedLabel(format(new Date(), 'h:mm a'));
    } catch {
      setSyncStatus('error');
    }
  };

  const handleChangeReminder = async (enabled: boolean, time?: string) => {
    const nextTime = time ?? reminderTime;
    setReminderNotice(null);
    const res = await syncDailyReminderNotification(enabled, nextTime);
    setReminder(res.enabled, nextTime);
    if (res.message) setReminderNotice(res.message);
    syncMetaIfSignedIn(undefined, res.enabled, nextTime);
  };

  const handleSelectGender = (gender: 'boy' | 'girl') => {
    setGender(gender);
    syncMetaIfSignedIn(useTimoraStore.getState().userProfile);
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

  const handleConfirmAction = async () => {
    if (!pendingConfirm) return;
    setConfirmError(null);

    if (pendingConfirm === 'clearAll') {
      clearAllHabits();
      setPendingConfirm(null);
      if (authUser && hydratedForUidRef.current === authUser.uid) {
        setSyncStatus('syncing');
        deleteAllHabitsFromCloud(authUser.uid)
          .then(() => {
            setSyncStatus('synced');
            setLastSyncedLabel(format(new Date(), 'h:mm a'));
          })
          .catch(() => setSyncStatus('error'));
      }
      return;
    }

    if (pendingConfirm === 'signOut') {
      setConfirmBusy(true);
      const oldUid = authUser?.uid;
      try {
        await signOutTimora().catch(() => {});
        if (oldUid) deleteAccountLocalCache(oldUid);
        hydratedForUidRef.current = null;
        prevUidRef.current = null;
        setAuthUser(null);
        setSyncStatus('idle');
        setLastSyncedLabel(null);
        resetLocalAccountSession();
        void syncDailyReminderNotification(false, reminderTime);
        setPendingConfirm(null);
      } finally {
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
      try {
        await deleteAccountTimora({
          wipeCloudData: deleteAllUserCloudData,
        });
        deleteAccountLocalCache(oldUid);
        hydratedForUidRef.current = null;
        prevUidRef.current = null;
        setAuthUser(null);
        setSyncStatus('idle');
        setLastSyncedLabel(null);
        resetLocalAccountSession();
        void syncDailyReminderNotification(false, reminderTime);
        setPendingConfirm(null);
      } catch (err: unknown) {
        setConfirmError(mapAuthError(err));
      } finally {
        setConfirmBusy(false);
      }
    }
  };

  const handleGoToUpdate = () => {
    otaController.dismissPopup();
    setActiveTab('settings');
    setHighlightOtaSignal((n) => n + 1);
  };

  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);
  const archivedHabits = useMemo(() => habits.filter((h) => h.archived), [habits]);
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
    () => habits.find((h) => h.id === selectedHabitId) ?? null,
    [habits, selectedHabitId]
  );

  const completedSelectedCount = useMemo(
    () => activeHabits.filter((h) => h.checkedDates.includes(selectedDateISO)).length,
    [activeHabits, selectedDateISO]
  );

  const isAllDoneSelected =
    activeHabits.length > 0 && completedSelectedCount === activeHabits.length;

  const overallStatus = useMemo(
    () => computeOverallLevel(activeHabits),
    [activeHabits]
  );

  const filteredHabits = useMemo(() => {
    switch (filterMode) {
      case 'archived':
        return archivedHabits;
      case 'pending':
        return activeHabits.filter((h) => !h.checkedDates.includes(selectedDateISO));
      case 'done':
        return activeHabits.filter((h) => h.checkedDates.includes(selectedDateISO));
      case 'saiyan':
        return activeHabits.filter((h) => h.days >= 50);
      default:
        return activeHabits;
    }
  }, [activeHabits, archivedHabits, filterMode, selectedDateISO]);

  const handleToggleCheck = (habit: Habit) => {
    if (habit.archived) return;
    const wasChecked = habit.checkedDates.includes(selectedDateISO);
    const result = toggleTodayCheckIn(habit.id, selectedDateISO);
    if (!wasChecked) {
      if (!result.didLevelUp) hapticSuccess();
    } else {
      hapticTap();
    }
    syncSingleHabit(result.updated);
  };

  const handleAdvanceDemo = (habit: Habit) => {
    if (habit.archived) return;
    const result = advanceDemoDay(habit.id, selectedDateISO);
    if (!result.didLevelUp) hapticSuccess();
    syncSingleHabit(result.updated);
  };

  const handleBoostTop5 = () => {
    const changed = boostTop5DemoDay(selectedDateISO);
    for (const h of changed) syncSingleHabit(h);
  };

  const handleSaveHabit = (data: {
    id?: string;
    title: string;
    note: string;
    icon: Habit['icon'];
    colorId: string;
  }) => {
    if (data.id) {
      const updated = updateHabit(data.id, {
        title: data.title,
        note: data.note,
        icon: data.icon,
        colorId: data.colorId,
      });
      syncSingleHabit(updated);
    } else {
      const created = addHabit({
        title: data.title,
        note: data.note,
        icon: data.icon,
        colorId: data.colorId,
      });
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
    const id = deleteCandidate.id;
    deleteHabit(id);
    setSelectedHabitId(null);
    setDeleteCandidate(null);
    if (authUser && hydratedForUidRef.current === authUser.uid) {
      setSyncStatus('syncing');
      deleteHabitFromCloud(authUser.uid, id)
        .then(() => {
          setSyncStatus('synced');
          setLastSyncedLabel(format(new Date(), 'h:mm a'));
        })
        .catch(() => setSyncStatus('error'));
    }
  };

  // Horizontal swipe handlers for Date Header (Pic 1!)
  const handleDateTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      dateSwipeStartXRef.current = e.touches[0].clientX;
    }
  };
  const handleDateTouchEnd = (e: React.TouchEvent) => {
    if (dateSwipeStartXRef.current === null || e.changedTouches.length === 0) return;
    const dx = e.changedTouches[0].clientX - dateSwipeStartXRef.current;
    dateSwipeStartXRef.current = null;
    if (dx > 38) {
      // Swipe right -> previous day
      hapticTap();
      setSelectedDayOffset((o) => o - 1);
    } else if (dx < -38 && selectedDayOffset < 0) {
      // Swipe left -> next day (up to Today)
      hapticTap();
      setSelectedDayOffset((o) => Math.min(0, o + 1));
    }
  };

  const confirmModalCopy = (() => {
    switch (pendingConfirm) {
      case 'clearAll':
        return {
          title: 'Clear all habits?',
          description: authUser
            ? 'This removes all habits from this device and your private cloud backup. This cannot be undone.'
            : 'This removes all habits from this device. This cannot be undone.',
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
              <div
                className="flex items-center gap-1 min-w-0 flex-1 touch-pan-y select-none"
                onTouchStart={handleDateTouchStart}
                onTouchEnd={handleDateTouchEnd}
              >
                <button
                  type="button"
                  aria-label="Previous day"
                  onClick={() => {
                    hapticTap();
                    setSelectedDayOffset((o) => o - 1);
                  }}
                  className="-ml-2 w-9 h-9 rounded-full flex items-center justify-center text-neutral-500 hover:bg-neutral-100 active:scale-90 transition shrink-0"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="min-w-0 flex items-center gap-2">
                  <h1 className="text-[21px] font-bold tracking-[-0.025em] text-[#171717] leading-tight whitespace-nowrap">
                    {formattedSelectedDate}
                  </h1>
                  {selectedDayOffset < 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        hapticTap();
                        setSelectedDayOffset(0);
                      }}
                      className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10.5px] font-extrabold shrink-0 inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      Go Today
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Next day"
                  disabled={selectedDayOffset >= 0}
                  onClick={() => {
                    hapticTap();
                    setSelectedDayOffset((o) => Math.min(0, o + 1));
                  }}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-neutral-500 hover:bg-neutral-100 active:scale-90 transition shrink-0 disabled:opacity-25"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <h1 className="text-[27px] font-bold tracking-[-0.025em] text-[#171717] leading-tight">
                {activeTab === 'calendar'
                  ? 'Calendar'
                  : activeTab === 'streak'
                    ? 'Fire Streak'
                    : 'Settings'}
              </h1>
            )}

            {activeTab === 'today' ? (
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

          {activeTab === 'today' && (
            <OverallLevelBar
              status={overallStatus}
              gender={userProfile?.gender ?? 'boy'}
              completedToday={completedSelectedCount}
              totalHabits={activeHabits.length}
              dateLabel={selectedDayOffset === 0 ? 'Today' : format(selectedDate, 'MMM d')}
              onOpen={() => setShowOverallSheet(true)}
            />
          )}

          {activeTab === 'today' && (showFilters || filterMode === 'archived') && (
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

        <main className="flex-1">
          {activeTab === 'today' && (
            <div className="px-4 pt-1 pb-32 space-y-3">
              {isAllDoneSelected && filterMode !== 'archived' && (
                <div className="rounded-[26px] bg-gradient-to-r from-[#ECFDF5] via-[#F7FEF9] to-[#E0F2FE] border border-emerald-200/80 px-4 py-3 flex items-center gap-3 shadow-card animate-fade-pop">
                  <CloudBallMascot variant="allDone" size={88} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                      100% Complete
                    </p>
                    <h2 className="font-serif text-[22px] leading-tight text-[#171717] mt-0.5">
                      Chill time earned!
                    </h2>
                    <p className="text-[12px] text-neutral-600 mt-0.5">
                      Every habit checked off for {selectedDayOffset === 0 ? 'today' : formattedSelectedDate}.
                    </p>
                  </div>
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
                    index={idx}
                    isCheckedToday={habit.checkedDates.includes(selectedDateISO)}
                    onToggleCheck={handleToggleCheck}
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
                  <span className="whitespace-nowrap">Swipe left: Delete</span>
                  <span>•</span>
                  <span className="whitespace-nowrap">50→365d forms ⚡</span>
                </div>
              )}
            </div>
          )}

          {activeTab === 'streak' && (
            <StreakView
              habits={unlockedFireHabits}
              todayDate={currentDate}
              todayISO={todayISO}
              onToggleCheck={(h) => {
                if (h.archived) return;
                const wasChecked = h.checkedDates.includes(todayISO);
                const result = toggleTodayCheckIn(h.id, todayISO);
                if (!wasChecked) {
                  if (!result.didLevelUp) hapticSuccess();
                } else {
                  hapticTap();
                }
                syncSingleHabit(result.updated);
              }}
              onOpenDetail={(h) => setSelectedHabitId(h.id)}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              habits={activeHabits}
              today={currentDate}
              overallStatus={overallStatus}
              gender={userProfile?.gender ?? 'boy'}
              onSelectHabit={(h) => setSelectedHabitId(h.id)}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              userProfile={userProfile}
              overallStatus={overallStatus}
              demoMode={demoMode}
              reminderEnabled={reminderEnabled}
              reminderTime={reminderTime}
              reminderNotice={reminderNotice}
              hasAvailableUpdate={!IS_PLAY_BUILD && ota.hasAvailableUpdate}
              availableVersionName={ota.availableUpdate?.versionName}
              installedVersionName={ota.installedVersionName}
              highlightOtaSignal={highlightOtaSignal}
              authUser={authUser}
              syncStatus={syncStatus}
              lastSyncedLabel={lastSyncedLabel}
              onOpenEvolution={() => setShowOverallSheet(true)}
              onSelectGender={handleSelectGender}
              onOpenAuth={() => setShowAuthModal(true)}
              onSyncNow={() => void handleManualSync()}
              onRequestSignOut={() => {
                setConfirmError(null);
                setPendingConfirm('signOut');
              }}
              onRequestDeleteAccount={() => {
                setConfirmError(null);
                setPendingConfirm('deleteAccount');
              }}
              onCheckForUpdate={() => void otaController.openFromToolbar()}
              onToggleDemoMode={setDemoMode}
              onChangeReminder={(en, t) => void handleChangeReminder(en, t)}
              onReplayOnboarding={replayOnboarding}
              onRequestClearAll={() => {
                setConfirmError(null);
                setPendingConfirm('clearAll');
              }}
            />
          )}
        </main>

        <BottomNav
          activeTab={activeTab}
          hasUpdateDot={!IS_PLAY_BUILD && ota.hasAvailableUpdate}
          showFireTab={showFireTab}
          fireStreakDays={topFireStreakDays}
          onChangeTab={setActiveTab}
          onAdd={() => {
            setEditingHabit(null);
            setShowAddSheet(true);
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
                  It’s okay, little spark.
                </p>
                <p className="text-[11.5px] text-neutral-300 leading-snug">
                  “{lastSlipHabitTitle}” reset to Day 0 — your best streak is saved.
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
          isCheckedToday={
            selectedHabit ? selectedHabit.checkedDates.includes(selectedDateISO) : false
          }
          demoMode={demoMode}
          onClose={() => setSelectedHabitId(null)}
          onToggleToday={handleToggleCheck}
          onAdvanceDemoDay={handleAdvanceDemo}
          onSlipReset={(h) => {
            const updated = recordSlipReset(h.id, selectedDateISO);
            syncSingleHabit(updated);
          }}
          onToggleArchive={(h) => {
            const updated = toggleArchiveHabit(h.id);
            syncSingleHabit(updated);
          }}
          onEdit={(h) => {
            setSelectedHabitId(null);
            setEditingHabit(h);
            setShowAddSheet(true);
          }}
          onRequestDelete={(h) => setDeleteCandidate(h)}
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

        <OverallLevelSheet
          open={showOverallSheet}
          status={overallStatus}
          gender={userProfile?.gender ?? 'boy'}
          demoMode={demoMode}
          onClose={() => setShowOverallSheet(false)}
          onSelectGender={handleSelectGender}
          onBoostTop5={handleBoostTop5}
        />

        <DeleteConfirmModal
          habitTitle={deleteCandidate?.title ?? null}
          onCancel={() => setDeleteCandidate(null)}
          onConfirm={handleDeleteHabitConfirmed}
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
            onCancel={() => {
              setPendingConfirm(null);
              setConfirmError(null);
            }}
            onConfirm={() => void handleConfirmAction()}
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

        {/* First-launch OR post-update scroll-driven story — goes STRAIGHT into clean app afterward! */}
        {showOnboardingOverlay && (
          <OnboardingFlow
            initialProfile={userProfile}
            skipProfileStep={hasSeenOnboarding}
            onSaveProfile={handleSaveProfile}
            onComplete={completeOnboarding}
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
      </div>
    </div>
  );
}

export default App;
