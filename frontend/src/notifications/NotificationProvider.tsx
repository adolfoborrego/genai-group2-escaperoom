import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { audioManager, type SfxId } from '../audio/audioManager'

/**
 * Central notification system.
 *
 * Toasts are short, non-blocking gameplay messages. At most MAX_VISIBLE show at
 * once; more wait in a queue. A toast with the same key as one already shown or
 * queued refreshes that toast instead of stacking a copy. Errors marked sticky
 * stay until dismissed so a player cannot miss them.
 *
 * The cinematic banner is for narrative beats such as entering a room. It never
 * takes pointer input, so it cannot block play.
 */
export type ToastTone = 'info' | 'success' | 'warning' | 'error' | 'victor'

export interface ToastInput {
  tone: ToastTone
  title: string
  message?: string
  /** Same key = same notification; defaults to tone + title + message. */
  key?: string
  /** Keep on screen until the player dismisses it. */
  sticky?: boolean
  /** Optional image from the asset folder, e.g. an inventory item icon. */
  iconSrc?: string | null
  /** Override the tone's sound effect; null keeps the toast silent. */
  sfx?: SfxId | null
}

export interface Toast extends ToastInput {
  id: number
  key: string
  leaving: boolean
  /** Bumped when a duplicate refreshes this toast, restarting its timer. */
  revision: number
}

export interface CinematicInput {
  kicker: string
  title: string
  body?: string
  tone?: 'neutral' | 'success' | 'danger'
}

interface Cinematic extends CinematicInput {
  id: number
}

interface NotificationApi {
  notify: (toast: ToastInput) => void
  dismiss: (id: number) => void
  clear: () => void
  cinematic: (banner: CinematicInput) => void
}

export const MAX_VISIBLE = 2
/** Waiting toasts beyond this are dropped, oldest non-error first. */
export const MAX_QUEUED = 3
export const TOAST_DURATION: Record<ToastTone, number> = {
  info: 4200,
  success: 4800,
  warning: 6000,
  error: 7500,
  victor: 7000,
}
const LEAVE_MS = 220
const CINEMATIC_MS = 3200
const SFX: Record<ToastTone, SfxId> = { info: 'ui_notification', success: 'item_acquired', warning: 'ui_warning', error: 'ui_error', victor: 'radio_incoming' }

const NotificationContext = createContext<NotificationApi | null>(null)
const StateContext = createContext<{ toasts: Toast[]; queued: number; banner: Cinematic | null } | null>(null)

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const [queue, setQueue] = useState<Toast[]>([])
  const [banner, setBanner] = useState<Cinematic | null>(null)
  const nextId = useRef(1)
  const bannerTimer = useRef<number | null>(null)
  /** Last revision played per toast id, so refreshed duplicates still sound. */
  const playedRevision = useRef(new Map<number, number>())

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.map((toast) => (toast.id === id ? { ...toast, leaving: true } : toast)))
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, LEAVE_MS)
  }, [])

  const notify = useCallback((input: ToastInput) => {
    const key = input.key ?? `${input.tone}|${input.title}|${input.message ?? ''}`
    let duplicate = false
    setToasts((current) => {
      const index = current.findIndex((toast) => toast.key === key && !toast.leaving)
      if (index === -1) return current
      duplicate = true
      const next = [...current]
      next[index] = { ...next[index], ...input, key, revision: next[index].revision + 1 }
      return next
    })
    setQueue((current) => {
      if (duplicate) return current
      if (current.some((toast) => toast.key === key)) return current
      const next = [...current, { ...input, key, id: nextId.current++, leaving: false, revision: 0 }]
      while (next.length > MAX_QUEUED) {
        const drop = next.findIndex((toast) => toast.tone !== 'error' && !toast.sticky)
        next.splice(drop === -1 ? 0 : drop, 1)
      }
      return next
    })
  }, [])

  // Promote queued toasts whenever a slot frees up.
  useEffect(() => {
    if (queue.length === 0) return
    const active = toasts.filter((toast) => !toast.leaving).length
    if (active >= MAX_VISIBLE) return
    const promote = queue.slice(0, MAX_VISIBLE - active)
    setQueue((current) => current.slice(promote.length))
    setToasts((current) => [...current, ...promote])
  }, [queue, toasts])

  // Play a toast's sound each time it becomes visible or is refreshed in place.
  useEffect(() => {
    for (const toast of toasts) {
      if (toast.leaving || playedRevision.current.get(toast.id) === toast.revision) continue
      playedRevision.current.set(toast.id, toast.revision)
      const sound = toast.sfx !== undefined ? toast.sfx : SFX[toast.tone]
      if (sound) audioManager.sfx(sound)
    }
  }, [toasts])

  const clear = useCallback(() => {
    setQueue([])
    setToasts([])
    playedRevision.current.clear()
  }, [])

  const cinematic = useCallback((input: CinematicInput) => {
    if (bannerTimer.current !== null) window.clearTimeout(bannerTimer.current)
    setBanner({ ...input, id: nextId.current++ })
    bannerTimer.current = window.setTimeout(() => setBanner(null), CINEMATIC_MS)
  }, [])

  useEffect(() => () => {
    if (bannerTimer.current !== null) window.clearTimeout(bannerTimer.current)
  }, [])

  const api = useMemo(() => ({ notify, dismiss, clear, cinematic }), [notify, dismiss, clear, cinematic])
  const state = useMemo(() => ({ toasts, queued: queue.length, banner }), [toasts, queue.length, banner])

  return (
    <NotificationContext.Provider value={api}>
      <StateContext.Provider value={state}>{children}</StateContext.Provider>
    </NotificationContext.Provider>
  )
}

export function useNotifications() {
  const api = useContext(NotificationContext)
  if (!api) throw new Error('useNotifications must be used inside NotificationProvider')
  return api
}

export function useNotificationState() {
  const state = useContext(StateContext)
  if (!state) throw new Error('useNotificationState must be used inside NotificationProvider')
  return state
}
