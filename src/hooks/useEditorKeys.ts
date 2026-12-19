import { useEffect, useState } from 'react'
import {
  isActivatableTarget,
  isPanKey,
  isTypingTarget,
  resolveKey,
  resolveModifiedKey,
  type KeyState,
  type KeyTarget,
} from '../input/keys'
import { usePlanStore } from '../store'

const NO_TARGET: KeyTarget = { tagName: 'BODY', isContentEditable: false }

function keyTarget(target: EventTarget | null): KeyTarget {
  return target instanceof HTMLElement ? target : NO_TARGET
}

/**
 * Global editor shortcuts (tools, delete, escape, polygon keys, help, space-to-pan).
 * Returns whether Space is currently held. Ignored while typing in a field or while the
 * help dialog is open.
 */
export function useEditorKeys(onEscape: () => void): boolean {
  const [spaceHeld, setSpaceHeld] = useState(false)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = keyTarget(e.target)
      const store = usePlanStore.getState()
      const dialogOpen = store.helpOpen || store.clearConfirmOpen || store.exportMenuOpen
      if (isTypingTarget(target) || dialogOpen) return

      if (e.code === 'Space') {
        if (isPanKey(e.code, target)) {
          e.preventDefault()
          setSpaceHeld(true)
        }
        return // on a focused button Space is left to the browser
      }
      const keyState: KeyState = {
        dialogOpen,
        tool: store.tool,
        drawing: store.draft.length > 0,
        hasSelection: store.selectedId !== null,
        activeVertex: store.activeVertex !== null,
      }
      let action
      if (e.ctrlKey || e.metaKey) {
        action = resolveModifiedKey(e.key, { mod: true, shift: e.shiftKey, alt: e.altKey }, keyState)
      } else {
        if (e.altKey) return
        if (e.key === 'Enter' && isActivatableTarget(target)) return
        action = resolveKey(e.key, keyState)
      }
      switch (action.type) {
        case 'setTool':
          store.setTool(action.tool)
          break
        case 'escape':
          onEscape()
          store.cancelDraft()
          store.select(null)
          break
        case 'finishDraft':
          e.preventDefault()
          store.finishDraft()
          break
        case 'removeVertex':
          e.preventDefault()
          store.removeActiveVertex()
          break
        case 'clearVertex':
          store.setActiveVertex(null)
          break
        case 'undoPoint':
          e.preventDefault()
          store.undoDraftPoint()
          break
        case 'deleteSelected':
          if (store.selectedId) {
            e.preventDefault()
            store.removeShape(store.selectedId)
          }
          break
        case 'undo':
          e.preventDefault()
          store.undo()
          break
        case 'redo':
          e.preventDefault()
          store.redo()
          break
        case 'openHelp':
          store.openHelp()
          break
        case 'none':
          break
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return
      if (isPanKey(e.code, keyTarget(e.target))) e.preventDefault()
      setSpaceHeld(false)
    }
    const onBlur = () => setSpaceHeld(false)

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [onEscape])

  return spaceHeld
}
