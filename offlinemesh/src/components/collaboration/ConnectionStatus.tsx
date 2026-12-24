import { Check, CloudOff, LoaderCircle, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { SaveStatus } from '../../types/document'

interface ConnectionStatusProps { saveStatus: SaveStatus; storageMessage?: string }

export function ConnectionStatus({ saveStatus, storageMessage }: ConnectionStatusProps) {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update) }
  }, [])
  const saveLabel = saveStatus === 'saving' ? 'Saving' : saveStatus === 'error' ? 'Save failed' : 'Saved locally'
  const SaveIcon = saveStatus === 'saving' ? LoaderCircle : saveStatus === 'error' ? TriangleAlert : Check
  return (
    <div className="flex items-center gap-1.5"><span className="hidden items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--paper)] px-2.5 py-1 text-xs font-medium text-[var(--muted)] sm:inline-flex" title={online ? 'Browser connectivity is available. Collaboration and sync are not implemented yet.' : 'Browser connectivity is unavailable. Your documents continue to save on this device.'}><CloudOff size={13} aria-hidden="true" />{online ? 'Online · local only' : 'Offline'}</span><span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--paper)] px-2.5 py-1 text-xs font-medium text-[var(--muted)]" title={saveStatus === 'error' ? storageMessage ?? 'Unable to write to IndexedDB.' : 'Saved in this browser with IndexedDB.'}><SaveIcon className={saveStatus === 'saving' ? 'animate-spin' : ''} size={13} aria-hidden="true" />{saveLabel}</span></div>
  )
}
