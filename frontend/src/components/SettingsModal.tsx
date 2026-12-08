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
  const dialogRef = useDialog(onClose, busy)
  const audio = useAudioSettings()
  const percent = Math.round(audio.volume * 100)
  return <div className="modal-backdrop" role="presentation">
    <section ref={dialogRef} className="modal settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <div className="modal-heading">
        <div><span className="eyebrow">System</span><h2 id="settings-title">Settings</h2></div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close settings"><Icon name="close" /></button>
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
          <button type="button" className={`toggle ${audio.muted ? '' : 'is-on'}`} role="switch" aria-checked={!audio.muted} aria-labelledby="mute-label" onClick={() => audioManager.setMuted(!audio.muted)}>
            <span className="toggle-knob" aria-hidden="true" />{audio.muted ? 'Off' : 'On'}
          </button>
        </div>
        <p className="settings-note">Sound effects are not available yet. Settings last for this browser session.</p>
      </fieldset>

      <fieldset className="settings-group">
        <legend>Session</legend>
        <p className="settings-note">Resetting returns you to the first room and clears all progress.</p>
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose}>Continue game</button>
          <button type="button" className="danger-button" onClick={onReset} aria-disabled={busy}><Icon name="restart" size={15} />Reset game</button>
        </div>
      </fieldset>
    </section>
  </div>
}
