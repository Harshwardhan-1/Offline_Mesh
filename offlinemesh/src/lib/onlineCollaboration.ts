import { WebsocketProvider } from 'y-websocket'
import type { Awareness } from 'y-protocols/awareness'
import type * as Y from 'yjs'
import { onlineCollabBaseUrl } from './apiClient'
import { localCollaboratorIdentity } from './collaboratorIdentity'
import { validDocumentId } from './lanCollaboration'

export interface OnlineCollaborationConnection {
  provider: WebsocketProvider
  destroy: () => void
}

export function createOnlineCollaborationConnection(
  documentId: string,
  document: Y.Doc,
  token: string,
  awareness?: Awareness,
  identity?: { id: string; name: string; color: string },
): OnlineCollaborationConnection {
  const collabBaseUrl = onlineCollabBaseUrl()
  if (!collabBaseUrl) {
    throw new Error('The online collaboration service is not configured.')
  }
  if (!token.trim()) {
    throw new Error('Sign in to collaborate in Online Mode.')
  }
  if (!validDocumentId(documentId)) {
    throw new Error('This document has an invalid collaboration identifier.')
  }
  const provider = new WebsocketProvider(collabBaseUrl, documentId, document, {
    connect: false,
    awareness,
    params: { token },
    maxBackoffTime: 10_000,
  })
  provider.awareness.setLocalStateField('user', identity ?? localCollaboratorIdentity())
  provider.connect()
  return { provider, destroy: () => provider.destroy() }
}
