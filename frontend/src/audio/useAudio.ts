import { useEffect, useSyncExternalStore } from 'react'
import { audioManager, type TrackId } from './audioManager'

export function useAudioSettings() {
  return useSyncExternalStore(audioManager.subscribe, audioManager.getSnapshot)
}

/** Declares which track fits the current screen; the manager ignores repeats. */
export function useMusic(track: TrackId | null) {
  useEffect(() => {
    audioManager.play(track)
  }, [track])
}
