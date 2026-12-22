import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { format } from 'date-fns';
import { ListFilter, X } from 'lucide-react';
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
import { OnboardingFlow } from './components/OnboardingFlow';
import { OtaFloatingPopup } from './components/OtaFloatingPopup';
import { OtaUpdateDialog } from './components/OtaUpdateDialog';
import { OverallLevelBar } from './components/OverallLevelBar';
import { OverallLevelSheet } from './components/OverallLevelSheet';
import { SettingsView } from './components/SettingsView';
import { IS_PLAY_BUILD } from './config/legal';
import { computeOverallLevel } from './config/overallLevels';
import { useCurrentDateKey } from './hooks/useCurrentDateKey';
import {
  deleteAllHabitsFromCloud,
  deleteAllUserCloudData,
  deleteHabitFromCloud,
  mergeLocalAndCloudHabits,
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
import { useTimoraStore, type UserProfile } from './store/useTimoraStore';
import type { FilterMode, Habit } from './types';
import { hapticSuccess, hapticTap } from './utils/haptics';

const FILTER_OPTIONS: Array<{ id: FilterMode; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'To Do' },
  { id: 'done', label: 'Done' },
  { id: 'saiyan', label: 'Saiyan ⚡' },
  { id: 'archived', label: 'Archived' },
];

type PendingConfirm =
  | null
  | 'clearAll'
  | 'resetSamples'
  | 'signOut'
  | 'deleteAccount';

export function App() {
  const {
    habits,
    userProfile,
    hasSeenOnboarding,
    showOnboardingOverlay,
    hasChosenGuest,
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
    setChosenGuest,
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
    resetToSamples,
    clearAllHabits,
  } = useTimoraStore();

  const { todayISO, currentDate } = useCurrentDateKey();
  const formattedDate = format(currentDate, 'EEE, MMMM d');

  const [showAddSheet, setShowAddSheet] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<Habit | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showOverallSheet, setShowOverallSheet] = useState(false);
  const [highlightOtaSignal, setHighlightOtaSignal] = useState(0);
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [lastSyncedLabel, setLastSyncedLabel] = useState<string | null>(null);
  const [reminderNotice, setReminderNotice] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [deleteNeedsPassword, setDeleteNeedsPassword] = useState(false);

  // Set ONLY AFTER pullUserSnapshotFromCloud finishes so auto-sync never overwrites cloud on slow networks!
  const hydratedForUidRef = useRef<string | null>(null);
  const pullInFlightUidRef = useRef<string | null>(null);

  const celebration = celebrationQueue[0] ?? null;

  const ota = useSyncExternalStore(
    otaController.subscribe,
    otaController.getSnapshot,
    otaController.getSnapshot
  );

  // OTA lifecycle (sideload builds only — disabled in Play Store flavor!)
  useEffect(() => {
    if (IS_PLAY_BUILD) return;
    void otaController.initializeAndSilentCheck();
    return () => otaController.dispose();
  }, []);

  // Reactive Firebase Auth listener — ALWAYS reads fresh store state via getState() (AUD-001)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);

      if (!user) {
        hydratedForUidRef.current = null;
        pullInFlightUidRef.current = null;
        setSyncStatus('idle');
        return;
      }

      if (
        hydratedForUidRef.current === user.uid ||
        pullInFlightUidRef.current === user.uid
      ) {
        return;
      }

      pullInFlightUidRef.current = user.uid;
      setSyncStatus('syncing');

      try {
        const snapshot = await pullUserSnapshotFromCloud(user.uid);
        const fresh = useTimoraStore.getState();

        // Hydrate profile & reminder preferences if present in cloud
        if (
          snapshot.meta.userProfile ||
          snapshot.meta.reminderEnabled !== undefined ||
          snapshot.meta.reminderTime !== undefined
        ) {
          applyCloudMeta(snapshot.meta);
        }

        // Merge local guest habits with cloud habits so zero progress is ever lost
        const mergedHabits = mergeLocalAndCloudHabits(fresh.habits, snapshot.habits);
        if (mergedHabits.length > 0) {
          replaceHabitsFromCloud(mergedHabits);
        }

        // If local had habits missing from cloud, push the merged set up safely
        const remoteIds = new Set(snapshot.habits.map((h) => h.id));
        const hasNewLocal = fresh.habits.some((h) => !remoteIds.has(h.id));
        if (hasNewLocal || (snapshot.habits.length === 0 && mergedHabits.length > 0)) {
          const postState = useTimoraStore.getState();
          await pushAllToCloud(user.uid, mergedHabits, {
            displayName: user.displayName ?? postState.userProfile?.name,
            reminderEnabled: postState.reminderEnabled,
            reminderTime: postState.reminderTime,
            userProfile: postState.userProfile,
          });
        } else if (!snapshot.meta.userProfile && fresh.userProfile) {
          await pushUserMetaToCloud(user.uid, {
            displayName: user.displayName ?? fresh.userProfile.name,
            reminderEnabled: fresh.reminderEnabled,
            reminderTime: fresh.reminderTime,
            userProfile: fresh.userProfile,
          });
        }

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

  // Targeted metadata sync (only writes users/{uid}, NOT the whole habits collection!)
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

  // Targeted single-habit write (AUD-021: 1 write per mutation instead of N+1!)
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

  // Android Hardware Back Button hierarchy (AUD-013)
  const backStateRef = useRef({
    otaDialogOpen: false,
    otaDownloading: false,
    deleteOpen: false,
    confirmOpen: false,
    celebrationOpen: false,
    authModalOpen: false,
    addOpen: false,
    overallOpen: false,
    detailOpen: false,
    replayOpen: false,
    activeTab: 'today' as 'today' | 'calendar' | 'settings',
  });
  backStateRef.current = {
    otaDialogOpen: !IS_PLAY_BUILD && ota.uiState.kind !== 'hidden',
    otaDownloading: !IS_PLAY_BUILD && ota.uiState.kind === 'downloading',
    deleteOpen: Boolean(deleteCandidate),
    confirmOpen: Boolean(pendingConfirm) && !confirmBusy,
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
    if (res.message) {
      setReminderNotice(res.message);
    }
    syncMetaIfSignedIn(undefined, res.enabled, nextTime);
  };

  const handleSelectGender = (gender: 'boy' | 'girl') => {
    setGender(gender);
    const updatedProfile = useTimoraStore.getState().userProfile;
    syncMetaIfSignedIn(updatedProfile);
  };

  const handleSaveProfile = (profile: UserProfile) => {
    saveUserProfile(profile);
    const fresh = useTimoraStore.getState();
    syncMetaIfSignedIn(fresh.userProfile);
    if (fresh.habits[0]) syncSingleHabit(fresh.habits[0]);
  };

  const handleConfirmAction = async (password?: string) => {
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

    if (pendingConfirm === 'resetSamples') {
      const samples = resetToSamples();
      setPendingConfirm(null);
      if (authUser && hydratedForUidRef.current === authUser.uid) {
        const fresh = useTimoraStore.getState();
        setSyncStatus('syncing');
        pushAllToCloud(
          authUser.uid,
          samples,
          {
            displayName: authUser.displayName ?? fresh.userProfile?.name,
            reminderEnabled: fresh.reminderEnabled,
            reminderTime: fresh.reminderTime,
            userProfile: fresh.userProfile,
          },
          { pruneRemoteDeletions: true }
        )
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
      try {
        await signOutTimora().catch(() => {});
        hydratedForUidRef.current = null;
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
      setConfirmBusy(true);
      try {
        await deleteAccountTimora({
          wipeCloudData: deleteAllUserCloudData,
          password,
        });
        hydratedForUidRef.current = null;
        setAuthUser(null);
        setSyncStatus('idle');
        setLastSyncedLabel(null);
        resetLocalAccountSession();
        void syncDailyReminderNotification(false, reminderTime);
        setDeleteNeedsPassword(false);
        setPendingConfirm(null);
      } catch (err: unknown) {
        const code =
          err && typeof err === 'object' && 'code' in err
            ? String((err as { code?: unknown }).code ?? '')
            : '';
        if (code === 'auth/requires-recent-login') {
          setDeleteNeedsPassword(true);
        }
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

  const selectedHabit = useMemo(
    () => habits.find((h) => h.id === selectedHabitId) ?? null,
    [habits, selectedHabitId]
  );

  const completedTodayCount = useMemo(
    () => activeHabits.filter((h) => h.checkedDates.includes(todayISO)).length,
    [activeHabits, todayISO]
  );

  const isAllDoneToday =
    activeHabits.length > 0 && completedTodayCount === activeHabits.length;

  const overallStatus = useMemo(
    () => computeOverallLevel(activeHabits),
    [activeHabits]
  );

  const filteredHabits = useMemo(() => {
    switch (filterMode) {
      case 'archived':
        return archivedHabits;
      case 'pending':
        return activeHabits.filter((h) => !h.checkedDates.includes(todayISO));
      case 'done':
        return activeHabits.filter((h) => h.checkedDates.includes(todayISO));
      case 'saiyan':
        return activeHabits.filter((h) => h.days >= 50);
      default:
        return activeHabits;
    }
  }, [activeHabits, archivedHabits, filterMode, todayISO]);

  const handleToggleCheck = (habit: Habit) => {
    if (habit.archived) return;
    const wasChecked = habit.checkedDates.includes(todayISO);
    const result = toggleTodayCheckIn(habit.id, todayISO);
    if (!wasChecked) {
      if (!result.didLevelUp) hapticSuccess();
    } else {
      hapticTap();
    }
    syncSingleHabit(result.updated);
  };

  const handleAdvanceDemo = (habit: Habit) => {
    if (habit.archived) return;
    const result = advanceDemoDay(habit.id, todayISO);
    if (!result.didLevelUp) hapticSuccess();
    syncSingleHabit(result.updated);
  };

  const handleBoostTop5 = () => {
    const changed = boostTop5DemoDay(todayISO);
    for (const h of changed) {
      syncSingleHabit(h);
    }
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

  const confirmModalCopy = (() => {
    switch (pendingConfirm) {
      case 'clearAll':
        return {
          title: 'Clear all habits?',
          description: authUser
            ? 'This will remove all habits from this device and your cloud backup. This cannot be undone.'
            : 'This will remove all habits from this device. This cannot be undone.',
          confirmLabel: 'Clear all',
          tone: 'danger' as const,
          mascot: 'delete' as const,
          requirePassword: false,
        };
      case 'resetSamples':
        return {
          title: 'Restore sample habits?',
          description:
            'This replaces your current habit list with starter demo bars (0d to 49d) so you can preview animations.',
          confirmLabel: 'Restore',
          tone: 'sky' as const,
          mascot: 'focused' as const,
          requirePassword: false,
        };
      case 'signOut':
        return {
          title: 'Sign out?',
          description:
            'Your synced progress stays safe in the cloud. Local habits on this device will be cleared for privacy.',
          confirmLabel: 'Sign out',
          tone: 'neutral' as const,
          mascot: 'comfort' as const,
          requirePassword: false,
        };
      case 'deleteAccount':
        return {
          title: 'Delete account?',
          description: deleteNeedsPassword
            ? 'Please enter your account password to permanently delete your Timora account and all cloud data.'
            : 'This permanently deletes your Firebase account, cloud habits, and local data. This cannot be undone.',
          confirmLabel: 'Delete forever',
          tone: 'danger' as const,
          mascot: 'delete' as const,
          requirePassword: deleteNeedsPassword,
        };
      default:
        return null;
    }
  })();

  return (
    <div className="min-h-full w-full bg-[#FFFFFF] flex justify-center">
      <div className="relative w-full max-w-[460px] min-h-screen bg-[#FFFFFF] flex flex-col">
        {/* Top Header */}
        <header
          className="sticky top-0 z-20 bg-white/95 backdrop-blur-md px-4 pb-3"
          style={{ paddingTop: 'calc(var(--sat) + 14px)' }}
        >
          <div className="flex items-center justify-between">
            <h1 className="text-[27px] font-bold tracking-[-0.025em] text-[#171717] leading-tight">
              {activeTab === 'today'
                ? formattedDate
                : activeTab === 'calendar'
                  ? 'Calendar'
                  : 'Settings'}
            </h1>

            {activeTab === 'today' ? (
              <button
                type="button"
                aria-label="Filter habits"
                onClick={() => {
                  hapticTap();
                  setShowFilters((prev) => !prev);
                }}
                className={`w-11 h-11 rounded-full border flex items-center justify-center transition active:scale-95 ${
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
              completedToday={completedTodayCount}
              totalHabits={activeHabits.length}
              onOpen={() => setShowOverallSheet(true)}
            />
          )}

          {/* Expandable filter pills */}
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

        {/* Main Content Switch */}
        <main className="flex-1">
          {activeTab === 'today' && (
            <div className="px-4 pt-1 pb-32 space-y-3">
              {isAllDoneToday && filterMode !== 'archived' && (
                <div className="rounded-[26px] bg-gradient-to-r from-[#ECFDF5] via-[#F7FEF9] to-[#E0F2FE] border border-emerald-200/80 px-4 py-3 flex items-center gap-3 shadow-card animate-fade-pop">
                  <CloudBallMascot variant="allDone" size={88} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                      100% Complete Today
                    </p>
                    <h2 className="font-serif text-[22px] leading-tight text-[#171717] mt-0.5">
                      Chill time earned!
                    </h2>
                    <p className="text-[12px] text-neutral-600 mt-0.5">
                      Every habit checked off — enjoy your calm victory.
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
                        ? 'Start your first habit'
                        : 'Nothing in this filter'}
                  </h2>
                  <p className="text-[13.5px] text-neutral-600 mt-1.5 max-w-[250px]">
                    {filterMode === 'archived'
                      ? 'Habits you archive will wait safely right here.'
                      : activeHabits.length === 0
                        ? 'Tap the green + button below to add your first habit to break.'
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
                    isCheckedToday={habit.checkedDates.includes(todayISO)}
                    onToggleCheck={handleToggleCheck}
                    onOpenDetail={(h) => {
                      hapticTap();
                      setSelectedHabitId(h.id);
                    }}
                  />
                ))
              )}

              {filteredHabits.length > 0 && (
                <div className="pt-3 flex items-center justify-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] font-medium text-neutral-500">
                  <span className="whitespace-nowrap">Tap any bar for details & archive</span>
                  <span>•</span>
                  <span className="whitespace-nowrap">50→150d unlocks 5 forms ⚡</span>
                </div>
              )}
            </div>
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
                const isPasswordAccount = Boolean(
                  authUser?.providerData.some((p) => p.providerId === 'password')
                );
                setDeleteNeedsPassword(isPasswordAccount);
                setPendingConfirm('deleteAccount');
              }}
              onCheckForUpdate={() => void otaController.openFromToolbar()}
              onToggleDemoMode={setDemoMode}
              onChangeReminder={(en, t) => void handleChangeReminder(en, t)}
              onReplayOnboarding={replayOnboarding}
              onRequestResetSamples={() => {
                setConfirmError(null);
                setPendingConfirm('resetSamples');
              }}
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
          onChangeTab={setActiveTab}
          onAdd={() => {
            setEditingHabit(null);
            setShowAddSheet(true);
          }}
        />

        {/* Gentle Empathy Slip Toast */}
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

        {/* Sheets & Modals */}
        <HabitDetailSheet
          habit={selectedHabit}
          isCheckedToday={
            selectedHabit ? selectedHabit.checkedDates.includes(todayISO) : false
          }
          demoMode={demoMode}
          onClose={() => setSelectedHabitId(null)}
          onToggleToday={handleToggleCheck}
          onAdvanceDemoDay={handleAdvanceDemo}
          onSlipReset={(h) => {
            const updated = recordSlipReset(h.id, todayISO);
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
            requirePassword={confirmModalCopy.requirePassword}
            busy={confirmBusy}
            errorMessage={confirmError}
            onCancel={() => {
              setPendingConfirm(null);
              setConfirmError(null);
              setDeleteNeedsPassword(false);
            }}
            onConfirm={(pw) => void handleConfirmAction(pw)}
          />
        )}

        <LevelCelebrationModal
          payload={celebration}
          gender={userProfile?.gender ?? 'boy'}
          onClose={clearCelebration}
        />

        {/* Sideload-only OTA UI (completely disabled in Play Store builds!) */}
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

        {showOnboardingOverlay && (
          <OnboardingFlow
            initialProfile={userProfile}
            onSaveProfile={handleSaveProfile}
            onComplete={completeOnboarding}
          />
        )}

        {/* First-launch sign-in right after onboarding (with Guest skip) */}
        {!showOnboardingOverlay && authReady && !authUser && !hasChosenGuest && (
          <AuthScreen
            onSuccess={(user) => {
              setAuthUser(user);
              setChosenGuest();
            }}
            onContinueGuest={() => setChosenGuest()}
          />
        )}

        {/* Modal sign-in triggered from Settings */}
        {showAuthModal && (
          <AuthScreen
            isModal
            onSuccess={(user) => {
              setAuthUser(user);
              setShowAuthModal(false);
            }}
            onContinueGuest={() => {
              setChosenGuest();
              setShowAuthModal(false);
            }}
            onClose={() => setShowAuthModal(false)}
          />
        )}
      </div>
    </div>
  );
}

export default App;
