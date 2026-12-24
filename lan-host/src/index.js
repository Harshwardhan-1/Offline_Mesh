import { randomBytes, timingSafeEqual } from 'node:crypto'
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import process from 'node:process'
import { WebSocketServer } from 'ws'
import websocketUtils from 'y-websocket/bin/utils'

const { setupWSConnection } = websocketUtils

const DEFAULT_PORT = 1234
const MAX_PAYLOAD_BYTES = 1024 * 1024
const DOCUMENT_ID_PATTERN = /^[a-zA-Z0-9-]{1,128}$/

function configuredPort() {
  const value = Number(process.env.LAN_PORT ?? DEFAULT_PORT)
  if (!Number.isInteger(value) || value < 1024 || value > 65535) throw new Error('LAN_PORT must be an integer between 1024 and 65535.')
  return value
}

function lanAddresses() {
  return Object.values(networkInterfaces()).flat().filter((address) => address && address.family === 'IPv4' && !address.internal).map((address) => address.address)
}

function secretMatches(candidate, secret) {
  const candidateBuffer = Buffer.from(candidate)
  const secretBuffer = Buffer.from(secret)
  return candidateBuffer.length === secretBuffer.length && timingSafeEqual(candidateBuffer, secretBuffer)
}

const port = configuredPort()
const accessKey = process.env.LAN_SHARED_SECRET ?? randomBytes(18).toString('base64url')
const generatedAccessKey = !process.env.LAN_SHARED_SECRET
const server = createServer((request, response) => {
  if (request.url === '/health') {
    response.writeHead(200, { 'content-type': 'application/json' })
    response.end(JSON.stringify({ status: 'ok' }))
    return
  }
  response.writeHead(404)
  response.end()
})
const websocketServer = new WebSocketServer({ noServer: true, maxPayload: MAX_PAYLOAD_BYTES })

server.on('upgrade', (request, socket, head) => {
  let url
  try { url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`) } catch { socket.destroy(); return }
  const match = /^\/collab\/([^/]+)$/.exec(url.pathname)
  const documentId = match?.[1]
  if (!documentId || !DOCUMENT_ID_PATTERN.test(documentId) || !secretMatches(url.searchParams.get('key') ?? '', accessKey)) {
    socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n')
    socket.destroy()
    return
  }
  websocketServer.handleUpgrade(request, socket, head, (connection) => {
    connection.on('error', () => connection.close())
    try { setupWSConnection(connection, request, { docName: `lan:${documentId}`, gc: true }) } catch { connection.close(1011, 'Unable to join this document.') }
  })
})

server.listen(port, '0.0.0.0', () => {
  const addresses = lanAddresses()
  console.log(`OfflineMesh LAN host listening on 0.0.0.0:${port}`)
  if (addresses.length) {
    console.log('Share one of these addresses with collaborators:')
    for (const address of addresses) console.log(`  ws://${address}:${port}`)
  } else console.log('No non-loopback IPv4 address was found. Connect to Wi-Fi or a hotspot, then restart the host.')
  console.log(`LAN access key: ${accessKey}${generatedAccessKey ? ' (generated for this host session)' : ''}`)
  console.log('Clients connect to ws://<host-ip>:<port>/collab/<document-id> using this access key.')
})

function shutdown(signal) {
  console.log(`\nReceived ${signal}; closing the LAN host.`)
  websocketServer.clients.forEach((client) => client.close(1001, 'LAN host is stopping.'))
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(1), 5_000).unref()
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
server.on('error', (error) => { console.error(`Unable to start the LAN host: ${error.message}`); process.exit(1) })
