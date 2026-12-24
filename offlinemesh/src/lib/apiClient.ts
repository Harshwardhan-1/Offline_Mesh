export interface AuthenticatedUser { id: string; email: string; displayName: string }
interface AuthResponse { token: string; user: AuthenticatedUser }
const TOKEN_KEY = 'offlinemesh.access-token'
const USER_KEY = 'offlinemesh.current-user'
const API_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, '') ?? ''

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  if (!API_URL) throw new Error('The online service is not configured.')
  const response = await fetch(`${API_URL}${path}`, { ...options, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...options.headers } })
  const body = await response.json().catch(() => ({})) as { error?: string }
  if (!response.ok) throw new Error(body.error ?? 'The request could not be completed.')
  return body as T
}

export function savedSession(): { token: string; user: AuthenticatedUser } | null { try { const token = localStorage.getItem(TOKEN_KEY); const user = localStorage.getItem(USER_KEY); return token && user ? { token, user: JSON.parse(user) as AuthenticatedUser } : null } catch { return null } }
export function clearSession(): void { try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY) } catch { /* Offline local storage remains available. */ } }
function saveSession(session: AuthResponse): AuthResponse { localStorage.setItem(TOKEN_KEY, session.token); localStorage.setItem(USER_KEY, JSON.stringify(session.user)); return session }
export async function register(input: { displayName: string; email: string; password: string }): Promise<AuthResponse> { return saveSession(await request<AuthResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify(input) })) }
export async function login(input: { email: string; password: string }): Promise<AuthResponse> { return saveSession(await request<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(input) })) }
export async function currentUser(token: string): Promise<AuthenticatedUser> { return (await request<{ user: AuthenticatedUser }>('/api/auth/me', {}, token)).user }
export async function createRemoteDocument(token: string, id: string, title: string): Promise<{ id: string }> { return (await request<{ document: { id: string } }>('/api/documents', { method: 'POST', body: JSON.stringify({ documentId: id, title }) }, token)).document }
export async function updateRemoteDocument(token: string, id: string, title: string): Promise<void> { await request(`/api/documents/${id}`, { method: 'PATCH', body: JSON.stringify({ title }) }, token) }
export async function deleteRemoteDocument(token: string, id: string): Promise<void> { await request(`/api/documents/${id}`, { method: 'DELETE' }, token) }
