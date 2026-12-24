import jwt from 'jsonwebtoken'
import * as Y from 'yjs'
import websocketUtils from 'y-websocket/bin/utils'
import { Document } from './models.js'
import { userFromToken } from './auth.js'
import { findAuthorizedDocument } from './access.js'

const { setPersistence, setupWSConnection } = websocketUtils
const onlineName = (documentId) => `online:${documentId}`

export function configureYjsPersistence() {
  setPersistence({
    bindState: async (name, ydoc) => {
      const documentId = name.replace(/^online:/, '')
      const document = await Document.findOne({ documentId }).select('+yjsState')
      if (document?.yjsState?.length) Y.applyUpdate(ydoc, new Uint8Array(document.yjsState.buffer, document.yjsState.byteOffset, document.yjsState.byteLength))
      ydoc.on('update', async () => {
        try { await Document.updateOne({ documentId }, { $set: { yjsState: Buffer.from(Y.encodeStateAsUpdate(ydoc)) } }) } catch { /* A later update will retry persistence. */ }
      })
    },
    writeState: async (name, ydoc) => {
      const documentId = name.replace(/^online:/, '')
      await Document.updateOne({ documentId }, { $set: { yjsState: Buffer.from(Y.encodeStateAsUpdate(ydoc)) } })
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
    try {
      jwt.verify(token, config.JWT_SECRET)
      const user = await userFromToken(token, config)
      const document = await findAuthorizedDocument(match[1], user._id, 'viewer')
      if (!document) throw new Error('Not authorized')
      websocketServer.handleUpgrade(request, socket, head, (connection) => {
        connection.on('error', () => connection.close())
        try { setupWSConnection(connection, request, { docName: onlineName(match[1]), gc: true }) } catch { connection.close(1011, 'Unable to join document.') }
      })
    } catch { socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n'); socket.destroy() }
  })
}
