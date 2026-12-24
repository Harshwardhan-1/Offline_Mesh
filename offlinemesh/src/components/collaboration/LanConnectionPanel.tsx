import { Check, Copy, KeyRound, PlugZap, Router, Unplug, Wifi } from 'lucide-react'
import { useState } from 'react'
import type { LanConnectionConfig, TransportStatus } from '../../types/collaboration'

interface LanConnectionPanelProps {
  config: LanConnectionConfig
  status: TransportStatus
  documentId: string
  onChange: (config: LanConnectionConfig) => void
}

export function LanConnectionPanel({ config, status, documentId, onChange }: LanConnectionPanelProps) {
  const [hostDraft, setHostDraft] = useState<string | null>(null)
  const [keyDraft, setKeyDraft] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const hostUrl = hostDraft ?? config.hostUrl
  const accessKey = keyDraft ?? config.accessKey

  const isActive =
    status.state === 'connected' ||
    status.state === 'syncing' ||
    status.state === 'connecting' ||
    status.state === 'reconnecting'

  const detail =
    status.state === 'connected'
      ? 'Connected live over LAN. Share the Document ID so other devices open the same draft.'
      : status.state === 'syncing'
        ? 'Connected to the LAN host. Syncing latest document changes…'
        : status.state === 'connecting' || status.state === 'reconnecting'
          ? status.message ?? 'Connecting to the LAN host…'
          : status.state === 'error'
            ? status.message
            : 'Start lan-host on one device, enter its ws:// address and access key, then press Connect.'

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const nextHost = hostUrl.trim()
    const nextKey = accessKey.trim()
    setHostDraft(null)
    setKeyDraft(null)
    onChange({ hostUrl: nextHost, accessKey: nextKey })
  }

  const handleDisconnect = () => {
    const nextHost = hostUrl.trim()
    setHostDraft(null)
    setKeyDraft(null)
    onChange({ hostUrl: nextHost, accessKey: '' })
  }

  const copyDocumentId = async () => {
    try {
      await navigator.clipboard.writeText(documentId)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      /* Clipboard may be unavailable on non-HTTPS LAN origins. */
    }
  }

  return (
    <section className="border-b border-[var(--border)] bg-[var(--chrome)] px-3 py-3 sm:px-5" aria-label="Local network collaboration settings">
      <form onSubmit={handleSubmit} className="mx-auto flex max-w-6xl flex-col gap-3 lg:flex-row lg:items-end">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
            <Wifi size={16} aria-hidden="true" />
            Local Network collaboration
          </div>
          <p className="text-xs leading-5 text-[var(--muted)]">{detail}</p>
        </div>

        <label className="grid gap-1 text-xs font-medium text-[var(--muted)] lg:w-60">
          LAN host address
          <div className="relative">
            <Router className="pointer-events-none absolute left-2.5 top-2.5 text-[var(--muted)]" size={14} aria-hidden="true" />
            <input
              value={hostUrl}
              onChange={(event) => setHostDraft(event.target.value)}
              placeholder="ws://192.168.1.20:1234"
              className="w-full rounded-md border border-[var(--border)] bg-[var(--paper)] py-2 pl-8 pr-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]"
            />
          </div>
        </label>

        <label className="grid gap-1 text-xs font-medium text-[var(--muted)] lg:w-44">
          Access key
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-2.5 top-2.5 text-[var(--muted)]" size={14} aria-hidden="true" />
            <input
              value={accessKey}
              onChange={(event) => setKeyDraft(event.target.value)}
              type="password"
              autoComplete="off"
              placeholder="From LAN host"
              className="w-full rounded-md border border-[var(--border)] bg-[var(--paper)] py-2 pl-8 pr-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]"
            />
          </div>
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={!hostUrl.trim() || !accessKey.trim()}
            className="inline-flex h-[38px] items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-ink)] disabled:opacity-45"
          >
            <PlugZap size={14} aria-hidden="true" />
            {isActive ? 'Reconnect' : 'Connect'}
          </button>
          {config.accessKey ? (
            <button
              type="button"
              onClick={handleDisconnect}
              className="inline-flex h-[38px] items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 text-xs font-semibold text-[var(--ink)]"
            >
              <Unplug size={14} aria-hidden="true" />
              Disconnect
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void copyDocumentId()}
            className="inline-flex h-[38px] items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 text-xs text-[var(--muted)] hover:text-[var(--ink)]"
            title={`Copy document ID: ${documentId}`}
          >
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            <span className="font-mono text-[11px] text-[var(--ink)]">{documentId.slice(0, 8)}…</span>
          </button>
        </div>
      </form>
    </section>
  )
}
