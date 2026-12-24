import { ArrowRight, X } from 'lucide-react'
import { useState } from 'react'
import { validDocumentId } from '../../lib/lanCollaboration'
import type { CollaborationMode } from '../../types/collaboration'

interface JoinDocumentModalProps {
  defaultMode: CollaborationMode
  onJoin: (input: { documentId: string; mode: CollaborationMode; lanHost?: string }) => void
  onClose: () => void
}

function parseJoinInput(raw: string): { documentId: string; mode?: CollaborationMode; lanHost?: string } | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (validDocumentId(trimmed)) return { documentId: trimmed }
  try {
    const url = new URL(trimmed)
    const doc = url.searchParams.get('doc')?.trim()
    if (!doc || !validDocumentId(doc)) return null
    const modeParam = url.searchParams.get('mode')
    const mode = modeParam === 'lan' || modeParam === 'online' ? modeParam : undefined
    const lanHost = url.searchParams.get('lanHost')?.trim() || undefined
    return { documentId: doc, mode, lanHost }
  } catch {
    return null
  }
}

export function JoinDocumentModal({ defaultMode, onJoin, onClose }: JoinDocumentModalProps) {
  const [value, setValue] = useState('')
  const [mode, setMode] = useState<CollaborationMode>(defaultMode)
  const [error, setError] = useState<string | null>(null)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const parsed = parseJoinInput(value)
    if (!parsed) {
      setError('Paste a valid Document ID or join link shared by a collaborator.')
      return
    }
    onJoin({ documentId: parsed.documentId, mode: parsed.mode ?? mode, lanHost: parsed.lanHost })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-dialog-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--paper)] p-5 shadow-[0_12px_36px_rgba(43,33,27,0.22)] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
              Join session
            </p>
            <h2 id="join-dialog-title" className="mt-1 text-lg font-semibold text-[var(--ink)]">
              Open a shared document
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="icon-button size-8"
            aria-label="Close join dialog"
          >
            <X size={18} />
          </button>
        </div>

        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
          Paste the Document ID or join link from another user so both devices edit the exact same document live.
        </p>

        <form className="mt-5 grid gap-3" onSubmit={submit}>
          <label className="grid gap-1.5 text-xs font-semibold text-[var(--muted)]">
            Document ID or link
            <input
              required
              autoFocus
              value={value}
              onChange={(event) => {
                setValue(event.target.value)
                setError(null)
              }}
              placeholder="Paste Document ID or join URL"
              className="rounded-lg border border-[var(--border)] bg-[var(--desk)] px-3 py-2.5 text-sm font-normal text-[var(--ink)]"
            />
          </label>

          <label className="grid gap-1.5 text-xs font-semibold text-[var(--muted)]">
            Collaboration mode
            <select
              value={mode}
              onChange={(event) => setMode(event.target.value as CollaborationMode)}
              className="rounded-lg border border-[var(--border)] bg-[var(--desk)] px-3 py-2.5 text-sm font-normal text-[var(--ink)]"
            >
              <option value="lan">Local Network (same Wi-Fi / hotspot)</option>
              <option value="online">Online Mode (hosted server)</option>
            </select>
          </label>

          {error ? (
            <p className="rounded-lg border border-[var(--accent)] bg-[var(--chrome)] px-3 py-2 text-xs text-[var(--ink)]">
              {error}
            </p>
          ) : null}

          <div className="mt-1 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-semibold text-[var(--ink)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-ink)]"
            >
              Join document
              <ArrowRight size={15} />
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
