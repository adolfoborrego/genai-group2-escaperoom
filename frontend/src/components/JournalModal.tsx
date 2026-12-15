import { useState } from 'react'
import { audioManager } from '../audio/audioManager'
import Icon from '../ui/Icon'
import type { JournalView } from '../types/game'
import { useDialog } from './useDialog'

interface Props {
  entries: JournalView[]
  onClose: () => void
}

/** Readable document view for long clues; only the text pane scrolls. */
export default function JournalModal({ entries, onClose }: Props) {
  const close = () => {
    audioManager.sfx('journal_close')
    onClose()
  }
  const dialogRef = useDialog(close, false)
  const [activeId, setActiveId] = useState(entries[entries.length - 1]?.id ?? null)
  const active = entries.find((entry) => entry.id === activeId) ?? null

  return (
    <div className="modal-backdrop" role="presentation">
      <section ref={dialogRef} className="modal document-modal" role="dialog" aria-modal="true" aria-labelledby="journal-title">
        <div className="modal-heading">
          <div>
            <span className="eyebrow">Field journal</span>
            <h2 id="journal-title">Recovered documents</h2>
          </div>
          <button type="button" className="icon-button" onClick={close} aria-label="Close journal"><Icon name="close" /></button>
        </div>
        {entries.length === 0 ? (
          <p className="muted">Documents you discover are stored here.</p>
        ) : (
          <div className="document-layout">
            <ul className="document-index" aria-label="Documents">
              {entries.map((entry, index) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    className={entry.id === activeId ? 'is-active' : ''}
                    aria-current={entry.id === activeId ? 'true' : undefined}
                    data-initial-focus={entry.id === activeId ? true : undefined}
                    onClick={() => { if (entry.id !== activeId) audioManager.sfx('page_turn'); setActiveId(entry.id) }}
                  >
                    <span className="document-number">{String(index + 1).padStart(2, '0')}</span>
                    {entry.title}
                  </button>
                </li>
              ))}
            </ul>
            {active && (
              <article className="document-page" tabIndex={0} aria-labelledby="document-title">
                <h3 id="document-title">{active.title}</h3>
                <p>{active.text}</p>
              </article>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
