import type { Ref } from 'react'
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
  const silent = audio.muted || audio.volume === 0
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
        <button
          type="button"
          className={`hud-button ${audio.blocked && !silent ? 'is-attention' : ''}`}
          onClick={() => audioManager.setMuted(!audio.muted)}
          aria-pressed={audio.muted}
          aria-label={audio.muted ? 'Unmute music' : 'Mute music'}
          title={audio.blocked && !silent ? 'Music starts after your first click' : audio.muted ? 'Unmute music' : 'Mute music'}
        >
          <Icon name={silent ? 'muted' : 'volume'} />
        </button>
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
