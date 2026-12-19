import { useId, useState } from 'react'
import { browserStorage, markOnboardingDone } from '../storage'
import { usePlanStore } from '../store'
import { strings } from '../strings'
import { ModalDialog } from './ModalDialog'

const { tutorial } = strings

function TutorialDialog({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0)
  const titleId = useId()
  const total = tutorial.steps.length
  const current = tutorial.steps[step]
  const last = step === total - 1

  if (!current) return null

  return (
    <ModalDialog role="dialog" titleId={titleId} onEscape={onClose}>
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
    </ModalDialog>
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
