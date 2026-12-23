import { CloudOff } from 'lucide-react'

export function ConnectionStatus() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--paper)] px-2.5 py-1 text-xs font-medium text-[var(--muted)]" title="Demonstration status. Connectivity is not implemented in Phase 1.">
      <CloudOff size={13} aria-hidden="true" />
      Offline
    </span>
  )
}
