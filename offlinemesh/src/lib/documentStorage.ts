import type { LocalDocument, PendingOperation } from '../types/document'
import { documentPreview, emptyDocumentContent, legacyHtmlToTipTapJson } from './tiptapContent'

const DATABASE_NAME = 'offlinemesh'
const DATABASE_VERSION = 1
const DOCUMENTS_STORE = 'documents'
const OPERATIONS_STORE = 'pendingOperations'
const META_STORE = 'metadata'
const PHASE_TWO_STORAGE_KEY = 'offlinemesh.phase2.documents'
const MIGRATION_KEY = 'phase2-localstorage-migrated'
const YJS_MIGRATION_KEY_PREFIX = 'phase5-yjs-migrated:'

interface MetadataRecord { key: string; value: boolean }
interface LegacyDocument { id: string; title: string; content: string; createdAt: string; updatedAt: string; color: string }

let databasePromise: Promise<IDBDatabase> | null = null

function requestAsPromise<T>(request: IDBRequest<T>): Promise<T> { return new Promise((resolve, reject) => { request.addEventListener('success', () => resolve(request.result)); request.addEventListener('error', () => reject(request.error ?? new Error('IndexedDB request failed'))) }) }
function transactionAsPromise(transaction: IDBTransaction): Promise<void> { return new Promise((resolve, reject) => { transaction.addEventListener('complete', () => resolve()); transaction.addEventListener('abort', () => reject(transaction.error ?? new Error('IndexedDB transaction aborted'))); transaction.addEventListener('error', () => reject(transaction.error ?? new Error('IndexedDB transaction failed'))) }) }

function openDatabase(): Promise<IDBDatabase> {
  if (databasePromise) return databasePromise
  databasePromise = new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION)
    request.addEventListener('upgradeneeded', () => { const database = request.result; if (!database.objectStoreNames.contains(DOCUMENTS_STORE)) database.createObjectStore(DOCUMENTS_STORE, { keyPath: 'id' }); if (!database.objectStoreNames.contains(OPERATIONS_STORE)) database.createObjectStore(OPERATIONS_STORE, { keyPath: 'id' }); if (!database.objectStoreNames.contains(META_STORE)) database.createObjectStore(META_STORE, { keyPath: 'key' }) })
    request.addEventListener('success', () => resolve(request.result))
    request.addEventListener('error', () => { databasePromise = null; reject(request.error ?? new Error('Unable to open IndexedDB')) })
  })
  return databasePromise
}

function validLegacyDocument(value: unknown): value is LegacyDocument {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return typeof candidate.id === 'string' && typeof candidate.title === 'string' && typeof candidate.content === 'string' && typeof candidate.createdAt === 'string' && typeof candidate.updatedAt === 'string' && typeof candidate.color === 'string'
}

function legacyDocuments(): LegacyDocument[] {
  try { const raw = window.localStorage.getItem(PHASE_TWO_STORAGE_KEY); if (!raw) return []; const parsed: unknown = JSON.parse(raw); return Array.isArray(parsed) && parsed.every(validLegacyDocument) ? parsed : [] } catch { return [] }
}

function convertLegacyDocument(document: LegacyDocument): LocalDocument { const content = legacyHtmlToTipTapJson(document.content); return { id: document.id, title: document.title, content, preview: documentPreview(content), createdAt: document.createdAt, updatedAt: document.updatedAt, localRevision: 1, syncStatus: 'pending', color: document.color } }

function normalizeDocument(document: LocalDocument): LocalDocument { return { ...document, preview: document.preview ?? documentPreview(document.content ?? emptyDocumentContent()) } }

async function migrationCompleted(database: IDBDatabase): Promise<boolean> {
  const transaction = database.transaction(META_STORE, 'readonly')
  const record = await requestAsPromise(transaction.objectStore(META_STORE).get(MIGRATION_KEY) as IDBRequest<MetadataRecord | undefined>)
  await transactionAsPromise(transaction)
  return record?.value === true
}

async function migratePhaseTwoDocuments(database: IDBDatabase): Promise<void> {
  if (await migrationCompleted(database)) return
  const records = legacyDocuments().map(convertLegacyDocument)
  if (records.length) {
    const transaction = database.transaction(DOCUMENTS_STORE, 'readwrite')
    const store = transaction.objectStore(DOCUMENTS_STORE)
    for (const record of records) { const existing = await requestAsPromise(store.get(record.id) as IDBRequest<LocalDocument | undefined>); if (!existing) store.put(record) }
    await transactionAsPromise(transaction)
    const verification = database.transaction(DOCUMENTS_STORE, 'readonly')
    const verified = await Promise.all(records.map((record) => requestAsPromise(verification.objectStore(DOCUMENTS_STORE).get(record.id) as IDBRequest<LocalDocument | undefined>)))
    await transactionAsPromise(verification)
    if (verified.some((record) => !record)) throw new Error('Local document migration could not be verified')
  }
  const complete = database.transaction(META_STORE, 'readwrite')
  complete.objectStore(META_STORE).put({ key: MIGRATION_KEY, value: true } satisfies MetadataRecord)
  await transactionAsPromise(complete)
}

export async function initializeDocumentStorage(): Promise<void> { const database = await openDatabase(); await migratePhaseTwoDocuments(database) }

export async function isYjsMigrationComplete(documentId: string): Promise<boolean> {
  const database = await openDatabase()
  const transaction = database.transaction(META_STORE, 'readonly')
  const record = await requestAsPromise(transaction.objectStore(META_STORE).get(`${YJS_MIGRATION_KEY_PREFIX}${documentId}`) as IDBRequest<MetadataRecord | undefined>)
  await transactionAsPromise(transaction)
  return record?.value === true
}

export async function markYjsMigrationComplete(documentId: string): Promise<void> {
  const database = await openDatabase()
  const transaction = database.transaction(META_STORE, 'readwrite')
  transaction.objectStore(META_STORE).put({ key: `${YJS_MIGRATION_KEY_PREFIX}${documentId}`, value: true } satisfies MetadataRecord)
  await transactionAsPromise(transaction)
}

export async function loadDocuments(): Promise<LocalDocument[]> {
  const database = await openDatabase()
  const transaction = database.transaction(DOCUMENTS_STORE, 'readonly')
  const records = await requestAsPromise(transaction.objectStore(DOCUMENTS_STORE).getAll() as IDBRequest<LocalDocument[]>)
  await transactionAsPromise(transaction)
  return records.map(normalizeDocument).sort((first, second) => second.updatedAt.localeCompare(first.updatedAt))
}

export async function saveDocument(document: LocalDocument): Promise<void> {
  const database = await openDatabase()
  const migrated = await isYjsMigrationComplete(document.id)
  const documentRecord = migrated ? (() => { const { content: _legacyContent, ...metadata } = document; return metadata })() : document
  const transaction = database.transaction([DOCUMENTS_STORE, OPERATIONS_STORE], 'readwrite')
  const documents = transaction.objectStore(DOCUMENTS_STORE)
  const existing = await requestAsPromise(documents.get(document.id) as IDBRequest<LocalDocument | undefined>)
  if (!existing || existing.localRevision < document.localRevision) {
    documents.put(documentRecord)
    const pending: PendingOperation = { id: `${document.id}:upsert`, documentId: document.id, operation: 'upsert', localRevision: document.localRevision, updatedAt: document.updatedAt, syncStatus: 'pending' }
    transaction.objectStore(OPERATIONS_STORE).put(pending)
  }
  await transactionAsPromise(transaction)
}

export async function deleteDocument(document: LocalDocument): Promise<void> {
  const database = await openDatabase()
  const transaction = database.transaction([DOCUMENTS_STORE, OPERATIONS_STORE], 'readwrite')
  transaction.objectStore(DOCUMENTS_STORE).delete(document.id)
  const pending: PendingOperation = { id: `${document.id}:delete`, documentId: document.id, operation: 'delete', localRevision: document.localRevision + 1, updatedAt: new Date().toISOString(), syncStatus: 'pending' }
  transaction.objectStore(OPERATIONS_STORE).put(pending)
  transaction.objectStore(OPERATIONS_STORE).delete(`${document.id}:upsert`)
  await transactionAsPromise(transaction)
}

export function createDocument(): LocalDocument { const now = new Date().toISOString(); const content = emptyDocumentContent(); return { id: window.crypto.randomUUID(), title: 'Untitled document', content, preview: documentPreview(content), createdAt: now, updatedAt: now, localRevision: 1, syncStatus: 'pending', color: '#C85A32' } }
export function createJoinedDocument(id: string, title = 'Shared document', timestamps?: { createdAt?: string; updatedAt?: string }): LocalDocument {
  const now = new Date().toISOString()
  return {
    id,
    title: title.trim() || 'Shared document',
    preview: 'Syncing shared document…',
    createdAt: timestamps?.createdAt ?? now,
    updatedAt: timestamps?.updatedAt ?? now,
    localRevision: 1,
    syncStatus: 'pending',
    color: '#C85A32',
  }
}
export function isQuotaError(error: unknown): boolean { return error instanceof DOMException && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED') }
export function formattedModifiedAt(updatedAt: string): string {
  const modified = new Date(updatedAt)
  const seconds = Math.max(0, Math.floor((Date.now() - modified.getTime()) / 1000))
  if (seconds < 60) return 'Edited just now'
  if (seconds < 3600) return `Edited ${Math.floor(seconds / 60)} min ago`
  if (seconds < 86400) return `Edited ${Math.floor(seconds / 3600)} hr ago`
  return `Edited ${modified.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
}
