import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { InteractionView } from '../types/game'

interface Props {
  interaction: InteractionView
  busy: boolean
  notice: string | null
  onClose: () => void
  onSubmit: (answer: string) => void
}

export default function PuzzleModal({ interaction, busy, notice, onClose, onSubmit }: Props) {
  const [answer, setAnswer] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [busy, onClose])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit(answer)
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="puzzle-title" aria-describedby="puzzle-prompt">
        <div className="card-heading">
          <h2 id="puzzle-title">Security Terminal</h2>
          <button type="button" className="icon-button" onClick={onClose} disabled={busy} aria-label="Close puzzle">×</button>
        </div>
        <p id="puzzle-prompt">{interaction.prompt}</p>
        {notice && <p className="puzzle-notice" role="status">{notice}</p>}
        <form onSubmit={submit}>
          <label htmlFor="puzzle-answer">Access PIN</label>
          <input
            ref={inputRef}
            id="puzzle-answer"
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            placeholder="Four digits"
            required
            disabled={busy}
          />
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={onClose} disabled={busy}>Cancel</button>
            <button type="submit" className="primary-button" disabled={busy}>{busy ? 'Checking…' : 'Submit PIN'}</button>
          </div>
        </form>
      </section>
    </div>
  )
}
