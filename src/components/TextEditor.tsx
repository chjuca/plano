import { useEffect, useRef, useState } from 'react'
import { DEFAULT_TEXT_SIZE, MAX_TEXT_LENGTH } from '../model'
import { usePlanStore } from '../store'
import { strings } from '../strings'
import { worldToScreen } from '../viewport'

/** Inline input placed exactly where the label goes, sized to the current zoom. */
export function TextEditor() {
  const edit = usePlanStore((s) => s.textEdit)
  if (!edit) return null
  // Remount per editing session so state and focus start fresh.
  return <EditorInput key={`${edit.id ?? 'new'}:${edit.x}:${edit.y}`} />
}

function EditorInput() {
  const edit = usePlanStore((s) => s.textEdit)
  const viewport = usePlanStore((s) => s.viewport)
  const shape = usePlanStore((s) => s.document.shapes.find((sh) => sh.id === s.textEdit?.id))
  const [value, setValue] = useState(edit?.initial ?? '')
  const finished = useRef(false)
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    ref.current?.focus()
    ref.current?.select()
  }, [])

  if (!edit) return null
  const pos = worldToScreen(viewport, edit)
  const size = (shape?.type === 'text' ? shape.size : DEFAULT_TEXT_SIZE) * viewport.scale

  const finish = (trigger: 'commit' | 'escape') => {
    if (finished.current) return
    finished.current = true
    usePlanStore.getState().finishTextEdit(value, trigger)
  }

  return (
    <input
      ref={ref}
      className="text-editor"
      aria-label={strings.textInputLabel}
      value={value}
      maxLength={MAX_TEXT_LENGTH}
      spellCheck={false}
      style={{
        left: pos.x,
        top: pos.y,
        fontSize: size,
        width: `${Math.max(6, value.length + 1)}ch`,
      }}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          finish('commit')
        } else if (e.key === 'Escape') {
          e.preventDefault()
          finish('escape')
        }
      }}
      onBlur={() => finish('commit')}
    />
  )
}
