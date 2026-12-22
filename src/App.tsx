import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { format } from 'date-fns';
import { ListFilter, X } from 'lucide-react';
import { AddHabitSheet } from './components/AddHabitSheet';
import { BottomNav } from './components/BottomNav';
import { CalendarView } from './components/CalendarView';
import { CloudBallMascot } from './components/CloudBallMascot';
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
import { computeOverallLevel } from './config/overallLevels';
import { otaController } from './services/otaUpdateService';
import { getTodayISO, useTimoraStore } from './store/useTimoraStore';
import type { FilterMode, Habit } from './types';
import { hapticSuccess, hapticTap } from './utils/haptics';

const FILTER_OPTIONS: Array<{ id: FilterMode; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'To Do' },
  { id: 'done', label: 'Done' },
  { id: 'saiyan', label: 'Saiyan ⚡' },
  { id: 'archived', label: 'Archived' },
];

export function App() {
  const {
    habits,
    showOnboardingOverlay,
    activeTab,
    filterMode,
    demoMode,
    previewSaiyanForm,
    reminderEnabled,
    reminderTime,
    celebration,
    lastSlipHabitTitle,
    completeOnboarding,
    replayOnboarding,
    setActiveTab,
    setFilterMode,
    setDemoMode,
    setPreviewSaiyanForm,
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

  const [showAddSheet, setShowAddSheet] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<Habit | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showOverallSheet, setShowOverallSheet] = useState(false);
  const [highlightOtaSignal, setHighlightOtaSignal] = useState(0);

  const ota = useSyncExternalStore(
    otaController.subscribe,
    otaController.getSnapshot,
    otaController.getSnapshot
  );

  useEffect(() => {
    void otaController.initializeAndSilentCheck();
    return () => otaController.dispose();
  }, []);

  const handleGoToUpdate = () => {
    otaController.dismissPopup();
    setActiveTab('settings');
    setHighlightOtaSignal((n) => n + 1);
  };

  const todayISO = getTodayISO();
  const formattedDate = format(new Date(), 'EEE, MMMM d');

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
    () => computeOverallLevel(activeHabits, previewSaiyanForm !== 'none'),
    [activeHabits, previewSaiyanForm]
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
    const wasChecked = habit.checkedDates.includes(todayISO);
    const result = toggleTodayCheckIn(habit.id);
    if (!wasChecked) {
      if (!result.didLevelUp) hapticSuccess();
    } else {
      hapticTap();
    }
  };

  const handleAdvanceDemo = (habit: Habit) => {
    const result = advanceDemoDay(habit.id);
    if (!result.didLevelUp) hapticSuccess();
  };

  const handleSaveHabit = (data: {
    id?: string;
    title: string;
    note: string;
    icon: Habit['icon'];
    colorId: string;
  }) => {
    if (data.id) {
      updateHabit(data.id, {
        title: data.title,
        note: data.note,
        icon: data.icon,
        colorId: data.colorId,
      });
    } else {
      addHabit({
        title: data.title,
        note: data.note,
        icon: data.icon,
        colorId: data.colorId,
      });
      setFilterMode('all');
      setActiveTab('today');
    }
    setEditingHabit(null);
  };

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
                className={`w-10 h-10 rounded-full border flex items-center justify-center transition active:scale-95 ${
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
                className="px-3 py-1.5 rounded-full bg-[#F7F6F2] border border-neutral-200/70 text-[11.5px] font-bold text-neutral-600 active:scale-95 transition"
              >
                Timora
              </button>
            )}
          </div>

          {activeTab === 'today' && (
            <OverallLevelBar
              status={overallStatus}
              activeForm={previewSaiyanForm}
              completedToday={completedTodayCount}
              totalHabits={activeHabits.length}
              onOpen={() => setShowOverallSheet(true)}
            />
          )}

          {/* Expandable filter pills (including Archived!) */}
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
                    className={`shrink-0 px-2.5 py-1.5 rounded-full text-[11.5px] font-bold transition ${
                      active
                        ? 'bg-[#171717] text-white'
                        : 'bg-[#F5F5F4] text-neutral-600'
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
              {/* Today 100% Complete Celebration Banner using `flame-all-done.png`! */}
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
                        ? 'Searching for habits'
                        : 'Nothing in this filter'}
                  </h2>
                  <p className="text-[13.5px] text-neutral-500 mt-1.5 max-w-[250px]">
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
                      className="mt-4 px-4 py-2 rounded-full bg-[#171717] text-white text-[13px] font-semibold"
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
                <div className="pt-3 flex items-center justify-center gap-2 text-[11.5px] font-medium text-neutral-400">
                  <span>Tap any bar for details & archive</span>
                  <span>•</span>
                  <span>50→100d unlocks 5 forms ⚡</span>
                </div>
              )}
            </div>
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              habits={activeHabits}
              isSuperSaiyanLogo={overallStatus.isSuperSaiyanLogo}
              activeForm={previewSaiyanForm}
              onSelectHabit={(h) => setSelectedHabitId(h.id)}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              demoMode={demoMode}
              isSuperSaiyanLogo={overallStatus.isSuperSaiyanLogo}
              activeForm={previewSaiyanForm}
              reminderEnabled={reminderEnabled}
              reminderTime={reminderTime}
              hasAvailableUpdate={ota.hasAvailableUpdate}
              availableVersionName={ota.availableUpdate?.versionName}
              installedVersionName={ota.installedVersionName}
              highlightOtaSignal={highlightOtaSignal}
              onCheckForUpdate={() => void otaController.openFromToolbar()}
              onToggleDemoMode={setDemoMode}
              onSelectForm={setPreviewSaiyanForm}
              onChangeReminder={setReminder}
              onReplayOnboarding={replayOnboarding}
              onResetSamples={resetToSamples}
              onClearAll={clearAllHabits}
            />
          )}
        </main>

        <BottomNav
          activeTab={activeTab}
          hasUpdateDot={ota.hasAvailableUpdate}
          onChangeTab={setActiveTab}
          onAdd={() => {
            setEditingHabit(null);
            setShowAddSheet(true);
          }}
        />

        {/* Gentle Empathy Slip Toast using `flame-comfort.png`! */}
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
                className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center shrink-0"
              >
                <X className="w-3.5 h-3.5" />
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
          onSlipReset={(h) => recordSlipReset(h.id)}
          onToggleArchive={(h) => toggleArchiveHabit(h.id)}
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
          demoMode={demoMode}
          activeForm={previewSaiyanForm}
          onClose={() => setShowOverallSheet(false)}
          onSelectForm={setPreviewSaiyanForm}
          onBoostTop5={boostTop5DemoDay}
        />

        <DeleteConfirmModal
          habitTitle={deleteCandidate?.title ?? null}
          onCancel={() => setDeleteCandidate(null)}
          onConfirm={() => {
            if (deleteCandidate) {
              deleteHabit(deleteCandidate.id);
              setSelectedHabitId(null);
              setDeleteCandidate(null);
            }
          }}
        />

        <LevelCelebrationModal payload={celebration} onClose={clearCelebration} />

        {/* Non-blocking top floating OTA update popup */}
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

        {/* In-App OTA Update Dialog */}
        <OtaUpdateDialog
          uiState={ota.uiState}
          installedVersionName={ota.installedVersionName}
          onClose={() => otaController.closeDialog()}
          onDownload={(info) => void otaController.startDownload(info)}
          onRetryCheck={() => void otaController.checkManually()}
          onOpenPermissionSettings={() => void otaController.openInstallPermissionSettings()}
          onRetryInstallPending={() => void otaController.retryInstallPending()}
        />

        {showOnboardingOverlay && <OnboardingFlow onComplete={completeOnboarding} />}
      </div>
    </div>
  );
}

export default App;
