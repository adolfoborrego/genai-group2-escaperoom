import { useEffect, useRef } from 'react'
import Icon from '../ui/Icon'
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
    <main className="ending-screen" data-ending={ending?.id}>
      <div className="ending-backdrop" aria-hidden="true" />
      <section className="ending-card" aria-labelledby="ending-title">
        <span className="eyebrow">AI Containment · Outcome</span>
        <h1 id="ending-title" ref={headingRef} tabIndex={-1}>{ending?.title || 'Game complete'}</h1>
        <div className="ending-body">
          {ending?.narrative && <p className="ending-narrative">{ending.narrative}</p>}
          {lines.map((line) => (
            <div className="chat-line character" key={line.id}>
              <span className="chat-speaker">Doctor Victor</span>
              <p>{line.text}</p>
            </div>
          ))}
        </div>
        {error && <p className="error-text" role="alert">{error}</p>}
        <div>
          <button type="button" className="primary-button" onClick={onRestart} aria-disabled={busy}><Icon name="restart" size={16} />{busy ? 'Working…' : 'Restart game'}</button>
        </div>
      </section>
    </main>
  )
}
