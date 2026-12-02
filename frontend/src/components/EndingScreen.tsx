import { useEffect, useRef } from 'react'
import type { CharacterLine, EndingView } from '../types/game'

interface Props {
  ending: EndingView | undefined
  lines: CharacterLine[]
  busy: boolean
  error: string | null
  onRestart: () => void
}

export default function EndingScreen({ ending, lines, busy, error, onRestart }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  return (
    <main className="ending-screen">
      <section className="ending-card" aria-labelledby="ending-title">
        <span className="eyebrow">AI Containment · Ending</span>
        <h1 id="ending-title" ref={headingRef} tabIndex={-1}>{ending?.title || 'Game complete'}</h1>
        {ending?.narrative && <p className="ending-narrative">{ending.narrative}</p>}
        {lines.map((line) => (
          <p className="chat-line character" key={line.id}>
            <strong>Doctor Victor</strong>
            <span>{line.text}</span>
          </p>
        ))}
        {error && <p className="error-text" role="alert">{error}</p>}
        <div>
          <button type="button" className="primary-button" onClick={onRestart} aria-disabled={busy}>{busy ? 'Working…' : 'Restart game'}</button>
        </div>
      </section>
    </main>
  )
}
