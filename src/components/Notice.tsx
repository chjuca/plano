import { useEffect } from 'react'
import { usePlanStore } from '../store'
import { strings } from '../strings'

const VISIBLE_MS = 6000

/** Import feedback: success as a status, errors as an alert; auto-dismisses and can be dismissed. */
export function Notice() {
  const notice = usePlanStore((s) => s.notice)

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => usePlanStore.getState().dismissNotice(), VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [notice])

  if (!notice) return null
  return (
    <div className={`notice notice-${notice.kind}`} role={notice.kind === 'error' ? 'alert' : 'status'}>
      <span>{notice.text}</span>
      <button type="button" className="notice-close" aria-label={strings.notices.dismiss} onClick={() => usePlanStore.getState().dismissNotice()}>
        ×
      </button>
    </div>
  )
}
