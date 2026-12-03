import { useState } from 'react';
import {
  Check,
  Plus,
  Sparkles,
  Users,
  ReceiptIndianRupee,
  CalendarCheck2,
  Home,
  Moon,
  ArrowUpRight,
} from 'lucide-react';
import {
  FLAT_ROOMS,
  INITIAL_CANDIDATES,
  QUIET_MODES,
  type ChoreItem,
  type ExpenseItem,
  type LoungeRule,
  type PinWidgetType,
  type QuietModeId,
} from '../data/apartmentData';
import { AnimatedNumber } from './AnimatedNumber';

export interface FlatmatesAppState {
  selectedCandidateId: string;
  wavedIds: string[];
  vibeFilter: string | null;
  rules: LoungeRule[];
  expenses: ExpenseItem[];
  chores: ChoreItem[];
  monthlyRent: number;
  depositMonths: number;
  quietMode: QuietModeId;
}

export interface FlatmatesAppActions {
  onSelectCandidate: (id: string) => void;
  onToggleWave: (id: string) => void;
  onSetVibeFilter: (tag: string | null) => void;
  onToggleRule: (id: string) => void;
  onAddExpense: (title: string, amount: number, category: ExpenseItem['category']) => void;
  onSettleAll: () => void;
  onToggleChore: (id: string) => void;
  onChangeRent: (rent: number) => void;
  onChangeQuietMode: (mode: QuietModeId) => void;
  onOpenFullDashboard?: () => void;
}

interface WidgetProps {
  widget: PinWidgetType;
  state: FlatmatesAppState;
  actions: FlatmatesAppActions;
}

const VIBE_TAGS = ['Early Riser', 'Quiet WFH', 'Plant Parent', 'Home Cook'];

export function FlatmatesWidgetBody({ widget, state, actions }: WidgetProps) {
  const [newTitle, setNewTitle] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newCat, setNewCat] = useState<ExpenseItem['category']>('Groceries');

  if (widget === 'vibe-match') {
    const filtered = state.vibeFilter
      ? INITIAL_CANDIDATES.filter((c) => c.vibeTags.includes(state.vibeFilter!))
      : INITIAL_CANDIDATES;
    const candidates = filtered.length > 0 ? filtered : INITIAL_CANDIDATES;

    return (
      <div className="fm-widget">
        <p className="fm-widget__lead">
          Filter prospective flatmates by daily rhythm before scheduling a flat visit.
        </p>

        <div className="fm-chip-row" role="group" aria-label="Filter by vibe">
          {VIBE_TAGS.map((tag) => {
            const active = state.vibeFilter === tag;
            return (
              <button
                key={tag}
                type="button"
                className={`fm-chip ${active ? 'is-active' : ''}`}
                onClick={() => actions.onSetVibeFilter(active ? null : tag)}
              >
                {tag}
              </button>
            );
          })}
        </div>

        <div className="fm-stack">
          {candidates.map((cand) => {
            const waved = state.wavedIds.includes(cand.id);
            return (
              <div key={cand.id} className="fm-candidate-row">
                <div className="fm-avatar" style={{ backgroundColor: cand.accentColor }}>
                  {cand.initials}
                </div>
                <div className="fm-candidate-info">
                  <div className="fm-candidate-top">
                    <strong>{cand.shortLabel}</strong>
                    <span className="fm-score-tag">
                      <AnimatedNumber value={cand.matchScore} format={(v) => `${Math.round(v)}% Match`} />
                    </span>
                  </div>
                  <div className="fm-candidate-sub">
                    {cand.role} · {cand.schedule}
                  </div>
                  <p className="fm-candidate-bio">{cand.bio}</p>
                </div>
                <button
                  type="button"
                  className={`fm-mini-btn ${waved ? 'is-done' : ''}`}
                  onClick={() => actions.onToggleWave(cand.id)}
                >
                  {waved ? 'Sent ✓' : 'Wave'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (widget === 'compatibility') {
    const active =
      INITIAL_CANDIDATES.find((c) => c.id === state.selectedCandidateId) ??
      INITIAL_CANDIDATES[0];

    const metricRows = [
      { label: 'Sleep', val: active.metrics.sleepSync },
      { label: 'Cleanliness', val: active.metrics.cleanliness },
      { label: 'Budget', val: active.metrics.budgetFit },
      { label: 'Food', val: active.metrics.foodSync },
      { label: 'Social Energy', val: active.metrics.socialEnergy },
    ];

    return (
      <div className="fm-widget">
        <div className="fm-tab-pills">
          {INITIAL_CANDIDATES.map((cand) => (
            <button
              key={cand.id}
              type="button"
              className={`fm-pill-tab ${cand.id === active.id ? 'is-active' : ''}`}
              onClick={() => actions.onSelectCandidate(cand.id)}
            >
              {cand.name.split(' ')[0]}, {cand.age} · {cand.matchScore}%
            </button>
          ))}
        </div>

        <div className="fm-compat-hero">
          <div className="fm-compat-left">
            <span className="fm-mono-label">VIBE BREAKDOWN SCORE</span>
            <div className="fm-big-stat">
              <AnimatedNumber value={active.matchScore} format={(v) => `${Math.round(v)}%`} />
            </div>
          </div>
          <div className="fm-compat-meta">
            <strong>{active.shortLabel}</strong>
            <span>{active.role} · {active.neighbourhood}</span>
            <div className="fm-vibe-mini-tags">
              {active.vibeTags.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="fm-bars">
          {metricRows.map((m) => (
            <div key={m.label} className="fm-bar-row">
              <div className="fm-bar-labels">
                <span>{m.label}</span>
                <AnimatedNumber
                  value={m.val}
                  className="fm-mono-num"
                  format={(v) => `${Math.round(v)}%`}
                />
              </div>
              <div className="fm-bar-track">
                <div className="fm-bar-fill" style={{ width: `${m.val}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (widget === 'lounge-rules') {
    const activeCount = state.rules.filter((r) => r.active).length;
    return (
      <div className="fm-widget">
        <div className="fm-summary-line">
          <span>{activeCount} of {state.rules.length} shared agreements active</span>
          <span className="fm-mono-label">3 / 3 SIGNED</span>
        </div>

        <div className="fm-stack">
          {state.rules.map((rule) => (
            <button
              key={rule.id}
              type="button"
              className={`fm-rule-card ${rule.active ? 'is-on' : ''}`}
              onClick={() => actions.onToggleRule(rule.id)}
            >
              <div className="fm-rule-text">
                <strong>{rule.title}</strong>
                <span>{rule.detail}</span>
              </div>
              <span className={`fm-switch ${rule.active ? 'is-on' : ''}`} aria-hidden="true">
                <span className="fm-switch__knob" />
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (widget === 'bills-groceries') {
    const unsettledTotal = state.expenses
      .filter((e) => !e.settled)
      .reduce((sum, e) => sum + e.amount, 0);
    const yourShare = Math.round(unsettledTotal / 3);

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      const parsed = Number(newAmount);
      if (!newTitle.trim() || !Number.isFinite(parsed) || parsed <= 0) return;
      actions.onAddExpense(newTitle.trim(), Math.round(parsed), newCat);
      setNewTitle('');
      setNewAmount('');
    };

    return (
      <div className="fm-widget">
        <div className="fm-ledger-header">
          <div>
            <span className="fm-mono-label">UNSETTLED FLAT POOL</span>
            <div className="fm-ledger-amount">
              <AnimatedNumber
                value={unsettledTotal}
                format={(v) => `₹${Math.round(v).toLocaleString('en-IN')}`}
              />
            </div>
            <span className="fm-ledger-sub">
              Your 1/3 share:{' '}
              <AnimatedNumber
                value={yourShare}
                format={(v) => `₹${Math.round(v).toLocaleString('en-IN')}`}
              />
            </span>
          </div>
          <button
            type="button"
            className="fm-mini-btn"
            disabled={unsettledTotal === 0}
            onClick={actions.onSettleAll}
          >
            {unsettledTotal === 0 ? 'All Settled ✓' : 'Settle Up'}
          </button>
        </div>

        <form className="fm-expense-form" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Add item (e.g. Filter Coffee)"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            aria-label="Expense description"
          />
          <input
            type="number"
            placeholder="₹"
            min="1"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            aria-label="Expense amount in Rupees"
            className="fm-amount-input"
          />
          <select
            value={newCat}
            onChange={(e) => setNewCat(e.target.value as ExpenseItem['category'])}
            aria-label="Expense category"
          >
            <option value="Groceries">Groceries</option>
            <option value="Utilities">Utilities</option>
            <option value="House Help">House Help</option>
            <option value="Shared">Shared</option>
          </select>
          <button type="submit" className="fm-add-btn" aria-label="Add expense">
            <Plus size={15} />
          </button>
        </form>

        <div className="fm-stack fm-scroll-list">
          {state.expenses.map((exp) => (
            <div key={exp.id} className={`fm-expense-row ${exp.settled ? 'is-settled' : ''}`}>
              <div className="fm-expense-left">
                <span
                  className="fm-payer-badge"
                  style={{ backgroundColor: exp.payerColor }}
                  title={`Paid by ${exp.paidBy}`}
                >
                  {exp.payerInitials}
                </span>
                <div>
                  <strong>{exp.title}</strong>
                  <span>
                    {exp.category} · Paid by {exp.paidBy} · {exp.date}
                  </span>
                </div>
              </div>
              <div className="fm-expense-amt">
                <strong>₹{exp.amount.toLocaleString('en-IN')}</strong>
                <span>{exp.settled ? 'Settled' : `₹${Math.round(exp.amount / 3)} ea`}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (widget === 'chores') {
    const doneCount = state.chores.filter((c) => c.done).length;
    return (
      <div className="fm-widget">
        <div className="fm-summary-line">
          <span>{doneCount} / {state.chores.length} completed today</span>
          <span className="fm-mono-label">FAIR ROTATION</span>
        </div>

        <div className="fm-stack">
          {state.chores.map((chore) => (
            <button
              key={chore.id}
              type="button"
              className={`fm-chore-row ${chore.done ? 'is-done' : ''}`}
              onClick={() => actions.onToggleChore(chore.id)}
            >
              <span className={`fm-checkbox ${chore.done ? 'is-done' : ''}`}>
                {chore.done && <Check size={12} strokeWidth={2.6} />}
              </span>
              <div className="fm-chore-text">
                <strong>{chore.task}</strong>
                <span>
                  {chore.assignee} · {chore.cadence}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (widget === 'rent-split') {
    const totalDeposit = state.monthlyRent * state.depositMonths;
    const activeQuiet = QUIET_MODES.find((q) => q.id === state.quietMode) ?? QUIET_MODES[0];

    return (
      <div className="fm-widget">
        <div className="fm-status-banner" style={{ borderLeftColor: activeQuiet.accent }}>
          <span className="fm-mono-label">LIVE WFH &amp; QUIET STATUS</span>
          <strong>{activeQuiet.label} · {activeQuiet.short}</strong>
          <p>{activeQuiet.description}</p>
        </div>

        <div className="fm-rent-slider-box">
          <div className="fm-bar-labels">
            <span className="fm-mono-label">MONTHLY FLAT RENT</span>
            <AnimatedNumber
              value={state.monthlyRent}
              className="fm-mono-num"
              format={(v) => `₹${Math.round(v).toLocaleString('en-IN')}`}
            />
          </div>
          <input
            type="range"
            min={42000}
            max={120000}
            step={2000}
            value={state.monthlyRent}
            onChange={(e) => actions.onChangeRent(Number(e.target.value))}
            aria-label="Monthly Flat Rent"
          />
          <div className="fm-rent-sub">
            Total {state.depositMonths}-month deposit: ₹{totalDeposit.toLocaleString('en-IN')} · Auto-UPI 1st of month
          </div>
        </div>

        <div className="fm-stack">
          {FLAT_ROOMS.map((room) => {
            const roomRent = Math.round((state.monthlyRent * room.sqftShare) / 100);
            const roomDep = roomRent * state.depositMonths;
            return (
              <div key={room.id} className="fm-room-split-row">
                <div>
                  <strong>{room.roomName}</strong>
                  <span>
                    {room.occupant} · {room.sqftShare}% weight · {room.perks}
                  </span>
                </div>
                <div className="fm-expense-amt">
                  <strong>
                    <AnimatedNumber
                      value={roomRent}
                      format={(v) => `₹${Math.round(v).toLocaleString('en-IN')}/mo`}
                    />
                  </strong>
                  <span>Dep ₹{roomDep.toLocaleString('en-IN')}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (widget === 'quiet-mode') {
    const activeInfo = QUIET_MODES.find((q) => q.id === state.quietMode) ?? QUIET_MODES[0];
    return (
      <div className="fm-widget">
        <div className="fm-status-banner" style={{ borderLeftColor: activeInfo.accent }}>
          <span className="fm-mono-label">LIVE HOUSEHOLD SIGNAL</span>
          <strong>{activeInfo.label}</strong>
          <p>{activeInfo.description}</p>
        </div>

        <div className="fm-mode-grid">
          {QUIET_MODES.map((m) => {
            const isSelected = m.id === state.quietMode;
            return (
              <button
                key={m.id}
                type="button"
                className={`fm-mode-btn ${isSelected ? 'is-active' : ''}`}
                onClick={() => actions.onChangeQuietMode(m.id)}
              >
                <strong>{m.label}</strong>
                <span>{m.short}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="fm-widget">
      <p className="fm-widget__lead">
        Everything you toured—compatibility matching, Splitwise-style groceries, chore rotation,
        and rent UPI splits—syncs inside one calm app.
      </p>
      <div className="fm-balcony-mini-stats">
        <div>
          <Users size={15} />
          <span>96% Match</span>
        </div>
        <div>
          <ReceiptIndianRupee size={15} />
          <span>Fair Split</span>
        </div>
        <div>
          <CalendarCheck2 size={15} />
          <span>Synced Chores</span>
        </div>
        <div>
          <Home size={15} />
          <span>UPI Rent</span>
        </div>
        <div>
          <Moon size={15} />
          <span>Quiet Modes</span>
        </div>
        <div>
          <Sparkles size={15} />
          <span>Zero Friction</span>
        </div>
      </div>
      {actions.onOpenFullDashboard && (
        <button
          type="button"
          className="btn-primary-editorial fm-full-btn"
          onClick={actions.onOpenFullDashboard}
        >
          <span>Open Live Interactive Dashboard</span>
          <ArrowUpRight size={15} />
        </button>
      )}
    </div>
  );
}
