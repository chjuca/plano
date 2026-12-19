import { useEffect, useId, useRef, type ChangeEvent, type KeyboardEvent } from 'react'
import { downloadBlob } from '../export/download'
import {
  exportFileName,
  importMessage,
  interpretImport,
  isTooLarge,
  pngDimensions,
  serializePlan,
  svgSize,
  toSvg,
  type ExportKind,
} from '../export'
import { svgToPngBlob } from '../export/png'
import { usePlanStore } from '../store'
import { strings } from '../strings'

const { export: labels } = strings

export function ExportMenu() {
  const open = usePlanStore((s) => s.exportMenuOpen)
  const hasShapes = usePlanStore((s) => s.document.shapes.length > 0)
  const menuId = useId()
  const wrapRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const setOpen = (value: boolean) => usePlanStore.getState().setExportMenuOpen(value)
  const close = (returnFocus: boolean) => {
    setOpen(false)
    if (returnFocus) buttonRef.current?.focus()
  }
  const items = () =>
    Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ?? [])

  // Opening puts focus on the first enabled item.
  useEffect(() => {
    if (open) items()[0]?.focus()
  }, [open])

  // Clicking outside closes the menu.
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (e.target instanceof Node && !wrapRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const onButtonKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' && !open) {
      e.preventDefault()
      setOpen(true)
    }
  }

  const onMenuKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const list = items()
    const index = list.indexOf(document.activeElement as HTMLElement)
    const focusAt = (i: number) => {
      e.preventDefault()
      list[(i + list.length) % list.length]?.focus()
    }
    switch (e.key) {
      case 'ArrowDown':
        focusAt(index + 1)
        break
      case 'ArrowUp':
        focusAt(index < 0 ? list.length - 1 : index - 1)
        break
      case 'Home':
        focusAt(0)
        break
      case 'End':
        focusAt(list.length - 1)
        break
      case 'Escape':
        e.preventDefault()
        e.stopPropagation()
        close(true)
        break
      case 'Tab':
        close(false)
        break
    }
  }

  const exportAs = async (kind: ExportKind) => {
    close(true)
    const store = usePlanStore.getState()
    const doc = store.document
    const name = exportFileName(kind, new Date())
    try {
      if (kind === 'json') {
        downloadBlob(new Blob([serializePlan(doc)], { type: 'application/json' }), name)
      } else if (kind === 'svg') {
        downloadBlob(new Blob([toSvg(doc)], { type: 'image/svg+xml' }), name)
      } else {
        const { width, height } = pngDimensions(svgSize(doc))
        downloadBlob(await svgToPngBlob(toSvg(doc), width, height), name)
      }
    } catch {
      store.showNotice('error', strings.notices.exportFailed)
    }
  }

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // allow choosing the same file again
    if (!file) return
    const store = usePlanStore.getState()
    const result = isTooLarge(file.size)
      ? ({ ok: false, reason: 'too-large' } as const)
      : interpretImport(await file.text())
    if (result.ok) store.importPlan(result.document)
    const message = importMessage(result)
    store.showNotice(message.kind, message.text)
  }

  return (
    <div ref={wrapRef} className="menu-wrap">
      <button
        ref={buttonRef}
        type="button"
        className="icon-button"
        aria-label={labels.button}
        title={labels.button}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(!open)}
        onKeyDown={onButtonKeyDown}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 4v11M7 10l5 5 5-5M5 19h14" />
        </svg>
      </button>
      {open && (
        <div ref={menuRef} id={menuId} className="menu" role="menu" aria-label={labels.menuLabel} onKeyDown={onMenuKeyDown}>
          <button type="button" role="menuitem" disabled={!hasShapes} onClick={() => void exportAs('png')}>
            {labels.png}
          </button>
          <button type="button" role="menuitem" disabled={!hasShapes} onClick={() => void exportAs('svg')}>
            {labels.svg}
          </button>
          <button type="button" role="menuitem" disabled={!hasShapes} onClick={() => void exportAs('json')}>
            {labels.json}
          </button>
          <div role="separator" className="menu-separator" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close(true)
              fileRef.current?.click()
            }}
          >
            {labels.import}
          </button>
        </div>
      )}
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label={labels.fileInputLabel}
        onChange={(e) => void onFile(e)}
      />
    </div>
  )
}
