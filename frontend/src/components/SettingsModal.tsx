import { audioManager } from '../audio/audioManager'
import { useAudioSettings } from '../audio/useAudio'
import Icon from '../ui/Icon'
import { useDialog } from './useDialog'

interface Props {
  busy: boolean
  onClose: () => void
  onReset: () => void
}

export default function SettingsModal({ busy, onClose, onReset }: Props) {
  const audio = useAudioSettings()
  const close = () => {
    audioManager.sfx('ui_click')
    onClose()
  }
  const dialogRef = useDialog(close, busy)
  const percent = Math.round(audio.volume * 100)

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

  return <div className="modal-backdrop" role="presentation">
    <section ref={dialogRef} className="modal settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <div className="modal-heading">
        <div><span className="eyebrow">System</span><h2 id="settings-title">Settings</h2></div>
        <button type="button" className="icon-button" onClick={close} aria-label="Close settings"><Icon name="close" /></button>
      </div>

      <fieldset className="settings-group">
        <legend>Audio</legend>
        <div className="setting-row">
          <label htmlFor="music-volume">Music volume</label>
          <input id="music-volume" type="range" min={0} max={100} step={5} value={percent} data-initial-focus onChange={(event) => audioManager.setVolume(Number(event.target.value) / 100)} aria-valuetext={`${percent}%`} />
          <output htmlFor="music-volume">{percent}%</output>
        </div>
        <div className="setting-row">
          <span id="mute-label">Music</span>
          <button type="button" className={`toggle ${audio.muted ? '' : 'is-on'}`} role="switch" aria-checked={!audio.muted} aria-labelledby="mute-label" onClick={toggleMusic}>
            <span className="toggle-knob" aria-hidden="true" />{audio.muted ? 'Off' : 'On'}
          </button>
        </div>
        <div className="setting-row">
          <span id="sfx-label">Sound effects</span>
          <button type="button" className={`toggle ${audio.sfxMuted ? '' : 'is-on'}`} role="switch" aria-checked={!audio.sfxMuted} aria-labelledby="sfx-label" onClick={toggleSfx}>
            <span className="toggle-knob" aria-hidden="true" />{audio.sfxMuted ? 'Off' : 'On'}
          </button>
        </div>
        <p className="settings-note">Music and sound effects can be switched independently. Settings last for this browser session.</p>
      </fieldset>

      <fieldset className="settings-group">
        <legend>Session</legend>
        <p className="settings-note">Resetting returns you to the first room and clears all progress.</p>
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={close}>Continue game</button>
          <button type="button" className="danger-button" onClick={onReset} aria-disabled={busy}><Icon name="restart" size={15} />Reset game</button>
        </div>
      </fieldset>
    </section>
  </div>
}
