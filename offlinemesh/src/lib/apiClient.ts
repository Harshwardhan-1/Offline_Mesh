export interface AuthenticatedUser { id: string; email: string; displayName: string }
export interface RemoteDocument {
  id: string
  title: string
  ownerId: string
  role: 'owner' | 'editor' | 'viewer'
  currentRevision: number
  createdAt: string
  updatedAt: string
}
export interface SharedMember {
  id: string
  email: string
  displayName: string
  role: 'viewer' | 'editor'
}

interface AuthResponse { token: string; user: AuthenticatedUser }
const TOKEN_KEY = 'offlinemesh.access-token'
const USER_KEY = 'offlinemesh.current-user'
const API_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, '') ?? ''
const WS_URL = import.meta.env.VITE_WS_URL?.replace(/\/$/, '') ?? ''

export function isOnlineConfigured(): boolean {
  return Boolean(API_URL || WS_URL)
}

export function onlineCollabBaseUrl(): string | null {
  const source = WS_URL || API_URL
  if (!source) return null
  try {
    const url = new URL(source)
    if (url.protocol === 'http:') url.protocol = 'ws:'
    else if (url.protocol === 'https:') url.protocol = 'wss:'
    else if (url.protocol !== 'ws:' && url.protocol !== 'wss:') return null
    const cleanPath = url.pathname.replace(/\/+$/, '').replace(/\/collab$/, '')
    return `${url.origin}${cleanPath}/collab`
  } catch {
    return null
  }
}

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  if (!API_URL) throw new Error('The online service is not configured.')
  const response = await fetch(`${API_URL}${path}`, { ...options, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...options.headers } })
  if (response.status === 204) return undefined as T
  const body = await response.json().catch(() => ({})) as { error?: string }
  if (!response.ok) {
    const error = new Error(body.error ?? 'The request could not be completed.') as Error & { status?: number }
    error.status = response.status
    throw error
  }
  return body as T
}

export function savedSession(): { token: string; user: AuthenticatedUser } | null { try { const token = localStorage.getItem(TOKEN_KEY); const user = localStorage.getItem(USER_KEY); return token && user ? { token, user: JSON.parse(user) as AuthenticatedUser } : null } catch { return null } }
export function clearSession(): void { try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY) } catch { /* Offline local storage remains available. */ } }
function saveSession(session: AuthResponse): AuthResponse { localStorage.setItem(TOKEN_KEY, session.token); localStorage.setItem(USER_KEY, JSON.stringify(session.user)); return session }
export async function register(input: { displayName: string; email: string; password: string }): Promise<AuthResponse> { return saveSession(await request<AuthResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify(input) })) }
export async function login(input: { email: string; password: string }): Promise<AuthResponse> { return saveSession(await request<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(input) })) }
export async function currentUser(token: string): Promise<AuthenticatedUser> { return (await request<{ user: AuthenticatedUser }>('/api/auth/me', {}, token)).user }
export async function listRemoteDocuments(token: string): Promise<RemoteDocument[]> { return (await request<{ documents: RemoteDocument[] }>('/api/documents', {}, token)).documents }
export async function getRemoteDocument(token: string, id: string): Promise<RemoteDocument> { return (await request<{ document: RemoteDocument }>(`/api/documents/${id}`, {}, token)).document }
export async function createRemoteDocument(token: string, id: string, title: string): Promise<RemoteDocument> { return (await request<{ document: RemoteDocument }>('/api/documents', { method: 'POST', body: JSON.stringify({ documentId: id, title }) }, token)).document }
export async function updateRemoteDocument(token: string, id: string, title: string): Promise<void> { await request(`/api/documents/${id}`, { method: 'PATCH', body: JSON.stringify({ title }) }, token) }
export async function deleteRemoteDocument(token: string, id: string): Promise<void> { await request(`/api/documents/${id}`, { method: 'DELETE' }, token) }
export async function shareRemoteDocument(token: string, id: string, input: { email: string; role: 'viewer' | 'editor' }): Promise<SharedMember> { return (await request<{ member: SharedMember }>(`/api/documents/${id}/share`, { method: 'POST', body: JSON.stringify(input) }, token)).member }
