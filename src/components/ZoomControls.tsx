import { keepFocus } from './keepFocus'
import { strings } from '../strings'
import { usePlanStore } from '../store'
import { DEFAULT_VIEWPORT, zoomAt } from '../viewport'

const ZOOM_STEP = 1.25

function zoomAroundCenter(factor: number) {
  const { viewport, setViewport } = usePlanStore.getState()
  setViewport(zoomAt(viewport, { x: window.innerWidth / 2, y: window.innerHeight / 2 }, factor))
}

export function ZoomControls() {
  const setViewport = usePlanStore((s) => s.setViewport)
  const openHelp = usePlanStore((s) => s.openHelp)

  return (
    <div onMouseDown={keepFocus} className="panel zoom-controls" role="group" aria-label={strings.zoomControlsLabel}>
      <button type="button" className="icon-button" aria-label={strings.zoomOut} title={strings.zoomOut} onClick={() => zoomAroundCenter(1 / ZOOM_STEP)}>
        −
      </button>
      <button type="button" className="icon-button" aria-label={strings.zoomIn} title={strings.zoomIn} onClick={() => zoomAroundCenter(ZOOM_STEP)}>
        +
      </button>
      <button type="button" className="icon-button" aria-label={strings.resetView} title={strings.resetView} onClick={() => setViewport(DEFAULT_VIEWPORT)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        </svg>
      </button>
      <button type="button" className="icon-button" aria-label={strings.help} title={`${strings.help} (${strings.shortcuts.help})`} onClick={openHelp}>
        ?
      </button>
    </div>
  )
}
