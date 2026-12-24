import sanitizeHtml from 'sanitize-html'
import { z } from 'zod'

const objectId = z.string().regex(/^[a-f\d]{24}$/i)
const documentId = z.string().uuid()
const cleanText = (value) => sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} }).trim()
export const sanitizeText = (value) => cleanText(value)
export const sanitizeRichText = (value) => sanitizeHtml(value, { allowedTags: ['p', 'br', 'strong', 'em', 'u', 'a', 'ul', 'ol', 'li', 'h1', 'h2', 'h3'], allowedAttributes: { a: ['href', 'target', 'rel'] }, allowedSchemes: ['http', 'https', 'mailto'] })
export function validate(schema, payload) { const result = schema.safeParse(payload); if (!result.success) { const error = new Error('Request validation failed.'); error.status = 400; error.details = result.error.flatten(); throw error } return result.data }
export const registerSchema = z.object({ email: z.string().email().max(254).transform((value) => value.toLowerCase()), password: z.string().min(10).max(128), displayName: z.string().min(1).max(80).transform(cleanText) })
export const loginSchema = z.object({ email: z.string().email().max(254).transform((value) => value.toLowerCase()), password: z.string().min(1).max(128) })
export const createDocumentSchema = z.object({ documentId: documentId.optional(), title: z.string().min(1).max(180).transform(cleanText).default('Untitled document') })
export const patchDocumentSchema = z.object({ title: z.string().min(1).max(180).transform(cleanText).optional() }).refine((value) => value.title !== undefined)
export const shareDocumentSchema = z.object({ userId: objectId.optional(), email: z.string().email().max(254).optional(), role: z.enum(['viewer', 'editor']) }).refine((value) => value.userId || value.email, 'A userId or email is required.')
export const conflictCandidateSchema = z.object({ conflictId: z.string().min(1).max(200), paragraphId: z.string().min(1).max(200), baselineRevision: z.string().min(1).max(200), baselineContent: z.string().max(20000).transform(sanitizeRichText), candidate: z.object({ candidateId: z.string().min(1).max(200), userId: z.string().min(1).max(200), userName: z.string().min(1).max(100).transform(cleanText), content: z.string().max(20000).transform(sanitizeRichText), createdAt: z.coerce.date(), metadata: z.record(z.string(), z.unknown()).optional() }), suggestedMerge: z.string().max(20000).transform(sanitizeRichText).optional() })
export const resolveConflictSchema = z.object({ resolutionType: z.enum(['use_candidate', 'custom_merged']), selectedCandidateIds: z.array(z.string().min(1)).min(1).max(20), resolvedContent: z.string().max(20000).transform(sanitizeRichText) })
export const paramsDocumentSchema = z.object({ id: documentId })
export const paramsConflictSchema = z.object({ id: documentId, conflictId: z.string().min(1).max(200) })
