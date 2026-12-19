export interface ClickSample {
  /** Event time in ms. */
  time: number
  /** Screen position in px. */
  x: number
  y: number
}

export const DOUBLE_CLICK_MS = 400
export const DOUBLE_CLICK_PX = 5

/** Two clicks are a double-click only if they are quick AND land on (almost) the same spot. */
export function isDoubleClick(
  previous: ClickSample | null,
  next: ClickSample,
  maxMs: number = DOUBLE_CLICK_MS,
  maxPx: number = DOUBLE_CLICK_PX,
): boolean {
  if (!previous) return false
  const elapsed = next.time - previous.time
  if (elapsed < 0 || elapsed > maxMs) return false
  return Math.hypot(next.x - previous.x, next.y - previous.y) <= maxPx
}

export interface PlacedClick {
  click: ClickSample
  /** The draft point that click placed. */
  point: { x: number; y: number }
  /** Draft length right after it was placed. */
  draftLength: number
}

/**
 * A click is the second half of a double-click only if the previous click is still the one that
 * placed the draft's current last point. Undo, cancel, finish and tool changes all alter the
 * draft, so they make the previous click forgotten.
 */
export function isDoubleClickOnLastPoint(
  previous: PlacedClick | null,
  next: ClickSample,
  draft: readonly { x: number; y: number }[],
): boolean {
  const last = draft[draft.length - 1]
  if (!previous || !last) return false
  if (previous.draftLength !== draft.length) return false
  if (previous.point.x !== last.x || previous.point.y !== last.y) return false
  return isDoubleClick(previous.click, next)
}
