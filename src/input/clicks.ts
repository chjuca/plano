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
