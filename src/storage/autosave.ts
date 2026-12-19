import type { PlanDocument } from '../model'
import { saveDocument, type KeyValueStorage } from './index'
import type { SaveState } from './status'

export interface AutosaveOptions {
  storage: KeyValueStorage | null
  getDocument: () => PlanDocument
  onStatus: (state: SaveState) => void
  /** Debounce in ms. */
  delay?: number
}

export interface Autosave {
  /** The document changed: schedule a write after `delay` ms of quiet. */
  notify: () => void
  /** Write now if a change is waiting (page hide / unload). */
  flush: () => void
  dispose: () => void
}

export function createAutosave({ storage, getDocument, onStatus, delay = 300 }: AutosaveOptions): Autosave {
  let timer: ReturnType<typeof setTimeout> | null = null

  const write = () => {
    timer = null
    onStatus(saveDocument(storage, getDocument()) ? 'saved' : 'failed')
  }

  return {
    notify: () => {
      if (timer !== null) clearTimeout(timer)
      onStatus('saving')
      timer = setTimeout(write, delay)
    },
    flush: () => {
      if (timer === null) return
      clearTimeout(timer)
      write()
    },
    dispose: () => {
      if (timer !== null) clearTimeout(timer)
      timer = null
    },
  }
}
