import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { nextTabIndex } from '../input/keys'
import { browserStorage, markOnboardingDone } from '../storage'
import { usePlanStore } from '../store'
import { strings } from '../strings'

const { tutorial } = strings
const FOCUSABLE = 'button:not([disabled])'

function TutorialDialog({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0)
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const total = tutorial.steps.length
  const current = tutorial.steps[step]
  const last = step === total - 1

  // Move focus in; give it back to where it was when the dialog closes.
  useEffect(() => {
    const previous = document.activeElement
    dialogRef.current?.querySelector<HTMLElement>('[data-primary]')?.focus()
    return () => {
      if (previous instanceof HTMLElement && document.contains(previous)) previous.focus()
    }
  }, [])

  // Keep the primary button focused when the step changes and the old focus target vanished.
  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.contains(document.activeElement)) {
      dialog.querySelector<HTMLElement>('[data-primary]')?.focus()
    }
  }, [step])

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      onClose()
      return
    }
    if (e.key !== 'Tab') return
    const items = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])
    const index = items.indexOf(document.activeElement as HTMLElement)
    const target = items[nextTabIndex(index, items.length, e.shiftKey)]
    if (target) {
      e.preventDefault()
      target.focus()
    }
  }

  if (!current) return null

  return (
    <div className="dialog-backdrop" onMouseDown={(e) => e.preventDefault()}>
      <div
        ref={dialogRef}
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        <h2 id={titleId} className="dialog-title">
          {current.title}
        </h2>
        <div className="dialog-body">
          {current.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <div className="dialog-dots" role="img" aria-label={tutorial.stepOf(step + 1, total)}>
          {tutorial.steps.map((s, i) => (
            <span key={s.title} className={i === step ? 'dot dot-active' : 'dot'} />
          ))}
        </div>
        <div className="dialog-actions">
          <button type="button" className="text-button" onClick={onClose}>
            {tutorial.skip}
          </button>
          <span className="spacer" />
          {step > 0 && (
            <button type="button" className="secondary-button" onClick={() => setStep(step - 1)}>
              {tutorial.back}
            </button>
          )}
          <button
            type="button"
            className="primary-button"
            data-primary
            onClick={() => (last ? onClose() : setStep(step + 1))}
          >
            {last ? tutorial.done : tutorial.next}
          </button>
        </div>
      </div>
    </div>
  )
}

/** First-run guide; also reopened from the Help button or the `?` key. */
export function Tutorial() {
  const open = usePlanStore((s) => s.helpOpen)
  if (!open) return null
  const close = () => {
    markOnboardingDone(browserStorage())
    usePlanStore.getState().closeHelp()
  }
  return <TutorialDialog onClose={close} />
}
