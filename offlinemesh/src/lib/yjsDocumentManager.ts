import { getSchema } from '@tiptap/core'
import type { JSONContent } from '@tiptap/core'
import { prosemirrorJSONToYXmlFragment } from '@tiptap/y-tiptap'
import { Awareness } from 'y-protocols/awareness'
import { IndexeddbPersistence, clearDocument, storeState } from 'y-indexeddb'
import * as Y from 'yjs'
import { isYjsMigrationComplete, markYjsMigrationComplete } from './documentStorage'
import { createBaseEditorExtensions } from './editorExtensions'
import { localCollaboratorIdentity } from './collaboratorIdentity'
import type { LocalDocument } from '../types/document'

const CONTENT_FRAGMENT = 'content'
const PERSISTENCE_PREFIX = 'offlinemesh-yjs:'

function hasMeaningfulContent(content?: JSONContent): boolean {
  if (!content?.content?.length) return false
  return content.content.some((node) => {
    if (typeof node.text === 'string' && node.text.trim().length > 0) return true
    if (node.type && node.type !== 'paragraph' && node.type !== 'doc') return true
    return hasMeaningfulContent(node)
  })
}

export interface LocalAwarenessProvider { awareness: Awareness }

export interface YjsDocumentSession {
  documentId: string
  ydoc: Y.Doc
  persistence: IndexeddbPersistence
  awareness: Awareness
  provider: LocalAwarenessProvider
}

interface ManagedSession extends YjsDocumentSession { references: number; ready: Promise<YjsDocumentSession> }

const sessions = new Map<string, ManagedSession>()

function persistenceName(documentId: string): string { return `${PERSISTENCE_PREFIX}${documentId}` }

async function prepareSession(session: ManagedSession, document: LocalDocument): Promise<YjsDocumentSession> {
  await session.persistence.whenSynced
  const fragment = session.ydoc.getXmlFragment(CONTENT_FRAGMENT)
  const migrated = await isYjsMigrationComplete(document.id)
  // Only migrate non-empty legacy content so newly joined collaborators never inject extra blank paragraphs.
  if (!migrated && fragment.length === 0 && hasMeaningfulContent(document.content)) {
    const schema = getSchema(createBaseEditorExtensions())
    session.ydoc.transact(() => { prosemirrorJSONToYXmlFragment(schema, document.content!, fragment) }, 'offlinemesh-phase5-migration')
    await storeState(session.persistence, true)
  }
  if (!migrated) await markYjsMigrationComplete(document.id)
  return session
}

export async function acquireYjsDocument(document: LocalDocument): Promise<YjsDocumentSession> {
  const existing = sessions.get(document.id)
  if (existing) { existing.references += 1; return existing.ready }
  const ydoc = new Y.Doc()
  const awareness = new Awareness(ydoc)
  awareness.setLocalStateField('user', localCollaboratorIdentity())
  const persistence = new IndexeddbPersistence(persistenceName(document.id), ydoc)
  const session: ManagedSession = { documentId: document.id, ydoc, persistence, awareness, provider: { awareness }, references: 1, ready: Promise.resolve(undefined as never) }
  session.ready = prepareSession(session, document).catch(async (error: unknown) => {
    sessions.delete(document.id)
    awareness.destroy()
    await persistence.destroy()
    ydoc.destroy()
    throw error
  })
  sessions.set(document.id, session)
  return session.ready
}

export async function releaseYjsDocument(documentId: string): Promise<void> {
  const session = sessions.get(documentId)
  if (!session) return
  session.references -= 1
  if (session.references > 0) return
  sessions.delete(documentId)
  await session.persistence.destroy()
  session.awareness.destroy()
  session.ydoc.destroy()
}

export async function removeYjsDocument(documentId: string): Promise<void> {
  const session = sessions.get(documentId)
  if (session) {
    sessions.delete(documentId)
    await session.persistence.clearData()
    session.awareness.destroy()
    session.ydoc.destroy()
    return
  }
  await clearDocument(persistenceName(documentId))
}

export function activeYjsDocumentCount(): number { return sessions.size }
