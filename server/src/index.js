import 'dotenv/config'
import { createServer } from 'node:http'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import mongoose from 'mongoose'
import { WebSocketServer } from 'ws'
import { loadConfig } from './config.js'
import { configureYjsPersistence, attachAuthenticatedCollaboration, flushPendingPersistence } from './collaboration.js'
import { createApiRouter } from './routes.js'

const config = loadConfig()
const app = express()
app.disable('x-powered-by')
app.use(helmet({ crossOriginResourcePolicy: false }))
app.use(cors({ origin(origin, callback) { if (!origin || config.corsOrigins.includes(origin)) return callback(null, true); return callback(new Error('Origin is not allowed.')) }, methods: ['GET', 'POST', 'PATCH', 'DELETE'], allowedHeaders: ['Authorization', 'Content-Type'] }))
app.use(express.json({ limit: '256kb' }))
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many authentication requests. Try again later.' } }))
app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 180, standardHeaders: 'draft-8', legacyHeaders: false }))
app.get('/health', (_request, response) => response.json({ status: 'ok' }))
app.use('/api', createApiRouter(config))
app.use((error, _request, response, _next) => { const status = error.status ?? (error.name === 'CastError' ? 404 : 500); if (status >= 500 && config.NODE_ENV !== 'test') console.error(error); response.status(status).json({ error: status >= 500 ? 'Something went wrong.' : error.message, ...(error.details ? { details: error.details } : {}) }) })

const server = createServer(app)
const websocketServer = new WebSocketServer({ noServer: true, maxPayload: 1024 * 1024 })
configureYjsPersistence()
attachAuthenticatedCollaboration(server, websocketServer, config)

mongoose.connect(config.MONGODB_URI).then(() => {
  server.listen(config.PORT, () => console.log(`OfflineMesh API and collaboration server listening on ${config.PORT}`))
}).catch((error) => { console.error('Unable to connect to the database.'); if (config.NODE_ENV === 'development') console.error(error.message); process.exit(1) })

function shutdown(signal) { console.log(`Received ${signal}; shutting down.`); websocketServer.clients.forEach((client) => client.close(1001, 'Server is stopping.')); server.close(() => flushPendingPersistence().finally(() => mongoose.disconnect()).finally(() => process.exit(0))); setTimeout(() => process.exit(1), 10_000).unref() }
process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
