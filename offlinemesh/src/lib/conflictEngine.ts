import * as Y from 'yjs'
import type { ConflictCandidate, ConflictResolution, DocumentRevision, SmartConflict } from '../types/conflicts'

const CONFLICTS_KEY = 'offlinemesh-conflicts'
const REVISIONS_KEY = 'offlinemesh-revisions'

export interface ConflictAuthor { id: string; name: string }

function identifier(prefix: string): string { return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? `${prefix}-${crypto.randomUUID()}` : `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}` }
export function contentRevision(content: string): string { let hash = 2166136261; for (let index = 0; index < content.length; index += 1) hash = Math.imul(hash ^ content.charCodeAt(index), 16777619); return `r${(hash >>> 0).toString(36)}` }
function conflictsMap(document: Y.Doc): Y.Map<SmartConflict> { return document.getMap<SmartConflict>(CONFLICTS_KEY) }
function revisionsArray(document: Y.Doc): Y.Array<DocumentRevision> { return document.getArray<DocumentRevision>(REVISIONS_KEY) }
function conflictId(paragraphId: string, baselineRevision: string): string { return `conflict:${paragraphId}:${baselineRevision}` }

interface TextEdit { start: number; end: number; text: string }
function textEdit(baseline: string, candidate: string): TextEdit {
  let start = 0
  while (start < baseline.length && start < candidate.length && baseline[start] === candidate[start]) start += 1
  let endBaseline = baseline.length
  let endCandidate = candidate.length
  while (endBaseline > start && endCandidate > start && baseline[endBaseline - 1] === candidate[endCandidate - 1]) { endBaseline -= 1; endCandidate -= 1 }
  return { start, end: endBaseline, text: candidate.slice(start, endCandidate) }
}

export function safeMergeSuggestion(baseline: string, candidates: ConflictCandidate[]): string | undefined {
  if (candidates.length < 2 || candidates.some((candidate) => candidate.content === baseline)) return undefined
  const edits = candidates.map((candidate) => textEdit(baseline, candidate.content)).sort((first, second) => first.start - second.start || first.end - second.end)
  for (let index = 1; index < edits.length; index += 1) if (edits[index - 1].end > edits[index].start || (edits[index - 1].start === edits[index].start && edits[index - 1].end === edits[index].end)) return undefined
  let merged = baseline
  for (const edit of [...edits].sort((first, second) => second.start - first.start)) merged = `${merged.slice(0, edit.start)}${edit.text}${merged.slice(edit.end)}`
  return merged === baseline ? undefined : merged
}

export function readConflicts(document: Y.Doc): SmartConflict[] { return [...conflictsMap(document).values()].sort((first, second) => second.updatedAt.localeCompare(first.updatedAt)) }
export function readRevisionHistory(document: Y.Doc): DocumentRevision[] { return revisionsArray(document).toArray().sort((first, second) => second.createdAt.localeCompare(first.createdAt)) }

export function recordParagraphCandidate(document: Y.Doc, input: { documentId: string; paragraphId: string; baselineContent: string; content: string; author: ConflictAuthor }): SmartConflict | undefined {
  if (!input.paragraphId || input.content === input.baselineContent) return undefined
  const baselineRevision = contentRevision(input.baselineContent)
  const id = conflictId(input.paragraphId, baselineRevision)
  const map = conflictsMap(document)
  const current = map.get(id)
  const now = new Date().toISOString()
  const candidate: ConflictCandidate = { id: identifier('candidate'), authorId: input.author.id, authorName: input.author.name, content: input.content, createdAt: now, revision: contentRevision(input.content) }
  const candidates = current?.candidates ?? []
  if (candidates.some((item) => item.authorId === candidate.authorId && item.content === candidate.content)) return current
  const nextCandidates = [...candidates, candidate]
  const distinctContents = new Set(nextCandidates.map((item) => item.content))
  const isOpen = distinctContents.size > 1
  const next: SmartConflict = {
    id,
    documentId: input.documentId,
    paragraphId: input.paragraphId,
    baselineContent: current?.baselineContent ?? input.baselineContent,
    baselineRevision,
    candidates: nextCandidates,
    suggestedMerge: safeMergeSuggestion(current?.baselineContent ?? input.baselineContent, nextCandidates),
    status: isOpen ? 'open' : current?.status === 'resolved' ? 'resolved' : 'tracking',
    createdAt: current?.createdAt ?? now,
    updatedAt: now,
    resolution: current?.resolution,
  }
  document.transact(() => map.set(id, next), 'offlinemesh-conflict-candidate')
  return next
}

export function resolveConflict(document: Y.Doc, conflict: SmartConflict, resolution: Omit<ConflictResolution, 'resolvedAt' | 'revision'>): SmartConflict {
  const resolvedAt = new Date().toISOString()
  const nextResolution: ConflictResolution = { ...resolution, resolvedAt, revision: contentRevision(resolution.content) }
  const next: SmartConflict = { ...conflict, status: 'resolved', resolution: nextResolution, updatedAt: resolvedAt }
  document.transact(() => { conflictsMap(document).set(conflict.id, next); revisionsArray(document).push([{ id: identifier('revision'), conflictId: conflict.id, paragraphId: conflict.paragraphId, content: resolution.content, createdAt: resolvedAt, resolvedBy: resolution.resolvedBy, resolutionType: resolution.type }]) }, 'offlinemesh-conflict-resolution')
  return next
}

export function observeConflicts(document: Y.Doc, callback: () => void): () => void { const map = conflictsMap(document); map.observe(callback); return () => map.unobserve(callback) }
