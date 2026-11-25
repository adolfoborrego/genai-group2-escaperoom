import { useEffect, useState } from 'react'
import DoctorVictorChat, { type ChatLine } from '../components/DoctorVictorChat'
import InventoryPanel from '../components/InventoryPanel'
import PuzzleModal from '../components/PuzzleModal'
import RoomScene from '../components/RoomScene'
import { gameApi, loadAssetManifest } from '../services/api'
import type { AssetManifest, GameView, HotspotAction, HotspotView, InteractionView } from '../types/game'

export default function App() {
  const [view, setView] = useState<GameView | null>(null)
  const [manifest, setManifest] = useState<AssetManifest | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [interaction, setInteraction] = useState<InteractionView | null>(null)
  const [puzzleNotice, setPuzzleNotice] = useState<string | null>(null)
  const [hintText, setHintText] = useState<string | null>(null)
  const [chatLines, setChatLines] = useState<ChatLine[]>([])
  const [chatBusy, setChatBusy] = useState(false)
  const [chatMode, setChatMode] = useState<'mock' | 'live' | 'fallback' | null>(null)

  async function startGame() {
    setLoading(true)
    setError(null)
    try {
      const [started, assets] = await Promise.all([gameApi.start(), loadAssetManifest()])
      setView({ state: started.state, scene: started.scene })
      setManifest(assets)
      setFeedback('Room 1 is ready. Explore the labeled objects.')
    } catch (caught) {
      setError(messageFrom(caught))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void startGame()
  }, [])

  const gameId = view?.state.game_id
  const selected = view?.scene.hotspots.find((hotspot) => hotspot.id === selectedId) || null
  const exitUnlocked = view?.scene.hotspots.some((hotspot) => hotspot.id === 'r1_door' && hotspot.enabled) || false

  async function refresh(game: string) {
    setView(await gameApi.state(game))
  }

  function selectHotspot(hotspot: HotspotView) {
    setSelectedId(hotspot.id)
    setError(null)
    if (!hotspot.enabled) {
      setFeedback(hotspot.id === 'r1_door' ? 'The security door is locked.' : 'This object is not available yet.')
      return
    }
    if (hotspot.actions.includes('move')) {
      setFeedback('The security door is unlocked. Room 1 is complete; the next room is outside this MVP.')
      return
    }
    if (hotspot.actions.length === 1) {
      void performAction(hotspot, hotspot.actions[0] as Exclude<HotspotAction, 'move'>)
    }
  }

  async function performAction(hotspot: HotspotView, action: Exclude<HotspotAction, 'move'>) {
    if (!gameId || busy || !hotspot.enabled) return
    setBusy(true)
    setError(null)
    try {
      const result = await gameApi.interact(gameId, hotspot.id, action)
      setFeedback(result.feedback)
      if (result.interaction) {
        setInteraction(result.interaction)
        setPuzzleNotice(null)
      }
      await refresh(gameId)
    } catch (caught) {
      setError(messageFrom(caught))
    } finally {
      setBusy(false)
    }
  }

  async function submitPuzzle(answer: string) {
    if (!gameId || !interaction || busy) return
    setBusy(true)
    setError(null)
    try {
      const result = await gameApi.puzzle(gameId, interaction.puzzle_id, answer)
      setFeedback(result.feedback)
      setPuzzleNotice(result.feedback)
      await refresh(gameId)
      if (result.correct) setInteraction(null)
    } catch (caught) {
      setPuzzleNotice(messageFrom(caught))
    } finally {
      setBusy(false)
    }
  }

  async function requestHint() {
    if (!gameId || !view || busy) return
    setBusy(true)
    setError(null)
    try {
      const result = await gameApi.hint(gameId, view.state.current_room)
      setHintText(result.hint_text)
      setFeedback(`Hint ${result.hint_level} of 3 is available.`)
      await refresh(gameId)
    } catch (caught) {
      setError(messageFrom(caught))
    } finally {
      setBusy(false)
    }
  }

  async function sendChat(message: string): Promise<boolean> {
    if (!gameId || chatBusy) return false
    setChatBusy(true)
    setError(null)
    try {
      const result = await gameApi.chat(gameId, message)
      setChatMode(result.ai_mode)
      const lineId = Date.now()
      setChatLines((lines) => [
        ...lines,
        { id: lineId, speaker: 'player', text: message },
        { id: lineId + 1, speaker: 'doctor_victor', text: result.reply },
      ])
      return true
    } catch (caught) {
      setError(messageFrom(caught))
      return false
    } finally {
      setChatBusy(false)
    }
  }

  async function resetGame() {
    if (!gameId || busy) return
    setBusy(true)
    setError(null)
    try {
      setView(await gameApi.reset(gameId))
      setSelectedId(null)
      setInteraction(null)
      setPuzzleNotice(null)
      setHintText(null)
      setChatLines([])
      setChatMode(null)
      setFeedback('Game reset. Room 1 is ready.')
    } catch (caught) {
      setError(messageFrom(caught))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <main className="startup"><p role="status">Starting Room 1…</p></main>
  if (!view) return (
    <main className="startup">
      <h1>AI Containment</h1>
      <p role="alert">{error || 'Could not start the game.'}</p>
      <button type="button" className="primary-button" onClick={() => void startGame()}>Try again</button>
    </main>
  )

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <span className="eyebrow">AI Containment · Room 1 MVP</span>
          <h1>The Awakening Chamber</h1>
        </div>
        <button type="button" className="secondary-button" onClick={() => void resetGame()} disabled={busy || chatBusy}>Reset game</button>
      </header>

      <main className="game-grid">
        <div className="main-column">
          <section className="objective-card" aria-label="Current objective">
            <span className="eyebrow">Current objective</span>
            <p>{view.state.objective}</p>
            <span className={`door-status ${exitUnlocked ? 'open' : ''}`}>{exitUnlocked ? 'Security door unlocked · Room 1 complete' : 'Security door locked'}</span>
          </section>

          <RoomScene scene={view.scene} manifest={manifest} selectedId={selectedId} busy={busy} onSelect={selectHotspot} />

          <section className="card action-card" aria-labelledby="action-title">
            <div className="card-heading"><h2 id="action-title">Selected object</h2></div>
            {!selected ? <p className="muted">Select a hotspot in the scene.</p> : (
              <>
                <div className="selected-detail">
                  <strong>{selected.label}</strong>
                  <span>{selected.alt_text}</span>
                </div>
                {selected.enabled && !selected.actions.includes('move') && (
                  <div className="action-buttons">
                    {selected.actions.map((action) => (
                      <button
                        type="button"
                        key={action}
                        className="secondary-button"
                        onClick={() => void performAction(selected, action as Exclude<HotspotAction, 'move'>)}
                        disabled={busy}
                      >
                        {action === 'collect' ? 'Collect contents' : action === 'use' ? 'Use' : 'Inspect'}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>

          <div className="feedback" role="status" aria-live="polite">
            {busy ? 'Working…' : error ? <span className="error-text">{error}</span> : feedback || 'Explore Room 1.'}
          </div>
        </div>

        <aside className="side-column" aria-label="Game panels">
          <div className="card hint-card">
            <div className="card-heading"><h2>Hint</h2><span className="count">{view.state.hint_level}/3</span></div>
            <p className="muted">Hints follow the server-approved sequence.</p>
            {hintText && <p className="hint-text">{hintText}</p>}
            <button type="button" className="secondary-button" onClick={() => void requestHint()} disabled={busy || chatBusy}>Ask for a hint</button>
          </div>
          <InventoryPanel inventory={view.state.inventory} journal={view.state.journal_entries} />
          <DoctorVictorChat lines={chatLines} busy={chatBusy} mode={chatMode} onSend={sendChat} />
        </aside>
      </main>

      {interaction && (
        <PuzzleModal
          interaction={interaction}
          busy={busy}
          notice={puzzleNotice}
          onClose={() => { setInteraction(null); setPuzzleNotice(null) }}
          onSubmit={(answer) => void submitPuzzle(answer)}
        />
      )}
    </div>
  )
}

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}
