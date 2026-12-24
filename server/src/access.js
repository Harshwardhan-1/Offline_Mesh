import { Document } from './models.js'

export async function findAuthorizedDocument(documentId, userId, minimumRole = 'viewer') {
  const document = await Document.findOne({ documentId, $or: [{ ownerId: userId }, { members: { $elemMatch: { userId, role: minimumRole === 'editor' ? 'editor' : { $in: ['viewer', 'editor'] } } }] })
  return document
}
export function canManage(document, userId) { return document.ownerId.toString() === userId.toString() }
export function requireDocument(document) { if (!document) { const error = new Error('Document not found.'); error.status = 404; throw error } return document }
