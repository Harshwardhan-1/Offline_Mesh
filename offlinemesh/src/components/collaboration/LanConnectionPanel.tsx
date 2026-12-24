import { KeyRound, Router, Wifi } from 'lucide-react'
import type { LanConnectionConfig, TransportStatus } from '../../types/collaboration'

interface LanConnectionPanelProps {
  config: LanConnectionConfig
  status: TransportStatus
  documentId: string
  onChange: (config: LanConnectionConfig) => void
}

export function LanConnectionPanel({ config, status, documentId, onChange }: LanConnectionPanelProps) {
  const detail = status.state === 'connected' ? 'Connected to the LAN host. Share this document ID with collaborators.' : status.state === 'connecting' || status.state === 'reconnecting' ? 'Connecting securely to the LAN host…' : status.state === 'error' ? status.message : 'Start the separate LAN host, then enter its address and access key.'
  return <section className="border-b border-[var(--border)] bg-[var(--chrome)] px-3 py-3 sm:px-5" aria-label="Local network collaboration settings"><div className="mx-auto flex max-w-6xl flex-col gap-3 lg:flex-row lg:items-end"><div className="min-w-0 flex-1"><div className="mb-1 flex items-center gap-2 text-sm font-semibold text-[var(--ink)]"><Wifi size={16} aria-hidden="true" />Local Network collaboration</div><p className="text-xs leading-5 text-[var(--muted)]">{detail}</p></div><label className="grid gap-1 text-xs font-medium text-[var(--muted)] lg:w-68">LAN host address<div className="relative"><Router className="pointer-events-none absolute left-2.5 top-2.5 text-[var(--muted)]" size={14} aria-hidden="true" /><input value={config.hostUrl} onChange={(event) => onChange({ ...config, hostUrl: event.target.value })} placeholder="ws://192.168.1.20:1234" className="w-full rounded-md border border-[var(--border)] bg-[var(--paper)] py-2 pl-8 pr-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]" /></div></label><label className="grid gap-1 text-xs font-medium text-[var(--muted)] lg:w-52">Access key<div className="relative"><KeyRound className="pointer-events-none absolute left-2.5 top-2.5 text-[var(--muted)]" size={14} aria-hidden="true" /><input value={config.accessKey} onChange={(event) => onChange({ ...config, accessKey: event.target.value })} type="password" autoComplete="off" placeholder="From LAN host" className="w-full rounded-md border border-[var(--border)] bg-[var(--paper)] py-2 pl-8 pr-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]" /></div></label><div className="rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-xs text-[var(--muted)]">Document ID: <code className="font-mono text-[var(--ink)]">{documentId}</code></div></div></section>
}
