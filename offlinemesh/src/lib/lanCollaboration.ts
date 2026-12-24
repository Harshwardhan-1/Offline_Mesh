import { WebsocketProvider } from 'y-websocket'
import type { Awareness } from 'y-protocols/awareness'
import type * as Y from 'yjs'
import type { LanConnectionConfig } from '../types/collaboration'
import { localCollaboratorIdentity } from './collaboratorIdentity'

const DOCUMENT_ID_PATTERN = /^[a-zA-Z0-9-]{1,128}$/

export interface CollaborationProvider { awareness: Awareness }

export interface LanCollaborationConnection {
  provider: WebsocketProvider
  destroy: () => void
}

export function validDocumentId(documentId: string): boolean { return DOCUMENT_ID_PATTERN.test(documentId) }

export function normalizeLanHostUrl(value: string): string | null {
  const trimmed = value.trim().replace(/\/+$/, '')
  if (!trimmed) return null
  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'ws:' && url.protocol !== 'wss:') return null
    if (!url.hostname || url.pathname !== '/' && url.pathname !== '') return null
    return url.toString().replace(/\/$/, '')
  } catch { return null }
}

export function createLanCollaborationConnection(
  documentId: string,
  document: Y.Doc,
  config: LanConnectionConfig,
  awareness?: Awareness,
  identity?: { id: string; name: string; color: string },
): LanCollaborationConnection {
  const hostUrl = normalizeLanHostUrl(config.hostUrl)
  if (!hostUrl) throw new Error('Enter a LAN host address such as ws://192.168.1.20:1234.')
  if (!validDocumentId(documentId)) throw new Error('This document has an invalid collaboration identifier.')
  const provider = new WebsocketProvider(`${hostUrl}/collab`, documentId, document, {
    connect: false,
    awareness,
    params: config.accessKey.trim() ? { key: config.accessKey.trim() } : {},
    maxBackoffTime: 10_000,
  })
  provider.awareness.setLocalStateField('user', identity ?? localCollaboratorIdentity())
  provider.connect()
  return { provider, destroy: () => provider.destroy() }
}
