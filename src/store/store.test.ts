import { beforeEach, describe, expect, it } from 'vitest'
import { emptyDocument, usePlanStore } from './index'

const rect = { type: 'rect', x: 1, y: 2, width: 3, height: 4 } as const

beforeEach(() => {
  usePlanStore.setState({
    document: emptyDocument(),
    selectedId: null,
    tool: 'select',
    live: null,
    draft: [],
    helpOpen: false,
  })
})

describe('plan store', () => {
  it('adds a shape with a generated id and returns it', () => {
    const id = usePlanStore.getState().addShape(rect)
    const { shapes } = usePlanStore.getState().document
    expect(id).toMatch(/^[0-9a-f-]{36}$/)
    expect(shapes).toEqual([{ ...rect, id }])
  })
  it('gives each shape a unique id', () => {
    const a = usePlanStore.getState().addShape(rect)
    const b = usePlanStore.getState().addShape(rect)
    expect(a).not.toBe(b)
  })
  it('selects and deselects', () => {
    const id = usePlanStore.getState().addShape(rect)
    usePlanStore.getState().select(id)
    expect(usePlanStore.getState().selectedId).toBe(id)
    usePlanStore.getState().select(null)
    expect(usePlanStore.getState().selectedId).toBeNull()
  })
  it('updates only the targeted shape, immutably', () => {
    const a = usePlanStore.getState().addShape(rect)
    const b = usePlanStore.getState().addShape(rect)
    const before = usePlanStore.getState().document
    usePlanStore.getState().updateShape(a, { width: 10, x: -1 })
    const after = usePlanStore.getState().document
    expect(after).not.toBe(before)
    expect(after.shapes.find((s) => s.id === a)).toMatchObject({ width: 10, x: -1, height: 4 })
    expect(after.shapes.find((s) => s.id === b)).toEqual(before.shapes[1])
  })
  it('removes a shape', () => {
    const a = usePlanStore.getState().addShape(rect)
    const b = usePlanStore.getState().addShape(rect)
    usePlanStore.getState().removeShape(a)
    expect(usePlanStore.getState().document.shapes.map((s) => s.id)).toEqual([b])
  })
  it('clears the selection when the selected shape is removed', () => {
    const id = usePlanStore.getState().addShape(rect)
    usePlanStore.getState().select(id)
    usePlanStore.getState().removeShape(id)
    expect(usePlanStore.getState().selectedId).toBeNull()
  })
  it('keeps the selection when another shape is removed', () => {
    const a = usePlanStore.getState().addShape(rect)
    const b = usePlanStore.getState().addShape(rect)
    usePlanStore.getState().select(a)
    usePlanStore.getState().removeShape(b)
    expect(usePlanStore.getState().selectedId).toBe(a)
  })
  it('sets the tool', () => {
    usePlanStore.getState().setTool('rect')
    expect(usePlanStore.getState().tool).toBe('rect')
  })
  it('sets the viewport', () => {
    const vp = { scale: 100, offsetX: 5, offsetY: 6 }
    usePlanStore.getState().setViewport(vp)
    expect(usePlanStore.getState().viewport).toEqual(vp)
  })
  it('keeps live geometry out of the document', () => {
    const before = usePlanStore.getState().document
    usePlanStore.getState().setLive({ type: 'rect', x: 0, y: 0, width: 1, height: 1 })
    expect(usePlanStore.getState().live).toEqual({ type: 'rect', x: 0, y: 0, width: 1, height: 1 })
    expect(usePlanStore.getState().document).toBe(before)
    usePlanStore.getState().setLive(null)
    expect(usePlanStore.getState().live).toBeNull()
  })

  describe('polygons', () => {
    const tri = [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }]
    const place = (pts: { x: number; y: number }[]) => pts.forEach((p) => usePlanStore.getState().addDraftPoint(p))

    it('stores a polygon shape and patches its points', () => {
      const id = usePlanStore.getState().addShape({ type: 'polygon', points: tri })
      usePlanStore.getState().updateShape(id, { points: [...tri, { x: 0, y: 2 }] })
      const shape = usePlanStore.getState().document.shapes[0]
      expect(shape?.type === 'polygon' && shape.points.length).toBe(4)
    })
    it('collects draft points, ignoring a repeat of the last or first', () => {
      usePlanStore.getState().setTool('polygon')
      place([tri[0]!, tri[0]!, tri[1]!, tri[1]!, tri[0]!])
      expect(usePlanStore.getState().draft).toEqual([tri[0], tri[1]])
    })
    it('undoes the last point and cancels the draft', () => {
      place(tri)
      usePlanStore.getState().undoDraftPoint()
      expect(usePlanStore.getState().draft).toEqual([tri[0], tri[1]])
      usePlanStore.getState().cancelDraft()
      expect(usePlanStore.getState().draft).toEqual([])
    })
    it('does not close with fewer than three points', () => {
      place(tri.slice(0, 2))
      expect(usePlanStore.getState().finishPolygon()).toBeNull()
      expect(usePlanStore.getState().document.shapes).toHaveLength(0)
      expect(usePlanStore.getState().draft).toHaveLength(2)
    })
    it('closes with one document change, selects it and returns to Select', () => {
      usePlanStore.getState().setTool('polygon')
      place(tri)
      let documentChanges = 0
      const unsub = usePlanStore.subscribe((s, prev) => {
        if (s.document !== prev.document) documentChanges++
      })
      const id = usePlanStore.getState().finishPolygon()
      unsub()
      const state = usePlanStore.getState()
      expect(documentChanges).toBe(1)
      expect(state.document.shapes).toEqual([{ id, type: 'polygon', points: tri }])
      expect(state.selectedId).toBe(id)
      expect(state.tool).toBe('select')
      expect(state.draft).toEqual([])
    })
    it('switching tool cancels the draft, keeping it for the same tool', () => {
      usePlanStore.getState().setTool('polygon')
      place(tri)
      usePlanStore.getState().setTool('polygon')
      expect(usePlanStore.getState().draft).toHaveLength(3)
      usePlanStore.getState().setTool('select')
      expect(usePlanStore.getState().draft).toEqual([])
    })
    it('holds live polygon geometry outside the document', () => {
      const before = usePlanStore.getState().document
      usePlanStore.getState().setLive({ type: 'polygon', points: tri })
      expect(usePlanStore.getState().live).toEqual({ type: 'polygon', points: tri })
      expect(usePlanStore.getState().document).toBe(before)
    })
  })

  describe('circles', () => {
    it('stores a circle and patches its radius and centre', () => {
      const id = usePlanStore.getState().addShape({ type: 'circle', cx: 1, cy: 2, radius: 1.5 })
      usePlanStore.getState().updateShape(id, { radius: 3, cx: 2 })
      expect(usePlanStore.getState().document.shapes[0]).toEqual({ id, type: 'circle', cx: 2, cy: 2, radius: 3 })
    })
    it('removing the selected circle clears the selection', () => {
      const id = usePlanStore.getState().addShape({ type: 'circle', cx: 0, cy: 0, radius: 1 })
      usePlanStore.getState().select(id)
      usePlanStore.getState().removeShape(id)
      expect(usePlanStore.getState().selectedId).toBeNull()
    })
    it('holds live circle geometry', () => {
      usePlanStore.getState().setLive({ type: 'circle', cx: 0, cy: 0, radius: 2 })
      expect(usePlanStore.getState().live).toEqual({ type: 'circle', cx: 0, cy: 0, radius: 2 })
    })
  })

  it('opens and closes help', () => {
    usePlanStore.getState().openHelp()
    expect(usePlanStore.getState().helpOpen).toBe(true)
    usePlanStore.getState().closeHelp()
    expect(usePlanStore.getState().helpOpen).toBe(false)
  })
})
