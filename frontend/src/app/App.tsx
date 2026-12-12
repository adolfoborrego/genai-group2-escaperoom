import { useEffect, useRef, useState } from 'react'
import { audioManager, type TrackId } from '../audio/audioManager'
import { useMusic } from '../audio/useAudio'
import ContextBar from '../components/ContextBar'
import DoctorVictorChat, { type ChatLine } from '../components/DoctorVictorChat'
import EndingChoiceModal from '../components/EndingChoiceModal'
import EndingScreen from '../components/EndingScreen'
import GameHud from '../components/GameHud'
import InventoryPanel from '../components/InventoryPanel'
import JournalModal from '../components/JournalModal'
import PuzzleModal from '../components/PuzzleModal'
import RoomScene from '../components/RoomScene'
import SettingsModal from '../components/SettingsModal'
import TitleScreen from '../components/TitleScreen'
import { useNotifications } from '../notifications/NotificationProvider'
import { CinematicBanner, Toaster } from '../notifications/Toaster'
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
  PuzzleInteraction,
  RoomId,
} from '../types/game'

const ROOM_ORDER: RoomId[] = ['room_01', 'room_02', 'room_03']
const ROOM_TRACK: Record<RoomId, TrackId> = { room_01: 'room1', room_02: 'room2', room_03: 'room3' }
const PUZZLE_REJECTED: Record<PuzzleInteraction['input_kind'], string> = {
  four_digit_pin: 'Invalid code',
  relay_sequence: 'Sequence rejected',
  keyword_triplet: 'Protocol rejected',
}
const COMMS_QUERY = '(min-width: 1101px)'

function truncate(text: string, length = 150) {
  return text.length > length ? `${text.slice(0, length - 1).trimEnd()}…` : text
}

export default function App() {
  const { notify, cinematic, clear: clearToasts } = useNotifications()
  const [entered, setEntered] = useState(false)
  const [view, setView] = useState<GameView | null>(null)
  const [manifest, setManifest] = useState<AssetManifest | null>(null)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [interaction, setInteraction] = useState<InteractionView | null>(null)
  const [modalNotice, setModalNotice] = useState<string | null>(null)
  const [chatLines, setChatLines] = useState<ChatLine[]>([])
  const [chatBusy, setChatBusy] = useState(false)
  const [chatMode, setChatMode] = useState<'mock' | 'live' | 'fallback' | 'filtered' | null>(null)
  const [endingLines, setEndingLines] = useState<CharacterLine[]>([])
  const [session, setSession] = useState(0)
  const [commsOpen, setCommsOpen] = useState(() => window.matchMedia(COMMS_QUERY).matches)
  const [unread, setUnread] = useState(0)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [journalOpen, setJournalOpen] = useState(false)
  const actionInFlight = useRef(false)
  const nextLineId = useRef(0)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const shownRoom = useRef<RoomId | null>(null)
  const commsOpenRef = useRef(commsOpen)
  commsOpenRef.current = commsOpen

  async function startGame() {
    setLoading(true)
    setError(null)
    try {
      const [started, assets] = await Promise.all([gameApi.start(), loadAssetManifest()])
      clearLocalState()
      setManifest(assets)
      audioManager.setSources(assets?.assets)
      shownRoom.current = null
      applyView(started)
    } catch (caught) {
      setError(messageFrom(caught))
    } finally {
      setLoading(false)
    }
  }

  function enterFacility() {
    setEntered(true)
    void startGame()
  }

  const gameId = view?.state.game_id
  const roomId = view?.scene.room_id
  const selected = view?.scene.hotspots.find((hotspot) => hotspot.id === selectedId) || null

  // Room entry: clear room-local UI, move focus to the room name, show the title card.
  useEffect(() => {
    if (!roomId || !view) return
    const changed = shownRoom.current !== roomId
    const first = shownRoom.current === null
    shownRoom.current = roomId
    if (!changed) return
    if (!first) {
      clearRoomState()
      headingRef.current?.focus()
    }
    const index = ROOM_ORDER.indexOf(roomId) + 1
    cinematic({
      kicker: `Sector ${String(index).padStart(2, '0')} / ${String(ROOM_ORDER.length).padStart(2, '0')}`,
      title: view.scene.name,
      body: view.state.objective,
    })
  }, [roomId])

  // Keep the comms panel in step with the layout when the window crosses the breakpoint.
  useEffect(() => {
    const query = window.matchMedia(COMMS_QUERY)
    const update = () => setCommsOpen(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (commsOpen) setUnread(0)
  }, [commsOpen])

  // Music follows game state. Repeated values are ignored, so renders never restart a track.
  const music: TrackId | null = (() => {
    if (!view || view.state.status === 'completed') return null
    const state = view.state
    if (interaction?.kind === 'ending_choice' || (state.current_room === 'room_03' && state.puzzles.r3)) return 'finalDecision'
    if (state.current_room === 'room_02' && state.inventory.some((item) => item.id === 'isolation_fuse')) return 'fuseCue'
    return ROOM_TRACK[state.current_room]
  })()
  useMusic(music)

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
    setUnread(0)
    setJournalOpen(false)
    clearToasts()
    setSession((current) => current + 1)
  }

  function addChatLines(lines: Array<Omit<ChatLine, 'id'>>) {
    const added = lines.map((line) => ({ ...line, id: nextLineId.current++ }))
    setChatLines((current) => [...current, ...added])
  }

  // Server line IDs restart after a reset, so chat lines use local IDs only.
  function applyView(next: GameViewResponse) {
    setView({ state: next.state, scene: next.scene })
    const lines = next.character_lines ?? []
    addChatLines(lines.map((line) => ({ speaker: 'doctor_victor', text: line.text })))
    if (lines.length && !commsOpenRef.current) {
      setUnread((count) => count + lines.length)
      notify({ tone: 'victor', title: 'Incoming transmission', message: truncate(lines[lines.length - 1].text), key: 'victor-transmission' })
    }
  }

  function iconFor(assetId: string | null | undefined) {
    return assetId ? manifest?.assets[assetId]?.path ?? null : null
  }

  /** Turn an API failure into the matching notification. */
  function notifyFailure(caught: unknown) {
    const message = messageFrom(caught)
    const code = caught instanceof GameApiError ? caught.code : 'UNKNOWN'
    if (code === 'NETWORK_ERROR' || code === 'SERVICE_UNAVAILABLE' || code === 'BAD_RESPONSE') {
      notify({ tone: 'error', title: 'Connection lost', message, key: 'connection', sticky: true })
    } else if (code === 'PRECONDITION_FAILED' || code === 'ROOM_LOCKED') {
      notify({ tone: 'warning', title: 'Access denied', message })
    } else if (code === 'INVALID_ANSWER_FORMAT') {
      notify({ tone: 'warning', title: 'Invalid input', message })
    } else if (code === 'GAME_NOT_FOUND') {
      notify({ tone: 'error', title: 'Session expired', message, sticky: true })
    } else {
      notify({ tone: 'error', title: 'Action failed', message })
    }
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

  async function runAction(task: (game: string) => Promise<void>, showError: (message: string) => void = setError, toastErrors = true) {
    if (!gameId || actionInFlight.current) return
    actionInFlight.current = true
    setBusy(true)
    setError(null)
    try {
      await task(gameId)
    } catch (caught) {
      showError(messageFrom(caught))
      if (toastErrors) notifyFailure(caught)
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
    const before = new Set(view?.state.inventory.map((item) => item.id) ?? [])
    void runAction(async (game) => {
      const result = await gameApi.interact(game, hotspot.id, action)
      const journalTitles = (result.journal_entries ?? []).map((entry) => entry.title)
      setFeedback(journalTitles.length ? `${result.feedback}\nJournal updated: ${journalTitles.join(', ')}` : result.feedback)
      applyView(result)
      const gained = result.state.inventory.filter((item) => !before.has(item.id))
      if (gained.length) {
        const names = gained.map((item) => item.label)
        notify({
          tone: 'success',
          title: gained.length === 1 ? 'Item acquired' : `${gained.length} items acquired`,
          message: `${names.join(' and ')} added to inventory.`,
          iconSrc: iconFor(gained[0].asset_id),
        })
      }
      if (journalTitles.length) notify({ tone: 'info', title: 'Journal updated', message: journalTitles.join(', '), key: `journal-${journalTitles.join('|')}` })
      if (!gained.length && !journalTitles.length && !result.interaction) {
        notify({ tone: 'info', title: hotspot.label, message: truncate(result.feedback, 120), iconSrc: iconFor(hotspot.asset_id) })
      }
      if (result.interaction) {
        setModalNotice(null)
        setInteraction(result.interaction)
      }
    })
  }

  function moveTo(target: RoomId) {
    void runAction(async (game) => {
      const result = await gameApi.move(game, target)
      // Messages about the previous room are obsolete once the player leaves it.
      clearToasts()
      applyView(result)
      setFeedback(`${result.scene.name}. ${result.scene.status.text}`)
    })
  }

  async function submitPuzzle(answer: string): Promise<boolean> {
    if (interaction?.kind !== 'puzzle') return false
    const puzzleId = interaction.puzzle_id
    const rejectedTitle = PUZZLE_REJECTED[interaction.input_kind] ?? 'Answer rejected'
    let incorrect = false
    await runAction(async (game) => {
      const result = await gameApi.puzzle(game, puzzleId, answer)
      incorrect = !result.correct
      setFeedback(result.feedback)
      setModalNotice(result.feedback)
      applyView(result)
      if (result.correct) {
        closeModal()
        notify({ tone: 'success', title: 'Access granted', message: result.feedback })
      } else {
        notify({ tone: 'error', title: rejectedTitle, message: result.feedback, key: `puzzle-${puzzleId}-rejected` })
      }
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
      clearToasts()
    }, setModalNotice)
  }

  function requestHint() {
    if (!view) return
    const room = view.state.current_room
    void runAction(async (game) => {
      const result = await gameApi.hint(game, room)
      setFeedback(`Hint ${result.hint_level} of 3 is available.`)
      setView((current) => current && { ...current, state: result.state })
      notify({ tone: 'info', title: `Hint ${result.hint_level} of 3`, message: result.hint_text, key: `hint-${room}-${result.hint_level}` })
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
      notifyFailure(caught)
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
        shownRoom.current = null
        applyView(result)
        setFeedback('The game was reset.')
        notify({ tone: 'info', title: 'Session reset', message: 'All progress was cleared.' })
      } catch (caught) {
        // Sessions live in server memory, so a server restart drops this one.
        if (!(caught instanceof GameApiError) || caught.code !== 'GAME_NOT_FOUND') throw caught
        await startGame()
      }
    })
  }

  if (!entered || loading || !view) {
    return (
      <>
        <TitleScreen
          status={!entered ? 'idle' : loading ? 'loading' : 'error'}
          error={error}
          onStart={entered ? () => void startGame() : enterFacility}
        />
        <Toaster />
      </>
    )
  }

  if (view.state.status === 'completed') return (
    <EndingScreen ending={view.state.ending} lines={endingLines} busy={busy || chatBusy} error={error} onRestart={resetGame} />
  )

  const { state, scene } = view

  return (
    <div className={`game-shell ${commsOpen ? 'comms-open' : 'comms-closed'}`} data-room={scene.room_id}>
      <GameHud
        ref={headingRef}
        scene={scene}
        busy={busy}
        commsOpen={commsOpen}
        unread={unread}
        onMove={moveTo}
        onToggleComms={() => setCommsOpen((open) => !open)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="stage" aria-label="Play area">
        <div className="scene-stage">
          <RoomScene scene={scene} manifest={manifest} selectedId={selectedId} busy={busy} onSelect={selectHotspot} />
          <CinematicBanner />
          <Toaster />
        </div>
        <ContextBar
          objective={state.objective}
          status={scene.status}
          selected={selected}
          busy={busy}
          error={error}
          feedback={feedback}
          sceneName={scene.name}
          iconSrc={iconFor(selected?.asset_id)}
          onAction={performAction}
        />
      </main>

      <InventoryPanel
        inventory={state.inventory}
        journalCount={state.journal_entries.length}
        manifest={manifest}
        onOpenJournal={() => setJournalOpen(true)}
      />

      <aside className="comms" id="comms-panel" aria-label="Doctor Victor communications" hidden={!commsOpen}>
        <DoctorVictorChat
          key={session}
          lines={chatLines}
          busy={chatBusy}
          mode={chatMode}
          hintLevel={state.hint_level}
          hintText={state.hint_text}
          hintBusy={busy}
          onHint={requestHint}
          onSend={sendChat}
          onClose={() => setCommsOpen(false)}
        />
      </aside>

      {settingsOpen && <SettingsModal busy={busy || chatBusy} onClose={() => setSettingsOpen(false)} onReset={() => { setSettingsOpen(false); resetGame() }} />}
      {journalOpen && <JournalModal entries={state.journal_entries} onClose={() => setJournalOpen(false)} />}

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
