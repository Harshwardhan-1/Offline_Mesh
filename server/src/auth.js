import jwt from 'jsonwebtoken'
import { User } from './models.js'

export function safeUser(user) { return { id: user._id.toString(), email: user.email, displayName: user.displayName, createdAt: user.createdAt } }
export function issueToken(user, config) { return jwt.sign({ sub: user._id.toString(), email: user.email }, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRES_IN }) }
export function authenticate(config) { return async (request, _response, next) => { try { const header = request.get('authorization'); if (!header?.startsWith('Bearer ')) { const error = new Error('Authentication is required.'); error.status = 401; throw error } const payload = jwt.verify(header.slice(7), config.JWT_SECRET); const user = await User.findById(payload.sub); if (!user) { const error = new Error('Authentication is required.'); error.status = 401; throw error } request.user = user; next() } catch (error) { if (!error.status) { error.status = 401; error.message = 'Authentication is required.' } next(error) } }
}
export async function userFromToken(token, config) { const payload = jwt.verify(token, config.JWT_SECRET); const user = await User.findById(payload.sub); if (!user) throw new Error('Unknown account'); return user }
