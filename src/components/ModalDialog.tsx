import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { nextTabIndex } from '../input/keys'

const FOCUSABLE = 'button:not([disabled])'

interface Props {
  role: 'dialog' | 'alertdialog'
  /** id of the element that titles the dialog. */
  titleId: string
  onEscape: () => void
  children: ReactNode
}

/**
 * Shared modal shell: backdrop, aria-modal, focus moved in (to `[data-autofocus]`, else
 * `[data-primary]`), Tab trapped, Escape closes, focus returned to where it was.
 */
export function ModalDialog({ role, titleId, onEscape, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  const focusInitial = () => {
    const dialog = ref.current
    const target =
      dialog?.querySelector<HTMLElement>('[data-autofocus]') ?? dialog?.querySelector<HTMLElement>('[data-primary]')
    target?.focus()
  }

  // Move focus in; give it back to where it was when the dialog closes.
  useEffect(() => {
    const previous = document.activeElement
    focusInitial()
    return () => {
      if (previous instanceof HTMLElement && document.contains(previous)) previous.focus()
    }
  }, [])

  // If the focused element vanished (e.g. a step's Back button), bring focus back inside.
  useEffect(() => {
    if (ref.current && !ref.current.contains(document.activeElement)) focusInitial()
  })

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      onEscape()
      return
    }
    if (e.key !== 'Tab') return
    const items = Array.from(ref.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])
    const index = items.indexOf(document.activeElement as HTMLElement)
    const target = items[nextTabIndex(index, items.length, e.shiftKey)]
    if (target) {
      e.preventDefault()
      target.focus()
    }
  }

  return (
    <div className="dialog-backdrop" onMouseDown={(e) => e.preventDefault()}>
      <div
        ref={ref}
        className="dialog"
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        {children}
      </div>
    </div>
  )
}
