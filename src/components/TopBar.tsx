import { useState } from 'react';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import type { RoomZoneId } from '../data/apartmentData';
import type { ExperiencePhase } from '../three/FlatmatesViewport';

interface TopBarProps {
  phase: ExperiencePhase;
  currentZone: RoomZoneId;
  onWordmarkClick: () => void;
  onJumpToZone: (zoneId: RoomZoneId) => void;
  onOpenDashboard: () => void;
}

export function TopBar({
  phase,
  currentZone,
  onWordmarkClick,
  onJumpToZone,
  onOpenDashboard,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleZoneSelect = (zoneId: RoomZoneId) => {
    setMobileMenuOpen(false);
    onJumpToZone(zoneId);
  };

  return (
    <header className="top-bar">
      <button
        type="button"
        className="wordmark-pill"
        onClick={onWordmarkClick}
        aria-label="Flatmates Home"
      >
        <span className="wordmark-dot" />
        <span className="wordmark-title">Flatmates</span>
        <span className="wordmark-meta">4B · INDIRANAGAR</span>
      </button>

      {/* Desktop Minimal Navigation Pill */}
      <nav className="nav-pill desktop-only" aria-label="Primary navigation">
        <button
          type="button"
          className={`nav-link ${phase === 'tour' && currentZone === 'living' ? 'is-active' : ''}`}
          onClick={() => handleZoneSelect('living')}
        >
          Rooms
        </button>
        <button
          type="button"
          className={`nav-link ${phase === 'tour' && currentZone === 'kitchen' ? 'is-active' : ''}`}
          onClick={() => handleZoneSelect('kitchen')}
        >
          Features
        </button>
        <button type="button" className="nav-link" onClick={onOpenDashboard}>
          Live App
        </button>
        <button
          type="button"
          className="nav-cta"
          onClick={() => handleZoneSelect('balcony')}
        >
          Get App <ArrowUpRight size={14} strokeWidth={1.8} />
        </button>
      </nav>

      {/* Mobile MENU Toggle */}
      <button
        type="button"
        className="mobile-menu-btn mobile-only"
        onClick={() => setMobileMenuOpen((v) => !v)}
        aria-expanded={mobileMenuOpen}
        aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
      >
        {mobileMenuOpen ? <X size={15} /> : <Menu size={15} />}
        <span>{mobileMenuOpen ? 'CLOSE' : 'MENU'}</span>
      </button>

      {/* Mobile Architectural Drawer */}
      {mobileMenuOpen && (
        <div className="mobile-drawer" role="dialog" aria-label="Mobile menu">
          <div className="mobile-drawer__section-label">PAGE ROAD · JUMP TO ROOM</div>
          <div className="mobile-drawer__grid">
            {(
              [
                ['entry', '01 · Entryway'],
                ['living', '02 · Living Lounge'],
                ['kitchen', '03 · Kitchen'],
                ['bedroom', '04 · Bedroom & Desk'],
                ['balcony', '05 · Sunlit Balcony'],
              ] as Array<[RoomZoneId, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`mobile-drawer__item ${currentZone === id && phase === 'tour' ? 'is-active' : ''}`}
                onClick={() => handleZoneSelect(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mobile-drawer__actions">
            <button
              type="button"
              className="btn-primary-editorial"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenDashboard();
              }}
            >
              Open Live App Dashboard
            </button>
            <button
              type="button"
              className="btn-secondary-editorial"
              onClick={() => handleZoneSelect('balcony')}
            >
              Download iOS / Android
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
