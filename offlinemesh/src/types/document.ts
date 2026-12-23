export interface LocalDocument {
  id: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
  color: string
}

export type SaveStatus = 'saved' | 'saving' | 'error'
