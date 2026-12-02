import { ArrowLeft, X } from 'lucide-react';
import type { AnchorPinConfig, PinWidgetType } from '../data/apartmentData';
import {
  FlatmatesWidgetBody,
  type FlatmatesAppActions,
  type FlatmatesAppState,
} from './FlatmatesWidgets';
import { TactilePaperSurface } from './TactilePaperSurface';

interface FeatureWidgetDrawerProps {
  pin: AnchorPinConfig | null;
  state: FlatmatesAppState;
  actions: FlatmatesAppActions;
  onClose: () => void;
}

const DITHER_CARDS: PinWidgetType[] = ['compatibility', 'bills-groceries', 'rent-split'];

export function FeatureWidgetDrawer({
  pin,
  state,
  actions,
  onClose,
}: FeatureWidgetDrawerProps) {
  if (!pin) return null;

  const useDither = DITHER_CARDS.includes(pin.widget);

  return (
    <aside className="feature-drawer has-paper-surface" role="dialog" aria-label={pin.title}>
      <TactilePaperSurface variant={useDither ? 'dither' : 'paper'} animated={useDither} />

      <div className="surface-content feature-drawer__inner">
        <div className="feature-drawer__top">
          <button type="button" className="feature-drawer__back" onClick={onClose}>
            <ArrowLeft size={14} />
            <span>Back to Tour</span>
          </button>
          <button
            type="button"
            className="feature-drawer__close"
            onClick={onClose}
            aria-label="Close feature preview"
          >
            <X size={16} />
          </button>
        </div>

        <div className="feature-drawer__header">
          <span className="feature-drawer__badge">{pin.badge}</span>
          <h3 className="feature-drawer__title">{pin.title}</h3>
        </div>

        <div className="feature-drawer__body">
          <FlatmatesWidgetBody widget={pin.widget} state={state} actions={actions} />
        </div>
      </div>
    </aside>
  );
}
