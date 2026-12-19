import { hintFor } from '../hint'
import { usePlanStore } from '../store'

export function Hint() {
  const tool = usePlanStore((s) => s.tool)
  const drawing = usePlanStore((s) => s.draft.length > 0)
  return (
    <div className="hint" aria-live="polite">
      {hintFor(tool, drawing)}
    </div>
  )
}
