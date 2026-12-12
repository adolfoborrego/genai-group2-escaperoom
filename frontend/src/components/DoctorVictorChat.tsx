import { useEffect, useRef, useState, type FormEvent } from 'react'
import Icon from '../ui/Icon'

export interface ChatLine {
  id: number
  speaker: 'player' | 'doctor_victor'
  text: string
}

interface Props {
  lines: ChatLine[]
  busy: boolean
  mode: 'mock' | 'live' | 'fallback' | 'filtered' | null
  hintLevel: number
  hintText?: string
  hintBusy: boolean
  onHint: () => void
  onSend: (message: string) => Promise<boolean>
  onClose: () => void
}

const MODE_LABEL = { mock: 'Channel open', live: 'Channel open', fallback: 'Signal degraded', filtered: 'Game topics only' } as const

/**
 * Doctor Victor's channel. Presentation only: the lines come from the server
 * and the LLM integration is unchanged. Only the message log scrolls.
 */
export default function DoctorVictorChat({ lines, busy, mode, hintLevel, hintText, hintBusy, onHint, onSend, onClose }: Props) {
  const [message, setMessage] = useState('')
  const logRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTo({ top: log.scrollHeight, behavior: 'smooth' })
  }, [lines, busy])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = message.trim()
    if (busy || !trimmed) return
    if (await onSend(trimmed)) setMessage('')
  }

  const hintsLeft = Math.max(0, 3 - hintLevel)

  return (
    <section className="channel" aria-labelledby="chat-title">
      <header className="channel-header">
        <span className={`channel-avatar ${busy ? 'is-speaking' : ''}`} aria-hidden="true"><Icon name="signal" size={20} /></span>
        <div className="channel-identity">
          <h2 id="chat-title">Doctor Victor</h2>
          <span className={`channel-status ${mode === 'fallback' ? 'is-degraded' : ''}`}>
            <span className="status-light" aria-hidden="true" />
            {busy ? 'Transmitting…' : mode ? MODE_LABEL[mode] : 'Channel ready'}
          </span>
        </div>
        <button type="button" className="icon-button channel-close" onClick={onClose} aria-label="Hide Doctor Victor channel"><Icon name="close" size={16} /></button>
      </header>

      <div className="hint-strip">
        <div className="hint-meter" aria-label={`${hintLevel} of 3 hints used`}>
          {[1, 2, 3].map((level) => <span key={level} className={level <= hintLevel ? 'is-used' : ''} aria-hidden="true" />)}
        </div>
        <button type="button" className="secondary-button hint-button" onClick={onHint} aria-disabled={hintBusy}>
          <Icon name="hint" size={15} />{hintsLeft > 0 ? 'Request hint' : 'Hints used'}
        </button>
        {hintText && <p className="hint-text"><span className="sr-only">Current hint: </span>{hintText}</p>}
      </div>

      <div ref={logRef} className="chat-log" tabIndex={0} role="log" aria-live="polite" aria-label="Conversation">
        {lines.length === 0 ? <p className="chat-empty">No transmissions yet. Ask about what you have found.</p> : lines.map((line) => (
          <div className={`chat-line ${line.speaker === 'player' ? 'player' : 'character'}`} key={line.id}>
            <span className="chat-speaker">{line.speaker === 'player' ? 'You' : 'Doctor Victor'}</span>
            <p>{line.text}</p>
          </div>
        ))}
        {busy && <div className="chat-line character is-typing" aria-label="Doctor Victor is replying"><span className="typing" aria-hidden="true"><i /><i /><i /></span></div>}
      </div>

      <form className="chat-form" onSubmit={submit}>
        <label htmlFor="chat-input" className="sr-only">Message Doctor Victor</label>
        <input id="chat-input" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Message Doctor Victor…" maxLength={500} readOnly={busy} autoComplete="off" />
        <button type="submit" className="primary-button send-button" aria-disabled={busy || !message.trim()} aria-label="Send message"><Icon name="send" size={16} /></button>
      </form>
    </section>
  )
}
