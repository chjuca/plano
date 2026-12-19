import { browserStorage, loadDocument } from './storage'
import { createAutosave } from './storage/autosave'
import { usePlanStore } from './store'

/**
 * Loads the saved plan (not an undo step, no save triggered) and then autosaves every document
 * change, flushing when the page is hidden or closed. Call once before the first render.
 */
export function initPersistence(): void {
  const storage = browserStorage()
  usePlanStore.getState().loadDocument(loadDocument(storage))

  const autosave = createAutosave({
    storage,
    getDocument: () => usePlanStore.getState().document,
    onStatus: (state) => usePlanStore.getState().setSaveState(state),
  })
  usePlanStore.subscribe((state, previous) => {
    if (state.document !== previous.document) autosave.notify()
  })
  window.addEventListener('pagehide', autosave.flush)
  window.addEventListener('beforeunload', autosave.flush)
}
