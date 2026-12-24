export interface ConflictCandidate {
  id: string
  authorId: string
  authorName: string
  content: string
  createdAt: string
  revision: string
}

export interface ConflictResolution {
  type: 'candidate' | 'suggested' | 'custom'
  content: string
  candidateId?: string
  resolvedBy: string
  resolvedAt: string
  revision: string
}

export interface SmartConflict {
  id: string
  documentId: string
  paragraphId: string
  baselineContent: string
  baselineRevision: string
  candidates: ConflictCandidate[]
  suggestedMerge?: string
  status: 'tracking' | 'open' | 'resolved'
  createdAt: string
  updatedAt: string
  resolution?: ConflictResolution
}

export interface DocumentRevision {
  id: string
  conflictId: string
  paragraphId: string
  content: string
  createdAt: string
  resolvedBy: string
  resolutionType: ConflictResolution['type']
}
