import { useEffect, useRef, useState, type Ref } from 'react'
import { audioManager } from '../audio/audioManager'
import { useAudioSettings } from '../audio/useAudio'
import Icon from '../ui/Icon'
import RoomMap from './RoomMap'
import type { RoomId, Scene } from '../types/game'

interface Props {
  ref?: Ref<HTMLHeadingElement>
  scene: Scene
  busy: boolean
  commsOpen: boolean
  unread: number
  onMove: (roomId: RoomId) => void
  onToggleComms: () => void
  onOpenSettings: () => void
}

/** Top bar: identity, current room, facility map and session controls. */
export default function GameHud({ ref, scene, busy, commsOpen, unread, onMove, onToggleComms, onOpenSettings }: Props) {
  const audio = useAudioSettings()
  const [audioMenuOpen, setAudioMenuOpen] = useState(false)
  const audioControlRef = useRef<HTMLDivElement>(null)
  const audioButtonRef = useRef<HTMLButtonElement>(null)
  const silent = (audio.muted || audio.volume === 0) && audio.sfxMuted

  useEffect(() => {
    if (!audioMenuOpen) return
    const onPointer = (event: PointerEvent) => {
      if (audioControlRef.current && !audioControlRef.current.contains(event.target as Node)) setAudioMenuOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAudioMenuOpen(false)
        audioButtonRef.current?.focus()
      }
    }
    window.addEventListener('pointerdown', onPointer)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [audioMenuOpen])

  function toggleMusic() {
    audioManager.sfx('ui_toggle')
    audioManager.setMuted(!audio.muted)
  }

  function toggleSfx() {
    const nextMuted = !audio.sfxMuted
    if (nextMuted) audioManager.sfx('ui_toggle')
    audioManager.setSfxMuted(nextMuted)
    if (!nextMuted) audioManager.sfx('ui_toggle')
  }

  return (
    <header className="hud">
      <div className="hud-identity">
        <span className="brand-mark" aria-hidden="true">AI</span>
        <div className="hud-title">
          <span className="eyebrow">AI Containment</span>
          <h1 ref={ref} tabIndex={-1}>{scene.name}</h1>
        </div>
      </div>
      <RoomMap rooms={scene.map} busy={busy} onMove={onMove} />
      <div className="hud-controls">
        <div className="audio-control" ref={audioControlRef}>
          <button
            ref={audioButtonRef}
            type="button"
            className={`hud-button ${audio.blocked && !silent ? 'is-attention' : ''}`}
            onClick={() => {
              audioManager.sfx('ui_click')
              setAudioMenuOpen(!audioMenuOpen)
            }}
            aria-haspopup="true"
            aria-expanded={audioMenuOpen}
            aria-controls="audio-options-menu"
            aria-label="Audio options"
            title={audio.blocked && !silent ? 'Audio starts after your first click' : 'Audio options'}
          >
            <Icon name={silent ? 'muted' : 'volume'} />
          </button>
          {audioMenuOpen && (
            <div className="audio-menu" id="audio-options-menu" role="group" aria-label="Audio options">
              <button
                type="button"
                className={`audio-menu-row ${audio.muted ? '' : 'is-on'}`}
                role="switch"
                aria-checked={!audio.muted}
                onClick={toggleMusic}
              >
                <span>Music</span>
                <span className="audio-toggle-state">{audio.muted ? 'Off' : 'On'}</span>
              </button>
              <button
                type="button"
                className={`audio-menu-row ${audio.sfxMuted ? '' : 'is-on'}`}
                role="switch"
                aria-checked={!audio.sfxMuted}
                onClick={toggleSfx}
              >
                <span>Sound effects</span>
                <span className="audio-toggle-state">{audio.sfxMuted ? 'Off' : 'On'}</span>
              </button>
            </div>
          )}
        </div>
        <button type="button" className="hud-button" onClick={onOpenSettings} aria-label="Settings" title="Settings">
          <Icon name="settings" />
        </button>
        <button
          type="button"
          className={`hud-button hud-comms ${commsOpen ? 'is-active' : ''}`}
          onClick={onToggleComms}
          aria-expanded={commsOpen}
          aria-controls="comms-panel"
          aria-label={commsOpen ? 'Hide Doctor Victor channel' : `Open Doctor Victor channel${unread ? `, ${unread} new` : ''}`}
          title={commsOpen ? 'Hide comms' : 'Open comms'}
        >
          <Icon name="comms" />
          <span className="hud-button-label">Comms</span>
          {!commsOpen && unread > 0 && <span className="badge" aria-hidden="true">{unread}</span>}
        </button>
      </div>
    </header>
  )
}
