import { usePlanStore } from '../store'
import { strings } from '../strings'
import { ExportMenu } from './ExportMenu'
import { keepFocus } from './keepFocus'

export function PlanControls() {
  const canUndo = usePlanStore((s) => s.past.length > 0)
  const canRedo = usePlanStore((s) => s.future.length > 0)
  const hasShapes = usePlanStore((s) => s.document.shapes.length > 0)

  return (
    <div
      onMouseDown={keepFocus}
      className="panel plan-controls"
      role="group"
      aria-label={strings.planControlsLabel}
    >
      <button
        type="button"
        className="icon-button"
        aria-label={strings.undo}
        title={`${strings.undo} (${strings.shortcuts.undo})`}
        disabled={!canUndo}
        onClick={() => usePlanStore.getState().undo()}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3" />
        </svg>
      </button>
      <button
        type="button"
        className="icon-button"
        aria-label={strings.redo}
        title={`${strings.redo} (${strings.shortcuts.redo})`}
        disabled={!canRedo}
        onClick={() => usePlanStore.getState().redo()}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3" />
        </svg>
      </button>
      <button
        type="button"
        className="icon-button"
        aria-label={strings.clearPlan}
        title={strings.clearPlan}
        disabled={!hasShapes}
        onClick={() => usePlanStore.getState().openClearConfirm()}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v6M14 11v6" />
        </svg>
      </button>
      <ExportMenu />
    </div>
  )
}
