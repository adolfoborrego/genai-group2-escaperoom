import { useEffect, useRef } from 'react'

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'

/** Modal keyboard behaviour: focus moves in, Tab stays inside, Esc closes, focus returns on close. */
export function useDialog(onClose: () => void, locked: boolean) {
  const dialogRef = useRef<HTMLElement>(null)
  const latest = useRef({ onClose, locked })

  useEffect(() => {
    latest.current = { onClose, locked }
  })

  useEffect(() => {
    const previous = document.activeElement
    const focusable = () => Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])
    const initial = dialogRef.current?.querySelector<HTMLElement>('[data-initial-focus]') ?? focusable()[0]
    initial?.focus()

    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (!latest.current.locked) latest.current.onClose()
        return
      }
      if (event.key !== 'Tab') return
      const elements = focusable()
      if (elements.length === 0) return
      const first = elements[0]
      const last = elements[elements.length - 1]
      const active = document.activeElement
      const outside = !dialogRef.current?.contains(active)
      if (event.shiftKey && (outside || active === first)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (outside || active === last)) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('keydown', handleKey)
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [])

  return dialogRef
}
