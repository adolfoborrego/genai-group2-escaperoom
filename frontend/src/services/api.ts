import type { ChatResponse, GameView, HintResponse, HotspotAction, InteractResponse, PuzzleId, PuzzleResponse, RoomId } from '../types/game'

const base = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

export class GameApiError extends Error {
  constructor(message: string, public readonly code: string, public readonly status: number) {
    super(message)
  }
}

async function request<T>(path: string, method: 'GET' | 'POST', body?: object): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${base}${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new GameApiError('Cannot reach the game server. Check that the backend is running.', 'NETWORK_ERROR', 0)
  }
  let data: unknown
  try {
    data = await response.json()
  } catch {
    throw new GameApiError('The game server returned an unreadable response.', 'BAD_RESPONSE', response.status)
  }
  if (!response.ok) {
    const error = (data as { error?: { code?: string; message?: string } }).error
    throw new GameApiError(error?.message || `Request failed (${response.status}).`, error?.code || 'API_ERROR', response.status)
  }
  return data as T
}

const gamePath = (gameId: string) => `/api/game/${encodeURIComponent(gameId)}`

export const gameApi = {
  start: () => request<GameView & { game_id: string }>('/api/game/start', 'POST', {}),
  state: (gameId: string) => request<GameView>(`${gamePath(gameId)}/state`, 'GET'),
  interact: (gameId: string, objectId: string, action: Exclude<HotspotAction, 'move'>) =>
    request<InteractResponse>(`${gamePath(gameId)}/interact`, 'POST', { object_id: objectId, action }),
  puzzle: (gameId: string, puzzleId: PuzzleId, answer: string) =>
    request<PuzzleResponse>(`${gamePath(gameId)}/puzzle/submit`, 'POST', { puzzle_id: puzzleId, answer }),
  move: (gameId: string, roomId: RoomId) =>
    request<GameView>(`${gamePath(gameId)}/move`, 'POST', { room_id: roomId }),
  chat: (gameId: string, message: string) =>
    request<ChatResponse>(`${gamePath(gameId)}/chat`, 'POST', { message }),
  hint: (gameId: string, roomId: RoomId) =>
    request<HintResponse>(`${gamePath(gameId)}/hint`, 'POST', { room_id: roomId }),
  reset: (gameId: string) => request<GameView>(`${gamePath(gameId)}/reset`, 'POST', {}),
}

export async function loadAssetManifest() {
  try {
    const response = await fetch('/asset-manifest.json')
    if (!response.ok) return null
    return (await response.json()) as import('../types/game').AssetManifest
  } catch {
    return null
  }
}
