import type { JSONContent } from '@tiptap/core'

export type DocumentSyncStatus = 'pending' | 'synced'
export type SaveStatus = 'saved' | 'saving' | 'error'

export interface LocalDocument {
  id: string
  title: string
  /** Legacy TipTap JSON retained only until this document is migrated to Yjs. */
  content?: JSONContent
  preview: string
  createdAt: string
  updatedAt: string
  localRevision: number
  syncStatus: DocumentSyncStatus
  color: string
}

export interface PendingOperation {
  id: string
  documentId: string
  operation: 'upsert' | 'delete'
  localRevision: number
  updatedAt: string
  syncStatus: 'pending'
}
