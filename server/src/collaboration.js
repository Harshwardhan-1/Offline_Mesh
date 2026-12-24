import jwt from 'jsonwebtoken'
import * as Y from 'yjs'
import websocketUtils from 'y-websocket/bin/utils'
import { Document } from './models.js'
import { userFromToken } from './auth.js'
import { findAuthorizedDocument } from './access.js'

const { setPersistence, setupWSConnection } = websocketUtils
const onlineName = (documentId) => `online:${documentId}`
const PERSIST_DEBOUNCE_MS = 250
const pendingPersist = new Map()

async function persistDocumentState(documentId, ydoc) {
  const snapshot = Buffer.from(Y.encodeStateAsUpdate(ydoc))
  await Document.updateOne({ documentId }, { $set: { yjsState: snapshot } })
}

function schedulePersist(documentId, ydoc) {
  const existing = pendingPersist.get(documentId)
  if (existing) clearTimeout(existing.timer)
  const timer = setTimeout(() => {
    pendingPersist.delete(documentId)
    void persistDocumentState(documentId, ydoc).catch(() => { /* A later update will retry persistence. */ })
  }, PERSIST_DEBOUNCE_MS)
  pendingPersist.set(documentId, { timer, ydoc })
}

export async function flushPendingPersistence() {
  const entries = [...pendingPersist.entries()]
  pendingPersist.clear()
  for (const [, entry] of entries) clearTimeout(entry.timer)
  await Promise.allSettled(entries.map(([documentId, entry]) => persistDocumentState(documentId, entry.ydoc)))
}

export function configureYjsPersistence() {
  setPersistence({
    bindState: async (name, ydoc) => {
      const documentId = name.replace(/^online:/, '')
      const document = await Document.findOne({ documentId }).select('+yjsState')
      if (document?.yjsState?.length) Y.applyUpdate(ydoc, new Uint8Array(document.yjsState.buffer, document.yjsState.byteOffset, document.yjsState.byteLength))
      ydoc.on('update', () => schedulePersist(documentId, ydoc))
    },
    writeState: async (name, ydoc) => {
      const documentId = name.replace(/^online:/, '')
      const existing = pendingPersist.get(documentId)
      if (existing) { clearTimeout(existing.timer); pendingPersist.delete(documentId) }
      await persistDocumentState(documentId, ydoc)
    },
  })
}

export function attachAuthenticatedCollaboration(server, websocketServer, config) {
  server.on('upgrade', async (request, socket, head) => {
    let url
    try { url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`) } catch { socket.destroy(); return }
    const match = /^\/collab\/([0-9a-f-]{36})$/i.exec(url.pathname)
    const token = url.searchParams.get('token')
    if (!match || !token) { socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n'); socket.destroy(); return }
    let user
    try {
      jwt.verify(token, config.JWT_SECRET)
      user = await userFromToken(token, config)
    } catch { socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n'); socket.destroy(); return }
    try {
      const document = await findAuthorizedDocument(match[1], user._id, 'viewer')
      if (!document) { socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); socket.destroy(); return }
      websocketServer.handleUpgrade(request, socket, head, (connection) => {
        connection.on('error', () => connection.close())
        try { setupWSConnection(connection, request, { docName: onlineName(match[1]), gc: true }) } catch { connection.close(1011, 'Unable to join document.') }
      })
    } catch { socket.write('HTTP/1.1 500 Internal Server Error\r\nConnection: close\r\n\r\n'); socket.destroy() }
  })
}
