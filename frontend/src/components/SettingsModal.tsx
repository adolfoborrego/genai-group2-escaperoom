import { useDialog } from './useDialog'

interface Props {
  busy: boolean
  onClose: () => void
  onReset: () => void
}

export default function SettingsModal({ busy, onClose, onReset }: Props) {
  const dialogRef = useDialog(onClose, busy)
  return <div className="modal-backdrop" role="presentation">
    <section ref={dialogRef} className="modal settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <div className="card-heading"><h2 id="settings-title">Session controls</h2><button type="button" className="icon-button" onClick={onClose} aria-label="Close settings">×</button></div>
      <p>Continue exploring or begin a new session.</p>
      <div className="modal-actions"><button type="button" className="secondary-button" data-initial-focus onClick={onClose}>Continue game</button><button type="button" className="danger-button" onClick={onReset} aria-disabled={busy}>Reset game</button></div>
    </section>
  </div>
}
