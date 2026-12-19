import { useId } from 'react'
import { usePlanStore } from '../store'
import { strings } from '../strings'
import { ModalDialog } from './ModalDialog'

const { clearDialog } = strings

/** Confirmation before clearing the plan (the clear is one undo step). */
export function ClearDialog() {
  const open = usePlanStore((s) => s.clearConfirmOpen)
  const titleId = useId()
  if (!open) return null

  const close = () => usePlanStore.getState().closeClearConfirm()
  const confirm = () => {
    const store = usePlanStore.getState()
    store.clearPlan()
    store.closeClearConfirm()
  }

  return (
    <ModalDialog role="alertdialog" titleId={titleId} onEscape={close}>
      <h2 id={titleId} className="dialog-title">
        {clearDialog.title}
      </h2>
      <div className="dialog-body">
        <p>{clearDialog.body}</p>
      </div>
      <div className="dialog-actions dialog-actions-end">
        <button type="button" className="secondary-button" data-autofocus onClick={close}>
          {clearDialog.cancel}
        </button>
        <button type="button" className="danger-button" onClick={confirm}>
          {clearDialog.confirm}
        </button>
      </div>
    </ModalDialog>
  )
}
