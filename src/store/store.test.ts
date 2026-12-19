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
    activeVertex: null,
    textEdit: null,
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
      expect(usePlanStore.getState().finishDraft()).toBeNull()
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
      const id = usePlanStore.getState().finishDraft()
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

  describe('walls', () => {
    const a = { x: 0, y: 0 }
    const b = { x: 4, y: 0 }
    const c = { x: 4, y: 3 }
    const place = (pts: { x: number; y: number }[]) => pts.forEach((p) => usePlanStore.getState().addDraftPoint(p))

    it('finishes with 2 distinct points, with the default thickness, in one document change', () => {
      usePlanStore.getState().setTool('wall')
      place([a, b])
      let changes = 0
      const unsub = usePlanStore.subscribe((s, prev) => {
        if (s.document !== prev.document) changes++
      })
      const id = usePlanStore.getState().finishDraft()
      unsub()
      const state = usePlanStore.getState()
      expect(changes).toBe(1)
      expect(state.document.shapes).toEqual([{ id, type: 'wall', points: [a, b], thickness: 0.2 }])
      expect(state.selectedId).toBe(id)
      expect(state.tool).toBe('select')
    })
    it('does not finish with one point', () => {
      usePlanStore.getState().setTool('wall')
      place([a])
      expect(usePlanStore.getState().finishDraft()).toBeNull()
      expect(usePlanStore.getState().document.shapes).toHaveLength(0)
    })
    it('lets the wall come back to its first point but ignores a repeat of the last', () => {
      usePlanStore.getState().setTool('wall')
      place([a, b, b, c, a])
      expect(usePlanStore.getState().draft).toEqual([a, b, c, a])
    })
    it('switching tool cancels a wall draft', () => {
      usePlanStore.getState().setTool('wall')
      place([a, b])
      usePlanStore.getState().setTool('select')
      expect(usePlanStore.getState().draft).toEqual([])
    })
  })

  describe('vertex editing', () => {
    const tri = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }]
    const setup = (type: 'polygon' | 'wall') => {
      const id =
        type === 'polygon'
          ? usePlanStore.getState().addShape({ type: 'polygon', points: tri })
          : usePlanStore.getState().addShape({ type: 'wall', points: tri, thickness: 0.2 })
      usePlanStore.getState().select(id)
      return id
    }
    const points = () => {
      const sh = usePlanStore.getState().document.shapes[0]
      return sh && 'points' in sh ? sh.points : []
    }

    it('inserts a vertex at the edge midpoint with one document change and activates it', () => {
      const id = setup('polygon')
      let changes = 0
      const unsub = usePlanStore.subscribe((s, prev) => {
        if (s.document !== prev.document) changes++
      })
      usePlanStore.getState().insertVertex(id, 0)
      unsub()
      expect(changes).toBe(1)
      expect(points()).toEqual([{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }])
      expect(usePlanStore.getState().activeVertex).toBe(1)
    })
    it('has no closing edge on a wall', () => {
      const id = setup('wall')
      usePlanStore.getState().insertVertex(id, 2)
      expect(points()).toHaveLength(3)
      expect(usePlanStore.getState().activeVertex).toBeNull()
    })
    it('removes the active vertex and clears it', () => {
      const id = setup('polygon')
      usePlanStore.getState().insertVertex(id, 0)
      expect(usePlanStore.getState().removeActiveVertex()).toBe(true)
      expect(points()).toEqual(tri)
      expect(usePlanStore.getState().activeVertex).toBeNull()
    })
    it('does nothing at the minimum (polygon 3, wall 2)', () => {
      setup('polygon')
      usePlanStore.getState().setActiveVertex(0)
      expect(usePlanStore.getState().removeActiveVertex()).toBe(false)
      expect(points()).toHaveLength(3)
      expect(usePlanStore.getState().activeVertex).toBe(0)

      usePlanStore.setState({ document: emptyDocument() })
      const w = usePlanStore.getState().addShape({
        type: 'wall',
        points: [{ x: 0, y: 0 }, { x: 2, y: 0 }],
        thickness: 0.2,
      })
      usePlanStore.getState().select(w)
      usePlanStore.getState().setActiveVertex(1)
      expect(usePlanStore.getState().removeActiveVertex()).toBe(false)
    })
    it('allows removing from a wall of 3 points', () => {
      setup('wall')
      usePlanStore.getState().setActiveVertex(1)
      expect(usePlanStore.getState().removeActiveVertex()).toBe(true)
      expect(points()).toEqual([tri[0], tri[2]])
    })
    it('clears the active vertex when the selection or tool changes or the shape is removed', () => {
      const id = setup('polygon')
      usePlanStore.getState().setActiveVertex(1)
      usePlanStore.getState().select(null)
      expect(usePlanStore.getState().activeVertex).toBeNull()

      usePlanStore.getState().select(id)
      usePlanStore.getState().setActiveVertex(1)
      usePlanStore.getState().setTool('rect')
      expect(usePlanStore.getState().activeVertex).toBeNull()

      usePlanStore.getState().select(id)
      usePlanStore.getState().setActiveVertex(2)
      usePlanStore.getState().removeShape(id)
      expect(usePlanStore.getState().activeVertex).toBeNull()
    })
    it('ignores removeActiveVertex without an active vertex', () => {
      setup('polygon')
      expect(usePlanStore.getState().removeActiveVertex()).toBe(false)
    })
  })

  describe('text editing', () => {
    it('creates a text on commit: one change, selected, back to Select', () => {
      usePlanStore.getState().setTool('text')
      usePlanStore.getState().beginTextEdit({ id: null, x: 2, y: 3, initial: null })
      let changes = 0
      const unsub = usePlanStore.subscribe((s, prev) => {
        if (s.document !== prev.document) changes++
      })
      usePlanStore.getState().finishTextEdit('  Bedroom ', 'commit')
      unsub()
      const state = usePlanStore.getState()
      expect(changes).toBe(1)
      expect(state.document.shapes).toEqual([
        { id: state.selectedId, type: 'text', x: 2, y: 3, text: 'Bedroom', size: 0.4 },
      ])
      expect(state.tool).toBe('select')
      expect(state.textEdit).toBeNull()
    })
    it('creates nothing on Escape or an empty value, and closes the editor', () => {
      usePlanStore.getState().setTool('text')
      usePlanStore.getState().beginTextEdit({ id: null, x: 0, y: 0, initial: null })
      usePlanStore.getState().finishTextEdit('abc', 'escape')
      expect(usePlanStore.getState().document.shapes).toHaveLength(0)
      expect(usePlanStore.getState().textEdit).toBeNull()
      usePlanStore.getState().beginTextEdit({ id: null, x: 0, y: 0, initial: null })
      usePlanStore.getState().finishTextEdit('   ', 'commit')
      expect(usePlanStore.getState().document.shapes).toHaveLength(0)
      expect(usePlanStore.getState().tool).toBe('text')
    })
    it('updates an existing text once, and not at all when unchanged or emptied', () => {
      const id = usePlanStore.getState().addShape({ type: 'text', x: 0, y: 0, text: 'Old', size: 0.4 })
      const edit = { id, x: 0, y: 0, initial: 'Old' }
      let changes = 0
      const unsub = usePlanStore.subscribe((s, prev) => {
        if (s.document !== prev.document) changes++
      })
      usePlanStore.getState().beginTextEdit(edit)
      usePlanStore.getState().finishTextEdit('Old', 'commit')
      usePlanStore.getState().beginTextEdit(edit)
      usePlanStore.getState().finishTextEdit('', 'commit')
      expect(changes).toBe(0)
      usePlanStore.getState().beginTextEdit(edit)
      usePlanStore.getState().finishTextEdit('New', 'commit')
      unsub()
      expect(changes).toBe(1)
      expect(usePlanStore.getState().document.shapes[0]).toMatchObject({ text: 'New' })
    })
    it('ignores finishTextEdit without an editor open', () => {
      usePlanStore.getState().finishTextEdit('x', 'commit')
      expect(usePlanStore.getState().document.shapes).toHaveLength(0)
    })
  })
})
