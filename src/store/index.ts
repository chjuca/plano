import { create } from 'zustand'
import { appendDraftPoint, canClosePolygon } from '../geometry'
import type { PlanDocument, Point, Shape, ShapeGeometry, Tool } from '../model'
import { DEFAULT_VIEWPORT, type Viewport } from '../viewport'

export type NewShape = ShapeGeometry

/** Fields of a shape that may be patched (never `id` or `type`). */
export type ShapePatch =
  | { x?: number; y?: number; width?: number; height?: number }
  | { points?: Point[] }
  | { cx?: number; cy?: number; radius?: number }

export interface PlanState {
  document: PlanDocument
  selectedId: string | null
  tool: Tool
  viewport: Viewport
  /** Pointer position in meters (transient UI state, not part of the document). */
  pointer: Point | null
  /**
   * Geometry (meters, snapped) of the shape being drawn, moved or resized. Transient: the
   * document only changes once per gesture, on release.
   */
  live: ShapeGeometry | null
  /** Vertices placed so far while drawing a polygon (empty when not drawing one). */
  draft: Point[]
  /** The help/tutorial dialog is open. */
  helpOpen: boolean
  /** Adds a shape with a fresh id and returns that id. */
  addShape: (shape: NewShape) => string
  updateShape: (id: string, patch: ShapePatch) => void
  removeShape: (id: string) => void
  select: (id: string | null) => void
  /** Switching tool cancels an in-progress polygon. */
  setTool: (tool: Tool) => void
  setViewport: (viewport: Viewport) => void
  setPointer: (pointer: Point | null) => void
  setLive: (live: ShapeGeometry | null) => void
  addDraftPoint: (point: Point) => void
  undoDraftPoint: () => void
  cancelDraft: () => void
  /** Closes the polygon draft into a shape (one document change). Returns its id, or null if it cannot close yet. */
  finishPolygon: () => string | null
  openHelp: () => void
  closeHelp: () => void
}

export const emptyDocument = (): PlanDocument => ({ version: 1, shapes: [] })

export const usePlanStore = create<PlanState>((set, get) => ({
  document: emptyDocument(),
  selectedId: null,
  tool: 'select',
  viewport: DEFAULT_VIEWPORT,
  pointer: null,
  live: null,
  draft: [],
  helpOpen: false,

  addShape: (shape) => {
    const id = crypto.randomUUID()
    const created = { ...shape, id } as Shape
    set((s) => ({ document: { ...s.document, shapes: [...s.document.shapes, created] } }))
    return id
  },

  updateShape: (id, patch) =>
    set((s) => ({
      document: {
        ...s.document,
        shapes: s.document.shapes.map((sh) => (sh.id === id ? ({ ...sh, ...patch } as Shape) : sh)),
      },
    })),

  removeShape: (id) =>
    set((s) => ({
      document: { ...s.document, shapes: s.document.shapes.filter((sh) => sh.id !== id) },
      selectedId: s.selectedId === id ? null : s.selectedId,
    })),

  select: (id) => set({ selectedId: id }),
  setTool: (tool) => set((s) => ({ tool, draft: tool === s.tool ? s.draft : [], live: null })),
  setViewport: (viewport) => set({ viewport }),
  setPointer: (pointer) => set({ pointer }),
  setLive: (live) => set({ live }),

  addDraftPoint: (point) => set((s) => ({ draft: appendDraftPoint(s.draft, point) })),
  undoDraftPoint: () => set((s) => ({ draft: s.draft.slice(0, -1) })),
  cancelDraft: () => set({ draft: [] }),

  finishPolygon: () => {
    const { draft, addShape } = get()
    if (!canClosePolygon(draft)) return null
    const id = addShape({ type: 'polygon', points: draft })
    set({ selectedId: id, tool: 'select', draft: [], live: null })
    return id
  },

  openHelp: () => set({ helpOpen: true }),
  closeHelp: () => set({ helpOpen: false }),
}))
