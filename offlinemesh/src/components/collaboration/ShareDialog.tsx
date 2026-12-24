import { Check, Copy, Link2, Mail, Share2, X } from 'lucide-react'
import { useState } from 'react'
import { isOnlineConfigured, shareRemoteDocument } from '../../lib/apiClient'
import { normalizeLanHostUrl } from '../../lib/lanCollaboration'
import type { CollaborationMode, LanConnectionConfig } from '../../types/collaboration'

interface ShareDialogProps {
  documentId: string
  documentTitle: string
  mode: CollaborationMode
  lanConfig: LanConnectionConfig
  authToken?: string
  onEnsureRemoteDocument?: () => Promise<void>
  onAuthenticate: () => void
  onClose: () => void
}

export function ShareDialog({
  documentId,
  documentTitle,
  mode,
  lanConfig,
  authToken,
  onEnsureRemoteDocument,
  onAuthenticate,
  onClose,
}: ShareDialogProps) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'editor' | 'viewer'>('editor')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)
  const [copied, setCopied] = useState<'id' | 'link' | null>(null)

  const onlineReady = isOnlineConfigured() && Boolean(authToken)

  const shareLink = (() => {
    const url = new URL(window.location.origin + window.location.pathname)
    url.searchParams.set('doc', documentId)
    url.searchParams.set('mode', mode)
    const normalizedHost = mode === 'lan' ? normalizeLanHostUrl(lanConfig.hostUrl) : null
    if (normalizedHost) url.searchParams.set('lanHost', normalizedHost)
    return url.toString()
  })()

  const copyText = async (value: string, target: 'id' | 'link') => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(target)
      window.setTimeout(() => setCopied((current) => (current === target ? null : current)), 1800)
    } catch {
      setFeedback({ kind: 'error', text: 'Could not copy to clipboard. Copy the value manually.' })
    }
  }

  const submitShare = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!authToken || !email.trim()) return
    setSubmitting(true)
    setFeedback(null)
    try {
      if (onEnsureRemoteDocument) await onEnsureRemoteDocument()
      const member = await shareRemoteDocument(authToken, documentId, {
        email: email.trim(),
        role,
      })
      setEmail('')
      setFeedback({
        kind: 'success',
        text: `Shared with ${member.displayName} (${member.email}) as ${member.role}.`,
      })
    } catch (reason) {
      setFeedback({
        kind: 'error',
        text: reason instanceof Error ? reason.message : 'Unable to share this document.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-dialog-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--paper)] p-5 shadow-[0_12px_36px_rgba(43,33,27,0.22)] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
              Collaborate in real time
            </p>
            <h2 id="share-dialog-title" className="mt-1 text-lg font-semibold text-[var(--ink)]">
              Share “{documentTitle}”
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="icon-button size-8"
            aria-label="Close share dialog"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-5 grid gap-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--chrome)] p-3">
            <p className="text-xs font-semibold text-[var(--ink)]">Document ID</p>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Share this ID with collaborators on the same Wi-Fi/LAN or paste it in “Join document”.
            </p>
            <div className="mt-2 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-md border border-[var(--border)] bg-[var(--paper)] px-2.5 py-2 font-mono text-xs text-[var(--ink)]">
                {documentId}
              </code>
              <button
                type="button"
                onClick={() => void copyText(documentId, 'id')}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--desk)]"
              >
                {copied === 'id' ? <Check size={14} /> : <Copy size={14} />}
                {copied === 'id' ? 'Copied' : 'Copy ID'}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--chrome)] p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
              <Link2 size={14} aria-hidden="true" />
              Direct join link
            </p>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Opens this exact document directly on another device. Access keys are never put in links.
            </p>
            <div className="mt-2 flex items-center gap-2">
              <input
                readOnly
                value={shareLink}
                aria-label="Direct join link"
                className="min-w-0 flex-1 rounded-md border border-[var(--border)] bg-[var(--paper)] px-2.5 py-2 text-xs text-[var(--ink)]"
              />
              <button
                type="button"
                onClick={() => void copyText(shareLink, 'link')}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-[var(--accent-ink)]"
              >
                {copied === 'link' ? <Check size={14} /> : <Share2 size={14} />}
                {copied === 'link' ? 'Copied' : 'Copy link'}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--paper)] p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
              <Mail size={14} aria-hidden="true" />
              Online Mode invitation
            </p>
            {onlineReady ? (
              <form className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto_auto]" onSubmit={submitShare}>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="collaborator@example.com"
                  className="rounded-md border border-[var(--border)] bg-[var(--desk)] px-2.5 py-2 text-sm text-[var(--ink)]"
                />
                <select
                  aria-label="Permission role"
                  value={role}
                  onChange={(event) => setRole(event.target.value as 'editor' | 'viewer')}
                  className="rounded-md border border-[var(--border)] bg-[var(--desk)] px-2.5 py-2 text-sm text-[var(--ink)]"
                >
                  <option value="editor">Editor</option>
                  <option value="viewer">Viewer</option>
                </select>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-md bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-[var(--accent-ink)] disabled:opacity-50"
                >
                  {submitting ? 'Sharing…' : 'Invite'}
                </button>
              </form>
            ) : isOnlineConfigured() ? (
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="text-xs text-[var(--muted)]">
                  Sign in to invite collaborators over Online Mode.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onAuthenticate()
                  }}
                  className="shrink-0 rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)]"
                >
                  Sign in
                </button>
              </div>
            ) : (
              <p className="mt-1 text-xs text-[var(--muted)]">
                Online sharing requires <code>VITE_API_URL</code>. On the same Wi-Fi/hotspot, use Local Network mode with the Document ID above.
              </p>
            )}
          </div>

          {feedback ? (
            <p
              className={`rounded-lg border px-3 py-2 text-xs ${
                feedback.kind === 'error'
                  ? 'border-[var(--accent)] bg-[var(--chrome)] text-[var(--ink)]'
                  : 'border-[var(--border)] bg-[var(--chrome)] text-[var(--ink)]'
              }`}
            >
              {feedback.text}
            </p>
          ) : null}
        </div>
      </section>
    </div>
  )
}
