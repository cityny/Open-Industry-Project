// Small inline icons for the PLC panel's action bar and block tabs. Drawn for this app, one stroke weight, on a 16 grid.
import type { ReactElement } from 'react'

const common = { width: '1em', height: '1em', viewBox: '0 0 16 16', fill: 'currentColor', 'aria-hidden': true, focusable: false } as const

export function RunIcon(): ReactElement {
  return (
    <svg {...common}>
      <path d="M4.5 2.8v10.4a.6.6 0 0 0 .9.5l8-5.2a.6.6 0 0 0 0-1L5.4 2.3a.6.6 0 0 0-.9.5z" />
    </svg>
  )
}

export function PauseIcon(): ReactElement {
  return (
    <svg {...common}>
      <rect x="3.5" y="2.5" width="3" height="11" rx=".7" />
      <rect x="9.5" y="2.5" width="3" height="11" rx=".7" />
    </svg>
  )
}

export function StopIcon(): ReactElement {
  return (
    <svg {...common}>
      <rect x="3" y="3" width="10" height="10" rx="1.2" />
    </svg>
  )
}

export function CloseIcon(): ReactElement {
  return (
    <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  )
}
