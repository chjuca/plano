import type Konva from 'konva'
import type { KonvaEventObject } from 'konva/lib/Node'
import { Circle, Line } from 'react-konva'
import { MIN_SHAPE_SIZE, SNAP_STEP, moveVertex, snap, snapRadius, translatePoints } from '../geometry'
import type { CircleShape, PolygonShape } from '../model'
import { usePlanStore } from '../store'
import { theme } from '../theme'
import { trackPointer } from './pointer'

const HANDLE_PX = 5 // handle radius in screen pixels
const ORIGIN = { x: 0, y: 0 }

const flat = (points: readonly { x: number; y: number }[]) => points.flatMap((p) => [p.x, p.y])

function selectOnMouseDown(id: string, interactive: boolean) {
  return (e: KonvaEventObject<MouseEvent>) => {
    if (!interactive || e.evt.button !== 0) return
    usePlanStore.getState().select(id)
    e.cancelBubble = true
  }
}

interface NodeProps<T> {
  shape: T
  selected: boolean
  /** Select tool active and not in pan mode. */
  interactive: boolean
}

export function PolygonNode({ shape, selected, interactive }: NodeProps<PolygonShape>) {
  const live = usePlanStore((s) => (selected && s.live?.type === 'polygon' ? s.live : null))
  const points = live ? live.points : shape.points

  return (
    <Line
      points={flat(points)}
      closed
      fill={selected ? theme.shapeFillSelected : theme.shapeFill}
      stroke={selected ? theme.accent : theme.lavender}
      strokeWidth={1.5}
      strokeScaleEnabled={false}
      hitStrokeWidth={10}
      lineJoin="round"
      draggable={interactive}
      onMouseDown={selectOnMouseDown(shape.id, interactive)}
      onDragMove={(e) => {
        // Konva derives the node position from the pointer at drag start, so resetting it to the
        // origin each event is safe: the live (snapped) points are what gets rendered.
        const dx = snap(e.target.x(), SNAP_STEP)
        const dy = snap(e.target.y(), SNAP_STEP)
        e.target.position(ORIGIN)
        usePlanStore.getState().setLive({ type: 'polygon', points: translatePoints(shape.points, dx, dy) })
        trackPointer(e.target.getStage())
      }}
      onDragEnd={(e) => {
        e.target.position(ORIGIN)
        const store = usePlanStore.getState()
        if (store.live?.type === 'polygon') store.updateShape(shape.id, { points: store.live.points })
        store.setLive(null)
      }}
    />
  )
}

export function CircleNode({ shape, selected, interactive }: NodeProps<CircleShape>) {
  const live = usePlanStore((s) => (selected && s.live?.type === 'circle' ? s.live : null))

  return (
    <Circle
      x={shape.cx}
      y={shape.cy}
      radius={live ? live.radius : shape.radius}
      fill={selected ? theme.shapeFillSelected : theme.shapeFill}
      stroke={selected ? theme.accent : theme.lavender}
      strokeWidth={1.5}
      strokeScaleEnabled={false}
      hitStrokeWidth={10}
      draggable={interactive}
      onMouseDown={selectOnMouseDown(shape.id, interactive)}
      onDragMove={(e) => {
        const cx = snap(e.target.x(), SNAP_STEP)
        const cy = snap(e.target.y(), SNAP_STEP)
        e.target.position({ x: cx, y: cy })
        usePlanStore.getState().setLive({ type: 'circle', cx, cy, radius: shape.radius })
        trackPointer(e.target.getStage())
      }}
      onDragEnd={(e) => {
        const store = usePlanStore.getState()
        store.updateShape(shape.id, { cx: e.target.x(), cy: e.target.y() })
        store.setLive(null)
      }}
    />
  )
}

function Handle(props: {
  x: number
  y: number
  scale: number
  onDragMove: (e: KonvaEventObject<DragEvent>) => void
  onDragEnd: () => void
}) {
  return (
    <Circle
      x={props.x}
      y={props.y}
      radius={HANDLE_PX / props.scale}
      fill={theme.surface}
      stroke={theme.accent}
      strokeWidth={1.5}
      strokeScaleEnabled={false}
      hitStrokeWidth={12}
      draggable
      onMouseDown={(e) => {
        if (e.evt.button === 0) e.cancelBubble = true
      }}
      onDragMove={props.onDragMove}
      onDragEnd={props.onDragEnd}
    />
  )
}

/** Vertex handles of a selected polygon (constant pixel size at any zoom). */
export function PolygonHandles({ shape, scale }: { shape: PolygonShape; scale: number }) {
  const live = usePlanStore((s) => (s.live?.type === 'polygon' ? s.live : null))
  const points = live ? live.points : shape.points

  return (
    <>
      {points.map((p, i) => (
        <Handle
          key={i}
          x={p.x}
          y={p.y}
          scale={scale}
          onDragMove={(e) => {
            const to = { x: snap(e.target.x(), SNAP_STEP), y: snap(e.target.y(), SNAP_STEP) }
            e.target.position(to)
            usePlanStore.getState().setLive({ type: 'polygon', points: moveVertex(shape.points, i, to) })
            trackPointer(e.target.getStage())
          }}
          onDragEnd={() => {
            const store = usePlanStore.getState()
            if (store.live?.type === 'polygon') store.updateShape(shape.id, { points: store.live.points })
            store.setLive(null)
          }}
        />
      ))}
    </>
  )
}

/** Radius handle on the right edge of a selected circle. */
export function CircleHandle({ shape, scale }: { shape: CircleShape; scale: number }) {
  const live = usePlanStore((s) => (s.live?.type === 'circle' ? s.live : null))
  const radius = live ? live.radius : shape.radius
  // Follows the circle while it is being moved (live holds the snapped centre).
  const cx = live ? live.cx : shape.cx
  const cy = live ? live.cy : shape.cy

  return (
    <Handle
      x={cx + radius}
      y={cy}
      scale={scale}
      onDragMove={(e: KonvaEventObject<DragEvent>) => {
        const node: Konva.Node = e.target
        const center = { x: shape.cx, y: shape.cy }
        const r = Math.max(MIN_SHAPE_SIZE, snapRadius(center, { x: node.x(), y: node.y() }, SNAP_STEP))
        node.position({ x: shape.cx + r, y: shape.cy })
        usePlanStore.getState().setLive({ type: 'circle', cx: shape.cx, cy: shape.cy, radius: r })
        trackPointer(node.getStage())
      }}
      onDragEnd={() => {
        const store = usePlanStore.getState()
        if (store.live?.type === 'circle') store.updateShape(shape.id, { radius: store.live.radius })
        store.setLive(null)
      }}
    />
  )
}
