import { ArrowUpRight, RotateCcw, Smartphone } from 'lucide-react';
import { FlatmatesNetworkGlobe } from './FlatmatesNetworkGlobe';
import { TactilePaperSurface } from './TactilePaperSurface';

interface BalconyLandingOverlayProps {
  visible: boolean;
  onLaunchDashboard: () => void;
  onReplayEntrance: () => void;
}

const WORDMARK_LETTERS = 'Flatmates'.split('');

function MinimalQRCode() {
  const cells = [
    1,1,1,1,1,1,1,0,1,0,1,1,0,1,1,1,1,1,1,1,1,
    1,0,0,0,0,0,1,0,0,1,0,1,0,1,0,0,0,0,0,0,1,
    1,0,1,1,1,0,1,0,1,1,1,0,0,1,0,1,1,1,1,0,1,
    1,0,1,1,1,0,1,0,0,0,1,1,0,1,0,1,1,1,1,0,1,
    1,0,1,1,1,0,1,0,1,0,0,1,0,1,0,1,1,1,1,0,1,
    1,0,0,0,0,0,1,0,1,1,0,0,0,1,0,0,0,0,0,0,1,
    1,1,1,1,1,1,1,0,1,0,1,0,1,1,1,1,1,1,1,1,1,
    0,0,0,0,0,0,0,0,1,1,0,1,0,0,0,0,0,0,0,0,0,
    1,0,1,1,0,1,1,1,0,1,1,0,1,0,1,1,0,1,1,0,1,
    0,1,1,0,1,0,0,0,1,0,1,1,0,1,0,0,1,0,1,1,0,
    1,1,0,1,1,1,1,0,1,1,0,1,1,0,1,1,0,1,0,0,1,
    0,0,1,0,1,0,0,1,0,0,1,0,1,1,0,0,1,1,0,1,0,
    1,0,1,1,0,1,1,0,1,1,0,1,0,1,1,0,1,0,1,0,1,
    0,0,0,0,0,0,0,0,1,0,1,0,1,0,0,1,0,1,1,1,0,
    1,1,1,1,1,1,1,0,0,1,1,1,0,1,0,1,1,0,0,1,1,
    1,0,0,0,0,0,1,0,1,0,0,1,1,0,1,0,0,1,1,0,0,
    1,0,1,1,1,0,1,0,1,1,0,0,1,1,1,0,1,0,1,1,1,
    1,0,1,1,1,0,1,0,0,1,1,0,0,0,1,1,0,1,0,0,1,
    1,0,1,1,1,0,1,0,1,0,1,1,0,1,0,0,1,1,1,0,0,
    1,0,0,0,0,0,1,0,0,1,0,0,1,0,1,1,0,0,1,1,1,
    1,1,1,1,1,1,1,0,1,1,0,1,1,0,0,1,1,0,1,0,1,
  ];
  const size = 21;

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="balcony-qr-svg"
      role="img"
      aria-label="QR Code to download Flatmates mobile app"
    >
      <rect width={size} height={size} fill="#FBF8F2" />
      {cells.map((v, idx) => {
        if (!v) return null;
        const x = idx % size;
        const y = Math.floor(idx / size);
        return <rect key={idx} x={x} y={y} width={0.92} height={0.92} fill="#1C1917" rx={0.12} />;
      })}
    </svg>
  );
}

export function BalconyLandingOverlay({
  visible,
  onLaunchDashboard,
  onReplayEntrance,
}: BalconyLandingOverlayProps) {
  if (!visible) return null;

  return (
    <section className="balcony-landing" aria-label="Flatmates Balcony Landing">
      <div className="balcony-landing__card has-paper-surface">
        <TactilePaperSurface variant="paper" />

        <div className="surface-content">
          <div className="balcony-landing__eyebrow">05 · THE SUNLIT BALCONY · LIVE NOW</div>

          <h2 className="balcony-wordmark" aria-label="Flatmates">
            {WORDMARK_LETTERS.map((ch, idx) => (
              <span
                key={`${ch}-${idx}`}
                className="balcony-wordmark__char"
                style={{ animationDelay: `${idx * 45}ms` }}
              >
                {ch}
              </span>
            ))}
          </h2>

          <p className="balcony-landing__lead">
            Find vetted housemates who share your rhythm, split every UPI bill automatically, and
            keep your shared sanctuary effortlessly peaceful.
          </p>

          {/* Interactive 3D Cobe Community Globe */}
          <FlatmatesNetworkGlobe compact />

          <div className="balcony-landing__actions">
            <button
              type="button"
              className="btn-primary-editorial ink-hover-btn"
              onClick={onLaunchDashboard}
            >
              <span>Launch Live Interactive Dashboard</span>
              <ArrowUpRight size={16} />
            </button>

            <button
              type="button"
              className="btn-secondary-editorial"
              onClick={onReplayEntrance}
            >
              <RotateCcw size={14} />
              <span>Replay Portal Entrance</span>
            </button>
          </div>

          <div className="balcony-download-row">
            <div className="balcony-qr-frame">
              <MinimalQRCode />
            </div>
            <div className="balcony-download-copy">
              <div className="balcony-download-title">
                <Smartphone size={14} />
                <span>Scan to get Flatmates iOS &amp; Android</span>
              </div>
              <p>Available across Bengaluru, Mumbai, Delhi NCR, Pune, Hyderabad &amp; Chennai.</p>
              <div className="balcony-store-links">
                <a
                  href="#app-store"
                  onClick={(e) => {
                    e.preventDefault();
                    onLaunchDashboard();
                  }}
                >
                  App Store · v2.4
                </a>
                <a
                  href="#play-store"
                  onClick={(e) => {
                    e.preventDefault();
                    onLaunchDashboard();
                  }}
                >
                  Google Play · 4.9★
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
