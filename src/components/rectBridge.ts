import type Konva from 'konva'
import { MIN_SHAPE_SIZE, SNAP_STEP, rectFromNodeAttrs } from '../geometry'
import { usePlanStore } from '../store'

/**
 * Connects rectangle nodes with the canvas' Transformer: it keeps the Konva node of each rect
 * (the Transformer attaches to one) and turns a transformed node into a snapped rect in meters.
 */
export interface RectBridge {
  /** Remember a node; returns the function that forgets it. */
  register(id: string, node: Konva.Rect): () => void
  get(id: string): Konva.Rect | undefined
  /** Publish the node's current snapped rect as the live geometry (status bar). */
  setLive(id: string): void
  /** Write the transformed node back as meters (scale reset to 1) in one document change. */
  commit(id: string): void
}

export function createRectBridge(): RectBridge {
  const nodes = new Map<string, Konva.Rect>()

  const snappedRect = (id: string) => {
    const node = nodes.get(id)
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

  return {
    register: (id, node) => {
      nodes.set(id, node)
      return () => {
        nodes.delete(id)
      }
    },
    get: (id) => nodes.get(id),
    setLive: (id) => {
      const rect = snappedRect(id)
      usePlanStore.getState().setLive(rect ? { type: 'rect', ...rect } : null)
    },
    commit: (id) => {
      const node = nodes.get(id)
      const snapped = snappedRect(id)
      if (!node || !snapped) return
      node.scale({ x: 1, y: 1 })
      node.setAttrs(snapped)
      const store = usePlanStore.getState()
      store.updateShape(id, snapped)
      store.setLive(null)
    },
  }
}
