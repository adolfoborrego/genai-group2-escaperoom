import { useEffect, useRef, useState } from 'react'
import DoctorVictorChat, { type ChatLine } from '../components/DoctorVictorChat'
import EndingChoiceModal from '../components/EndingChoiceModal'
import EndingScreen from '../components/EndingScreen'
import InventoryPanel from '../components/InventoryPanel'
import PuzzleModal from '../components/PuzzleModal'
import RoomMap from '../components/RoomMap'
import RoomScene from '../components/RoomScene'
import SettingsModal from '../components/SettingsModal'
import { GameApiError, gameApi, loadAssetManifest } from '../services/api'
import type {
  AssetManifest,
  CharacterLine,
  EndingChoiceId,
  GameView,
  GameViewResponse,
  HotspotAction,
  HotspotView,
  InteractionView,
  RoomId,
} from '../types/game'

const ACTION_LABELS: Record<HotspotAction, string> = {
  inspect: 'Inspect',
  collect: 'Collect',
  use: 'Use',
  move: 'Go through',
}

export default function App() {
  const [view, setView] = useState<GameView | null>(null)
  const [manifest, setManifest] = useState<AssetManifest | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [interaction, setInteraction] = useState<InteractionView | null>(null)
  const [modalNotice, setModalNotice] = useState<string | null>(null)
  const [chatLines, setChatLines] = useState<ChatLine[]>([])
  const [chatBusy, setChatBusy] = useState(false)
  const [chatMode, setChatMode] = useState<'mock' | 'live' | 'fallback' | null>(null)
  const [endingLines, setEndingLines] = useState<CharacterLine[]>([])
  const [session, setSession] = useState(0)
  const [commsOpen, setCommsOpen] = useState(true)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const actionInFlight = useRef(false)
  const nextLineId = useRef(0)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const shownRoom = useRef<RoomId | null>(null)

  async function startGame() {
    setLoading(true)
    setError(null)
    try {
      const [started, assets] = await Promise.all([gameApi.start(), loadAssetManifest()])
      clearLocalState()
      setManifest(assets)
      applyView(started)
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
  const roomId = view?.scene.room_id
  const selected = view?.scene.hotspots.find((hotspot) => hotspot.id === selectedId) || null

  useEffect(() => {
    if (!roomId) return
    const changed = shownRoom.current !== null && shownRoom.current !== roomId
    shownRoom.current = roomId
    if (!changed) return
    clearRoomState()
    headingRef.current?.focus()
  }, [roomId])

  function closeModal() {
    setInteraction(null)
    setModalNotice(null)
  }

  function clearRoomState() {
    setSelectedId(null)
    closeModal()
  }

  function clearLocalState() {
    clearRoomState()
    setError(null)
    setFeedback(null)
    setChatLines([])
    setChatMode(null)
    setEndingLines([])
    setSession((current) => current + 1)
  }

  function addChatLines(lines: Array<Omit<ChatLine, 'id'>>) {
    const added = lines.map((line) => ({ ...line, id: nextLineId.current++ }))
    setChatLines((current) => [...current, ...added])
  }

  // Server line IDs restart after a reset, so chat lines use local IDs only.
  function applyView(next: GameViewResponse) {
    setView({ state: next.state, scene: next.scene })
    addChatLines((next.character_lines ?? []).map((line) => ({ speaker: 'doctor_victor', text: line.text })))
  }

  // A lost response may already have ended this game.
  async function syncIfCompleted(caught: unknown, game: string) {
    if (!(caught instanceof GameApiError) || caught.code !== 'GAME_COMPLETED') return
    try {
      applyView(await gameApi.state(game))
      closeModal()
    } catch {
      // The original error stays on screen; the next action retries.
    }
  }

  async function runAction(task: (game: string) => Promise<void>, showError: (message: string) => void = setError) {
    if (!gameId || actionInFlight.current) return
    actionInFlight.current = true
    setBusy(true)
    setError(null)
    try {
      await task(gameId)
    } catch (caught) {
      showError(messageFrom(caught))
      await syncIfCompleted(caught, gameId)
    } finally {
      actionInFlight.current = false
      setBusy(false)
    }
  }

  function selectHotspot(hotspot: HotspotView) {
    if (actionInFlight.current) return
    setSelectedId(hotspot.id)
    setError(null)
    setFeedback(hotspot.alt_text)
    if (hotspot.actions.length === 1) performAction(hotspot, hotspot.actions[0])
  }

  // Locked objects are sent too: the server answers with the reason.
  function performAction(hotspot: HotspotView, action: HotspotAction) {
    if (action === 'move') {
      if (hotspot.target_room_id) moveTo(hotspot.target_room_id)
      else setFeedback(view?.scene.status.text ?? null)
      return
    }
    void runAction(async (game) => {
      const result = await gameApi.interact(game, hotspot.id, action)
      const journalTitles = (result.journal_entries ?? []).map((entry) => entry.title)
      setFeedback(journalTitles.length ? `${result.feedback}\nJournal updated: ${journalTitles.join(', ')}` : result.feedback)
      applyView(result)
      if (result.interaction) {
        setModalNotice(null)
        setInteraction(result.interaction)
      }
    })
  }

  function moveTo(target: RoomId) {
    void runAction(async (game) => {
      const result = await gameApi.move(game, target)
      applyView(result)
      setFeedback(`${result.scene.name}. ${result.scene.status.text}`)
    })
  }

  async function submitPuzzle(answer: string): Promise<boolean> {
    if (interaction?.kind !== 'puzzle') return false
    const puzzleId = interaction.puzzle_id
    let incorrect = false
    await runAction(async (game) => {
      const result = await gameApi.puzzle(game, puzzleId, answer)
      incorrect = !result.correct
      setFeedback(result.feedback)
      setModalNotice(result.feedback)
      applyView(result)
      if (result.correct) closeModal()
    }, setModalNotice)
    return incorrect
  }

  async function chooseEnding(choice: EndingChoiceId) {
    setModalNotice(null)
    await runAction(async (game) => {
      const result = await gameApi.ending(game, choice)
      setEndingLines(result.character_lines ?? [])
      applyView({ ...result, state: { ...result.state, ending: result.ending } })
      closeModal()
    }, setModalNotice)
  }

  function requestHint() {
    if (!view) return
    const room = view.state.current_room
    void runAction(async (game) => {
      const result = await gameApi.hint(game, room)
      setFeedback(`Hint ${result.hint_level} of 3 is available.`)
      setView((current) => current && { ...current, state: result.state })
    })
  }

  async function sendChat(message: string): Promise<boolean> {
    if (!gameId || chatBusy) return false
    setChatBusy(true)
    setError(null)
    try {
      const result = await gameApi.chat(gameId, message)
      setChatMode(result.ai_mode)
      addChatLines([
        { speaker: 'player', text: message },
        { speaker: 'doctor_victor', text: result.reply },
      ])
      return true
    } catch (caught) {
      setError(messageFrom(caught))
      await syncIfCompleted(caught, gameId)
      return false
    } finally {
      setChatBusy(false)
    }
  }

  function resetGame() {
    if (chatBusy) return
    void runAction(async (game) => {
      try {
        const result = await gameApi.reset(game)
        clearLocalState()
        applyView(result)
        setFeedback('The game was reset.')
      } catch (caught) {
        // Sessions live in server memory, so a server restart drops this one.
        if (!(caught instanceof GameApiError) || caught.code !== 'GAME_NOT_FOUND') throw caught
        await startGame()
      }
    })
  }

  if (loading) return <main className="startup"><div className="startup-content"><span className="eyebrow">AI Containment / Facility access</span><h1>AI Containment</h1><p role="status">Establishing session…</p></div></main>
  if (!view) return (
    <main className="startup">
      <div className="startup-content"><span className="eyebrow">AI Containment / Connection unavailable</span><h1>Session interrupted</h1><p role="alert">{error || 'Could not start the game.'}</p><button type="button" className="primary-button" onClick={() => void startGame()}>Try again</button></div>
    </main>
  )
  if (view.state.status === 'completed') return (
    <EndingScreen ending={view.state.ending} lines={endingLines} busy={busy || chatBusy} error={error} onRestart={resetGame} />
  )

  const { state, scene } = view

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand-lockup"><span className="brand-mark" aria-hidden="true">AI</span><div><span className="eyebrow">AI Containment / Facility access</span><h1 ref={headingRef} tabIndex={-1}>{scene.name}</h1></div></div>
        <div className="header-controls"><span className="header-status"><span className="status-light" /> Session active</span><button type="button" className="secondary-button compact-button" onClick={() => setSettingsOpen(true)}>Settings</button><button type="button" className="secondary-button compact-button comms-toggle" onClick={() => setCommsOpen((open) => !open)} aria-expanded={commsOpen} aria-controls="comms-panel">{commsOpen ? 'Hide comms' : 'Open comms'}</button></div>
      </header>

      <main className={`game-grid ${commsOpen ? '' : 'comms-collapsed'}`}>
        <div className="main-column">
          <RoomMap rooms={scene.map} busy={busy} onMove={moveTo} />
          <section className="objective-card" aria-label="Current objective"><div><span className="eyebrow">Current objective</span><p>{state.objective}</p></div><span className={`door-status ${scene.status.complete ? 'open' : ''}`}>{scene.status.text}</span></section>
          <RoomScene scene={scene} manifest={manifest} selectedId={selectedId} busy={busy} onSelect={selectHotspot} />

          <div className="response-row">
            <div className="feedback" role="status" aria-live="polite">
              {busy ? 'Working…' : error ? <span className="error-text">{error}</span> : feedback || `Explore the labeled objects in ${scene.name}.`}
            </div>

            <section className="action-card" aria-labelledby="action-title">
              <div className="card-heading"><h2 id="action-title">Selected object</h2></div>
              {!selected ? <p className="muted">Select a hotspot in the scene.</p> : (
                <>
                  <div className="selected-detail">
                    <strong>{selected.label}</strong>
                    <span>{selected.alt_text}</span>
                  </div>
                  <div className="action-buttons">
                    {selected.actions.map((action) => (
                      <button
                        type="button"
                        key={action}
                        className="secondary-button"
                        onClick={() => performAction(selected, action)}
                        aria-disabled={busy}
                      >
                        {ACTION_LABELS[action]}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </section>
          </div>
        </div>

        <aside className="side-column" id="comms-panel" aria-label="Doctor Victor communications" hidden={!commsOpen}>
          <div className="hint-card">
            <div className="card-heading"><h2>Hint</h2><span className="count">{state.hint_level}/3</span></div>
            {state.hint_text && <p className="hint-text">{state.hint_text}</p>}
            <button type="button" className="secondary-button" onClick={requestHint} aria-disabled={busy}>Ask for a hint</button>
          </div>
          <DoctorVictorChat key={session} lines={chatLines} busy={chatBusy} mode={chatMode} onSend={sendChat} />
        </aside>
        <InventoryPanel inventory={state.inventory} journal={state.journal_entries} />
      </main>

      {settingsOpen && <SettingsModal busy={busy || chatBusy} onClose={() => setSettingsOpen(false)} onReset={() => { setSettingsOpen(false); resetGame() }} />}

      {interaction?.kind === 'puzzle' && (
        <PuzzleModal
          key={interaction.puzzle_id}
          interaction={interaction}
          busy={busy}
          notice={modalNotice}
          onClose={closeModal}
          onSubmit={submitPuzzle}
        />
      )}
      {interaction?.kind === 'ending_choice' && (
        <EndingChoiceModal
          interaction={interaction}
          choices={scene.available_ending_choices}
          busy={busy}
          notice={modalNotice}
          onClose={closeModal}
          onChoose={chooseEnding}
        />
      )}
    </div>
  )
}

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}
