import type Konva from 'konva'
import type { KonvaEventObject } from 'konva/lib/Node'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Circle, Layer, Rect, Stage, Transformer } from 'react-konva'
import {
  MIN_SHAPE_SIZE,
  SNAP_STEP,
  isEmptyRect,
  rectFromNodeAttrs,
  rectFromPoints,
  snap,
  snapPoint,
  snapRadius,
} from '../geometry'
import { isDoubleClickOnLastPoint, type ClickSample, type PlacedClick } from '../input/clicks'
import { useEditorKeys } from '../hooks/useEditorKeys'
import { useWindowSize } from '../hooks/useWindowSize'
import type { Point, Tool } from '../model'
import { usePlanStore } from '../store'
import { strings } from '../strings'
import { theme } from '../theme'
import { isNearWorldPoint, panBy, screenToWorld, snapScreenBox, zoomAt } from '../viewport'
import { CLOSE_RADIUS_PX, DraftPreview } from './DraftPreview'
import { Grid } from './Grid'
import { trackPointer } from './pointer'
import { CircleHandle, CircleNode, PointsHandles, PointsNode, TextNode } from './ShapeNodes'

const WHEEL_SENSITIVITY = 0.0015

/** A press-drag gesture in progress (kept out of the store until release). */
type Gesture =
  | { kind: 'rect'; start: Point; current: Point }
  | { kind: 'circle'; center: Point; radius: number }

function cursorFor(tool: Tool, panMode: boolean, panning: boolean): string {
  if (panning) return 'grabbing'
  if (panMode) return 'grab'
  if (tool === 'text') return 'text'
  return tool === 'rect' || tool === 'polygon' || tool === 'circle' || tool === 'wall' ? 'crosshair' : 'default'
}

export function Canvas() {
  const { width, height } = useWindowSize()
  const shapes = usePlanStore((s) => s.document.shapes)
  const selectedId = usePlanStore((s) => s.selectedId)
  const tool = usePlanStore((s) => s.tool)
  const viewport = usePlanStore((s) => s.viewport)

  const [draft, setDraftState] = useState<Gesture | null>(null)
  const [panning, setPanning] = useState(false)
  const draftRef = useRef<Gesture | null>(null)
  const panRef = useRef<Point | null>(null)
  const lastClickRef = useRef<PlacedClick | null>(null)
  const stageRef = useRef<Konva.Stage>(null)
  const transformerRef = useRef<Konva.Transformer>(null)
  const nodes = useRef(new Map<string, Konva.Rect>())

  const setDraft = useCallback((next: Gesture | null) => {
    draftRef.current = next
    setDraftState(next)
    usePlanStore.getState().setLive(
      !next
        ? null
        : next.kind === 'rect'
          ? { type: 'rect', ...rectFromPoints(next.start, next.current) }
          : { type: 'circle', cx: next.center.x, cy: next.center.y, radius: next.radius },
    )
  }, [])
  const cancelDraft = useCallback(() => setDraft(null), [setDraft])

  const spaceHeld = useEditorKeys(cancelDraft)
  const panMode = tool === 'hand' || spaceHeld

  useEffect(() => {
    const container = stageRef.current?.container()
    if (container) container.style.cursor = cursorFor(tool, panMode, panning)
  }, [tool, panMode, panning])

  // Attach the transformer to the selected node (select tool only)
  useEffect(() => {
    const tr = transformerRef.current
    if (!tr) return
    const node = selectedId && tool === 'select' && !spaceHeld ? nodes.current.get(selectedId) : undefined
    tr.nodes(node ? [node] : [])
    tr.getLayer()?.batchDraw()
  }, [selectedId, tool, spaceHeld, shapes])

  // Finish drawing / panning even if the mouse is released outside the stage
  useEffect(() => {
    const onUp = () => {
      if (panRef.current) {
        panRef.current = null
        setPanning(false)
      }
      const d = draftRef.current
      if (!d) return
      setDraft(null)
      const store = usePlanStore.getState()
      let id: string
      if (d.kind === 'rect') {
        const rect = rectFromPoints(d.start, d.current)
        if (isEmptyRect(rect)) return
        id = store.addShape({ type: 'rect', ...rect })
      } else {
        if (d.radius < MIN_SHAPE_SIZE) return
        id = store.addShape({ type: 'circle', cx: d.center.x, cy: d.center.y, radius: d.radius })
      }
      store.select(id)
      store.setTool('select')
    }
    window.addEventListener('mouseup', onUp)
    return () => window.removeEventListener('mouseup', onUp)
  }, [setDraft])

  const pointerScreen = (stage: Konva.Stage | null | undefined): Point | null =>
    stage?.getPointerPosition() ?? null

  const handleMouseDown = (e: KonvaEventObject<MouseEvent>) => {
    const pos = pointerScreen(e.target.getStage())
    if (!pos) return
    if (e.evt.button === 1 || (e.evt.button === 0 && panMode)) {
      e.evt.preventDefault()
      panRef.current = pos
      setPanning(true)
      return
    }
    if (e.evt.button !== 0) return
    const store = usePlanStore.getState()
    if (store.textEdit) {
      // A click elsewhere ends the inline text edit (blur commits a non-empty value) and does nothing else.
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      return
    }
    if (tool === 'rect') {
      const start = snapPoint(screenToWorld(store.viewport, pos), SNAP_STEP)
      setDraft({ kind: 'rect', start, current: start })
    } else if (tool === 'circle') {
      const center = snapPoint(screenToWorld(store.viewport, pos), SNAP_STEP)
      setDraft({ kind: 'circle', center, radius: 0 })
    } else if (tool === 'text') {
      // Keep the browser from moving focus to the canvas after this mousedown: the input opened
      // below takes focus, and a focus change would blur it at once and cancel the edit.
      e.evt.preventDefault()
      const at = snapPoint(screenToWorld(store.viewport, pos), SNAP_STEP)
      store.beginTextEdit({ id: null, x: at.x, y: at.y, initial: null })
    } else if (tool === 'polygon' || tool === 'wall') {
      const first = store.draft[0]
      const click: ClickSample = { time: e.evt.timeStamp, x: pos.x, y: pos.y }
      const double = isDoubleClickOnLastPoint(lastClickRef.current, click, store.draft)
      lastClickRef.current = null
      if (double) {
        // Double-click on the same spot finishes (needs enough points); it never adds a vertex.
        store.finishDraft()
      } else if (
        tool === 'polygon' &&
        first &&
        store.draft.length >= 3 &&
        isNearWorldPoint(store.viewport, pos, first, CLOSE_RADIUS_PX)
      ) {
        store.finishDraft()
      } else {
        store.addDraftPoint(snapPoint(screenToWorld(store.viewport, pos), SNAP_STEP))
        const draft = usePlanStore.getState().draft
        const placed = draft[draft.length - 1]
        lastClickRef.current = placed ? { click, point: placed, draftLength: draft.length } : null
      }
    } else if (tool === 'select' && e.target === e.target.getStage()) {
      usePlanStore.getState().select(null)
    }
  }

  const handleMouseMove = (e: KonvaEventObject<MouseEvent>) => {
    const pos = pointerScreen(e.target.getStage())
    if (!pos) return
    const store = usePlanStore.getState()
    const world = screenToWorld(store.viewport, pos)
    store.setPointer(world)

    const last = panRef.current
    if (last) {
      store.setViewport(panBy(store.viewport, pos.x - last.x, pos.y - last.y))
      panRef.current = pos
      return
    }
    const d = draftRef.current
    if (d?.kind === 'rect') {
      setDraft({ kind: 'rect', start: d.start, current: snapPoint(world, SNAP_STEP) })
    } else if (d?.kind === 'circle') {
      setDraft({ kind: 'circle', center: d.center, radius: snapRadius(d.center, world, SNAP_STEP) })
    }
  }

  const handleWheel = (e: KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault()
    const pos = pointerScreen(e.target.getStage())
    if (!pos) return
    const delta = e.evt.deltaMode === 1 ? e.evt.deltaY * 16 : e.evt.deltaY
    const store = usePlanStore.getState()
    store.setViewport(zoomAt(store.viewport, pos, Math.exp(-delta * WHEEL_SENSITIVITY)))
  }

  const liveFromNode = (id: string) => {
    const node = nodes.current.get(id)
    if (!node) return null
    return rectFromNodeAttrs(
      {
        x: node.x(),
        y: node.y(),
        width: node.width(),
        height: node.height(),
        scaleX: node.scaleX(),
        scaleY: node.scaleY(),
      },
      SNAP_STEP,
      MIN_SHAPE_SIZE,
    )
  }

  const setLiveRect = (id: string) => {
    const rect = liveFromNode(id)
    usePlanStore.getState().setLive(rect ? { type: 'rect', ...rect } : null)
  }

  const commitTransform = (id: string) => {
    const node = nodes.current.get(id)
    const snapped = liveFromNode(id)
    if (!node || !snapped) return
    node.scale({ x: 1, y: 1 })
    node.setAttrs(snapped)
    const store = usePlanStore.getState()
    store.updateShape(id, snapped)
    store.setLive(null)
  }

  const rectPreview = draft?.kind === 'rect' ? rectFromPoints(draft.start, draft.current) : null
  const circlePreview = draft?.kind === 'circle' && draft.radius >= MIN_SHAPE_SIZE ? draft : null
  const interactive = tool === 'select' && !spaceHeld
  const selectedShape = shapes.find((sh) => sh.id === selectedId)

  return (
    <div className="canvas" role="application" aria-label={strings.canvasLabel}>
      <Stage
        ref={stageRef}
        width={width}
        height={height}
        x={viewport.offsetX}
        y={viewport.offsetY}
        scaleX={viewport.scale}
        scaleY={viewport.scale}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => usePlanStore.getState().setPointer(null)}
        onWheel={handleWheel}
        onContextMenu={(e) => e.evt.preventDefault()}
      >
        <Grid viewport={viewport} width={width} height={height} />
        <Layer>
          {shapes.map((shape) => {
            const selected = shape.id === selectedId
            if (shape.type === 'polygon' || shape.type === 'wall') {
              return (
                <PointsNode
                  key={shape.id}
                  shape={shape}
                  selected={selected}
                  interactive={interactive}
                  scale={viewport.scale}
                />
              )
            }
            if (shape.type === 'text') {
              return <TextNode key={shape.id} shape={shape} selected={selected} interactive={interactive} />
            }
            if (shape.type === 'circle') {
              return <CircleNode key={shape.id} shape={shape} selected={selected} interactive={interactive} />
            }
            return (
              <Rect
                key={shape.id}
                ref={(node) => {
                  if (node) nodes.current.set(shape.id, node)
                  return () => {
                    nodes.current.delete(shape.id)
                  }
                }}
                x={shape.x}
                y={shape.y}
                width={shape.width}
                height={shape.height}
                fill={selected ? theme.shapeFillSelected : theme.shapeFill}
                stroke={selected ? theme.accent : theme.lavender}
                strokeWidth={1.5}
                strokeScaleEnabled={false}
                draggable={tool === 'select' && !spaceHeld}
                onMouseDown={(e) => {
                  if (tool !== 'select' || spaceHeld || e.evt.button !== 0) return
                  usePlanStore.getState().select(shape.id)
                  e.cancelBubble = true
                }}
                onDragMove={(e) => {
                  e.target.position({
                    x: snap(e.target.x(), SNAP_STEP),
                    y: snap(e.target.y(), SNAP_STEP),
                  })
                  setLiveRect(shape.id)
                  trackPointer(e.target.getStage())
                }}
                onDragEnd={(e) => {
                  const store = usePlanStore.getState()
                  store.updateShape(shape.id, { x: e.target.x(), y: e.target.y() })
                  store.setLive(null)
                }}
                onTransform={(e) => {
                  setLiveRect(shape.id)
                  trackPointer(e.target.getStage())
                }}
                onTransformEnd={() => commitTransform(shape.id)}
              />
            )
          })}
          {rectPreview && !isEmptyRect(rectPreview) && (
            <Rect
              {...rectPreview}
              fill={theme.shapeFillSelected}
              stroke={theme.accent}
              strokeWidth={1.5}
              strokeScaleEnabled={false}
              listening={false}
            />
          )}
          {circlePreview && (
            <Circle
              x={circlePreview.center.x}
              y={circlePreview.center.y}
              radius={circlePreview.radius}
              fill={theme.shapeFillSelected}
              stroke={theme.accent}
              strokeWidth={1.5}
              strokeScaleEnabled={false}
              listening={false}
            />
          )}
          {interactive && (selectedShape?.type === 'polygon' || selectedShape?.type === 'wall') && (
            <PointsHandles shape={selectedShape} scale={viewport.scale} />
          )}
          {interactive && selectedShape?.type === 'circle' && (
            <CircleHandle shape={selectedShape} scale={viewport.scale} />
          )}
          <DraftPreview />
          <Transformer
            ref={transformerRef}
            rotateEnabled={false}
            flipEnabled={false}
            keepRatio={false}
            borderStroke={theme.accent}
            borderStrokeWidth={1.5}
            anchorStroke={theme.accent}
            anchorFill={theme.surface}
            anchorSize={9}
            anchorCornerRadius={2}
            // Snap live to the world grid, keeping the edges opposite the dragged anchor fixed
            // (rotation is disabled, so boxes are axis-aligned).
            boundBoxFunc={(oldBox, newBox) => ({
              ...newBox,
              ...snapScreenBox(
                oldBox,
                newBox,
                transformerRef.current?.getActiveAnchor() ?? null,
                usePlanStore.getState().viewport,
                SNAP_STEP,
                MIN_SHAPE_SIZE,
              ),
            })}
          />
        </Layer>
      </Stage>
    </div>
  )
}
