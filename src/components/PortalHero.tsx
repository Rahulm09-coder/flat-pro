import { ArrowRight } from 'lucide-react';
import { ShaderGradientBackdrop } from './ShaderGradientBackdrop';
import { TactilePaperSurface } from './TactilePaperSurface';

interface PortalHeroProps {
  visible: boolean;
  onStepInside: () => void;
  onSkipIntro: () => void;
}

export function PortalHero({ visible, onStepInside, onSkipIntro }: PortalHeroProps) {
  if (!visible) return null;

  return (
    <section className="portal-hero" aria-label="Apartment Portal Entrance">
      {/* Subtle living terracotta-sand ShaderGradient aura behind the doorway & hero threshold */}
      <div className="portal-shader-aura" aria-hidden="true">
        <ShaderGradientBackdrop
          colors={['#E6D5C3', '#C86D51', '#F4EFEA']}
          opacity={0.34}
          speed={0.22}
        />
      </div>

      <div className="portal-hero__center has-paper-surface">
        <TactilePaperSurface variant="paper" />
        <div className="surface-content">
          <div className="portal-hero__eyebrow">2BHK SHARED SANCTUARY · GOLDEN HOUR</div>
          <h1 className="portal-hero__heading">
            Shared living,
            <br />
            <em>without the friction.</em>
          </h1>
          <p className="portal-hero__sub">
            Match compatible flatmates, split groceries &amp; bills seamlessly, and keep quiet hours
            in sync.
          </p>

          <div className="portal-hero__actions">
            <button
              type="button"
              className="step-inside-btn ink-hover-btn"
              onClick={onStepInside}
            >
              <span>Step Inside</span>
              <ArrowRight size={17} strokeWidth={1.75} />
            </button>

            <button
              type="button"
              className="skip-intro-btn"
              onClick={onSkipIntro}
            >
              Skip Intro →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
