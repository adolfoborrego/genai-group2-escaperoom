import Icon from '../ui/Icon'
import type { HotspotAction, HotspotView, SceneStatus } from '../types/game'

const ACTION_LABELS: Record<HotspotAction, string> = {
  inspect: 'Inspect',
  collect: 'Collect',
  use: 'Use',
  move: 'Go through',
}

interface Props {
  objective: string
  status: SceneStatus
  selected: HotspotView | null
  busy: boolean
  error: string | null
  feedback: string | null
  sceneName: string
  iconSrc: string | null
  onAction: (hotspot: HotspotView, action: HotspotAction) => void
}

/**
 * Strip under the scene: objective and door status, the selected object with
 * its actions, and the latest feedback as a persistent text equivalent of
 * the toasts (announced politely to screen readers).
 */
export default function ContextBar({ objective, status, selected, busy, error, feedback, sceneName, iconSrc, onAction }: Props) {
  return (
    <section className="context-bar" aria-label="Objective and selected object">
      <div className="context-objective">
        <span className="eyebrow">Objective</span>
        <p>{objective}</p>
        <span className={`door-status ${status.complete ? 'is-open' : ''}`}>
          <Icon name={status.complete ? 'check' : 'lock'} size={12} />
          {status.text}
        </span>
      </div>
      <div className="context-selection">
        {selected ? (
          <>
            <span className="selection-icon" aria-hidden="true">
              {iconSrc ? <img src={iconSrc} alt="" /> : <Icon name="pin" />}
            </span>
            <div className="selection-text">
              <strong>{selected.label}{!selected.enabled && <span className="selection-locked"> · Locked</span>}</strong>
              <p className="feedback" role="status" aria-live="polite">
                {busy ? 'Working…' : error ? <span className="error-text">{error}</span> : feedback || selected.alt_text}
              </p>
            </div>
            <div className="action-buttons">
              {selected.actions.map((action) => (
                <button
                  type="button"
                  key={action}
                  className="secondary-button"
                  onClick={() => onAction(selected, action)}
                  aria-disabled={busy}
                >
                  {ACTION_LABELS[action]}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <span className="selection-icon is-empty" aria-hidden="true"><Icon name="pin" /></span>
            <div className="selection-text">
              <strong>No object selected</strong>
              <p className="feedback" role="status" aria-live="polite">
                {busy ? 'Working…' : error ? <span className="error-text">{error}</span> : feedback || `Select a marked object in ${sceneName}.`}
              </p>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
