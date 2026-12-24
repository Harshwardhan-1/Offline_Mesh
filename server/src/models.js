import mongoose from 'mongoose'

const { Schema, model } = mongoose
const memberSchema = new Schema({ userId: { type: Schema.Types.ObjectId, ref: 'User', required: true }, role: { type: String, enum: ['viewer', 'editor'], required: true } }, { _id: false })
const candidateSchema = new Schema({ candidateId: { type: String, required: true }, userId: { type: String, required: true }, userName: { type: String, required: true }, content: { type: String, required: true }, createdAt: { type: Date, required: true }, metadata: { type: Schema.Types.Mixed } }, { _id: false })

const userSchema = new Schema({ email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true }, displayName: { type: String, required: true, trim: true }, passwordHash: { type: String, required: true, select: false } }, { timestamps: true })
const documentSchema = new Schema({ documentId: { type: String, required: true, unique: true, index: true }, title: { type: String, required: true, trim: true }, ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }, members: { type: [memberSchema], default: [] }, currentRevision: { type: Number, default: 0 }, yjsState: { type: Buffer, default: Buffer.alloc(0) } }, { timestamps: true })
documentSchema.index({ ownerId: 1, updatedAt: -1 })
documentSchema.index({ 'members.userId': 1, updatedAt: -1 })
const conflictSchema = new Schema({ documentId: { type: String, required: true, index: true }, conflictId: { type: String, required: true }, paragraphId: { type: String, required: true }, baselineRevision: { type: String, required: true }, baselineContent: { type: String, required: true }, candidates: { type: [candidateSchema], default: [] }, suggestedMerge: { type: String, default: null }, status: { type: String, enum: ['open', 'resolved'], default: 'open' }, resolution: { type: Schema.Types.Mixed, default: null } }, { timestamps: true })
conflictSchema.index({ documentId: 1, conflictId: 1 }, { unique: true })
const revisionSchema = new Schema({ documentId: { type: String, required: true, index: true }, revisionNumber: { type: Number, required: true }, conflictId: { type: String, required: true }, paragraphId: { type: String, required: true }, content: { type: String, required: true }, resolutionType: { type: String, required: true }, resolvedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }, resolvedAt: { type: Date, required: true } }, { timestamps: true })
revisionSchema.index({ documentId: 1, revisionNumber: 1 }, { unique: true })

export const User = model('User', userSchema)
export const Document = model('Document', documentSchema)
export const Conflict = model('Conflict', conflictSchema)
export const Revision = model('Revision', revisionSchema)
