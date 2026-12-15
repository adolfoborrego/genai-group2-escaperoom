import { useEffect, useRef } from 'react'
import { audioManager } from '../audio/audioManager'
import Icon, { type IconName } from '../ui/Icon'
import { TOAST_DURATION, useNotificationState, useNotifications, type Toast, type ToastTone } from './NotificationProvider'

const TONE_ICON: Record<ToastTone, IconName> = {
  info: 'info',
  success: 'check',
  warning: 'warning',
  error: 'error',
  victor: 'signal',
}

function ToastCard({ toast }: { toast: Toast }) {
  const { dismiss } = useNotifications()
  const remaining = useRef(TOAST_DURATION[toast.tone])
  const startedAt = useRef(0)
  const timer = useRef<number | null>(null)

  function pause() {
    if (timer.current === null) return
    window.clearTimeout(timer.current)
    timer.current = null
    remaining.current -= Date.now() - startedAt.current
  }

  function resume() {
    if (toast.sticky || toast.leaving || timer.current !== null) return
    startedAt.current = Date.now()
    timer.current = window.setTimeout(() => dismiss(toast.id), Math.max(800, remaining.current))
  }

  // A refreshed duplicate restarts the full duration.
  useEffect(() => {
    remaining.current = TOAST_DURATION[toast.tone]
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = null
    resume()
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
      timer.current = null
    }
  }, [toast.revision, toast.sticky])

  const urgent = toast.tone === 'error' || toast.tone === 'warning'
  return (
    <li
      className={`toast toast-${toast.tone} ${toast.leaving ? 'is-leaving' : ''}`}
      role={urgent ? 'alert' : 'status'}
      onMouseEnter={pause}
      onMouseLeave={resume}
      onFocus={pause}
      onBlur={resume}
    >
      <span className="toast-icon" aria-hidden="true">
        {toast.iconSrc ? <img src={toast.iconSrc} alt="" /> : <Icon name={TONE_ICON[toast.tone]} size={18} />}
      </span>
      <span className="toast-body">
        <strong className="toast-title">{toast.title}</strong>
        {toast.message && <span className="toast-message">{toast.message}</span>}
      </span>
      <button type="button" className="toast-close" onClick={() => { audioManager.sfx('ui_back'); dismiss(toast.id) }} aria-label={`Dismiss ${toast.title}`}>
        <Icon name="close" size={14} />
      </button>
      {!toast.sticky && <span key={toast.revision} className="toast-timer" style={{ animationDuration: `${TOAST_DURATION[toast.tone]}ms` }} aria-hidden="true" />}
    </li>
  )
}

/** Toast stack; anchored to the top-right of the play area by its parent. */
export function Toaster() {
  const { toasts, queued } = useNotificationState()
  return (
    <section className="toaster" aria-label="Notifications">
      <ol className="toast-list">
        {toasts.map((toast) => <ToastCard key={toast.id} toast={toast} />)}
      </ol>
      {queued > 0 && <p className="toast-queue">+{queued} more</p>}
    </section>
  )
}

/** Room-entry and other narrative banners. Non-interactive by design. */
export function CinematicBanner() {
  const { banner } = useNotificationState()
  return (
    <div className="cinematic-layer" aria-live="polite">
      {banner && (
        <div key={banner.id} className={`cinematic cinematic-${banner.tone ?? 'neutral'}`}>
          <span className="cinematic-kicker">{banner.kicker}</span>
          <strong className="cinematic-title">{banner.title}</strong>
          {banner.body && <span className="cinematic-body">{banner.body}</span>}
        </div>
      )}
    </div>
  )
}
