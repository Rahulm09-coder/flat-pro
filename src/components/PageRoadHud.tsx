import { Rotate3D, Compass } from 'lucide-react';
import { ROOM_ZONES, type RoomZoneId } from '../data/apartmentData';
import { TactilePaperSurface } from './TactilePaperSurface';

interface PageRoadHudProps {
  visible: boolean;
  progress: number;
  currentZone: RoomZoneId;
  hasActivePin: boolean;
  spinMode: boolean;
  onToggleSpin: () => void;
  onSelectZone: (zoneId: RoomZoneId) => void;
}

export function PageRoadHud({
  visible,
  progress,
  currentZone,
  hasActivePin,
  spinMode,
  onToggleSpin,
  onSelectZone,
}: PageRoadHudProps) {
  if (!visible) return null;

  const zoneInfo = ROOM_ZONES.find((z) => z.id === currentZone) ?? ROOM_ZONES[0];

  return (
    <nav
      className={`page-road-hud has-paper-surface ${hasActivePin ? 'is-dimmed' : ''}`}
      aria-label="Apartment room navigation"
    >
      <TactilePaperSurface variant="paper" />

      <div className="surface-content">
        <div className="page-road-hud__meta">
          <span className="page-road-hud__zone">
            0{zoneInfo.index} / 05 — <strong>{zoneInfo.label}</strong>
          </span>

          <div className="page-road-hud__right">
            <span className="page-road-hud__hint">
              {spinMode
                ? 'Drag to spin 360° · Scroll to resume tour'
                : progress < 0.08
                  ? 'Scroll or drag to explore'
                  : zoneInfo.subtitle}
            </span>

            {!hasActivePin && (
              <button
                type="button"
                className={`spin-toggle-btn ${spinMode ? 'is-active' : ''}`}
                onClick={onToggleSpin}
                aria-pressed={spinMode}
              >
                {spinMode ? <Compass size={13} /> : <Rotate3D size={13} />}
                <span>{spinMode ? 'Resume Tour' : '360° Explore'}</span>
              </button>
            )}
          </div>
        </div>

        <div className="page-road-hud__rail">
          <div className="page-road-hud__line">
            <div
              className="page-road-hud__fill"
              style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, progress))})` }}
            />
          </div>
          <div className="page-road-hud__stops">
            {ROOM_ZONES.map((zone) => {
              const isActive = zone.id === currentZone;
              const isPassed = progress >= zone.range[0] - 0.01;
              return (
                <button
                  key={zone.id}
                  type="button"
                  className={`page-road-stop ${isActive ? 'is-active' : ''} ${isPassed ? 'is-passed' : ''}`}
                  onClick={() => onSelectZone(zone.id)}
                >
                  <span className="page-road-stop__pip" />
                  <span className="page-road-stop__label">{zone.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}
