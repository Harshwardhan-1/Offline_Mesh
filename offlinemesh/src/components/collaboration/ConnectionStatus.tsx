import { Check, CloudOff, LoaderCircle, TriangleAlert } from 'lucide-react'
import type { SaveStatus } from '../../types/document'

interface ConnectionStatusProps { saveStatus: SaveStatus; storageMessage?: string }

export function ConnectionStatus({ saveStatus, storageMessage }: ConnectionStatusProps) {
  const saveLabel = saveStatus === 'saving' ? 'Saving' : saveStatus === 'error' ? 'Save failed' : 'Saved locally'
  const SaveIcon = saveStatus === 'saving' ? LoaderCircle : saveStatus === 'error' ? TriangleAlert : Check
  return (
    <div className="flex items-center gap-1.5"><span className="hidden items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--paper)] px-2.5 py-1 text-xs font-medium text-[var(--muted)] sm:inline-flex" title="This phase has no transport connection."><CloudOff size={13} aria-hidden="true" />Offline</span><span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--paper)] px-2.5 py-1 text-xs font-medium text-[var(--muted)]" title={saveStatus === 'error' ? storageMessage ?? 'Unable to write to IndexedDB.' : 'Saved in this browser with IndexedDB.'}><SaveIcon className={saveStatus === 'saving' ? 'animate-spin' : ''} size={13} aria-hidden="true" />{saveLabel}</span></div>
  )
}
