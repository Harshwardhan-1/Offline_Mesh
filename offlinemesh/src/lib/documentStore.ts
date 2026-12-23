import type { LocalDocument } from '../types/document'

const STORAGE_KEY = 'offlinemesh.phase2.documents'

const seedContent = (heading: string, opening: string) => `<h1>${heading}</h1><p><em>${opening}</em></p><p>Our next release is an opportunity to make collaboration feel calmer and more dependable. Use this shared space to capture the decisions and details that will help the team move forward.</p><h2>A clear starting point</h2><p>Focus on the few things that matter most, then add context as the work takes shape.</p><ul><li>Define the release story and audience.</li><li>Align the people closest to the work.</li><li>Make progress visible without adding noise.</li></ul>`

function createSeedDocuments(): LocalDocument[] {
  const now = new Date().toISOString()
  return [
    { id: 'launch-plan', title: 'Q1 Product Launch Plan', content: seedContent('Q1 Product Launch Plan', 'A shared starting point for shaping the work ahead.'), createdAt: now, updatedAt: now, color: '#C85A32' },
    { id: 'research-notes', title: 'Customer Research Notes', content: seedContent('Customer Research Notes', 'Themes from recent conversations with early teams.'), createdAt: now, updatedAt: now, color: '#A06A43' },
    { id: 'team-retreat', title: 'Team Retreat Ideas', content: seedContent('Team Retreat Ideas', 'A shared place for agendas, venues, and memorable details.'), createdAt: now, updatedAt: now, color: '#7D7059' },
    { id: 'brand-voice', title: 'Brand Voice Guide', content: seedContent('Brand Voice Guide', 'Principles that keep our writing clear, useful, and recognizably ours.'), createdAt: now, updatedAt: now, color: '#8B5E4A' },
  ]
}

function isDocument(value: unknown): value is LocalDocument {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return typeof candidate.id === 'string' && typeof candidate.title === 'string' && typeof candidate.content === 'string' && typeof candidate.createdAt === 'string' && typeof candidate.updatedAt === 'string' && typeof candidate.color === 'string'
}

export function loadDocuments(): LocalDocument[] {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored) { const parsed: unknown = JSON.parse(stored); if (Array.isArray(parsed) && parsed.every(isDocument)) return parsed }
    const initialDocuments = createSeedDocuments()
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initialDocuments))
    return initialDocuments
  } catch { return createSeedDocuments() }
}

export function saveDocuments(documents: LocalDocument[]): void { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(documents)) }

export function createDocument(): LocalDocument {
  const now = new Date().toISOString()
  return { id: window.crypto.randomUUID(), title: 'Untitled document', content: '<p></p>', createdAt: now, updatedAt: now, color: '#C85A32' }
}

export function documentPreview(content: string): string { return content.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim() || 'Empty document' }

export function formattedModifiedAt(updatedAt: string): string {
  const modified = new Date(updatedAt)
  const seconds = Math.max(0, Math.floor((Date.now() - modified.getTime()) / 1000))
  if (seconds < 60) return 'Edited just now'
  if (seconds < 3600) return `Edited ${Math.floor(seconds / 60)} min ago`
  if (seconds < 86400) return `Edited ${Math.floor(seconds / 3600)} hr ago`
  return `Edited ${modified.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
}
