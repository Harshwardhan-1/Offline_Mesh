import { Check, ChevronDown, GitMerge, History, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Editor } from '@tiptap/core'
import type * as Y from 'yjs'
import { observeConflicts, readConflicts, readRevisionHistory, resolveConflict } from '../../lib/conflictEngine'
import { localCollaboratorIdentity } from '../../lib/collaboratorIdentity'
import type { SmartConflict } from '../../types/conflicts'

interface ConflictReviewPanelProps { document: Y.Doc; editor: Editor }

function applyParagraphText(editor: Editor, paragraphId: string, content: string): boolean {
  let target: { position: number; size: number } | undefined
  editor.state.doc.descendants((node, position) => { if (node.type.name === 'paragraph' && node.attrs.paragraphId === paragraphId) target = { position, size: node.content.size } })
  if (!target) return false
  return editor.commands.command(({ tr, state }) => { const start = target!.position + 1; const end = start + target!.size; if (content) tr.replaceWith(start, end, state.schema.text(content)); else tr.delete(start, end); return true })
}

function CandidateCard({ candidate, onChoose }: { candidate: SmartConflict['candidates'][number]; onChoose: () => void }) {
  return <article className="rounded-lg border border-[var(--border)] bg-[var(--paper)] p-3"><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-semibold text-[var(--ink)]">{candidate.authorName}</p><p className="text-xs text-[var(--muted)]">Revision {candidate.revision}</p></div><button type="button" onClick={onChoose} className="rounded-md border border-[var(--border)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--chrome)]">Use this version</button></div><p className="mt-3 whitespace-pre-wrap rounded-md bg-[var(--desk)] p-2.5 text-sm leading-6 text-[var(--ink)]">{candidate.content || 'Empty paragraph'}</p></article>
}

export function ConflictReviewPanel({ document, editor }: ConflictReviewPanelProps) {
  const [conflicts, setConflicts] = useState(() => readConflicts(document))
  const [expanded, setExpanded] = useState(true)
  const [customContent, setCustomContent] = useState('')
  useEffect(() => { const update = () => setConflicts(readConflicts(document)); update(); return observeConflicts(document, update) }, [document])
  const open = conflicts.filter((conflict) => conflict.status === 'open')
  const history = readRevisionHistory(document)
  const resolve = (conflict: SmartConflict, content: string, type: 'candidate' | 'suggested' | 'custom', candidateId?: string) => {
    if (!applyParagraphText(editor, conflict.paragraphId, content)) return
    const identity = localCollaboratorIdentity()
    resolveConflict(document, conflict, { type, content, candidateId, resolvedBy: identity.name })
    setCustomContent('')
  }
  if (!open.length && !history.length) return null
  return <aside className="mt-8 border-t border-[var(--border)] pt-5" aria-label="Conflict review"><button type="button" onClick={() => setExpanded(!expanded)} className="flex w-full items-center justify-between text-left"><span className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]"><TriangleAlert size={17} className="text-[var(--accent)]" />Conflict review{open.length ? ` · ${open.length} open` : ' · all resolved'}</span><ChevronDown size={17} className={`text-[var(--muted)] transition-transform ${expanded ? 'rotate-180' : ''}`} /></button>{expanded ? <div className="mt-4 space-y-5">{open.map((conflict) => <section key={conflict.id} className="rounded-xl border border-[var(--border)] bg-[var(--chrome)] p-4"><div className="flex items-start gap-2"><GitMerge size={17} className="mt-0.5 shrink-0 text-[var(--accent)]" /><div><h2 className="text-sm font-semibold text-[var(--ink)]">Competing paragraph edits</h2><p className="mt-1 text-xs leading-5 text-[var(--muted)]">These versions began from the same baseline. Choose a version or write a resolution; nothing is applied automatically.</p></div></div><div className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--paper)] p-3"><p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Original baseline · {conflict.baselineRevision}</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[var(--ink)]">{conflict.baselineContent || 'Empty paragraph'}</p></div><div className="mt-3 grid gap-3 lg:grid-cols-2">{conflict.candidates.map((candidate) => <CandidateCard key={candidate.id} candidate={candidate} onChoose={() => resolve(conflict, candidate.content, 'candidate', candidate.id)} />)}</div>{conflict.suggestedMerge ? <div className="mt-3 rounded-lg border border-[var(--accent)] bg-[var(--paper)] p-3"><p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--ink)]"><GitMerge size={15} className="text-[var(--accent)]" />Suggested non-overlapping merge</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[var(--ink)]">{conflict.suggestedMerge}</p><button type="button" onClick={() => resolve(conflict, conflict.suggestedMerge!, 'suggested')} className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-[var(--accent-ink)]"><Check size={14} />Accept suggestion</button></div> : <p className="mt-3 text-xs text-[var(--muted)]">No automatic merge is suggested because these edits overlap.</p>}<label className="mt-4 grid gap-1.5 text-xs font-semibold text-[var(--muted)]">Custom resolution<textarea value={customContent} onChange={(event) => setCustomContent(event.target.value)} placeholder="Write the paragraph you want to keep" className="min-h-24 w-full resize-y rounded-md border border-[var(--border)] bg-[var(--paper)] p-2.5 text-sm font-normal text-[var(--ink)]" /></label><button type="button" onClick={() => resolve(conflict, customContent, 'custom')} disabled={!customContent.trim()} className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-xs font-semibold text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-45"><Check size={14} />Save custom resolution</button></section>)}{history.length ? <section className="rounded-xl border border-[var(--border)] bg-[var(--paper)] p-4"><h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]"><History size={16} />Resolution history</h2><ul className="mt-3 space-y-2">{history.slice(0, 8).map((revision) => <li key={revision.id} className="flex items-start justify-between gap-3 border-t border-[var(--border)] pt-2 text-xs"><span className="text-[var(--muted)]">{revision.resolvedBy} saved a {revision.resolutionType} resolution</span><span className="text-[var(--muted)]">{new Date(revision.createdAt).toLocaleString()}</span></li>)}</ul></section> : null}</div> : null}</aside>
}
