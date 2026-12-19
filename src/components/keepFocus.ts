import type { MouseEvent } from 'react'

/** Stops a mouse press from focusing a button, so Space right after a click still pans. Keyboard focus is unaffected. */
export function keepFocus(e: MouseEvent): void {
  e.preventDefault()
}
