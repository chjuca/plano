import type Konva from 'konva'
import type { KonvaEventObject } from 'konva/lib/Node'
import { Circle, Group, Line, Rect, Text } from 'react-konva'
import {
  MIN_SHAPE_SIZE,
  SNAP_STEP,
  edgeMidpoints,
  moveVertex,
  snap,
  snapRadius,
  translatePoints,
} from '../geometry'
import type { CircleShape, PointsShape, PolygonShape, RectShape, Shape, TextShape, WallShape } from '../model'
import { definitionOf, withPoints } from '../shapes'
import { usePlanStore } from '../store'
import { theme } from '../theme'
import { trackPointer } from './pointer'
import type { RectBridge } from './rectBridge'

const HANDLE_PX = 5 // handle radius in screen pixels
const HIT_PX = 10 // minimum screen width of a clickable line
const TEXT_RESOLUTION = 100 // Konva Text is laid out at 100× and scaled down, to avoid tiny font sizes
const ORIGIN = { x: 0, y: 0 }

const flat = (points: readonly { x: number; y: number }[]) => points.flatMap((p) => [p.x, p.y])

function selectOnMouseDown(id: string, interactive: boolean) {
  return (e: KonvaEventObject<MouseEvent>) => {
    if (!interactive || e.evt.button !== 0) return
    usePlanStore.getState().select(id)
    e.cancelBubble = true
  }
}

export interface ShapeNodeProps<S extends Shape> {
  shape: S
  selected: boolean
  /** Select tool active and not in pan mode. */
  interactive: boolean
  /** Pixels per meter, for things that must keep a constant on-screen size. */
  scale: number
  /** Shared with the canvas' Transformer; only rectangles use it. */
  rects: RectBridge
}

export interface ShapeHandlesProps<S extends Shape> {
  shape: S
  scale: number
}

export function RectNode({ shape, selected, interactive, rects }: ShapeNodeProps<RectShape>) {
  return (
    <Rect
      ref={(node) => {
        if (node) return rects.register(shape.id, node)
      }}
      x={shape.x}
      y={shape.y}
      width={shape.width}
      height={shape.height}
      fill={selected ? theme.shapeFillSelected : theme.shapeFill}
      stroke={selected ? theme.accent : theme.lavender}
      strokeWidth={1.5}
      strokeScaleEnabled={false}
      draggable={interactive}
      onMouseDown={selectOnMouseDown(shape.id, interactive)}
      onDragMove={(e) => {
        e.target.position({ x: snap(e.target.x(), SNAP_STEP), y: snap(e.target.y(), SNAP_STEP) })
        rects.setLive(shape.id)
        trackPointer(e.target.getStage())
      }}
      onDragEnd={(e) => {
        const store = usePlanStore.getState()
        store.updateShape(shape.id, { x: e.target.x(), y: e.target.y() })
        store.setLive(null)
      }}
      onTransform={(e) => {
        rects.setLive(shape.id)
        trackPointer(e.target.getStage())
      }}
      onTransformEnd={() => rects.commit(shape.id)}
    />
  )
}

/** Selection, live points and snapped move shared by polygons and walls. */
function usePointsGesture(shape: PointsShape, selected: boolean, interactive: boolean) {
  const live = usePlanStore((s) =>
    selected && s.live?.type === shape.type && 'points' in s.live ? s.live : null,
  )
  return {
    points: live ? live.points : shape.points,
    draggable: interactive,
    onMouseDown: selectOnMouseDown(shape.id, interactive),
    onDragMove: (e: KonvaEventObject<DragEvent>) => {
      // Konva derives the node position from the pointer at drag start, so resetting it to the
      // origin each event is safe: the live (snapped) points are what gets rendered.
      const dx = snap(e.target.x(), SNAP_STEP)
      const dy = snap(e.target.y(), SNAP_STEP)
      e.target.position(ORIGIN)
      usePlanStore.getState().setLive(withPoints(shape, translatePoints(shape.points, dx, dy)))
      trackPointer(e.target.getStage())
    },
    onDragEnd: (e: KonvaEventObject<DragEvent>) => {
      e.target.position(ORIGIN)
      const store = usePlanStore.getState()
      if (store.live && 'points' in store.live) store.updateShape(shape.id, { points: store.live.points })
      store.setLive(null)
    },
  }
}

export function PolygonNode({ shape, selected, interactive }: ShapeNodeProps<PolygonShape>) {
  const { points, ...gesture } = usePointsGesture(shape, selected, interactive)
  return (
    <Line
      {...gesture}
      points={flat(points)}
      closed
      fill={selected ? theme.shapeFillSelected : theme.shapeFill}
      stroke={selected ? theme.accent : theme.lavender}
      strokeWidth={1.5}
      strokeScaleEnabled={false}
      hitStrokeWidth={HIT_PX}
      lineJoin="round"
      lineCap="butt"
    />
  )
}

/** Walls are drawn with their real thickness (meters, scales with zoom); the click target is at least HIT_PX wide. */
export function WallNode({ shape, selected, interactive, scale }: ShapeNodeProps<WallShape>) {
  const { points, ...gesture } = usePointsGesture(shape, selected, interactive)
  return (
    <Line
      {...gesture}
      points={flat(points)}
      stroke={selected ? theme.accent : theme.wallStroke}
      strokeWidth={shape.thickness}
      hitStrokeWidth={Math.max(shape.thickness, HIT_PX / scale)}
      lineJoin="miter"
      lineCap="butt"
    />
  )
}

export function TextNode({ shape, selected, interactive }: ShapeNodeProps<TextShape>) {
  const editing = usePlanStore((s) => s.textEdit?.id === shape.id)
  const live = usePlanStore((s) => (selected && s.live?.type === 'text' ? s.live : null))

  return (
    <Text
      x={live ? live.x : shape.x}
      y={live ? live.y : shape.y}
      text={shape.text}
      fontSize={shape.size * TEXT_RESOLUTION}
      fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
      scaleX={1 / TEXT_RESOLUTION}
      scaleY={1 / TEXT_RESOLUTION}
      fill={selected ? theme.accent : theme.text}
      visible={!editing}
      draggable={interactive}
      onMouseDown={selectOnMouseDown(shape.id, interactive)}
      onDblClick={() => {
        if (interactive) {
          usePlanStore.getState().beginTextEdit({ id: shape.id, x: shape.x, y: shape.y, initial: shape.text })
        }
      }}
      onDragMove={(e) => {
        const x = snap(e.target.x(), SNAP_STEP)
        const y = snap(e.target.y(), SNAP_STEP)
        e.target.position({ x, y })
        usePlanStore.getState().setLive({ type: 'text', x, y, text: shape.text, size: shape.size })
        trackPointer(e.target.getStage())
      }}
      onDragEnd={(e) => {
        const store = usePlanStore.getState()
        store.updateShape(shape.id, { x: e.target.x(), y: e.target.y() })
        store.setLive(null)
      }}
    />
  )
}

export function CircleNode({ shape, selected, interactive }: ShapeNodeProps<CircleShape>) {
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
  active?: boolean
  onPress?: () => void
  onDragMove: (e: KonvaEventObject<DragEvent>) => void
  onDragEnd: () => void
}) {
  return (
    <Circle
      x={props.x}
      y={props.y}
      radius={HANDLE_PX / props.scale}
      fill={props.active ? theme.accent : theme.surface}
      stroke={theme.accent}
      strokeWidth={1.5}
      strokeScaleEnabled={false}
      hitStrokeWidth={12}
      draggable
      onMouseDown={(e) => {
        if (e.evt.button !== 0) return
        e.cancelBubble = true
        props.onPress?.()
      }}
      onDragMove={props.onDragMove}
      onDragEnd={props.onDragEnd}
    />
  )
}

/** "+" button at an edge midpoint: click inserts a vertex there. */
function MidpointHandle({ x, y, scale, onInsert }: { x: number; y: number; scale: number; onInsert: () => void }) {
  const arm = 3 / scale
  return (
    <Group
      x={x}
      y={y}
      onMouseDown={(e) => {
        if (e.evt.button === 0) e.cancelBubble = true
      }}
      onClick={(e) => {
        if (e.evt.button === 0) onInsert()
      }}
    >
      <Circle
        radius={HANDLE_PX / scale}
        fill={theme.surface}
        stroke={theme.lavender}
        strokeWidth={1}
        strokeScaleEnabled={false}
        hitStrokeWidth={12}
      />
      <Line points={[-arm, 0, arm, 0]} stroke={theme.lavender} strokeWidth={1.5} strokeScaleEnabled={false} listening={false} />
      <Line points={[0, -arm, 0, arm]} stroke={theme.lavender} strokeWidth={1.5} strokeScaleEnabled={false} listening={false} />
    </Group>
  )
}

/** Vertex handles and edge "+" handles of a selected polygon or wall (constant pixel size at any zoom). */
export function PointsHandles({ shape, scale }: ShapeHandlesProps<PointsShape>) {
  const live = usePlanStore((s) => (s.live?.type === shape.type && 'points' in s.live ? s.live : null))
  const activeVertex = usePlanStore((s) => s.activeVertex)
  const points = live ? live.points : shape.points
  // Hide the "+" handles while a gesture is in progress.
  const midpoints = live ? [] : edgeMidpoints(points, definitionOf(shape).closed, SNAP_STEP)

  return (
    <>
      {midpoints.map((m) => (
        <MidpointHandle
          key={`m${m.edge}`}
          x={m.at.x}
          y={m.at.y}
          scale={scale}
          onInsert={() => usePlanStore.getState().insertVertex(shape.id, m.edge)}
        />
      ))}
      {points.map((p, i) => (
        <Handle
          key={i}
          x={p.x}
          y={p.y}
          scale={scale}
          active={activeVertex === i}
          onPress={() => usePlanStore.getState().setActiveVertex(i)}
          onDragMove={(e) => {
            const to = { x: snap(e.target.x(), SNAP_STEP), y: snap(e.target.y(), SNAP_STEP) }
            e.target.position(to)
            usePlanStore.getState().setLive(withPoints(shape, moveVertex(shape.points, i, to)))
            trackPointer(e.target.getStage())
          }}
          onDragEnd={() => {
            const store = usePlanStore.getState()
            if (store.live && 'points' in store.live) store.updateShape(shape.id, { points: store.live.points })
            store.setLive(null)
          }}
        />
      ))}
    </>
  )
}

/** Radius handle on the right edge of a selected circle. */
export function CircleHandle({ shape, scale }: ShapeHandlesProps<CircleShape>) {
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
