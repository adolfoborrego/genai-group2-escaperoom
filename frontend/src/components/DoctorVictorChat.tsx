import { useState, type FormEvent } from 'react'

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

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = message.trim()
    if (!trimmed) return
    if (await onSend(trimmed)) setMessage('')
  }

  return (
    <section className="card chat-card" aria-labelledby="chat-title">
      <div className="card-heading">
        <h2 id="chat-title">Doctor Victor</h2>
        <span className="mode-tag">{mode === 'live' ? 'LLM response' : mode === 'fallback' ? 'Service fallback' : mode === 'mock' ? 'Mock response' : 'Ready to chat'}</span>
      </div>
      <p className="muted chat-note">Doctor Victor can discuss authorized room context. Chat cannot change game progress; hints follow the server-approved sequence.</p>
      <div className="chat-log" role="log" aria-live="polite" aria-label="Conversation">
        {lines.length === 0 ? <p className="muted">Ask a question to see a contextual placeholder response.</p> : lines.map((line) => (
          <p className={`chat-line ${line.speaker === 'player' ? 'player' : 'character'}`} key={line.id}>
            <strong>{line.speaker === 'player' ? 'You' : 'Doctor Victor'}</strong>
            <span>{line.text}</span>
          </p>
        ))}
        {busy && <p className="muted">Waiting for response…</p>}
      </div>
      <form className="chat-form" onSubmit={submit}>
        <label htmlFor="chat-input" className="sr-only">Message Doctor Victor</label>
        <input id="chat-input" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Ask a question…" maxLength={500} disabled={busy} />
        <button type="submit" className="primary-button" disabled={busy || !message.trim()}>Send</button>
      </form>
    </section>
  )
}
