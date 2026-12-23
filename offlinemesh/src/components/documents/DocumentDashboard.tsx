import { FilePlus2, Search } from 'lucide-react'
import { DocumentCard } from './DocumentCard'
import { TopBar } from '../layout/TopBar'
import type { DemoDocument } from '../../types/document'

interface DocumentDashboardProps { documents: DemoDocument[]; theme: 'light' | 'dark'; onToggleTheme: () => void; onOpenDocument: (document: DemoDocument) => void; onNewDocument: () => void }

export function DocumentDashboard({ documents, theme, onToggleTheme, onOpenDocument, onNewDocument }: DocumentDashboardProps) {
  return (
    <main className="min-h-screen bg-[var(--desk)]"><TopBar title="OfflineMesh" theme={theme} onToggleTheme={onToggleTheme} />
      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14"><div className="flex flex-col gap-6 border-b border-[var(--border)] pb-8 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">Your workspace</p><h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">Good morning, Alex.</h1><p className="mt-3 max-w-xl text-base leading-7 text-[var(--muted)]">Pick up where you left off or start a fresh thought. Your documents are shown here as sample interface data.</p></div><button type="button" onClick={onNewDocument} className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)]"><FilePlus2 size={18} />New document</button></div>
      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><h2 className="text-lg font-semibold text-[var(--ink)]">Recent documents</h2><label className="relative block sm:w-72"><Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" size={17} /><input aria-label="Search sample documents" placeholder="Search documents" className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--paper)] pl-9 pr-3 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]" /></label></div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{documents.map((document) => <DocumentCard key={document.id} document={document} onOpen={onOpenDocument} />)}</div></section>
    </main>
  )
}
