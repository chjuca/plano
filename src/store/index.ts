import { create } from 'zustand'
import {
  SNAP_STEP,
  appendDraftPoint,
  canFinishDraft,
  insertVertexAtEdge,
  removeVertexAt,
  resolveTextEdit,
} from '../geometry'
import {
  DEFAULT_TEXT_SIZE,
  DEFAULT_WALL_THICKNESS,
  MIN_POINTS,
  type PlanDocument,
  type Point,
  type PointsShape,
  type Shape,
  type ShapeGeometry,
  type Tool,
} from '../model'
import { DEFAULT_VIEWPORT, type Viewport } from '../viewport'

export type NewShape = ShapeGeometry

/** Fields of a shape that may be patched (never `id` or `type`). */
export type ShapePatch =
  | { x?: number; y?: number; width?: number; height?: number }
  | { points?: Point[] }
  | { cx?: number; cy?: number; radius?: number }
  | { points?: Point[]; thickness?: number }
  | { x?: number; y?: number; text?: string; size?: number }

/** An inline text edit in progress: creating a label (`id` null) or editing an existing one. */
export interface TextEdit {
  id: string | null
  x: number
  y: number
  /** Current text when editing an existing label, null when creating one. */
  initial: string | null
}

const isPointsShape = (s: Shape | undefined): s is PointsShape => s?.type === 'polygon' || s?.type === 'wall'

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
  /** Points placed so far while drawing a polygon or wall (empty when not drawing one). */
  draft: Point[]
  /** Index of the clicked/dragged vertex of the selected polygon or wall, if any. */
  activeVertex: number | null
  /** Inline text editor state (transient). */
  textEdit: TextEdit | null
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
  /**
   * Turns the draft into a polygon (Polygon tool) or wall (Wall tool) with one document change.
   * Returns its id, or null when there are not enough distinct points yet.
   */
  finishDraft: () => string | null
  setActiveVertex: (index: number | null) => void
  /** Inserts a vertex at the snapped midpoint of an edge of a polygon/wall (one document change) and activates it. */
  insertVertex: (id: string, edge: number) => void
  /** Removes the active vertex if the shape keeps its minimum. Returns whether it did. */
  removeActiveVertex: () => boolean
  beginTextEdit: (edit: TextEdit) => void
  /** Ends the inline edit: commit applies it (create or update), escape cancels. */
  finishTextEdit: (value: string, trigger: 'commit' | 'escape') => void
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
  activeVertex: null,
  textEdit: null,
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
      activeVertex: s.selectedId === id ? null : s.activeVertex,
    })),

  select: (id) => set({ selectedId: id, activeVertex: null }),
  setTool: (tool) =>
    set((s) => ({
      tool,
      draft: tool === s.tool ? s.draft : [],
      activeVertex: tool === s.tool ? s.activeVertex : null,
      textEdit: tool === s.tool ? s.textEdit : null,
      live: null,
    })),
  setViewport: (viewport) => set({ viewport }),
  setPointer: (pointer) => set({ pointer }),
  setLive: (live) => set({ live }),

  addDraftPoint: (point) =>
    set((s) => ({ draft: appendDraftPoint(s.draft, point, s.tool === 'wall') })),
  undoDraftPoint: () => set((s) => ({ draft: s.draft.slice(0, -1) })),
  cancelDraft: () => set({ draft: [] }),

  finishDraft: () => {
    const { draft, tool, addShape } = get()
    if (tool !== 'polygon' && tool !== 'wall') return null
    if (!canFinishDraft(tool, draft)) return null
    const id =
      tool === 'wall'
        ? addShape({ type: 'wall', points: draft, thickness: DEFAULT_WALL_THICKNESS })
        : addShape({ type: 'polygon', points: draft })
    set({ selectedId: id, tool: 'select', draft: [], live: null, activeVertex: null })
    return id
  },

  setActiveVertex: (index) => set({ activeVertex: index }),

  insertVertex: (id, edge) => {
    const shape = get().document.shapes.find((sh) => sh.id === id)
    if (!isPointsShape(shape)) return
    const result = insertVertexAtEdge(shape.points, edge, shape.type === 'polygon', SNAP_STEP)
    if (!result) return
    get().updateShape(id, { points: result.points })
    set({ activeVertex: result.index })
  },

  removeActiveVertex: () => {
    const { selectedId, activeVertex, document } = get()
    const shape = document.shapes.find((sh) => sh.id === selectedId)
    if (!isPointsShape(shape) || activeVertex === null) return false
    const points = removeVertexAt(shape.points, activeVertex, MIN_POINTS[shape.type])
    if (!points) return false
    get().updateShape(shape.id, { points })
    set({ activeVertex: null })
    return true
  },

  beginTextEdit: (edit) => set({ textEdit: edit }),

  finishTextEdit: (value, trigger) => {
    const edit = get().textEdit
    if (!edit) return
    set({ textEdit: null })
    const outcome = resolveTextEdit(value, trigger, edit.initial)
    if (outcome.type !== 'commit') return
    if (edit.id !== null) {
      get().updateShape(edit.id, { text: outcome.text })
      return
    }
    const id = get().addShape({ type: 'text', x: edit.x, y: edit.y, text: outcome.text, size: DEFAULT_TEXT_SIZE })
    set({ selectedId: id, tool: 'select', activeVertex: null })
  },

  openHelp: () => set({ helpOpen: true }),
  closeHelp: () => set({ helpOpen: false }),
}))
