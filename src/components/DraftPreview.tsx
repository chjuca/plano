import { Circle, Line } from 'react-konva'
import { SNAP_STEP, canClosePolygon, snapPoint } from '../geometry'
import { DEFAULT_WALL_THICKNESS, type Point } from '../model'
import { usePlanStore } from '../store'
import { theme } from '../theme'
import { isNearWorldPoint, worldToScreen } from '../viewport'

export const CLOSE_RADIUS_PX = 10
const VERTEX_PX = 4

/**
 * Polygon or wall in progress: placed points, edges so far and the rubber-band edge to the
 * pointer. A wall preview is drawn with its real thickness.
 */
export function DraftPreview() {
  const draft = usePlanStore((s) => s.draft)
  const tool = usePlanStore((s) => s.tool)
  const pointer = usePlanStore((s) => s.pointer)
  const viewport = usePlanStore((s) => s.viewport)
  const first = draft[0]
  if (!first || (tool !== 'polygon' && tool !== 'wall')) return null

  const wall = tool === 'wall'
  const snapped = pointer ? snapPoint(pointer, SNAP_STEP) : null
  const nearFirst =
    !wall &&
    pointer !== null &&
    canClosePolygon(draft) &&
    isNearWorldPoint(viewport, worldToScreen(viewport, pointer), first, CLOSE_RADIUS_PX)
  const path: Point[] = snapped ? [...draft, snapped] : draft

  return (
    <>
      <Line
        points={path.flatMap((p) => [p.x, p.y])}
        stroke={wall ? theme.wallPreview : theme.accent}
        strokeWidth={wall ? DEFAULT_WALL_THICKNESS : 1.5}
        strokeScaleEnabled={wall}
        lineJoin={wall ? 'miter' : 'round'}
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
