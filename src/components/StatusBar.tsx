import { measureDraft } from '../geometry'
import { definitionOf } from '../shapes'
import { saveLabel } from '../storage/status'
import { strings } from '../strings'
import { usePlanStore } from '../store'
import { zoomPercent } from '../viewport'

const fmt = (n: number) => n.toFixed(2)
const { status, units } = strings

function Item({ label, value }: { label: string; value: string }) {
  return (
    <span>
      {label}
      <strong>{value}</strong>
    </span>
  )
}

export function StatusBar() {
  const pointer = usePlanStore((s) => s.pointer)
  const viewport = usePlanStore((s) => s.viewport)
  const draft = usePlanStore((s) => s.draft)
  const tool = usePlanStore((s) => s.tool)
  const saveState = usePlanStore((s) => s.saveState)
  const live = usePlanStore((s) => s.live)
  const selected = usePlanStore((s) => s.document.shapes.find((sh) => sh.id === s.selectedId))

  const geometry = live ?? selected ?? null
  const draftInfo = draft.length > 0 ? measureDraft(draft) : null

  return (
    <div className="status-bar" role="status" aria-label={strings.statusBarLabel}>
      <Item
        label={status.pointer}
        value={pointer ? `${fmt(pointer.x)}, ${fmt(pointer.y)} ${units.meters}` : status.noPointer}
      />
      <Item label={status.zoom} value={`${zoomPercent(viewport)}%`} />
      {draftInfo ? (
        <>
          <Item label={status.points} value={String(draftInfo.vertices)} />
          <Item label={status.length} value={`${fmt(draftInfo.length)} ${units.meters}`} />
          {tool === 'polygon' && draftInfo.area !== null && (
            <Item label={status.area} value={`${fmt(draftInfo.area)} ${units.squareMeters}`} />
          )}
        </>
      ) : (
        geometry &&
        definitionOf(geometry)
          .statusItems(geometry)
          .map((cell) => <Item key={cell.label} label={cell.label} value={cell.value} />)
      )}
      <span
        className={saveState === 'failed' ? 'save-status save-status-failed' : 'save-status'}
        aria-live="polite"
        title={saveLabel(saveState).title}
      >
        {saveLabel(saveState).text}
      </span>
    </div>
  )
}
