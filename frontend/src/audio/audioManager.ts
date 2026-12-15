/**
 * One place that owns every music element.
 *
 * - A single track plays at a time; changing track crossfades so two tracks
 *   never stack at full level and there is no click at the seam.
 * - Calling play() with the current track does nothing, so React re-renders
 *   never restart the music.
 * - Browsers block audio until the player interacts. A blocked start is kept
 *   and retried on the first pointer or key press.
 * - Volume, music mute and sound-effect mute live in sessionStorage for the
 *   current browser session. Music and effects can be switched independently.
 * - Paths come from the asset manifest. A missing entry, or a file that fails
 *   to load, leaves the game silent; it never blocks play.
 */
export type TrackId = 'room1' | 'room2' | 'room3' | 'fuseCue' | 'finalDecision'

/** Track → asset-manifest ID (IDs proposed in prompts/music/README.md). */
export const TRACK_ASSETS: Record<TrackId, string> = {
  room1: 'audio.room_01.ambient',
  room2: 'audio.room_02.ambient',
  room3: 'audio.room_03.ambient',
  fuseCue: 'audio.room_02.fuse',
  finalDecision: 'audio.room_03.decision',
}

/** Sound effect name → asset-manifest ID. Files live in assets/sound_effects/. */
export const SFX_ASSETS = {
  cabinet_creak: 'sfx.cabinet_creak',
  containment_field: 'sfx.containment_field',
  core_display_scan: 'sfx.core_display_scan',
  data_chirp: 'sfx.data_chirp',
  door_heavy_close: 'sfx.door_heavy_close',
  door_heavy_open: 'sfx.door_heavy_open',
  door_lock_disengage: 'sfx.door_lock_disengage',
  door_locked_rattle: 'sfx.door_locked_rattle',
  door_slide_close: 'sfx.door_slide_close',
  door_slide_open: 'sfx.door_slide_open',
  electrical_hum: 'sfx.electrical_hum',
  ending_confirm: 'sfx.ending_confirm',
  ending_freedom_open: 'sfx.ending_freedom_open',
  ending_gates_close: 'sfx.ending_gates_close',
  ending_power_down: 'sfx.ending_power_down',
  hint_chime: 'sfx.hint_chime',
  item_acquired: 'sfx.item_acquired',
  item_card_pickup: 'sfx.item_card_pickup',
  item_metal_pickup: 'sfx.item_metal_pickup',
  journal_close: 'sfx.journal_close',
  journal_open: 'sfx.journal_open',
  keypad_beep: 'sfx.keypad_beep',
  keypad_submit: 'sfx.keypad_submit',
  locker_creak: 'sfx.locker_creak',
  metal_click: 'sfx.metal_click',
  metal_latch: 'sfx.metal_latch',
  page_turn: 'sfx.page_turn',
  paper_pickup: 'sfx.paper_pickup',
  paper_rustle: 'sfx.paper_rustle',
  power_down: 'sfx.power_down',
  power_restore: 'sfx.power_restore',
  puzzle_fail: 'sfx.puzzle_fail',
  puzzle_success: 'sfx.puzzle_success',
  radio_channel_close: 'sfx.radio_channel_close',
  radio_channel_open: 'sfx.radio_channel_open',
  radio_incoming: 'sfx.radio_incoming',
  radio_transmit_out: 'sfx.radio_transmit_out',
  relay_clunk: 'sfx.relay_clunk',
  relay_reject: 'sfx.relay_reject',
  relay_switch_click: 'sfx.relay_switch_click',
  relay_switch_click_b: 'sfx.relay_switch_click_b',
  relay_undo: 'sfx.relay_undo',
  terminal_confirm: 'sfx.terminal_confirm',
  terminal_denied: 'sfx.terminal_denied',
  terminal_keypress: 'sfx.terminal_keypress',
  terminal_open: 'sfx.terminal_open',
  terminal_scan_active: 'sfx.terminal_scan_active',
  terminal_scan_idle: 'sfx.terminal_scan_idle',
  ui_access_denied: 'sfx.ui_access_denied',
  ui_back: 'sfx.ui_back',
  ui_click: 'sfx.ui_click',
  ui_click_soft: 'sfx.ui_click_soft',
  ui_close: 'sfx.ui_close',
  ui_confirm: 'sfx.ui_confirm',
  ui_confirm_strong: 'sfx.ui_confirm_strong',
  ui_error: 'sfx.ui_error',
  ui_error_connection: 'sfx.ui_error_connection',
  ui_hover_tick: 'sfx.ui_hover_tick',
  ui_notification: 'sfx.ui_notification',
  ui_open: 'sfx.ui_open',
  ui_reset_reboot: 'sfx.ui_reset_reboot',
  ui_room_transition: 'sfx.ui_room_transition',
  ui_select: 'sfx.ui_select',
  ui_toggle: 'sfx.ui_toggle',
  ui_warning: 'sfx.ui_warning',
} as const

export type SfxId = keyof typeof SFX_ASSETS

export interface AudioSettings {
  volume: number
  muted: boolean
  sfxMuted: boolean
}

export interface AudioSnapshot extends AudioSettings {
  /** True while the browser is waiting for a first interaction before it allows sound. */
  blocked: boolean
  track: TrackId | null
}

const STORAGE_KEY = 'ai-containment.audio'
const FADE_MS = 1200
const STEP_MS = 40
const SFX_VOLUME = 0.7
const DEFAULT_SETTINGS: AudioSettings = { volume: 0.55, muted: false, sfxMuted: false }

function readSettings(): AudioSettings {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SETTINGS
    const parsed = JSON.parse(raw) as Partial<AudioSettings>
    return {
      volume: typeof parsed.volume === 'number' ? Math.min(1, Math.max(0, parsed.volume)) : DEFAULT_SETTINGS.volume,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted,
      sfxMuted: typeof parsed.sfxMuted === 'boolean' ? parsed.sfxMuted : DEFAULT_SETTINGS.sfxMuted,
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

function writeSettings(settings: AudioSettings) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Storage can be unavailable (private mode, sandboxed frames); settings then last for this page only.
  }
}

interface Channel {
  id: TrackId
  element: HTMLAudioElement
  /** 0–1 position of the crossfade envelope, multiplied by the master level. */
  gain: number
  target: number
  failed: boolean
}

class AudioManager {
  private settings = readSettings()
  private channels = new Map<TrackId, Channel>()
  private wanted: TrackId | null = null
  private blocked = false
  private timer: number | null = null
  private listeners = new Set<() => void>()
  private snapshot: AudioSnapshot = this.buildSnapshot()
  private unlockBound = false
  private sources: Partial<Record<TrackId, string>> = {}
  private sfxSources: Partial<Record<SfxId, string>> = {}

  /** Read track and effect paths from the asset manifest. Call once the manifest loads. */
  setSources(assets: Record<string, { kind: string; path: string | null }> | null | undefined) {
    const next: Partial<Record<TrackId, string>> = {}
    for (const [track, assetId] of Object.entries(TRACK_ASSETS) as Array<[TrackId, string]>) {
      const entry = assets?.[assetId]
      if (entry?.kind === 'audio' && entry.path) next[track] = entry.path
    }
    this.sources = next
    const nextSfx: Partial<Record<SfxId, string>> = {}
    for (const [sfx, assetId] of Object.entries(SFX_ASSETS) as Array<[SfxId, string]>) {
      const entry = assets?.[assetId]
      if (entry?.kind === 'audio' && entry.path) nextSfx[sfx] = entry.path
    }
    this.sfxSources = nextSfx
    // Warm the short effects so the first click has no load latency.
    for (const url of Object.values(nextSfx)) {
      const element = new Audio(url)
      element.preload = 'auto'
      element.load()
    }
    // A track requested before the manifest arrived can start now.
    const wanted = this.wanted
    if (wanted && !this.channels.has(wanted)) {
      this.wanted = null
      this.play(wanted)
    }
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  getSnapshot = () => this.snapshot

  /** Crossfade to a track; null fades everything out. Same track: no-op. */
  play(id: TrackId | null) {
    if (typeof window === 'undefined' || id === this.wanted) return
    this.wanted = id
    for (const channel of this.channels.values()) channel.target = 0
    const channel = id ? this.channel(id) : null
    if (channel) {
      channel.target = 1
      if (!channel.failed) this.start(channel)
    }
    this.runFade()
    this.emit()
  }

  setVolume(volume: number) {
    this.settings = { ...this.settings, volume: Math.min(1, Math.max(0, volume)) }
    this.applySettings()
  }

  setMuted(muted: boolean) {
    this.settings = { ...this.settings, muted }
    this.applySettings()
    // Unmuting is itself a user gesture: retry a start the browser refused.
    if (!muted && this.wanted) {
      const channel = this.channels.get(this.wanted)
      if (channel && channel.element.paused) this.start(channel)
    }
  }

  setSfxMuted(sfxMuted: boolean) {
    this.settings = { ...this.settings, sfxMuted }
    this.applySettings()
  }

  /** Play a one-shot interface or gameplay effect. Missing assets stay silent. */
  sfx(id: SfxId) {
    if (typeof window === 'undefined' || this.settings.sfxMuted) return
    const url = this.sfxSources[id]
    if (!url) return
    const element = new Audio(url)
    element.volume = SFX_VOLUME
    const attempt = element.play()
    if (!attempt) return
    attempt.catch((error: unknown) => {
      // A blocked first play is expected until the browser sees a gesture.
      if (error instanceof DOMException && error.name === 'NotAllowedError') return
      console.warn(`[audio] sound effect ${id} could not be played`)
    })
  }

  /** Stop and release every element (used on hot reload and unmount). */
  dispose() {
    if (this.timer !== null) window.clearInterval(this.timer)
    this.timer = null
    for (const channel of this.channels.values()) {
      channel.element.pause()
      channel.element.removeAttribute('src')
      channel.element.load()
    }
    this.channels.clear()
    this.wanted = null
    this.emit()
  }

  private channel(id: TrackId): Channel | null {
    const existing = this.channels.get(id)
    if (existing) return existing
    const url = this.sources[id]
    if (!url) return null
    const element = new Audio()
    element.preload = 'auto'
    element.loop = true
    element.volume = 0
    const channel: Channel = { id, element, gain: 0, target: 0, failed: false }
    element.addEventListener('error', () => {
      if (channel.failed) return
      channel.failed = true
      console.warn(`[audio] ${TRACK_ASSETS[id]} could not be loaded; continuing without it.`)
    })
    element.src = url
    this.channels.set(id, channel)
    return channel
  }

  private start(channel: Channel) {
    if (!channel.element.paused) return
    const attempt = channel.element.play()
    if (!attempt) return
    attempt.then(() => {
      if (this.blocked) {
        this.blocked = false
        this.emit()
      }
    }).catch((error: unknown) => {
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        this.blocked = true
        this.waitForGesture()
        this.emit()
      }
    })
  }

  private waitForGesture() {
    if (this.unlockBound) return
    this.unlockBound = true
    const unlock = () => {
      window.removeEventListener('pointerdown', unlock, true)
      window.removeEventListener('keydown', unlock, true)
      this.unlockBound = false
      const channel = this.wanted ? this.channels.get(this.wanted) : undefined
      if (channel && !channel.failed) this.start(channel)
    }
    window.addEventListener('pointerdown', unlock, true)
    window.addEventListener('keydown', unlock, true)
  }

  private level() {
    return this.settings.muted ? 0 : this.settings.volume
  }

  // Equal-power curve keeps the crossfade from dipping in the middle.
  private curve(gain: number) {
    return Math.sin((gain * Math.PI) / 2) * this.level()
  }

  private applySettings() {
    writeSettings(this.settings)
    for (const channel of this.channels.values()) channel.element.volume = this.curve(channel.gain)
    this.emit()
  }

  private runFade() {
    if (this.timer !== null) return
    const step = STEP_MS / FADE_MS
    this.timer = window.setInterval(() => {
      let moving = false
      for (const channel of this.channels.values()) {
        if (channel.gain !== channel.target) {
          const delta = channel.target > channel.gain ? step : -step
          channel.gain = Math.min(1, Math.max(0, channel.gain + delta))
          if ((delta > 0 && channel.gain > channel.target) || (delta < 0 && channel.gain < channel.target)) channel.gain = channel.target
          moving = true
        }
        channel.element.volume = this.curve(channel.gain)
        if (channel.gain === 0 && channel.target === 0 && !channel.element.paused) {
          channel.element.pause()
          channel.element.currentTime = 0
        }
      }
      if (!moving && this.timer !== null) {
        window.clearInterval(this.timer)
        this.timer = null
      }
    }, STEP_MS)
  }

  private buildSnapshot(): AudioSnapshot {
    return { ...this.settings, blocked: this.blocked, track: this.wanted }
  }

  private emit() {
    this.snapshot = this.buildSnapshot()
    for (const listener of this.listeners) listener()
  }
}

export const audioManager = new AudioManager()

if (import.meta.hot) {
  import.meta.hot.dispose(() => audioManager.dispose())
}

// Development-only handle so browser QA can confirm which track is playing.
if (import.meta.env.DEV && typeof window !== 'undefined') {
  ;(window as unknown as { __aiContainmentAudio?: AudioManager }).__aiContainmentAudio = audioManager
}
