import { useEffect, useRef, useState, type FormEvent } from 'react'

export interface ChatLine {
  id: number
  speaker: 'player' | 'doctor_victor'
  text: string
}

interface Props {
  lines: ChatLine[]
  busy: boolean
  mode: 'mock' | 'live' | 'fallback' | null
  onSend: (message: string) => Promise<boolean>
}

export default function DoctorVictorChat({ lines, busy, mode, onSend }: Props) {
  const [message, setMessage] = useState('')
  const logRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  }, [lines, busy])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = message.trim()
    if (busy || !trimmed) return
    if (await onSend(trimmed)) setMessage('')
  }

  return (
    <section className="card chat-card" aria-labelledby="chat-title">
      <div className="card-heading">
        <h2 id="chat-title">Doctor Victor</h2>
        <span className="mode-tag">{mode === 'live' ? 'LLM response' : mode === 'fallback' ? 'Service fallback' : mode === 'mock' ? 'Mock response' : 'Ready to chat'}</span>
      </div>
      <p className="muted chat-note">Doctor Victor can discuss what you have discovered so far. Chat cannot change game progress; hints follow the server-approved sequence.</p>
      <div ref={logRef} className="chat-log" tabIndex={0} role="log" aria-live="polite" aria-label="Conversation">
        {lines.length === 0 ? <p className="muted">No messages yet.</p> : lines.map((line) => (
          <p className={`chat-line ${line.speaker === 'player' ? 'player' : 'character'}`} key={line.id}>
            <strong>{line.speaker === 'player' ? 'You' : 'Doctor Victor'}</strong>
            <span>{line.text}</span>
          </p>
        ))}
        {busy && <p className="muted">Waiting for response…</p>}
      </div>
      <form className="chat-form" onSubmit={submit}>
        <label htmlFor="chat-input" className="sr-only">Message Doctor Victor</label>
        <input id="chat-input" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Ask a question…" maxLength={500} readOnly={busy} />
        <button type="submit" className="primary-button" aria-disabled={busy || !message.trim()}>Send</button>
      </form>
    </section>
  )
}
