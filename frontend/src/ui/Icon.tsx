/**
 * Interface glyphs drawn in the same style as the object icons in
 * public/assets/icons/ (24 × 24 grid, 2 px round strokes), so HUD controls and
 * notifications read as one family with the game's own iconography.
 */
export type IconName =
  | 'info' | 'check' | 'warning' | 'error' | 'signal' | 'settings' | 'volume' | 'muted'
  | 'journal' | 'hint' | 'lock' | 'pin' | 'close' | 'chevron' | 'send' | 'comms' | 'restart'

const paths: Record<IconName, React.ReactNode> = {
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 7.6v.1" /></>,
  check: <><circle cx="12" cy="12" r="9" /><path d="m8 12.2 2.7 2.7L16.2 9.4" /></>,
  warning: <><path d="M12 3.5 21 19H3z" /><path d="M12 9.5v4.2M12 16.4v.1" /></>,
  error: <><path d="M8.3 3h7.4L21 8.3v7.4L15.7 21H8.3L3 15.7V8.3z" /><path d="m9.2 9.2 5.6 5.6M14.8 9.2l-5.6 5.6" /></>,
  signal: <><path d="M12 13v8M9 21h6" /><circle cx="12" cy="10.5" r="2" /><path d="M7.8 6.3a6 6 0 0 0 0 8.4M16.2 6.3a6 6 0 0 1 0 8.4M5 3.5a10 10 0 0 0 0 14M19 3.5a10 10 0 0 1 0 14" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /></>,
  volume: <><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /></>,
  muted: <><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="m16 9.5 5 5M21 9.5l-5 5" /></>,
  journal: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h3.5" /></>,
  hint: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" /></>,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></>,
  pin: <><circle cx="12" cy="12" r="3" /><circle cx="12" cy="12" r="8" /></>,
  close: <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  send: <path d="M4 12 20 4l-4 16-4-6.5z M12 13.5 20 4" />,
  comms: <><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9.5h8M8 12.5h5" /></>,
  restart: <><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" /><path d="M4 4v4.5h4.5" /></>,
}

interface Props {
  name: IconName
  size?: number
  className?: string
}

export default function Icon({ name, size = 18, className }: Props) {
  return (
    <svg
      className={className ? `ui-icon ${className}` : 'ui-icon'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  )
}
