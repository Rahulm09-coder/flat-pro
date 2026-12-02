import { ENTRANCE_CHAPTERS } from '../data/apartmentData';

interface EntranceCaptionsProps {
  visible: boolean;
  progress: number;
  onSkip: () => void;
}

export function EntranceCaptions({ visible, progress, onSkip }: EntranceCaptionsProps) {
  if (!visible) return null;

  const activeChapter =
    ENTRANCE_CHAPTERS.find(
      (ch) => progress >= ch.range[0] && progress <= ch.range[1] + 0.01
    ) ?? ENTRANCE_CHAPTERS[ENTRANCE_CHAPTERS.length - 1];

  return (
    <aside className="entrance-captions" aria-live="polite">
      <div className="entrance-captions__header">
        <span className="entrance-captions__time">{activeChapter.timeLabel}</span>
        <button type="button" className="entrance-captions__skip" onClick={onSkip}>
          Skip →
        </button>
      </div>
      <h2 className="entrance-captions__title">{activeChapter.title}</h2>
      <p className="entrance-captions__sub">{activeChapter.caption}</p>
      <div className="entrance-captions__track" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
        <div
          className="entrance-captions__fill"
          style={{ transform: `scaleX(${Math.max(0.03, Math.min(1, progress))})` }}
        />
      </div>
    </aside>
  );
}
