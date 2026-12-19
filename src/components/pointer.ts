import type Konva from 'konva'
import { usePlanStore } from '../store'
import { screenToWorld } from '../viewport'

/** Konva stops firing stage mousemove while a node/anchor is dragged, so track it from drag handlers. */
export function trackPointer(stage: Konva.Stage | null | undefined): void {
  const pos = stage?.getPointerPosition()
  if (!pos) return
  const store = usePlanStore.getState()
  store.setPointer(screenToWorld(store.viewport, pos))
}
