import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Compass } from 'lucide-react';
import {
  ANCHOR_PINS,
  INITIAL_CANDIDATES,
  INITIAL_CHORES,
  INITIAL_EXPENSES,
  INITIAL_LOUNGE_RULES,
  ROOM_ZONES,
  type AnchorPinConfig,
  type ExpenseItem,
  type QuietModeId,
  type RoomZoneId,
} from './data/apartmentData';
import {
  FlatmatesViewport,
  type ExperiencePhase,
  type TourController,
} from './three/FlatmatesViewport';
import { TopBar } from './components/TopBar';
import { PortalHero } from './components/PortalHero';
import { EntranceCaptions } from './components/EntranceCaptions';
import { PageRoadHud } from './components/PageRoadHud';
import { FeatureWidgetDrawer } from './components/FeatureWidgetDrawer';
import { BalconyLandingOverlay } from './components/BalconyLandingOverlay';
import { LiveDashboardModal } from './components/LiveDashboardModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import type {
  FlatmatesAppActions,
  FlatmatesAppState,
} from './components/FlatmatesWidgets';

export function App() {
  const [phase, setPhase] = useState<ExperiencePhase>('portal');
  const [entranceProgress, setEntranceProgress] = useState(0);
  const [roadProgress, setRoadProgress] = useState(0);
  const [currentZone, setCurrentZone] = useState<RoomZoneId>('entry');
  const [activePin, setActivePin] = useState<AnchorPinConfig | null>(null);
  const [spinMode, setSpinMode] = useState(false);
  const [dashboardOpen, setDashboardOpen] = useState(false);

  const [appState, setAppState] = useState<FlatmatesAppState>({
    selectedCandidateId: INITIAL_CANDIDATES[0].id,
    wavedIds: ['aarav'],
    vibeFilter: null,
    rules: INITIAL_LOUNGE_RULES,
    expenses: INITIAL_EXPENSES,
    chores: INITIAL_CHORES,
    monthlyRent: 68000,
    depositMonths: 4,
    quietMode: 'deep-work',
  });

  const scrollTrackRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<TourController | null>(null);
  const pendingZoneRef = useRef<RoomZoneId | null>(null);

  const handleReady = useCallback((ctrl: TourController) => {
    controllerRef.current = ctrl;
  }, []);

  const handleRoadProgress = useCallback((progress: number, zoneId: RoomZoneId) => {
    setRoadProgress(progress);
    setCurrentZone(zoneId);
  }, []);

  const handleJumpToZone = useCallback(
    (zoneId: RoomZoneId) => {
      setActivePin(null);
      setSpinMode(false);
      if (phase !== 'tour') {
        pendingZoneRef.current = zoneId;
        setPhase('tour');
        return;
      }
      controllerRef.current?.jumpToZone(zoneId);
    },
    [phase]
  );

  useEffect(() => {
    if (phase === 'tour' && pendingZoneRef.current) {
      const target = pendingZoneRef.current;
      pendingZoneRef.current = null;
      const timer = window.setTimeout(() => {
        controllerRef.current?.jumpToZone(target);
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [phase]);

  const handleStepInside = useCallback(() => {
    setActivePin(null);
    setSpinMode(false);
    setEntranceProgress(0);
    setPhase('entering');
  }, []);

  const handleSkipIntro = useCallback(() => {
    setActivePin(null);
    setSpinMode(false);
    setRoadProgress(0);
    setCurrentZone('entry');
    setPhase('tour');
  }, []);

  const handleReturnToPortal = useCallback(() => {
    setActivePin(null);
    setSpinMode(false);
    setDashboardOpen(false);
    setEntranceProgress(0);
    setRoadProgress(0);
    setCurrentZone('entry');
    setPhase('portal');
  }, []);

  const handleUserScrollRelease = useCallback(() => {
    setActivePin(null);
  }, []);

  const handleSelectPin = useCallback((pin: AnchorPinConfig) => {
    setSpinMode(false);
    setActivePin(pin);
  }, []);

  const handleSelectRoommateCard = useCallback((candidateId: string) => {
    setSpinMode(false);
    setAppState((prev) => ({ ...prev, selectedCandidateId: candidateId }));
    const compatPin = ANCHOR_PINS.find((p) => p.id === 'pin-living-compat') ?? null;
    if (compatPin) {
      setActivePin(compatPin);
    }
  }, []);

  const appActions: FlatmatesAppActions = useMemo(
    () => ({
      onSelectCandidate: (id: string) =>
        setAppState((prev) => ({ ...prev, selectedCandidateId: id })),
      onToggleWave: (id: string) =>
        setAppState((prev) => ({
          ...prev,
          wavedIds: prev.wavedIds.includes(id)
            ? prev.wavedIds.filter((w) => w !== id)
            : [...prev.wavedIds, id],
        })),
      onSetVibeFilter: (tag: string | null) =>
        setAppState((prev) => ({ ...prev, vibeFilter: tag })),
      onToggleRule: (id: string) =>
        setAppState((prev) => ({
          ...prev,
          rules: prev.rules.map((r) => (r.id === id ? { ...r, active: !r.active } : r)),
        })),
      onAddExpense: (title: string, amount: number, category: ExpenseItem['category']) =>
        setAppState((prev) => ({
          ...prev,
          expenses: [
            {
              id: `exp-${Date.now()}`,
              title,
              category,
              amount,
              paidBy: 'You',
              payerInitials: 'YU',
              payerColor: '#1C1917',
              date: 'Just now',
              settled: false,
            },
            ...prev.expenses,
          ],
        })),
      onSettleAll: () =>
        setAppState((prev) => ({
          ...prev,
          expenses: prev.expenses.map((e) => ({ ...e, settled: true })),
        })),
      onToggleChore: (id: string) =>
        setAppState((prev) => ({
          ...prev,
          chores: prev.chores.map((c) => (c.id === id ? { ...c, done: !c.done } : c)),
        })),
      onChangeRent: (rent: number) =>
        setAppState((prev) => ({ ...prev, monthlyRent: rent })),
      onChangeQuietMode: (mode: QuietModeId) =>
        setAppState((prev) => ({ ...prev, quietMode: mode })),
      onOpenFullDashboard: () => setDashboardOpen(true),
    }),
    []
  );

  const showBalconyLanding =
    phase === 'tour' && roadProgress >= 0.89 && !activePin && !dashboardOpen && !spinMode;

  const activeZoneLabel =
    ROOM_ZONES.find((z) => z.id === currentZone)?.label ?? 'Room';

  return (
    <div className={`app-root phase-${phase}`}>
      <ErrorBoundary>
        <FlatmatesViewport
          phase={phase}
          activePin={activePin}
          spinMode={spinMode}
          selectedCandidateId={appState.selectedCandidateId}
          expenses={appState.expenses}
          monthlyRent={appState.monthlyRent}
          quietMode={appState.quietMode}
          onPhaseChange={setPhase}
          onEntranceTick={setEntranceProgress}
          onRoadProgress={handleRoadProgress}
          onSelectPin={handleSelectPin}
          onSelectRoommateCard={handleSelectRoommateCard}
          onSpinModeChange={setSpinMode}
          onUserScrollRelease={handleUserScrollRelease}
          onReady={handleReady}
          scrollTrackRef={scrollTrackRef}
        />
      </ErrorBoundary>

      <div
        ref={scrollTrackRef}
        className={`scroll-track ${phase === 'tour' ? 'is-active' : 'is-locked'}`}
        aria-hidden="true"
      />

      <TopBar
        phase={phase}
        currentZone={currentZone}
        onWordmarkClick={handleReturnToPortal}
        onJumpToZone={handleJumpToZone}
        onOpenDashboard={() => setDashboardOpen(true)}
      />

      <PortalHero
        visible={phase === 'portal' && !dashboardOpen}
        onStepInside={handleStepInside}
        onSkipIntro={handleSkipIntro}
      />

      <EntranceCaptions
        visible={phase === 'entering'}
        progress={entranceProgress}
        onSkip={handleSkipIntro}
      />

      {phase === 'tour' && spinMode && !activePin && (
        <div className="spin-floating-banner" role="status">
          <span>360° Inspection · {activeZoneLabel}</span>
          <button
            type="button"
            className="spin-resume-pill"
            onClick={() => setSpinMode(false)}
          >
            <Compass size={13} />
            <span>Resume Tour</span>
          </button>
        </div>
      )}

      <FeatureWidgetDrawer
        pin={activePin}
        state={appState}
        actions={appActions}
        onClose={() => setActivePin(null)}
      />

      <BalconyLandingOverlay
        visible={showBalconyLanding}
        onLaunchDashboard={() => setDashboardOpen(true)}
        onReplayEntrance={handleStepInside}
      />

      <PageRoadHud
        visible={phase === 'tour' && !dashboardOpen}
        progress={roadProgress}
        currentZone={currentZone}
        hasActivePin={activePin !== null}
        spinMode={spinMode}
        onToggleSpin={() => setSpinMode((s) => !s)}
        onSelectZone={handleJumpToZone}
      />

      <ErrorBoundary>
        <LiveDashboardModal
          open={dashboardOpen}
          state={appState}
          actions={appActions}
          onClose={() => setDashboardOpen(false)}
          onUploadGlb={(file) =>
            controllerRef.current ? controllerRef.current.loadGlbFile(file) : Promise.resolve(false)
          }
        />
      </ErrorBoundary>
    </div>
  );
}

export default App;
