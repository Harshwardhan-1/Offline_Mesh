import { Check, CloudOff, LoaderCircle, TriangleAlert, Wifi } from 'lucide-react'
import type { SaveStatus } from '../../types/document'
import type { CollaborationMode, TransportStatus } from '../../types/collaboration'

interface ConnectionStatusProps { saveStatus: SaveStatus; storageMessage?: string; mode: CollaborationMode; transport: TransportStatus }

export function ConnectionStatus({ saveStatus, storageMessage, mode, transport }: ConnectionStatusProps) {
  const saveLabel = saveStatus === 'saving' ? 'Saving' : saveStatus === 'error' ? 'Save failed' : 'Saved locally'
  const SaveIcon = saveStatus === 'saving' ? LoaderCircle : saveStatus === 'error' ? TriangleAlert : Check
  const connecting = transport.state === 'connecting' || transport.state === 'reconnecting'
  const transportLabel = mode === 'online' ? 'Online unavailable' : transport.state === 'connected' ? 'LAN connected' : connecting ? 'LAN connecting' : transport.state === 'error' ? 'LAN unavailable' : transport.state === 'needs-address' ? 'LAN setup needed' : 'LAN local only'
  const transportTitle = mode === 'online' ? 'A hosted collaboration service is not configured in this workspace. Your document continues saving locally.' : transport.message ?? (transport.state === 'connected' ? 'Connected to the LAN collaboration host.' : 'Your document continues saving locally while LAN collaboration reconnects.')
  return <div className="flex items-center gap-1.5"><span className="hidden items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--paper)] px-2.5 py-1 text-xs font-medium text-[var(--muted)] sm:inline-flex" title={transportTitle}>{connecting ? <LoaderCircle className="animate-spin" size={13} aria-hidden="true" /> : transport.state === 'error' ? <CloudOff size={13} aria-hidden="true" /> : <Wifi size={13} aria-hidden="true" />}{transportLabel}</span><span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--paper)] px-2.5 py-1 text-xs font-medium text-[var(--muted)]" title={saveStatus === 'error' ? storageMessage ?? 'Unable to write to IndexedDB.' : 'Saved in this browser with IndexedDB.'}><SaveIcon className={saveStatus === 'saving' ? 'animate-spin' : ''} size={13} aria-hidden="true" />{saveLabel}</span></div>
}
