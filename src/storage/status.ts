import { strings } from '../strings'

export type SaveState = 'saved' | 'saving' | 'failed'

export interface SaveLabel {
  text: string
  /** Tooltip explaining the state, when it needs one. */
  title: string | undefined
}

/** Status-bar label for the autosave state. */
export function saveLabel(state: SaveState): SaveLabel {
  const { save } = strings
  switch (state) {
    case 'saved':
      return { text: save.saved, title: undefined }
    case 'saving':
      return { text: save.saving, title: undefined }
    case 'failed':
      return { text: save.failed, title: save.failedTitle }
  }
}
