import { ArrowUpRight, Clock3, FileText, Trash2 } from 'lucide-react'
import { formattedModifiedAt } from '../../lib/documentStorage'
import { documentPreview } from '../../lib/tiptapContent'
import type { LocalDocument } from '../../types/document'

interface DocumentCardProps { document: LocalDocument; onOpen: (document: LocalDocument) => void; onDelete: (id: string) => void }

export function DocumentCard({ document, onOpen, onDelete }: DocumentCardProps) {
  return <article className="group relative flex min-h-55 flex-col rounded-xl border border-[var(--border)] bg-[var(--paper)] p-5 transition-colors hover:bg-[var(--chrome)]"><button type="button" onClick={() => onOpen(document)} className="flex min-h-45 flex-1 flex-col text-left"><div className="flex items-start justify-between"><span className="flex size-10 items-center justify-center rounded-lg text-white" style={{ backgroundColor: document.color }}><FileText size={20} /></span><ArrowUpRight size={18} className="text-[var(--muted)] opacity-0 transition-opacity group-hover:opacity-100" /></div><h3 className="mt-7 text-base font-semibold text-[var(--ink)]">{document.title || 'Untitled document'}</h3><p className="mt-2 line-clamp-2 text-sm leading-5 text-[var(--muted)]">{documentPreview(document.content)}</p><div className="mt-auto flex items-center gap-1.5 pt-5 text-xs text-[var(--muted)]"><Clock3 size={13} />{formattedModifiedAt(document.updatedAt)}</div></button><button type="button" onClick={() => onDelete(document.id)} className="icon-button absolute bottom-3 right-3 size-8 opacity-0 group-hover:opacity-100 focus:opacity-100" aria-label={`Delete ${document.title || 'untitled document'}`} title="Delete document"><Trash2 size={15} /></button></article>
}
