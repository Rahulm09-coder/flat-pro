import { useRef, useState } from 'react';
import {
  X,
  Users,
  ReceiptIndianRupee,
  CalendarCheck2,
  Home,
  Moon,
  Upload,
} from 'lucide-react';
import {
  FlatmatesWidgetBody,
  type FlatmatesAppActions,
  type FlatmatesAppState,
} from './FlatmatesWidgets';
import type { PinWidgetType } from '../data/apartmentData';
import { TactilePaperSurface } from './TactilePaperSurface';
import { ShaderGradientBackdrop } from './ShaderGradientBackdrop';
import { FlatmatesNetworkGlobe } from './FlatmatesNetworkGlobe';

interface LiveDashboardModalProps {
  open: boolean;
  state: FlatmatesAppState;
  actions: FlatmatesAppActions;
  onClose: () => void;
  onUploadGlb?: (file: File) => Promise<boolean>;
}

type TabKey = 'overview' | 'vibe-match' | 'bills-groceries' | 'chores' | 'rent-split' | 'quiet-mode';

const NAV_TABS: Array<{ id: TabKey; label: string; icon: typeof Users }> = [
  { id: 'overview', label: 'Flat Overview', icon: Home },
  { id: 'vibe-match', label: 'Vibe Matching', icon: Users },
  { id: 'bills-groceries', label: 'Bills & Groceries', icon: ReceiptIndianRupee },
  { id: 'chores', label: 'Chores & Rules', icon: CalendarCheck2 },
  { id: 'rent-split', label: 'Rent Auto-Split', icon: Home },
  { id: 'quiet-mode', label: 'Quiet & Guests', icon: Moon },
];

export function LiveDashboardModal({
  open,
  state,
  actions,
  onClose,
  onUploadGlb,
}: LiveDashboardModalProps) {
  const [tab, setTab] = useState<TabKey>('overview');
  const [glbMessage, setGlbMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const unsettledTotal = state.expenses
    .filter((e) => !e.settled)
    .reduce((sum, e) => sum + e.amount, 0);
  const choresDone = state.chores.filter((c) => c.done).length;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUploadGlb) return;
    setGlbMessage('Loading 3D apartment model…');
    const ok = await onUploadGlb(file);
    setGlbMessage(ok ? `Loaded "${file.name}" into 3D viewport.` : 'Could not parse .glb/.gltf file.');
  };

  return (
    <div
      className="dashboard-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Flatmates Interactive Browser Dashboard"
    >
      <div className="dashboard-shell">
        <aside className="dashboard-rail">
          <div className="dashboard-rail__brand">
            <span className="wordmark-dot" />
            <div>
              <div className="dashboard-rail__title">Flatmates</div>
              <div className="dashboard-rail__sub">FLAT 4B · LIVE OS</div>
            </div>
          </div>

          <nav className="dashboard-rail__nav" aria-label="Dashboard sections">
            {NAV_TABS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`dashboard-rail__item ${tab === item.id ? 'is-active' : ''}`}
                  onClick={() => setTab(item.id)}
                >
                  <Icon size={15} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {onUploadGlb && (
            <div className="dashboard-rail__glb">
              <input
                ref={fileInputRef}
                type="file"
                accept=".glb,.gltf"
                hidden
                onChange={handleFileChange}
              />
              <button
                type="button"
                className="dashboard-glb-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={13} />
                <span>Load Custom .GLB</span>
              </button>
              {glbMessage && <p className="dashboard-glb-note">{glbMessage}</p>}
            </div>
          )}
        </aside>

        <main className="dashboard-main">
          <header className="dashboard-main__header has-paper-surface">
            <ShaderGradientBackdrop
              colors={['#E6D5C3', '#C86D51', '#F4EFEA']}
              opacity={0.28}
              speed={0.18}
            />
            <div className="surface-content dashboard-main__header-row">
              <div>
                <span className="fm-mono-label">LIVE BROWSER WORKSPACE · SYNCED WITH 3D APARTMENT</span>
                <h2>
                  {tab === 'overview'
                    ? 'Household Pulse — Flat 4B'
                    : NAV_TABS.find((t) => t.id === tab)?.label}
                </h2>
              </div>
              <button
                type="button"
                className="dashboard-close-btn"
                onClick={onClose}
                aria-label="Return to 3D Apartment Tour"
              >
                <X size={16} />
                <span>Return to 3D</span>
              </button>
            </div>
          </header>

          {tab === 'overview' ? (
            <div className="dashboard-overview">
              <div className="dashboard-kpi-strip">
                <div className="dashboard-kpi">
                  <span className="fm-mono-label">MATCH INDEX</span>
                  <strong>94% Sync</strong>
                  <span>Aarav · Meera · You</span>
                </div>
                <div className="dashboard-kpi">
                  <span className="fm-mono-label">OPEN SPLIT POOL</span>
                  <strong>₹{unsettledTotal.toLocaleString('en-IN')}</strong>
                  <span>₹{Math.round(unsettledTotal / 3).toLocaleString('en-IN')} your share</span>
                </div>
                <div className="dashboard-kpi">
                  <span className="fm-mono-label">TODAY&apos;S CHORES</span>
                  <strong>{choresDone} / {state.chores.length}</strong>
                  <span>All zones rotated fairly</span>
                </div>
                <div className="dashboard-kpi">
                  <span className="fm-mono-label">MONTHLY RENT</span>
                  <strong>₹{state.monthlyRent.toLocaleString('en-IN')}</strong>
                  <span>3-way weighted split</span>
                </div>
              </div>

              <div className="dashboard-two-col">
                <section className="dashboard-panel has-paper-surface">
                  <TactilePaperSurface variant="dither" animated />
                  <div className="surface-content">
                    <h3>Compatibility Breakdown</h3>
                    <FlatmatesWidgetBody widget="compatibility" state={state} actions={actions} />
                  </div>
                </section>
                <section className="dashboard-panel has-paper-surface">
                  <TactilePaperSurface variant="dither" animated />
                  <div className="surface-content">
                    <h3>Bills &amp; Groceries</h3>
                    <FlatmatesWidgetBody widget="bills-groceries" state={state} actions={actions} />
                  </div>
                </section>
                <section className="dashboard-panel has-paper-surface">
                  <TactilePaperSurface variant="dither" animated />
                  <div className="surface-content">
                    <h3>Rent &amp; Deposit Auto-Split</h3>
                    <FlatmatesWidgetBody widget="rent-split" state={state} actions={actions} />
                  </div>
                </section>
                <section className="dashboard-panel">
                  <h3>Live Flatmates Network</h3>
                  <FlatmatesNetworkGlobe />
                </section>
              </div>
            </div>
          ) : tab === 'chores' ? (
            <div className="dashboard-two-col">
              <section className="dashboard-panel">
                <h3>Today&apos;s Chores</h3>
                <FlatmatesWidgetBody widget="chores" state={state} actions={actions} />
              </section>
              <section className="dashboard-panel">
                <h3>Shared Lounge Rules</h3>
                <FlatmatesWidgetBody widget="lounge-rules" state={state} actions={actions} />
              </section>
            </div>
          ) : (
            <section className="dashboard-panel dashboard-panel--single has-paper-surface">
              {(tab === 'bills-groceries' || tab === 'rent-split') && (
                <TactilePaperSurface variant="dither" animated />
              )}
              <div className="surface-content">
                <FlatmatesWidgetBody
                  widget={tab as PinWidgetType}
                  state={state}
                  actions={actions}
                />
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
