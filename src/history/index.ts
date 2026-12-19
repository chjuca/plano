/** Undo/redo history over immutable values: stores references, never copies. */
export interface History<T> {
  past: T[]
  present: T
  future: T[]
}

/** Maximum number of undo steps kept (the oldest is dropped). */
export const HISTORY_LIMIT = 100

export function createHistory<T>(present: T): History<T> {
  return { past: [], present, future: [] }
}

/** Record `next` as the new present. Clears the redo stack. A value identical to the present is ignored. */
export function push<T>(h: History<T>, next: T, limit: number = HISTORY_LIMIT): History<T> {
  if (next === h.present) return h
  return { past: [...h.past, h.present].slice(-limit), present: next, future: [] }
}

export function canUndo<T>(h: Pick<History<T>, 'past'>): boolean {
  return h.past.length > 0
}

export function canRedo<T>(h: Pick<History<T>, 'future'>): boolean {
  return h.future.length > 0
}

export function undo<T>(h: History<T>): History<T> {
  const previous = h.past[h.past.length - 1]
  if (previous === undefined) return h
  return { past: h.past.slice(0, -1), present: previous, future: [h.present, ...h.future] }
}

export function redo<T>(h: History<T>): History<T> {
  const [next, ...rest] = h.future
  if (next === undefined) return h
  return { past: [...h.past, h.present], present: next, future: rest }
}
