import type { ReactNode } from 'react'
import type { Tool } from '../model'
import { keepFocus } from './keepFocus'
import { strings } from '../strings'
import { usePlanStore } from '../store'

const ICONS: Record<Tool, ReactNode> = {
  select: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 3l14 8-6 2-2 6z" />
    </svg>
  ),
  rect: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="6" width="16" height="12" rx="1" />
    </svg>
  ),
  polygon: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3l8 6-3 11H7L4 9z" />
    </svg>
  ),
  circle: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8" />
    </svg>
  ),
  wall: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 18V8h9v8h7" strokeWidth="3.2" />
    </svg>
  ),
  text: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 6h12M12 6v13M9 19h6" />
    </svg>
  ),
  hand: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 13V6a1.5 1.5 0 013 0v5m0-1V4.5a1.5 1.5 0 013 0V11m0-4a1.5 1.5 0 013 0v7a6 6 0 01-6 6h-1a6 6 0 01-4.7-2.3L4 14.5a1.5 1.5 0 012.3-1.9L8 14" />
    </svg>
  ),
}

const TOOLS: Tool[] = ['select', 'rect', 'polygon', 'circle', 'wall', 'text', 'hand']

export function Toolbar() {
  const tool = usePlanStore((s) => s.tool)
  const setTool = usePlanStore((s) => s.setTool)

  return (
    <div onMouseDown={keepFocus} className="panel toolbar" role="toolbar" aria-orientation="vertical" aria-label={strings.toolbarLabel}>
      {TOOLS.map((t) => {
        const { label, shortcut } = strings.tools[t]
        return (
          <button
            key={t}
            type="button"
            className="icon-button"
            aria-pressed={tool === t}
            aria-label={label}
            title={`${label} (${shortcut})`}
            onClick={() => setTool(t)}
          >
            {ICONS[t]}
          </button>
        )
      })}
    </div>
  )
}
