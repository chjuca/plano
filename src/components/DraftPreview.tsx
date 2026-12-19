import { Circle, Line } from 'react-konva'
import { SNAP_STEP, canClosePolygon, snapPoint } from '../geometry'
import type { Point } from '../model'
import { usePlanStore } from '../store'
import { theme } from '../theme'
import { isNearWorldPoint, worldToScreen } from '../viewport'

export const CLOSE_RADIUS_PX = 10
const VERTEX_PX = 4

/** Polygon in progress: placed vertices, edges so far and the rubber-band edge to the pointer. */
export function PolygonDraftPreview() {
  const draft = usePlanStore((s) => s.draft)
  const pointer = usePlanStore((s) => s.pointer)
  const viewport = usePlanStore((s) => s.viewport)
  const first = draft[0]
  const last = draft[draft.length - 1]
  if (!first || !last) return null

  const snapped = pointer ? snapPoint(pointer, SNAP_STEP) : null
  const nearFirst =
    pointer !== null &&
    canClosePolygon(draft) &&
    isNearWorldPoint(viewport, worldToScreen(viewport, pointer), first, CLOSE_RADIUS_PX)
  const path: Point[] = snapped ? [...draft, snapped] : draft

  return (
    <>
      <Line
        points={path.flatMap((p) => [p.x, p.y])}
        stroke={theme.accent}
        strokeWidth={1.5}
        strokeScaleEnabled={false}
        lineJoin="round"
        listening={false}
      />
      {draft.map((p, i) => {
        const highlight = i === 0 && nearFirst
        return (
          <Circle
            key={i}
            x={p.x}
            y={p.y}
            radius={(highlight ? VERTEX_PX * 2 : VERTEX_PX) / viewport.scale}
            fill={highlight ? theme.accent : theme.surface}
            stroke={theme.accent}
            strokeWidth={1.5}
            strokeScaleEnabled={false}
            listening={false}
          />
        )
      })}
    </>
  )
}
