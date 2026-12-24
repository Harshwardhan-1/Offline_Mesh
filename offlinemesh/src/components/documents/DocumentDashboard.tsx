import { FilePlus2, Link2, LogIn, RefreshCw, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { DocumentCard } from './DocumentCard'
import { TopBar } from '../layout/TopBar'
import { OfflineGuidance } from '../pwa/OfflineGuidance'
import type { LocalDocument } from '../../types/document'

interface DocumentDashboardProps {
  documents: LocalDocument[]
  theme: 'light' | 'dark'
  currentUser?: { id: string; displayName: string }
  canSyncRemote?: boolean
  syncingRemote?: boolean
  onToggleTheme: () => void
  onOpenDocument: (document: LocalDocument) => void
  onNewDocument: () => void
  onJoinDocument: () => void
  onRefreshRemote?: () => void
  onDeleteDocument: (id: string) => void
  onAuthenticate: () => void
  onLogout: () => void
}

export function DocumentDashboard({
  documents,
  theme,
  currentUser,
  canSyncRemote = false,
  syncingRemote = false,
  onToggleTheme,
  onOpenDocument,
  onNewDocument,
  onJoinDocument,
  onRefreshRemote,
  onDeleteDocument,
  onAuthenticate,
  onLogout,
}: DocumentDashboardProps) {
  const [query, setQuery] = useState('')
  const visibleDocuments = useMemo(
    () => documents.filter((document) => document.title.toLowerCase().includes(query.toLowerCase())),
    [documents, query],
  )
  return (
    <main className="min-h-screen bg-[var(--desk)]">
      <TopBar
        title="OfflineMesh"
        theme={theme}
        currentUser={currentUser}
        onToggleTheme={onToggleTheme}
        onAuthenticate={currentUser ? undefined : onAuthenticate}
      />
      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="flex flex-col gap-6 border-b border-[var(--border)] pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
              Your workspace
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
              Good morning, {currentUser?.displayName ?? 'there'}.
            </h1>
            <p className="mt-3 max-w-xl text-base leading-7 text-[var(--muted)]">
              Pick up where you left off, start a fresh draft, or join a shared document to edit together in real time.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {currentUser ? (
              <button
                type="button"
                onClick={onLogout}
                className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-semibold text-[var(--ink)]"
              >
                Sign out
              </button>
            ) : (
              <button
                type="button"
                onClick={onAuthenticate}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-semibold text-[var(--ink)]"
              >
                <LogIn size={16} />
                Sign in
              </button>
            )}
            {canSyncRemote && onRefreshRemote ? (
              <button
                type="button"
                onClick={onRefreshRemote}
                disabled={syncingRemote}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-semibold text-[var(--ink)] disabled:opacity-50"
              >
                <RefreshCw size={16} className={syncingRemote ? 'animate-spin' : ''} />
                {syncingRemote ? 'Syncing…' : 'Sync'}
              </button>
            ) : null}
            <button
              type="button"
              onClick={onJoinDocument}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--paper)] px-4 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--chrome)]"
            >
              <Link2 size={17} />
              Join document
            </button>
            <button
              type="button"
              onClick={onNewDocument}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)]"
            >
              <FilePlus2 size={18} />
              New document
            </button>
          </div>
        </div>
        <OfflineGuidance />
        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-[var(--ink)]">Recent documents</h2>
          <label className="relative block sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" size={17} />
            <input
              aria-label="Search documents"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search documents"
              className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--paper)] pl-9 pr-3 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]"
            />
          </label>
        </div>
        {visibleDocuments.length ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleDocuments.map((document) => (
              <DocumentCard
                key={document.id}
                document={document}
                onOpen={onOpenDocument}
                onDelete={onDeleteDocument}
              />
            ))}
          </div>
        ) : (
          <div className="mt-5 rounded-xl border border-dashed border-[var(--border)] bg-[var(--paper)] px-6 py-16 text-center">
            <p className="font-medium text-[var(--ink)]">No documents yet</p>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Create a document or join a shared one to start collaborating.
            </p>
          </div>
        )}
      </section>
    </main>
  )
}
