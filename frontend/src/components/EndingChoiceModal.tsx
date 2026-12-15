import { useEffect, useRef, useState } from 'react'
import { audioManager } from '../audio/audioManager'
import type { EndingChoiceId, EndingChoiceInteraction, EndingChoiceView } from '../types/game'
import Icon from '../ui/Icon'
import { useDialog } from './useDialog'

interface Props {
  interaction: EndingChoiceInteraction
  choices: EndingChoiceView[]
  busy: boolean
  notice: string | null
  onClose: () => void
  onChoose: (choice: EndingChoiceId) => Promise<void>
}

export default function EndingChoiceModal({ interaction, choices, busy, notice, onClose, onChoose }: Props) {
  const [confirmingId, setConfirmingId] = useState<EndingChoiceId | null>(null)
  const dialogRef = useDialog(() => { if (!busy) { audioManager.sfx('ui_close'); onClose() } }, busy)
  const backRef = useRef<HTMLButtonElement>(null)
  const choiceRefs = useRef(new Map<EndingChoiceId, HTMLButtonElement>())
  const lastConfirming = useRef<EndingChoiceId | null>(null)
  const confirming = choices.find((choice) => choice.id === confirmingId)

  // The two steps replace each other, so focus follows the visible one.
  useEffect(() => {
    if (confirmingId) {
      lastConfirming.current = confirmingId
      backRef.current?.focus()
    } else if (lastConfirming.current) {
      choiceRefs.current.get(lastConfirming.current)?.focus()
      lastConfirming.current = null
    }
  }, [confirmingId])

  async function choose(choice: EndingChoiceView, confirmed: boolean) {
    if (busy) return
    if (choice.requires_confirmation && !confirmed) {
      audioManager.sfx('ui_warning')
      setConfirmingId(choice.id)
      return
    }
    audioManager.sfx(confirmed ? 'ending_confirm' : 'ui_click')
    await onChoose(choice.id)
    setConfirmingId(null)
  }

  function close() {
    if (busy) return
    audioManager.sfx('ui_close')
    onClose()
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <section ref={dialogRef} className="modal decision-modal" role="dialog" aria-modal="true" aria-labelledby="ending-choice-title" aria-describedby="ending-choice-prompt">
        <div className="modal-heading">
          <div><span className="eyebrow">Final decision</span><h2 id="ending-choice-title">{interaction.title}</h2></div>
          <button type="button" className="icon-button" onClick={close} aria-disabled={busy} aria-label="Close decision"><Icon name="close" /></button>
        </div>
        <p id="ending-choice-prompt">{interaction.prompt}</p>
        {notice && <p className="puzzle-notice" role="alert">{notice}</p>}
        {confirming ? (
          <>
            <p className="modal-warning" role="alert"><Icon name="warning" size={16} />{confirming.confirmation_text || `Confirm your choice: ${confirming.label}`}</p>
            <div className="modal-actions">
              <button ref={backRef} type="button" className="secondary-button" onClick={() => { if (!busy) { audioManager.sfx('ui_back'); setConfirmingId(null) } }} aria-disabled={busy}>Go back</button>
              <button type="button" className="danger-button" onClick={() => void choose(confirming, true)} aria-disabled={busy}>
                {busy ? 'Working…' : `Confirm: ${confirming.label}`}
              </button>
            </div>
          </>
        ) : (
          <>
            {choices.length === 0 && <p className="muted">No choices are available right now.</p>}
            <ul className="choice-list">
              {choices.map((choice, index) => {
                const note = choice.enabled ? undefined : choice.unavailable_text
                return (
                  <li key={choice.id}>
                    <button
                      ref={(element) => {
                        if (element) choiceRefs.current.set(choice.id, element)
                        else choiceRefs.current.delete(choice.id)
                      }}
                      type="button"
                      className="secondary-button"
                      data-initial-focus={index === 0 ? true : undefined}
                      onClick={() => void choose(choice, false)}
                      aria-disabled={busy}
                      aria-describedby={note ? `choice-note-${choice.id}` : undefined}
                    >
                      <span>{choice.label}</span>
                      <Icon name="chevron" size={16} />
                    </button>
                    {note && <span className="choice-note" id={`choice-note-${choice.id}`}>{note}</span>}
                  </li>
                )
              })}
            </ul>
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={close} aria-disabled={busy}>Not yet</button>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
