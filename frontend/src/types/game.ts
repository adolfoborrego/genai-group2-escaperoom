export type RoomId = 'room_01' | 'room_02' | 'room_03'
export type PuzzleId = 'r1' | 'r2' | 'r3'
export type HotspotAction = 'inspect' | 'collect' | 'use' | 'move'

export interface InventoryView {
  id: string
  label: string
  description: string
  asset_id: string | null
}

export interface JournalView {
  id: string
  title: string
  text: string
}

export interface PublicState {
  game_id: string
  status: 'playing' | 'completed'
  current_room: RoomId
  visited_rooms: RoomId[]
  inventory: InventoryView[]
  journal_entries: JournalView[]
  puzzles: Record<PuzzleId, boolean>
  hint_level: number
  objective: string
  ending_id: string | null
}

export interface HotspotView {
  id: string
  label: string
  alt_text: string
  actions: HotspotAction[]
  enabled: boolean
  asset_id: string | null
  target_room_id?: RoomId
}

export interface Scene {
  room_id: RoomId
  background_asset_id: string
  hotspots: HotspotView[]
  available_ending_choices: Array<{
    id: 'cooperate' | 'shutdown' | 'force_exit'
    label: string
    requires_confirmation: boolean
    enabled: boolean
  }>
}

export interface GameView {
  state: PublicState
  scene: Scene
}

export interface InteractionView {
  kind: 'puzzle'
  puzzle_id: PuzzleId
  input_kind: 'four_digit_pin' | 'relay_sequence' | 'keyword_triplet'
  prompt: string
}

export interface InteractResponse {
  state: PublicState
  feedback: string
  interaction?: InteractionView
  journal_entry?: JournalView
}

export interface PuzzleResponse {
  state: PublicState
  correct: boolean
  feedback: string
}

export interface HintResponse {
  state: PublicState
  hint_level: number
  hint_text: string
}

export interface ChatResponse {
  reply: string
  ai_mode: 'mock' | 'live' | 'fallback'
}

export interface AssetEntry {
  kind: 'image' | 'audio'
  path: string | null
  placeholder_label: string
  alt_text: string
}

export interface AssetManifest {
  manifest_version: string
  assets: Record<string, AssetEntry>
}
