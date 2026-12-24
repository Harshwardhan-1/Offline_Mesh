import { Check, CloudOff, LoaderCircle, TriangleAlert, Wifi } from 'lucide-react'
import type { SaveStatus } from '../../types/document'
import type { CollaborationMode, TransportStatus } from '../../types/collaboration'

interface ConnectionStatusProps { saveStatus: SaveStatus; storageMessage?: string; mode: CollaborationMode; transport: TransportStatus }

export function ConnectionStatus({ saveStatus, storageMessage, mode, transport }: ConnectionStatusProps) {
  const saveLabel = saveStatus === 'saving' ? 'Saving' : saveStatus === 'error' ? 'Save failed' : 'Saved locally'
  const SaveIcon = saveStatus === 'saving' ? LoaderCircle : saveStatus === 'error' ? TriangleAlert : Check
  const busy = transport.state === 'connecting' || transport.state === 'syncing' || transport.state === 'reconnecting'
  const prefix = mode === 'lan' ? 'LAN' : 'Online'
  const transportLabel =
    transport.state === 'connected'
      ? mode === 'lan' ? 'LAN connected' : 'Online'
      : transport.state === 'syncing'
        ? 'Syncing'
        : transport.state === 'connecting'
          ? 'Connecting'
          : transport.state === 'reconnecting'
            ? 'Reconnecting'
            : transport.state === 'needs-auth'
              ? 'Sign in to sync'
              : transport.state === 'needs-address'
                ? 'LAN setup needed'
                : transport.state === 'error'
                  ? `${prefix} unavailable`
                  : mode === 'lan'
                    ? 'LAN local only'
                    : 'Offline'
  const transportTitle =
    transport.message ??
    (transport.state === 'connected'
      ? `Synced live in ${mode === 'lan' ? 'Local Network' : 'Online'} mode.`
      : transport.state === 'syncing'
        ? 'Exchanging latest changes with collaborators.'
        : 'Your document continues saving locally in IndexedDB.')
  return (
    <div className="flex items-center gap-1.5">
      <span
        className="hidden items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--paper)] px-2.5 py-1 text-xs font-medium text-[var(--muted)] sm:inline-flex"
        title={transportTitle}
      >
        {busy ? (
          <LoaderCircle className="animate-spin" size={13} aria-hidden="true" />
        ) : transport.state === 'error' || transport.state === 'local' ? (
          <CloudOff size={13} aria-hidden="true" />
        ) : (
          <Wifi size={13} className={transport.state === 'connected' ? 'text-[var(--accent)]' : ''} aria-hidden="true" />
        )}
        {transportLabel}
      </span>
      <span
        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--paper)] px-2.5 py-1 text-xs font-medium text-[var(--muted)]"
        title={saveStatus === 'error' ? storageMessage ?? 'Unable to write to IndexedDB.' : 'Saved in this browser with IndexedDB.'}
      >
        <SaveIcon className={saveStatus === 'saving' ? 'animate-spin' : ''} size={13} aria-hidden="true" />
        {saveLabel}
      </span>
    </div>
  )
}
