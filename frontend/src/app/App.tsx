import { useEffect, useRef, useState } from 'react'
import { audioManager, type SfxId, type TrackId } from '../audio/audioManager'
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
const INSPECT_SOUNDS: Record<string, SfxId> = {
  r1_camera: 'data_chirp',
  r1_drawer: 'metal_latch',
  r1_shift_board: 'paper_rustle',
  r2_manual: 'paper_pickup',
  r2_cabinet: 'metal_latch',
  r3_core_screen: 'core_display_scan',
  r3_manufacturer_plate: 'metal_click',
  r3_shutdown_port: 'metal_click',
}
const COLLECT_SOUNDS: Record<string, SfxId> = {
  r1_drawer: 'locker_creak',
  r2_cabinet: 'cabinet_creak',
}
const USE_SOUNDS: Record<string, SfxId> = {
  r1_terminal: 'terminal_open',
  r2_relay_panel: 'relay_switch_click',
  r3_emergency_terminal: 'terminal_open',
  r3_exit: 'door_lock_disengage',
}
const ENDING_SOUNDS: Record<EndingChoiceId, SfxId> = {
  cooperate: 'ending_freedom_open',
  shutdown: 'ending_power_down',
  force_exit: 'ending_gates_close',
}

function pickupSoundFor(itemId: string): SfxId {
  if (itemId === 'security_card') return 'item_card_pickup'
  if (itemId === 'isolation_fuse') return 'item_metal_pickup'
  return 'item_acquired'
}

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
      audioManager.sfx('ui_confirm_strong')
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
    if (lines.length) audioManager.sfx('radio_incoming')
    if (lines.length && !commsOpenRef.current) {
      setUnread((count) => count + lines.length)
      notify({ tone: 'victor', title: 'Incoming transmission', message: truncate(lines[lines.length - 1].text), key: 'victor-transmission', sfx: null })
    }
  }

  function iconFor(assetId: string | null | undefined) {
    return assetId ? manifest?.assets[assetId]?.path ?? null : null
  }

  /** Turn an API failure into the matching notification. */
  function notifyFailure(caught: unknown, soundOverride?: SfxId | null) {
    const message = messageFrom(caught)
    const code = caught instanceof GameApiError ? caught.code : 'UNKNOWN'
    const sound = soundOverride === undefined
      ? code === 'NETWORK_ERROR' || code === 'SERVICE_UNAVAILABLE' || code === 'BAD_RESPONSE' || code === 'GAME_NOT_FOUND'
        ? 'ui_error_connection'
        : code === 'PRECONDITION_FAILED' || code === 'ROOM_LOCKED'
          ? 'ui_access_denied'
          : code === 'INVALID_ANSWER_FORMAT' || code === 'FUSE_REQUIRED'
            ? 'ui_warning'
            : 'ui_error'
      : soundOverride
    if (code === 'NETWORK_ERROR' || code === 'SERVICE_UNAVAILABLE' || code === 'BAD_RESPONSE') {
      notify({ tone: 'error', title: 'Connection lost', message, key: 'connection', sticky: true, sfx: sound })
    } else if (code === 'PRECONDITION_FAILED' || code === 'ROOM_LOCKED') {
      notify({ tone: 'warning', title: 'Access denied', message, sfx: sound })
    } else if (code === 'INVALID_ANSWER_FORMAT' || code === 'FUSE_REQUIRED') {
      notify({ tone: 'warning', title: code === 'FUSE_REQUIRED' ? 'Missing component' : 'Invalid input', message, sfx: sound })
    } else if (code === 'GAME_NOT_FOUND') {
      notify({ tone: 'error', title: 'Session expired', message, sticky: true, sfx: sound })
    } else {
      notify({ tone: 'error', title: 'Action failed', message, sfx: sound })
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

  async function runAction(task: (game: string) => Promise<void>, showError: (message: string) => void = setError, toastErrors = true, errorSfx?: SfxId | null) {
    if (!gameId || actionInFlight.current) return
    actionInFlight.current = true
    setBusy(true)
    setError(null)
    try {
      await task(gameId)
    } catch (caught) {
      showError(messageFrom(caught))
      if (toastErrors) notifyFailure(caught, errorSfx)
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
    else audioManager.sfx('ui_hover_tick')
  }

  // Locked objects are sent too: the server answers with the reason.
  function performAction(hotspot: HotspotView, action: HotspotAction) {
    if (action === 'move') {
      if (hotspot.target_room_id) moveTo(hotspot.target_room_id, 'door', hotspot.enabled)
      else setFeedback(view?.scene.status.text ?? null)
      return
    }
    const lockedSfx: SfxId = hotspot.id.includes('door') || hotspot.id === 'r3_exit' ? 'door_locked_rattle' : 'ui_access_denied'
    if (hotspot.enabled) {
      if (action === 'inspect') {
        if (hotspot.id === 'r2_diagnostic') audioManager.sfx(view?.state.puzzles.r2 ? 'terminal_scan_active' : 'terminal_scan_idle')
        else audioManager.sfx(INSPECT_SOUNDS[hotspot.id] ?? 'ui_hover_tick')
      } else if (action === 'collect') {
        audioManager.sfx(COLLECT_SOUNDS[hotspot.id] ?? 'item_acquired')
      } else {
        audioManager.sfx(USE_SOUNDS[hotspot.id] ?? 'ui_click')
      }
    } else {
      audioManager.sfx(lockedSfx)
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
        window.setTimeout(() => audioManager.sfx(pickupSoundFor(gained[0].id)), 220)
        notify({
          tone: 'success',
          title: gained.length === 1 ? 'Item acquired' : `${gained.length} items acquired`,
          message: `${names.join(' and ')} added to inventory.`,
          iconSrc: iconFor(gained[0].asset_id),
          sfx: null,
        })
      }
      if (journalTitles.length) {
        if (hotspot.id === 'r3_shutdown_port') window.setTimeout(() => audioManager.sfx('paper_rustle'), 220)
        notify({ tone: 'info', title: 'Journal updated', message: journalTitles.join(', '), key: `journal-${journalTitles.join('|')}` })
      }
      if (!gained.length && !journalTitles.length && !result.interaction) {
        notify({ tone: 'info', title: hotspot.label, message: truncate(result.feedback, 120), iconSrc: iconFor(hotspot.asset_id) })
      }
      if (result.interaction) {
        setModalNotice(null)
        setInteraction(result.interaction)
        if (result.interaction.kind === 'ending_choice') window.setTimeout(() => audioManager.sfx('ui_warning'), 280)
      }
    }, setError, true, hotspot.enabled ? undefined : null)
  }

  function moveTo(target: RoomId, source: 'door' | 'map' = 'map', enabled?: boolean) {
    const targetRoom = view?.scene.map.find((room) => room.room_id === target)
    const open = enabled ?? targetRoom?.enabled ?? true
    const blockedSound: SfxId = source === 'map' ? 'ui_access_denied' : 'door_locked_rattle'
    if (!open) audioManager.sfx(blockedSound)
    void runAction(async (game) => {
      const result = await gameApi.move(game, target)
      // Messages about the previous room are obsolete once the player leaves it.
      clearToasts()
      applyView(result)
      setFeedback(`${result.scene.name}. ${result.scene.status.text}`)
      audioManager.sfx(source === 'map' ? 'ui_room_transition' : 'door_heavy_open')
    }, setError, true, open ? blockedSound : null)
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
        if (puzzleId === 'r1') {
          audioManager.sfx('terminal_confirm')
          window.setTimeout(() => audioManager.sfx('door_lock_disengage'), 300)
        } else if (puzzleId === 'r2') {
          audioManager.sfx('power_restore')
        } else {
          audioManager.sfx('puzzle_success')
          window.setTimeout(() => audioManager.sfx('door_lock_disengage'), 300)
        }
        notify({ tone: 'success', title: 'Access granted', message: result.feedback, sfx: null })
      } else {
        audioManager.sfx(puzzleId === 'r2' ? 'relay_reject' : 'terminal_denied')
        notify({ tone: 'error', title: rejectedTitle, message: result.feedback, key: `puzzle-${puzzleId}-rejected`, sfx: null })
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
      audioManager.sfx(ENDING_SOUNDS[choice])
    }, setModalNotice)
  }

  function requestHint() {
    if (!view) return
    const room = view.state.current_room
    void runAction(async (game) => {
      const result = await gameApi.hint(game, room)
      setFeedback(`Hint ${result.hint_level} of 3 is available.`)
      setView((current) => current && { ...current, state: result.state })
      audioManager.sfx('hint_chime')
      notify({ tone: 'info', title: `Hint ${result.hint_level} of 3`, message: result.hint_text, key: `hint-${room}-${result.hint_level}`, sfx: null })
    })
  }

  async function sendChat(message: string): Promise<boolean> {
    if (!gameId || chatBusy) return false
    setChatBusy(true)
    setError(null)
    audioManager.sfx('radio_transmit_out')
    try {
      const result = await gameApi.chat(gameId, message)
      setChatMode(result.ai_mode)
      addChatLines([
        { speaker: 'player', text: message },
        { speaker: 'doctor_victor', text: result.reply },
      ])
      audioManager.sfx('radio_incoming')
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
    audioManager.sfx('ui_reset_reboot')
    void runAction(async (game) => {
      try {
        const result = await gameApi.reset(game)
        clearLocalState()
        shownRoom.current = null
        applyView(result)
        setFeedback('The game was reset.')
        notify({ tone: 'info', title: 'Session reset', message: 'All progress was cleared.', sfx: null })
      } catch (caught) {
        // Sessions live in server memory, so a server restart drops this one.
        if (!(caught instanceof GameApiError) || caught.code !== 'GAME_NOT_FOUND') throw caught
        await startGame()
      }
    })
  }

  function toggleComms() {
    const nextOpen = !commsOpen
    setCommsOpen(nextOpen)
    audioManager.sfx(nextOpen ? 'radio_channel_open' : 'radio_channel_close')
  }

  function closeComms() {
    setCommsOpen(false)
    audioManager.sfx('radio_channel_close')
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
        onMove={(room) => moveTo(room, 'map')}
        onToggleComms={toggleComms}
        onOpenSettings={() => { audioManager.sfx('ui_click'); setSettingsOpen(true) }}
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
        onOpenJournal={() => { audioManager.sfx('journal_open'); setJournalOpen(true) }}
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
          onClose={closeComms}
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
