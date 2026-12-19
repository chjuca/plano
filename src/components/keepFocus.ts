import type { MouseEvent } from 'react'

/** Stops a mouse press from focusing a button, so Space right after a click still pans. Keyboard focus is unaffected. */
export function keepFocus(e: MouseEvent): void {
  // Let an open text input blur (and commit) when a button is pressed.
  if (document.activeElement instanceof HTMLInputElement) return
  e.preventDefault()
}
