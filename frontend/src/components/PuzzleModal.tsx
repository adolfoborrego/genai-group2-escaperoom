import { useEffect, useRef, useState, type FormEvent } from 'react'
import { audioManager } from '../audio/audioManager'
import type { PuzzleInteraction } from '../types/game'
import Icon from '../ui/Icon'
import { useDialog } from './useDialog'

interface Props {
  interaction: PuzzleInteraction
  busy: boolean
  notice: string | null
  onClose: () => void
  /** Resolves to true when the server judged a well-formed answer incorrect. */
  onSubmit: (answer: string) => Promise<boolean>
}

// Busy controls use aria-disabled instead of disabled so focus is not lost during a request.
export default function PuzzleModal({ interaction, busy, notice, onClose, onSubmit }: Props) {
  const [answer, setAnswer] = useState('')
  const [sequence, setSequence] = useState<string[]>([])
  const dialogRef = useDialog(() => { if (!busy) { audioManager.sfx('ui_close'); onClose() } }, busy)
  const inputRef = useRef<HTMLInputElement>(null)
  const firstOptionRef = useRef<HTMLButtonElement>(null)
  const submitRef = useRef<HTMLButtonElement>(null)

  const isPin = interaction.input_kind === 'four_digit_pin'
  const isSequence = interaction.input_kind === 'relay_sequence'
  const options = interaction.options ?? []
  const allSelected = isSequence && options.length > 0 && sequence.length === options.length

  // Enter then submits the finished sequence without extra navigation.
  useEffect(() => {
    if (allSelected) submitRef.current?.focus()
  }, [allSelected])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = isSequence ? sequence.join('-') : answer.trim()
    if (busy || !value) return
    audioManager.sfx(isPin ? 'keypad_submit' : isSequence ? 'relay_switch_click_b' : 'keypad_submit')
    const incorrect = await onSubmit(value)
    if (!incorrect) return
    if (isSequence) {
      setSequence([])
      firstOptionRef.current?.focus()
    } else {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }

  function editSequence(next: string[]) {
    if (!busy) setSequence(next)
  }

  function handleAnswerChange(next: string) {
    if (next.length >= answer.length) audioManager.sfx(isPin ? 'keypad_beep' : 'terminal_keypress')
    setAnswer(next)
  }

  function close() {
    if (busy) return
    audioManager.sfx('ui_close')
    onClose()
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <section ref={dialogRef} className={`modal puzzle-modal puzzle-${interaction.input_kind}`} role="dialog" aria-modal="true" aria-labelledby="puzzle-title" aria-describedby="puzzle-prompt">
        <div className="modal-heading">
          <div><span className="eyebrow">Terminal access</span><h2 id="puzzle-title">{interaction.title}</h2></div>
          <button type="button" className="icon-button" onClick={close} aria-disabled={busy} aria-label="Close puzzle"><Icon name="close" /></button>
        </div>
        <p id="puzzle-prompt">{interaction.prompt}</p>
        {interaction.warning && <p className="modal-warning"><Icon name="warning" size={16} />{interaction.warning}</p>}
        {notice && <p className="puzzle-notice" role="status"><Icon name="info" size={16} />{notice}</p>}
        <form onSubmit={(event) => void submit(event)}>
          {isSequence ? (
            <>
              <span className="field-label" id="puzzle-sequence-label">{interaction.input_label}</span>
              <div className="relay-options" role="group" aria-labelledby="puzzle-sequence-label">
                {options.map((option, index) => (
                  <button
                    key={option}
                    ref={index === 0 ? firstOptionRef : undefined}
                    type="button"
                    className="secondary-button relay-option"
                    data-initial-focus={index === 0 ? true : undefined}
                    onClick={() => {
                      if (sequence.includes(option)) return
                      audioManager.sfx(index % 2 === 0 ? 'relay_switch_click' : 'relay_switch_click_b')
                      editSequence([...sequence, option])
                    }}
                    aria-disabled={busy || sequence.includes(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
              <p className="relay-sequence" role="status">
                <span className="sr-only">Selected order: </span>
                {sequence.length ? sequence.join(' → ') : interaction.placeholder}
              </p>
              <div className="relay-edit">
                <button type="button" className="secondary-button" onClick={() => { if (sequence.length) audioManager.sfx('relay_undo'); editSequence(sequence.slice(0, -1)) }} aria-disabled={busy || sequence.length === 0}>Undo</button>
                <button type="button" className="secondary-button" onClick={() => { if (sequence.length) audioManager.sfx('relay_undo'); editSequence([]) }} aria-disabled={busy || sequence.length === 0}>Reset</button>
              </div>
            </>
          ) : (
            <>
              <label htmlFor="puzzle-answer">{interaction.input_label}</label>
              <input
                ref={inputRef}
                id="puzzle-answer"
                className={isPin ? 'pin-input' : undefined}
                data-initial-focus
                value={answer}
                onChange={(event) => handleAnswerChange(event.target.value)}
                inputMode={isPin ? 'numeric' : 'text'}
                maxLength={isPin ? 4 : 64}
                autoComplete="off"
                spellCheck={false}
                placeholder={interaction.placeholder}
                required
                readOnly={busy}
              />
            </>
          )}
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={close} aria-disabled={busy}>Cancel</button>
            <button ref={submitRef} type="submit" className="primary-button" aria-disabled={busy || (isSequence && sequence.length === 0)}>
              {busy ? 'Checking…' : interaction.submit_label}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
