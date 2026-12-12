export type RoomId = 'room_01' | 'room_02' | 'room_03'
export type PuzzleId = 'r1' | 'r2' | 'r3'
export type HotspotAction = 'inspect' | 'collect' | 'use' | 'move'
export type InteractAction = Exclude<HotspotAction, 'move'>
export type EndingChoiceId = 'cooperate' | 'shutdown' | 'force_exit'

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

export interface EndingView {
  id: string
  title: string
  narrative: string
}

export interface CharacterLine {
  id: string
  text: string
}

export interface PublicEvent {
  type: string
  subject_id: string | null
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
  hint_text?: string
  objective: string
  ending_id: string | null
  ending?: EndingView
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

export interface SceneStatus {
  text: string
  complete: boolean
}

export interface MapRoomView {
  room_id: RoomId
  name: string
  enabled: boolean
  current: boolean
}

export interface EndingChoiceView {
  id: EndingChoiceId
  label: string
  requires_confirmation: boolean
  enabled: boolean
  confirmation_text?: string
  unavailable_text?: string
}

export interface Scene {
  room_id: RoomId
  name: string
  status: SceneStatus
  map: MapRoomView[]
  background_asset_id: string
  hotspots: HotspotView[]
  available_ending_choices: EndingChoiceView[]
}

export interface GameView {
  state: PublicState
  scene: Scene
}

export interface GameViewResponse extends GameView {
  character_lines?: CharacterLine[]
}

export interface StartResponse extends GameViewResponse {
  game_id: string
}

export interface MoveResponse extends GameViewResponse {
  events?: PublicEvent[]
}

export interface EndingResponse extends GameViewResponse {
  ending: EndingView
}

export interface PuzzleInteraction {
  kind: 'puzzle'
  puzzle_id: PuzzleId
  input_kind: 'four_digit_pin' | 'relay_sequence' | 'keyword_triplet'
  title: string
  prompt: string
  input_label: string
  placeholder: string
  submit_label: string
  options?: string[]
  warning?: string
}

export interface EndingChoiceInteraction {
  kind: 'ending_choice'
  title: string
  prompt: string
}

export type InteractionView = PuzzleInteraction | EndingChoiceInteraction

export interface InteractResponse extends GameViewResponse {
  feedback: string
  interaction?: InteractionView
  journal_entries?: JournalView[]
  events?: PublicEvent[]
}

export interface PuzzleResponse extends GameViewResponse {
  correct: boolean
  feedback: string
  events?: PublicEvent[]
}

export interface HintResponse {
  state: PublicState
  hint_level: number
  hint_text: string
}

export interface ChatResponse {
  reply: string
  ai_mode: 'mock' | 'live' | 'fallback' | 'filtered'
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
